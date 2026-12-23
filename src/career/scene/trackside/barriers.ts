import * as T from 'three';
import type { Road } from '../../road';
import type { Ground } from '../ground';
import { sign } from '../kit';
import type { Art } from './art';

/** What stands at the edge: rail or wall, energy-absorbing blocks, a tyre wall with a belt. */
const PLAIN = 0, BLOCKS = 1, TYRES = 2;
export type Edge = { soft: [Uint8Array, Uint8Array]; fenced: Uint8Array; heavy: { from: number; to: number; side: number }[] };

export function barriers(rd: Road, land: Ground, art: Art, night: boolean, kerb: number[], edge: Edge, open: (s: number, side: number) => boolean, random: () => number) {
  const n = rd.n, kart = rd.kart, high = kart ? 0.78 : rd.street ? 1.12 : 1.05, group = new T.Group();
  const panel = kart ? 5 : 8.6;

  // boards run on for a hundred metres and more with one partner, whole panels only
  const ads = [-1, 1].map((side) => {
    const at = new Float32Array(n).fill(-1), brand = new Float32Array(n).fill(-1);
    let i = 0, turn = side < 0 ? 0 : Math.floor(random() * art.count);
    while (i < n) {
      const main = !kart && (i * rd.step < 90 || i * rd.step > rd.L - 110);
      const show = main || random() < (kart ? 0.42 : rd.street ? 0.8 : 0.72);
      const panels = Math.round((kart ? 4 : main ? 5 : 9) + random() * (kart ? 5 : 8)), len = Math.max(2, Math.min(n - i, Math.round((panels * panel) / rd.step)));
      const cell = random() < 0.13 ? 30 + (turn & 1) : turn % art.count, unit = Math.max(1, Math.round((len * rd.step) / panel)) / len;
      if (show) for (let k = 0; k < len; k++) { at[i + k] = side > 0 ? 400 - k * unit : k * unit; brand[i + k] = cell; }
      if (show) turn++;
      i += show ? len : Math.max(2, Math.round((random() * 50 + 14) / rd.step));
    }
    return { at, brand, unit: (k: number) => (brand[k] < 0 ? 0 : (k + 1 < n && brand[k + 1] === brand[k] ? at[k + 1] - at[k] : k && brand[k - 1] === brand[k] ? at[k] - at[k - 1] : 0)) };
  });

  const mat = new T.MeshStandardMaterial({ roughness: 0.6, side: T.DoubleSide });
  mat.name = 'barrier';
  const paints = [kerb[0], kerb[1], kerb[2] ?? kerb[0]].map((c) => new T.Color(c));
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tBoards: { value: art.boards }, tCement: { value: land.cement }, kerbA: { value: paints[0] }, kerbB: { value: paints[1] }, kerbC: { value: paints[2] } });
    sh.vertexShader = 'attribute vec4 rail; attribute vec2 ad; varying vec4 vRail; varying vec2 vAd;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRail=rail;vAd=ad;');
    sh.fragmentShader = 'varying vec4 vRail; varying vec2 vAd; uniform sampler2D tBoards,tCement; uniform vec3 kerbA,kerbB,kerbC; float shine; vec3 lit0;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float s=vRail.x,y=vRail.y,soft=vRail.z,face=vRail.w; float grime=texture2D(tCement,vec2(s*.23,y*.5)).r;
        vec3 concrete=vec3(.5,.51,.5)*(.62+.6*grime); shine=.85; lit0=vec3(0.);
        float joint=smoothstep(.0,.03,abs(fract(s/4.)-.5)*4.);
        vec3 c=concrete*(.55+.45*joint);
        ${rd.street ? '' : `
        // three rails on posts
        float wave=.5+.5*cos(y*${kart ? '16.1' : '18.8'}); vec3 steel=vec3(.52,.54,.56)*(.4+.7*wave)*(.8+.3*grime);
        steel*=mix(.3,1.,smoothstep(.015,.07,abs(fract(s/2.)-.5)));
        steel*=1.-.35*(1.-smoothstep(.0,.014,abs(fract(s/4.+.07)-.5)));
        float back=step(1.5,face); c=mix(steel,c,step(face,.5)); shine=mix(.4,.85,step(face,.5));
        c=mix(c,vec3(.2,.21,.22),back);`}
        float q=clamp(y/${high.toFixed(2)},0.,1.); if(y>${(high + 0.02).toFixed(2)})q=clamp((y-1.18)/1.1,0.,1.);
        float brand=floor(vAd.y+.5); float show=step(-.5,vAd.y)*step(.5,face)*step(face,1.5)*step(.06,q)*step(q,.975)*(1.-step(.5,soft));
        vec2 cell=vec2(mod(brand,2.),15.-floor(brand*.5));
        vec2 uv=(cell+vec2(clamp(fract(vAd.x),.004,.996),clamp((q-.07)/.9,.03,.97)))*vec2(.5,.0625);
        vec2 dx=dFdx(vec2(vAd.x,q))*vec2(.5,.0625),dy=dFdy(vec2(vAd.x,q))*vec2(.5,.0625);
        vec3 board=textureGrad(tBoards,uv,dx,dy).rgb;
        c=mix(c,board*(.74+.22*grime),show); shine=mix(shine,.5,show); lit0=board*show;
        // blocks: 1.5 m long, strapped together. tyres: stacks behind a coloured belt
        float unit=${kart ? '.9' : '1.5'}, bi=floor(s/unit), bx=abs(fract(s/unit)-.5)*2., three=mod(floor(bi/2.),3.);
        vec3 blocks=(three<.5?kerbA:three<1.5?vec3(.78):kerbC)*(1.-.72*smoothstep(.88,1.,bx))*(.8+.3*grime);
        blocks*=1.-.45*smoothstep(.03,.0,abs(q-.5)-.012);
        float ti=abs(fract(s/.62)-.5)*2.; float belt=smoothstep(.40,.43,q)*step(q,.93);
        vec3 tyre=vec3(.035)*(1.-.75*pow(ti,4.))*(.6+.5*abs(sin(y*15.)))*1.6;
        vec3 strap=(mod(floor(s/3.),2.)<.5?kerbA:vec3(.74))*(.74+.3*grime)*(1.-.25*pow(ti,6.));
        vec3 stack=mix(tyre,strap,belt);
        c=mix(c,mix(blocks,stack,step(1.5,soft)),step(.5,soft)*step(.5,face)); shine=mix(shine,.72,step(.5,soft));
        c*=.5+.5*smoothstep(-.05,.35,y);
        diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=shine;')
      .replace('#include <emissivemap_fragment>', night ? 'totalEmissiveRadiance+=lit0*.32;' : '');
  };

  const mesh = sign(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = '#a2a8ad'; c.lineWidth = 4; for (const v of [0, 32, 64, 96, 128]) { c.beginPath(); c.moveTo(v, 0); c.lineTo(v, 128); c.moveTo(0, v); c.lineTo(128, v); c.stroke(); } }, 4);
  mesh.wrapS = mesh.wrapT = T.RepeatWrapping;
  const wire = new T.MeshStandardMaterial({ map: mesh, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide, roughness: 0.7 });
  wire.name = 'fence';
  const block = Math.max(24, Math.round(240 / rd.step));
  // hoardings behind the soft barriers of the big stops, on the outside only
  const tall = [new Uint8Array(n), new Uint8Array(n)];
  if (!kart) for (const z of edge.heavy) for (let s = z.from; s <= z.to; s += rd.step) { const i = rd.index(s); if (!rd.inPits(s)) tall[z.side < 0 ? 0 : 1][i] = 1; }

  for (const side of [-1, 1]) for (let from = 0; from < n; from += block) {
    const j0 = side < 0 ? 0 : 1, run = ads[j0];
    const pos: number[] = [], rail: number[] = [], ad: number[] = [], index: number[] = [], net: number[] = [], uv: number[] = [];
    for (let r = 0; r < Math.min(block, n - from); r++) {
      const i = from + r, j = (i + 1) % n, s = i * rd.step;
      if (open(s, side) || open(s + rd.step, side)) continue;
      const at = (k: number, t: number, y: number) => { const p = rd.path[k], a = rd.yaw[k], d = side * (rd.wall[j0][k] + t); return [p.x - Math.sin(a) * d, p.y + y, p.z + Math.cos(a) * d]; };
      const soft = edge.soft[j0][i], thick = soft ? (kart ? 0.6 : 1) : 0.4;
      const u0 = side > 0 ? rd.L * 2 - s : s, u1 = side > 0 ? u0 - rd.step : s + rd.step;
      const quad = (t0: number, y0: number, t1: number, y1: number, face: number, kind: number) => {
        const k = pos.length / 3, a0 = run.at[i], a1 = a0 + run.unit(i), b = run.brand[i];
        pos.push(...at(i, t0, y0), ...at(j, t0, y0), ...at(j, t1, y1), ...at(i, t1, y1));
        rail.push(u0, y0, kind, face, u1, y0, kind, face, u1, y1, kind, face, u0, y1, kind, face);
        ad.push(a0, b, a1, b, a1, b, a0, b);
        index.push(k, k + 1, k + 2, k, k + 2, k + 3);
      };
      quad(0, -0.2, 0, high, 1, soft); quad(0, high, thick, high, 0, 0); quad(thick, high, thick, -0.6, 2, 0);
      if (tall[j0][i] && run.brand[i] >= 0) { quad(thick + 0.1, 1.14, thick + 0.1, 2.32, 1, 0); quad(thick + 0.16, 1.1, thick + 0.16, 2.32, 2, 0); }
      if (edge.fenced[i] || rd.street) {
        const t = thick + 0.02, u = s * 2.2, v = (s + rd.step) * 2.2;
        for (const [ta, ya, tb, yb, va, vb] of [[t, high, t, 3.9, 0, 6], [t, 3.9, t - 0.7, 4.5, 6, 8]]) {
          net.push(...at(i, ta, ya), ...at(j, ta, ya), ...at(j, tb, yb), ...at(i, ta, ya), ...at(j, tb, yb), ...at(i, tb, yb));
          uv.push(u, va, v, va, v, vb, u, va, v, vb, u, vb);
        }
      }
    }
    if (!pos.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('rail', new T.Float32BufferAttribute(rail, 4)); g.setAttribute('ad', new T.Float32BufferAttribute(ad, 2));
    g.setIndex(index); g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; group.add(m);
    if (net.length) {
      const f = new T.BufferGeometry();
      f.setAttribute('position', new T.Float32BufferAttribute(net, 3)); f.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); f.computeVertexNormals();
      const q = new T.Mesh(f, wire); q.renderOrder = 2; group.add(q);
    }
  }
  return { group, mesh, high, thick: (s: number, side: number) => (edge.soft[side < 0 ? 0 : 1][rd.index(s)] ? (kart ? 0.6 : 1) : 0.4) };
}
export { BLOCKS, PLAIN, TYRES };
