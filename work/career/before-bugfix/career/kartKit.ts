import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { H, paintHelmet, W } from './helmet';
import { driverLook, kartTeams, type Look } from './state';

type Pen = CanvasRenderingContext2D;
export type KartDress = { look?: Look; number?: number; /** sharper prints for the kart the camera sits on */ fine?: boolean };

const ink = '#0a0d15', white = '#fbfaf4';
const base = [white, '#b80a1d', '#0a1943', '#101017', '#280d4c'];
const accent = ['#0a7f4a', white, '#e13436', '#fff0dc', '#ff941b'];
const line = ['#eb2639', '#ffbb13', '#ffcc13', white, white];
/** Visor tints: teal, gold, blue, red-orange, violet. */
export const visors = ['#30bbc0', '#f3a348', '#34adfc', '#ff6b27', '#b289fa'];

// Keep one chassis, wheel set and driver rig shared across the entire field.
export async function shells(entries: number[]) {
  const loader = new GLTFLoader();
  const bodies = new Map<number, T.BufferGeometry>();
  await Promise.all([...new Set(entries)].map(async (i) => {
    const asset = await loader.loadAsync('./career/karts/' + i + '.glb');
    const mesh = asset.scene.children[0] as T.Mesh;
    bodies.set(i, mesh.geometry);
    (mesh.material as T.Material).dispose();
  }));
  return bodies;
}

function print(w: number, h: number, draw: (p: Pen) => void, anisotropy = 4) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = anisotropy;
  return map;
}
function shape(p: Pen, color: string, d: string) {
  p.fillStyle = color;
  p.fill(new Path2D(d));
}
function word(p: Pen, text: string, x: number, y: number, size: number, wide: number, color = white, outline = 0) {
  p.font = 'italic 900 ' + size + 'px Arial Black, Arial';
  p.textAlign = 'center'; p.textBaseline = 'middle';
  p.lineJoin = 'round'; p.strokeStyle = ink; p.lineWidth = outline;
  if (outline) p.strokeText(text, x, y, wide);
  p.fillStyle = color; p.fillText(text, x, y, wide);
}
function clip(p: Pen, x: number, y: number, w: number, h: number, draw: () => void) {
  p.save(); p.beginPath(); p.rect(x, y, w, h); p.clip(); draw(); p.restore();
}
function plate(p: Pen, x: number, y: number, w: number, h: number, number: number, head = '') {
  const band = head ? h * 0.22 : 0, tall = (h - band) * 1.02;
  p.fillStyle = '#ffd21a'; p.fillRect(x, y, w, h);
  p.strokeStyle = ink; p.lineWidth = w * 0.018; p.strokeRect(x + w * 0.02, y + w * 0.02, w * 0.96, h - w * 0.04);
  if (head) { p.fillStyle = ink; p.fillRect(x, y, w, band); word(p, head, x + w / 2, y + band * 0.54, band * 0.8, w * 0.86); }
  p.font = `italic 900 ${tall}px Arial Black, Arial`;
  p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.fillStyle = ink;
  p.fillText(String(number), x + w * 0.485, y + band + (h - band) * 0.87, w * 0.82);
}

/**
 * The sticker kit, laid flat at 1000 px a metre. Islands match tools/kart_shells.py:
 * bumper face and top, right and left pod, shoulder blades, front panel, number plates.
 */
function livery(i: number, number: number, scale: number) {
  const { paint, mark, sponsor, partner } = kartTeams[i], B = base[i], A = accent[i], L = line[i];
  return print(2048 * scale, 1024 * scale, (p) => {
    p.scale(scale, scale);
    p.fillStyle = paint; p.fillRect(0, 0, 2048, 1024);
    const both = (draw: () => void) => { for (const s of [1, -1]) { p.save(); p.translate(625, 0); p.scale(s, 1); draw(); p.restore(); } };
    // bumper face: x runs out from the middle, the lip is at y 195
    clip(p, 0, 0, 1254, 202, () => {
      both(() => {
        shape(p, B, 'M0 0H300L386 202H0Z');
        shape(p, A, 'M240 0H318L420 202H330Z');
        shape(p, L, 'M326 60L404 202H426L356 60Z');
        shape(p, i === 0 ? white : B, 'M420 202L520 20H560L468 202Z');
        shape(p, ink, 'M478 202L574 20H640V202Z');
        shape(p, L, 'M456 202L548 20H560L470 202Z');
        for (let n = 0; n < 4; n++) shape(p, n === 3 ? L : white, `M${520 + n * 17} 150L${544 + n * 17} 104H${551 + n * 17}L${529 + n * 17} 150Z`);
        shape(p, ink, 'M0 24H172L212 60L250 176H0Z');
        shape(p, L, 'M0 16H176L220 56L262 176H250L212 62L172 24H0Z');
        // black lower lip with a pinstripe
        shape(p, ink, 'M0 176H640V202H0Z');
        shape(p, L, 'M0 170H640V176H0Z');
      });
      word(p, mark, 625, 102, 104, 366);
      for (const s of [-1, 1]) word(p, partner, 625 + s * 366, 140, 44, 128, white, 9);
    });
    // bumper top
    clip(p, 0, 202, 1254, 198, () => both(() => {
      p.fillStyle = paint; p.fillRect(0, 200, 640, 200);
      shape(p, L, 'M0 398H176L150 330H0Z');
      shape(p, B, 'M0 388H168L146 330H0Z');
      shape(p, A, 'M318 400H396L330 200H250Z');
      shape(p, L, 'M404 400H420L352 200H338Z');
      shape(p, ink, 'M560 400L500 200H640V400Z');
    }));
    // side pods: s runs from the nose (0) to the rear (727), the crisp upper edge is at y 615
    for (const right of [true, false]) clip(p, right ? 0 : 725, 402, right ? 725 : 729, 420, () => {
      const at = (s: number) => (right ? 728 - s : 725 + s);
      p.save();
      p.translate(at(0), 0); p.scale(right ? -1 : 1, 1);
      p.fillStyle = paint; p.fillRect(0, 400, 730, 430);
      if (i === 0) shape(p, white, 'M0 700C150 690 260 640 372 560L470 400H610L486 600C400 700 210 770 0 790Z');
      if (i === 1) shape(p, B, 'M120 400H420L250 615L60 822H0V640Z');
      if (i === 2) shape(p, B, 'M0 640L240 615L520 400H730V822H420L300 740L0 800Z');
      if (i === 3) shape(p, ink, 'M0 590L190 615L360 400H560L400 615L610 822H0Z');
      if (i === 4) shape(p, B, 'M0 660C200 640 400 600 730 560V822H0Z');
      // the low wedge carries on from the bumper lip
      shape(p, ink, 'M0 738C190 742 330 742 470 716L730 640V830H0Z');
      shape(p, L, 'M0 722C190 728 330 728 466 702L730 624V638L470 716C330 742 190 742 0 738Z');
      shape(p, A, 'M0 706C190 712 326 712 460 688L730 608V618L464 696C328 720 190 720 0 714Z');
      for (let n = 0; n < 4; n++) shape(p, n === 3 ? L : A, `M${44 + n * 20} 700L${84 + n * 20} 620H${94 + n * 20}L${54 + n * 20} 700Z`);
      // sponsor field with slanted ends
      shape(p, L, 'M156 762L214 622H534L476 762Z');
      shape(p, ink, 'M164 762L222 622H530L472 762Z');
      shape(p, i === 1 ? '#d60a26' : white, 'M176 752L228 630H518L466 752Z');
      // top deck
      shape(p, ink, 'M250 604L300 500H640L590 604Z');
      shape(p, L, 'M236 604L286 500H296L246 604Z');
      shape(p, L, 'M600 604L650 500H660L610 604Z');
      p.restore();
      word(p, sponsor, at(347), 693, 84, 238, i === 1 ? white : i === 4 ? '#1455a6' : i === 2 ? '#c8102e' : '#ce122b');
      word(p, partner, at(445), 553, 62, 230);
      plate(p, at(612) - 44, 634, 88, 78, number);
      word(p, mark, at(350), 789, 26, 240);
    });
    // shoulder blades: right hand one runs from its tip at x 5, the left from its root at x 435
    for (const right of [true, false]) clip(p, right ? 0 : 432, 822, right ? 432 : 440, 202, () => {
      p.save(); p.translate(right ? 432 : 434, 0); p.scale(right ? -1 : 1, 1);
      p.fillStyle = paint; p.fillRect(0, 820, 440, 204);
      shape(p, ink, 'M40 1024L86 822H286L330 1024Z');
      shape(p, L, 'M20 1024L66 822H78L32 1024Z');
      shape(p, white, 'M340 1024L296 822H312L356 1024Z');
      shape(p, L, 'M364 1024L320 822H344L388 1024Z');
      p.restore();
      word(p, sponsor, right ? 243 : 623, 938, 52, 196);
    });
    // front panel
    clip(p, 1456, 405, 408, 440, () => {
      p.fillStyle = paint; p.fillRect(1456, 400, 420, 450);
      p.save(); p.translate(1660, 0);
      for (const s of [1, -1]) {
        p.save(); p.scale(s, 1);
        shape(p, B, 'M0 400H70L62 640L44 850H0Z');
        shape(p, i === 0 ? paint : ink, 'M34 400H46L40 640L26 850H16L30 640Z');
        shape(p, L, 'M78 400H86C84 560 74 680 52 850H42C62 680 74 560 78 400Z');
        shape(p, A, 'M150 400H210V640L96 850H72C120 740 146 620 150 400Z');
        shape(p, ink, 'M182 400H230V700L118 850H104C160 730 180 600 182 400Z');
        p.restore();
      }
      p.restore();
      shape(p, ink, 'M1578 652H1742L1722 724H1598Z');
      word(p, sponsor, 1660, 689, 44, 126);
      word(p, partner, 1660, 756, 34, 88, i === 0 ? ink : white, i === 0 ? 0 : 6);
    });
    plate(p, 1272, 2, 436, 386, number, mark);
    plate(p, 1722, 2, 320, 160, number);
    p.fillStyle = ink; p.fillRect(1724, 168, 318, 118);
    shape(p, paint, 'M1724 168H1776L1738 286H1724Z'); shape(p, L, 'M1786 168H1796L1758 286H1748Z');
    shape(p, paint, 'M2042 286H1990L2028 168H2042Z'); shape(p, L, 'M1980 286H1970L2008 168H2018Z');
    word(p, partner, 1883, 229, 74, 200);
    p.fillStyle = ink; p.fillRect(1870, 940, 178, 84);
  }, 8);
}

const patched = new WeakSet<T.Material>();
/** Add shader edits after any that are already there. */
function hook(m: T.Material, key: string, edit: (s: T.WebGLProgramParametersWithUniforms) => void) {
  if (patched.has(m)) return;
  patched.add(m);
  const before = m.onBeforeCompile, name = m.customProgramCacheKey();
  m.customProgramCacheKey = () => name + key;
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); edit(s); };
}
const swap = (s: string, at: string, add: string) => s.replace(`#include <${at}>`, `#include <${at}>\n${add}`);
const noise = `
  float hash3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float soft(vec3 q){
    vec3 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); vec2 e=vec2(0.,1.);
    return mix(mix(mix(hash3(i),hash3(i+e.yxx),f.x),mix(hash3(i+e.xyx),hash3(i+e.yyx),f.x),f.y),
      mix(mix(hash3(i+e.xxy),hash3(i+e.yxy),f.x),mix(hash3(i+e.xyy),hash3(i+e.yyy),f.x),f.y),f.z);
  }
  vec3 grain(vec3 p,float size){
    vec3 q=p*size;
    float fade=1.-smoothstep(.5,1.4,max(length(dFdx(q)),length(dFdy(q))));
    return fade<=0. ? vec3(0.) : fade*(vec3(soft(q),soft(q+7.3),soft(q.zxy+19.1))-.5);
  }`;

/** Every fitting in one draw: vertex colour is the base, uv holds roughness and metalness. */
function fittings(m: T.MeshStandardMaterial) {
  m.roughness = m.metalness = 1;
  m.envMapIntensity = 1.25;
  hook(m, 'kart-parts', (s) => {
    s.vertexShader = 'varying vec2 vFinish; varying vec3 vSpot;\n' + swap(s.vertexShader, 'begin_vertex', 'vFinish=uv; vSpot=position;');
    s.fragmentShader = 'varying vec2 vFinish; varying vec3 vSpot;' + noise + '\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFinish.y;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float coarse=step(.41,vFinish.x);
        vec3 bite=grain(vSpot,vFinish.y<.5?1100.:coarse>.5?900.:700.);
        normal=normalize(normal+bite*(vFinish.y<.5?.34*coarse:mix(.035,.32,coarse)));
        roughnessFactor=clamp(roughnessFactor+bite.y*(vFinish.y>.5?.10:.16),.08,1.);`);
  });
}

/** Slick tread with a printed sidewall. */
function slick(m: T.MeshStandardMaterial, r: number, side: number, map: T.Texture) {
  m.color.set(0xffffff); m.roughness = 0.82; m.metalness = 0; m.vertexColors = false; m.map = map;
  hook(m, 'kart-slick', (s) => {
    s.uniforms.tyreSize = { value: new T.Vector3(side / (2 * r), -1 / (2 * r), r) };
    s.vertexShader = 'uniform vec3 tyreSize; varying float sideFace, vRound; varying vec3 vSpot;\n' + swap(s.vertexShader, 'uv_vertex',
      'vMapUv=vec2(.5)+position.zy*tyreSize.xy; sideFace=abs(normal.x); vRound=length(position.yz)/tyreSize.z; vSpot=position;');
    s.fragmentShader = 'varying float sideFace, vRound; varying vec3 vSpot;' + noise + '\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        float wall=1.-smoothstep(.90,.915,vRound);
        float worn=.5+.5*sin(vSpot.x*900.+2.*sin(vSpot.x*210.));
        diffuseColor.rgb=mix(vec3(.021,.021,.023)*(1.+.35*worn),texture2D(map,vMapUv).rgb,wall);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.68+.12*worn,.8,wall);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal+grain(vSpot,900.)*(wall>.5?.12:.3));');
  });
}

function suitPrint(i: number) {
  const { mark, sponsor, partner } = kartTeams[i];
  return print(512, 512, (p) => {
    for (const [n, [text, color, back]] of ([[mark, white, ink], [sponsor, i === 1 ? white : i === 4 ? '#1455a6' : '#ce122b', i === 1 ? '#c60920' : white], [partner, white, ink], [partner, ink, white]] as const).entries()) {
      p.fillStyle = back; p.fillRect(0, n * 128, 512, 128);
      word(p, text, 256, n * 128 + 68, 108, 470, color);
    }
  });
}

// Seams are found from the limb axes in the still pose, so they stay sharp on the light mesh far away.
const limbGlsl = `
  vec2 nearTo(vec3 p,vec3 a,vec3 b){ vec3 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.); return vec2(t,length(p-a-d*t)); }
  vec3 limbOf(vec3 q){
    const vec3 sh=vec3(.178,.624,.372), el=vec3(.315,.478,.208), wr=vec3(.169,.537,.003), hi=vec3(.088,.178,.2), kn=vec3(.172,.352,-.152), an=vec3(.156,.128,-.492);
    vec3 p=vec3(abs(q.x),q.yz);
    vec2 a=nearTo(p,sh,el), b=nearTo(p,el,wr), c=nearTo(p,hi,kn), d=nearTo(p,kn,an);
    float arm=a.y<b.y?a.x*.5:.5+b.x*.5, leg=c.y<d.y?c.x*.5:.5+d.x*.5;
    vec3 mid=a.y<b.y?mix(sh,el,a.x):mix(el,wr,b.x);
    float body=min(a.y,b.y)-.058, core=length(vec2(p.x*.72,q.z-(.225+(q.y-.185)*.33)))-.112;
    bool armed=body<core&&p.y>.40&&arm>.02;
    bool legged=!armed&&p.y<.47&&(q.z<.12||(leg>.06&&p.x>.05&&p.y<.33&&q.z<.2));
    if(legged) mid=c.y<d.y?mix(hi,kn,c.x):mix(kn,an,d.x);
    vec3 side=p-mid;
    return vec3(armed?max(arm,.021):0.,legged?max(leg,.002):0.,.5+.5*side.x/max(.001,length(side)));
  }`;
const suitGlsl = `
  vec3 limb=vKind.x<.25&&vKind.y<.5?limbOf(vSpot):vLimb;
  vec3 p=vSpot; float x=abs(p.x), sideOf=p.x<0.?-1.:1., arm=limb.r, leg=limb.g, outer=limb.b;
  vec3 paint=diffuseColor.rgb, c=paint;
  vec3 dark=vec3(.012,.014,.02), pale=vec3(.86,.86,.83);
  float cloth=1., rib=0.;
  float depth=p.z-(.225+(p.y-.185)*.33);
  #define EDGE(a,v) smoothstep((a)-fwidth(v)*.7,(a)+fwidth(v)*.7,v)
  #define BAND(a,b,v) (EDGE(a,v)*(1.-EDGE(b,v)))
  #define STITCH(a,v,run) (BAND((a)-.0008,(a)+.0008,v)*step(.42,fract((run)*150.)))
  #define PATCH(uvw,row,on) { vec2 q=uvw; if((on)&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) c=texture2D(uPrint,vec2(q.x,(float(row)+1.-q.y)*.25)).rgb; }
  if(vKind.x<.25){
    if(vKind.y>.5){                                         // collar
      c=mix(dark,uTrim,BAND(.722,.727,p.y-.1*(.364-p.z)));
      if(depth<0.&&x<.014) c=paint;
    } else if(arm>.001){
      float under=1.-EDGE(.36,outer);
      c=mix(c,dark,EDGE(.56,arm));                          // forearm
      c=mix(c,dark,under*EDGE(.142,arm));                    // stretch panel under the arm
      c=mix(c,pale,BAND(.36,.40,outer)*EDGE(.14,arm));
      c=mix(c,uTrim,1.-EDGE(.125,arm)); c=mix(c,pale,BAND(.125,.142,arm));   // shoulder cap
      c=mix(c,uTrim,BAND(.545,.60,arm)); c=mix(c,pale,BAND(.602,.614,arm));
      c=mix(c,paint,EDGE(.80,outer)*EDGE(.614,arm));        // stripe to the cuff
      c=mix(c,dark,EDGE(.90,arm));
      c=mix(c,pale,STITCH(.325,outer,arm*.53)*EDGE(.14,arm)+STITCH(.535,arm,outer*.12));
      rib=under*smoothstep(.36,.42,arm)*(1.-smoothstep(.62,.7,arm))*sin(arm*420.);
      vec2 a=vec2(p.z-.290,p.y-.551);
      PATCH(vec2(sideOf*dot(a,vec2(-.665,.747))/.098,dot(a,vec2(.747,.665))/.034)+.5,1,outer>.5&&arm<.45)
    } else if(leg>.001){
      c=dark;
      c=mix(c,paint,EDGE(.74,outer)*EDGE(.10,leg));
      c=mix(c,pale,BAND(.715,.74,outer)*EDGE(.10,leg));
      c=mix(c,uTrim,BAND(.62,.645,leg)*EDGE(.3,outer));
      rib=(1.-EDGE(.74,outer))*smoothstep(.40,.44,leg)*(1.-smoothstep(.56,.6,leg))*sin(leg*430.);
      c=mix(c,vec3(.03),EDGE(.965,leg));
    } else {
      float chev=p.y+.30*x;
      c=mix(c,dark,1.-EDGE(.50,chev));                      // dark waist under a chevron
      c=mix(c,uTrim,BAND(.488,.50,chev)); c=mix(c,pale,BAND(.502,.512,chev));
      c=mix(c,dark,EDGE(.128+.22*max(0.,.56-p.y),x)*(1.-EDGE(.60,p.y)));   // side panel
      c=mix(c,pale,STITCH(.121+.22*max(0.,.56-p.y),x,p.y)*(1.-EDGE(.60,p.y)));
      c=mix(c,pale,BAND(.112,.118,x)*EDGE(.603,p.y));       // yoke seam to the collar
      c=mix(c,uTrim,EDGE(.118,x)*EDGE(.603,p.y));
      if(depth<0.){
        PATCH(vec2(-(p.x-.062)/.094,(p.y-.578)/.0255)+.5,2,true)
        PATCH(vec2(-(p.x+.062)/.094,(p.y-.578)/.0255)+.5,1,true)
        c=mix(c,dark,1.-EDGE(.0065,x)); c=mix(c,vec3(.5),(1.-EDGE(.0014,x))*step(.35,fract(p.y*260.)));
        float belt=BAND(.318,.350,p.y); c=mix(c,dark,belt); if(belt>.5&&x<.022&&x>.0065) c=vec3(.45);
      } else {
        PATCH(vec2(p.x/.230,(p.y-.603)/.048)+.5,0,true)
        PATCH(vec2(p.x/.130,(p.y-.548)/.036)+.5,1,true)
        rib=(1.-EDGE(.50,p.y))*sin(p.y*760.);
      }
    }
  } else if(vKind.x<.75){                                   // gloves
    float along=vLimb.b, round_=vLimb.g, across=vKind.y;
    vec3 glove=uGlove;
    c=glove;
    float pad=BAND(.555,.665,round_);
    c=mix(c,uGlove2,pad*step(.16,abs(fract(across*5.+.02)-.5)*2.-.0));
    c=mix(c,dark,pad*BAND(.60,.606,round_));
    c=mix(c,uGlove2,1.-EDGE(.50,along)); c=mix(c,dark,BAND(.43,.47,along)*step(.25,outer));
    c=mix(c,pale,STITCH(.515,along,p.x*1.4));
    c=mix(c,dark,(1.-EDGE(.30,round_))*.75);
    cloth=.4;
  } else {                                                  // boots
    float along=vLimb.r, high=vLimb.g;
    c=dark;
    c=mix(c,paint,EDGE(.52,high+.18*along)*(1.-EDGE(.80,along)));
    c=mix(c,pale,BAND(.505,.52,high+.18*along));
    c=mix(c,pale,1.-EDGE(.315,high));                       // sole
    c=mix(c,dark,1.-EDGE(.27,high));
    float lace=step(.5,fract(along*17.))*BAND(.40,.60,vKind.y)*EDGE(.72,high)*BAND(.35,.95,along);
    c=mix(c,pale,lace);
    cloth=.25;
  }
  vec3 weave=p*2300.;
  float close=1.-smoothstep(.5,1.6,max(length(dFdx(weave)),length(dFdy(weave))));
  c*=1.+cloth*close*.10*sin(weave.x+weave.z)*sin(weave.y);
  c*=1.-.16*max(0.,rib)*(1.-smoothstep(.0012,.004,fwidth(p.y)));
  diffuseColor.rgb=c;`;

const gloveColors = [['#14171d', ''], ['#eceae2', '#14171d'], ['', '#f2f0e8'], ['#c3161f', '#14171d']];
function racewear(m: T.MeshStandardMaterial, i: number, look: Look) {
  const map = suitPrint(i), { paint } = kartTeams[i], [a, b] = gloveColors[look.gloves] ?? gloveColors[0];
  m.color.set(paint); m.roughness = 0.83; m.metalness = 0; m.map = map; m.envMapIntensity = 0.9;
  hook(m, 'kart-suit', (s) => {
    Object.assign(s.uniforms, {
      uPrint: { value: map }, uTrim: { value: new T.Color(line[i]) },
      uGlove: { value: new T.Color(a || paint) }, uGlove2: { value: new T.Color(b || paint) },
    });
    s.vertexShader = 'varying vec3 vSpot, vLimb; varying vec2 vKind;\n' + swap(s.vertexShader.replace('#include <color_vertex>', ''), 'begin_vertex',
      'vSpot=position+vec3(0.,.37315,.15); vLimb=color.rgb; vKind=uv;');
    s.fragmentShader = 'varying vec3 vSpot, vLimb; varying vec2 vKind; uniform sampler2D uPrint; uniform vec3 uTrim, uGlove, uGlove2;\n' + limbGlsl + '\n' + s.fragmentShader
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', '{' + suitGlsl + '}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vKind.x<.25?roughness:vKind.x<.75?.62:.45;');
  });
}

/** Dress a class 0 model as car `id`: bodywork, number, driver, tyres and fittings. */
export function dressKart(model: T.Object3D, geometry: T.BufferGeometry, id: number, { look = driverLook(id), number = 11 + id, fine = true }: KartDress = {}) {
  const i = id >> 1, sidewall = slickPrint();
  let parts: T.MeshStandardMaterial | undefined, frame: T.Object3D | undefined;
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material as T.MeshStandardMaterial;
    if (m.name === 'Parts') { fittings(m); if (o.name === 'Frame') { parts = m; frame = o; } }
    if (m.name === 'Tires') slick(o.material = m.clone(), o.parent!.name.includes('_F') ? 0.1275 : 0.14, o.parent!.name.endsWith('L') ? 1 : -1, sidewall);
    if (m.name === 'Mono1') racewear(m, i, look);
  });
  const paint = new T.MeshPhysicalMaterial({ map: livery(i, number, fine ? 1.5 : 1), roughness: 0.34, metalness: 0.04, clearcoat: 1, clearcoatRoughness: 0.09, envMapIntensity: 1.15 });
  paint.name = 'Body';
  hook(paint, 'kart-body', (s) => {
    s.vertexShader = 'varying vec3 vSpot;\n' + swap(s.vertexShader, 'begin_vertex', 'vSpot=position;');
    // the inside of the mouldings is bare black plastic
    s.fragmentShader = 'varying vec3 vSpot;' + noise + '\n' + swap(s.fragmentShader, 'roughnessmap_fragment', 'float bare=step(.913,vMapUv.x)*step(.918,vMapUv.y); roughnessFactor=mix(roughnessFactor,.66,bare);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal+grain(vSpot,1100.)*.3*bare);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat*=1.-bare;');
  });
  const body = new T.Mesh(geometry, paint);
  body.name = 'Shell';
  body.castShadow = body.receiveShadow = true;
  frame?.parent?.add(body);
  model.getObjectByName('Suit')?.add(racingHelmet(i, look, parts!));
}

// Ring sections in local driver coordinates, from the neck roll to the crown: height, half width, front, back.
const rings = [
  [0, .097, .118, .113], [.006, .111, .146, .127], [.016, .119, .160, .136],
  [.044, .125, .163, .147], [.065, .127, .157, .151], [.093, .128, .148, .152],
  [.125, .127, .141, .149], [.149, .122, .133, .141], [.175, .111, .120, .127],
  [.197, .094, .099, .108], [.212, .073, .076, .085], [.223, .048, .050, .057], [.229, .024, .025, .029], [.231, .001, .001, .001],
];
function shellPart(rows: number[][], angle: number, extra: number, segments = 48) {
  const pos: number[] = [], uv: number[] = [], indices: number[] = [], normals: number[] = [];
  rows.forEach(([y, w, front, back], j) => {
    for (let n = 0; n <= segments; n++) {
      const t = n / segments, a = (2 * t - 1) * angle, c = Math.cos(a);
      pos.push(-Math.sin(a) * (w + extra), y, -c * ((c > 0 ? front : back) + extra));
      uv.push(t, 1 - (y - rows[0][0]) / (rows.at(-1)![0] - rows[0][0]));
      const k = pos.length / 3 - 1;
      if (n && j) indices.push(k - segments - 2, k - segments - 1, k, k - segments - 2, k, k - 1);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices); g.computeVertexNormals();
  if (angle === Math.PI) {
    // no seam down the back
    const at = g.getAttribute('normal');
    rows.forEach((_, j) => {
      const a = j * (segments + 1), b = a + segments;
      normals.splice(0, 3, at.getX(a) + at.getX(b), at.getY(a) + at.getY(b), at.getZ(a) + at.getZ(b));
      const l = Math.hypot(...normals) || 1;
      for (const k of [a, b]) at.setXYZ(k, normals[0] / l, normals[1] / l, normals[2] / l);
    });
  }
  return g;
}
/** Give plain geometry the attributes the fittings material reads. */
function tint(g: T.BufferGeometry, color: number, rough: number, metal: number, matrix?: T.Matrix4) {
  const n = g.attributes.position.count, c = new T.Color(color);
  if (matrix) g.applyMatrix4(matrix);
  g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, k) => c.toArray()[k % 3]), 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, k) => (k % 2 ? metal : rough)), 2));
  return g;
}
let trimParts: T.BufferGeometry | undefined;
function helmetTrim() {
  const move = (x: number, y: number, z: number, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)), new T.Vector3(sx, sy, sz));
  const list = [
    tint(shellPart([[.061, .127, .159, .151], rings[5], rings[6], [.153, .121, .132, .14]], 1.62, .0018, 40), 0x0c0e13, .5, 0),
    tint(shellPart([[-.012, .092, .110, .104], [-.012, .102, .126, .116], [.004, .110, .143, .126]], Math.PI, .0005, 40), 0x0b0c10, .8, 0),
  ];
  for (const s of [-1, 1]) {
    list.push(
      tint(new T.CylinderGeometry(.0175, .0175, .005, 20), 0x14161c, .46, 0, move(s * .130, .107, -.018, 0, Math.PI / 2)),
      tint(new T.CylinderGeometry(.011, .011, .005, 16), 0xbcc1c6, .28, .9, move(s * .133, .107, -.018, 0, Math.PI / 2)),
      tint(new T.CylinderGeometry(.0045, .0045, .005, 8), 0x101217, .5, 0, move(s * .135, .107, -.018, 0, Math.PI / 2)),
      // brow and chin intakes, rear extractors
      tint(new T.SphereGeometry(.011, 12, 8), 0x0c0e13, .5, 0, move(s * .044, .1905, -.0985, .75, 0, 1.6, .42, 1)),
      tint(new T.SphereGeometry(.011, 12, 8), 0x0c0e13, .5, 0, move(s * .036, .036, -.158, 0, 0, 1.7, .5, .55)),
      tint(new T.SphereGeometry(.011, 12, 8), 0x0c0e13, .5, 0, move(s * .046, .060, .142, 0, 0, 1.5, .5, .6)),
    );
  }
  const spoiler = shellPart([[.166, .117, .1, .131], [.176, .112, .1, .150], [.183, .107, .1, .138]], .62, 0, 20);
  list.push(tint(spoiler.rotateY(Math.PI), 0x101319, .34, 0));
  spoiler.computeVertexNormals();
  list.push(tint(new T.BoxGeometry(.016, .009, .004), 0x0c0e13, .5, 0, move(0, .0735, -.1595, -.14)));
  const g = mergeGeometries(list.map((q) => q.toNonIndexed()))!;
  list.forEach((q) => q.dispose());
  return g;
}

function racingHelmet(i: number, look: Look, parts: T.Material) {
  const head = new T.Group(); head.name = 'RaceHelmet';
  const add = (g: T.BufferGeometry, m: T.Material) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; head.add(o); };
  add(shellPart(rings, Math.PI, 0), new T.MeshPhysicalMaterial({ map: print(W, H, (p) => paintHelmet(p, look, 0, i)), roughness: .3, clearcoat: 1, clearcoatRoughness: .06, metalness: .06 }));
  add((trimParts ??= helmetTrim()).clone(), parts);
  const glass = print(512, 128, (p) => {
    const g = p.createLinearGradient(0, 0, 0, 128);
    ['#0a1222', '#1d3850', visors[look.visor] ?? visors[0], '#24344d', '#08132b'].forEach((c, j) => g.addColorStop([0, .28, .52, .66, 1][j], c));
    p.fillStyle = g; p.fillRect(0, 0, 512, 128);
    p.fillStyle = '#0a0d16'; p.fillRect(0, 0, 512, 24); p.fillRect(0, 123, 512, 5);
    p.fillStyle = 'white'; p.textAlign = 'center'; p.font = 'italic 900 21px Arial Black, Arial'; p.fillText(kartTeams[i].mark, 256, 20, 150);
  });
  add(shellPart([[.069, .127, .1565, .15], rings[5], rings[6], [.147, .1225, .134, .14]], 1.55, .0042, 40), new T.MeshPhysicalMaterial({ map: glass, metalness: .62, roughness: .12, clearcoat: 1, clearcoatRoughness: .04 }));
  head.position.set(0, .365, .212);
  head.scale.setScalar(1.1);
  return head;
}

let sideArt: HTMLCanvasElement | undefined;
function slickPrint() {
  const map = sideArt ? new T.CanvasTexture(sideArt) : print(512, 512, (p) => {
    p.fillStyle = '#1b1b1d'; p.fillRect(0, 0, 512, 512);
    p.translate(256, 256);
    for (const [r, w, color] of [[150, 5, '#101012'], [158, 1.5, '#38383b'], [226, 1.5, '#343437'], [213, 2.5, '#d9a92e']] as const) {
      p.strokeStyle = color; p.lineWidth = w; p.beginPath(); p.arc(0, 0, r, 0, Math.PI * 2); p.stroke();
    }
    p.textAlign = 'center';
    for (const t of ['VEGA', 'RACING']) {
      p.rotate(Math.PI);
      p.save(); p.rotate(-.113 * (t.length - 1)); p.font = 'italic 900 41px Arial Black, Arial';
      p.fillStyle = t === 'VEGA' ? '#ffd02e' : '#ece8da';
      for (const ch of t) { p.fillText(ch, 0, -170); p.rotate(.226); }
      p.restore();
      p.save(); p.rotate(Math.PI / 2 - .05 * 5); p.font = '700 15px Arial'; p.fillStyle = '#8d8a80';
      for (const ch of 'RACING SLICK') { p.fillText(ch, 0, -182); p.rotate(.052); }
      p.restore();
    }
  });
  if (sideArt) { map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; }
  sideArt ??= map.image as HTMLCanvasElement;
  return map;
}
