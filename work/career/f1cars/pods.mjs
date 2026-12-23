import {readFileSync} from 'node:fs';
const b=readFileSync('public/career/class4.glb'),l=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+l)),bin=b.subarray(28+l);
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];return new C(bin.buffer.slice(o,o+a.count*n*C.BYTES_PER_ELEMENT))};
const pr=j.meshes[j.nodes.find(n=>n.name==='Chassis').mesh].primitives.find(p=>j.materials[p.material].name==='Team');
const P=acc(pr.attributes.POSITION),I=acc(pr.indices);const key=new Map(),id=[],up=[];
for(let i=0;i<P.length/3;i++){const k=[0,1,2].map(d=>Math.round(P[i*3+d]*5000)).join();if(!key.has(k)){key.set(k,up.length);up.push(up.length)}id.push(key.get(k))}
const f=x=>{while(up[x]!==x)x=up[x]=up[up[x]];return x};
for(let i=0;i<I.length;i+=3){const a=f(id[I[i]]);up[f(id[I[i+1]])]=a;up[f(id[I[i+2]])]=a}
const g=new Map();for(let i=0;i<I.length;i+=3){const r=f(id[I[i]]);const o=g.get(r)??g.set(r,{n:0,lo:[9,9,9],hi:[-9,-9,-9]}).get(r);o.n++;for(let k=0;k<3;k++)for(let d=0;d<3;d++){const v=P[I[i+k]*3+d];o.lo[d]=Math.min(o.lo[d],v);o.hi[d]=Math.max(o.hi[d],v)}}
for(const [r,o] of [...g].sort((a,b)=>b[1].n-a[1].n).slice(0,14))console.log(r,o.n,o.lo.map(x=>x.toFixed(2)).join(),o.hi.map(x=>x.toFixed(2)).join());
// sections of the left pod
const root=[...g].sort((a,b)=>b[1].n-a[1].n).find(([r,o])=>o.hi[0]<0&&o.n>300)?.[0];
for(const z of [-.5,-.3,0,.4,.8,1.2,1.4]){const pts=[];for(let i=0;i<I.length;i+=3){if(f(id[I[i]])!==root)continue;const q=[0,1,2].map(k=>[P[I[i+k]*3],P[I[i+k]*3+1],P[I[i+k]*3+2]]);for(let k=0;k<3;k++){const a=q[k],c=q[(k+1)%3];if((a[2]>z)!==(c[2]>z)){const t=(z-a[2])/(c[2]-a[2]);pts.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t])}}}
 const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length;pts.sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx));console.log(z,pts.filter((_,i)=>i%Math.ceil(pts.length/18)===0).map(p=>p.map(x=>x.toFixed(2)).join(' ')).join(' | '))}
console.log(j.accessors[pr.indices].count,P.length/3);
const uv=acc(pr.attributes.TEXCOORD_0),N=acc(pr.attributes.NORMAL),ch=JSON.parse(readFileSync('public/career/uv/4.json')).charts;
const chart=i=>{const u=(uv[I[i]*2]+uv[I[i+1]*2]+uv[I[i+2]*2])/3*2048,v=(uv[I[i]*2+1]+uv[I[i+1]*2+1]+uv[I[i+2]*2+1])/3*2048;for(const n in ch){const r=ch[n].rect;if(u>=r[0]&&v>=r[1]&&u<=r[0]+r[2]&&v<=r[1]+r[3])return n}return '?'};
const seen=new Map();let dup=0;const ex={};for(let i=0;i<I.length;i+=3){const k=[0,1,2].map(q=>id[I[i+q]]).sort((a,b)=>a-b).join();if(seen.has(k)){dup++;const a=chart(seen.get(k)),b=chart(i);const m=[a,b].sort().join(' + ');ex[m]=(ex[m]||0)+1}else seen.set(k,i)}
console.log('tris',I.length/3,'dup',dup,ex);
const w={};for(let i=0;i<I.length;i+=3){if(f(id[I[i]])!==root)continue;const q=[0,1,2].map(k=>[0,1,2].map(d=>P[I[i+k]*3+d]));const e=q[1].map((x,d)=>x-q[0][d]),h=q[2].map((x,d)=>x-q[0][d]);const n=[e[1]*h[2]-e[2]*h[1],e[2]*h[0]-e[0]*h[2],e[0]*h[1]-e[1]*h[0]];const vn=[0,1,2].map(d=>N[I[i]*3+d]);const s=n[0]*vn[0]+n[1]*vn[1]+n[2]*vn[2]>0;const c=chart(i)+(s?' same':' flipped');w[c]=(w[c]||0)+1}console.log(w);
