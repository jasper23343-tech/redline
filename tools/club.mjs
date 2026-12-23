import { WebSocketServer } from 'ws';
import { randomUUID } from 'node:crypto';
import { careerRoom } from './career-room.mjs';

// Ephemeral LAN rooms, one per circuit. No history or account data stored.
export function clubServer({httpServer}) {
  if (!httpServer) return;
  careerRoom({httpServer});
  const server = new WebSocketServer({noServer:true, maxPayload:2048});
  const rooms=new Map();
  httpServer.on('upgrade',(req,socket,head)=>{
    if(req.url!=='/club-room') return;
    if(!(req.headers.origin==='http://localhost:5189'&&req.headers.host==='127.0.0.1:5192')&&!['http://','https://'].some(s=>req.headers.origin===s+req.headers.host)) return socket.destroy();
    server.handleUpgrade(req,socket,head,ws=>server.emit('connection',ws));
  });
  server.on('connection',ws=>{
    const id=randomUUID().slice(0,8);
    let room, budget=60, tick=Date.now();
    const me={id,name:'Driver '+id.slice(0,3),car:'',pose:null,finish:0};
    const send=(socket,data)=>{if(socket.readyState===1 && socket.bufferedAmount<65536)socket.send(JSON.stringify(data))};
    const all=(data)=>{for(const p of room.people.values())send(p.ws,data)};
    const update=()=>all({people:[...room.people.values()].map(p=>p.me),race:room.race,now:Date.now()});
    function withdraw(){
      const r=room.race;
      if(!r)return;
      r.ids=r.ids.filter(v=>v!==id);
      if(!r.ids.length)room.race=null;
      me.finish=0;
    }
    ws.on('close',()=>{
      if(!room)return;
      withdraw();room.people.delete(id);
      if(!room.people.size)rooms.delete(room.key);else update();
    });
    ws.on('message',raw=>{
      if(Date.now()-tick>1000){tick=Date.now();budget=60}
      if(--budget<0)return;
      let m;try{m=JSON.parse(raw.toString())}catch{return}
      if(!m||typeof m!=='object')return;
      if(!room){
        if(!['spa','monza','nordschleife'].includes(m.track))return ws.close();
        const r=rooms.get(m.track)??{key:m.track,people:new Map(),race:null};
        if(r.people.size>=12)return ws.close(1008,'Room full');
        room=r;rooms.set(m.track,r);r.people.set(id,{ws,me});
        send(ws,{id});
      }
      if(typeof m.name==='string'&&m.name.trim())me.name=m.name.trim().slice(0,18);
      if(typeof m.car==='string'&&/^[a-z0-9]{1,14}$/.test(m.car))me.car=m.car;
      if(typeof m.chat==='string'&&m.chat.trim()){
        budget-=12;all({line:me.name+'   /   '+m.chat.trim().slice(0,160)});return;
      }
      const r=room.race;
      if(m.action==='create'&&!r)room.race={ids:[id],laps:[1,3,5].includes(m.laps)?m.laps:1,start:0};
      if(m.action==='join'&&r&&!r.start&&!r.ids.includes(id)&&r.ids.length<8)r.ids.push(id);
      if(m.action==='start'&&r&&!r.start&&r.ids[0]===id&&r.ids.length>1)r.start=Date.now()+6500;
      if(m.action==='leave')withdraw();
      if(m.action==='finish'&&r?.start&&r.ids.includes(id)&&!me.finish&&Date.now()>r.start)me.finish=Date.now()-r.start;
      if(Array.isArray(m.pose)&&[3,4,8].includes(m.pose.length)&&m.pose.every(n=>Number.isFinite(n)&&Math.abs(n)<100000)){
        me.pose=m.pose;
        for(const [key,p] of room.people)if(key!==id)send(p.ws,{id,pose:m.pose,car:me.car});
        return;
      }
      update();
    });
  });
}
