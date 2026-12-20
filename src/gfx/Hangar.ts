import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CarModel } from '../car/Model';

/** An indoor scene with its own light rig. The preview shares the loaded car's
 * geometry and paint uniforms, without disturbing its position on the track. */
export class Hangar {
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(34,1,.08,60);
  private platform=new T.Group();
  private model?: CarModel;
  private size=new T.Vector2();
  private yaw=2.27;
  private idle=0;
  constructor(private renderer:T.WebGLRenderer) {
    const scene=this.scene;
    scene.background=new T.Color(0x12181e);
    const room=new RoomEnvironment();
    const pmrem=new T.PMREMGenerator(renderer);
    scene.environment=pmrem.fromScene(room,.04).texture;
    room.dispose();pmrem.dispose();
    scene.environmentIntensity=.72;
    const box=new T.BoxGeometry();
    const steel=new T.MeshStandardMaterial({color:0x333e47,metalness:.55,roughness:.58});
    const dark=new T.MeshStandardMaterial({color:0x131820,roughness:.8});
    const light=new T.MeshBasicMaterial({color:0xe0f6ff});
    const lime=new T.MeshBasicMaterial({color:0xc0ee34});
    function block(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
      const o=new T.Mesh(box,m);o.scale.set(w,h,d);o.position.set(x,y,z);scene.add(o);return o;
    }
    block(dark,0,3,-7.5,32,8,.25);
    for(let j=-4;j<=4;j++){
      const x=j*3;
      block(steel,x,3,-7.12,.21,6,.26);
      block(lime,x,.49,-6.97,.21,.13,.03);
      block(steel,x,3.4,-5.5,.15,.16,4.5).rotation.x=-.34;
      block(light,x+1.5,2.79,-7,2.68,.048,.08);
      block(light,x,3,-2.8,.18,.045,4);
      for(let k=0;k<6;k++)block(steel,x+1.5,1.35+.2*k,-7.26,2.72,.186,.08);
      block(steel,x+1.5,.56,-6.9,2.1,1.12,.92);
      block(dark,x+1.5,1.14,-6.9,2.28,.07,1);
      for(let k=0;k<5;k++)block(dark,x+1.5,.17+.18*k,-6.43,1.95,.027,.02);
    }
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
    const c=canvas.getContext('2d')!;
    c.fillStyle='#202934';c.fillRect(0,0,1024,256);
    c.fillStyle='#c6f534';c.fillRect(0,0,22,256);
    c.fillStyle='#e4eff4';c.font='italic 900 132px Arial';c.fillText('APEX',74,172);
    c.fillStyle='#c6f534';c.fillText('/ 01',642,172);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    block(new T.MeshBasicMaterial({map:tex}),1.5,1.92,-7,2.66,.665,.05);
    // The tinted floor is over a mirrored instance of the vehicle.
    const deck=new T.MeshStandardMaterial({color:0x48515a,metalness:.28,roughness:.53,transparent:true,opacity:.85});
    const floor=new T.Mesh(new T.PlaneGeometry(60,60),deck);
    floor.rotation.x=-Math.PI/2;floor.renderOrder=4;scene.add(floor);
    for(let i=-6;i<=6;i++){
      block(dark,2*i,.001,0,.009,.002,40);
      block(dark,0,.001,2*i,40,.002,.009);
    }
    for(const x of [-3,3]) {
      block(lime,x,.006,0,.063,.005,6.3);
      for(const z of [-3.12,3.12])block(lime,x*.86,.006,z,.89,.005,.065);
    }
    const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=256;
    const ctx=shadowCanvas.getContext('2d')!,g=ctx.createRadialGradient(128,128,20,128,128,128);
    g.addColorStop(0,'#000f');g.addColorStop(.62,'#000c');g.addColorStop(1,'#0000');
    ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
    const shadow=new T.Mesh(new T.PlaneGeometry(3.9,7),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;shadow.renderOrder=5;
    scene.add(shadow,this.platform);
    scene.add(new T.HemisphereLight(0xdbefff,0x8190a0,.84));
    for(const [x,y,z,color,power] of [[-4,5,3,0xfff5e6,2.2],[4,3,-3,0xbadfff,3.8],[2,2,5,0xf0f6ff,.72]]){
      const key=new T.DirectionalLight(color,power);key.position.set(x,y,z);scene.add(key);
    }
  }
  rotate(dx:number){this.yaw-=dx*.009;this.idle=0;}
  render(model:CarModel,dt:number){
    if(model!==this.model){
      this.model=model;this.platform.clear();
      const car=model.root.clone(true);
      car.visible=true;car.position.setScalar(0);car.quaternion.identity();
      const reflection=car.clone(true);reflection.scale.y=-1;
      this.platform.add(car,reflection);
      this.yaw=2.27;this.idle=0;
    }
    this.idle+=dt;
    this.platform.rotation.y=this.yaw+.17*Math.sin(Math.max(0,this.idle-2)*.35);
    const {x:w,y:h}=this.renderer.getSize(this.size);
    const cam=this.camera;
    cam.setViewOffset(w,h,-.15*w,0,w,h);
    const dist=Math.max(6.55,12.6/(w/h));
    cam.position.set(0,1.58,dist);cam.lookAt(0,.61,0);
    const r=this.renderer,tm=r.toneMapping,exp=r.toneMappingExposure;
    r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.04;
    r.setRenderTarget(null);r.clear();r.render(this.scene,cam);
    r.toneMapping=tm;r.toneMappingExposure=exp;
  }
}
