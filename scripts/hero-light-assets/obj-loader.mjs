import fs from 'node:fs/promises';import path from 'node:path';import sharp from 'sharp';
const floats=s=>s.trim().split(/\s+/).map(Number);
const norm=p=>{let m=Math.hypot(...p)||1;return p.map(k=>k/m)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export async function readObj(file,root=path.dirname(file)){
 root=path.resolve(root);let allow=f=>{f=path.resolve(f);if(f!==root&&!f.startsWith(root+path.sep))throw Error('Asset reference escapes directory');return f};
 const text=await fs.readFile(allow(file),'utf8'),materials=new Map(),vertices=[],uv=[],normals=[],tris=[],libs=[],notes=[];let mat='default',group='default';
 function lines(t){return t.replace(/\\\r?\n/g,' ').split(/\r?\n/).map(x=>x.replace(/\s+#.*$/,'').trim()).filter(x=>x&&!x.startsWith('#'))}
 function index(s,arr){let i=Number(s);return i>0?i-1:i<0?arr.length+i:-1}
 for(let line of lines(text)){let [op,...rest]=line.split(/\s+/),v=rest.join(' ');if(op==='v')vertices.push(floats(v).slice(0,3));else if(op==='vt')uv.push(floats(v).slice(0,2));else if(op==='vn')normals.push(norm(floats(v).slice(0,3)));else if(op==='usemtl')mat=v;else if(op==='mtllib')libs.push(v);else if(op==='g'||op==='o')group=v;else if(op==='f'){let face=rest.map(x=>{let [a,b,c]=x.split('/');return [index(a,vertices),b?index(b,uv):-1,c?index(c,normals):-1]});for(let i=1;i<face.length-1;i++)tris.push({corners:[face[0],face[i],face[i+1]],mat,group})}}
 for(let lib of libs){const mtl=allow(path.resolve(path.dirname(file),lib));let name, m;for(let line of lines(await fs.readFile(mtl,'utf8'))){let [op,...rest]=line.split(/\s+/),v=rest.join(' ');if(op==='newmtl'){name=v;m={kd:[.7,.7,.7],alpha:1,name};materials.set(name,m)}else if(m&&op==='Kd')m.kd=floats(v).slice(0,3);else if(m&&op==='d')m.alpha=Number(rest[0]);else if(m&&op==='Tr')m.alpha=1-Number(rest[0]);else if(m&&op==='map_Kd'){let t=v.replace(/^["']|["']$/g,'');try{let texturePath=allow(path.resolve(path.dirname(mtl),t)),{data,info}=await sharp(texturePath).ensureAlpha().raw().toBuffer({resolveWithObject:true});m.tex={data,w:info.width,h:info.height};}catch(e){notes.push('map_Kd not loaded: '+t+' '+e.message)}}}}
 if(!vertices.length||!tris.length)throw Error('No geometry '+file);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let p of vertices)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k])}
 return{file,vertices,uv,normals,tris,min,max,materials,notes};
}
export function normalizedMesh(obj,fit) {
 // OBJ convention y is height. +z points toward room front for standard SH3D models.
 // Bounds are in plan x,y coordinates and are explicit original plan footprints.
 const {bounds,height,turn=0,z0=0}=fit,[l,t,r,b]=bounds;
 const map=(v)=>turn===90?[v[2],v[0]*-1,v[1]]:turn===-90?[-v[2],v[0],v[1]]:turn===180?[-v[0],-v[2],v[1]]:[v[0],v[2],v[1]];
 const a=obj.vertices.map(map),mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];
 const used=new Set(obj.tris.flatMap(t=>t.corners.map(c=>c[0])));for(let n of used){let p=a[n];for(let i=0;i<3;i++){mn[i]=Math.min(mn[i],p[i]);mx[i]=Math.max(mx[i],p[i])}}
 const size=mx.map((v,i)=>v-mn[i]);if(size.some(x=>x<=0))throw Error('Unusable mesh bbox '+obj.file);
 let sx=(r-l)/size[0],sy=(b-t)/size[1],sz=height/size[2];
 // Default uniform scale to respect asset geometry; only fit within the exact original
 // contour. Height upper bound blocks arbitrary oversized furniture.
 let sc=Math.min(sx,sy,sz);if(fit.stretch){sc=null}else{sx=sy=sz=sc}
 const shift=[(l+r-size[0]*sx)/2,(t+b-size[1]*sy)/2,z0];
 const vertices=a.map(v=>v.map((q,i)=>(q-mn[i])*[sx,sy,sz][i]+shift[i]));
 const ns=obj.normals.map(v=>norm(map(v).map((q,i)=>q/[sx,sy,sz][i])));
 const materialDefault={kd:[.72,.69,.65],alpha:1};
 let triangles=obj.tris.map(tr=>{const [pa,pb,pc]=tr.corners.map(c=>vertices[c[0]]);let da=pb.map((v,i)=>v-pa[i]),db=pc.map((v,i)=>v-pa[i]),n=cross(da,db);return {p:[pa,pb,pc],n:tr.corners.map(c=>c[2]>=0?ns[c[2]]:norm(n)),uv:tr.corners.map(c=>c[1]>=0?obj.uv[c[1]]:[0,0]),mat:obj.materials.get(tr.mat)||materialDefault}});
 // y-up -> x,y,z permutation has negative determinant; source normals transformed
 // independently. If OBJ lacked normals, cross-product direction may be flipped. 
 if(!obj.normals.length)for(const tr of triangles)tr.n=tr.n.map(n=>n.map(x=>-x));
 return{triangles,extent:[size[0]*sx,size[1]*sy,size[2]*sz],scale:[sx,sy,sz],count:triangles.length,notes:obj.notes,rootMaterialCount:obj.materials.size};
}
