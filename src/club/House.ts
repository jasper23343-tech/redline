import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {TrackData} from '../world/TrackData';
import {CarModel,disposeUnused} from '../car/Model';
import {carById, type CarId} from '../car/cars';
import {LIVERIES} from '../car/livery';
import {playerEntry,savedTeam} from '../game/Teams';
import {levelOf,type Profile} from '../game/Profile';

const base=import.meta.env.BASE_URL+'assets/';
const paint=(color:number)=>new T.MeshStandardMaterial({color,roughness:.74});
const glow=(color:number)=>new T.MeshBasicMaterial({color,toneMapped:false});
function art(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void) {
  const el=document.createElement('canvas');el.width=w;el.height=h;
  draw(el.getContext('2d')!);
  const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return new T.MeshBasicMaterial({map:t,toneMapped:false,transparent:true,depthWrite:false});
}
export function sign(text:string){
  return art(1024,128,c=>{
    c.fillStyle='#101516';c.fillRect(0,0,1024,128);
    c.fillStyle='#c7f733';c.fillRect(0,0,14,128);
    c.fillStyle='white';c.textAlign='center';c.font='italic 700 73px "Barlow Semi Condensed"';
    c.fillText(text,512,88,964);
  });
}
export class House{
  scene=new T.Group();
  camera=new T.PerspectiveCamera(68,1,.036,260);
  screen=new T.Mesh(new T.PlaneGeometry(5.45,2.75),glow(0x111111));
  cars: {x:number,id:CarId,model?:CarModel}[]=[{x:-5,id:'bentley'},{x:0,id:'huracan'},{x:5,id:'gr'},
    {x:-10,id:'r8evo'},{x:-15,id:'z4'},{x:-20,id:'mustang'}];
  readonly shutters:T.Group[]=[];
  readonly door=new T.Group();
  private slide=0;
  private hold=0;
  get doorOpen(){ return this.slide>.93 }
  openDoor(){ this.hold=1.4 }
  resetDoor(){
    this.hold=0;
    this.slide=0;
    this.updateDoor(0);
  }
  private updateDoor(dt:number){
    const p=this.camera.position;
    if((!this.lower || p.x>8) && Math.abs(p.x-8)<1.65 && Math.abs(p.z+4.22)<1.35)this.openDoor();
    this.hold=Math.max(0,this.hold-dt);
    this.slide=T.MathUtils.clamp(this.slide+dt*(this.hold>0?1.55:-1.15),0,1);
    const travel=.42+.84*T.MathUtils.smoothstep(this.slide,0,1);
    this.door.children[0].position.z=-travel;
    this.door.children[1].position.z=travel;
  }
  lower=false;
  private garage=new T.Group();
  private loader=new GLTFLoader();
  private furnish(name:string,x:number,z:number,width:number,yaw=0,y=0){
    this.loader.load(base+'club/'+name+'/'+name+'.gltf',g=>{
      const o=g.scene,b=new T.Box3().setFromObject(o),a=b.getSize(new T.Vector3());
      const scale=width/Math.max(a.x,a.z);
      o.scale.setScalar(scale);
      o.position.copy(b.getCenter(new T.Vector3())).multiplyScalar(-scale);o.position.y=-b.min.y*scale;
      const root=new T.Group();root.add(o);root.rotation.y=yaw;root.position.set(x,y,z);this.scene.add(root);
      if(!y)this.shadow(x,z,(Math.abs(Math.cos(yaw))*a.x+Math.abs(Math.sin(yaw))*a.z)*scale*1.7,(Math.abs(Math.cos(yaw))*a.z+Math.abs(Math.sin(yaw))*a.x)*scale*1.7);
    });
  }
  private bounds:number[][]=[];
  private cube=new T.BoxGeometry();
  private soft=art(128,128,c=>{
    const g=c.createRadialGradient(64,64,2,64,64,64);
    g.addColorStop(0,'#080405ef');g.addColorStop(.52,'#080408aa');g.addColorStop(1,'#08040800');c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  private shadow(x:number,z:number,w:number,d:number){
    const m=new T.Mesh(new T.PlaneGeometry(w,d),this.soft);
    m.rotation.x=-Math.PI/2;m.position.set(x,.013,z);this.scene.add(m);
  }
  private box(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0,parent:T.Object3D=this.scene){
    const b=new T.Mesh(r?new RoundedBoxGeometry(w,h,d,3,r):this.cube,mat);
    if(!r)b.scale.set(w,h,d);
    b.position.set(x,y,z);parent.add(b);return b;
  }
  constructor(world:T.Scene,readonly track:TrackData){
    const scene=this.scene;
    const pit=track.pit!,s=track.clubS;
    const front=track.worldPoint(s,pit.side*(track.halfWidth(s)+pit.width+3.2));
    const outward=track.rightAt(s).multiplyScalar(pit.side);
    scene.name='APEX Club | pit building';
    scene.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),outward);
    scene.position.copy(front).addScaledVector(outward,6);
    scene.position.y=track.surfaceHeight(s,pit.side*(track.halfWidth(s)+pit.width))+5.25;
    world.add(scene);scene.updateMatrixWorld(true);
    const box=this.box.bind(this);
    const oak=paint(0x704330),steel=paint(0x24272a),coal=paint(0x121519),cream=paint(0xc8b397);
    const warm=glow(0xffdfa3),ice=glow(0xe2f3ff),lime=glow(0xd3fc37);

    const texture=(name:string,a:number,b:number)=>{
      const t=new T.TextureLoader().load(base+'ph/'+name+'/'+name+'_diff_1k.webp');
      t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(a,b);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
      return t;
    };
    const floor=new T.MeshStandardMaterial({map:texture('brushed_concrete',7,3),roughness:.4,color:0xa8a19b});
    box(floor,0,-.08,.5,16,.16,13);
    const walnut=new T.MeshStandardMaterial({map:texture('weathered_planks',4,4),color:0x996e50,roughness:.55});
    box(walnut,0,0,.5,15.95,.01,12.97);
    for(let x=-8;x<=8;x+=2)box(steel,x,.001,.5,.009,.002,13);
    for(let z=-6;z<=7;z+=2)box(steel,0,.001,z,16,.002,.009);
    box(coal,1.5,4.52,.5,19,.2,13);
    box(steel,1.5,2.2,7,19,4.5,.24);
    for(const x of [-7.4,7.4])box(warm,x,4.22,.46,.042,.032,12.45);
    for(const z of [-5.76,6.69])box(warm,0,4.19,z,15.52,.044,.026);
    box(steel,-8,2.2,.5,.25,4.5,13);

    for(let i=0;i<82;i++)box(i%5?oak:paint(0x734129),i*.196-7.94,4.35,.5,.136,.14,13);
    for(const z of [-5.5,-.8,5.4])box(warm,0,4.267,z,16,.027,.046);
    for(let i=0;i<64;i++)box(oak,-7.83,2.17,-5.9+.2*i,.1,4.32,.124);
    for(let x=-8;x<8.1;x+=3.2){
      box(coal,x,2.16,-5.94,.075,4.32,.15);
      box(steel,x+.04,2.16,-5.85,.014,4.32,.02);
    }
    box(coal,0,.08,-5.95,16,.16,.2);
    const glass=new T.MeshBasicMaterial({color:0xffdfbd,transparent:true,opacity:.047,depthWrite:false});
    box(glass,0,2.15,-6,16,4.3,.02);
    // TV wall faces the centre of the lounge.
    // Wall ribbing, cove lighting and a recessed media bench.
    const fluted=paint(0x30231e);
    const wall=new T.Group();wall.position.set(-5.34,0,-3.43);wall.rotation.y=.74;scene.add(wall);
    box(coal,0,2,0,6.31,4.65,.38,0,wall);
    box(oak,0,1.94,.23,5.78,3.07,.13,0,wall);
    box(steel,0,1.94,.31,5.62,2.93,.12,0,wall);
    this.screen.position.set(0,1.94,.39);wall.add(this.screen);
    for(let k=-32;k<=32;k++)box(fluted,k*.095,2.14,.199,.054,4.25,.055,0,wall);
    box(paint(0x553f30),0,.29,.53,6.03,.32,.65,.045,wall);
    box(steel,0,.46,.53,6.07,.043,.68,0,wall);
    box(warm,0,.127,.72,5.89,.024,.038,0,wall);
    box(warm,0,3.53,.3,5.81,.019,.032,0,wall);
    for(const x of [-2.97,2.97])box(warm,x,1.98,.27,.017,3.11,.03,0,wall);
    for(const x of [-2,-1,0,1,2])box(coal,x,.29,.86,.012,.29,.008,0,wall);
    this.bounds.push([-8,-2.85,-6,-.73]);
    // Modular lounge, low table and planter.
    const rug=art(1024,768,c=>{
      c.fillStyle='#203637';c.fillRect(0,0,1024,768);
      for(let j=0;j<768;j+=3){c.fillStyle=j%2?'#10232766':'#81969255';c.fillRect(0,j,1024,1)}
      c.strokeStyle='#be995c';c.lineWidth=3;for(let j=16;j<=38;j+=8)c.strokeRect(j,j,1024-2*j,768-2*j);
    });
    rug.transparent=false;rug.depthWrite=true;
    const carpet=new T.Mesh(new T.PlaneGeometry(5.7,5.35),rug);carpet.rotation.x=-Math.PI/2;
    carpet.position.set(2.93,.009,-1.47);scene.add(carpet);
    this.furnish('sofa_02',4.64,-1.42,3.12,-Math.PI/2);
    this.furnish('coffee_table_round_01',2.42,-1.53,1.45,Math.PI/2);
    this.furnish('modern_arm_chair_01',1.04,.18,1.28,2.32);
    this.furnish('modern_arm_chair_01',1.24,-3.34,1.28,.75);
    this.bounds.push([3.53,5.71,-3.69,.87],[1.51,3.32,-2.73,-.37],[.23,1.87,-.58,1.01],[.4,1.97,-4.15,-2.54]);
    for(const [x,z] of [[-2.35,-4.88],[-6.48,4.96],[6.85,5.53],[-6.56,.54]]){
      this.furnish('potted_plant_02',x,z,1.65);
      this.bounds.push([x-.48,x+.48,z-.48,z+.48]);
    }
    // Offset, brass-edged pendant rings leave a clear sightline to the windows.
    const brass=new T.MeshStandardMaterial({color:0xbb9052,metalness:.78,roughness:.27});
    const led=new T.MeshBasicMaterial({color:new T.Color(0xffce82).multiplyScalar(2.4)});
    for(const [x,y,z,r] of [[2.4,3.32,-1.54,1.21],[2.94,3.04,-1.1,.74],[2.12,2.86,-1.96,.47]]){
      for(const a of [0,2.094,4.189])box(coal,x+Math.sin(a)*r,(4.32+y)/2,z+Math.cos(a)*r,.009,4.32-y,.009);
      for(const [mat,dy] of [[brass,0],[led,-.034]] as const){
        const ring=new T.Mesh(new T.TorusGeometry(r,dy?.018:.035,8,80),mat);
        ring.rotation.x=Math.PI/2;ring.position.set(x,y+dy,z);scene.add(ring);
      }
    }
    // Recessed picture rail and a triptych of the game's own circuit art.
    const bronze=paint(0x81664a);
    box(oak,7.71,.47,1.84,.45,.94,8.34);
    box(warm,7.47,.92,1.84,.023,.024,8.22);
    for(const [i,name] of ['timetrial','endurance','gt3'].entries()){
      const z=-.68+i*2.62;
      const tex=new T.TextureLoader().load(base+'ui/cards/'+name+'.webp');
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      const image=new T.Mesh(new T.PlaneGeometry(2.33,1.31),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
      box(bronze,7.82,2.29,z,.11,1.45,2.47);
      image.position.set(7.75,2.29,z);image.rotation.y=-Math.PI/2;scene.add(image);
      box(warm,7.72,3.15,z,.05,.021,1.11);
    }
    const wash=new T.PointLight(0xffb873,9,5);wash.position.set(2.53,2.54,-1.53);scene.add(wash);
    const label=(s:string,x:number,y:number,z:number,w:number,angle=0)=>{
      const m=new T.Mesh(new T.PlaneGeometry(w,w/8),sign(s));m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);return m;
    };
    // A stairwell beside the two storeys. The landing at each end opens onto one floor.
    box(steel,11,0,.5,.16,9.4,13);box(steel,9.5,0,-6,3,9.4,.18);
    box(steel,9.5,-2.35,7,3,4.7,.18);
    box(steel,8,2.22,1.92,.22,4.44,10.2);
    box(steel,8,2.22,-5.67,.22,4.44,.66);
    box(steel,8,3.65,-4.26,.22,1.65,2.3);
    box(steel,8,-2.3,-1.21,.22,4.6,9.6);
    box(steel,8,-2.3,6.43,.22,4.6,1.25);
    box(steel,8,-.94,4.7,.22,1.88,2.4);
    // The two leaves run behind the jambs on the stair side of the wall.
    this.door.position.set(8.18,0,-4.22);
    scene.add(this.door);
    const smoked=new T.MeshStandardMaterial({color:0x496658,roughness:.14,transparent:true,opacity:.42,depthWrite:false});
    for(const side of [-1,1]){
      box(steel,8,1.41,-4.22+side*.995,.24,2.82,.31);
      box(brass,7.851,1.41,-4.22+side*.88,.05,2.82,.064);
      const leaf=new T.Group();
      this.door.add(leaf);
      leaf.position.z=side*.42;
      box(oak,0,.37,0,.084,.74,.837,0,leaf);
      box(smoked,0,1.73,0,.033,1.98,.8,0,leaf);
      for(const edge of [-1,1])box(brass,0,1.39,.394*edge,.087,2.78,.05,0,leaf);
      for(const y of [.07,.74,1.18,1.23,2.74])box(brass,0,y,0,.09,.036,.83,0,leaf);
      box(warm,-.049,.77,0,.012,.014,.74,0,leaf);
    }
    box(brass,7.85,2.81,-4.22,.06,.072,1.83);
    box(warm,7.85,2.76,-4.22,.04,.018,1.68);
    label('GARAGE   ↓',7.84,3.14,-4.22,1.92,-Math.PI/2);
    label('02    /    LOUNGE   ↑',7.85,-1.58,4.68,2.5,-Math.PI/2);
    label('GARAGE   →',5.88,2.78,-5.81,2.46);
    const landing=art(1024,512,c=>{
      c.fillStyle='#123630';
      c.fillRect(0,0,1024,512);
      c.strokeStyle='#c3a16c';
      c.lineWidth=5;
      c.strokeRect(17,17,990,478);
      c.fillStyle='#ffe4ae';
      c.font='italic 700 124px "Barlow Semi Condensed"';
      c.fillText('Garage',85,241);
      c.font='600 45px "Barlow Semi Condensed"';
      c.fillText('P I T   L A N E    /    0 1',91,353);
      c.lineWidth=22;
      c.beginPath();
      c.moveTo(685,153);c.lineTo(881,349);c.lineTo(881,174);
      c.moveTo(881,349);c.lineTo(706,349);c.stroke();
    });
    const guide=new T.Mesh(new T.PlaneGeometry(2.32,1.16),landing);
    guide.rotation.y=-Math.PI/2;
    guide.position.set(10.89,1.68,-4.22);
    scene.add(guide);
    box(warm,10.82,2.39,-4.22,.04,.025,1.64);
    box(oak,9.5,-.075,-4.5,3,.15,3);
    box(floor,9.5,-4.68,5.16,3,.16,3.68);
    for(let j=0;j<24;j++){
      const z=-3+(j+.5)*6.4/24,y=-4.6*(j+1)/24;
      box(oak,9.5,y-.085,z,3,.17,.278);
      box(warm,9.5,y+.003,z+.124,2.94,.009,.018);
    }
    for(const x of [8.22,10.72])box(steel,x,-1.22,.2,.075,.087,7.95).rotation.x=.623;
    box(warm,10.86,.08,.16,.033,.075,8).rotation.x=.623;
    box(warm,9.51,4.33,.35,.09,.06,12);
    label('01    /    PIT LANE    →',9.53,-2.21,6.86,2.64,Math.PI);
    const stairLight=new T.PointLight(0xffd8ab,15,7);
    stairLight.position.set(9.4,1.2,1.62);scene.add(stairLight);
    this.loader.load(base+'club/salon.glb',({scene:salon})=>{
      salon.traverse(o=>{if(o instanceof T.Mesh)o.receiveShadow=true});
      scene.add(salon);
    });
    this.bounds.push([-4.59,4.59,4.02,7],[-6.9,-2.39,.04,2.96],[4.68,5.69,-4.11,-3.32],[4.69,5.68,.51,1.34]);
    for(const x of [-3.24,-2.16,-1.08,1.08,2.16,3.24])this.shadow(x,4.38,1.18,1.18);
    this.shadow(0,5.3,13,2.65);
    this.shadow(-4.64,1.96,6.1,2.43);
    for(const x of [-5.58,-3.69])this.shadow(x,.77,1.55,1.55);
    for(const x of [-2.68,2.68]){
      const pool=new T.PointLight(0xffb366,7,4.75);
      pool.position.set(x,2.24,4.88);
      scene.add(pool);
    }
    const reading=new T.PointLight(0xffbc73,5,3.9);
    reading.position.set(-4.55,1.64,1.12);
    scene.add(reading);
    const lettering=art(1024,512,c=>{
      c.fillStyle='#ffdd98';
      c.textAlign='center';
      c.font='italic 160px Georgia';
      c.fillText('Salon',512,275);
      c.font='500 36px "Barlow Semi Condensed"';
      c.fillText('A P E X    •    C A F É',512,375);
      c.fillRect(210,346,103,2);
      c.fillRect(711,346,103,2);
    });
    const cafe=new T.Mesh(new T.PlaneGeometry(2.87,1.435),lettering);
    cafe.rotation.y=Math.PI;
    cafe.position.set(0,3.29,6.25);
    scene.add(cafe);
    const sun=new T.PointLight(0xff9d47,32,13);sun.position.set(-.5,2,-4.6);scene.add(sun);
    const start=scene.children.length;
    box(floor,-7.5,-.08,.5,31,.16,13);
    box(steel,-7.5,2.24,7,31,4.53,.18);
    box(steel,-23,2.24,.5,.2,4.58,13);
    box(coal,-15.5,4.56,.5,15.1,.17,13);
    for(const x of [-22.78,-17.5,-12.5,-7.5,-2.5,2.5,7.78])box(coal,x,2.25,-5.96,.58,4.5,.26);
    box(coal,-7.5,3.96,-5.96,31,1.16,.28);
    for(const [i,slot] of this.cars.entries()){
      const x=slot.x;
      const l=new T.PointLight(0xdff2ff,38,7.25);l.position.set(x,3.58,1.01);scene.add(l);
      const shutter=new T.Group();this.shutters.push(shutter);scene.add(shutter);
      for(let j=0;j<16;j++)box(steel,x,.112+.21*j,-5.975,4.96,.209,.094,0,shutter);
      box(lime,x,.08,-5.903,4.96,.052,.035,0,shutter);
      this.signs.set(x,[label('0'+(i+1)+'     /     '+carById(slot.id)!.name.toUpperCase(),x,3.87,-5.77,4.12)]);
      for(const a of [-1,1]){
        box(ice,x+1.68*a,4.31,-.25,.12,.06,6.5);
        box(lime,x+1.68*a,.008,-.25,.042,.008,8.5);
        box(ice,x,4.31,-.25+3.25*a,3.43,.06,.12);
        box(steel,x+a*1.74,.49,6.42,1.04,.98,1);
        box(coal,x+a*1.74,1.01,6.42,1.15,.08,1.08);
        for(let k=0;k<5;k++)box(coal,x+a*1.74,.19+k*.16,5.91,1,.023,.023);
      }
      this.shadow(x,0,4.65,8.92);this.shadow(x,0,3.18,6.68);
    }
    this.garage.add(...scene.children.slice(start));this.garage.position.y=-4.6;
    scene.add(this.garage);
    // One continuous slab from the roller doors to the actual asphalt, including bank and grade.
    box(coal,-6.04,-5.63,.5,34.1,2,13);
    const ramp=new T.BufferGeometry(),verts:number[]=[],idx:number[]=[];
    for(let i=0;i<=66;i++){
      const x=-24+i*.5;
      const lip=this.lip(x);
      verts.push(x,-4.595,-5.96,lip.x,lip.y,lip.z);
      if(i){const k=i*2;idx.push(k-2,k,k-1,k-1,k,k+1)}
    }
    ramp.setAttribute('position',new T.Float32BufferAttribute(verts,3));ramp.setIndex(idx);ramp.computeVertexNormals();
    const apron=new T.Mesh(ramp,paint(0x777777));apron.receiveShadow=true;scene.add(apron);
    box(coal,1.5,4.64,.4,19.4,.27,13.92);
    box(warm,1.5,4.54,-6.59,19.28,.049,.04);
    box(coal,1.5,-.12,-6.19,19.2,.36,.63);
    box(ice,1.5,-.22,-6.53,19.18,.042,.035);
    for(const x of [-7.94,7.97,10.93])box(steel,x,-.07,-6.19,.17,9.3,.51);
    // Close the gaps between the modular pit row and the wider club frontage.
    const first=pit.s1+2, count=Math.floor((pit.s2-2-first)/7.5);
    for(const dir of [-1,1]){
      const edge=dir<0?-23:11;
      let gap=9;
      for(let k=0;k<count;k++){
        const sm=first+(k+.5)*7.5;
        if(track.clubOpening(sm,pit.side,3.8))continue;
        const dx=dir*((sm-s)*pit.side-edge)-3.75;
        if(dx>=0)gap=Math.min(gap,dx);
      }
      const width=Math.min(8,gap+.45),x=edge+dir*width/2;
      box(steel,x,-1,0,width,10.62,11.8);
      box(coal,x,4.36,-.14,width,.24,12.36);
      box(brass,x,.02,-6.05,width,.1,.16);
      for(let i=.1;i<width;i+=.29)box(coal,edge+dir*i,-.84,-5.99,.13,9.89,.18);
    }
    box(coal,-7.5,-.67,-6.09,31,.85,.22);
    box(steel,-15.5,.02,.5,15.35,.23,13.85);
    box(ice,-15.5,-.13,-6.43,15,.026,.04);
    for(const z of [-5.95,6.9]){
      for(let j=0;j<=10;j++)box(steel,-23+j*1.5,.69,z,.043,1.22,.043);
      for(const y of [.58,1.26])box(steel,-15.5,y,z,15,.044,.044);
    }
    for(const [i,slot] of this.cars.entries()){
      this.signs.get(slot.x)!.push(label('0'+(i+1)+'    /    '+carById(slot.id)!.name.toUpperCase(),slot.x,-.73,-6.22,4.18,Math.PI));
      for(const side of [-1,1])box(warm,slot.x+side*2.25,-.76,-6.22,.038,.52,.06);
    }
    box(coal,9.45,-.25,-6.03,2.75,8.94,.32);
    label('APEX   /   CLUB',9.45,1.94,-6.23,2.72,Math.PI);
    for(let i=0;i<6;i++)box(lime,10.1-i*.22,2.51,-6.22,.113,.62,.024).rotation.z=-.35;
    // A backlit outline of the current circuit and a recessed display of race cups.
    const outline=art(1400,740,c=>{
      c.fillStyle='#0c191c';c.fillRect(0,0,1400,740);
      const X=track.x,Z=track.z;
      const minX=Math.min(...X),minZ=Math.min(...Z),w=Math.max(...X)-minX,h=Math.max(...Z)-minZ;
      const scale=Math.min(1190/w,490/h);
      c.strokeStyle='#fbe2b2';c.lineWidth=8;c.lineJoin='round';c.shadowColor='#f9a244';c.shadowBlur=18;
      c.beginPath();for(let i=0;i<track.n;i+=3)c.lineTo(700+(X[i]-minX-w/2)*scale,314+(Z[i]-minZ-h/2)*scale);
      c.closePath();c.stroke();c.shadowBlur=0;c.fillStyle='#ffe0a5';c.textAlign='center';
      c.font='italic 700 58px "Barlow Semi Condensed"';c.fillText(track.name.toUpperCase(),700,675,1240);
    });
    box(brass,-7.58,2.46,2.75,.11,2.22,4.11);
    const plaque=new T.Mesh(new T.PlaneGeometry(4,2.12),outline);plaque.rotation.y=Math.PI/2;
    plaque.position.set(-7.51,2.46,2.75);scene.add(plaque);
    box(steel,-7.4,.52,2.75,.72,.88,4.34,.055);
    box(warm,-7.03,.88,2.75,.022,.018,4.17);
    for(const [z,scale] of [[1.51,.76],[2.75,1],[3.98,.86]]){
      const trophy=new T.Group();scene.add(trophy);trophy.position.set(-7.18,.96,z);trophy.scale.setScalar(scale);
      box(coal,0,.06,0,.27,.12,.27,.016,trophy);
      const form=[[.112,.12],[.112,.14],[.031,.19],[.031,.34],[.13,.42],[.17,.61],[.182,.64],[.15,.64],[.11,.46],[0,.41]];
      trophy.add(new T.Mesh(new T.LatheGeometry(form.map(([r,y])=>new T.Vector2(r,y)),28),brass));
      for(const side of [-1,1]){
        const handle=new T.Mesh(new T.TorusGeometry(.081,.012,6,20),brass);
        handle.rotation.y=Math.PI/2;handle.position.set(0,.516,side*.176);trophy.add(handle);
      }
    }
    this.bounds.push([-8,-6.74,.45,5]);
    const cabinetLight=new T.PointLight(0xffc579,5,3.7);cabinetLight.position.set(-6.5,2.05,2.8);scene.add(cabinetLight);
    scene.traverse(o=>{if(o instanceof T.Mesh&&o.material.isMeshStandardMaterial){o.castShadow=true;o.receiveShadow=true}});
    scene.updateMatrixWorld(true);
  }
  lip(x:number){
    const pit=this.track.pit!,s=this.track.clubS+pit.side*x;
    const p=this.track.worldPoint(s,pit.side*(this.track.halfWidth(s)+pit.width-.55));
    p.y+=.025;
    return this.scene.worldToLocal(p);
  }
  private signs=new Map<number,T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]>();
  private loadingCars = false;
  async replaceCar(slot:House['cars'][number],id:CarId){
    const car=carById(id);
    if(!car||slot.id===id&&slot.model)return;
    const model=new CarModel(car.model);
    await model.load(import.meta.env.BASE_URL,false);
    const old=slot.model;
    slot.id=id;
    slot.model=model;
    this.repaint(slot);
    model.root.position.set(slot.x,.03,0);
    this.garage.add(model.root);
    if(old){
      this.garage.remove(old.root);
      disposeUnused([old.root],this.scene.parent as T.Scene);
    }
    const text='0'+(this.cars.indexOf(slot)+1)+'    /    '+car.name.toUpperCase();
    for(const board of this.signs.get(slot.x)??[]){
      board.material.map?.dispose();
      board.material.dispose();
      board.material=sign(text);
    }
  }
  async prepareCars(){
    if(this.loadingCars)return;
    this.loadingCars=true;
    try{
      // Decode one display car at a time, starting at the stair landing.
      for(const slot of [this.cars[1],this.cars[0],...this.cars.slice(2)]){
        if(slot.model)continue;
        try{
          const model=new CarModel(carById(slot.id)!.model);
          await model.load(import.meta.env.BASE_URL,false);
          slot.model=model;
          this.repaint(slot);
          model.root.position.set(slot.x,.03,0);
          this.garage.add(model.root);
        }catch(error){console.warn('Club display',error)}
      }
    }finally{this.loadingCars=false}
  }
  repaint(slot:House['cars'][number]){
    const e=playerEntry(carById(slot.id)!,savedTeam(slot.id));
    if(LIVERIES[e.livery])slot.model?.repaint(e.paint,LIVERIES[e.livery]);
  }
  stats(profile:Profile,track:string,best:number|null,car:string){
    this.screen.material.map?.dispose();this.screen.material.dispose();
    this.screen.material=art(1536,776,c=>{
      c.fillStyle='#0a1015';c.fillRect(0,0,1536,776);
      const line=(text:string,x:number,y:number,size:number,color='white')=>{
        c.fillStyle=color;c.font='italic 700 '+size+'px "Barlow Semi Condensed"';c.fillText(text,x,y,1420);
      };
      const lime='#caff35',lv=levelOf(profile.xp);
      line('APEX  /  CIRCUIT',72,98,60,lime);line(track.toUpperCase(),1000,98,49);
      line('DRIVER  '+String(lv.level).padStart(2,'0'),72,276,160);
      line(profile.xp+' XP',1110,269,72);
      c.fillStyle='#374049';c.fillRect(76,318,1380,12);
      c.fillStyle=lime;c.fillRect(76,318,1380*lv.into/lv.need,12);
      [profile.laps+'',profile.km.toFixed(1),best?Math.floor(best/60)+':'+(best%60).toFixed(3).padStart(6,'0'):'—'].forEach((v,i)=>{
        line(['LAPS','DISTANCE  /  KM','PERSONAL BEST'][i],78+i*451,425,48,'#aab6bd');line(v,78+i*451,550,116);
      });
      c.fillStyle=lime;c.fillRect(0,630,1536,146);line('PLAY    →',75,730,78,'#0b1117');
      c.textAlign='right';line(car.toUpperCase(),1450,724,57,'#0b1117');
    });
  }
  get elevation(){
    const p=this.camera.position;
    return p.x>8 ? -4.6*T.MathUtils.clamp((p.z+3)/6.4,0,1) : this.lower?-4.6:0;
  }
  move(dx:number,dz:number){
    const p=this.camera.position;
    const open=(x:number,z:number)=>{
      if(x<(this.lower?-22.59:-7.59)||x>10.52||z< -5.79||z>6.52)return false;
      if(x>7.61&&x<8.49){
        const upper=this.doorOpen&&Math.abs(z+4.22)<.64;
        const lower=z>3.98&&z<5.45;
        if(!(p.x>8?(upper||lower):this.lower?lower:upper))return false;
      }
      if(x>8)return true;
      if(this.lower)return !this.cars.some(c=>Math.abs(x-c.x)<1.39&&Math.abs(z)<2.94||Math.abs(x-c.x)>1.1&&Math.abs(x-c.x)<2.37&&z>5.72);
      return !this.bounds.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
    };
    if(open(p.x+dx,p.z))p.x+=dx;
    if(open(p.x,p.z+dz))p.z+=dz;
    if(p.x>8)this.lower=p.z>.2;
  }
  update(dt:number){
    for(const shutter of this.shutters)shutter.scale.y=Math.max(.001,1-shutter.position.y/3.55);
    this.updateDoor(dt);
    this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();
  }
}
