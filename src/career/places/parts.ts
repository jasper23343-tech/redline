import * as T from 'three';
import { BALCONY, CURTAIN, GLOW, HALL, METAL, PEOPLE, PLAIN, SEATS, STONE, WINDOWS, type Frame, type V } from './build';

/** Things that several places share. All sizes in metres, all standing on the frame they are given. */
export const range = (a: number, b: number, step: number) => { const out: number[] = []; for (let v = a; v <= b + 1e-6; v += step) out.push(v); return out; };
export const circle = (r: number, n: number, sx = 1, sz = 1): [number, number][] => range(0, n - 1, 1).map((k) => { const a = (k / n) * Math.PI * 2; return [Math.cos(a) * r * sx, Math.sin(a) * r * sz]; });
export const block = (a: number, b: number): [number, number][] => [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]];

export function wheel(f: Frame, radius: number, cabins: number, o: { rim: number; cabin: number; legs: number; hub?: number; glow?: number; double?: boolean; size?: V }) {
  const h = (o.hub ?? radius + 6), n = Math.min(64, cabins * 2), at = (k: number, r: number, z = 0): V => [Math.cos((k / n) * Math.PI * 2) * r, h + Math.sin((k / n) * Math.PI * 2) * r, z];
  const ring = (r: number, z: number, w: number, color: number, kind = METAL) => f.tube(range(0, n, 1).map((k) => at(k, r, z)), w, color, 5, kind);
  const gap = radius * 0.035 + 0.5, thick = radius * 0.0065 + 0.09;
  for (const z of o.double === false ? [0] : [-gap, gap]) { ring(radius, z, thick, o.rim); ring(radius * 0.93, z, thick * 0.7, o.rim); }
  if (o.glow !== undefined) ring(radius * 0.965, 0, thick * 0.9, o.glow, GLOW);
  for (let k = 0; k < n; k++) {
    f.tube([[0, h, k % 2 ? gap : -gap], at(k, radius * 0.93, k % 2 ? gap : -gap)], thick * 0.3, o.rim, 3, METAL);
    f.tube([at(k, radius * 0.93, -gap), at(k + 1, radius, gap)], thick * 0.4, o.rim, 3, METAL);
  }
  const [a, b, c] = o.size ?? [radius * 0.05, radius * 0.05, radius * 0.06];
  for (let k = 0; k < cabins; k++) {
    const p = at((k / cabins) * n, radius + b * 0.75);
    f.at(...p).lathe([[0, -b / 2], [a * 0.42, -b * 0.42], [a * 0.5, 0], [a * 0.42, b * 0.42], [0, b / 2]], 6, o.cabin, METAL, 0, 0, 1, c / a);
  }
  f.tube([[0, h, -gap * 2.4], [0, h, gap * 2.4]], radius * 0.028 + 0.2, o.legs, 8, METAL);
  for (const z of [-1, 1]) for (const x of [-1, 1]) f.tube([[0, h, z * gap * 2.2], [x * radius * 0.36, 0, z * (gap * 2.2 + radius * 0.13)]], radius * 0.013 + 0.12, o.legs, 6, METAL);
}

/** A motor yacht along x, waterline at 0. */
export function yacht(f: Frame, L: number, hull = 0xf2f3f2, decks = Math.max(1, Math.min(4, Math.round(L / 13)))) {
  const W = L * 0.115 + 1.3, H = L * 0.055 + 0.9;
  for (const s of [-1, 1]) f.sheet((u, v) => { const bow = Math.pow(u, 3.2), half = W * (1 - bow) * (0.72 + 0.28 * v), rake = v * bow * L * 0.07; return [-L / 2 + u * L * 0.93 + rake, -0.4 + v * (H + 0.4 + bow * H * 0.5), s * half]; }, 9, 2, hull, PLAIN, true);
  f.sheet((u, v) => { const bow = Math.pow(u, 3.2); return [-L / 2 + u * L * 0.93 + bow * L * 0.07, H + bow * H * 0.5 - 0.06, (1 - 2 * v) * W * (1 - bow)]; }, 8, 1, 0xb99a74);
  f.box(-L / 2, H * 0.45, 0, 0.3, H * 0.9, W * 1.7, hull);
  for (let k = 0; k < decks; k++) {
    const l = L * (0.56 - k * 0.11), w = W * (1.55 - k * 0.24), y = H + k * 2.35, x = -L * (0.07 + k * 0.022);
    f.box(x, y + 0.95, 0, l, 1.9, w, 0x10171c, CURTAIN);
    f.box(x - l * 0.04, y + 2.12, 0, l * 1.13, 0.4, w * 1.12, hull);
    f.box(x, y + 0.24, 0, l + 0.1, 0.5, w + 0.1, hull);
    f.sheet((u, v) => [x + l / 2 + u * l * 0.13, y + 0.1 + (1 - u) * 1.85, (0.5 - v) * w * (1 - u * 0.3)], 2, 2, 0x0e151a, PLAIN, true);
  }
  const top = H + decks * 2.35;
  f.box(-L * 0.12, top + 0.8, 0, 0.5, 1.6, W * 0.7, hull);
  f.tube([[-L * 0.12, top + 1.5, 0], [-L * 0.14, top + 2.4 + L * 0.06, 0]], 0.08, 0xdfe3e4, 4);
}

export function sailboat(f: Frame, L: number) {
  yacht(f, L, 0xf4f4f1, 1);
  f.tube([[L * 0.08, 1, 0], [L * 0.08, L * 1.25, 0]], 0.09, 0xd9dcdd, 4, METAL);
}

/** Banked rows of people. x runs along the front, z away from the course. */
export function stand(f: Frame, length: number, rows: number, o: { seat?: number; roof?: number; high?: number; lift?: number; bend?: number; rake?: number } = {}) {
  const d = rows * 0.85, rise = d * (o.rake ?? 0.55), y0 = o.lift ?? 2, bend = o.bend ?? 0;
  const at = (u: number, v: number, y: number): V => { const x = (u - 0.5) * length; if (!bend) return [x, y, v]; const r = bend + v, a = x / bend; return [Math.sin(a) * r, y, r * Math.cos(a) - bend]; };
  const n = bend ? Math.max(4, Math.round(length / 14)) : 1;
  f.sheet((u, v) => at(u, (1 - v) * d, y0 + (1 - v) * rise), n, 1, o.seat ?? 0x5f6a74, SEATS, false, [length, d * 1.14]);
  // people stand on every row
  for (let k = 0; k < rows; k++) { const v = k + 0.45; f.sheet((u, w) => at(1 - u, v * 0.85 + w * 0.12, y0 + (rise * v) / rows + 0.12 + w * 1.05), n, 1, o.seat ?? 0x5f6a74, PEOPLE, false, [length, 1]); }
  f.sheet((u, v) => at(1 - u, d, (1 - v) * -3 + v * (y0 + rise + 1.1)), n, 1, 0x7b8287, HALL, true, [length, y0 + rise + 4]);
  f.sheet((u, v) => at(u, 0, -3 + v * (y0 + 3.9)), n, 1, 0xb9bdbd, PLAIN, true);
  for (const s of [0, 1]) f.face(s ? [at(1, 0, y0), at(1, 0, -3), at(1, d, -3), at(1, d, y0 + rise)] : [at(0, 0, -3), at(0, 0, y0), at(0, d, y0 + rise), at(0, d, -3)], 0x8b9093, HALL, [[0, 0], [d, 0], [d, 5], [0, 5]]);
  if (o.roof !== undefined) {
    const h = y0 + rise + (o.high ?? 5);
    f.sheet((u, v) => at(u, d + 1.5 - v * (d + 3.5), h + v * 1.6 + 0.25), n, 1, o.roof, METAL, true);
    f.sheet((u, v) => at(u, -2, h + 1 + v * 0.9), n, 1, o.roof, METAL, true);
    for (const x of range(0, 1, 1 / Math.max(2, Math.round(length / 12)))) {
      const a = at(x, d + 0.6, 0), b = at(x, d + 0.6, h), c = at(x, -1.4, h + 1.4), e = at(x, d * 0.55, y0 + rise * 0.55);
      f.tube([a, b], 0.22, 0xc9cfd2, 5, METAL); f.tube([b, c], 0.16, 0xc9cfd2, 4, METAL); f.tube([e, [c[0] * 0.5 + b[0] * 0.5, h + 0.7, c[2] * 0.5 + b[2] * 0.5]], 0.1, 0xc9cfd2, 4, METAL);
    }
  }
}

/** Woven steel over any surface. */
export function lattice(f: Frame, at: (u: number, v: number) => V, nu: number, nv: number, radius: number, color: number | ((k: number) => number), kind = METAL) {
  const c = typeof color === 'number' ? () => color : color;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const odd = (i + j) % 2, a = at((i + odd) / nu, j / nv), b = at((i + 1 - odd) / nu, (j + 1) / nv);
    f.tube([a, b], radius, c(i * 7 + j * 13), 3, kind);
  }
}

export function flag(f: Frame, high: number, w: number, h: number, stripe: (u: number, v: number) => number) {
  f.lathe([[high * 0.009 + 0.1, 0], [high * 0.004 + 0.06, high], [0, high + 0.3]], 8, 0xe8eaeb, METAL);
  const nu = 20, nv = 13;
  // one colour per patch keeps the edges of the stripes sharp
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const p = (a: number, b: number): V => { const u = a / nu, v = b / nv; return [0.3 + u * w * 0.94, high - 0.6 - v * h - u * u * h * 0.13, Math.sin(u * 7.5 + v * 0.9) * h * 0.075 * (0.3 + u)]; };
    const c = stripe((i + 0.5) / nu, (j + 0.5) / nv), q = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)];
    f.face(q, c); f.face(q.slice().reverse(), c);
  }
}

/** Tower with a real plan, a crown and a base. */
export function tower(f: Frame, plan: [number, number][], h: number, color: number, o: { kind?: number; roof?: number; crown?: number; taper?: number; podium?: [number, number, number] } = {}) {
  const kind = o.kind ?? CURTAIN;
  if (o.taper) {
    const n = plan.length, run: number[] = [0];
    for (let i = 0; i < n; i++) run.push(run[i] + Math.hypot(plan[(i + 1) % n][0] - plan[i][0], plan[(i + 1) % n][1] - plan[i][1]));
    for (let i = 0; i < n; i++) { const a = plan[i], b = plan[(i + 1) % n], t = 1 - o.taper; f.face([[b[0], -3, b[1]], [a[0], -3, a[1]], [a[0] * t, h, a[1] * t], [b[0] * t, h, b[1] * t]], color, kind, [[run[i + 1], 0], [run[i], 0], [run[i], h], [run[i + 1], h]]); }
    f.lid(plan.map(([x, z]) => [x * (1 - o.taper!), z * (1 - o.taper!)]), h, o.roof ?? 0x6c7276);
  } else f.prism(plan, -3, h, color, kind, o.roof ?? 0x6c7276);
  if (o.crown) f.prism(plan.map(([x, z]) => [x * 0.62, z * 0.62]), h, h + o.crown, 0x8b9196, METAL);
  if (o.podium) f.box(0, o.podium[1] / 2 - 1, 0, o.podium[0], o.podium[1] + 2, o.podium[2], color, kind === BALCONY ? WINDOWS : kind);
}

/** Steel lattice mast. */
export function mast(f: Frame, h: number, w: number, color: number, top = 0.25) {
  const at = (y: number, x: number, z: number): V => { const s = (w / 2) * (1 - (1 - top) * (y / h)); return [x * s, y, z * s]; }, c: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const n = Math.max(3, Math.round(h / (w * 1.1)));
  for (const [x, z] of c) f.tube([at(0, x, z), at(h, x, z)], w * 0.035 + 0.04, color, 4, METAL);
  for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) { const [a, b] = c[i], [d, e] = c[(i + 1) % 4]; f.tube([at((h * k) / n, a, b), at((h * (k + 1)) / n, d, e)], w * 0.018 + 0.03, color, 3, METAL); }
}

const seeded = (n: number) => { let s = n * 7919 + 17; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export { seeded };

/** Palms: one mesh for each quarter of them. */
export function palms(all: { x: number; y: number; z: number; h: number }[], night: boolean) {
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [], far: number[] = [], kind: number[] = [];
  const add = (x: number, y: number, z: number, u: number, v: number, n: V, k: number) => { pos.push(x, y, z); uv.push(u, v); nor.push(...n); kind.push(k); return pos.length / 3 - 1; };
  let last: number[] = [];
  for (let j = 0; j <= 2; j++) {
    const y = j / 2, r = 0.026 - y * 0.011 + (j === 0 ? 0.012 : 0), bend = Math.sin(y * 1.6) * 0.05, row: number[] = [];
    for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI * 2; row.push(add(Math.cos(a) * r + bend, y, Math.sin(a) * r, 0, y, [Math.cos(a), 0, Math.sin(a)], 0)); }
    if (j) for (let i = 0; i < 4; i++) idx.push(last[i], row[i], row[i + 1], last[i], row[i + 1], last[i + 1]);
    if (j === 2) for (let i = 0; i < 4; i++) far.push(i, row[i], row[i + 1], i, row[i + 1], i + 1);
    last = row;
  }
  const hub = Math.sin(1.6) * 0.05;
  for (let k = 0; k < 11; k++) {
    const a = k * 2.399, lift = 0.17 - (k / 11) * 0.3, len = 0.33 + 0.05 * Math.sin(k * 5.1), c = Math.cos(a), s = Math.sin(a), w = 0.07;
    let before: number[] = [], inner: number[] = [];
    for (let j = 0; j <= 3; j++) {
      const t = j / 3, out = t * len, y = 1 + lift * t * 1.5 - t * t * (0.2 + 0.12 * (k / 11)), e = [-1, 0, 1].map((q) => add(hub + c * out - s * q * w, y - Math.abs(q) * 0.024, s * out + c * q * w, (q + 1) / 2, t, [c * 0.35, 0.9, s * 0.35], 1));
      if (j) for (const q of [0, 1]) idx.push(before[q], before[q + 1], e[q + 1], before[q], e[q + 1], e[q]);
      if (j === 1 || j === 3) { const w0 = j === 1 ? before : inner; for (const q of [0, 1]) far.push(w0[q], w0[q + 1], e[q + 1], w0[q], e[q + 1], e[q]); inner = e; }
      before = e;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('leaf', new T.Float32BufferAttribute(kind, 1)); g.setIndex(idx);
  const g2 = new T.BufferGeometry(); g2.attributes = g.attributes; g2.setIndex(far);
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.75, alphaTest: 0.5 });
  mat.name = 'palm';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float leaf; varying float vLeaf; varying vec2 vPart;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf=leaf;vPart=uv;');
    sh.fragmentShader = 'varying float vLeaf; varying vec2 vPart;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(vLeaf>.5){
        float q=abs(vPart.x-.5)*2., t=vPart.y, a=fwidth(t*26.), comb=abs(fract(t*26.-q*3.)-.5)*2.;
        float edge=smoothstep(0.,.12,t)*sqrt(max(0.,1.-pow(t,2.6)));
        diffuseColor.a=step(q,edge)*mix(step(comb,.72-.25*q),step(q,edge*.62),smoothstep(.4,.9,a)); if(q<.09)diffuseColor.a=1.;
        diffuseColor.rgb*=mix(vec3(.055,.10,.028),vec3(.13,.18,.05),t*.6+.4*q);
      } else diffuseColor.rgb*=vec3(.30,.25,.19)*(.7+.4*step(.5,fract(vPart.y*34.)));`)
      .replace('#include <emissivemap_fragment>', night ? 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.5)*(vLeaf>.5?.10:.35)*(1.-.6*vPart.y);' : '');
  };
  const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), random = seeded(all.length), group = new T.Group();
  // clumps of neighbours, each shown only while the camera is close enough to make out a palm
  const size = 300, parts = new Map<string, typeof all>();
  for (const p of all) { const key = Math.floor(p.x / size) + ',' + Math.floor(p.z / size); (parts.get(key) ?? parts.set(key, []).get(key)!).push(p); }
  for (const list of parts.values()) {
    const mesh = new T.InstancedMesh(g, mat, list.length);
    list.forEach((p, i) => { const w = p.h * (0.9 + random() * 0.25); mesh.setMatrixAt(i, m.compose(new T.Vector3(p.x, p.y - 0.15, p.z), q.setFromAxisAngle(up, random() * 6.28), new T.Vector3(w, p.h, w))); });
    mesh.name = 'palms'; mesh.castShadow = !night;
    mesh.computeBoundingSphere();
    mesh.userData.detail = [g, g2];
    group.add(mesh);
  }
  return group;
}
export { STONE };
