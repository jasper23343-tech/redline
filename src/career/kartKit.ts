import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { H, paintHelmet, W } from './helmet';
import { drawBrand, loadBrands } from './brand';
import { driverLook, teamOf, type Look } from './state';
import { cutOf, inkOn } from './suitArt';

type Pen = CanvasRenderingContext2D;
export type KartDress = { look?: Look; number?: number; /** sharper prints for the kart the camera sits on */ fine?: boolean };

const ink = '#0a0d15', white = '#fbfaf4';
/** Second colour, accent and pinstripe of each chassis, over the paint in the team data. */
function colours(i: number) {
  const { paint, trim, third } = teamOf(0, i);
  return { paint, B: [paint, trim, '#0d2450', trim, third][i], A: [trim, third, third, trim, trim][i], L: [third, trim, trim, third, '#ffd21a'][i] };
}
const kitBrands = (i: number) => [teamOf(0, i).mark, ...teamOf(0, i).sponsors];
/** Visor tints: teal, gold, blue, red-orange, violet. */
export const visors = ['#30bbc0', '#f3a348', '#34adfc', '#ff6b27', '#b289fa'];

// Keep one chassis, wheel set and driver rig shared across the entire field.
export async function shells(entries: number[]) {
  const loader = new GLTFLoader();
  const bodies = new Map<number, T.BufferGeometry>();
  await Promise.all([loadBrands([...new Set(entries)].flatMap(kitBrands)), ...[...new Set(entries)].map(async (i) => {
    const asset = await loader.loadAsync('./career/karts/' + i + '.glb');
    const mesh = asset.scene.children[0] as T.Mesh;
    bodies.set(i, mesh.geometry);
    (mesh.material as T.Material).dispose();
  })]);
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

/** The maker's own graphics on a panel of w by h. x runs away from the nose, y down. */
function graphics(p: Pen, i: number, w: number, h: number, { paint, B, A, L }: ReturnType<typeof colours>) {
  const X = (v: number) => v * w, Y = (v: number) => v * h;
  const cut = (color: string, ...v: number[]) => { p.fillStyle = color; p.beginPath(); for (let n = 0; n < v.length; n += 2) p.lineTo(X(v[n]), Y(v[n + 1])); p.fill(); };
  p.fillStyle = paint; p.fillRect(-4, -4, w + 8, h + 8);
  if (i === 0) {
    // long flowing lines, three green to one red
    p.lineCap = 'round';
    for (let n = 0; n < 15; n++) {
      const y = n / 14, bend = 0.16 * Math.sin(n * 0.9);
      p.strokeStyle = n % 4 === 2 ? L : A; p.lineWidth = Math.max(3.5, h * (n % 4 === 1 ? 0.03 : 0.019));
      p.beginPath(); p.moveTo(X(-0.02), Y(y * 1.2 - 0.1)); p.bezierCurveTo(X(0.3), Y(y * 0.8 + 0.3 + bend), X(0.55), Y(y * 0.7 - 0.1), X(1.02), Y(y * 1.15 - 0.12 + bend)); p.stroke();
    }
  }
  if (i === 1) { cut(A, 0, 0.72, 0.42, 0.52, 0.86, -0.1, 1.1, -0.1, 0.6, 0.72, 0.1, 1.1, 0, 1.1); cut(B, 0, 0.62, 0.4, 0.42, 0.72, -0.1, 0.82, -0.1, 0.46, 0.55, 0, 0.8); cut(B, 0.62, 1.1, 0.84, 0.5, 1.1, 0.2, 1.1, 0.5, 0.9, 0.66, 0.76, 1.1); }
  if (i === 2) { cut(B, 0, 0.55, 0.45, 0.4, 0.75, -0.1, 1.1, -0.1, 1.1, 1.1, 0, 1.1); cut(A, 0.3, 1.1, 0.62, -0.1, 0.72, -0.1, 0.42, 1.1); cut(L, 0.45, 1.1, 0.75, -0.1, 0.78, -0.1, 0.48, 1.1); cut(A, 0.82, 1.1, 1.02, 0.3, 1.1, 0.3, 0.9, 1.1); }
  if (i === 3) {
    // torn orange flames
    cut(A, 0, 0.1, 0.24, 0.3, 0.2, 0.06, 0.5, 0.36, 0.44, -0.1, 0.72, 0.3, 0.98, 0.1, 0.8, 0.5, 1.1, 0.62, 0.68, 0.66, 0.76, 0.9, 0.46, 0.68, 0.4, 0.98, 0.26, 0.66, 0, 0.8);
    cut(paint, 0, 0.32, 0.3, 0.46, 0.62, 0.44, 0.34, 0.56, 0.12, 0.54, 0, 0.6);
    cut(L, 0.5, 0.42, 0.74, 0.38, 0.92, 0.2, 0.78, 0.44); cut(L, 0.05, 0.86, 0.26, 0.76, 0.4, 1.06, 0.24, 0.86);
  }
  if (i === 4) { cut(B, 0, 0.3, 0.4, 0.14, 0.62, -0.1, 0.84, -0.1, 0.5, 0.5, 0, 0.72); cut(A, 0, 0.62, 0.46, 0.46, 0.76, -0.1, 0.92, -0.1, 0.6, 0.6, 0.1, 1.1, 0, 1.1); cut(L, 0.84, 1.1, 0.97, 0.3, 1.1, 0.1, 1.1, 1.1); }
}
/**
 * The sticker kit, laid flat at 1000 px a metre. Islands match tools/kart_shells.py:
 * bumper face and top, right and left pod, shoulder blades, front panel, number plates.
 */
let printed: { key: string; art: HTMLCanvasElement } | undefined;
function livery(i: number, number: number, scale: number) {
  const { mark, sponsors } = teamOf(0, i), [sponsor, partner, fuel = sponsor] = sponsors, c = colours(i), { paint, A, L } = c;
  // each maker's name on the field it uses: red on white, white on red, black on white, yellow on black, black on orange
  const field = [white, c.paint, white, ink, c.paint][i], name = ['#c8152a', white, '#163878', '#ffd422', ink][i], edge = [A, white, L, A, white][i];
  const numbers = (p: Pen) => {
    for (const s of [116, 1337]) plate(p, s - 50, 622, 100, 92, number);
    plate(p, 1272, 2, 436, 386, number, mark);
    plate(p, 1722, 2, 320, 160, number);
  };
  // team-mates come one after the other and differ only in the number
  const key = i + '|' + scale;
  if (printed?.key === key) return print(2048 * scale, 1024 * scale, (p) => { p.drawImage(printed!.art, 0, 0); p.scale(scale, scale); numbers(p); }, 8);
  const map = print(2048 * scale, 1024 * scale, (p) => {
    p.scale(scale, scale);
    p.fillStyle = paint; p.fillRect(0, 0, 2048, 1024);
    const both = (draw: () => void) => { for (const s of [1, -1]) { p.save(); p.translate(625, 0); p.scale(s, 1); draw(); p.restore(); } };
    // bumper face: x runs out from the middle, the lip is at y 195
    clip(p, 0, 0, 1254, 202, () => {
      both(() => {
        graphics(p, i, 640, 180, c);
        shape(p, field, 'M-3 34H186L222 66L258 168H-3Z');
        shape(p, edge, 'M-3 26H190L228 62L268 168H257L220 68L185 35H-3Z');
        // black lower lip with a pinstripe
        shape(p, ink, 'M-3 176H640V202H-3Z');
        shape(p, L, 'M-3 170H640V176H-3Z');
      });
      drawBrand(p, mark, 625, 102, 330, 82, name);
      for (const s of [-1, 1]) { shape(p, ink, `M${625 + s * 300 - 62} 118H${625 + s * 300 + 62}V160H${625 + s * 300 - 62}Z`); drawBrand(p, partner, 625 + s * 300, 139, 108, 28, white); }
    });
    // bumper top
    clip(p, 0, 202, 1254, 198, () => both(() => { p.save(); p.translate(0, 202); graphics(p, i, 640, 198, c); p.restore(); }));
    // side pods: s runs from the nose (0) to the rear (727), the crisp upper edge is at y 615
    for (const right of [true, false]) clip(p, right ? 0 : 725, 402, right ? 725 : 729, 420, () => {
      const at = (s: number) => (right ? 728 - s : 725 + s);
      p.save();
      p.translate(at(0), 0); p.scale(right ? -1 : 1, 1);
      p.save(); p.translate(0, 400); graphics(p, i, 730, 420, c); p.restore();
      // the low wedge carries on from the bumper lip
      shape(p, ink, 'M0 768C190 772 330 772 470 758L730 720V830H0Z');
      shape(p, L, 'M0 760C190 764 330 764 466 750L730 712V720L470 758C330 772 190 772 0 768Z');
      // name field with slanted ends
      shape(p, edge, 'M126 752L180 618H556L502 752Z');
      shape(p, field, 'M136 745L186 625H546L496 745Z');
      // top deck
      shape(p, ink, 'M250 604L300 500H640L590 604Z');
      shape(p, L, 'M236 604L286 500H296L246 604Z');
      shape(p, L, 'M600 604L650 500H660L610 604Z');
      p.restore();
      drawBrand(p, mark, at(341), 685, 280, 78, name);
      drawBrand(p, sponsor, at(445), 553, 220, 54, white);
      drawBrand(p, partner, at(250), 794, 150, 28, white); drawBrand(p, fuel, at(470), 788, 150, 28, white);
    });
    // shoulder blades: right hand one runs from its tip at x 5, the left from its root at x 435
    for (const right of [true, false]) clip(p, right ? 0 : 432, 822, right ? 432 : 440, 202, () => {
      p.save(); p.translate(right ? 432 : 434, 822); p.scale(right ? -1 : 1, 1); graphics(p, i, 440, 202, c); shape(p, field, 'M70 170L104 62H310L276 170Z'); p.restore();
      drawBrand(p, sponsor, right ? 243 : 623, 938, 168, 60, name);
    });
    // front panel
    clip(p, 1456, 405, 408, 440, () => {
      p.fillStyle = paint; p.fillRect(1456, 400, 420, 450);
      for (const s of [1, -1]) {
        p.save(); p.translate(1660, 845); p.scale(s, 1); p.rotate(-Math.PI / 2); graphics(p, i, 445, 210, c); p.restore();
      }
      shape(p, field, 'M1574 556H1746L1722 790H1598Z');
      drawBrand(p, mark, 1660, 604, 136, 60, name);
      drawBrand(p, sponsor, 1660, 684, 112, 46, name); drawBrand(p, partner, 1660, 746, 100, 34, name);
    });
    p.fillStyle = ink; p.fillRect(1724, 168, 318, 118);
    shape(p, A, 'M1724 168H1776L1738 286H1724Z'); shape(p, L, 'M1786 168H1796L1758 286H1748Z');
    shape(p, A, 'M2042 286H1990L2028 168H2042Z'); shape(p, L, 'M1980 286H1970L2008 168H2018Z');
    drawBrand(p, partner, 1883, 229, 190, 64, white);
    p.fillStyle = ink; p.fillRect(1870, 940, 178, 84);
    numbers(p);
  }, 8);
  printed = { key, art: map.image as HTMLCanvasElement };
  return map;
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

/** Four patches for the driver: name on the back, then partners. */
function suitPrint(i: number) {
  const { mark, sponsors } = teamOf(0, i), { body, sleeves = body, yoke = body, mark: own } = cutOf(0, i);
  return print(512, 512, (p) => {
    for (const [n, [text, back, color]] of ([[mark, body, own ?? inkOn(body)], [sponsors[0], sleeves, inkOn(sleeves)], [sponsors[1], yoke, inkOn(yoke)], [sponsors[0], body, inkOn(body)]] as const).entries()) {
      p.fillStyle = back; p.fillRect(0, n * 128, 512, 128);
      drawBrand(p, text, 256, n * 128 + 64, 450, 100, color);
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
      c=uSleeve;
      c=mix(c,dark,under*EDGE(.142,arm));                    // stretch panel under the arm
      c=mix(c,pale,BAND(.36,.40,outer)*EDGE(.14,arm));
      c=mix(c,uTrim,1.-EDGE(.125,arm)); c=mix(c,pale,BAND(.125,.142,arm));   // shoulder cap
      c=mix(c,uTrim,BAND(.545,.60,arm)); c=mix(c,pale,BAND(.602,.614,arm));
      c=mix(c,uSide,EDGE(.80,outer)*EDGE(.614,arm));        // stripe to the cuff
      c=mix(c,dark,EDGE(.90,arm));
      c=mix(c,pale,STITCH(.325,outer,arm*.53)*EDGE(.14,arm)+STITCH(.535,arm,outer*.12));
      rib=under*smoothstep(.36,.42,arm)*(1.-smoothstep(.62,.7,arm))*sin(arm*420.);
      vec2 a=vec2(p.z-.290,p.y-.551);
      PATCH(vec2(sideOf*dot(a,vec2(-.665,.747))/.098,dot(a,vec2(.747,.665))/.034)+.5,1,outer>.5&&arm<.45)
    } else if(leg>.001){
      c=uLeg;
      c=mix(c,uSide,EDGE(.74,outer)*EDGE(.10,leg));
      c=mix(c,pale,BAND(.715,.74,outer)*EDGE(.10,leg));
      c=mix(c,uTrim,BAND(.62,.645,leg)*EDGE(.3,outer));
      rib=(1.-EDGE(.74,outer))*smoothstep(.40,.44,leg)*(1.-smoothstep(.56,.6,leg))*sin(leg*430.);
      c=mix(c,vec3(.03),EDGE(.965,leg));
    } else {
      float chev=p.y+.30*x;
      c=mix(c,uLeg,1.-EDGE(.50,chev));                      // waist in the leg colour under a chevron
      c=mix(c,uTrim,BAND(.488,.50,chev)); c=mix(c,pale,BAND(.502,.512,chev));
      c=mix(c,uSide,EDGE(.128+.22*max(0.,.56-p.y),x)*(1.-EDGE(.60,p.y)));   // side panel
      c=mix(c,pale,STITCH(.121+.22*max(0.,.56-p.y),x,p.y)*(1.-EDGE(.60,p.y)));
      c=mix(c,pale,BAND(.112,.118,x)*EDGE(.603,p.y));       // yoke seam to the collar
      c=mix(c,uYoke,EDGE(.118,x)*EDGE(.603,p.y));
      if(depth<0.){
        PATCH(vec2(-(p.x-.062)/.094,(p.y-.578)/.0255)+.5,3,true)
        PATCH(vec2(-(p.x+.062)/.094,(p.y-.578)/.0255)+.5,0,true)
        c=mix(c,dark,1.-EDGE(.0065,x)); c=mix(c,vec3(.5),(1.-EDGE(.0014,x))*step(.35,fract(p.y*260.)));
        float belt=BAND(.318,.350,p.y); c=mix(c,dark,belt); if(belt>.5&&x<.022&&x>.0065) c=vec3(.45);
      } else {
        PATCH(vec2(p.x/.230,(p.y-.603)/.048)+.5,0,true)
        PATCH(vec2(p.x/.130,(p.y-.548)/.036)+.5,3,true)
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
  const map = suitPrint(i), cut = cutOf(0, i), { paint } = teamOf(0, i), body = cut.body, legs = cut.legs ?? body, [a, b] = gloveColors[look.gloves] ?? gloveColors[0];
  m.color.set(body); m.roughness = 0.83; m.metalness = 0; m.map = map; m.envMapIntensity = 0.9;
  hook(m, 'kart-suit', (s) => {
    Object.assign(s.uniforms, {
      uPrint: { value: map }, uTrim: { value: new T.Color(cut.pipe) }, uSleeve: { value: new T.Color(cut.sleeves ?? body) }, uLeg: { value: new T.Color(legs) },
      uSide: { value: new T.Color(cut.side === legs ? body : cut.side) }, uYoke: { value: new T.Color(cut.yoke ?? body) },
      uGlove: { value: new T.Color(a || paint) }, uGlove2: { value: new T.Color(b || paint) },
    });
    s.vertexShader = 'varying vec3 vSpot, vLimb; varying vec2 vKind;\n' + swap(s.vertexShader.replace('#include <color_vertex>', ''), 'begin_vertex',
      'vSpot=position+vec3(0.,.37315,.15); vLimb=color.rgb; vKind=uv;');
    s.fragmentShader = 'varying vec3 vSpot, vLimb; varying vec2 vKind; uniform sampler2D uPrint; uniform vec3 uTrim, uSleeve, uLeg, uSide, uYoke, uGlove, uGlove2;\n' + limbGlsl + '\n' + s.fragmentShader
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
    drawBrand(p, teamOf(0, i).mark, 256, 13, 120, 18, white);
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
