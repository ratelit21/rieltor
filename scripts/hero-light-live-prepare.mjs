// Run from any directory. No downloads or edits to the authoring sources.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { matchingLightModel } from '../app/lib/plan-light.ts';
import { loadPlacements } from './hero-light-assets/placements.mjs';
import { furnishings } from './furniture.mjs';
import { openingGeometry } from './hero-light-openings.mjs';

const here = new URL('./', import.meta.url);
const root = new URL('../',here), out = new URL('public/images/hero-light/',root);
const read = p => readFileSync(new URL(p,root));
const hash = data => createHash('sha256').update(data).digest('hex');
const check = process.argv[2]==='--check';
assert(process.argv.length===(check?3:2),'Usage: node scripts/hero-light-live-prepare.mjs [--check]');
const expected = {
  "furniture.bin": {
    "file": "live-furniture.bin",
    "sha": "21371076dddd92ac96ed41f2ea466c4a484ec8ea23c83fba1d2f090e7b4094e3"
  },
  "model.json": {
    "file": "live-model.json",
    "sha": "6b121ca704cf75752d786151d05ce67652ae9669bfba4e7b4966340700ba5a33"
  },
  "outline.svg": {
    "file": "live-outline.svg",
    "sha": "07b48373a48a371930c58896d0c3fc673f8475dcf377c085b6ced7ea0d019f8c"
  },
  "LIVE-SOURCES.txt": {
    "file": "LIVE-SOURCES.txt",
    "sha": "68bd0d1c608da63167f7597f148bc7e42c909b52f7aea1309f9a2eb617ab26ee"
  },
  "THIRD_PARTY_NOTICES.txt": {
    "file": "THIRD_PARTY_NOTICES.txt",
    "sha": "68bd0d1c608da63167f7597f148bc7e42c909b52f7aea1309f9a2eb617ab26ee"
  }
};
const outputs = new Map();
const write=(logical,content)=>{
 const spec=expected[logical];assert(spec,logical);const bytes=Buffer.isBuffer(content)?content:Buffer.from(content);
 assert.equal(hash(bytes),spec.sha,'Generated '+logical+' differs from reviewed source');
 const dest=new URL(spec.file,out);
 if(check)assert(readFileSync(dest).equals(bytes),'Shipping asset differs: '+spec.file);
 outputs.set(dest,bytes);console.log(spec.file,bytes.length,hash(bytes));
};
// Reviewed real WebGL first-frame capture and exact library license are never regenerated.
const poster=read('public/images/hero-light/live-poster-0800.webp');
assert.equal(hash(poster),'d6bc57d0f1a620f5ccb56fe57d386b1601b4d839becb62cb275fba3884e71293');
assert.equal(poster.length,55904);
const posterInfo=await sharp(poster).metadata();assert.deepEqual([posterInfo.format,posterInfo.width,posterInfo.height,posterInfo.hasAlpha],['webp',1560,1300,true]);
assert.equal(JSON.parse(read('node_modules/three/package.json')).version,'0.187.0');
assert.equal(hash(read('node_modules/three/build/three.module.js')),'104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341');
assert.equal(hash(read('node_modules/three/build/three.core.js')),'613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578');
const license=read('node_modules/three/LICENSE');assert.equal(hash(license),'8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc');
assert(read('public/images/hero-light/THREE-LICENSE.txt').equals(license));
const solver = read('app/lib/plan-light.ts');
assert.equal(hash(solver), '73263d47345d87d3134a8a48394987e71691f4b3be7c0800c5ec1d394fb218ab');
const manifest = read('scripts/hero-light-assets/asset-manifest.json');
assert.equal(hash(manifest), 'c049f86a57d2551386f06fb450bc01f78b9b07619647e67a22c2c97ba4eb9516');
for (const [file, digest] of Object.entries(JSON.parse(manifest))) assert.equal(hash(read(file)), digest, file);
const openingManifest=read('scripts/hero-light-assets/opening-manifest.json');assert.equal(hash(openingManifest),'063ae447a2c8208c414471125109af9ca966f215fec5d62ebf2c898fd611f6a2');
for(const [file,digest] of Object.entries(JSON.parse(openingManifest)))assert.equal(hash(read(file)),digest,file);
for(const name of ['door','window_2x1_with_sliders'])assert(read('public/images/hero-light/models/'+name+'/LICENSE.TXT').equals(read('scripts/hero-light-assets/models/'+name+'/LICENSE.TXT')));
const entries = JSON.parse(read('app/lib/catalogue.json')).filter(p => p.slug === 'primer-planirovki');
assert.equal(entries.length, 1);
const [entry] = entries;
const {assetHash, revision, ...source} = entry.lightModel;
assert.equal(assetHash, 'c192e194a99588b5e0a311fdf1e808be1fe3d83b7f61f5bdea474e52a9042694');
assert.equal(hash(read('public' + entry.plan)), assetHash);
assert.equal(revision, '7dc4ebe09dbc9d1c206a1e795cc2a718a6371e7768097e2004f6282c871a6649');
assert.equal(hash(JSON.stringify(source)), revision);
assert.deepEqual([entry.area,source.demonstration,source.walls.length,source.regions.length], [55,true,25,4]);
const model = matchingLightModel(entry);
assert(model);

// Quantised indexed source vertices: 0.1 plan px (≈1 mm), signed normal, sRGB.
// Plan y points down. Rotate the original south-backed sofa a quarter turn,
// then rotate to face west, nearer the living-room centre and clear of door sweep.
const meshes = await loadPlacements();
const bedShift=-23.8;
assert.deepEqual(meshes.map(m=>m.count), [11920,6300,15852,12,3073]);
const vertices = [], indices = [], lookup = new Map(), parts = [];
const byte = v => Math.max(0, Math.min(255, Math.round(v)));
function albedo(mat,[u,v]) {
  const {tex,kd,remap} = mat;
  if (!tex) return kd.map(k=>byte(k*255));
  const x = Math.floor((u-Math.floor(u))*tex.w);
  const y = Math.min(tex.h-1, Math.floor((1-v+Math.floor(v))*tex.h));
  const i = (x+y*tex.w)*4;
  if (remap) {
    const luma = (.2126*tex.data[i]+.7152*tex.data[i+1]+.0722*tex.data[i+2])/255;
    return remap.map(c=>byte(c*(.82+.24*luma)));
  }
  return kd.map((k,j)=>byte(tex.data[i+j]*k));
}
for (const mesh of meshes) {
  const sofa = mesh.name === 'burlap_sofa';
  const cooktop = mesh.name === 'induction-cooker-4-zones';
  const start = indices.length;
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (const tri of mesh.triangles) for (let i=0;i<3;i++) {
    const [x,y,z] = tri.p[i], [nx,ny,nz] = tri.n[i];
    const p = sofa ? [320+(y-459.291),434-(x-246.1685),z] : cooktop ? [y-10,235-x,z] : mesh.name==='bed1' ? [x+bedShift,y,z] : [x,y,z];
    const n = sofa ? [ny,-nx,nz] : cooktop ? [ny,-nx,nz] : [nx,ny,nz];
    for (let a=0;a<3;a++) { min[a]=Math.min(min[a],p[a]); max[a]=Math.max(max[a],p[a]); }
    const row = [...p.map(t=>Math.round(t*10)), ...n.map(t=>Math.round(t*127)), ...albedo(tri.mat,tri.uv[i])];
    assert(row.every(Number.isFinite));
    const key = row.join(',');
    if (!lookup.has(key)) {lookup.set(key,vertices.length); vertices.push(row);}
    indices.push(lookup.get(key));
  }
  const archive='models/'+mesh.name+'/'+(mesh.name==='bed1'?'License.txt':'LICENSE.TXT');
  assert.equal(hash(read('public/images/hero-light/'+archive)),hash(read('scripts/hero-light-assets/'+archive)));
  parts.push({name:mesh.name,start,count:indices.length-start,min,max,
    license:mesh.lic,archive,describedby:'THIRD_PARTY_NOTICES.txt'});
}
assert(vertices.length < 65536);
// Three zero-length bed normals also exist in the frozen geometry. Average
// adjacent valid normals in this derived buffer only, preserving every index.
const repairs=new Map();
for(const [i,v] of vertices.entries()) if(!Math.hypot(...v.slice(3,6))) repairs.set(i,[0,0,0]);
assert.equal(repairs.size,3);
for(const [i,a] of indices.entries()) if(repairs.has(a)) {
  const part=parts.find(p=>p.start<=i&&i<p.start+p.count);
  assert.equal(part.name,'bed1');
  const first=i-i%3;
  for(let k=first;k<first+3;k++) for(let j=0;j<3;j++)
    repairs.get(a)[j]+=vertices[indices[k]][3+j];
}
for(const [i,n] of repairs) {
  const length=Math.hypot(...n);
  assert(length>0);
  vertices[i].splice(3,3,...n.map(v=>Math.round(v*127/length)));
}
const furnitureBinary = Buffer.alloc(vertices.length*12+indices.length*2);
vertices.forEach((v,i)=>{
  for (let j=0;j<3;j++) {
    furnitureBinary.writeUInt16LE(v[j],i*12+2*j);
    furnitureBinary.writeInt8(v[j+3],i*12+6+j);
    furnitureBinary.writeUInt8(v[j+6],i*12+9+j);
  }
});
indices.forEach((v,i)=>furnitureBinary.writeUInt16LE(v,vertices.length*12+2*i));
const openings=await openingGeometry(model);
const opaque={offset:furnitureBinary.length,vertexCount:openings.opaque.vertexCount,indexCount:openings.opaque.indexCount};
const glass={offset:opaque.offset+openings.opaque.data.length,vertexCount:openings.glass.vertexCount,indexCount:openings.glass.indexCount};
const binary=Buffer.concat([furnitureBinary,openings.opaque.data,openings.glass.data]);
write('furniture.bin',binary);

let fittings = furnishings().filter(({id})=>id==='bed pillow' ||
  !/console|TV |sofa|upholstered|seat cushion|back cushion|scatter cushion|bed|mattress|duvet|induction cooktop|burner|ceramic vessel lip|basin interior|basin drain|vanity tap|toilet|cistern flush|seat ring|recessed bowl/.test(id));
// Place the kitchen on solid wall sections, preserving both real window openings.
// The left two existing cabinets rotate as a unit (including oven and imported cooktop);
// three on the right remain on the solid north run. The old middle-over-window cabinet
// is omitted, no fictional replacement. Window bay x54.6..198.3 and west y212.6..356.3 stay open.
fittings=fittings.filter(item=>{
  const id=item.id,[l,t,r,b]=item.bounds;
  if(id==='kitchen toe kick'||id==='limestone worktop')return false;
  if(!/^(cabinet|oven|brushed handle)/.test(id))return true;
  if(l>=176&&l<230)return false;
  if(l<176){item.bounds=[t-10,235-r,b-10,235-l];}
  return true;
});
for (const item of fittings) {
  if (/^cabinet/.test(item.id)) item.col=item.id==='cabinet face'?[193,181,160]:[160,144,122];
  if (item.id==='bed pillow') {
    // The imported mattress rises to 0.49 m at its head.
    item.bottom=43; item.top=57;
    item.bounds=item.bounds[0]<850 ? [812,74,864,105] : [870,74,922,105];
    item.bounds=item.bounds.map((v,i)=>i%2?v:v+bedShift);
  }
  if (/table|book|ceramic bowl/.test(item.id)) {
    const [l,t,r,b]=item.bounds;
    item.bounds=[205-(b-361),434+(l-222),205-(t-361),434+(r-222)];
  }
}
function add(id,bounds,bottom,top,col,round) { fittings.push({id,bounds,bottom,top,col,round}); }
add('kitchen toe kick west',[52,62,100,173],0,9,[109,79,61]);
add('kitchen toe kick north',[232,62,443,110],0,9,[109,79,61]);
add('limestone worktop west',[49.5,59.5,106.7,175.5],83,90,[223,210,185],2);
add('limestone worktop north',[230,59.5,445.8,116.7],83,90,[223,210,185],2);
add('console base',[427,295,461,390],0,7,[91,63,45]);
add('console walnut',[421,290,464,395],7,37,[154,103,71]);
for (const y of [291,343]) add('console door',[420,y,422,y+50],9,35,[185,142,101]);
add('console stone',[419,289,465,396],37,40,[222,210,186]);
add('TV stand',[436,324,456,361],40,42,[51,48,46]);
add('TV neck',[446,338,450,347],42,51,[51,48,46]);
add('TV case',[444,293,449,392],48,105,[42,38,38]);
add('TV screen west',[443,295,444,390],50,103,[64,69,72]);
for(const f of fittings.filter(x=>/^(console|TV )/.test(x.id))){
 const [l,t,r,b]=f.bounds;f.bounds=[508-r,776.5-b,508-l,776.5-t];
 if(f.id==='TV screen west')f.id='TV screen east';
}
// Shallow storage against the bedroom partition. Recessed plinth, split
// flush fronts and paired brass pulls face the clear space to plan north.
const oak=[170,126,88], walnut=[112,77,54], brass=[180,142,83], sage=[121,141,121];
// Low chest of drawers on the same solid bedroom south-wall footprint.
// It reads as useful fitted storage in section without a tall brown tower
// obscuring the source east-window evening light. Front faces the room (north).
add('dresser recessed plinth',[703,235,767,272],0,7,walnut);
add('dresser body',[701,235,769,273],7,83,[177,164,143]);
add('dresser left edge',[700,235,703,274],7,83,[190,148,104]);
add('dresser right edge',[767,235,770,274],7,83,[190,148,104]);
add('dresser finished back',[703,272,767,274],9,81,[198,184,158],1);
add('dresser cap',[700,232,770,274],83,88,[203,166,121],1.7);
for(const [lo,hi] of [[10,32],[35,56],[59,80]]) {
  add('dresser drawer front',[703,232,767,235],lo,hi,[209,194,167],.9);
  add('dresser pull',[729,230,741,232],hi-8,hi-6,brass,.5);
}
add('dresser folded linen',[710,240,730,260],88,92,[229,220,199],1.9);
add('dresser small book',[741,240,757,251],88,90,[112,131,112],.8);

// Two opposed places on the short ends. Shapes are batched at runtime.
function detail(id,bounds,bottom,top,col,shape,round) {
  fittings.push({id,bounds,bottom,top,col,shape,round});
}
detail('dining top',[224,213,334,277],68,72,[199,151,105],'soft',11);
detail('dining apron',[232,221,326,269],62,68,oak,'soft',6);
for(const x of [235,323]) for(const y of [224,266])
  detail('dining leg',[x-3,y-3,x+3,y+3],0,64,walnut,'leg');
for(const [side,x,dir] of [['west',177,1],['east',381,-1]]) {
  function chair(id,a,b,t,d,lo,hi,col,shape,round) {
    const [l,r]=[x+a*dir,x+b*dir].sort((a,b)=>a-b);
    detail('chair '+side+' '+id,[l,t,r,d],lo,hi,col,shape,round);
  }
  for(const y of [230,260]) {
    for(const a of [5,35]) chair('leg',a,a+4,y-2,y+2,0,39,walnut,'leg');
    chair('stile',4,8,y-2,y+2,37,72,walnut,'leg');
  }
  chair('rail',3,41,226,264,36,40,oak,'soft',6);
  chair('seat',2,43,225,265,40,46,sage,'soft',8);
  chair('back',0,6,225,267,55,79,sage,dir>0?'curveEast':'curveWest',3);
}
const meta = {model,parts,vertexCount:vertices.length,indexCount:indices.length,furnitureBytes:furnitureBinary.length,binaryBytes:binary.length,openingMeshes:{opaque,glass},openingParts:openings.parts,fittings,
  solverHash:hash(solver),binaryHash:hash(binary)};
write('model.json',JSON.stringify(meta));
const credits=(read('public/images/hero-light/SOURCES.txt').toString()
  .split('Fixed baked cutaway;')[0]+'\n').split('MEBLIROVKA —')[1]
  .replaceAll('placed within the source contour, fixed studio material lighting','placed in the illustrative layout, real-time lighting')
  .replace('on original kitchen run','on rotated west kitchen run');
assert.equal((credits.match(/Exact source:/g)||[]).length,5);
const openingCredits=Object.values(openings.sources).map(a=>a.title+' — Space Mushrooms <info@sweethome3d.com> and Scopia Visual Interfaces Systems, s.l. (http://www.scopia.es). CC BY 3.0 Unported https://creativecommons.org/licenses/by/3.0/. Exact source: '+a.source+'; ZIP SHA256: '+a.zipSHA256+'; archive license: models/'+a.file+'/LICENSE.TXT; adapted scale to source sill/head/aperture, material palette/glass opacity, door orientation/hinged leaf and quantized visible noncasting geometry.').join('\n\n');
const notices=`Interactive 55 m² cutaway — source credits. No endorsement implied.
Only the named models carry the archive licences below. Each part of live-furniture.bin
is identified by name and index range in live-model.json. The five furniture models and two opening models were indexed,
quantised and shaded using sampled vertex colours. Sofa rotated to face east-to-west TV at solid west wall, TV/console rotated and relocated
away from doorway, coffee group translated, induction unit rotated and moved, bed1 translated 23.8 plan pixels west with its supporting pillows.
Three degenerate bed1 vertex normals were averaged from neighbours.
The two upholstered dining chairs, dining table and low bedroom chest of drawers are original procedural
fittings. The source walls and solar solver are unchanged. Full visible window and door meshes use exact source aperture geometry; display frames/doors
cast no shadows and optical shell is unchanged. No measured insolation claim.

MEBLIROVKA —`+credits+
  '\nOPENINGS — '+openingCredits+'\n\n'+
  'Three.js 0.187.0 MIT — THREE-LICENSE.txt. Onest — ../../fonts/OFL-Onest.txt.\n\nThe live-model.json parts and openingParts point to THIRD_PARTY_NOTICES.txt. These archive licences apply only to the named model derivatives, not the whole website. The single actual live-poster-0800.webp is for loading or no-WebGL fallback only.\n';
for(const file of ['LIVE-SOURCES.txt','THIRD_PARTY_NOTICES.txt']) write(file,notices);
// Default, scriptless fallback is a newly derived outline, with no old furniture.
const lines = model.walls.map(({a,b,exterior,openings})=>{
  const opening = openings[0]?.kind;
  if (opening==='door') return '';
  return '<path d="M'+a.join(' ')+'L'+b.join(' ')+'" stroke="'+(opening?'#dca762':'#f5e5ce')+'" stroke-width="'+(opening?5:exterior?19:11)+'"/>';
});
write('outline.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 569"><rect x="31" y="31" width="938" height="507" fill="#ffffff" opacity=".045"/>'+lines.join('')+'</svg>');
console.log(JSON.stringify({revision, vertices:vertices.length, triangles:indices.length/3,bytes:binary.length,parts},null,2));

if(!check)for(const [dest,bytes] of outputs)writeFileSync(dest,bytes);
console.log(check?'PASS: exact live assets, source meshes, WebGL poster, licenses and renderer dependency (read-only)':'PASS: exact scene assets written');
