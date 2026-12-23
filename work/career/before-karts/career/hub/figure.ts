import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { helmet } from '../paddock';
import { colors, teams } from '../state';

export type Pose = 'Stand' | 'Fist' | 'Trophy';
let file: Promise<T.Group> | undefined;
const load = () => (file ??= new GLTFLoader().loadAsync('./career/driver.glb').then((g) => g.scene, (e) => { file = undefined; throw e; }));

/** Second suit colour, so teams with similar paint still look different. */
const trims = ['#0c1424', '#f3f1ea', '#f2f5fa', '#1b1b20', '#17122a', '#14181d', '#f6eef2', '#14233a', '#ecdcae', '#15181f', '#1c2230'];
const inkOn = (hex: string) => {
  const [r, g, b] = hex.slice(1).match(/../g)!.map((x) => parseInt(x, 16));
  return r * 0.3 + g * 0.59 + b * 0.11 > 140 ? '#11141a' : '#fafafa';
};
function print(team: number) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const p = c.getContext('2d')!;
  p.textAlign = 'center';
  // Red carries the main print, green the smaller sponsor text
  const write = (text: string, x: number, y: number, size: number, color: string, wide = 900) => {
    p.font = `italic 800 ${size}px "Saira Variable", Arial`;
    p.fillStyle = color;
    p.fillText(text, x, y, wide);
  };
  p.fillStyle = '#000'; p.fillRect(0, 0, 1024, 512);
  write(teams[team].toUpperCase(), 512, 330, 190, '#f00', 860);
  write('OSTERLYN', 512, 432, 62, '#0f0', 420);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}
function suit(team: number) {
  const m = new T.MeshPhysicalMaterial({ color: colors[team], roughness: 0.74, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new T.Color(colors[team]), vertexColors: true });
  const map = print(team);
  m.userData.print = map;
  m.customProgramCacheKey = () => 'race-suit';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uPrint: { value: map }, uTrim: { value: new T.Color(trims[team]) }, uInk: { value: new T.Color(inkOn(trims[team])) } });
    // vertex colours hold how far along the arm and leg a point is, and how far it faces outward
    s.vertexShader = 'varying vec3 vAt, vLimb, vOut;\n' + s.vertexShader
      .replace('#include <color_vertex>', '')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vLimb=color.rgb;vOut=normal;');
    s.fragmentShader = 'varying vec3 vAt, vLimb, vOut;uniform sampler2D uPrint;uniform vec3 uTrim,uInk;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      {
        vec3 base=diffuseColor.rgb, c=base; float arm=vLimb.r, leg=vLimb.g, x=abs(vAt.x), y=vAt.y;
        #define EDGE(a,b) smoothstep(a-fwidth(b),a+fwidth(b),b)
        bool limb=arm>.02;
        float chev=y+.34*x;                                 // chest band dips to the middle
        if(!limb && leg<.02){
          float band=EDGE(1.215,chev)*(1.-EDGE(1.375,chev));
          c=mix(c,uTrim,band);
          float line=EDGE(1.383,chev)*(1.-EDGE(1.392,chev))+EDGE(1.198,chev)*(1.-EDGE(1.207,chev));
          c=mix(c,vec3(.95),line);
          c=mix(c,uTrim,EDGE(.128,x+.05*(1.1-y))*(1.-EDGE(1.2,chev))); // side panels
          if(vOut.z>.1){
            vec4 t=texture2D(uPrint,vec2(vAt.x/.33+.5,(y-1.2)/.21+.11));
            vec2 q=vec2(vAt.x/.33+.5,(y-1.2)/.21+.11);
            if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ c=mix(c,uInk,t.r); c=mix(c,uInk,t.g*.85); }
            c*=1.-.45*(1.-smoothstep(.0008,.0026,x))*step(y,1.5); // zip
          }
          float belt=EDGE(1.018,y)*(1.-EDGE(1.058,y)); c=mix(c,vec3(.03),belt);
          if(belt>.5&&x<.03&&vOut.z>0.) c=vec3(.55);
          c=mix(c,vec3(.03),EDGE(1.474,y));                 // collar
        }
        if(limb){
          c=mix(c,uTrim,EDGE(.78,vLimb.b)*EDGE(.1,arm));    // stripe down the sleeve
          c=mix(c,vec3(.95),EDGE(.735,vLimb.b)*(1.-EDGE(.775,vLimb.b))*EDGE(.1,arm));
          c=mix(c,vec3(.03),EDGE(.955,arm));
        }
        if(leg>.02 && y<1.0){
          c=mix(c,uTrim,EDGE(.8,vLimb.b));
          c=mix(c,vec3(.95),EDGE(.755,vLimb.b)*(1.-EDGE(.795,vLimb.b)));
          c=mix(c,vec3(.03),EDGE(.965,leg));
        }
        float weave=.965+.035*sin(vAt.x*2600.)*sin(vAt.y*2600.);
        diffuseColor.rgb=c*weave;
      }`);
  };
  return m;
}
/** A driver in team kit, 1.8 m tall, facing +z. Shares geometry with the loaded file, so dispose materials only. */
export async function figure(team: number, pose: Pose = 'Stand'): Promise<T.Group> {
  const src = await load(), out = new T.Group();
  const body = src.getObjectByName('Pose' + pose)!.clone(), head = src.getObjectByName('Helmet')!.clone();
  const cloth = suit(team);
  const black = new T.MeshStandardMaterial({ color: 0x14171c, roughness: 0.55 }), sole = new T.MeshStandardMaterial({ color: 0x0e1014, roughness: 0.42 });
  body.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    o.material = o.name.includes('Body') || (o.material as T.Material).name === 'Fabric' ? cloth : (o.material as T.Material).name === 'Glove' ? black : sole;
  });
  head.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material as T.MeshStandardMaterial;
    o.material = m.name === 'Casco' ? helmet(m, team) : new T.MeshPhysicalMaterial({ color: 0x0a1420, roughness: 0.08, metalness: 0.7, clearcoat: 1, side: T.DoubleSide });
    if (m.name === 'Casco') (o.material as T.Material).side = T.DoubleSide;
  });
  out.add(body, head);
  out.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  return out;
}
export function dropFigure(g: T.Object3D) {
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    (o.material as T.Material).userData.print?.dispose();
    (o.material as T.Material).dispose();
  });
}
