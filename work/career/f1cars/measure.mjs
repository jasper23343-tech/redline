// node work/career/f1cars/measure.mjs <class4.glb> <uv/4.json> [stations|profile]
// Finds the named features of an F1 body and prints the stations [z, half width, low, middle, high] used by the livery fit.
import {readFileSync} from 'node:fs';
export function measure(glb,uv){
 const b=readFileSync(glb),l=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+l)),bin=b.subarray(28+l),ch=JSON.parse(readFileSync(uv)).charts;
 const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];return new C(bin.buffer.slice(o,o+a.count*n*C.BYTES_PER_ELEMENT))};
 const seg=[],groups={};
 for(const nd of j.nodes){if(nd.mesh===undefined||/wheel/i.test(nd.name))continue;const t=nd.translation||[0,0,0];for(const pr of j.meshes[nd.mesh].primitives){const m=j.materials[pr.material].name;if(!/^(Team|Fixed)$/.test(m)||pr.attributes.TEXCOORD_0===undefined)continue;
  const P=acc(pr.attributes.POSITION),U=acc(pr.attributes.TEXCOORD_0),I=acc(pr.indices);
  for(let i=0;i<I.length;i+=3){const v=[0,1,2].map(k=>[0,1,2].map(d=>P[I[i+k]*3+d]+t[d])),u=[0,1].map(d=>(U[I[i]*2+d]+U[I[i+1]*2+d]+U[I[i+2]*2+d])/3*2048);let c='';for(const n in ch){const r=ch[n].rect;if(u[0]>=r[0]&&u[1]>=r[1]&&u[0]<=r[0]+r[2]&&u[1]<=r[1]+r[3])c=n}
   const g=c.split(' ')[0];if(/wing|halo/.test(g)){const o=groups[g]??={lo:[9,9,9],hi:[-9,-9,-9]};for(const p of v)for(let d=0;d<3;d++){o.lo[d]=Math.min(o.lo[d],p[d]);o.hi[d]=Math.max(o.hi[d],p[d])}}
   if(m==='Team'&&(g==='body'||g==='underside'))seg.push(v)}}}
 const cut=z=>{const s={w:0,low:9,high:-9,spine:-9,at:0};for(const v of seg)for(let k=0;k<3;k++){const a=v[k],c=v[(k+1)%3];if((a[2]>z)===(c[2]>z))continue;const t=(z-a[2])/(c[2]-a[2]),x=Math.abs(a[0]+(c[0]-a[0])*t),y=a[1]+(c[1]-a[1])*t;if(x<.12)s.spine=Math.max(s.spine,y);if(y<.66&&x>s.w){s.w=x;s.at=y}s.low=Math.min(s.low,y);if(x<.35||y<.62)s.high=Math.max(s.high,y)}return s};
 const zs=[],lo=Math.min(...seg.flat().map(p=>p[2])),hi=Math.max(...seg.flat().map(p=>p[2]));for(let z=lo+.01;z<hi;z+=.05)zs.push([z,cut(z)]);
 const axle=n=>j.nodes.find(q=>q.name===n)?.translation?.[2];
 const find=(from,test)=>zs.find(([z,s])=>z>from&&test(s))?.[0],f=axle('wheel_FL'),r=axle('wheel_RL');
 const inlet=find(f+.3,s=>s.w>.5),peak=zs.filter(([z])=>z>inlet).sort((a,b)=>b[1].spine-a[1].spine)[0][0],air=find(inlet,s=>s.spine>.88)??peak;
 return {names:{nose:lo,frontAxle:f,inlet,airbox:air,peak,rearAxle:r,tail:hi},groups,cut,zs};
}
if(process.argv[2]){const m=measure(process.argv[2],process.argv[3]);console.log(m.names);for(const g in m.groups)console.log(g,m.groups[g].lo.map(v=>v.toFixed(3)).join(),m.groups[g].hi.map(v=>v.toFixed(3)).join());
 if(process.argv[4]==='profile')for(const [z,s] of m.zs.filter((_,i)=>i%2===0))console.log(z.toFixed(2),'w',s.w.toFixed(2),'at',s.at.toFixed(2),'low',s.low.toFixed(2),'high',s.high.toFixed(2),'spine',s.spine.toFixed(2))}
