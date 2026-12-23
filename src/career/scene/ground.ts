import * as T from 'three';
import type { Road } from '../road';
import { wrap } from '../road';
import type { Look } from './looks';
import { paintOf } from './trackside/partners';

/*
 * The course and the land it sits in. A ribbon carries road, kerbs, runoff and a skirt under the barrier; a height
 * field meets it there and rolls away into hills. Both read the elevation of the course.
 */

const hash = (x: number, z: number) => {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
export function noise2(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
export const fbm = (x: number, z: number) => noise2(x, z) * 0.55 + noise2(x * 2.1 + 7, z * 2.1 + 3) * 0.28 + noise2(x * 4.3, z * 4.3 + 11) * 0.17;

/** Distances and heights of the course from anywhere on the map. */
export class Near {
  private cells = new Map<number, number[]>();
  private size = 40;
  constructor(private road: Road, readonly every = Math.max(1, Math.round(9 / road.step))) {
    for (let i = 0; i < road.n; i += every) {
      const p = road.path[i], k = this.key(Math.floor(p.x / this.size), Math.floor(p.z / this.size));
      (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(i);
    }
  }
  private key(i: number, j: number) { return (i + 2000) * 5000 + j + 2000; }
  each(x: number, z: number, reach: number, f: (i: number, d: number) => void) {
    const a = Math.floor((x - reach) / this.size), b = Math.floor((x + reach) / this.size);
    const c = Math.floor((z - reach) / this.size), d = Math.floor((z + reach) / this.size);
    for (let i = a; i <= b; i++)
      for (let j = c; j <= d; j++) {
        const list = this.cells.get(this.key(i, j));
        if (!list) continue;
        for (const n of list) {
          const p = this.road.path[n], dist = Math.hypot(p.x - x, p.z - z);
          if (dist < reach) f(n, dist);
        }
      }
  }
  /** Free distance beyond the nearest barrier, up to `reach`. Negative inside the course. */
  clear(x: number, z: number, reach = 60) {
    let best = reach;
    const rd = this.road, slack = this.every * rd.step * 0.5;
    this.each(x, z, reach + 30, (i, d) => {
      const p = rd.path[i], a = rd.yaw[i], t = -(x - p.x) * Math.sin(a) + (z - p.z) * Math.cos(a);
      const free = d - slack * (1 - Math.abs(t) / Math.max(1, d)) - rd.wall[t < 0 ? 0 : 1][i];
      if (free < best) best = free;
    });
    return best;
  }
}

/** Paved width beside the road before and after the pit lane, where cars leave and join. */
export function apron(rd: Road, s: number) {
  const d = wrap(s, rd.L), long = rd.kart ? 0.45 : 1, before = rd.L - rd.pitIn - d, after = d - rd.pitOut;
  if (before <= 0 || after <= 0) return 0;
  return Math.max(4.3 * T.MathUtils.smoothstep(-before, -165 * long, -95 * long), 4.3 * (1 - T.MathUtils.smoothstep(after, 30 * long, 95 * long)));
}
/** Height of the ribbon beside the road, relative to the course: the same planes the mesh is made of. */
export function shoulder(rd: Road, s: number, t: number) {
  const free = rd.sample(rd.wall[t < 0 ? 0 : 1], s) - rd.w, out = Math.abs(t) - rd.w, flat = rd.street || rd.trap === 2 || (t > 0 && rd.inPits(s));
  if (out <= 0) return 0;
  const drop = (o: number) => (flat ? 0.012 : Math.min(0.16, 0.012 + (o - 1) * 0.02)), mid = 1 + (free - 1) / 2;
  if (out < 0.98) return -0.012 * (out / 0.98);
  return out < mid ? -T.MathUtils.mapLinear(out, 0.98, mid, 0.012, drop(mid)) : -T.MathUtils.mapLinear(Math.min(out, free), mid, free, drop(mid), drop(free));
}

const loader = new T.TextureLoader();
export async function tile(path: string, color = true, aniso = 8) {
  const t = await loader.loadAsync('./assets/ph/' + path + '.webp');
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}

export async function ground(road: Road, look: Look, wet: boolean, ideal: ArrayLike<number>) {
  const [asphalt, normal, grass, dry, dirt, gravel, cement] = await Promise.all([
    tile('asphalt_track/asphalt_track_diff_2k', true, 12),
    tile('asphalt_track/asphalt_track_nor_gl_2k', false, 8),
    tile('leafy_grass/leafy_grass_diff_2k'),
    tile('sparse_grass/sparse_grass_diff_1k'),
    tile('dirt/dirt_diff_1k'),
    tile('gravel_road/gravel_road_diff_1k'),
    tile('concrete_wall_006/concrete_wall_006_diff_1k'),
  ]);
  const group = new T.Group(), n = road.n, w = road.w, near = new Near(road);
  const paint = paintOf(road.id, look.kerb, road.kart), bands = paint.runoff ?? [0, 0];
  const textures = [asphalt, normal, grass, dry, dirt, gravel, cement];

  // ------------------------------------------------------------------ where kerbs and traps are
  const kerb: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  const trap: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  const brake = new Float32Array(n);
  const span = Math.round((road.kart ? 9 : 26) / road.step), room = w - (road.kart ? 0.62 : 1.05);
  for (let i = 0; i < n; i++) {
    let turn = 0, sign = 0;
    for (let k = -span; k <= span; k++) {
      const c = road.lineCurve[wrap(i + k, n)];
      if (Math.abs(c) > Math.abs(turn)) { turn = c; sign = Math.sign(road.curve[wrap(i + k, n)]); }
    }
    for (const j of [0, 1]) {
      const side = j ? 1 : -1;
      const touches = (road.line[i] * side) / room > 0.8 && Math.abs(turn) > (road.kart ? 0.014 : 0.0045);
      kerb[j][i] = touches ? 1 : 0;
      trap[j][i] = sign === -side && Math.abs(turn) > 0.004 ? 1 : 0;
    }
    brake[i] = T.MathUtils.clamp(((ideal[i] - ideal[(i + 1) % n]) / road.step) * 2.2, 0, 1);
  }
  const spread = (a: Float32Array, grow: number, blur: number) => {
    let b = a.map((_, i) => { let m = 0; for (let k = -grow; k <= grow; k++) m = Math.max(m, a[wrap(i + k, n)]); return m; });
    for (let k = 0; k < blur; k++) b = b.map((v, i) => v * 0.5 + (b[wrap(i - 1, n)] + b[(i + 1) % n]) * 0.25);
    return b;
  };
  for (const j of [0, 1]) {
    kerb[j] = spread(kerb[j], Math.round(5 / road.step), 1);
    trap[j] = spread(trap[j], Math.round(16 / road.step), 7);
  }

  // ------------------------------------------------------------------ height of the land
  const xs = road.path.map((p) => p.x), zs = road.path.map((p) => p.z);
  const margin = road.kart ? 330 : 620, cell = road.kart ? 5 : 8;
  const x0 = Math.min(...xs) - margin, z0 = Math.min(...zs) - margin;
  const nx = Math.ceil((Math.max(...xs) + margin - x0) / cell) + 1, nz = Math.ceil((Math.max(...zs) + margin - z0) / cell) + 1;
  const height = new Float32Array(nx * nz);
  const low = Math.min(...road.path.map((p) => p.y)), reach = 130;
  const wild = (x: number, z: number) => low - 1.5 + (fbm(x / 330 + 9.3, z / 330 - 4.1) - 0.32) * look.hills * 1.7;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * cell, z = z0 + j * cell;
      let sum = 0, weight = 0, free = reach, lid = Infinity;
      near.each(x, z, reach, (k, d) => {
        const p = road.path[k], a = road.yaw[k], t = -(x - p.x) * Math.sin(a) + (z - p.z) * Math.cos(a);
        const f = d - road.wall[t < 0 ? 0 : 1][k], q = 1 / (d * d + 30) ** 2;
        sum += p.y * q; weight += q;
        if (f < free) free = f;
        // stay under the ribbon and its skirt
        if (f < 9) lid = Math.min(lid, p.y - (f < 1.5 + cell ? 0.75 : 0.35));
      });
      let h = wild(x, z);
      if (weight) {
        const rim = sum / weight - 0.35 + Math.max(0, free) * 0.012 * (fbm(x / 60, z / 60) - 0.3) * Math.min(6, look.hills);
        h = T.MathUtils.lerp(rim, h, T.MathUtils.smoothstep(free, 12, reach * 0.9));
      }
      height[j * nx + i] = Math.min(h, lid);
    }
  const heightAt = (x: number, z: number) => {
    const gx = T.MathUtils.clamp((x - x0) / cell, 0, nx - 1.001), gz = T.MathUtils.clamp((z - z0) / cell, 0, nz - 1.001);
    const i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, k = j * nx + i;
    return (height[k] * (1 - u) + height[k + 1] * u) * (1 - v) + (height[k + nx] * (1 - u) + height[k + nx + 1] * u) * v;
  };

  // Where the ground beside the course falls away, as between two levels of a hillside street, the road needs a
  // retaining wall. Nothing is built across another part of the course that passes underneath.
  const drop: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  for (const j of [0, 1]) for (let i = 0; i < n; i++) {
    const p = road.path[i], a = road.yaw[i], side = j ? 1 : -1, wall = road.wall[j][i];
    const spot = (t: number) => [p.x - Math.sin(a) * t * side, p.z + Math.cos(a) * t * side] as const;
    const depth = Math.max(...[0.9, 3, 6, 9].map((o) => p.y - heightAt(...spot(wall + o))));
    if (depth < 3) continue;
    let under = false;
    const [x, z] = spot(wall + 0.8);
    near.each(x, z, 40, (k, d) => {
      const f = d - road.wall[0][k], g = d - road.wall[1][k];
      if (Math.min(f, g) < 0.4 && p.y - road.path[k].y > 3) under = true;
    });
    if (!under) drop[j][i] = depth;
  }
  for (const j of [0, 1]) drop[j] = drop[j].map((v, i) => Math.max(v, Math.min(drop[j][wrap(i - 1, n)], drop[j][(i + 1) % n])));

  // ------------------------------------------------------------------ ribbon
  const cols = 15;
  const block = Math.max(24, Math.round(210 / road.step));
  const roadMat = ribbonMaterial();
  const line = (i: number) => road.line[i];
  for (let from = 0; from < n; from += block) {
    const rows = Math.min(block, n - from) + 1;
    const pos = new Float32Array(rows * cols * 3), route = new Float32Array(rows * cols * 4), sides = new Float32Array(rows * cols * 4);
    const index: number[] = [];
    for (let r = 0; r < rows; r++) {
      const raw = from + r, i = raw % n, a = road.yaw[i], p = road.path[i], sin = Math.sin(a), cos = Math.cos(a);
      const L = road.wall[0][i], R = road.wall[1][i];
      const cutL = drop[0][i] > 0, cutR = drop[1][i] > 0;
      const ts = [-(L + (cutL ? 0.72 : 9)), -(L + 0.7), -L, -(w + 1 + (L - w - 1) * 0.5), -(w + 0.98), -(w + 0.55), -w, line(i) * 0.5, w,
        w + 0.55, w + 0.98, w + 1 + (R - w - 1) * 0.5, R, R + 0.7, R + (cutR ? 0.72 : 9)];
      ts.forEach((t, c) => {
        const j = t < 0 ? 0 : 1, out = Math.abs(t) - w, free = (j ? R : L) - w, pit = j === 1 && road.inPits(raw * road.step);
        let y = p.y;
        if (c === 5 || c === 9) y += 0.045 * kerb[j][i];
        else if (c === 4 || c === 10) y += kerb[j][i] * 0.03 - 0.012;
        else if (out > 1) y -= pit || road.street || road.trap === 2 ? 0.012 : Math.min(0.16, 0.012 + (out - 1) * 0.02);
        if (c === 1 || c === 13) y -= 0.05;
        if (c === 0 || c === 14) y -= (c ? cutR : cutL) ? 0.3 : 2.6;
        const k = r * cols + c;
        pos.set([p.x - sin * t, y, p.z + cos * t], k * 3);
        route.set([t, raw * road.step, line(i), kerb[j][i]], k * 4);
        sides.set([free, pit ? 0 : road.trap === 1 ? trap[j][i] : -trap[j][i], road.street || pit || road.trap === 2 ? 1 : 0, brake[i]], k * 4);
      });
      if (r) for (let c = 0; c < cols - 1; c++) {
        const k = r * cols + c, q = k - cols;
        index.push(q, q + 1, k, q + 1, k + 1, k);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('route', new T.BufferAttribute(route, 4));
    g.setAttribute('sides', new T.BufferAttribute(sides, 4));
    g.setIndex(index);
    g.computeVertexNormals();
    const m = new T.Mesh(g, roadMat);
    m.name = 'asphalt';
    m.receiveShadow = true;
    group.add(m);
  }

  {
    const pos: number[] = [], uv: number[] = [];
    for (const j of [0, 1]) for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      if (!drop[j][i] && !drop[j][k]) continue;
      const side = j ? 1 : -1, edge = [i, k].map((q) => {
        const p = road.path[q], a = road.yaw[q], t = (road.wall[j][q] + 0.71) * side;
        const x = p.x - Math.sin(a) * t, z = p.z + Math.cos(a) * t;
        return { x, z, top: p.y - 0.02, low: Math.min(p.y - 1, heightAt(x, z) - 1.5, p.y - drop[j][q] - 0.8) };
      });
      const [a, b] = edge, s0 = i * road.step, s1 = s0 + road.step;
      const quad = [[a.x, a.top, a.z, s0, a.top], [b.x, b.top, b.z, s1, b.top], [a.x, a.low, a.z, s0, a.low], [b.x, b.low, b.z, s1, b.low]];
      for (const q of j ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]) { pos.push(quad[q][0], quad[q][1], quad[q][2]); uv.push(quad[q][3] / 5, quad[q][4] / 5); }
    }
    if (pos.length) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: cement, color: 0xc9bda8, roughness: 0.92, side: T.DoubleSide }));
      m.name = 'retaining-wall'; m.castShadow = m.receiveShadow = true;
      group.add(m);
    }
  }

  function ribbonMaterial() {
    const mat = new T.MeshStandardMaterial({ roughness: 0.9, side: T.DoubleSide });
    mat.name = 'career-road';
    const row = road.kart ? 3.7 : 8, first = road.kart ? 1.35 : 2.1, half = road.kart ? 0.8 : 1.3, slot = road.kart ? 1.55 : 2.5;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, {
        tAsphalt: { value: asphalt }, tNormal: { value: normal }, tGrass: { value: grass }, tDry: { value: dry },
        tDirt: { value: dirt }, tGravel: { value: gravel }, tCement: { value: cement },
        kerbA: { value: new T.Color(paint.kerb[0]) }, kerbB: { value: new T.Color(paint.kerb[1]) }, kerbC: { value: new T.Color(paint.kerb[2] ?? 0) },
        bandA: { value: new T.Color(bands[0]) }, bandB: { value: new T.Color(bands[1]) }, behind: { value: new T.Color(paint.behind) },
      });
      sh.vertexShader = 'attribute vec4 route, sides; varying vec4 vRoute, vSides; varying vec3 vAt;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoute=route;vSides=sides;vAt=position;');
      sh.fragmentShader = `
        varying vec4 vRoute, vSides; varying vec3 vAt;
        uniform sampler2D tAsphalt,tNormal,tGrass,tDry,tDirt,tGravel,tCement;
        uniform vec3 kerbA,kerbB,kerbC,bandA,bandB,behind;
        vec3 kerbAt(float k){k=mod(k,${paint.kerb.length}.);return k<.5?kerbA:k<1.5?kerbB:kerbC;}
        const float W=${w.toFixed(3)}; const float LAP=${road.L.toFixed(3)};
        float rough0; vec3 bump0; float water0;
        float bar(float x,float lo,float hi){float a=fwidth(x)*.75;return smoothstep(lo-a,lo+a,x)*(1.-smoothstep(hi-a,hi+a,x));}
        float lum(vec3 c){return dot(c,vec3(.21,.72,.07));}
      ` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float t=vRoute.x, s=vRoute.y, off=t-vRoute.z, out0=abs(t)-W;
          vec2 uvw=vAt.xz;
          vec3 tex=texture2D(tAsphalt,uvw*.21).rgb;
          float macro=texture2D(tCement,uvw*.013).r*.6+texture2D(tDry,uvw*.0071).g*.7;
          vec3 grain=texture2D(tNormal,uvw*.21).rgb*2.-1.;
          bump0=vec3(grain.x,0.,grain.y)*.5; rough0=.9; water0=0.;
          // --- asphalt: aggregate, resurfaced patches, rubbered line, marbles offline
          float base=lum(tex);
          vec3 road=mix(vec3(base),tex,.35)*vec3(.80,.81,.83)*(1.95+.95*macro);
          float patchId=floor(s/${road.kart ? '61.' : '143.'});
          road*=.93+.13*fract(sin(patchId*91.7)*437.);
          road*=1.-.28*bar(fract(s/${road.kart ? '61.' : '143.'})*${road.kart ? '61.' : '143.'},0.,.09);
          road*=1.-.2*bar(abs(t-.35),0.,.022);
          float tracksW=${road.kart ? '.56' : '.78'};
          float groove=exp(-off*off/${road.kart ? '1.3' : '3.6'});
          float wheel=exp(-pow((abs(off)-tracksW)*2.6,2.));
          float skid=texture2D(tAsphalt,vec2(off*.9,s*.011)).g;
          float rubber=clamp(groove*(.34+.4*vSides.w)+wheel*(.12+.55*vSides.w*smoothstep(.25,.6,skid)),0.,.82);
          road*=1.-rubber*.78;
          road*=1.+.16*smoothstep(-1.4,-.1,out0)*(1.-groove);
          rough0=.93-.3*rubber;
          // --- paint: edges, start line, grid boxes
          float worn=.72+.28*smoothstep(.12,.5,base);
          vec3 white=vec3(.80,.80,.77)*worn;
          road=mix(road,white,bar(abs(t),W-.2,W-.06)*.95);
          float back=LAP-mod(s,LAP);
          float lap=mod(s,LAP);
          road=mix(road,white,bar(lap,0.,.5)*step(out0,0.));
          for(int g=0;g<2;g++){
            float side=g==0?-1.:1.;
            float d=back-${first.toFixed(2)}-float(g)*${row.toFixed(2)};
            float slot=floor(d/${(row * 2).toFixed(2)}+.5);
            if(slot>=0. && slot<11.){
              float q=d-slot*${(row * 2).toFixed(2)}, x=abs(t-side*${slot.toFixed(2)});
              road=mix(road,white,bar(q,-.08,.08)*step(x,${half.toFixed(2)}));
              road=mix(road,white,bar(x,${(half - 0.12).toFixed(2)},${half.toFixed(2)})*bar(q,0.,${road.kart ? '.6' : '1.5'}));
            }
          }
          // --- kerb with an astroturf strip behind it
          float phase=s/${paint.stripe.toFixed(2)}, aa=clamp(fwidth(phase),.004,1.);
          vec3 kerbCol=mix(kerbAt(floor(phase)),kerbAt(floor(phase)+1.),smoothstep(1.-aa,1.,fract(phase)))*(.6+.7*base)*(1.-.35*rubber);
          kerbCol*=1.-.3*smoothstep(.55,.97,out0)*(.5+.5*cos(s*21.));
          float isKerb=smoothstep(.35,.65,vRoute.w);
          // --- runoff
          vec3 g1=texture2D(tGrass,uvw*.31).rgb, g2=texture2D(tDry,uvw*.27).rgb, g3=texture2D(tDirt,uvw*.23).rgb;
          float clump=texture2D(tDry,uvw*.043).g;
          float cut=clamp(fwidth(out0)/3.,.01,.5), row=abs(fract(out0/6.4)-.5)*2., mow=.8+.3*smoothstep(.5-cut,.5+cut,row);
          mow*=.95+.08*smoothstep(.45,.55,abs(fract(s/46.)-.5)*2.);
          vec3 turf=${{
            meadow: 'mix(g1*vec3(.55,1.08,.4),vec3(dot(g2,vec3(.3,.6,.1)))*vec3(.56,1.05,.3),clump*.5)*mow',
            dry: 'mix(vec3(dot(g2,vec3(.3,.6,.1)))*vec3(1.12,1.12,.5),g1*vec3(.85,1.,.5),clump*.7)*mow',
            desert: 'mix(g3*vec3(1.35,1.1,.78),g3*vec3(1.05,.86,.62),clump)',
            dunes: 'mix(g2*vec3(1.05,1.,.62),g3*vec3(1.5,1.32,.98),smoothstep(.3,.62,clump))',
            city: 'vec3(base*.9+.05)*vec3(.98,.99,1.)',
          }[look.land]};
          turf=mix(turf,g3*vec3(.75,.66,.5),smoothstep(1.7,.9,out0+clump*1.2)*.75);
          vec3 stones=texture2D(tGravel,uvw*.4).rgb;
          vec3 trapCol=mix(stones,vec3(lum(stones)),.3)*vec3(1.28,1.15,.92)*(.8+.45*macro);
          vec3 lot=vec3(base)*vec3(.92,.94,.98)*(.62+.42*macro);
          // painted runoff: slanted bands at the back of the escape area
          ${paint.runoff && !road.street ? `float bandP=(s+out0*1.2)/7.; float bandE=clamp(fwidth(bandP),.004,.5);
          float band=smoothstep(.0,bandE,fract(bandP))-smoothstep(.36,.36+bandE,fract(bandP)), other=step(.5,fract(floor(bandP)*.5));
          lot=mix(lot,mix(bandA,bandB,other)*worn*(.55+.9*base),(1.-step(vSides.x-.1,4.05))*band*smoothstep(2.9,3.2,out0)*smoothstep(.25,.5,-vSides.y)*.82);` : ''}
          float gravelAt=smoothstep(.4,.6,vSides.y+.16*(clump-.4))*smoothstep(${road.kart ? '1.3,1.8' : '3.4,4.2'},out0+clump);
          vec3 outside=mix(turf,trapCol,gravelAt);
          outside=mix(outside,lot,vSides.z);
          float lapEnd=${(road.L - road.pitIn).toFixed(2)}-lap, lapOut=lap-${road.pitOut.toFixed(2)};
          float apron=t>0.&&lapEnd>0.&&lapOut>0.?max(4.3*smoothstep(${(-165 * (road.kart ? 0.45 : 1)).toFixed(1)},${(-95 * (road.kart ? 0.45 : 1)).toFixed(1)},-lapEnd),4.3*(1.-smoothstep(${(30 * (road.kart ? 0.45 : 1)).toFixed(1)},${(95 * (road.kart ? 0.45 : 1)).toFixed(1)},lapOut))):0.;
          float way=smoothstep(-.02,.02,apron-out0)*step(.05,apron);
          outside=mix(outside,mix(lot,white,bar(out0,apron-.16,apron-.04)*.9),way);
          outside=mix(outside,behind*(.7+.6*base),isKerb*${road.street ? '0.' : '(1.-way)*step(vSides.x,99.)*(1.-step(vSides.x,4.05))'}*(1.-smoothstep(1.95,2.02,out0)));
          // pit lane markings
          float pits=vSides.z*step(.5,t/W)*(1.-step(4.3,vSides.x))*max(step(lapEnd,0.),step(lapOut,0.));
          float along=lap>LAP*.5?lap-LAP:lap, slotAt=abs(mod(along+.5,9.)-4.5), stalls=step(-54.5,along)*step(along,${road.kart ? '-9.5' : '44.5'});
          float boxed=max(bar(out0,${road.kart ? '1.98,2.06' : '2.02,2.12'})*step(slotAt,${road.kart ? '1.3' : '3.3'}),bar(slotAt,${road.kart ? '1.22,1.3' : '3.2,3.3'})*step(2.,out0));
          outside=mix(outside,white,pits*max(bar(out0,${road.kart ? '.3,.4' : '.95,1.09'}),boxed*stalls));
          vec3 beyond=mix(outside,kerbCol,isKerb*(1.-smoothstep(.93,.96,out0)));
          beyond*=.35+.65*smoothstep(0.,.9,abs(vSides.x-out0)+.12);
          float hard=step(out0,0.);
          vec3 all=mix(beyond,road,hard);
          float paved=max(hard,max(isKerb*step(out0,.95),max(vSides.z,way)));
          ${wet ? `
          float dips=texture2D(tDry,uvw*.031).g*.65+texture2D(tCement,uvw*.09).r*.5;
          water0=paved*smoothstep(.36,.62,dips+.1*wheel);
          all*=mix(.8,.5,paved);
          rough0=mix(rough0,mix(.34,.055,water0),paved);
          bump0*=mix(1.,.22*(1.-water0),paved);` : ''}
          rough0=mix(.97,rough0,paved);
          bump0*=mix(1.8,1.,paved);
          diffuseColor.rgb=all;
        }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough0;')
        .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+mat3(viewMatrix)*bump0);');
    };
    return mat;
  }

  // ------------------------------------------------------------------ land surface
  const landMat = new T.MeshStandardMaterial({ roughness: 0.96 });
  landMat.name = 'career-land';
  landMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tGrass: { value: grass }, tDry: { value: dry }, tDirt: { value: dirt }, tCement: { value: cement }, tAsphalt: { value: asphalt } });
    sh.vertexShader = 'varying vec3 vAt; varying float vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vUp=normal.y;');
    sh.fragmentShader = 'varying vec3 vAt; varying float vUp; uniform sampler2D tGrass,tDry,tDirt,tCement,tAsphalt;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 u=vAt.xz; vec3 g1=texture2D(tGrass,u*.29).rgb,g2=texture2D(tDry,u*.21).rgb,g3=texture2D(tDirt,u*.17).rgb;
        vec3 far1=texture2D(tGrass,u*.041).rgb, far2=texture2D(tDry,u*.033).rgb;
        float m=texture2D(tDry,u*.0061).g+.5*(texture2D(tCement,u*.0017).r-.4);
        float away=smoothstep(25.,160.,length(vAt-cameraPosition));
        g1=mix(g1,far1,away*.7); g2=mix(g2,far2,away*.7);
        vec3 c=${{
          meadow: 'mix(g1*vec3(.55,1.03,.39),vec3(dot(g2,vec3(.3,.6,.1)))*vec3(.56,1.,.29),smoothstep(.2,.6,m))',
          dry: 'mix(vec3(dot(g2,vec3(.3,.6,.1)))*vec3(1.2,1.12,.55),g1*vec3(.8,.94,.48),smoothstep(.25,.6,m)*.8)',
          desert: 'mix(g3*vec3(1.42,1.16,.82),g3*vec3(1.1,.9,.65),smoothstep(.2,.6,m))',
          dunes: 'mix(g2*vec3(1.,.97,.6),g3*vec3(1.6,1.4,1.05),smoothstep(.32,.6,m))',
          city: 'mix(vec3(dot(texture2D(tAsphalt,u*.13).rgb,vec3(.33)))*.95,g1*vec3(.8,.95,.5),smoothstep(.52,.6,m))',
        }[look.land]};
        // slopes: scrub and rock instead of pavement or lawn
        float steep=1.-smoothstep(.82,.96,vUp+.06*(m-.4));
        c=mix(c,mix(vec3(dot(g1,vec3(.3,.6,.1)))*vec3(.62,.72,.34),texture2D(tCement,u*.06).rgb*vec3(.72,.66,.55),smoothstep(.3,.55,texture2D(tCement,u*.021).g)*.7),steep);
        diffuseColor.rgb=c*(.8+.35*m)*${wet ? '.72' : '1.'};
      }`);
  };
  const chunk = 48;
  for (let j = 0; j < nz - 1; j += chunk)
    for (let i = 0; i < nx - 1; i += chunk) {
      const cw = Math.min(chunk, nx - 1 - i), ch = Math.min(chunk, nz - 1 - j);
      const pos = new Float32Array((cw + 1) * (ch + 1) * 3), nor = new Float32Array(pos.length), index: number[] = [];
      for (let b = 0; b <= ch; b++)
        for (let a = 0; a <= cw; a++) {
          const k = b * (cw + 1) + a, I = i + a, J = j + b, h = (p: number, q: number) => height[T.MathUtils.clamp(q, 0, nz - 1) * nx + T.MathUtils.clamp(p, 0, nx - 1)];
          pos.set([x0 + I * cell, h(I, J), z0 + J * cell], k * 3);
          const v = new T.Vector3(h(I - 1, J) - h(I + 1, J), 2 * cell, h(I, J - 1) - h(I, J + 1)).normalize();
          nor.set([v.x, v.y, v.z], k * 3);
          if (a < cw && b < ch) index.push(k, k + cw + 1, k + 1, k + 1, k + cw + 1, k + cw + 2);
        }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(nor, 3));
      g.setIndex(index);
      const m = new T.Mesh(g, landMat);
      m.receiveShadow = true;
      m.name = 'land';
      group.add(m);
    }
  // hills on the horizon, one ring out to the haze
  {
    const cx = x0 + ((nx - 1) * cell) / 2, cz = z0 + ((nz - 1) * cell) / 2, rx = ((nx - 1) * cell) / 2, rz = ((nz - 1) * cell) / 2;
    const steps = 160, rings = 14, pos: number[] = [], index: number[] = [];
    for (let r = 0; r <= rings; r++)
      for (let q = 0; q < steps; q++) {
        const a = (q / steps) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const box = Math.min(rx / Math.max(1e-6, Math.abs(c)), rz / Math.max(1e-6, Math.abs(s)));
        const d = box + (r / rings) ** 1.6 * 5200, x = cx + c * d, z = cz + s * d, f = r / rings;
        const ridge = look.hills * (0.6 + 6.5 * f) * Math.max(0, fbm(x / 900 + 3, z / 900) - 0.28) * 1.5;
        pos.push(x, r ? T.MathUtils.lerp(wild(x, z), low + ridge, Math.min(1, f * 3)) : heightAt(x, z) - 0.3, z);
        if (r) { const k = r * steps + q, k2 = r * steps + ((q + 1) % steps); index.push(k - steps, k2 - steps, k, k2 - steps, k2, k); }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const m = new T.Mesh(g, landMat);
    m.name = 'land';
    group.add(m);
  }
  return { group, near, heightAt, kerb, trap, brake, textures, cement, bounds: { x0, z0, x1: x0 + (nx - 1) * cell, z1: z0 + (nz - 1) * cell } };
}
export type Ground = Awaited<ReturnType<typeof ground>>;
