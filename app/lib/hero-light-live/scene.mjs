import * as T from 'three';
import { solarDirection } from '../plan-light.ts';

export const date = '2026-06-21';
export const home = 25 * Math.PI / 180;
const up = new T.Vector3(0,1,0);
const center = new T.Vector3(0,.52,0);
const rad = Math.PI/180;
const clamp = T.MathUtils.clamp;
export const limits = {low:14, high:87, near:1.18, far:.78};
const homePitch=50;
const xyz = (x,y,z) => new T.Vector3(x,y,z);
const color = c => Array.isArray(c) ? new T.Color().setRGB(...c.map(k=>k/255),T.SRGBColorSpace) : new T.Color(c);
const leg = new T.CylinderGeometry(.5,.32,1,12);
const box = new T.BoxGeometry(), ball = new T.SphereGeometry(.5,16,10);

// Build the rounded edges in local metres before scaling into a batch.
function rounded(w,h,d,radius,style) {
  // Independent radii allow a broad corner in plan and a fine eased edge.
  const shape=new T.BoxGeometry(1,1,1,7,5,7);
  const p=shape.attributes.position,n=shape.attributes.normal;
  const scale=xyz(w,h,d), half=scale.clone().multiplyScalar(.5);
  const r=style==='soft' ? xyz(radius,Math.min(.022,h*.44),radius)
    : xyz(radius,radius,radius);
  r.min(half.clone().multiplyScalar(.95));
  const inner=half.clone().sub(r), negative=inner.clone().negate();
  for(let i=0;i<p.count;i++) {
    const v=new T.Vector3().fromBufferAttribute(p,i);
    for(const axis of ['x','y','z']) {
      const t=v[axis], first=axis==='y'?.1:1/14;
      v[axis]=Math.sign(t)*(inner[axis]+r[axis]*Math.max(0,Math.abs(t)-first)/(.5-first));
    }
    const base=v.clone().clamp(negative,inner);
    const unit=v.sub(base).divide(r).normalize();
    const local=base.add(unit.clone().multiply(r));
    const normal=unit.divide(r);
    if(style==='curveEast'||style==='curveWest') {
      // Wrap the upholstered back around the seat and rake it away from the table.
      const sign=style==='curveEast'?1:-1;
      local.x+=sign*(.045*(local.z/half.z)**2+.08*(half.y-local.y));
      normal.z-=sign*.09*local.z/(half.z**2)*normal.x;
      normal.y+=sign*.08*normal.x;
    }
    local.divide(scale);normal.multiply(scale).normalize();
    p.setXYZ(i,local.x,local.y,local.z);
    n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  return shape;
}

// Batch fixed fittings to keep the render path small. World axes are X, height, plan Y.
class Batch {
  pos=[]; norm=[]; rgb=[]; idx=[]; bounds=[];
  add(x,y,z,w,h,d,tint,shape=box) {
    const base=this.pos.length/3, p=shape.attributes.position, n=shape.attributes.normal;
    const c=color(tint), v=new T.Vector3();
    const min=xyz(Infinity,Infinity,Infinity),max=xyz(-Infinity,-Infinity,-Infinity);
    for(let i=0;i<p.count;i++) {
      const px=x+p.getX(i)*w,py=y+p.getY(i)*h,pz=z+p.getZ(i)*d;
      this.pos.push(px,py,pz);
      min.min(v.set(px,py,pz));max.max(v);
      v.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize();
      this.norm.push(v.x,v.y,v.z);
      // A subtle darker foot on joinery and plaster.
      const k=(.88+.24*p.getY(i))*(1+.07*v.x-.035*v.z);
      this.rgb.push(c.r*k,c.g*k,c.b*k);
    }
    for(const i of shape.index.array) this.idx.push(base+i);
    this.bounds.push({min,max});
  }
  mesh(name,cast,options={}) {
    const g=new T.BufferGeometry();
    for(const [key,data] of [['position',this.pos],['normal',this.norm],['color',this.rgb]]) {
      g.setAttribute(key,new T.Float32BufferAttribute(data,3));
    }
    g.setIndex(this.idx);
    const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.79,...options}));
    m.name=name; m.castShadow=cast; m.receiveShadow=true;
    return m;
  }
}

function packedMesh(meta,bytes,spec,options={}) {
  const {width,height,pixelsPerMeter:s}=meta.model,{vertexCount:n,indexCount,offset=0}=spec;
  if(offset<0||offset%2||offset+n*12+indexCount*2>bytes.byteLength)throw Error('Incomplete indexed mesh');
  const data=new DataView(bytes,offset,n*12+indexCount*2), p=new Float32Array(n*3), normal=new Int8Array(n*3), rgb=new Float32Array(n*3);
  const c=new T.Color();
  for(let i=0;i<n;i++) {
    const j=i*12;
    p.set([(data.getUint16(j,true)/10-width/2)/s,data.getUint16(j+4,true)/10/s,(data.getUint16(j+2,true)/10-height/2)/s],i*3);
    normal.set([data.getInt8(j+6),data.getInt8(j+8),data.getInt8(j+7)],i*3);
    c.setRGB(data.getUint8(j+9)/255,data.getUint8(j+10)/255,data.getUint8(j+11)/255,T.SRGBColorSpace).toArray(rgb,i*3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(p,3));
  geo.setAttribute('normal',new T.BufferAttribute(normal,3,true));
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset+n*12,indexCount),1));
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.71,side:T.DoubleSide,...options}));
  mesh.receiveShadow=true;
  return mesh;
}

function imported(meta,bytes) {
  if(meta.binaryBytes!==bytes.byteLength||meta.furnitureBytes!==meta.vertexCount*12+meta.indexCount*2)throw Error('Incomplete scene data');
  const mesh=packedMesh(meta,bytes,meta);
  mesh.userData={describedby:'THIRD_PARTY_NOTICES.txt',parts:meta.parts};
  mesh.name='Scopia furniture';mesh.castShadow=true;return mesh;
}
function importedOpenings(meta,bytes) {
  const {opaque,glass}=meta.openingMeshes;
  if(opaque.offset!==meta.furnitureBytes||glass.offset!==opaque.offset+opaque.vertexCount*12+opaque.indexCount*2||glass.offset+glass.vertexCount*12+glass.indexCount*2!==bytes.byteLength)throw Error('Incomplete opening data');
  const frames=packedMesh(meta,bytes,opaque,{roughness:.68});
  const pane=packedMesh(meta,bytes,glass,{transparent:true,opacity:.12,depthWrite:false,roughness:.15});
  frames.name='Full visible licensed window and door assemblies';pane.name='Full visible licensed window glazing';
  for(const object of [frames,pane]){object.castShadow=false;object.userData={describedby:'THIRD_PARTY_NOTICES.txt',parts:meta.openingParts}}
  return {frames,glass:pane};
}

// A single unlit material source generated from dimensions, never from time or the plan image.
// The floor receives all direct illumination from the same WebGL light as the fittings.
export function flooring(meta) {
  const {model,parts,fittings}=meta, {width:w,height:h}=model;
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  let seed=127;
  const random=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296;
  ctx.fillStyle='#987350';ctx.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=18) for(let x=-Math.floor(random()*154);x<w;x+=154) {
    const a=Math.round(12*random());
    ctx.fillStyle='rgb('+(197+a)+','+(158+a)+','+(117+a)+')';ctx.fillRect(x,y,153.4,17.4);
    for(let s=0;s<28;s++) {
      ctx.fillStyle=random()>.5?'#77513217':'#ffecd925';
      ctx.fillRect(x+random()*76,y+random()*17,15+random()*60,.75);
    }
  }
  ctx.fillStyle='#ad9f89';ctx.fillRect(605,285,365,254);
  for(let y=285;y<540;y+=52) for(let x=605;x<970;x+=52) {
    ctx.fillStyle=random()>.5?'#dccfb9':'#d7cbb7';ctx.fillRect(x,y,51.25,51.25);
  }
  // Diffuse contact falloff only at permanent footprints, independent of the sun.
  ctx.fillStyle='#36251b';ctx.shadowColor='#291c18';
  function contact(l,t,r,b,blur,opacity) {
    ctx.globalAlpha=opacity;ctx.shadowBlur=blur;ctx.fillRect(l,t,r-l,b-t);
  }
  for(const {a,b,openings,exterior} of model.walls) {
    if(openings[0]?.kind==='door'&&!exterior) continue;
    const d=exterior?9:5;
    contact(Math.min(a[0],b[0])-d,Math.min(a[1],b[1])-d,Math.max(a[0],b[0])+d,Math.max(a[1],b[1])+d,20,.62);
  }
  for(const {min,max} of parts) if(!min[2]) contact(min[0]+3,min[1]+3,max[0]-3,max[1]-3,15,.53);
  for(const f of fittings) if(f.bottom===0||f.id==='rounded coffee table') contact(...f.bounds,12,f.bottom ? .14 : .44);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function build(meta,bytes,compact=false) {
  const {model,fittings}=meta;
  const {width,height,pixelsPerMeter:s,ceiling,walls}=model;
  const X=x=>(x-width/2)/s, Z=y=>(y-height/2)/s;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-7,7,5,-5,.1,50);
  const solid=new Batch(), hidden=new Batch(), joinery=new Batch();
  const halfX=Math.max(...walls.flatMap(w=>[X(w.a[0]),X(w.b[0])]));
  const halfZ=Math.max(...walls.flatMap(w=>[Z(w.a[1]),Z(w.b[1])]));
  const W=2*halfX,D=2*halfZ;
  // Thin, two-sided optical shell follows the solver's wall centre lines.
  hidden.add(0,ceiling+.009,0,W+.012,.018,D+.012,0xffffff);
  for(const {a,b,exterior,openings} of walls) {
    const alongX=a[1]===b[1];
    if(!alongX && a[0]!==b[0]) throw Error('Expected axis-aligned source');
    const length=Math.hypot(b[0]-a[0],b[1]-a[1])/s;
    const t=exterior ? .20 : .12;
    // Fixed asymmetric architectural section (display only): low right-front
    // and bedroom/bath divider preserve the evening beam at the home view.
    const top=exterior ? (alongX && a[1]>500 && Math.max(a[0],b[0])>500 ? .43 : 1.06)
      : (alongX?.35:(a[0]<500?.69:.79));
    function segment(batch,start,end,lo,hi,depth,c,extend=0) {
      if(end<=start || hi<=lo) return;
      const mid=(start+end)/2, size=(end-start)*length+extend;
      batch.add(X(a[0]+(b[0]-a[0])*mid),(lo+hi)/2,Z(a[1]+(b[1]-a[1])*mid),
        alongX?size:depth,hi-lo,alongX?depth:size,c);
    }
    function wall(l,r) {
      segment(hidden,l,r,0,ceiling,.012,0xffffff,.012);
      segment(solid,l,r,0,top,t,0xe3cfb2,t);
      segment(solid,l,r,top,top+.018,t+.005,0xf5dfbd,t+.005);
      segment(solid,l,r,.005,.075,t+.023,0xab8766,t);
    }
    let prev=0;
    for(const {from,to,kind,sill,head,frame} of openings) {
      wall(prev,from);prev=to;
      // Preserve the wall's architectural section around the actual fitted opening.
      // Narrow plaster jamb returns are OUTSIDE the clear source aperture, and
      // the lintel starts ABOVE its true head. All of these belong to display only:
      // the full optical shell below is unchanged and remains the sole wall caster.
      const jamb=(exterior?.17:.12)/length, lintel=kind==='window'?.15:.145;
      const reveal=t+.018,cap=head+lintel;
      segment(solid,from-jamb,from,0,cap,reveal,0xe3cfb2);
      segment(solid,to,to+jamb,0,cap,reveal,0xe3cfb2);
      segment(solid,from,to,head,cap,reveal,0xe3cfb2);
      segment(solid,from-jamb,to+jamb,cap,cap+.018,reveal+.003,0xf5dfbd);
      if(kind==='door') {
        segment(hidden,from,to,exterior?0:head,ceiling,.012,0xffffff);
        segment(solid,from,to,0,.014,t,0xb18a63);
        // Full visible fitted door is in the separate noncasting asset mesh.
        continue;
      }
      segment(hidden,from,to,0,sill,.012,0xffffff);
      segment(hidden,from,to,head,ceiling,.012,0xffffff);
      // Decorative rails are visible only. The optical opening spans sill to head.
      // Full-height visible window assembly replaces the old cut glazing.
      segment(solid,from,to,0,sill,t,0xd1b795);
      // Sill trim sits below the actual licensed frame.
      segment(solid,from,to,sill-.022,sill,t+.035,0xf7e4c8);
    }
    wall(prev,1);
  }
  solid.add(0,-.074,0,W+.28,.14,D+.28,0xb18c69);
  solid.add(0,-.165,0,W+.41,.058,D+.41,0x906046);
  solid.add(0,-.245,0,W+.35,.105,D+.35,0x5b3930);
  for(const {id,bounds:[l,t,r,b],bottom,top,col,ellipsoid,round,shape:style} of fittings) {
    const w=(r-l)/s,h=(top-bottom)/s,d=(b-t)/s;
    const shaped=style || /pillow|rounded coffee table|worktop|counter|porcelain tray|console stone|dresser (drawer|pull|cap|finished back|folded linen|small book)/.test(id);
    const shape=style==='leg'?leg:ellipsoid?ball:shaped?rounded(w,h,d,(round||1)/s,style):box;
    joinery.add(X((l+r)/2),(bottom+top)/2/s,Z((t+b)/2),w,h,d,col,shape);
  }
  const shell=hidden.mesh('Full-height source shell',true,{side:T.DoubleSide});
  shell.layers.set(1);shell.receiveShadow=false;
  const display=solid.mesh('Section',false), {frames,glass}=importedOpenings(meta,bytes);
  const furniture=imported(meta,bytes), cabinets=joinery.mesh('Joinery',true);
  const floor=new T.Mesh(new T.PlaneGeometry(width/s,height/s),new T.MeshStandardMaterial({roughness:.76}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.name='Floor';
  // Crop the floor to the exterior centre lines, preserving original UVs.
  const positions=floor.geometry.attributes.position, uv=floor.geometry.attributes.uv;
  for(let i=0;i<positions.count;i++) {
    const x=Math.sign(positions.getX(i))*halfX, y=Math.sign(positions.getY(i))*halfZ;
    positions.setXY(i,x,y);uv.setXY(i,.5+x*s/width,.5+y*s/height);
  }
  const sky=new T.HemisphereLight(0xfff9f2,0xc4b7aa,1.9);
  const sun=new T.DirectionalLight(0xfff6ea,5);
  sun.castShadow=true;sun.target.position.set(0,1,0);
  const shadow=sun.shadow, res=compact?1024:2048;
  shadow.mapSize.set(res,res);
  Object.assign(shadow.camera,{left:-6.25,right:6.25,top:6.25,bottom:-6.25,near:11,far:25});
  shadow.camera.layers.enable(1);shadow.camera.updateProjectionMatrix();
  shadow.radius=compact?3.5:7;shadow.bias=-.00012;shadow.normalBias=.007;
  shadow.autoUpdate=false;
  scene.add(sky,sun,sun.target,shell,display,frames,glass,floor,furniture,cabinets);
  function time(minutes) {
    const solar=solarDirection(date,minutes,model.north,model.location);
    const e=solar.elevation, c=Math.cos(e);
    const dir=xyz(solar.x*c,Math.sin(e),solar.y*c);
    sun.position.copy(sun.target.position).addScaledVector(dir,18);
    sun.intensity=5.1*T.MathUtils.smoothstep(e,0,.31);
    sun.color.set(0xffe6ca).lerp(color(0xfff9f0),T.MathUtils.smoothstep(e,0,.77));
    sky.intensity=1.04+.94*T.MathUtils.smoothstep(e,-.14,.28);
    shadow.needsUpdate=true;
    return {minutes,solar,vector:dir.toArray()};
  }
  // Fit the visible architectural section, never the invisible optical roof.
  // The maximum of a linear orthographic projection lies at a box corner.
  const corners=[];
  function appendBounds({min,max}) {
    for(const x of [min.x,max.x]) for(const y of [min.y,max.y]) for(const z of [min.z,max.z])corners.push(xyz(x,y,z));
  }
  // Fit each authored component's actual bounding corners, not a fictional
  // giant cuboid joining the plinth corner to a distant high lintel.
  for(const bounds of [...solid.bounds,...joinery.bounds])appendBounds(bounds);
  for(const part of [...meta.parts,...meta.openingParts]) {
    const {min,max}=part.bounds??part;
    appendBounds({min:xyz(X(min[0])-.001,min[2]/s-.001,Z(min[1])-.001),
      max:xyz(X(max[0])+.001,max[2]/s+.001,Z(max[1])+.001)});
  }
  appendBounds(new T.Box3().setFromObject(floor));
  // One fixed safe envelope over EVERY allowed yaw and pitch. For q relative
  // to the static target, horizontal max is r=hypot(q.x,q.z), and vertical
  // max over yaw is r*sin(elevation)+abs(q.y)*cos(elevation).
  // Its maximum in the pitch interval is atan2(r,abs(q.y)), clamped.
  let maxR=0,maxV=0;
  for(const p of corners){
    const r=Math.hypot(p.x-center.x,p.z-center.z),h=Math.abs(p.y-center.y);
    const phi=clamp(Math.atan2(r,h),limits.low*rad,limits.high*rad);
    maxR=Math.max(maxR,r);maxV=Math.max(maxV,r*Math.sin(phi)+h*Math.cos(phi));
  }
  const point=xyz(0,0,0);
  function orbit(angle,aspect,pitch=homePitch,zoom=1) {
    const elevation=clamp(pitch,limits.low,limits.high)*rad, r=18*Math.cos(elevation);
    camera.position.set(r*Math.sin(angle),18*Math.sin(elevation),r*Math.cos(angle)).add(center);
    camera.up.copy(up);camera.lookAt(center);camera.updateMatrixWorld();
    const vh=2*Math.max(maxR/aspect,maxV,4.7/aspect,3.55)*limits.near/(.963*clamp(zoom,limits.far,limits.near));
    Object.assign(camera,{left:-aspect*vh/2,right:aspect*vh/2,top:vh/2,bottom:-vh/2});
    camera.updateProjectionMatrix();
  }
  function extent() {
    let max=0;
    for(const corner of corners) {
      point.copy(corner).project(camera);
      max=Math.max(max,Math.abs(point.x),Math.abs(point.y),Math.abs(point.z));
    }
    return max;
  }
  return {scene,camera,model,sun,sky,floor,shell,display,frames,glass,furniture,cabinets,time,orbit,extent,fitEnvelope:{maxR,maxV}};
}

export function dayMinute(from,elapsedMs) {
  return Math.min(1439,from+Math.max(0,elapsedMs)*1439/55000);
}
export function hhmm(minute) {
  const m=Math.round(minute), two=n=>String(n).padStart(2,'0');
  return two(Math.floor(m/60))+':'+two(m%60);
}

