import fs from 'node:fs';
import { courses, profile } from '../../../src/career/layouts.ts';
const D=JSON.parse(fs.readFileSync('work/career/layouts/climb.json','utf8'));
for(const id in D){ if(id[0]==='k'||!courses[id])continue; const h=D[id],n=h.length; let a=h.map((v:number)=>v-h[0]); for(let k=0;k<3;k++)a=a.map((v:number,i:number)=>v*.5+(a[(i+n-1)%n]+a[(i+1)%n])*.25);
 const z=a[0]; a=a.map((v:number)=>v-z); const g=a.map((_:number,i:number)=>profile(courses[id].climb,i/n)); const e=Math.sqrt(a.reduce((s:number,v:number,i:number)=>s+(v-g[i])**2,0)/n);
 console.log(id,'map range',(Math.max(...a)-Math.min(...a)).toFixed(0),'game',(Math.max(...g)-Math.min(...g)).toFixed(0),'rms',e.toFixed(1)); console.log('  map ',a.filter((_:number,i:number)=>i%4===0).map((v:number)=>v.toFixed(0)).join(' ')); console.log('  game',g.filter((_:number,i:number)=>i%4===0).map((v:number)=>v.toFixed(0)).join(' ')); }
