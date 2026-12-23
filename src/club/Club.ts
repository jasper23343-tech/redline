import * as T from 'three';
import {House,sign} from './House';
import {Music} from './Music';
import {driver} from '../game/OnFoot';
import {CarModel} from '../car/Model';
import {CARS,carById,type Car,type CarId} from '../car/cars';
import type {Profile} from '../game/Profile';
import type {Circuit} from '../world/circuits';
import {GT_ENTRIES,teamEntry} from '../game/Teams';
import {LIVERIES} from '../car/livery';
import './club.css';

type Person={id:string,name:string,car:string,pose:number[]|null,finish:number};
type EventGrid={ids:string[],start:number,laps:number};
type Callbacks={menu:()=>void,exit:()=>void,pick:(id:CarId)=>Promise<void>,race:()=>void,drive:(slot?:number)=>void,
  view:(camera:T.PerspectiveCamera,dt:number,watch?:T.Vector3)=>void,restore:()=>void,
  launch:(bay:number)=>void,
  car:()=>Car,volume:()=>number,best:()=>number|null,quit:()=>void};

export class Club{
  active=false;
  racing=false;
  onCircuit=false;
  private watching=false;
  private parked(){
    for(const c of this.house.cars)if(c.model)c.model.root.visible=true;
    this.local.body.visible=false;
  }
  private route:number[][]=[];
  private house:House;
  private music=new Music();
  private sound=localStorage.getItem('club.sound')!=='off';
  private el=document.createElement('section');
  private key=new Set<string>();
  private yaw=.26;
  private pitch=-.085;
  private phase=0;
  private dragging=false;
  private seated=false;
  private busy=false;
  private ws?:WebSocket;
  /** ends the window listeners when the club is disposed */
  private readonly off=new AbortController();
  private id='';
  private people:Person[]=[];
  private grid:EventGrid|null=null;
  private humans=new Map<string,ReturnType<typeof driver>>();
  private ghosts=new Map<string,T.Group>();
  private models=new Map<string,Promise<CarModel>>();
  private sent=0;
  private deadline=0;
  private finished=false;
  private name=localStorage.getItem('club.alias')||'Pilot '+Math.floor(Math.random()*900+100);
  private field<TN extends HTMLElement=HTMLElement>(key:string){return this.el.querySelector<TN>('[data-c="'+key+'"]')!}
  constructor(house:House,private world:T.Scene,private venue:Circuit,private profile:Profile,private cb:Callbacks){
    this.house=house;
    this.el.className='club';this.el.hidden=true;
    this.el.innerHTML=`
      <section class="club-top"><div><b>APEX <i>/</i> CLUB</b><small>${venue.short} &nbsp; · &nbsp; Sunset</small></div>
      <button data-c="spotify" title="Open Salon Jazz House in Spotify and mute Dusk FM">Salon Jazz House ↗</button>
      <button data-c="music"></button><button data-c="social">● &nbsp; <span data-c="count">Connecting</span></button>
      <button data-c="exit">Exit <kbd>Esc</kbd></button></section>
      <section class="club-side" data-c="panel" hidden>
        <header>DRIVERS <button data-c="close">×</button></header>
        <input maxlength="18" data-c="name" aria-label="Driver name">
        <div data-c="roster"></div>
        <header>CLUB RACE</header><small>Non-contact sprint · ${venue.short}</small>
        <div data-c="event"></div>
        <div data-c="history"></div>
        <input maxlength="160" data-c="chat" aria-label="Chat" placeholder="Message the room · Enter">
      </section>
      <div data-c="note"></div>
      <section class="club-use"><select data-c="swap" aria-label="Change bay car" hidden></select><button data-c="use"></button><button data-c="drive">Enter car <kbd>F</kbd></button><button data-c="select">Select <kbd>Q</kbd></button></section>
      <footer><span><kbd>WASD</kbd> Walk &nbsp; <kbd>Drag</kbd> Look</span>
        <button data-c="play"><kbd>P</kbd> Play</button><button data-c="watch"><kbd>V</kbd> Watch</button><button data-c="garage"><kbd>G</kbd> Garage</button>
        <button data-c="talk"><kbd>T</kbd> Chat & races</button></footer>
      <div data-c="score"></div>`;
    document.body.append(this.el);
    const on=(k:string,fn:()=>void)=>this.field(k).onclick=fn;
    on('watch',()=>this.watch());on('play',()=>this.menu());on('exit',()=>this.exit());on('music',()=>this.toggle());
    on('spotify',()=>{
      if(this.sound)this.toggle();
      window.open('https://open.spotify.com/playlist/6z1x7JqtqoLmdgjXKng6aJ','_blank','noopener,noreferrer');
    });
    on('social',()=>this.panel());on('close',()=>this.panel(false));on('talk',()=>this.panel(true,true));
    on('garage',()=>this.jump());on('use',()=>this.use('race'));on('drive',()=>this.use('drive'));on('select',()=>this.use('pick'));
    const swap=this.field<HTMLSelectElement>('swap');
    for(const car of CARS)swap.add(new Option(car.name,car.id));
    swap.onchange=async()=>{
      swap.blur();
      const slot=this.nearest(),car=carById(swap.value);
      if(!slot||!slot.model||!car||this.busy)return;
      this.key.clear();
      this.busy=true;
      this.note('Preparing '+car.name);
      try{
        await this.house.replaceCar(slot,car.id);
        this.note(car.name+' parked');
      }catch{
        this.note('Could not load '+car.name);
      }finally{
        this.busy=false;
      }
    };
    const nick=this.field<HTMLInputElement>('name');nick.value=this.name;
    nick.onchange=()=>{this.name=nick.value.trim()||this.name;nick.value=this.name;localStorage.setItem('club.alias',this.name);this.send({name:this.name})};
    this.field('event').onclick=e=>{
      const action=(e.target as HTMLElement).dataset.action;
      if(action&&!this.busy)this.send({action,laps:Number(this.field('event').querySelector('select')?.value)});
    };
    const signal=this.off.signal;
    window.addEventListener('keydown',e=>this.down(e),{capture:true,signal});
    window.addEventListener('keyup',e=>this.key.delete(e.code),{signal});
    window.addEventListener('blur',()=>{this.key.clear();this.dragging=false},{signal});
    let originX=0,originY=0;
    this.el.onpointerdown=e=>{
      if(e.target!==this.el||!this.active)return;
      originX=e.clientX;originY=e.clientY;this.dragging=true;this.el.setPointerCapture(e.pointerId);
    };
    this.el.onpointermove=e=>{
      if(!this.dragging||!this.active)return;
      this.watching=false;
      this.yaw-=e.movementX*.005;this.pitch=T.MathUtils.clamp(this.pitch-e.movementY*.004,-1.32,1.18);
    };
    this.el.onpointercancel=()=>this.dragging=false;
    this.el.onpointerup=e=>{
      if(!this.dragging)return;
      this.dragging=false;
      if(Math.hypot(e.clientX-originX,e.clientY-originY)>5)return;
      const ray=new T.Raycaster();
      ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),this.house.camera);
      ray.ray.applyMatrix4(this.house.scene.matrixWorld);
      if(ray.intersectObject(this.house.screen).length && this.house.camera.position.x<8)this.menu();
      else for(const slot of this.house.cars){
        if(!slot.model||!ray.intersectObject(slot.model.root,true).length)continue;
        if(this.nearest()===slot)this.use('race');
        else this.note('Walk up to the '+carById(slot.id)!.name+' to drive it');
        break;
      }
    };
  }
  enter(){
    void this.house.prepareCars();
    this.seated=false;this.active=true;this.el.hidden=false;this.el.classList.remove('in-race');
    this.watching=false;this.house.lower=false;this.route=[];
    this.house.shutters.forEach(s=>s.position.y=0);
    for(const c of this.house.cars)if(c.model)c.model.root.position.set(c.x,.03,0);
    this.house.camera.position.set(5.9,1.65,3.44);
    this.house.resetDoor();
    this.yaw=.96;this.pitch=-.085;
    for(const c of this.house.cars)this.house.repaint(c);
    this.refresh();this.connect();this.panel(false);this.audio();
  }
  private refresh(){
    this.house.stats(this.profile,this.venue.short,this.cb.best(),this.cb.car().name);
  }
  private audio(){
    this.field('music').textContent=this.sound?'♫   Dusk FM  ·  116 BPM':'♫   Dusk FM off';
    this.music.set(this.sound&&this.active,this.cb.volume());
  }
  private toggle(){this.sound=!this.sound;localStorage.setItem('club.sound',this.sound?'on':'off');this.audio()}
  private jump(){
    if(this.busy)return;
    this.watching=false;
    if(this.route.length){this.route=[];return}
    if(this.seated)this.stand();
    this.panel(false);
    const p=this.house.camera.position;
    const down=[[6.4,-4.22],[9.55,-4.22],[9.55,4.7],[6.81,4.7]];
    if(p.x>8){this.route=[[9.55,this.house.lower?-4.22:4.7],this.house.lower?down[0]:down[3]];return}
    if(this.byDoor()){
      this.route=this.house.lower?[...down.reverse(),[6.4,3.5],[5.9,3.44]]:[...down,[0,5.65]];
    }else if(this.house.lower){
      this.route=[[p.x,4.7],...down.reverse(),[6.4,3.5],[5.9,3.44]];
    }else{
      // Use the clear aisle around the furniture, including when leaving the window.
      const aisle=p.x< -2.38&&p.z<3.1?[[-1.62,p.z],[-1.62,3.55]]:p.z<-4.16&&p.x>0?[[6.4,p.z]]:
        p.z<1.1&&p.x>0&&p.x<5.75?[[p.x<2?-.48:3.43,p.z],[p.x<2?-.48:3.43,3.55]]:[[p.x,3.55]];
      this.route=[...aisle,[6.4,3.55],...down,[0,5.65]];
    }
  }
  private panel(open=this.field('panel').hidden,focus=false){
    this.field('panel').hidden=!open;this.key.clear();
    if(focus)this.field('chat').focus();
    else if(!open)(document.activeElement as HTMLElement)?.blur();
    this.field('social').classList.remove('unread');
  }
  private down(e:KeyboardEvent){
    if(!this.active)return;
    e.stopImmediatePropagation();
    if(e.code==='Escape'){
      e.preventDefault();if(!e.repeat)this.field('panel').hidden?this.exit():this.panel(false);return;
    }
    if(e.target instanceof HTMLInputElement){
      if(e.key==='Enter'){
        if(e.target===this.field('chat')&&e.target.value.trim()&&this.id){
          this.send({chat:e.target.value});e.target.value='';
        }else e.target.blur();
      }
      return;
    }
    if(e.target instanceof HTMLSelectElement){
      if(e.target!==this.field('swap') || !['KeyF','KeyE','KeyW','KeyS','KeyA','KeyD','KeyG'].includes(e.code))return;
      e.target.blur();
    }
    if(e.repeat)return;
    this.key.add(e.code);
    if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight'].includes(e.code)){this.route=[];this.watching=false}
    if(e.code==='KeyV')this.watch();
    if(e.code==='KeyT'){e.preventDefault();this.panel(true,true)}
    if(e.code==='KeyG')this.jump();
    if(e.code==='KeyM')this.toggle();
    if(e.code==='KeyP')this.menu();
    if(e.code==='KeyE')this.use('race');
    if(e.code==='KeyQ')this.use('pick');
    if(e.code==='KeyF')this.use('drive');
  }
  private watch(){
    if(this.house.lower||this.house.camera.position.x>8)return;
    this.watching=!this.watching;this.route=[];this.seated=false;
    if(this.watching){
      this.house.camera.position.set(0,1.65,-5.72);this.pitch=-.49;this.yaw=0;
      this.note('Pit straight · Following nearby drivers');
    }else{this.pitch=-.08;this.yaw=0}
  }
  private bySofa(){
    const p=this.house.camera.position;
    return !this.house.lower&&p.x>2.12&&p.x<5.8&&p.z<1.96&&p.z> -4.75;
  }
  private stand(){
    this.seated=false;this.house.camera.position.set(3.48,1.65,1.34);
  }
  private nearest(){
    const p=this.house.camera.position;
    if(!this.house.lower||p.x>7.5)return;
    return this.house.cars.find(c=>Math.abs(p.x-c.x)<2.35&&p.z<4.35&&p.z>-4.6);
  }
  private async use(action:string){
    if(this.busy||!this.active)return;
    if(!this.house.lower&&this.house.camera.position.z< -3.6&&Math.abs(this.house.camera.position.x)<3){this.watch();return}
    if(this.byDoor()){
      if(this.house.lower)this.jump();
      else this.house.openDoor();
      return;
    }
    if(action==='race'&&this.bySofa()){
      if(this.seated)this.stand();
      else{this.seated=true;this.house.camera.position.set(4.43,1.14,-1.49);this.yaw=1.24;this.pitch=.04}
      return;
    }
    const slot=this.nearest();
    if(!slot){if(action==='race'&&!this.house.lower&&this.house.camera.position.x<8)this.menu();return}
    if(this.grid?.ids.includes(this.id)){this.note('Leave the grid before changing cars');return}
    this.busy=true;this.key.clear();this.note('Preparing '+carById(slot.id)!.name);
    try{
      await this.cb.pick(slot.id);
      if(this.cb.car().id!==slot.id){this.note('Car unavailable');return}
      this.refresh();this.send({car:slot.id});this.note(this.cb.car().name+' selected');
      if(action==='pick')return;
      if(action==='drive'){
        if(!slot.model){this.note('Loading garage car · try again shortly');return}
        const bay=this.house.cars.indexOf(slot);
        slot.model.root.visible=false;
        this.house.shutters[bay].position.y=3.55;
        this.house.update(0);
        this.key.clear();this.route=[];this.panel(false);
        this.active=false;this.onCircuit=true;this.audio();this.el.hidden=true;
        this.local.body.visible=false;
        this.cb.restore();this.cb.launch(bay);
      }else{this.leave();this.cb.race()}
    }finally{this.busy=false}
  }
  private byDoor(){
    const p=this.house.camera.position;
    return p.x>5.5&&p.x<8&&Math.abs(p.z-(this.house.lower?4.7:-4.22))<1.48;
  }
  private noteTimer=0;
  private note(text:string){
    this.field('note').textContent=text;clearTimeout(this.noteTimer);
    this.noteTimer=window.setTimeout(()=>this.field('note').textContent='',3000);
  }
  /** the world moved to another circuit (main.ts switchCircuit): this club and its house go; main builds a new one on the next visit */
  dispose(){
    if(this.active||this.onCircuit||this.racing)this.leave();
    this.off.abort();clearTimeout(this.noteTimer);this.el.remove();
  }
  private menu(){if(!this.busy){this.leave();this.cb.menu()}}
  private exit(){if(!this.busy){this.leave();this.cb.exit()}}
  leave(){
    this.house.shutters.forEach(s=>s.position.y=0);this.house.update(0);
    this.parked();this.cb.restore();this.active=this.onCircuit=this.racing=false;this.el.hidden=true;this.dragging=false;this.key.clear();this.audio();
    this.ws?.close();this.ws=undefined;this.id='';this.grid=null;this.people=[];
    for(const a of this.humans.values())this.house.scene.remove(a.body);
    this.humans.clear();
    for(const g of this.ghosts.values())this.world.remove(g);
    this.ghosts.clear();this.field('history').replaceChildren();this.field('score').textContent='';
    this.field('note').textContent='';this.field('event').replaceChildren();
  }
  private send(data:object){
    if(this.ws?.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify(data));
  }
  private connect(){
    this.field('count').textContent='Connecting';
    const ws=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+(location.host==='localhost:5189'?'127.0.0.1:5192':location.host)+'/club-room');
    ws.onopen=()=>this.send({track:this.venue.id,name:this.name,car:this.cb.car().id});
    ws.onclose=()=>{
      if(this.ws!==ws)return;
      this.id='';this.grid=null;this.people=[];this.field('count').textContent='Solo';
      this.field('roster').textContent='Room unavailable';this.field('event').textContent='Reconnect by re-entering the club.';
      for(const a of this.humans.values())a.body.visible=false;
      if(this.racing){this.leave();this.cb.quit()}
    };
    ws.onmessage=e=>{
      if(this.ws!==ws)return;
      const m=JSON.parse(e.data);
      if(m.pose){const p=this.people.find(o=>o.id===m.id);if(p){p.pose=m.pose;p.car=m.car}return}
      if(m.id)this.id=m.id;
      if(m.line){
        const h=this.field('history'),line=document.createElement('div');line.textContent=m.line;h.append(line);
        if(h.childElementCount>35)h.firstChild!.remove();h.scrollTop=h.scrollHeight;
        if(this.field('panel').hidden&&this.active){this.note(m.line);this.field('social').classList.add('unread')}
      }
      if(m.people){
        const invited=!this.grid&&m.race;
        this.people=m.people;this.grid=m.race;this.roster();
        if(invited&&this.grid?.ids[0]!==this.id)this.note('Race open · Press T to join');
        if(this.active&&this.grid?.start&&this.grid.ids.includes(this.id)){
          this.deadline=performance.now()+this.grid.start-m.now;
          this.active=false;this.racing=true;this.finished=false;this.audio();this.key.clear();
          this.panel(false);this.el.classList.add('in-race');this.cb.restore();
          this.cb.drive(this.grid.ids.indexOf(this.id));
        }
      }
    };
  }
  private roster(){
    const ids=this.people.map(p=>p.id);
    for(const [id,a] of this.humans)if(!ids.includes(id)){this.house.scene.remove(a.body);this.humans.delete(id)}
    for(const [id,g] of this.ghosts)if(!ids.includes(id)){this.world.remove(g);this.ghosts.delete(id)}
    this.field('count').textContent=this.people.length+' in club';
    this.field('roster').textContent=this.people.map(p=>p.name+(p.id===this.id?' (you)':'')+'  ·  '+(carById(p.car)?.name??'GT3')).join('\n');
    const r=this.grid,joined=r?.ids.includes(this.id);
    const btn=(key:string,text:string)=>'<button data-action="'+key+'">'+text+'</button>';
    this.field('event').innerHTML=!r?'<select aria-label="Laps"><option value="1">1 lap</option><option value="3">3 laps</option><option value="5">5 laps</option></select>'+btn('create','Invite drivers'):
      r.laps+' lap'+(r.laps>1?'s':'')+' · '+r.ids.length+' drivers '+(r.start?' · Racing':joined?
        (r.ids[0]===this.id&&r.ids.length>1?btn('start','Start'):' · Waiting')+btn('leave','Leave'):btn('join','Join'));
  }
  private animate(a:ReturnType<typeof driver>,stride:number){
    for(const l of a.limbs){l.arm.rotation.x=l.side*stride;l.leg.rotation.x=-l.side*stride}
  }
  private local=driver();
  frame(dt:number){
    const cam=this.house.camera,p=cam.position;
    this.renderCars(dt);
    for(const c of this.house.cars)if(c.model){
      const peer=this.people.find(peer=>peer.id!==this.id&&peer.car===c.id&&peer.pose?.length===8);
      c.model.root.visible=!peer;
      const shutter=this.house.shutters[this.house.cars.indexOf(c)];
      const opening=peer?3.55:0;
      shutter.position.y=T.MathUtils.damp(shutter.position.y,opening,12,dt);
    }
    const axis=(a:string,b:string)=>Number(this.key.has(a))-Number(this.key.has(b));
    this.yaw+=axis('ArrowLeft','ArrowRight')*dt*1.85;
    const x=axis('KeyD','KeyA'),z=axis('KeyS','KeyW'),speed=this.key.has('ShiftLeft')?5.4:3.25;
    const dir=new T.Vector3(x,0,z).normalize().applyAxisAngle(new T.Vector3(0,1,0),this.yaw).multiplyScalar(dt*speed);
    if(this.route.length){
      const [tx,tz]=this.route[0],dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);
      if(d<.14){
        this.route.shift();
        if(!this.route.length){this.yaw=this.house.lower?0:.96;this.pitch=-.1}
      }else{
        dir.set(dx,0,dz).setLength(Math.min(d,dt*5.8));
        const turn=Math.atan2(-dx,-dz)-this.yaw;
        this.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*9);
        this.pitch=T.MathUtils.damp(this.pitch,p.x>8&&Math.abs(dz)>1?(dz>0?-.54:.36):-.12,7,dt);
      }
    }
    if(this.seated&&(x||z))this.stand();
    const oldX=p.x,oldZ=p.z;
    this.house.move(dir.x,dir.z);
    if(this.route.length&&dt>0&&dir.lengthSq()>0&&p.x===oldX&&p.z===oldZ&&Math.abs(p.x-8)>.5){
      this.route=[];this.note('Path blocked · Walk into the aisle and press G');
    }
    if(x||z)this.phase+=dt*speed*2.7;
    p.y=this.seated?1.14:this.house.elevation+1.65+((x||z)?.026*Math.sin(this.phase*2):0);cam.rotation.set(this.pitch,this.yaw,0,'YXZ');
    if(!this.local.body.parent){
      this.house.scene.add(this.local.body);
      this.local.body.children.slice(3,6).forEach(o=>o.visible=false);this.local.body.visible=true;
    }
    this.local.body.visible=!this.seated;
    this.local.body.rotation.y=this.yaw;this.local.body.position.set(p.x+.18*Math.sin(this.yaw),this.house.elevation,p.z+.18*Math.cos(this.yaw));
    this.animate(this.local,(x||z)?.4*Math.sin(this.phase):0);
    const slot=this.nearest(),garage=this.house.lower;
    const swap=this.field<HTMLSelectElement>('swap');
    swap.hidden=!slot;
    swap.disabled=this.busy||!slot?.model;
    if(slot && swap.dataset.slot!==slot.id){
      swap.dataset.slot=slot.id;
      swap.value=slot.id;
      for(const option of swap.options){
        option.disabled=this.house.cars.some(other=>other!==slot && other.id===option.value);
      }
    }
    if(!slot)swap.blur();
    else if(!this.busy && document.activeElement!==swap && swap.value!==slot.id)swap.value=slot.id;
    this.field('watch').hidden=garage||p.x>8;
    this.field('use').hidden=!!this.route.length||p.x>8||(garage&&!slot&&!this.byDoor());
    const prompt=!garage&&p.z< -3.6&&Math.abs(p.x)<3?(this.watching?'E   /   Stop following':'E   /   Watch pit straight'):this.byDoor()?(garage?'E   /   Upstairs':this.house.doorOpen?'Walk through   /   Garage':'E   /   Open stair door'):slot?'E   /   Race '+carById(slot.id)!.name:garage?'':this.bySofa()?(this.seated?'E   /   Stand':'E   /   Sit'):'E   /   Choose mode';
    if(this.field('use').textContent!==prompt)this.field('use').textContent=prompt;
    this.field('drive').hidden=this.field('select').hidden=!slot;
    if(this.field('garage').dataset.zone!==String(garage)){
      this.field('garage').dataset.zone=String(garage);
      this.field('garage').innerHTML=garage?'<kbd>G</kbd> Lounge':'<kbd>G</kbd> Garage';
    }
    if(performance.now()-this.sent>70){this.sent=performance.now();this.send({pose:[p.x,p.z,this.yaw,this.house.elevation]})}
    for(const peer of this.people){
      if(peer.id===this.id)continue;
      let a=this.humans.get(peer.id);
      if(!a){
        a=driver();this.humans.set(peer.id,a);this.house.scene.add(a.body);
        const label=new T.Mesh(new T.PlaneGeometry(1.42,.18),sign(peer.name));label.position.y=2.1;a.body.add(label);
      }
      const t=peer.pose;
      a.body.visible=!!t&&t.length<=4&&Math.hypot(p.x-t[0],p.z-t[1])>.44;
      if(!a.body.visible||!t)continue;
      if(Math.abs(t[0]-8)<1.65&&Math.abs(t[1]+4.22)<1.35&&(t[3]??0)>-1)this.house.openDoor();
      const dst=new T.Vector3(t[0],t[3]??0,t[1]),walk=a.body.position.distanceTo(dst)>.05;
      a.body.position.lerp(dst,1-Math.exp(-15*dt));a.body.rotation.y=t[2];
      a.body.children.at(-1)!.lookAt(this.house.scene.localToWorld(p.clone()));
      this.animate(a,walk?.45*Math.sin(performance.now()*.009):0);
    }
    const target=this.watching?[...this.ghosts.values()].find(g=>g.visible)?.position:undefined;
    this.house.update(dt);this.cb.view(cam,dt,target);
    if(this.watching){const rot=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ');this.yaw=rot.y;this.pitch=rot.x}

  }
  private renderCars(dt:number,obj?:T.Object3D){
    for(const peer of this.people){
      if(peer.id===this.id)continue;
      if(peer.pose?.length!==8){const old=this.ghosts.get(peer.id);if(old)old.visible=false;continue}
      const car=carById(peer.car);if(!car)continue;
      let ghost=this.ghosts.get(peer.id);
      if(ghost&&ghost.name!==peer.car){this.world.remove(ghost);ghost=undefined}
      if(!ghost){
        ghost=new T.Group();ghost.name=peer.car;ghost.visible=false;this.world.add(ghost);this.ghosts.set(peer.id,ghost);
        if(!this.models.has(car.id)){
          const model=new CarModel(car.model);
          this.models.set(car.id,model.load(import.meta.env.BASE_URL,false).then(()=>{
            const team=GT_ENTRIES.find(t=>t.car===car.id);
            if(team){const e=teamEntry(team,0);model.repaint(e.paint,LIVERIES[e.livery])}
            return model;
          }));
        }
        const root=ghost;
        this.models.get(car.id)!.then(m=>root.add(m.root.clone(true))).catch(()=>this.note('Rival model unavailable'));
      }
      const t=peer.pose;
      if(!t||t.length!==8){ghost.visible=false;continue}
      const pos=new T.Vector3().fromArray(t),q=new T.Quaternion().fromArray(t,3).normalize();
      const mix=ghost.position.distanceTo(pos)>10?1:1-Math.exp(-18*dt);
      ghost.position.lerp(pos,mix);ghost.quaternion.slerp(q,mix);
      ghost.visible=!obj||pos.distanceTo(obj.position)>2.2;
    }
  }
  get waiting(){return this.racing&&performance.now()<this.deadline}
  raceFrame(obj:T.Object3D,lap:number,progress:number,dt:number){
    const grid=this.grid;if(!this.racing&&!this.onCircuit)return;
    const now=performance.now();
    const distance=lap-1+progress;
    if(now-this.sent>60){
      this.sent=now;
      this.send({pose:[...obj.position.toArray(),...obj.quaternion.toArray(),distance]});
    }
    this.renderCars(dt,obj);
    if(!this.racing||!grid)return;
    if(lap>grid.laps&&!this.finished){this.finished=true;this.send({action:'finish'})}
    const field=this.people.filter(p=>grid.ids.includes(p.id));
    const score=(p:Person)=>p.id===this.id?distance:p.pose?.[7]??0;
    field.sort((a,b)=>a.finish||b.finish?(a.finish||Infinity)-(b.finish||Infinity):score(b)-score(a));
    const scoreText=this.waiting?'CLUB RACE   /   '+Math.ceil((this.deadline-now)/1000):
      (this.finished?'FINISH   /   ESC TO EXIT':'CLUB   /   LAP '+lap+' OF '+grid.laps)+'\n'+field.map((p,i)=>
        (i+1)+'   '+p.name+(p.finish?'   '+(p.finish/1000).toFixed(2)+' s':'')).join('\n');
    if(this.field('score').textContent!==scoreText)this.field('score').textContent=scoreText;
  }
}
