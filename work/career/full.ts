import * as S from '../../src/career/state.ts'
import {Heat,Road} from '../../src/career/sim.ts'
import {snapshot} from '../../src/career/drive.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const routes=JSON.parse(fs.readFileSync('public/career/routes.json'))
let c=S.start('Ace','India',0,1)
c.seed=420
let secs=0,rounds=0
while(!c.champion&&c.season<=6){
 if(S.seasonEnd(c)){
  console.log('season',c.season,c.tier,'place',S.place(c),'points',c.stats[S.me(c)],'rep',c.rep,'trust',c.trust,'licence',c.licence,'offers',S.offers(c))
  S.contract(c,S.offers(c).at(-1)!)
  continue
 }
 const rd=new Road(S.venue(c),routes)
 S.decide(c,c.cash>=350?0:1)
 c.tyre=S.rain(c)?2:c.tier===2?1:0
 if(c.cash>S.repairCost(c)){c.cash-=S.repairCost(c);c.wear=0}
 for(const q of [true,false]){
 let h=new Heat(c,rd,q)
 c.active=!q
 let ticks=0
 while(!h.finished&&ticks++<105000){
 const v=h.you.v,ref=h.recommended(h.you.s+v*.22)
 if(!q&&c.tier>=3&&!h.wet&&h.you.s>(Math.floor(S.laps(c)/2)-.5)*rd.L&&!h.you.stops)h.requested=1
 h.step(1/35,{gas:v<ref,stop:v>ref+.3,steer:0})
 if(!q&&ticks===500){
 const before=h;h=Object.assign(new Heat(c,rd),JSON.parse(JSON.stringify(snapshot(h))));h.you=h.field.find(r=>r.id===S.me(c))!
 assert.equal(h.you.s,before.you.s)
 }
 }
 assert.ok(h.finished)
 secs+=h.clock
 if(q)c.grid=h.qualifyingGrid()
 else{
 const rows=h.results()
 assert.ok(rows.every(r=>Number.isFinite(r.time)))
 S.classify(c,rows,h.hits,h.damage)
 S.classify(c,rows,h.hits,h.damage)
 assert.equal(c.history.length,++rounds)
 c=JSON.parse(JSON.stringify(c))
 }
 }
}
console.log('title',c.champion,rounds,secs/3600,c.champions,c.history.filter(r=>r.dnf).length)
assert.ok(c.champion)
const d=S.start('New','Japan',2,3)
for(let i=0;i<4;i++){
 d.active=true;d.grid=8
 S.classify(d,S.gridList(d).map(id=>({id,penalty:10,dnf:true,best:0,time:100})),3,86)
}
assert.ok(d.wear>0&&d.drop>0&&!S.promoted(d))
S.contract(d,0)
assert.equal(d.tier,0);assert.equal(d.season,2);assert.ok(d.wear>0&&d.drop>0)
console.log('repeat season and penalties passed')
