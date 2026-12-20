exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
edit('world/PitLane.ts',('const ease =',"""// Rotate each bone in its parent's space to aim the limb in crew-local coordinates.
function aim(frame:T.Group,bone:T.Object3D,direction:T.Vector3,weight:number){
  const q=bone.parent!.getWorldQuaternion(new T.Quaternion()).invert();
  const from=bone.children[0].position.clone().normalize().applyQuaternion(bone.quaternion);
  const to=direction.normalize().applyQuaternion(frame.getWorldQuaternion(new T.Quaternion())).applyQuaternion(q);
  bone.quaternion.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(from,to),weight));
}
const ease ="""),
('const helmet=new T.Mesh(lid,b.paint)','const helmet=new T.Mesh(lid,rubber)'),
('glass.scale.set(1.03,.47,1.04); glass.position.z=.028;', 'glass.scale.set(1.08,.48,1.17); glass.position.z=.049;'),
('const pt=new T.Vector3();',"""const pt=new T.Vector3();
      const hips=body.getObjectByName('Skeleton_torso_joint_1')!;
      const arms=['Skeleton_arm_joint_L__4_','Skeleton_arm_joint_R'].map(k=>body.getObjectByName(k)!);
      const legs=['leg_joint_L_1','leg_joint_R_1'].map(k=>body.getObjectByName(k)!);
      const torso=body.getObjectByName('Skeleton_torso_joint_2')!;"""),
('side*1.68,across','side*1.74,across'),
('mixer.setTime(t*1.76*(1-work)+work*.24);','mixer.setTime(t<1.65?Math.min(t,1.12)*1.58:1.12*1.58+Math.max(0,t-4.85)*1.58);'),
('''        body.rotation.x=.68*work;
        body.position.y=-.21*work;
        body.getWorldPosition(pt);''',"""        // Kneel with one planted foot, bring the wheel gun to the hub.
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
        }"""),
('helmet.position.y+=.07;', 'helmet.position.y+=.126;helmet.position.z+=.015;'),
('wheel.position.set(man.position.x-side*(.49-.29*pull),.36+.16*(1-work),man.position.z+end*.38*(1-pull));',"""wheel.position.set(T.MathUtils.lerp(man.position.x-side*.37,side*(.89+.39*pull),work),
          .36+.14*(1-work),man.position.z+end*(.56*(1-work)+.39*pull));
        wheel.visible=work<.94 || (t>1.8 && t<3.91);"""),
('    if(!b.animate.length) {void this.staff(i);return;}','    if(!b.animate.length) {void this.staff(i);return;}'))
edit('world/PitSigns.ts',("board(pit.box,pit.width-2.2,'YOUR BOX',4.5,3.3", "board(pit.box+3.38,pit.width-2.2,'YOUR BOX',4.0,3.55"))
edit('ui/PitStop.ts',('  private last=',"""  private wheels: import('three').Object3D[]=[];
  private last="""),('team:string,tyre:Compound){','team:string,tyre:Compound,object:import(\'three\').Object3D){'),
('    this.player=r?',"""    this.wheels=[];
    object.traverse(o=>{if(o.name.startsWith('pivot_'))this.wheels.push(o);});
    this.player=r?"""),
('    this.panel.hidden=true;this.lane.root.visible=false;',"""    for(const w of this.wheels)w.visible=true;
    this.panel.hidden=true;this.lane.root.visible=false;"""),
('    if(serving && !this.locked)',"""    for(const w of this.wheels)w.visible=!(this.left<4.2 && this.left>2.09);
    if(serving && !this.locked)"""),
("    const serving=this.last==='service';","    const serving=this.last==='service';"))
edit('main.ts',('savedTeam(car.car.id),setup.compound);','savedTeam(car.car.id),setup.compound,car.object);'))
edit('ui/styles.css',('div i[data-compound="wet"]','div i.wet'))
edit('ui/front.ts',('Stop in your pit box for 6 seconds to fit the recommended tyres.', 'Stop in your coloured box, choose tyres or press Enter for the engineer’s pick. Service takes 6 s.'))
edit('world/track/grass.ts',('        const eB = T.vergeAtK(k, side);','        if (T.pit?.side === side && T.pitU(s0) >= 0) continue;\n        const eB = T.vergeAtK(k, side);'))
edit('game/Session.ts',('  pitHold: 1.5,       // s stopped in the box before the crew starts\n',''),(' private pitHold = 0;',''),('this.wear = 0; this.pitHold = 0;', 'this.wear = 0;'),('''      this.pitHold += dt;
      if (this.requestFuel) {
        this.requestFuel = false;
        this.pitFuel = this.setup.fuel;
        this.pitLeft = Math.max(ENDURO.tyreTime, (this.setup.fuel - this.fuelL) / ENDURO.fuelRate);
        e.pit = this.pitLeft; this.pitHold = 0;
      }
    } else this.pitHold = 0;''','''      this.requestFuel = false;
      this.pitFuel = this.setup.fuel;
      this.pitLeft = Math.max(ENDURO.tyreTime, (this.setup.fuel - this.fuelL) / ENDURO.fuelRate);
      e.pit = this.pitLeft;
    }'''))
edit('ui/index.ts',('        mark.title =',"""        mark.style.backgroundColor = r.logo?.endsWith('bentley.png') ? '#153832' : '';
        mark.title ="""))
