import * as THREE from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CARS } from '../src/car/cars.ts';
import { Cockpit } from '../src/car/Cockpit.ts';
import { OnFoot } from '../src/game/OnFoot.ts';
import { Vehicle } from '../src/car/Vehicle.ts';
import { TrackData } from '../src/world/TrackData.ts';
import { TrackModel } from '../src/world/track/model.ts';
const track = new TrackData(JSON.parse(fs.readFileSync('public/data/nordschleife/track.json','utf8')));
const world = new TrackModel(track, () => -20);
const s=track.length-60;
let count=0, drift=0;
for(const car of CARS){
 const cockpit=new Cockpit(car.model,{paint:new THREE.MeshStandardMaterial()});
 const arms=cockpit.group.getObjectByName('driver-arms');
 assert.equal(arms.visible,false);
 cockpit.group.clone(true);
 count=0;
 arms.traverse(o=>{if(o.isMesh){count+=o.geometry.index.count/3;assert(!o.castShadow)}});
 assert(count<2000);
 const v=new Vehicle(car.spec,track,car.model.hull);
 v.reset(s);
 for(let deg=-270;deg<=270;deg+=5){
  v.telemetry.wheelSteer=deg*Math.PI/180;
  cockpit.update(v.telemetry,0); cockpit.setInterior(true);
  assert(arms.visible);
  cockpit.group.updateMatrixWorld(true);
  arms.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
  for(const l of cockpit.arms.limbs){
   assert(Math.abs(l.wrist.distanceTo(l.elbow.position)-.33)<1e-5);
   assert(Math.abs(l.shoulder.distanceTo(l.elbow.position)-.33)<1e-5);
  }
 }
 cockpit.setInterior(false);assert(!arms.visible);
 v.stopArmed=false;v.brakeHold=0;
 const start=v.pos.clone();
 for(let i=0;i<300;i++)v.step(1/60,{brake:1,throttle:0,steer:0});
 assert(v.gear>=0);drift=Math.max(drift,v.pos.distanceTo(start));
}
console.log(CARS.length,'cars, triangles',count,'max parked drift m in 5s',drift);
globalThis.document=new EventTarget();
const keys=new Set(), input={enabled:true,down:k=>keys.has(k),releaseAll:()=>keys.clear()};
const camera=new THREE.PerspectiveCamera(),scene=new THREE.Scene();
const foot=new OnFoot({camera,scene,track,renderer:{domElement:new EventTarget()},terrainHeight:()=>-20},world,input);
const car=new THREE.Group();track.worldPoint(s,0,car.position);
foot.enter(car,s);assert(foot.near(car));assert(Math.abs(camera.position.y-foot.p.y-1.7)<1e-6);
keys.add('KeyW');for(let i=0;i<120;i++)foot.update(1/60,car);
assert(Math.abs(foot.p.x-car.position.x+1.2)<1e-5);
keys.clear();keys.add('KeyS');foot.toggleView();assert(foot.avatar.body.visible);
for(const speed of [1.4,3.5]){
 const p=foot.p.clone();for(let i=0;i<60;i++)foot.update(1/60,car);
 assert(Math.abs(Math.hypot(foot.p.x-p.x,foot.p.z-p.z)-speed)<1e-5);
 keys.add('ShiftRight');
}
assert(!foot.near(car));foot.leave();assert(!foot.avatar.body.visible && !keys.size);
console.log('walking, jogging, clearance, view, distance, cleanup passed');
