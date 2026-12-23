// node work/career/f1cars/bake.mjs   Reduces the modeller's uv.json to chart rectangles plus the depth of the painted shell under each body chart.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
const STEP=.02;
for(const [k,name] of [[1,'f4'],[2,'f3'],[3,'f2'],[4,'f1']]){
 const b=readFileSync(`public/career/class${k}.glb`),l=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+l)),bin=b.subarray(28+l);
 const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];return new C(bin.buffer.slice(o,o+a.count*n*C.BYTES_PER_ELEMENT))};
 const more=k===4&&existsSync('work/career/f1cars/shell.json')?JSON.parse(readFileSync('work/career/f1cars/shell.json')):{}; // fit, wrap and camera of the F1 body
 const raw=JSON.parse(readFileSync(`work/career/models/${name}/uv.json`)).charts,charts={};
 for(const [n,c] of Object.entries(raw))charts[n]={rect:c.rect,ppm:c.pixelsPerMetre,across:c.across,down:c.down,min:[c.acrossMin,c.downMin]};
 const pick=(p,s)=>(s[0]==='-'?-1:1)*p['xyz'.indexOf(s[1])];
 for(const view of ['top','left','right','front','rear']){
  const c=charts['body '+view];if(!c)continue;
  const nx=Math.ceil((c.rect[2]-2)/c.ppm/STEP)+1,ny=Math.ceil((c.rect[3]-2)/c.ppm/STEP)+1,g=new Float32Array(nx*ny).fill(NaN);
  const depth={top:p=>p[1],left:p=>-p[0],right:p=>p[0],front:p=>-p[2],rear:p=>p[2]}[view];
  for(const nd of j.nodes){if(nd.mesh===undefined||nd.name.startsWith('wheel'))continue;for(const pr of j.meshes[nd.mesh].primitives){
   if(j.materials[pr.material].name!=='Team'||pr.attributes.TEXCOORD_0===undefined)continue;
   const P=acc(pr.attributes.POSITION),U=acc(pr.attributes.TEXCOORD_0),I=acc(pr.indices),t=nd.translation||[0,0,0];
   for(let i=0;i<I.length;i+=3){const v=[I[i],I[i+1],I[i+2]],mu=(U[v[0]*2]+U[v[1]*2]+U[v[2]*2])/3*2048,mv=(U[v[0]*2+1]+U[v[1]*2+1]+U[v[2]*2+1])/3*2048,r=c.rect;
    const inside=q=>mu>=q[0]&&mu<=q[0]+q[2]&&mv>=q[1]&&mv<=q[1]+q[3];
    // wrapFlanks in livery/core.ts moves these faces to the side charts of the F1 car: keep the two rules the same
    let flank='';if(more.wrap&&(inside(charts['body top'].rect)||inside(charts.underside.rect))){const a=v.map(x=>[P[x*3],P[x*3+1],P[x*3+2]]),e=a[1].map((s,i)=>s-a[0][i]),f=a[2].map((s,i)=>s-a[0][i]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],nx=n[0]/Math.hypot(...n),[X,,Z]=a[0];if(!(inside(charts['body top'].rect)&&Z<-.6)&&Math.abs(nx)>=.3&&nx*X>0&&Math.abs(X)<=.8&&Z<=1.9&&!(Z<-2.05&&Math.abs(X)>.3))flank=a[0][0]<0?'left':'right'}
    if(more.wrap&&view==='top'&&v.every(x=>P[x*3+1]>.64&&Math.abs(P[x*3])>.38))continue; // mirrors
    if(flank?view!==flank:!inside(r))continue;
    const q=v.map(x=>{const p=[P[x*3]+t[0],P[x*3+1]+t[1],P[x*3+2]+t[2]];return [(pick(p,c.across)-c.min[0])/STEP,(pick(p,c.down)-c.min[1])/STEP,depth(p)]});
    const [A,B,C]=q,D=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(Math.abs(D)<1e-9)continue;
    for(let y=Math.max(0,Math.ceil(Math.min(A[1],B[1],C[1])-.01));y<=Math.min(ny-1,Math.max(A[1],B[1],C[1])+.01);y++)for(let x=Math.max(0,Math.ceil(Math.min(A[0],B[0],C[0])-.01));x<=Math.min(nx-1,Math.max(A[0],B[0],C[0])+.01);x++){
     const s=((x-A[0])*(C[1]-A[1])-(C[0]-A[0])*(y-A[1]))/D,w=((B[0]-A[0])*(y-A[1])-(x-A[0])*(B[1]-A[1]))/D;if(s<-.01||w<-.01||s+w>1.01)continue;
     const z=A[2]+s*(B[2]-A[2])+w*(C[2]-A[2]),o=y*nx+x;if(!(g[o]>=z))g[o]=z}}}}
  // grow outward so edges have something to interpolate towards
  for(let n=0;n<400;n++){let left=0;const h=g.slice();for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const o=y*nx+x;if(!Number.isNaN(g[o]))continue;let s=0,m=0;for(const [a,e] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+e;if(X<0||Y<0||X>=nx||Y>=ny)continue;const v=g[Y*nx+X];if(!Number.isNaN(v)){s+=v;m++}}if(m)h[o]=s/m;else left++}g.set(h);if(!left)break}
  c.nx=nx;c.ny=ny;c.depth=Buffer.from(Int16Array.from(g,v=>Math.round((Number.isNaN(v)?0:v)*10000)).buffer).toString('base64');
 }
 const text=JSON.stringify({step:STEP,...more,charts});writeFileSync(`public/career/uv/${k}.json`,text);
 console.log(k,name,text.length);
}
