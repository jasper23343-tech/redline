// From repo root: npx rolldown src/club/garage-test.mjs -o work/garage.mjs -p node && node work/garage.mjs
import fs from 'node:fs';
import * as T from 'three';
import {TrackData} from '../../src/world/TrackData';
import {Vehicle} from '../../src/car/Vehicle';
import {carById,CARS} from '../../src/car/cars';
import {Garage} from '../../src/club/Garage';

for(const circuit of ['nordschleife','spa','monza']){
  const track=new TrackData(JSON.parse(fs.readFileSync('public/data/'+circuit+'/track.json','utf8')));
  const s=track.clubS,{side,width}=track.pit;
  const outer=side*(track.halfWidth(s)+width);
  const scene=new T.Group(),outward=track.rightAt(s).multiplyScalar(side);
  scene.position.copy(track.worldPoint(s,outer+side*3.2)).addScaledVector(outward,6);
  scene.position.y=track.surfaceHeight(s,outer)+5.25;
  scene.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),outward);
  const cars=[-5,0,5,-10,-15,-20].map(x=>({x}));
  const lip=x=>{
    const station=s+side*x,p=track.worldPoint(station,side*(track.halfWidth(station)+width-.55));
    p.y+=.025;
    return scene.worldToLocal(p);
  };
  for(const [i,{id}] of CARS.entries()){ const bay=i%6;
    const car=carById(id),v=new Vehicle(car.spec,track,car.model.hull);
    v.assists.transmission='auto';
    v.garage=new Garage({scene,lip,cars},bay);
    v.reset(s,true);
    const pos=()=>scene.worldToLocal(v.pos.clone());
    const drive=(throttle,brake,done)=> {
      for(let i=0;i<480&&!done();i++){
        v.step(1/60,{throttle,brake,steer:0,shiftUp:false,shiftDown:false});
      }
    };
    drive(1,0,()=>pos().z< -10);
    drive(0,1,()=>Math.abs(v.telemetry.speed)<.3);
    const outside=pos();
    drive(0,0,()=>v.stopArmed);
    drive(0,1,()=>pos().z> -1);
    const inside=pos();
    console.log(circuit,id,'out',outside.z.toFixed(2),'back',inside.z.toFixed(2),'drift',(inside.x-cars[bay].x).toFixed(2));
    if(!(outside.z< -10&&inside.z> -1&&v.gear===-1))process.exitCode=1;
    // Fully manual turn, with the nose past the roller door before applying lock.
    v.reset(s,true);
    let impact=0;
    for(let i=0;i<360;i++){
      const forward=new T.Vector3(0,0,-1).applyQuaternion(v.quat).applyQuaternion(scene.quaternion.clone().invert());
      if(forward.x*side>.995)break;
      v.step(1/60,{throttle:1,brake:0,steer:pos().z< -5.9?side:0,shiftUp:false,shiftDown:false});
      impact=Math.max(impact,v.telemetry.impact);
    }
    if(impact>.1 || (pos().x-cars[bay].x)*side<4 || pos().z> -10)process.exitCode=1;
    console.log('turn',pos().x.toFixed(1),pos().z.toFixed(1),impact.toFixed(2));
  }
}
