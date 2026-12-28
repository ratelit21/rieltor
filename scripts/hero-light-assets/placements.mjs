import path from 'node:path';import {readObj,normalizedMesh} from './obj-loader.mjs';
const root=path.dirname(new URL(import.meta.url).pathname),models=path.join(root,'models');
export const placements=[
 {name:'burlap_sofa',bounds:[145.594,418.582,346.743,500],height:77,turn:180,lic:'CC BY 3.0',role:'living-room upholstered sofa'},
 {name:'bed1',bounds:[795.019,61.303,938.697,223.18],height:87,turn:0,lic:'CC BY 3.0 (EN), CC BY 2.5 attribution (ES)',role:'bedroom bed, source textured upholstery color adapted to warm muted palette'},
 {name:'bathroom_vanity',groups:['sink_Cube','cover.001_Sphere.001','faucet.001_Circle'],bounds:[632,315,686,357],height:27,turn:0,z0:73,lic:'CC BY 3.0',role:'fitted bathroom basin and tap from licensed vanity, mirror omitted'},
 {name:'induction-cooker-4-zones',bounds:[126,74,164,106],height:2,turn:0,z0:90,lic:'CC BY 3.0',role:'induction cooktop on original kitchen run'},
 {name:'japanese-toilet',bounds:[897.51,308.429,938.697,362.069],height:69,turn:0,lic:'CC BY 3.0',role:'toilet in original bathroom footprint'},
];
export async function loadPlacements(){
 const all=[];
 for(const p of placements){let folder=path.join(models,p.name),obj=await readObj(path.join(folder,p.name+'.obj'),folder);
  if(p.groups){obj.tris=obj.tris.filter(t=>p.groups.includes(t.group));if(!obj.tris.length)throw Error('missing requested licensed mesh part')}
  if(p.name==='bed1')for(const [name,mat] of obj.materials){mat.remap=name.includes('sobrecolchon')?[150,163,145]:[154,118,86]}
  let mesh=normalizedMesh(obj,p);if(mesh.notes.length)throw Error(mesh.notes.join('; '));all.push({...p,...mesh,originalBbox:[obj.min,obj.max]})}
 return all;
}
