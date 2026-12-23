import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { redline } from './race/gears';

export const wheelPivot = new T.Vector3(0,.492,-.06);
export const wheelAxis = new T.Vector3(0,.53,.85).normalize();
export const driverEye = {height:.876, distance:.30, pitch:.335, fov:80, near:.17};
export function wheelTurn(input:number, speed:number) {
  return -input*(.52+.29/(1+Math.abs(speed)*.085));
}

/** One instrument on the steering boss. RPM and speed are supplied by the driving simulation. */
export function mountLogger(model:T.Object3D) {
  const axle=new T.Group();
  axle.name='Steering telemetry';
  axle.position.copy(wheelPivot);
  model.add(axle);
  const panel=new T.Group();
  axle.add(panel);
  panel.position.set(0,.055,-.002);
  panel.rotation.x=-.728;
  const black=new T.MeshStandardMaterial({color:0x14181e,roughness:.48});
  const graphite=new T.MeshStandardMaterial({color:0x303640,roughness:.32,metalness:.55});
  const steel=new T.MeshStandardMaterial({color:0xa2adba,roughness:.22,metalness:.85});
  function piece(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
    const o=new T.Mesh(g,m); o.position.set(x,y,z);panel.add(o);return o;
  }
  piece(new RoundedBoxGeometry(.073,.068,.018,2,.006),graphite,0,-.035,-.021);
  piece(new RoundedBoxGeometry(.155,.096,.026,3,.011),black,0,0,0);
  piece(new RoundedBoxGeometry(.148,.089,.012,2,.008),graphite,0,0,.009);
  piece(new RoundedBoxGeometry(.14,.082,.005,2,.005),black,0,0,.014);
  const screw=new T.CylinderGeometry(.002,.002,.0015,8);
  for(const x of [-.071,.071])for(const y of [-.033,.033])piece(screw,steel,x,y,.016).rotation.x=Math.PI/2;
  for(let n=0;n<4;n++){
    const m=n===3?new T.MeshStandardMaterial({color:0xe44028}):graphite;
    piece(new RoundedBoxGeometry(.015,.005,.004,2,.0017),m,(n-1.5)*.026,-.041,.016);
  }
  const c=document.createElement('canvas'); c.width=512;c.height=288;
  const p=c.getContext('2d')!;
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  piece(new T.PlaneGeometry(.135,.0759),new T.MeshBasicMaterial({map:tex,toneMapped:false}),0,.001,.017);
  const lampTex=new T.CanvasTexture(Object.assign(document.createElement('canvas'),{width:256,height:16}));
  lampTex.colorSpace=T.SRGBColorSpace;
  const leds=(lampTex.image as HTMLCanvasElement).getContext('2d')!;
  piece(new T.PlaneGeometry(.109,.0068),new T.MeshBasicMaterial({map:lampTex,toneMapped:false}),0,.044,.016);
  const wire=new T.CatmullRomCurve3([new T.Vector3(-.05,-.042,-.004),new T.Vector3(-.057,-.069,-.028),new T.Vector3(-.035,-.094,-.039),new T.Vector3(0,-.106,-.053)]);
  piece(new T.TubeGeometry(wire,18,.003,8),black,0,0,0);
  let last='',count=-1;
  function read(speed:number,rev:number,lap:number,seconds:number,turn:number) {
    axle.quaternion.setFromAxisAngle(wheelAxis,turn);
    const rpm=Math.round(rev*redline[0]/50)*50;
    const kph=Math.round(Math.abs(speed)*3.6);
    const tenths=Math.floor(Math.max(0,seconds)*10);
    const key=[rpm,kph,lap,tenths].join('/');
    if(last===key)return;
    last=key;
    const lightCount=T.MathUtils.clamp(Math.floor((rev-.26)*14),0,10);
    if(count!==lightCount){
      count=lightCount;leds.fillStyle='#090d10';leds.fillRect(0,0,256,16);
      for(let j=0;j<10;j++){
        leds.fillStyle=j<count?(j<5?'#36ff84':j<8?'#ffe13d':'#ff3333'):'#26343c';
        leds.beginPath();leds.roundRect(4+j*25,1,21,14,5);leds.fill();
      }
      lampTex.needsUpdate=true;
    }
    p.fillStyle='#061017';p.fillRect(0,0,512,288);
    const text=(v:string,x:number,y:number,px:number,color='#f6fafb')=>{
      p.fillStyle=color;p.font='bold '+px+'px Arial';p.fillText(v,x,y);
    };
    p.fillStyle='#194355';p.fillRect(283,12,3,171);p.fillRect(12,192,488,4);
    text('KM/H',18,46,35,'#5cdefc');text(String(kph),11,172,147);
    text('RPM',302,46,34,'#5cdefc');text(String(rpm),299,127,69,rev>.95?'#ff6851':'#fff');
    p.fillStyle='#234353';p.fillRect(303,150,187,18);
    p.fillStyle=rev>.94?'#ff584a':'#27ebaa';p.fillRect(303,150,187*Math.min(1,rev),18);
    text('L'+lap,18,264,57,'#ffd64a');
    text(Math.floor(tenths/600)+':'+String(Math.floor(tenths/10)%60).padStart(2,'0')+'.'+tenths%10,170,267,75);
    tex.needsUpdate=true;
  }
  read(0,.24,1,0,0);
  return read;
}

