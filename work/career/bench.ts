import {Heat,Road} from '../../src/career/sim.ts'
import * as S from '../../src/career/state.ts'
import fs from 'node:fs'
const routes=JSON.parse(fs.readFileSync('public/career/routes.json'))
for(let level=0;level<4;level++)for(let tier of [0,1,4]){
 const c=S.start('ACE','UK',0,level);c.seed=420;c.grid=1;c.tier=tier;c.tyre=S.rain(c)?2:0
 const rd=new Road(S.venue(c),routes),h=new Heat(c,rd)
 while(!h.finished&&h.clock<300&&h.you.s<rd.L*1.02){
       const v=h.you.v, t=h.you.t, k=h.k;
      const advance=v*(k?.18:.15);
      const curvature=rd.curve[rd.index(h.you.s+advance)]
      const cap=[12.8,16,20,24,31][k]*(h.wet?.79:1)*h.grip**2;
      const steer=S.clamp((curvature*v*v-h.heading*v*4-t*3)/Math.min(Math.max(1,v*v*.49/[1,2.62,2.86,3.1,3.38][k]),cap*1.14),-1,1)
      const ref=h.recommended(h.you.s+v*.21)
 h.step(1/60,{gas:v<ref,stop:v>ref+.3,steer})
 }
 console.log(tier,level,'lap',h.you.best.toFixed(2),'hits',h.hits,'P',h.position(),'leader AI distance',Math.round(Math.max(...h.field.filter(r=>r!==h.you).map(r=>r.s))), 'distance',Math.round(h.you.s),'warn',h.warn)
 if(!level&&!tier){
 const straight=new Heat(c,rd,true)
 while(straight.clock<45&&!straight.finished)straight.step(1/60,{gas:true,stop:false,steer:0})
 console.log('gas only',straight.hits,straight.you.s,straight.invalid)
 }
}