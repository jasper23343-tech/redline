import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { H, helmetPaint, paintHelmet, W } from '../helmet';
import { kartTeams, teamName, teamPaint, type Look } from '../state';
import { eyeColours, gloveColours, hairColours, skinTones, visors } from './look';
import type { Person } from './stage';

/** Arms: folded. Hips: hands on hips. Chin: hand to the chin. */
export type Pose = 'Stand' | 'Arms' | 'Hips' | 'Chin' | 'Fist' | 'Trophy';

// ---------------------------------------------------------------- the file
type Cards = { n: number; k: number; p: number; g: number; w: number };
/** Hair as centre lines: n locks of k points, with the way they face, their shade and their width. */
type Strands = { n: number; k: number; p: ArrayLike<number>; g: ArrayLike<number>; w: ArrayLike<number> };
type Kit = { mesh: Record<string, T.BufferGeometry>; hair: Record<string, Strands>; skin: T.Texture; detail: T.Texture; strands: T.Texture };
let kit: Promise<Kit> | undefined;
const HAIR = ['', 'crop', 'quiff', 'part', 'curly', 'coils', 'tied', 'long'], BEARD = ['', '', 'goatee', 'short', 'full'];
export const loadPeople = () => (kit ??= read().catch((e) => { kit = undefined; throw e; }));
async function read(): Promise<Kit> {
  const image = async (name: string, repeat = false) => {
    const t = await new T.TextureLoader().loadAsync(`./career/driver-${name}.webp`);
    t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };
  const [file, skin, detail, strands] = await Promise.all([new GLTFLoader().loadAsync('./career/driver.glb'), image('skin'), image('detail', true), image('strands')]);
  const mesh: Kit['mesh'] = {}, hair: Kit['hair'] = {};
  file.scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const g = o.geometry as T.BufferGeometry, p = g.getAttribute('position'), real = new Float32Array(p.count * 3), s = o.scale.x;
    for (let i = 0; i < p.count; i++) { real[i * 3] = p.getX(i) * s; real[i * 3 + 1] = p.getY(i) * s; real[i * 3 + 2] = p.getZ(i) * s; }
    g.setAttribute('position', new T.BufferAttribute(real, 3));
    g.setAttribute('ao', g.getAttribute('_ao'));
    g.deleteAttribute('_ao');
    g.boundingSphere = g.boundingBox = null;
    mesh[o.name] = g;
  });
  const sets = file.parser.json.extras as Record<'hair' | 'beard' | 'face', Record<string, Cards>>;
  await Promise.all(Object.entries({ ...sets.hair, ...sets.beard, ...sets.face }).map(async ([name, c]) => {
    const [p, g, w] = (await Promise.all([c.p, c.g, c.w].map((i) => file.parser.getDependency('accessor', i)))) as T.BufferAttribute[];
    hair[name] = { n: c.n, k: c.k, p: p.array, g: g.array, w: w.array };
  }));
  return { mesh, hair, skin, detail, strands };
}

// ---------------------------------------------------------------- faces
/** One change to the sculpted face, in centimetres: centre, reach, shift. Off-centre ones act on both sides. */
type Nudge = [x: number, y: number, z: number, rx: number, ry: number, rz: number, dx: number, dy: number, dz: number];
const faces: Nudge[][] = [
  // even features
  [[4.9, -7.6, 3, 2.6, 2.6, 4, -0.15, 0, 0], [0, -1, 10, 1.4, 2, 2, 0, 0, -0.12]],
  // slim jaw, soft brow, full lips
  [[5.6, -7.6, 2.6, 3, 3, 4.5, -0.75, 0.1, 0], [2.2, -10.4, 8.6, 1.9, 1.7, 3, -0.45, 0.45, 0], [0, -10.9, 9, 2.4, 1.6, 3, 0, 0.5, -0.15], [2.4, 2.1, 9.2, 2.6, 0.95, 2.6, 0, 0.14, -0.3], [0, -3.9, 11, 1.3, 1.3, 1.8, 0, 0.28, -0.4],
    [1.2, -4, 10, 0.8, 1, 1.4, -0.26, 0.06, -0.1], [0, -1.2, 9.9, 1.1, 1.8, 1.6, 0, 0, -0.28], [0, -6.6, 10.3, 1.9, 0.5, 1.4, 0, 0.12, 0.16], [0, -7.9, 10.2, 1.8, 0.6, 1.4, 0, -0.12, 0.2], [2.5, -7.1, 9, 0.9, 0.8, 1.4, -0.14, 0.04, 0],
    [3.2, 0.62, 8.3, 1.5, 0.45, 1.2, 0, 0.13, 0.02], [5, -2.4, 7, 1.9, 1.3, 2.4, 0.12, 0.12, 0.14], [5.2, -5.4, 6, 1.8, 1.8, 2.6, 0.1, 0, 0.22], [5.6, -14, 0, 4, 5, 8, -0.85, 0, 0], [0, -14, 5, 3, 3.4, 3, 0, 0, -0.55]],
  // broad, strong brow, wide nose
  [[5.7, -7.6, 2.8, 3, 3, 4.5, 0.42, 0, 0.1], [1.25, -4, 10, 0.95, 1, 1.5, 0.34, 0, -0.04], [0, -3.7, 11, 1.4, 1.2, 1.6, 0, 0.05, -0.2], [0, -0.8, 9.8, 1.2, 1.8, 1.6, 0, 0, -0.26], [2.4, 2, 9.2, 2.6, 0.9, 2.2, 0, -0.06, 0.12],
    [0, -6.5, 10.3, 2.1, 0.55, 1.5, 0, 0.14, 0.24], [0, -8, 10.2, 2, 0.7, 1.5, 0, -0.18, 0.28], [2.5, -7.1, 9, 0.9, 0.8, 1.4, 0.18, 0, 0], [0, -10.4, 9.6, 2.6, 1.3, 2.4, 0, 0, 0.12], [5, -2.4, 7, 1.9, 1.2, 2.4, 0.2, 0, 0]],
  // long and narrow with a high bridge
  [[5.8, -6.5, 3, 3.4, 5, 5, -0.5, 0, 0], [0, -10.6, 9, 3.6, 2.6, 5, 0, -0.5, 0.1], [0, -1.3, 10, 1, 1.5, 1.8, 0, 0, 0.3], [0, -4, 11, 1.4, 1.2, 1.8, 0, -0.28, 0.12], [1.2, -4, 10, 0.8, 1, 1.4, -0.14, -0.2, 0], [0, -6.7, 10.3, 2, 0.5, 1.4, 0, -0.05, -0.12],
    [0, -7.9, 10.2, 2, 0.55, 1.4, 0, 0.08, -0.12], [5, -2.4, 7, 1.7, 1.1, 2.2, 0.08, 0.1, 0.12], [5.2, -5.3, 6, 1.6, 1.8, 2.4, -0.22, 0, -0.12], [3.2, 0.6, 8.3, 1.5, 0.45, 1.2, 0, -0.06, 0]],
  // round, high cheekbones, low bridge, lifted eyes
  [[5.6, -7.6, 2.6, 3, 2.8, 4.5, -0.45, 0.25, 0], [0, -10.8, 9, 3, 1.8, 3.2, 0, 0.7, -0.2], [2.2, -10.3, 8.4, 1.8, 1.6, 3, -0.2, 0.3, 0], [2.4, 2.1, 9.2, 2.6, 0.95, 2.6, 0, 0.12, -0.36], [0, -0.6, 9.6, 1.2, 1.7, 1.7, 0, 0, -0.42], [0, -3.9, 11, 1.3, 1.2, 1.8, 0, 0.3, -0.5],
    [1.2, -4, 10, 0.9, 1, 1.4, 0, 0.12, -0.12], [5.2, -2.6, 6.6, 2, 1.4, 2.6, 0.3, 0.1, 0.16], [5, -5.6, 6.4, 1.9, 1.8, 2.6, 0.16, 0, 0.26], [4.5, 0.1, 7.6, 0.8, 0.8, 1.4, 0, 0.16, 0], [3.2, 0.62, 8.3, 1.5, 0.45, 1.2, 0, 0.05, 0.04], [0, -6.6, 10.3, 1.7, 0.5, 1.4, 0, 0.12, 0.2], [0, -7.9, 10.2, 1.6, 0.6, 1.4, 0, -0.1, 0.24],
    [2.5, -7.1, 9, 0.9, 0.8, 1.4, -0.16, 0.05, 0], [5.6, -14, 0, 4, 5, 8, -0.8, 0, 0], [0, -14, 5, 3, 3.4, 3, 0, 0, -0.55]],
  // square jaw, deep-set eyes, heavy chin
  [[5.6, -8, 3.2, 2.6, 2.4, 4.2, 0.5, -0.2, 0.1], [2.3, -10.7, 8.4, 1.6, 1.4, 2.4, 0.4, -0.1, 0.06], [0, -10.6, 9.6, 2.4, 1.4, 2.2, 0, -0.1, 0.26], [2.6, 1.9, 9.2, 2.8, 0.8, 2.2, 0, -0.14, 0.26], [0, -1.6, 10, 1, 1.4, 1.8, 0, 0, 0.18], [1.2, -4, 10, 0.9, 1, 1.4, 0.12, 0, 0],
    [0, -6.7, 10.3, 2, 0.5, 1.4, 0, -0.06, -0.1], [3.2, 0.6, 8.3, 1.5, 0.45, 1.2, 0, -0.09, 0], [5.2, -5.4, 6, 1.6, 1.8, 2.4, -0.18, 0, -0.16], [5.6, -14, 0, 4, 5, 8, 0.35, 0, 0]],
];
const soft = (face: number) => face === 1 || face === 4;
/** Move one point of the sculpted head to where it lies on the chosen face. */
function shape(face: Nudge[], x: number, y: number, z: number, out: number[]) {
  let a = x, b = y, c = z;
  for (const [cx, cy, cz, rx, ry, rz, dx, dy, dz] of face) {
    const v = (y - cy) / ry, w = (z - cz) / rz, q = v * v + w * w;
    if (q > 7) continue;
    for (let s = cx ? -1 : 1; s < 2; s += 2) {
      const u = (x * s - cx) / rx, e = u * u + q;
      if (e > 7) continue;
      const f = Math.exp(-e);
      a += s * dx * f; b += dy * f; c += dz * f;
    }
  }
  out[0] = a; out[1] = b; out[2] = c;
}
const heads: T.BufferGeometry[] = [];
function headOf(k: Kit, face: number) {
  if (heads[face]) return heads[face];
  const src = k.mesh.Head, g = src.clone(), at = src.getAttribute('position'), n = src.getAttribute('normal'), count = at.count;
  const p = new Float32Array(count * 3), m = new Float32Array(count * 3), rest = new Float32Array(count * 3), o = [0, 0, 0], h = 0.05, f = faces[face];
  for (let i = 0; i < count; i++) {
    const x = at.getX(i) * 100, y = at.getY(i) * 100, z = at.getZ(i) * 100, j = i * 3;
    rest[j] = x; rest[j + 1] = y; rest[j + 2] = z;
    shape(f, x, y, z, o);
    const [a, b, c] = o; p[j] = a; p[j + 1] = b; p[j + 2] = c;
    // normals turn with the slope of the change
    shape(f, x + h, y, z, o); const ux = o[0] - a, uy = o[1] - b, uz = o[2] - c;
    shape(f, x, y + h, z, o); const vx = o[0] - a, vy = o[1] - b, vz = o[2] - c;
    shape(f, x, y, z + h, o); const wx = o[0] - a, wy = o[1] - b, wz = o[2] - c;
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    const qx = nx * (vy * wz - vz * wy) + ny * (wy * uz - wz * uy) + nz * (uy * vz - uz * vy), qy = nx * (vz * wx - vx * wz) + ny * (wz * ux - wx * uz) + nz * (uz * vx - ux * vz), qz = nx * (vx * wy - vy * wx) + ny * (wx * uy - wy * ux) + nz * (ux * vy - uy * vx);
    const l = Math.hypot(qx, qy, qz) || 1; m[j] = qx / l; m[j + 1] = qy / l; m[j + 2] = qz / l;
  }
  g.setAttribute('position', new T.BufferAttribute(p, 3)).setAttribute('normal', new T.BufferAttribute(m, 3)).setAttribute('rest', new T.BufferAttribute(rest, 3));
  g.boundingSphere = g.boundingBox = null;
  return (heads[face] = g);
}
/** Turn centre lines into ribbons on the chosen face. */
function ribbons(sets: Strands[], face: number) {
  const nudges = faces[face], verts = sets.reduce((a, s) => a + s.n * s.k * 2, 0), tris = sets.reduce((a, s) => a + s.n * (s.k - 1) * 6, 0);
  const at = new Float32Array(verts * 3), nor = new Int8Array(verts * 4), dir = new Int8Array(verts * 4), data = new Uint8Array(verts * 4), index = new Uint32Array(tris);
  const line: number[] = [], o = [0, 0, 0];
  let v = 0, f = 0;
  for (const { n, k, p, g, w } of sets) for (let c = 0; c < n; c++) {
    for (let j = 0; j < k; j++) { const i = (c * k + j) * 3; shape(nudges, p[i] / 1000, p[i + 1] / 1000, p[i + 2] / 1000, o); line[j * 3] = o[0]; line[j * 3 + 1] = o[1]; line[j * 3 + 2] = o[2]; }
    for (let j = 0; j < k; j++) {
      const i = c * k + j, a = Math.max(0, j - 1) * 3, b = Math.min(k - 1, j + 1) * 3, half = w[i * 4] / 240;
      let tx = line[b] - line[a], ty = line[b + 1] - line[a + 1], tz = line[b + 2] - line[a + 2];
      const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const gx = g[i * 4] / 127, gy = g[i * 4 + 1] / 127, gz = g[i * 4 + 2] / 127;
      let sx = ty * gz - tz * gy, sy = tz * gx - tx * gz, sz = tx * gy - ty * gx;
      const m = Math.hypot(sx, sy, sz) || 1; sx /= m; sy /= m; sz /= m;
      for (let e = -1; e < 2; e += 2) {
        at[v * 3] = line[j * 3] + sx * half * e; at[v * 3 + 1] = line[j * 3 + 1] + sy * half * e; at[v * 3 + 2] = line[j * 3 + 2] + sz * half * e;
        // rounded a little across the width
        const nx = gx + sx * e * 0.45, ny = gy + sy * e * 0.45, nz = gz + sz * e * 0.45, q = 127 / (Math.hypot(nx, ny, nz) || 1);
        nor[v * 4] = nx * q; nor[v * 4 + 1] = ny * q; nor[v * 4 + 2] = nz * q;
        dir[v * 4] = tx * 127; dir[v * 4 + 1] = ty * 127; dir[v * 4 + 2] = tz * 127; dir[v * 4 + 3] = g[i * 4 + 3];
        data[v * 4] = ((w[i * 4 + 1] + (e > 0 ? 0.985 : 0.015)) / 4) * 255; data[v * 4 + 1] = (j / (k - 1)) * 255; data[v * 4 + 2] = w[i * 4 + 2];
        v++;
      }
      if (j) { index[f++] = v - 4; index[f++] = v - 3; index[f++] = v - 2; index[f++] = v - 3; index[f++] = v - 1; index[f++] = v - 2; }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(at, 3)).setAttribute('normal', new T.BufferAttribute(nor, 4, true)).setAttribute('dir', new T.BufferAttribute(dir, 4, true)).setAttribute('data', new T.BufferAttribute(data, 4, true));
  return geo.setIndex(new T.BufferAttribute(index, 1));
}

// ---------------------------------------------------------------- skin
const lin = (hex: string) => new T.Color(hex);
const LIGHT = 'const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight';
/** Light that has travelled through the skin: the edge of a shadow turns red instead of grey. */
const SOFT = `
void RE_Skin(${LIGHT}){
  RE_Direct_Physical(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  float raw=dot(geometryNormal,directLight.direction); vec3 w=vec3(.24,.12,.08);
  vec3 through=saturate((raw+w)/(1.+w)); through*=.65+.35*through*through*(3.-2.*through);
  reflectedLight.directDiffuse+=max(vec3(0.),through-saturate(raw))*directLight.color*BRDF_Lambert(material.diffuseColor)*.7*smoothstep(-.6,.2,dot(directLight.direction,geometryViewDir));
}
#undef RE_Direct
#define RE_Direct RE_Skin
`;
const BUMP = `
vec3 bumped(vec3 pos,vec3 n,float h,float amount){
  vec3 sx=dFdx(pos),sy=dFdy(pos),r1=cross(sy,n),r2=cross(n,sx); float det=dot(sx,r1);
  return normalize(abs(det)*n-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*amount);
}
`;
const shaded = (tint: string, direct = 0.45) => `
  { vec3 o=pow(vec3(max(vAo.x,.02)),${tint}); reflectedLight.indirectDiffuse*=o; reflectedLight.directDiffuse*=mix(vec3(1.),o,${direct.toFixed(2)}); reflectedLight.indirectSpecular*=vAo.x*vAo.x; reflectedLight.directSpecular*=mix(1.,vAo.x,.7); }`;
function skinMaterial(k: Kit, look: Look, hands = false) {
  const m = new T.MeshPhysicalMaterial({ color: lin(skinTones[look.skin].colour), roughness: 0.5, specularIntensity: 0.75 });
  const stubble = [soft(look.face) ? 0 : 0.16, 0.85, 0.6, 0.6, 0.6][look.beard];
  m.customProgramCacheKey = () => (hands ? 'people-hands' : 'people-skin');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uSkin: { value: k.skin }, uDetail: { value: k.detail }, uDeep: { value: look.skin / 7 }, uHairTone: { value: lin(hairColours[look.hairColour].colour) },
      uStubble: { value: new T.Vector2(stubble, look.beard === 2 ? 1 : 0) }, uScalp: { value: look.hair ? 1 : 0.42 }, uSoft: { value: soft(look.face) ? 1 : 0 }, uBrow: { value: [0.2, 0.28, 0.37][look.brows] },
    });
    s.vertexShader = `attribute vec4 ao;varying vec4 vAo;varying vec3 vRest,vRestN;${hands ? '' : 'attribute vec3 rest;'}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvAo=ao;vRest=${hands ? 'position*100.' : 'rest'};vRestN=normal;`);
    s.fragmentShader = `varying vec4 vAo;varying vec3 vRest,vRestN;uniform sampler2D uSkin,uDetail;uniform float uDeep,uScalp,uSoft,uBrow;uniform vec3 uHairTone;uniform vec2 uStubble;float skinH,skinShine;${BUMP}\n` + s.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + SOFT)
      .replace('#include <color_fragment>', `
        vec3 way=abs(normalize(vRestN)); vec2 du=way.x>.62?vRest.zy:way.y>.72?vRest.xz:vRest.xy; vec3 fine=texture2D(uDetail,du/3.1).rgb;
        float close=1.-smoothstep(.02,.09,fwidth(vRest.x)+fwidth(vRest.y)+fwidth(vRest.z));
        vec3 flush=mix(vec3(1.06,.76,.70),vec3(1.06,.86,.81),uDeep),c=diffuseColor.rgb;
        ${hands ? `
        float blood=.32+.42*vAo.z+.25*(1.-vAo.x); c*=mix(vec3(1.),flush,(blood-.3)*1.3); c=mix(c,c*vec3(1.12,.98,.95)+.05,vAo.y*.55);
        skinH=(fine.r-.5)*close*.5; skinShine=mix(.55,.3,vAo.y);` : `
        float a=atan(vRest.x,vRest.z+1.)/PI; vec2 uv=vec2(.5+.5*(1.5*a-.5*a*a*a),(vRest.y+19.2)/31.2)*vec2(.5,1.);
        vec2 gx=vec2(dFdx(vRest.x)*.02,dFdx(vRest.y)/31.2),gy=vec2(dFdy(vRest.x)*.02,dFdy(vRest.y)/31.2);
        vec3 one=textureGrad(uSkin,uv,gx,gy).rgb,two=textureGrad(uSkin,uv+vec2(.5,0.),gx,gy).rgb;
        c*=mix(vec3(1.),flush,clamp((one.r-.32)*1.5,-.35,1.));
        c*=1.+(fine.r-.6)*.16*close;
        vec3 lip=diffuseColor.rgb*mix(vec3(.84,.58,.54),vec3(.86,.66,.63),uDeep); lip*=mix(vec3(1.),vec3(1.05,.86,.88),uSoft);
        c=mix(c,lip,one.g*.82);
        float goatee=mix(1.,smoothstep(3.6,2.8,abs(vRest.x)+.25*max(0.,-9.-vRest.y)),uStubble.y);
        vec3 root=mix(uHairTone*.55,vec3(.045,.05,.06),.45); float dots=mix(.5,smoothstep(.12,.6,fine.g),close);
        c=mix(c,min(c,mix(c*.6,root*.6,.5)),one.b*uStubble.x*goatee*(.32+.62*dots));
        c=mix(c,root*(uScalp>.5?.42:.8),two.r*uScalp*(uScalp>.5?1.:.35+.65*dots));
        float bs=(abs(vRest.x)-1.2)/4.2,by=1.75+.48*sin(2.827*bs)-.2*bs*bs,bw=uBrow*smoothstep(-.06,.12,bs)*mix(1.,.35,smoothstep(.55,1.,bs));
        c=mix(c,mix(uHairTone*.8,c*.5,.4),.5*step(0.,vRest.z)*smoothstep(1.03,.9,bs)*smoothstep(-.02,.08,bs)*smoothstep(bw+.05,bw*.4,abs(vRest.y-by)));
        c*=1.-.72*two.b*(1.-.3*uDeep);
        skinH=((fine.r-.5)*close*.75+(two.g-.5)*1.6)*(1.-one.g*.35);
        float oil=exp(-pow(vRest.x/1.6,2.)-pow((vRest.y+2.4)/3.2,2.))+.7*exp(-pow(vRest.x/3.6,2.)-pow((vRest.y-4.6)/1.8,2.));
        skinShine=mix(.56-.13*oil-.18*(fine.r-.6),.36,one.g)+.12*two.r*uScalp;`}
        diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(skinShine,.2,1.);')
      .replace('#include <normal_fragment_maps>', 'normal=bumped(-vViewPosition,normal,skinH,.00025);')
      .replace('#include <aomap_fragment>', shaded('vec3(.55,.75,.82)', 0.18));
  };
  return m;
}

// ---------------------------------------------------------------- hair
const STRAND = `
void RE_Hair(${LIGHT}){
  vec3 L=directLight.direction,V=geometryViewDir,N=geometryNormal,H=normalize(L+V),t1=normalize(hairT+N*(-.10+hairR*.16)),t2=normalize(hairT+N*(.16+hairR*.22));
  float wrap=saturate((dot(N,L)+.45)/1.45),tl=dot(hairT,L),h1=dot(t1,H),h2=dot(t2,H),lit=wrap*wrap*hairS;
  reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*RECIPROCAL_PI*lit*mix(.55,1.,sqrt(max(0.,1.-tl*tl)));
  reflectedLight.directSpecular+=directLight.color*lit*(.050*pow(max(0.,1.-h1*h1),70.)+(material.diffuseColor*1.1+.004)*.55*pow(max(0.,1.-h2*h2),14.));
  // light that passes through the thin edge towards the camera
  reflectedLight.directSpecular+=directLight.color*material.diffuseColor*.35*hairS*pow(saturate(-dot(L,V)),3.)*hairTip;
}
#undef RE_Direct
#define RE_Direct RE_Hair
`;
const UNDER_CAP = 'if(uCap>.5&&vHair.y>2.7+.2*vHair.z) discard;';
function hairMaterial(k: Kit, colour: T.Color, cap = false, thin = false) {
  const m = new T.MeshPhysicalMaterial({ color: colour, roughness: 0.62, side: T.DoubleSide, ...(thin ? { transparent: true, depthWrite: false, alphaTest: 0.02 } : { alphaTest: 0.3, alphaToCoverage: true }) });
  const uniforms = { uStrand: { value: k.strands }, uCap: { value: cap ? 1 : 0 } };
  m.customProgramCacheKey = () => (thin ? 'people-brow' : 'people-hair');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'attribute vec4 dir,data;varying vec4 vData;varying vec3 vDir,vHair;varying float vShade;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvData=data;vDir=normalMatrix*dir.xyz;vShade=dir.w;vHair=position;');
    s.fragmentShader = 'uniform sampler2D uStrand;uniform float uCap;varying vec4 vData;varying vec3 vDir,vHair;varying float vShade;vec3 hairT;float hairR,hairS,hairTip;\n' + s.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + STRAND)
      .replace('#include <color_fragment>', `
        ${UNDER_CAP}
        vec3 st=texture2D(uStrand,vec2(vData.x,vData.y*.985+.005)).rgb;
        // small mips thin the strands out, so give the coverage back
        float far=clamp(log2(max(fwidth(vData.x)*1024.,fwidth(vData.y)*512.)),0.,4.); diffuseColor.a=clamp(st.r*(1.+far*.22),0.,1.)${thin ? '*smoothstep(0.,.12,vData.y+.03)' : ''};
        hairT=normalize(vDir); hairR=st.g*2.-1.+(vData.z-.5)*.8; hairS=clamp(vShade*1.05,.06,1.)*mix(.55,1.,smoothstep(0.,.35,vData.y)); hairTip=smoothstep(.3,1.,vData.y);
        diffuseColor.rgb*=(.62+.62*st.g+.36*(vData.z-.5))*mix(.72,1.22,vData.y);`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=hairS*hairS; reflectedLight.indirectSpecular*=.10*hairS;');
  };
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide });
  depth.customProgramCacheKey = () => 'people-hair-depth';
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'attribute vec4 data;varying vec4 vData;varying vec3 vHair;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvData=data;vHair=position;');
    s.fragmentShader = 'uniform sampler2D uStrand;uniform float uCap;varying vec4 vData;varying vec3 vHair;\n' + s.fragmentShader.replace('void main() {', `void main() {\n${UNDER_CAP}\nif(texture2D(uStrand,vData.xy).r<.45) discard;`);
  };
  m.userData.depth = depth;
  return m;
}

// ---------------------------------------------------------------- eyes
let ball: T.BufferGeometry | undefined;
function eyeball() {
  if (ball) return ball;
  const g = new T.SphereGeometry(1.27, 40, 30).rotateX(Math.PI / 2), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setZ(i, p.getZ(i) + 0.13 * T.MathUtils.smoothstep(0.72 - Math.hypot(p.getX(i), p.getY(i)), 0, 0.6));
  g.computeVertexNormals();
  return (ball = g);
}
function eyeMaterial(look: Look, side: number, turn: T.Matrix3) {
  const m = new T.MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 0.5 });
  m.customProgramCacheKey = () => 'people-eye';
  m.onBeforeCompile = (s) => {
    s.uniforms.uIris = { value: lin(eyeColours[look.eyes].colour) };
    s.uniforms.uSide = { value: side };
    s.uniforms.uTurn = { value: turn };
    s.vertexShader = 'varying vec3 vEye,vSee;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye=position;vSee=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-position;');
    s.fragmentShader = 'varying vec3 vEye,vSee;uniform float uSide;uniform vec3 uIris;uniform mat3 uTurn;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec2 q=vEye.xy; float r=length(q); vec3 see=normalize(vSee);
      // the iris lies a little behind the clear front
      vec2 i=q-see.xy/max(.35,see.z)*.09*smoothstep(.75,.4,r); float ri=length(i),an=atan(i.y,i.x);
      float fib=.5+.25*sin(an*37.+sin(an*11.)*2.5+ri*9.)+.2*sin(an*83.+ri*17.);
      vec3 iris=uIris*(.55+.75*fib)*mix(1.5,.75,smoothstep(.18,.55,ri)); iris=mix(iris,uIris*1.9+vec3(.03,.02,0.),.35*smoothstep(.36,.22,ri)*fib); iris*=1.+.55*smoothstep(.1,-.5,i.y);
      iris*=1.-.82*smoothstep(.46,.60,ri); iris*=smoothstep(.19,.235,ri);
      vec3 white=mix(vec3(.62,.585,.56),vec3(.56,.36,.32),.55*smoothstep(.72,1.2,r)),c=mix(iris,white,vEye.z<0.?1.:smoothstep(.57,.645,ri));
      // the lids shade the ball
      vec3 at=uTurn*vEye; float x=at.x*uSide+3.15,t=clamp((x-1.72)/2.9,0.,1.),b=max(0.,4.*t*(1.-t)),hi=-.16+.30*t+.45*pow(b,.80)+.05*sin(t*6.283),lo=-.16+.30*t-.45*pow(b,.8)+.07*sin(t*6.283);
      diffuseColor.rgb=c*mix(.42,1.,smoothstep(-.02,.30,hi-at.y))*mix(.75,1.,smoothstep(-.02,.12,at.y-lo))*mix(.6,1.,smoothstep(0.,.18,t)*smoothstep(1.,.85,t));`);
  };
  return m;
}

// ---------------------------------------------------------------- suit
/** Second suit colour, so teams with similar paint still look different. */
const trims = ['#0c1424', '#f3f1ea', '#f2f5fa', '#1b1b20', '#17122a', '#14181d', '#f6eef2', '#14233a', '#ecdcae', '#15181f', '#1c2230'];
const bright = (hex: string) => { const [r, g, b] = hex.slice(1).match(/../g)!.map((x) => parseInt(x, 16)); return r * 0.3 + g * 0.59 + b * 0.11; };
const inkOn = (hex: string) => (bright(hex) > 140 ? '#11141a' : '#fafafa');
const backers = [['OSTERLYN', 'Veridian', 'KASTRA', 'Halden'], ['OSTERLYN', 'Morrow & Pike', 'TESSERA', 'Quillon'], ['OSTERLYN', 'Brightwater', 'NORVANE', 'Sable']];
const trimOf = (tier: number, team: number) => (tier === 0 ? kartTeams[team]?.trim : undefined) ?? trims[team];
const markOf = (tier: number, team: number) => ((tier === 0 ? kartTeams[team]?.mark : undefined) ?? teamName(tier, team)).toUpperCase();
function canvasMap(w: number, h: number, draw: (p: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 8;
  return t;
}
/** Suit prints in use, shared while the same person is rebuilt with a new look. */
const sheets = new Map<string, { map: T.CanvasTexture; used: number }>();
function sheet(who: Person) {
  const key = [who.tier, who.team, who.name, who.number].join('|'), s = sheets.get(key) ?? { map: canvasMap(2048, 2048, (p) => paintSuit(p, who)), used: 0 };
  s.used++;
  sheets.set(key, s);
  return { map: s.map, dispose: () => { if (!--s.used) { s.map.dispose(); sheets.delete(key); } } };
}
/** The cloth pattern: torso, two sleeves, two legs and the small parts. The torso and sleeves have 1400 dots to the metre. */
function paintSuit(p: CanvasRenderingContext2D, who: Person) {
  const paint = teamPaint(who.tier, who.team), trim = trimOf(who.tier, who.team), ink = inkOn(paint), other = inkOn(trim), kart = who.tier === 0 ? kartTeams[who.team] : undefined;
  const name = markOf(who.tier, who.team), marks = kart ? [kart.sponsor, kart.partner, 'OSTERLYN', kart.partner] : backers[who.team % 3], last = who.name.trim().split(' ').pop()!.toUpperCase(), line = '#f4f4f2';
  const write = (text: string, x: number, y: number, size: number, color: string, most: number, turn = 0, face = 'italic 800') => {
    p.save(); p.translate(x, y); p.rotate(turn); p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = color;
    p.font = `${face} ${size}px "Saira Variable", Arial`; p.fillText(text, 0, 0, most); p.restore();
  };
  const poly = (color: string, ...pts: number[]) => { p.fillStyle = color; p.beginPath(); for (let i = 0; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); p.fill(); };
  const box = (color: string, x: number, y: number, w: number, h: number) => { p.fillStyle = color; p.fillRect(x, y, w, h); };
  box(paint, 0, 0, 2048, 2048);
  // torso: 1400 round, front in the middle at 700, down from 1.54 m
  const Y = (m: number) => (1.54 - m) * 1400;
  for (const s of [-1, 1]) {
    const X = (v: number) => 700 + s * v;
    poly(line, X(352), 0, X(300), Y(1.36), X(246), Y(1.2), X(236), Y(0.88), X(470), Y(0.88), X(470), 0);
    poly(trim, X(364), 0, X(312), Y(1.36), X(258), Y(1.2), X(248), Y(0.88), X(458), Y(0.88), X(458), 0);
    box('rgba(0,0,0,.3)', X(204), 60, 2.5, Y(1.04)); box('rgba(255,255,255,.12)', X(204) + 4, 60, 1.5, Y(1.04));
  }
  poly(trim, 550, 0, 850, 0, 760, Y(1.47), 700, Y(1.452), 640, Y(1.47));
  box('rgba(0,0,0,.42)', 697, 0, 6, Y(1.02)); box('rgba(255,255,255,.12)', 684, 0, 2, Y(1.02)); box('rgba(255,255,255,.12)', 714, 0, 2, Y(1.02));
  write(name, 700, Y(1.325), 92, ink, 460);
  write(marks[0], 700, Y(1.268), 46, ink, 330, 0, '700');
  write(marks[1], 592, Y(1.392), 34, ink, 170, 0, '600'); write(marks[2], 812, Y(1.392), 32, ink, 170, 0, '800');
  write(marks[3], 596, Y(1.215), 34, ink, 180, 0, '600'); write(marks[1], 806, Y(1.215), 30, ink, 180, 0, '600');
  // name and number above the belt
  write(last, 810, Y(1.108), 34, ink, 190); write(String(who.number), 590, Y(1.108), 62, ink, 120, 0, 'italic 900'); box(trim, 738, Y(1.085), 144, 5);
  // back
  for (const x of [0, 1400]) { write(name, x, Y(1.36), 84, ink, 420); write(String(who.number), x, Y(1.25), 170, ink, 300, 0, 'italic 900'); write(last, x, Y(1.145), 58, ink, 360); }
  // sleeves: 590 round with the outside in the middle, 812 from shoulder to cuff
  [0, 640].forEach((x, side) => {
    const y = 940, mid = x + 295, turn = side ? Math.PI / 2 : -Math.PI / 2;
    box(line, mid - 78, y, 156, 310); box(trim, mid - 66, y, 132, 298);
    box(line, x - 25, y + 548, 640, 160); box(trim, x - 25, y + 560, 640, 136);
    write(marks[0], mid, y + 170, 56, other, 240, turn, '800');
    for (const a of [-295, -147, 0, 147, 295]) write(name, mid + a, y + 628, 42, other, 126, turn);
    write(marks[2], mid - 150, y + 250, 40, ink, 220, turn, '800'); write(marks[1], mid + 150, y + 250, 40, ink, 220, turn, '600');
    box(trim, x - 25, y + 770, 640, 60);
  });
  // legs: 340 round with the outside in the middle
  for (const x of [1280, 1664]) {
    box(line, x + 118, 925, 104, 700); box(trim, x + 125, 925, 90, 700);
    write(name, x + 170, 1130, 48, other, 260, Math.PI / 2); write(marks[0], x + 62, 1140, 30, ink, 200, Math.PI / 2, '800');
  }
  // belt, collar, flap, shoulder straps, cuffs
  box(trim, 1462, 0, 586, 270); box('rgba(0,0,0,.28)', 1462, 0, 586, 6); box('rgba(0,0,0,.28)', 1462, 54, 586, 6);
  box('#b9bcc2', 1722, 12, 36, 36); box(trim, 1730, 20, 20, 20);
  box(paint, 1470, 150, 260, 100); write(name, 1600, 200, 44, ink, 190);
  box(line, 1760, 150, 100, 100); box(paint, 1766, 156, 88, 88);
}
function cloth(k: Kit, map: T.Texture, paint: string) {
  const m = new T.MeshPhysicalMaterial({ map, roughness: 0.78, sheen: 0.4, sheenRoughness: 0.5, sheenColor: lin(paint).lerp(new T.Color(1, 1, 1), 0.3), specularIntensity: 0.6 });
  m.customProgramCacheKey = () => 'people-suit';
  m.onBeforeCompile = (s) => {
    s.uniforms.uDetail = { value: k.detail };
    s.vertexShader = 'attribute vec4 ao;varying vec4 vAo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao;');
    s.fragmentShader = `varying vec4 vAo;uniform sampler2D uDetail;float weave;${BUMP}\n` + s.fragmentShader
      .replace('#include <color_fragment>', 'weave=mix(.5,texture2D(uDetail,vMapUv*42.).b,1.-smoothstep(.3,1.2,fwidth(vMapUv.x)*2688.)); diffuseColor.rgb*=.86+.28*weave;')
      .replace('#include <normal_fragment_maps>', 'normal=bumped(-vViewPosition,normal,weave,.00035);')
      .replace('#include <aomap_fragment>', shaded('vec3(1.15)'));
  };
  return m;
}
/** Boots and gloves. Everything below 2 cm is sole. */
function plain(color: string, roughness: number) {
  const m = new T.MeshPhysicalMaterial({ color, roughness });
  m.customProgramCacheKey = () => 'people-plain';
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec4 ao;varying vec4 vAo;varying float vHigh;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao;vHigh=position.y;');
    s.fragmentShader = 'varying vec4 vAo;varying float vHigh;\n' + s.fragmentShader.replace('#include <color_fragment>', 'if(vHigh<.021) diffuseColor.rgb=vec3(.012);').replace('#include <aomap_fragment>', shaded('vec3(1.)'));
  };
  return m;
}

// ---------------------------------------------------------------- worn on the head
function capArt({ tier, team }: Person) {
  const paint = teamPaint(tier, team), trim = trimOf(tier, team), dark = bright(trim) < bright(paint);
  const [crown, brim] = dark ? [trim, paint] : [paint, trim];
  const map = canvasMap(1024, 512, (p) => {
    p.fillStyle = crown; p.fillRect(0, 0, 1024, 512);
    p.textAlign = 'center'; p.fillStyle = inkOn(crown);
    p.font = 'italic 900 92px "Saira Variable", Arial'; p.fillText(markOf(tier, team), 512, 268, 330);
    p.font = '700 40px "Saira Variable", Arial'; p.fillText('RACING', 512, 318, 200);
  });
  return { map, brim };
}
/** Shell and cap: a print, a second colour for the brim, and dark insides. */
function printed(map: T.Texture, second: string, params: T.MeshPhysicalMaterialParameters, cap: boolean) {
  const m = new T.MeshPhysicalMaterial({ map, ...params });
  m.customProgramCacheKey = () => (cap ? 'people-cap' : 'people-shell');
  m.onBeforeCompile = (s) => {
    s.uniforms.uSecond = { value: lin(second) };
    s.vertexShader = 'attribute vec4 ao;varying vec4 vAo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvAo=ao;${cap ? '' : 'vMapUv.x/=.8;'}`);
    s.fragmentShader = 'varying vec4 vAo;uniform vec3 uSecond;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `diffuseColor.rgb=mix(texture2D(map,${cap ? 'vAo.z>.3?vMapUv:vec2(.02)' : 'vMapUv'}).rgb,uSecond,smoothstep(.4,.6,vAo.y));`)
      .replace('#include <aomap_fragment>', shaded('vec3(1.)'));
  };
  return m;
}

// ---------------------------------------------------------------- the whole person
/** Where the pupils are, and the point the head turns on, in head centimetres. */
const HEAD = new T.Vector3(0, 1.655, -0.008), NECK = new T.Vector3(0, -13, -1);
/** Turn of the head for each pose: down, to his left, tilt. */
const nods: Record<Pose, [number, number, number]> = { Stand: [0, 0, 0], Arms: [-0.01, 0, 0.03], Hips: [0, 0, -0.02], Chin: [0.03, 0, 0.05], Fist: [-0.05, 0, 0], Trophy: [-0.08, 0, 0] };
const SIZE = 0.0104;
type Gaze = { head: T.Object3D; nod: [number, number, number]; eyes: { ball: T.Object3D; turn: T.Matrix3 }[] };
function turn(head: T.Object3D, yaw: number, pitch: number, nod: Gaze['nod']) {
  head.rotation.set(nod[0] - pitch, nod[1] + yaw, nod[2], 'YXZ');
  head.position.copy(NECK).applyEuler(head.rotation).sub(NECK).multiplyScalar(-SIZE).add(HEAD);
}
const aim = new T.Vector3(), spun = new T.Matrix4(), limit = (v: number, most: number) => Math.max(-most, Math.min(most, v));
/** Turn the head part of the way to a point in the world and the eyes the rest. */
export function lookTo(person: T.Object3D, point: T.Vector3) {
  const g = person.userData.gaze as Gaze | undefined;
  if (!g) return;
  person.updateWorldMatrix(true, false);
  person.worldToLocal(aim.copy(point)).sub(HEAD);
  const yaw = Math.atan2(aim.x, aim.z), pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z)), a = limit(yaw * 0.62, 0.4), b = limit(pitch * 0.4, 0.12);
  turn(g.head, a, b, g.nod);
  for (const { ball, turn: t } of g.eyes) {
    ball.rotation.set(-limit(pitch - b + g.nod[0], 0.16), limit(yaw - a - g.nod[1], 0.3), 0, 'YXZ');
    t.setFromMatrix4(spun.makeRotationFromEuler(ball.rotation));
  }
}
/** A driver in team kit, 1.8 m tall, facing +z. Loaded geometry is shared; dropFigure frees the rest. */
export async function figure(who: Person, pose: Pose = 'Stand'): Promise<T.Group> {
  const k = await loadPeople(), { look } = who, out = new T.Group(), head = new T.Group(), own: { dispose(): void }[] = [];
  const put = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, cast = true) => {
    const o = new T.Mesh(g, m);
    o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false;
    to.add(o);
    own.push(m);
    return o;
  };
  const art = sheet(who), suit = cloth(k, art.map, teamPaint(who.tier, who.team)), helmeted = look.headwear === 2;
  own.push(art);
  for (const name of [pose, 'Legs', 'Trim']) put(out, k.mesh[name], suit);
  put(out, k.mesh[pose + 'Hands'], helmeted ? plain(gloveColours[look.gloves].colour || teamPaint(who.tier, who.team), 0.72) : skinMaterial(k, look, true));
  put(out, k.mesh.Boots, plain('#17191e', 0.5));
  head.scale.setScalar(SIZE);
  const eyes: { ball: T.Object3D; turn: T.Matrix3 }[] = [];
  // a helmet keeps its side to the camera
  if (!helmeted) out.userData.gaze = { head, nod: nods[pose], eyes } satisfies Gaze;
  turn(head, 0, 0, nods[pose]);
  put(head, headOf(k, look.face), skinMaterial(k, look));
  if (helmeted) {
    const map = canvasMap(W * 1.25, H * 1.25, (p) => { p.scale(1.25, 1.25); paintHelmet(p, look, who.tier, who.team, 1.25); });
    map.wrapS = T.RepeatWrapping;
    own.push(map);
    put(head, k.mesh.Shell, printed(map, '#0c0d10', { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }, false)).scale.setScalar(100);
    put(head, k.mesh.Visor, new T.MeshPhysicalMaterial({ color: lin(visors[look.visor].colour).multiplyScalar(0.42), roughness: 0.09, metalness: 0.85, clearcoat: 1, clearcoatRoughness: 0.03 })).scale.setScalar(100);
  } else {
    const at = [0, 0, 0], colour = lin(hairColours[look.hairColour].colour), capped = look.headwear === 1;
    for (const s of [-1, 1]) {
      shape(faces[look.face], s * 3.15, 0, 8.2, at);
      const turned = new T.Matrix3(), ball = put(head, eyeball(), eyeMaterial(look, s, turned), false);
      ball.position.set(at[0], at[1], at[2] - 1.2);
      eyes.push({ ball, turn: turned });
    }
    const strands = [k.hair[HAIR[look.hair]]].filter(Boolean), beard = k.hair[BEARD[look.beard]];
    const grow = (sets: Strands[], m: T.Material, cast: boolean) => {
      const g = ribbons(sets, look.face);
      own.push(g, m.userData.depth);
      put(head, g, m, cast).customDepthMaterial = m.userData.depth;
    };
    if (strands.length) grow(strands, hairMaterial(k, colour, capped), true);
    if (beard) grow([beard], hairMaterial(k, colour.clone().multiplyScalar(0.8), false, true), false);
    grow([k.hair['brow' + look.brows]], hairMaterial(k, colour.clone().multiplyScalar(look.hairColour > 3 ? 0.55 : 0.8), false, true), false);
    grow([k.hair.lashes], hairMaterial(k, new T.Color(0.035, 0.022, 0.016), false, true), false);
    if (capped) {
      const { map, brim } = capArt(who);
      own.push(map);
      put(head, k.mesh.Cap, printed(map, brim, { roughness: 0.85, sheen: 0.4, sheenRoughness: 0.5 }, true)).scale.setScalar(100);
    }
  }
  out.add(head);
  out.userData.drop = () => own.forEach((o) => o.dispose());
  return out;
}
export function dropFigure(g: T.Object3D) {
  g.traverse((o) => { o.userData.drop?.(); delete o.userData.drop; });
}
