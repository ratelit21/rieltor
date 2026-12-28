// Fixed authored placement of the two licensed opening meshes.
// Source x/y in plan pixels, object y is height. Only visible geometry, no optical cast.
import assert from 'node:assert/strict';
import path from 'node:path';
import {readObj} from './hero-light-assets/obj-loader.mjs';
const library=path.join(path.dirname(new URL(import.meta.url).pathname),'hero-light-assets','models');
const normalize=v=>{const n=Math.hypot(...v);assert(n>1e-10,'Opening mesh normal');return v.map(x=>x/n)};
const vecsub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sources={
 door:{title:'Door',file:'door',triangles:3072,zipSHA256:'a187d1f4aee33e4b47737fe0983ea634d89a1ed0e4e5d233b7d9b908fe385076',source:'https://www.sweethome3d.com/wp-content/themes/sweet-home-3d/theme/assets/models/scopia/door.zip'},
 window:{title:'Window 2x1 with sliders',file:'window_2x1_with_sliders',triangles:484,zipSHA256:'9a0fba6c9d5968af8560bf763ea5e8edae1b7ac66058fc673b625d42504d1a88',source:'https://www.sweethome3d.com/wp-content/themes/sweet-home-3d/theme/assets/models/scopia/window_2x1_with_sliders.zip'}
};
export async function openingGeometry(model){
 const objs={};for(const [kind,s] of Object.entries(sources)){let folder=path.join(library,s.file);const o=await readObj(path.join(folder,s.file+'.obj'),folder);assert(o.tris.length===s.triangles&&!o.notes.length);objs[kind]=o}
 const lanes={opaque:{verts:[],indices:[],index:new Map()},glass:{verts:[],indices:[],index:new Map()}},parts=[];
 const s=model.pixelsPerMeter; 
 function packed(lane,position,normal,col){
   const row=[...position.map(n=>Math.round(n*10)),...normal.map(n=>Math.round(n*127)),...col];
   assert(row.every(Number.isFinite)&&row.slice(0,3).every(n=>n>=0&&n<=65535));
   let key=row.join(','),idx=lane.index.get(key);if(idx===undefined){idx=lane.verts.length;lane.index.set(key,idx);lane.verts.push(row)}lane.indices.push(idx)
 }
 for(const wall of model.walls)for(const aperture of wall.openings){
   const {kind,sill,head,from,to}=aperture,o=objs[kind],{min,max}=o;
   assert(o&&head>sill);
   const v=[wall.b[0]-wall.a[0],wall.b[1]-wall.a[1]],L=Math.hypot(...v),T=v.map(x=>x/L),N=[-T[1],T[0]];
   const origin=wall.a.map((p,i)=>p+v[i]*from),length=L*(to-from);
   // Window stays correctly centered; door hinge at source endpoint a. Negative tangent
   // scale mirrors native right-hinge into actual source hinge. Normals transformed too.
   const sx=length/(max[0]-min[0]),sy=(head-sill)*s/(max[1]-min[1]),sz=(wall.exterior?.20:.12)*s/(max[2]-min[2]);
   const xsign=kind==='door'?-1:1,centerZ=(max[2]+min[2])/2;
   function map(p) {
      const along=(xsign<0?max[0]-p[0]:p[0]-min[0])*sx,depth=(p[2]-centerZ)*sz;
      return [origin[0]+along*T[0]+depth*N[0],origin[1]+along*T[1]+depth*N[1],sill*s+(p[1]-min[1])*sy];
   }
   function mapNormal(n) {
     return normalize([T[0]*n[0]*xsign/sx+N[0]*n[2]/sz,T[1]*n[0]*xsign/sx+N[1]*n[2]/sz,n[1]/sy]);
   }
   const open=kind==='door'&&!wall.exterior,turn=open?(wall.a[0]<500?-Math.PI/2:Math.PI/2):0;
   const pivot=kind==='door'?map([.691,0,1.611]):null,co=Math.cos(turn),si=Math.sin(turn);
   function turnPoint(p,pivot) {const dx=p[0]-pivot[0],dy=p[1]-pivot[1];return [pivot[0]+co*dx-si*dy,pivot[1]+si*dx+co*dy,p[2]]}
   function turnNormal(n){return [co*n[0]-si*n[1],si*n[0]+co*n[1],n[2]]}
   const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]},leafBounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
   const before=Object.fromEntries(Object.entries(lanes).map(([k,l])=>[k,l.indices.length]));
   for(const tri of o.tris){
     const isLeaf=open&&/^sweethome3d_opening_on_hinge_1_(door|handle)$/.test(tri.group);
     const mat=o.materials.get(tri.mat);assert(mat&&!mat.tex,'No external texture requested');
     const lane=mat.alpha<1?lanes.glass:lanes.opaque;
     let col=mat.kd.map(c=>Math.round(c*255));
     if(kind==='door'&&tri.mat==='white-door')col=wall.exterior?[153,119,84]:[221,209,187];
     if(kind==='door'&&tri.mat==='white-frame')col=[235,223,204];
     if(kind==='window'&&mat.alpha<1)col=[179,203,210];
     const raw=tri.corners.map(c=>o.vertices[c[0]]),norm=normalize(cross(vecsub(raw[1],raw[0]),vecsub(raw[2],raw[0])));
     // Every surface double-sided at render; normals from exact model.
     for(const corner of tri.corners){
       let p=map(o.vertices[corner[0]]),n=mapNormal(corner[2]>=0?o.normals[corner[2]]:norm);
       if(isLeaf){p=turnPoint(p,pivot);n=turnNormal(n);for(let i=0;i<3;i++){leafBounds.min[i]=Math.min(leafBounds.min[i],p[i]);leafBounds.max[i]=Math.max(leafBounds.max[i],p[i])}}
       for(let i=0;i<3;i++){bounds.min[i]=Math.min(bounds.min[i],p[i]);bounds.max[i]=Math.max(bounds.max[i],p[i])}
       packed(lane,p,n,col)
     }
   }
   assert(Math.abs(bounds.min[2]-sill*s)<.002&&Math.abs(bounds.max[2]-head*s)<.002,'Full source height');
   const after=Object.fromEntries(Object.entries(lanes).map(([k,l])=>[k,l.indices.length-before[k]]));
   parts.push({name:sources[kind].file,kind,wall:[wall.a,wall.b],exterior:wall.exterior,sourceOpening:[from,to,sill,head],bounds,leafBounds:open?leafBounds:null,hinge:open?pivot:null,openAngle:turn,counts:after,license:'CC BY 3.0',creator:'Space Mushrooms and Scopia Visual Interfaces Systems, s.l.',source:sources[kind].source,archive:'models/'+sources[kind].file+'/LICENSE.TXT',describedby:'THIRD_PARTY_NOTICES.txt'});
 }
 assert.equal(parts.filter(p=>p.kind==='window').length,5);assert.equal(parts.filter(p=>p.kind==='door').length,4);
 function encode(l){
    assert(l.verts.length<65536);
    const data=Buffer.alloc(l.verts.length*12+l.indices.length*2);
    l.verts.forEach((v,i)=>{for(let j=0;j<3;j++){data.writeUInt16LE(v[j],i*12+2*j);data.writeInt8(v[j+3],i*12+6+j);data.writeUInt8(v[j+6],i*12+9+j)}});
    l.indices.forEach((v,i)=>data.writeUInt16LE(v,l.verts.length*12+2*i));
    return {data,vertexCount:l.verts.length,indexCount:l.indices.length}
 }
 const opaque=encode(lanes.opaque),glass=encode(lanes.glass);
 assert.equal(opaque.indexCount+glass.indexCount,3*(4*3072+5*484));
 return {opaque,glass,parts,sources}
}
