import fs from 'node:fs';
import assert from 'node:assert/strict';
import {TrackData} from '../../src/world/TrackData.ts';
import {targetSpeeds,RacingLine} from '../../src/game/RacingLine.ts';
import {CARS} from '../../src/car/cars.ts';
import {teamsFor,teamEntry} from '../../src/game/Teams.ts';
import {Vehicle} from '../../src/car/Vehicle.ts';
for (const id of ['spa','monza','nordschleife']){
 const tr=new TrackData(JSON.parse(fs.readFileSync('public/data/'+id+'/track.json','utf8')));
 const dry=targetSpeeds(tr),wet=targetSpeeds(tr,.74),bad=targetSpeeds(tr,.45);
 for(let i=0;i<tr.n;i++)assert(dry[i]>=wet[i]&&wet[i]>=bad[i]&&bad[i]>0);
 let line=new RacingLine(tr);line.update(tr.length-2,44,1,.9);assert(line.mesh.geometry.attributes.aSpeed.getX(0)===line.mesh.geometry.attributes.aSpeed.getX(2*tr.n))
 console.log(id,'samples',tr.n,'min km/h',Math.min(...dry)*3.6,Math.min(...wet)*3.6);
 for(const c of CARS){
 const v=new Vehicle(c.spec,tr,c.model.hull);
 for(let speed=0;speed<90;speed++)assert(v.lockAt(speed)>0 && v.lockAt(speed)<=v.spec.steering.lock);
 const variants=teamsFor(c.id).filter(t=>t.id.startsWith('edition-'));assert.equal(variants.length,2);
 for(const t of variants)assert.equal(teamEntry(t,0).car,c);
 }
}
import {recommendedTyre} from '../../src/game/Setup.ts';
assert.deepEqual([5800,17400,34800].map(m=>recommendedTyre(0,m)),['soft','medium','hard']);
for(const w of [.9,1])for(const metres of [5800,35000,130000])assert.equal(recommendedTyre(w,metres),'wet');
console.log('Auto tyres OK');
