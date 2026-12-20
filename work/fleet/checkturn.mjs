import fs from 'node:fs';
import {TrackData} from '../../src/world/TrackData.ts';
import {targetSpeeds} from '../../src/game/RacingLine.ts';
import {targetSpeeds as old} from './oldline.ts';
import {Vehicle} from '../../src/car/Vehicle.ts';
import {carById} from '../../src/car/cars.ts';
const tr=new TrackData(JSON.parse(fs.readFileSync('public/data/monza/track.json','utf8')));
const before=old(tr),today=targetSpeeds(tr),wet=targetSpeeds(tr,.74);
const k=before.findIndex(x=>x<17);
console.log('apex zone',k*tr.step,tr.sectionAt(k*tr.step))
for (const [a,v] of [[before,200/3.6],[today,200/3.6],[wet,200/3.6]]){
 let i=k;
 while(a[i]<v&&i>0)i--;
 console.log('threshold',i*tr.step,'m, distance to apex zone',(k-i)*tr.step)
}
const car=carById('audi'),v=new Vehicle(car.spec,tr,car.model.hull);
v.reset(20);v.guidePit(20,0,20,1/60);
for(let i=0;i<22;i++)v.step(1/60,{brake:0,throttle:0,steer:Math.min(1,(i+1)/60/.285),shiftUp:false,shiftDown:false});
console.log('Audi 72km/h, .37s',v.steerAngle,v.telemetry.yawRate,v.telemetry.gLat)
import {steeringRamp} from '../../src/car/Input.ts';import {Vehicle as Old} from './oldcar.ts';
for (const speed of [15,20,35,50]) {
 for (const [type,ramp] of [[Old,.34],[Vehicle,steeringRamp(false,speed)]]){
 const u=new type(car.spec,tr,car.model.hull);
 u.reset(20);u.guidePit(20,0,speed,1/60);
 const head=u.telemetry.heading;
 for(let i=0;i<18;i++)u.step(1/60,{brake:0,throttle:0,steer:Math.min(1,(i+1)/60/ramp),shiftUp:false,shiftDown:false})
 console.log(speed*3.6,ramp,'rotation deg',((u.telemetry.heading-head)*57.296).toFixed(2),'lateral g',u.telemetry.gLat.toFixed(2))
 }
}

