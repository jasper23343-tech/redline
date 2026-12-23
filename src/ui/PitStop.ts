import type { Vehicle } from '../car/Vehicle';
import type { Race } from '../game/Race';
import type { Session } from '../game/Session';
import { COMPOUNDS, type Compound } from '../game/Setup';
import { HOLD } from '../game/AI';
import { playerEntry } from '../game/Teams';
import { PitLane } from '../world/PitLane';
import type { Car } from '../car/cars';
import type { DriverInput } from '../core/types';

export class PitStop {
  private panel=document.createElement('section');
  private asking=false;
  private departed=true;
  private fitting:Compound='medium';
  private suggest:Compound='medium';
  private solo=0;
  private delay=0;
  private held=0;
  private race:Race|null=null;
  private session!:Session;
  private v!:Vehicle;
  private player=0;
  private wheels: import('three').Object3D[]=[];
  private last='';
  /** replaced when the world moves to another circuit (main.ts switchCircuit); the key listener stays this object's */
  lane:PitLane;
  constructor(lane:PitLane){
    this.lane=lane;
    this.panel.className='pit-menu'; this.panel.hidden=true;
    document.body.append(this.panel);
    this.panel.onclick=e=>{
      const id=(e.target as HTMLElement).closest('button')?.dataset.fit;
      if(id)this.choose(id);
    };
    window.addEventListener('keydown',e=>{
      if(!this.asking || this.panel.hidden || e.repeat)return;
      const choice=e.key==='Enter'?this.suggest:e.key==='0'?'skip':COMPOUNDS[Number(e.key)-1];
      if(choice){ e.preventDefault();e.stopImmediatePropagation();this.choose(choice); }
    },true);
  }
  start(r:Race|null,s:Session,v:Vehicle,car:Car,team:string,tyre:Compound,object:import('three').Object3D){
    this.stop();this.race=r;this.session=s;this.v=v;this.fitting=tyre;
    this.departed=true; this.lane.reset();
    if(!v.track.pit)return;
    this.wheels=[];
    object.traverse(o=>{if(o.name.startsWith('pivot_'))this.wheels.push(o);});
    this.player=r?r.racers.findIndex(x=>!x.ai):0;
    if(r) r.entries.forEach((e,i)=>this.lane.bay(i,r.crews[i].boxOffset,e));
    else this.lane.bay(0,0,playerEntry(car,team));
    void this.lane.staff(this.player);
  }
  stop(){
    for(const w of this.wheels)w.visible=true;
    this.panel.hidden=true;this.lane.root.visible=false;this.asking=false;
    this.solo=this.delay=this.held=0;this.race=null;this.last='';
  }
  get left(){return this.race?.director.service ?? this.solo;}
  get locked(){return this.asking || this.left>0 || !!this.session?.endurance?.pit;}
  filter(di:DriverInput){
    if(!this.locked)return di;
    this.v.stopArmed=false;
    if(this.v.reverseByBrake){this.v.reverseByBrake=false;this.v.gear=1;}
    return HOLD;
  }
  private choose(id:string){
    if(!this.asking)return;
    this.asking=false; this.panel.hidden=true;
    if(id==='skip')return;
    // Centre a slightly crooked stop before the crew approaches. The second
    // sample has zero lateral velocity, so the car faces along the pit lane.
    const tr=this.v.track,p=tr.pit!;
    const s=tr.wrap(p.box), offset=p.side*(tr.halfWidth(s)+p.width-2.2);
    this.v.guidePit(s,offset,0,1/60);
    this.v.guidePit(s,offset,0,1/60);
    this.fitting=id as Compound;
    if(this.race)this.race.director.choose(this.fitting);
    else {
      this.solo=6;
      if(this.session.endurance)this.session.requestFuel=true;
    }
  }
  update(dt:number){
    const v=this.v,t=v.telemetry,tr=v.track,p=tr.pit,r=this.race;
    if(!p)return;
    const ds=tr.wrap(p.box-t.s+tr.length/2)-tr.length/2;
    const edge=t.t*p.side-tr.halfWidth(t.s);
    const inside=Math.abs(ds)<3.6 && edge>p.width-4.3 && edge<p.width+.5;
    if(!inside && !this.locked){this.departed=true;this.delay=0;}
    const e=this.session.endurance;
    const serving=this.last==='service';
    if(this.solo>0){
      this.solo=Math.max(0,this.solo-dt);
      if(!this.solo)this.session.fit(this.fitting);
    }
    if(r)r.crews.forEach((crew,i)=>this.lane.service(i,crew.service,r.racers[i].vehicle));
    else this.lane.service(0,this.solo,v);
    for(const w of this.wheels)w.visible=!(this.left<4.2 && this.left>2.09);
    if(serving && !this.locked)this.delay=3;
    this.delay=Math.max(0,this.delay-dt);
    this.held=inside && Math.abs(t.speed)<1 ? this.held+dt : 0;
    if(this.departed && this.held>.24 && !this.locked && (!r||r.green)){
      this.departed=false;this.asking=true;
      this.suggest=v.wetness>.65?'wet':r?.director.recommendation ?? (e && e.laps-e.lap>2?'hard':e?'medium':'soft');
    }
    const state=this.asking?'choose':this.locked?'service':this.delay?'go':'';
    this.panel.hidden=!state;
    if(state!==this.last){
      if(state==='choose'){
        const why=v.wetness>.65?'Standing water':this.suggest==='soft'?'Short run':this.suggest==='hard'?'Long stint':'Balanced stint';
        this.panel.innerHTML=`<header>PIT WALL &nbsp; / &nbsp; ${r?.director.compound??this.fitting} fitted</header>
          <h2>Choose tyres</h2>
          <p>Engineer recommends <b>${this.suggest}s</b> · ${why}</p>
          <div>${COMPOUNDS.map((c,i)=>`<button data-fit="${c}" class="${c===this.suggest?'best':''}"><i>${i+1}</i>${c}</button>`).join('')}</div>
          <footer>Enter · Accept &nbsp; / &nbsp; 6 s service${e?' + fuel':''} <button data-fit="skip">0 · Leave</button></footer>`;
      } else if(state==='service')this.panel.innerHTML='<header>PIT CREW</header><strong></strong><progress max="6"></progress>';
      else if(state==='go')this.panel.innerHTML='<header>GO &nbsp; / &nbsp; '+this.fitting+'s fitted</header>';
      this.last=state;
    }
    if(state==='service'){
      const left=Math.max(this.left,e?.pit??0);
      this.panel.querySelector('strong')!.textContent=(this.left?'Fitting '+this.fitting+'s':'Refuelling')+' · '+left.toFixed(1)+' s';
      this.panel.querySelector('progress')!.value=6-this.left;
    }
  }
  hide(){this.panel.hidden=true;}
}
