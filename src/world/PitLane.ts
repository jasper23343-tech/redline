import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { TrackData } from './TrackData';
import type { Entry } from '../game/Teams';
import type { Vehicle } from '../car/Vehicle';

const cube = new T.BoxGeometry(), rubber = new T.MeshStandardMaterial({color:0x16181c});
const tyre = new T.CylinderGeometry(.33,.33,.29,24);
const rim = new T.CylinderGeometry(.22,.22,.3,20);
const metal = new T.MeshStandardMaterial({color:0x626b72,metalness:.65,roughness:.34});
const lid = new T.SphereGeometry(.183,16,12);
const visor = new T.MeshStandardMaterial({color:0x11151c,roughness:.14});
const crewFile = new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'models/mechanic.glb').catch(()=>null);
function block(g:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number) {
  const b = new T.Mesh(cube,m);
  b.scale.set(w,h,d); b.position.set(x,y,z); g.add(b);
  return b;
}
function spare(g:T.Group) {
  const wheel = new T.Group();
  wheel.add(new T.Mesh(tyre,rubber), new T.Mesh(rim,metal));
  g.add(wheel);
  return wheel;
}
// Rotate each bone in its parent's space to aim the limb in crew-local coordinates.
function aim(frame:T.Group,bone:T.Object3D,direction:T.Vector3,weight:number){
  const q=bone.parent!.getWorldQuaternion(new T.Quaternion()).invert();
  const from=bone.children[0].position.clone().normalize().applyQuaternion(bone.quaternion);
  const to=direction.normalize().applyQuaternion(frame.getWorldQuaternion(new T.Quaternion())).applyQuaternion(q);
  bone.quaternion.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(from,to),weight));
}
const ease = T.MathUtils.smoothstep;
type Motion = (time:number,v:Vehicle)=>void;
export class PitLane {
  readonly root = new T.Group();
  private bays: {g:T.Group;label:T.MeshBasicMaterial;paint:T.MeshStandardMaterial;crew:T.Group;animate:Motion[]}[]=[];
  constructor(private tr:TrackData,scene:T.Scene) {
    this.root.name='Pit garages'; scene.add(this.root);
    this.root.visible=false;
  }
  bay(i:number,offset:number,e:Entry) {
    const p=this.tr.pit!;
    if(!this.bays[i]){
      const g=new T.Group(), crew=new T.Group();
      this.root.add(g,crew);
      const paint=new T.MeshStandardMaterial(), label=new T.MeshBasicMaterial({side:T.DoubleSide});
      const S=p.side;
      // Recessed dark work area, cabinets and overhead tyre gantry on the garage side.
      block(g,rubber,2.36*S,1.51,0,.16,3.02,6.78);
      block(g,paint,2.03*S,.46,0,.55,.92,2.6);
      for (const z of [-3.27,3.27]) block(g,paint,2.09*S,1.51,z,.22,3.02,.19);
      for (const z of [-2.16,2.16]) for(let j=0;j<3;j++)
        spare(g).position.set(1.95*S,.15+.30*j,z);
      block(g,paint,1.36*S,3.04,0,2.03,.14,6.74);
      block(g,new T.MeshBasicMaterial({color:0xfff5e4}),.46*S,2.94,0,.08,.06,6.52);
      const board=new T.Mesh(new T.PlaneGeometry(6.48,.84),label);
      board.rotation.y=-S*Math.PI/2;
      board.position.set(.35*S,3.45,0);g.add(board);
      for (const x of [-1.86,1.86]) block(g,paint,x,.034,0,.13,.025,6.32);
      for (const z of [-3.12,3.12]) block(g,paint,0,.038,z,3.82,.026,.11);
      this.bays.push({g,crew,paint,label,animate:[]});
    }
    const b=this.bays[i], s=p.box+offset;
    b.g.position.copy(this.tr.worldPoint(s,p.side*(this.tr.halfWidth(s)+p.width-2.2)));
    const r=this.tr.rightAt(s);
    b.g.rotation.y=Math.atan2(-r.z,r.x);
    const ahead=this.tr.worldPoint(s+2,p.side*(this.tr.halfWidth(s+2)+p.width-2.2));
    b.g.rotateX(Math.atan2(ahead.y-b.g.position.y,2));
    b.paint.color.set(e.color);
    const c=document.createElement('canvas'); c.width=1024;c.height=132;
    const ctx=c.getContext('2d')!;
    ctx.fillStyle='#10151b';ctx.fillRect(0,0,1024,132);
    ctx.fillStyle=e.color;ctx.fillRect(0,0,18,132);ctx.fillRect(0,120,1024,12);
    ctx.font='italic 900 68px Arial';ctx.textBaseline='middle';
    ctx.fillStyle='white';ctx.fillText((e.team?.name??'PRIVATEER').toUpperCase(),40,65,777);
    ctx.fillStyle=e.color;ctx.fillText('#'+e.number,844,65,165);
    b.label.map?.dispose(); b.label.map=new T.CanvasTexture(c); b.label.map.colorSpace=T.SRGBColorSpace;b.label.needsUpdate=true;
    b.g.visible=true;b.crew.visible=false;
  }
  reset() { for(const b of this.bays) b.g.visible=b.crew.visible=false; this.root.visible=!!this.tr.pit; }
  async staff(i:number){
    const b=this.bays[i], file=await crewFile;
    if(!file || !b || b.animate.length) return;
    for(let j=0;j<4;j++){
      const side=j%2?1:-1, end=j<2?-1:1;
      const body=clone(file.scene), man=new T.Group();
      b.crew.add(man);man.add(body);
      body.scale.setScalar(1.15);
      body.traverse(o=>{if(o instanceof T.Mesh){o.material=b.paint;o.frustumCulled=false;o.castShadow=true;}});
      const helmet=new T.Mesh(lid,rubber),glass=new T.Mesh(lid,visor);
      glass.scale.set(1.08,.48,1.17); glass.position.z=.049;
      helmet.add(glass);man.add(helmet);
      const head=body.getObjectByName('Skeleton_neck_joint_2')!;
      const mixer=new T.AnimationMixer(body);
      mixer.clipAction(file.animations[0]).play();
      const wheel=spare(b.crew);wheel.rotation.z=Math.PI/2;
      const tool=block(b.crew,metal,0,0,0,.44,.105,.13);
      const pt=new T.Vector3();
      const hips=body.getObjectByName('Skeleton_torso_joint_1')!;
      const arms=['Skeleton_arm_joint_L__4_','Skeleton_arm_joint_R'].map(k=>body.getObjectByName(k)!);
      const legs=['leg_joint_L_1','leg_joint_R_1'].map(k=>body.getObjectByName(k)!);
      const torso=body.getObjectByName('Skeleton_torso_joint_2')!;
      b.animate.push((t,v)=>{
        const run=ease(t,0,1.27)-ease(t,4.75,6);
        const work=ease(t,1,1.64)-ease(t,4.39,4.94);
        const baySide=this.tr.pit!.side;
        const corner=end*v.wheelbase*.5;
        const across=ease(run,.18,.72);
        man.position.set(T.MathUtils.lerp(baySide*1.62,side*1.74,across),0,corner+end*(1-run)*1.48);
        man.rotation.y=work>.2 ? -side*Math.PI/2 : Math.atan2((side*1.68-baySide*1.62)*(t<3?1:-1),-end*(t<3?1:-1));
        mixer.setTime(t<1.65?Math.min(t,1.12)*1.58:1.12*1.58+Math.max(0,t-4.85)*1.58);
        // Kneel with one planted foot, bring the wheel gun to the hub.
        body.position.y=-.32*work;
        aim(man,hips,new T.Vector3(0,1,.37),work);
        aim(man,torso,new T.Vector3(0,.73,.62),work);
        for(let l=0;l<2;l++){
          const sign=l===0?1:-1,leg=legs[l],arm=arms[l];
          aim(man,leg,new T.Vector3(sign*.18,l?-.98:-.1,l?.12:.96),work);
          aim(man,leg.children[0],new T.Vector3(0,l?-.12:-1,l?-1:-.14),work);
          aim(man,leg.children[0].children[0],new T.Vector3(0,-.27,1),work);
          aim(man,arm,new T.Vector3(sign*.26,-.91,.38),work);
          aim(man,arm.children[0],new T.Vector3(-sign*.23,-.56,.78+.12*Math.sin(18*t)),work);
        }
        head.getWorldPosition(pt);man.worldToLocal(pt);
        helmet.position.copy(pt);helmet.position.y+=.154;helmet.position.z+=.066;
        const pull=ease(t,1.8,2.36)-ease(t,3.35,3.91);
        wheel.position.set(T.MathUtils.lerp(man.position.x-side*.37,side*(.89+.39*pull),work),
          .36+.14*(1-work),man.position.z+end*(.56*(1-work)+.39*pull));
        wheel.visible=work<.94 || (t>1.8 && t<3.91);
        wheel.rotation.x=t*2;
        tool.position.set(side*1.24,.35+.05*Math.sin(t*28),corner);tool.visible=work>.8;
      });
    }
  }
  service(i:number,left:number,v:Vehicle) {
    const b=this.bays[i]; if(!b)return;
    b.crew.visible=left>0;
    if(!left)return;
    if(!b.animate.length) {void this.staff(i);return;}
    const t=v.telemetry;
    b.crew.position.copy(this.tr.worldPoint(t.s,t.t));
    b.crew.rotation.y=-t.heading-Math.PI/2;
    for(const animate of b.animate) animate(6-Math.min(6,left),v);
  }
  view(camera:T.PerspectiveCamera,v:Vehicle){
    const p=this.tr.pit!,t=v.telemetry;
    const target=this.tr.worldPoint(t.s,t.t);
    const right=this.tr.rightAt(t.s);
    camera.position.copy(target).addScaledVector(right,-4.9*p.side).add(new T.Vector3(-right.z,0,right.x).multiplyScalar(3.95));
    camera.position.y+=2.52;
    target.y+=.89;camera.lookAt(target);
  }
}
