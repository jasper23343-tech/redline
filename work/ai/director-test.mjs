import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TrackData } from '../../src/world/TrackData.ts';
import { RaceDirector } from '../../src/game/RaceDirector.ts';
for(const id of ['monza','spa','nordschleife']){
 const track=new TrackData(JSON.parse(fs.readFileSync('public/data/'+id+'/track.json','utf8')));
 const t={speed:30,t:0,s:1000,gLat:0,gLong:0,impact:0,onTrack:false};
 const car={track,telemetry:t},view={clock:15,lap:1,laps:6,ahead:null,behind:null};
 const d=new RaceDirector(car,{realistic:true,laps:3});
 const run=(n,impact=0)=>{for(let i=0;i<n;i++)d.update(1/60,view,10000,impact,false)};
 run(150);assert.equal(d.penalty,3);assert.equal(d.flag,'Yellow');
 t.onTrack=true;run(30,6);assert.equal(d.penalty,8);
 run(260);assert.equal(d.totalPenalty,28);t.s=track.wrap(track.pit.s0-500);d.wear=.8;run(1);assert.match(d.message,/Box for softs/);
 const pit=track.pit;t.s=track.wrap(pit.box);t.t=pit.side*(track.halfWidth(t.s)+pit.width-2);t.speed=0;t.onTrack=false;
 run(60);assert.ok(d.service>0);run(360);assert.equal(d.penalty,8);assert.equal(d.compound,'soft');assert.equal(d.wear,0);assert.equal(d.totalPenalty,8);
 const a=new RaceDirector(car,{realistic:false,engineer:false});
 t.s=1000;t.t=0;for(let i=0;i<100;i++)a.update(1/60,view,10000,9,true);
 assert.equal(a.penalty,0);assert.equal(a.flag,'');assert.equal(a.message,'');
 console.log(id,'passed');
}
import {collide} from '../../src/game/AI.ts';
function racer(x,speed,ai){
 return {ai,vehicle:{pos:{x,y:0,z:0},prev:{pos:{x,z:0}},vel:{x:speed,z:0},spec:{mass:1400},telemetry:{heading:0},angVel:{y:0},invI:{y:.001}}};
}
assert.equal(collide([racer(0,30,{}),racer(3.6,20,null)],new Float32Array(2)),0);
assert.equal(collide([racer(0,30,null),racer(3.6,20,{})],new Float32Array(2)),10);
console.log('impact attribution passed');
import {draft} from '../../src/game/Racecraft.ts';
const towCar = (x,z) => ({ vehicle:{tow:0,telemetry:{position:{x,y:0,z},speed:55,heading:0}} });
const lead=towCar(12,0),following=towCar(0,0),outside=towCar(0,5);
for(let i=0;i<60;i++) draft([lead,following,outside],1/60);
assert(following.vehicle.tow>.9);assert.equal(lead.vehicle.tow,0);assert.equal(outside.vehicle.tow,0);
for(let i=0;i<60;i++)draft([following],1/60);
assert(following.vehicle.tow<.01);
console.log('wake alignment, speed and release passed');
