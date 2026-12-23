import {readFileSync} from 'node:fs';
const b=readFileSync('public/career/'+'class4.glb'),l=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+l)),bin=b.subarray(28+l);
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];return new C(bin.buffer.slice(o,o+a.count*n*C.BYTES_PER_ELEMENT))};
const ch=JSON.parse(readFileSync('public/career/uv/4.json')).charts;
for(const nd of j.nodes)if(nd.mesh!==undefined)for(const pr of j.meshes[nd.mesh].primitives){const m=j.materials[pr.material].name;if(!/Fixed|Team/.test(m)||pr.attributes.TEXCOORD_0===undefined)continue;
const P=acc(pr.attributes.POSITION),I=acc(pr.indices),uv=acc(pr.attributes.TEXCOORD_0),w={};
for(let i=0;i<I.length;i+=3){let x=0,y=0,z=0,u=0,v=0;for(let k=0;k<3;k++){const q=I[i+k];x+=P[q*3]/3;y+=P[q*3+1]/3;z+=P[q*3+2]/3;u+=uv[q*2]/3*2048;v+=uv[q*2+1]/3*2048}
if(y<.72||z<-.75||z>.45||(nd.name==='Chassis'&&Math.abs(x)<.12&&z>.1))continue;let c='?';for(const n in ch){const r=ch[n].rect;if(u>=r[0]&&v>=r[1]&&u<=r[0]+r[2]&&v<=r[1]+r[3])c=n}
const o=w[c]??={n:0,x:[9,-9],y:[9,-9],z:[9,-9]};o.n++;for(const [k,q] of [['x',x],['y',y],['z',z]])o[k]=[Math.min(o[k][0],q),Math.max(o[k][1],q)]}
for(const c in w)console.log(nd.name,m,c,w[c].n,...['x','y','z'].map(k=>k+' '+w[c][k].map(q=>q.toFixed(2)).join('..')))}
{const nd=j.nodes.find(n=>n.name==='Chassis');for(const pr of j.meshes[nd.mesh].primitives){if(j.materials[pr.material].name!=='Fixed')continue;const P=acc(pr.attributes.POSITION),uv=acc(pr.attributes.TEXCOORD_0),C=pr.attributes.COLOR_0!==undefined?acc(pr.attributes.COLOR_0):[],cn=C.length/(P.length/3),w={},out={};
for(let i=0;i<P.length/3;i++){const [x,y,z]=[P[i*3],P[i*3+1],P[i*3+2]],u=uv[i*2]*2048,v=uv[i*2+1]*2048;
if(uv[i*2]>.996&&uv[i*2+1]>.996){const k=[0,1,2].map(d=>(+C[i*cn+d]).toFixed(2)).join();const o=w[k]??={n:0,y:[9,-9],z:[9,-9]};o.n++;o.y=[Math.min(o.y[0],y),Math.max(o.y[1],y)];o.z=[Math.min(o.z[0],z),Math.max(o.z[1],z)]}
else if(y>.72&&z>-.7&&z<.35&&Math.abs(x)<.36){let c='none';for(const n in ch){const r=ch[n].rect;if(u>=r[0]&&v>=r[1]&&u<=r[0]+r[2]&&v<=r[1]+r[3])c=n}if(!c.startsWith('halo')){const o=out[c]??={n:0,x:[9,-9],y:[9,-9],z:[9,-9]};o.n++;[x,y,z].forEach((q,d)=>{const k='xyz'[d];o[k]=[Math.min(o[k][0],q),Math.max(o[k][1],q)]})}}}
console.log(w);console.log(JSON.stringify(out))}}
