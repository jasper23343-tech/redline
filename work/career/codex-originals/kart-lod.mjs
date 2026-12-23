// Regenerate after exporting the kart. Only alternate triangle indices are needed.
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'node:fs';
await MeshoptSimplifier.ready;
const b=fs.readFileSync('public/career/class0.glb');
const end=20+b.readUInt32LE(12);
const g=JSON.parse(b.subarray(20,end));
function data(i,Type){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView];
  return new Type(b.buffer,b.byteOffset+end+8+v.byteOffset+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
}
const chunks=[];
for(const p of g.meshes[1].primitives){
  const name=g.materials[p.material].name;
  const faces={Mono1:3200,Piel:1800,Casco2:1300}[name];
  if(!faces)continue;
  const pos=data(p.attributes.POSITION,Float32Array),idx=data(p.indices,Uint16Array);
  const [out]=MeshoptSimplifier.simplify(new Uint32Array(idx),pos,3,faces*3,.012,['Permissive']);
  console.log(name,out.length/3);
  chunks.push(Buffer.from(new Uint32Array([pos.length/3,out.length]).buffer),Buffer.from(new Uint16Array(out).buffer));
}
fs.writeFileSync('public/career/driver-lod.bin',Buffer.concat(chunks));
