import * as S from '../../src/career/state.ts'
import {Road, Heat} from '../../src/career/sim.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const routes=JSON.parse(fs.readFileSync('public/career/routes.json'))
const c=S.start('Test','Italy',1,1)
c.seed=430
for(let k=0;k<5;k++){
 c.tier=k
 for(let round=0;round<S.calendars[k].length;round++){
 c.round=round;c.tyre=S.rain(c)?2:1;c.grid=4
 const rd=new Road(S.venue(c),routes),h=new Heat(c,rd,true)
 let ms=0
 while(!h.finished&&ms<15000){
 const v=h.you.v,ref=h.recommended(h.you.s+v*.23)
 h.step(1/45,{gas:v<ref,stop:v>ref+.2,steer:0});ms++
 }
 console.log(k,S.venue(c),Math.round(h.clock),h.hits,h.warn,h.qualifyingGrid(),Math.max(...rd.curve.map(Math.abs)).toFixed(2))
 assert.ok(h.finished)
 }
}
for(let k=0;k<5;k++){
 c.tier=k;c.round=0;c.grid=5;c.tyre=S.rain(c)?2:1
 const h=new Heat(c,new Road(S.venue(c),routes))
 let ticks=0
 while(!h.finished&&ticks++<120000){
 const v=h.you.v,ref=h.recommended(h.you.s+v*.25)
 if(k>=3&&!h.wet&&h.you.s>h.road.L*1.1&&!h.you.stops)h.requested=1
 h.step(1/45,{gas:v<ref,stop:v>ref+.25,steer:0})
 }
 console.log('race',k,Math.round(h.clock),h.hits,h.warn,h.you.stops,h.you.penalty,h.results().findIndex(r=>r.id===S.me(c))+1,h.you.dnf)
 assert.ok(h.finished)
}