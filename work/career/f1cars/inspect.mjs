import {readFileSync} from 'node:fs';
const k=process.argv[2]||4, name={1:'f4',2:'f3',3:'f2',4:'f1'}[k];
const b=readFileSync(`public/career/class${k}.glb`),l=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+l)),bin=b.slice(28+l);
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=(v.byteOffset||0)+(a.byteOffset||0);const C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];const s=bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+a.count*n*C.BYTES_PER_ELEMENT);return {d:new C(s),n,c:a.count,t:a.componentType}};
const ch=JSON.parse(readFileSync(`work/career/models/${name}/uv.json`)).charts;
const out={};
for(const nd of j.nodes){if(nd.mesh===undefined||nd.name.startsWith('wheel'))continue;for(const pr of j.meshes[nd.mesh].primitives){
 const m=j.materials[pr.material].name,P=acc(pr.attributes.POSITION),U=pr.attributes.TEXCOORD_0!==undefined&&acc(pr.attributes.TEXCOORD_0),C=pr.attributes.COLOR_0!==undefined&&acc(pr.attributes.COLOR_0),I=acc(pr.indices).d,t=nd.translation||[0,0,0];
 for(let i=0;i<I.length;i+=3){const a=[I[i],I[i+1],I[i+2]];let key='none';if(U){const u=a.reduce((s,x)=>s+U.d[x*2],0)/3*2048,v=a.reduce((s,x)=>s+U.d[x*2+1],0)/3*2048;key=u>2040&&v>2040?'SWATCH':'?';for(const n in ch){const r=ch[n].rect;if(u>=r[0]&&u<=r[0]+r[2]&&v>=r[1]&&v<=r[1]+r[3])key=n}}
 const mx=C&&C.t===5121?255:C&&C.t===5123?65535:1,rgb=C?[0,1,2].map(q=>Math.round(255*(C.d[a[0]*C.n+q]/mx)**(1/2.2))).join(','):'-';
 const p=a.map(x=>[0,1,2].map(q=>P.d[x*P.n+q]+t[q]));const e1=p[1].map((x,q)=>x-p[0][q]),e2=p[2].map((x,q)=>x-p[0][q]);const ar=Math.hypot(e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0])/2;
 const K=[nd.name,m,key,rgb].join(' | ');const o=out[K]??={ar:0,n:0,lo:[9,9,9],hi:[-9,-9,-9]};o.ar+=ar;o.n++;for(const q of p)for(let d=0;d<3;d++){o.lo[d]=Math.min(o.lo[d],q[d]);o.hi[d]=Math.max(o.hi[d],q[d])}}}}
for(const [k,o] of Object.entries(out).sort((a,b)=>b[1].ar-a[1].ar).slice(0,70))console.log(k,'area',o.ar.toFixed(3),o.n,o.lo.map(x=>x.toFixed(2)).join(','),'..',o.hi.map(x=>x.toFixed(2)).join(','));
