import WebSocket from 'ws';
import assert from 'node:assert/strict';
import {once} from 'node:events';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function connect(name){
 const ws=new WebSocket('ws://127.0.0.1:5192/club-room',{origin:'http://localhost:5189'});
 ws.on('message',raw=>{const m=JSON.parse(raw);if(m.people)ws.state=m;if(m.line)ws.line=m.line;if(m.pose)ws.pose=m.pose});
 await once(ws,'open');ws.post=(data)=>ws.send(JSON.stringify(data));ws.post({name,track:'spa',car:'bentley'});return ws;
}
const a=await connect('Luca'),b=await connect('Nina');
try{
 await pause(100);assert.equal(a.state.people.length,2);
 a.post({chat:'test'});a.post({action:'create',laps:3});await pause(100);assert.ok(b.line.includes('test'));
 b.post({action:'join'});await pause(150);assert.equal(a.state.race.ids.length,2);assert.equal(a.state.race.laps,3);
 b.post({action:'start'});await pause(80);assert.equal(a.state.race.start,0);
 a.post({action:'start'});await pause(80);assert.equal(a.state.race.start,b.state.race.start);
 await pause(6700);a.post({pose:[10,2,4,0,0,0,1,3]});a.post({action:'finish'});await pause(100);
 assert.ok(b.state.people[0].finish>0);assert.equal(b.pose[7],3);
 a.close();await pause(120);assert.equal(b.state.people.length,1);console.log('Room, chat, host permissions, timer, car pose, finish and departure passed');
}finally{a.close();b.close()}
