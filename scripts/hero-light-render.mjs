// Orthographic cutaway, in source plan pixels. Rasterize the visible faces once.
// The floor index at each surviving sample is the only time-dependent input.
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { furnishings } from './furniture.mjs';

const az = 25 * Math.PI / 180, el = 53 * Math.PI / 180;
const c = Math.cos(az), s = Math.sin(az), v = Math.sin(el), h = Math.cos(el);
const scale = 2.85, width = 3360, height = 2340, originY=height/2+57;
const raw = { width, height, channels: 4 };
const clamp = x => Math.max(0, Math.min(1, x));
const inkExclusions = [ // English caption bounds in the pinned drawing, including areas.
  [296, 266, 380, 303], [520, 256, 556, 291],
  [679, 112, 744, 150], [756, 412, 815, 451],
];

function sections(model) {
  const solids = [];
  for (const { a, b, exterior, openings } of model.walls) {
    const vertical = a[0] === b[0];
    assert(vertical !== (a[1] === b[1]), 'Expected orthogonal source walls');
    const [axis, cross] = vertical ? [1, 0] : [0, 1];
    const start = Math.min(a[axis], b[axis]), end = Math.max(a[axis], b[axis]);
    const center = a[cross], half = (exterior ? 0.1 : 0.06) * model.pixelsPerMeter;
    function segment(lo, hi, t, z, material, offset = 0) {
      const min = center + offset - t, max = center + offset + t;
      const bounds = vertical ? [min, lo, max, hi] : [lo, min, hi, max];
      solids.push({ bounds, z, material });
    }
    // Each opening in this revision owns its entire segment. Never fill a door.
    if (!openings.length) {
      const lap = exterior ? half : 0; // close outside corners only
      segment(start === 30.651 ? start - lap : start,
        end === (vertical ? 538.314 : 969.349) ? end + lap : end, half,
        exterior ? (!vertical && center > 500 ? (end<=500 ? 116:35) : 116)
          : (vertical ? (center<500 ? 62:86) : 32), 'wall');
      continue;
    }
    const [o] = openings;
    assert(openings.length === 1 && o.from === 0 && o.to === 1);
    if (o.kind === 'door') continue;
    assert.equal(o.kind, 'window');
    const mid = (start + end) / 2, frame = o.frame * model.pixelsPerMeter / 2;
    segment(start, end, half, 7, 'sill');
    segment(start, end, 3.4, 9, 'glass');
    for (const offset of [-4, 4]) segment(start, end, 0.85, 10, 'trim', offset);
    for (const x of [start + frame, mid, end - frame]) segment(x - frame, x + frame, 5, 11, 'trim');
  }
  return solids;
}

// Fixed diffuse shading and contact shadows. These never enter the direct-light mask.
function floorTexture(model, drawing, solids) {
  const tone = new Float32Array(model.width * model.height);
  const walls = solids.filter(o => o.material === 'wall' || o.material === 'sill');
  for (let j = 0; j < tone.length; j++) {
    const x = j % model.width + .5, y = Math.floor(j / model.width) + .5;
    let distance = 100, shade = 0;
    for (const { bounds: [l, t, r, b], z } of walls) {
      const dx = Math.max(l - x, 0, x - r), dy = Math.max(t - y, 0, y - b);
      if (dx > 90 || dy > 90) continue;
      distance = Math.min(distance, Math.sqrt(dx * dx + dy * dy));
      // Soft studio key from the far left. Project each wall along the key.
      const near = Math.max(0, (x - r) / .34, (y - b) / .52);
      const far = Math.min((x - l) / .34, (y - t) / .52);
      shade = Math.max(shade, clamp((far - near + 8) / 17) * clamp((z - near + 17) / 34));
    }
    const row = Math.floor(y / 19), joint = (x + 67 * row) % 161;
    const seam = y % 19 < 1 || joint < 1;
    const grain = 2.4 * Math.sin(row * 31 + Math.floor((x + row * 67) / 161) * 9)
      + 1.3 * Math.sin(2.4 * y + Math.sin(.035 * x + row)) - (seam ? 7 : 0);
    const line = inkExclusions.some(([l,t,r,b]) => x >= l && x <= r && y >= t && y <= b)
      ? 0 : drawing[j * 4 + 3] / 255;
    tone[j] = grain - 31 * line - 47 * Math.exp(-distance / 9)
      - 19 * Math.exp(-distance / 44) - 25 * shade + 12 * (1 - x / model.width - y / model.height);
  }
  return tone;
}

// sRGB studio palette, top / camera-facing long edge / end grain.
const palette = {
  foot:  [[128, 79, 53], [97, 57, 39], [69, 41, 32]],
  base:  [[171, 113, 74], [145, 86, 54], [98, 60, 44]],
  lip:   [[211, 157, 105], [181, 120, 78], [125, 80, 57]],
  floor: [[167, 136, 105], [140, 103, 77], [107, 77, 56]],
  wall:  [[255, 227, 181], [212, 174, 129], [176, 142, 106]],
  sill:  [[219, 189, 145], [181, 143, 104], [147, 112, 85]],
  glass: [[106, 109, 101], [119, 105, 84], [88, 82, 72]],
  trim:  [[248, 219, 166], [177, 136, 88], [149, 115, 82]],
};

export function scene(model, drawing, floor, imported) {
  const furniture=furnishings().filter(o=>(o.id==='bed pillow'||!/sofa|upholstered|seat cushion|back cushion|scatter cushion|bed|mattress|duvet|induction cooktop|burner|ceramic vessel lip|basin interior|basin drain|vanity tap|toilet|cistern flush|seat ring|recessed bowl/.test(o.id)));
  const solids = sections(model), tone = floorTexture(model, drawing, solids);
  const feet=[...furniture.filter(f=>f.bottom<12&&f.top>8),...imported.filter(m=>!m.z0)];
  for(let j=0;j<tone.length;j++){
    const x=j%model.width+.5,y=Math.floor(j/model.width)+.5;let close=1e6;
    for(const f of feet){const [l,t,r,b]=f.bounds;let dx=Math.max(l-x,0,x-r),dy=Math.max(t-y,0,y-b);if(dx<48&&dy<48)close=Math.min(close,dx*dx+dy*dy)}
    tone[j]-=24*Math.exp(-close/120);
  }
  const pixels = Buffer.alloc(width * height * 4);
  const uv = new Int32Array(width * height).fill(-1);
  const depth = new Float32Array(uv.length).fill(-Infinity);
  const cx = model.width / 2, cy = model.height / 2;
  const u = (x,y) => width / 2 + scale * (c * (x-cx) - s * (y-cy));
  const w = (x,y,z) => originY + scale * (v * (s * (x-cx) + c * (y-cy)) - h*z);
  const rayX = s*h/v, rayY = c*h/v;

  // Soft shadow of the plinth on a transparent ground, for the plum hero plate.
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const a = (i+.5-width/2)/scale, b = ((j+.5-originY)/scale - 26*h)/v;
    const dx = Math.max(0, Math.abs(c*a + s*b - 5) - 487);
    const dy = Math.max(0, Math.abs(c*b - s*a - 7) - 272);
    const d2 = dx*dx + dy*dy;
    const edge = Math.min(i,j,width-1-i,height-1-j) / scale;
    const k = (j*width+i)*4;
    pixels[k] = 24; pixels[k+1] = 12; pixels[k+2] = 11;
    pixels[k+3] = (96*Math.exp(-d2/105) + 99*Math.exp(-d2/580)) * clamp(edge/12);
  }

  function draw([l,t,r,b], bottom, top, material) {
    const x0 = Math.max(0,Math.floor(u(l,b))), x1 = Math.min(width,Math.ceil(u(r,t)));
    const y0 = Math.max(0,Math.floor(w(l,t,top))), y1 = Math.min(height,Math.ceil(w(r,b,bottom)));
    const colors = palette[material];
    for (let j=y0; j<y1; j++) for (let i=x0; i<x1; i++) {
      const a = (i+.5-width/2)/scale, d = (j+.5-originY)/(scale*v);
      const x = cx + c*a + s*d, y = cy + c*d - s*a;
      // Along this pixel's orthographic ray, the highest intersection is nearest.
      const zx = (r-x)/rayX, zy = (b-y)/rayY;
      const z = Math.min(top,zx,zy), p = j*width+i;
      if (z < bottom || z < depth[p] || x+rayX*z < l || y+rayY*z < t) continue;
      depth[p] = z;
      const side = z === top ? 0 : z === zy ? 1 : 2;
      const color = colors[side];
      let f = 0;
      uv[p] = -1;
      if (material === 'floor' && !side) {
        const index = Math.floor(y)*model.width + Math.floor(x);
        if (floor.room[index] >= 0) {
          uv[p] = index;
          f = tone[index];
        } else f = -42;
      } else if (side) {
        const dz = top-z, lift = z-bottom;
        f = 10*(lift/(top-bottom)-.5) + (dz < 1 ? 17 : 0) - (lift < 1 ? 15 : 0);
        if (material === 'wall') {
          f -= 38*Math.exp(-lift/6) + (lift < 3 ? 17 : 0);
          const along = side === 1 ? x+rayX*z-l : y+rayY*z-t;
          const span = side === 1 ? r-l : b-t;
          f += along < 1 ? 14 : span-along < 1 ? -14 : 0;
        }
      } else if (material === 'wall') {
        f = 7 - x*.009 - y*.009;
      }
      const k = p*4;
      for (let channel=0; channel<3; channel++) {
        pixels[k+channel] = Math.max(0, Math.min(255, Math.round(color[channel]+f)));
      }
      pixels[k+3] = 255;
    }
  }

  draw([14,14,986,555], -35,-28,'foot');
  draw([12,12,988,557], -28,-7,'base');
  draw([13,13,987,556], -7,-5,'lip');
  draw([20,20,980,549], -5,0,'floor');
  for (const {bounds,z,material} of solids) draw(bounds,0,z,material);

  // Rounded box and ellipsoid solids, ray intersection and fixed material shading.
  // Never create UVs on furniture. Every transmitted direct-light sample is visible source floor.
  const norm=Math.hypot(rayX,rayY,1);
  function shape(obj){
    const [l,t,r,b]=obj.bounds,bot=obj.bottom,top=obj.top,cx=(l+r)/2,cy=(t+b)/2,cz=(bot+top)/2,
      ax=(r-l)/2,ay=(b-t)/2,az=(top-bot)/2,rad=Math.min(obj.round||0,ax,ay,az);
    const x0=Math.max(0,Math.floor(u(l,b))),x1=Math.min(width,Math.ceil(u(r,t)));
    const y0=Math.max(0,Math.floor(w(l,t,top))),y1=Math.min(height,Math.ceil(w(r,b,bot)));
    for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
      const a=(i+.5-width/2)/scale,d=(j+.5-originY)/(scale*v);
      const x=model.width/2+c*a+s*d,y=model.height/2+c*d-s*a,p=j*width+i;
      const lo=Math.max(bot,(l-x)/rayX,(t-y)/rayY),hi=Math.min(top,(r-x)/rayX,(b-y)/rayY);
      if(hi<lo||hi<depth[p])continue;
      let z=hi,nx=0,ny=0,nz=0;
      if(obj.ellipsoid){
        const X=(x-cx)/ax,Y=(y-cy)/ay,Z=-cz/az,dx=rayX/ax,dy=rayY/ay,dz=1/az;
        const A=dx*dx+dy*dy+dz*dz,B=2*(X*dx+Y*dy+Z*dz),C=X*X+Y*Y+Z*Z-1,disc=B*B-4*A*C;
        if(disc<0)continue;z=(-B+Math.sqrt(disc))/(2*A);
        if(z<lo||z>hi+.05||z<depth[p])continue;
        nx=(x+rayX*z-cx)/(ax*ax);ny=(y+rayY*z-cy)/(ay*ay);nz=(z-cz)/(az*az);
      }else{
        let px=0,py=0,pz=0,qx=0,qy=0,qz=0,hit=false;
        for(let n=0;n<28&&z>=lo-.04&&z>=depth[p];n++){
          px=x+rayX*z-cx;py=y+rayY*z-cy;pz=z-cz;
          qx=Math.abs(px)-ax+rad;qy=Math.abs(py)-ay+rad;qz=Math.abs(pz)-az+rad;
          let dist=Math.hypot(Math.max(0,qx),Math.max(0,qy),Math.max(0,qz))+Math.min(0,Math.max(qx,qy,qz))-rad;
          if(dist<.055){hit=true;break}z-=Math.max(.055,dist/norm);
        }
        if(!hit)continue;
        if(Math.max(qx,qy,qz)>0){nx=Math.max(0,qx)*Math.sign(px);ny=Math.max(0,qy)*Math.sign(py);nz=Math.max(0,qz)*Math.sign(pz);}
        else if(qx>=qy&&qx>=qz)nx=Math.sign(px);else if(qy>=qz)ny=Math.sign(py);else nz=Math.sign(pz);
      }
      const m=Math.hypot(nx,ny,nz)||1;nx/=m;ny/=m;nz/=m;
      const key=Math.max(0,-.42*nx+.28*ny+.86*nz);
      const f=.64+.46*key+.028*Math.sin((x+rayX*z)*.20)*Math.cos((y+rayY*z)*.18);
      const k=p*4;for(let ch=0;ch<3;ch++)pixels[k+ch]=Math.min(255,Math.round(obj.col[ch]*f));
      pixels[k+3]=255;depth[p]=z;uv[p]=-1;
    }
  }
  for(const item of furniture)shape(item);

  function mesh(m){
    for(const tr of m.triangles){
      if(tr.mat.alpha<.5)continue;
      const pts=tr.p.map(pt=>[u(pt[0],pt[1]),w(pt[0],pt[1],pt[2]),pt[2]]),[a,b,d]=pts;
      const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0]))),x1=Math.min(width,Math.ceil(Math.max(a[0],b[0],d[0])));
      const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1]))),y1=Math.min(height,Math.ceil(Math.max(a[1],b[1],d[1])));
      const denom=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1]);if(Math.abs(denom)<1e-10)continue;
      const [n0,n1,n2]=tr.n,[t0,t1,t2]=tr.uv,mat=tr.mat,tex=mat.tex,kd=mat.kd;
      for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
        const X=i+.5,Y=j+.5,l0=((b[1]-d[1])*(X-d[0])+(d[0]-b[0])*(Y-d[1]))/denom,
          l1=((d[1]-a[1])*(X-d[0])+(a[0]-d[0])*(Y-d[1]))/denom,l2=1-l0-l1;
        if(l0<-.00001||l1<-.00001||l2<-.00001)continue;
        const z=l0*a[2]+l1*b[2]+l2*d[2],p=j*width+i;if(z<depth[p])continue;
        let nx=l0*n0[0]+l1*n1[0]+l2*n2[0],ny=l0*n0[1]+l1*n1[1]+l2*n2[1],nz=l0*n0[2]+l1*n1[2]+l2*n2[2];
        const len=Math.hypot(nx,ny,nz)||1;nx/=len;ny/=len;nz/=len;
        const key=Math.max(0,-.42*nx+.28*ny+.86*nz);
        const light=.67+.42*key;let color=kd.map(c=>255*c);
        if(tex){let U=l0*t0[0]+l1*t1[0]+l2*t2[0],V=l0*t0[1]+l1*t1[1]+l2*t2[1],tx=Math.min(tex.w-1,Math.floor((U-Math.floor(U))*tex.w)),ty=Math.min(tex.h-1,Math.floor((1-(V-Math.floor(V)))*tex.h)),k=(ty*tex.w+tx)*4;if(tex.data[k+3]<127)continue;
          if(mat.remap){const Y=(.2126*tex.data[k]+.7152*tex.data[k+1]+.0722*tex.data[k+2])/255;color=mat.remap.map(c=>c*(.82+.24*Y));}
          else color=color.map((c,ch)=>c*tex.data[k+ch]/255);
        }
        let k=p*4;for(let ch=0;ch<3;ch++)pixels[k+ch]=Math.min(255,Math.round(color[ch]*light));
        pixels[k+3]=255;uv[p]=-1;depth[p]=z;
      }
    }
  }
  for(const asset of imported)mesh(asset);

  async function render(mask) {
    const rgba = Buffer.from(pixels);
    for (let p=0; p<uv.length; p++) {
      const index = uv[p];
      if (index < 0 || !mask[index]) continue;
      const k = p*4, variation = tone[index];
      rgba[k] = Math.min(255, 262 + variation*.33);
      rgba[k+1] = 207 + variation*.52;
      rgba[k+2] = 101 + variation*.40;
    }
    return sharp(rgba, {raw}).resize(1680,1170)
      .webp({quality: 87, smartSubsample: true, effort: 4, alphaQuality: 100}).toBuffer();
  }
  render.diagnostics={uv, width,height,scale,originY};
  return render;
}
