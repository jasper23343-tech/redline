import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const out='work/career/out/bugs-menu/logic.bundle.mjs';
let built=false;
try { const e=await import('esbuild'); await e.build({entryPoints:['work/career/bugs-menu/entry.ts'],bundle:true,format:'esm',platform:'node',outfile:out,loader:{'.css':'empty'},logLevel:'error'}); built=true; } catch(x){  }
if(!built){ const v=await import('rolldown'); const b=await v.rolldown({input:'work/career/bugs-menu/entry.ts'}); await b.write({file:out,format:'esm'}); }
export const G=await import(pathToFileURL(path.resolve(out)).href);
export const routes=JSON.parse(fs.readFileSync('public/career/routes.json','utf8'));
export const strip=(h)=>h.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const S=G.S;
export function race(c,rnd,{win=0,hits=0,pen=0,dnfAll=true,mateSecond=false,sprint=true}={}){
  c.decision=-1; S.decide(c,1); if(c.visit) c.visit.pick=0;
  const ids=S.gridList(c), me=S.me(c);
  const mk=()=>{ const rows=ids.map(id=>({id,k:id===me?(win?-1e3:rnd()*20-win):(mateSecond&&id===me+1?-999:S.power(id>>1)*-220+rnd()*14),penalty:id===me?pen:rnd()<.05?5:0,dnf:id!==me&&dnfAll&&rnd()<.04,best:id===me&&win?80:90+rnd()})).sort((a,b)=>a.dnf-b.dnf||a.k-b.k); rows.forEach((r,i)=>{r.time=5400+i*1.7;delete r.k}); return rows; };
  c.grid=Math.min(S.count(c),1+Math.floor(rnd()*5));
  if(sprint&&S.isSprint(c)){c.active=true;S.classifySprint(c,mk(),0,0);}
  c.active=true; S.classify(c,mk(),hits,3);
}
export const rng=(z)=>()=>((z=(z*48271)%2147483647)%100000)/100000;
