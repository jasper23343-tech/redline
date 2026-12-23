import * as T from 'three';
import { BALCONY, CURTAIN, GLOW, HALL, METAL, PLAIN, SCREEN, STONE, WINDOWS, type Frame, type V } from './build';
import type { Yard } from './index';
import { block, circle, flag, mast, range, seeded, tower, wheel, yacht } from './parts';

const copper = 0x5f8f7c, cream = 0xeadcbc, white = 0xeceeec;

function monaco(y: Yard) {
  // the casino: a long pale front, two crowned towers over the door, green domes at the ends
  const [cx, cz] = y.geo(43.73915, 7.42845), f = y.at(cx, cz, 34, 0.62);
  if (f) {
    f.box(0, 7, 0, 62, 17, 34, cream, WINDOWS, 0x7e9a8d);
    f.box(0, 8.6, 18, 26, 20, 7, 0xf0e4c8, WINDOWS, 0x7e9a8d);
    f.box(0, 15.7, 0, 64, 0.8, 36, 0xf6eeda); f.box(0, 18.9, 18.4, 27.5, 0.8, 8.4, 0xf6eeda);
    f.sheet((u, v) => [(u - 0.5) * 58 * (1 - v * 0.24), 16.1 + v * 5.4, 17 * (1 - v * 0.62)], 1, 3, copper, METAL); f.sheet((u, v) => [(0.5 - u) * 58 * (1 - v * 0.24), 16.1 + v * 5.4, -17 * (1 - v * 0.62)], 1, 3, copper, METAL);
    f.box(0, 21.4, 0, 44, 0.3, 13, copper, METAL);
    for (const s of [-1, 1]) {
      const t = f.at(s * 11, 0, 17);
      t.box(0, 23, 0, 6, 9, 6, cream, WINDOWS); t.box(0, 27.8, 0, 7, 0.7, 7, 0xf6eeda);
      t.lathe([[2.5, 28], [2.5, 31.5], [3.1, 31.7], [2.7, 33.4], [1.5, 35], [0.5, 36], [0.12, 39]], 10, copper, METAL);
      for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) t.lathe([[0.45, 28], [0.45, 30.4], [0, 31.6]], 6, 0xf6eeda, PLAIN, a, b);
      f.at(s * 26, 16, 6).lathe([[7, 0], [6.6, 2.6], [5, 5], [2.4, 6.6], [0.4, 7.2], [0.1, 10]], 14, copper, METAL);
    }
    f.lathe([[2.1, 0], [2.1, 0.4]], 14, 0xf6eeda, PLAIN, 0, 21.8);
    for (const x of [-9, -4.5, 0, 4.5, 9]) { f.lathe([[0.5, -1], [0.42, 6]], 8, 0xf6eeda, PLAIN, x, 23.2); }
    f.box(0, 6.4, 22.8, 22, 0.6, 4, 0xf6eeda);
    for (const [x, z] of [[-24, 26], [24, 26], [-14, 30], [14, 30]]) { const p = f.world(x, 0, z); y.palm(p[0] - y.centre.x, p[2] - y.centre.z, 9); }
  }
  tunnel(y, [398, -375], [190, -62]);
  // the harbour: rows moored stern to the quays, big ones on the outer pier
  y.fleet(-255, 40, -40, 400, 34, [14, 34], 0.05, 0.12);
  y.fleet(-40, 40, 190, 380, 26, [18, 52], 1.45, 0.14);
  y.fleet(210, 20, 700, 420, 9, [30, 75], 0.9, 1.6);
  const big = y.put(330, 300, -0.95, y.level); yacht(big, 96, 0xf5f6f5, 4);
  // the pool between the two halves of the harbour section
  const [px, pz] = y.geo(43.7345, 7.4215), pool = y.at(px, pz, 14, 1.35);
  if (pool) { pool.box(0, 0.25, 0, 40, 0.5, 20, 0xd9d2c2); pool.box(0, 0.56, 0, 33, 0.06, 13, 0x2ba7c9, METAL); pool.box(-19, 3, 0, 1, 6, 3, white); pool.box(-16.5, 5.8, 0, 6, 0.25, 1.4, white); }
  // the palace on its rock
  const [rx, rz] = y.geo(43.73135, 7.42025), rock = y.put(rx, rz, 0.35);
  rock.box(0, 6, 0, 88, 14, 26, 0xeccfa6, WINDOWS, 0xb5653f);
  for (const x of [-40, -14, 40]) { rock.box(x, 11, 2, 11, 24, 11, 0xe6c59a, STONE); for (const a of [-4, -1.4, 1.4, 4]) for (const b of [-3.4, 7.4]) rock.box(x + a, 23.8, b, 1.3, 1.7, 0.9, 0xe6c59a, STONE); }
  flag(rock.at(-14, 23, 2), 11, 6, 4, (_u, v) => (v < 0.5 ? 0xce1126 : 0xf4f4f4));
  // Tête de Chien and the ridges come from the land itself
}

/** Road under a deck: a solid wall on the hill side, square columns towards the sea, two lines of lights. */
function tunnel(y: Yard, from: [number, number], to: [number, number]) {
  let a = y.near(...from), b = y.near(...to);
  if ((((b - a) % 1) + 1) % 1 > 0.5) [a, b] = [b, a];
  if (b < a) b += 1;
  const L = y.road.L, n = Math.round(((b - a) * L) / 6);
  let sea = 0;
  for (let k = 0; k <= 4; k++) for (const s of [-1, 1]) { const f = y.lap(a + ((b - a) * k) / 4, s * 60); sea += s * y.wet(f.x - y.centre.x, f.z - y.centre.z); }
  const side = sea >= 0 ? 1 : -1, high = 6.6;
  for (let k = 0; k < n; k++) {
    const share = a + ((b - a) * (k + 0.5)) / n, f = y.lap(share, 0), out = side * (y.wall(share % 1, side) + 1.7), inn = -side * (y.wall(share % 1, -side) + 1.7), len = 6.9;
    f.box(0, high + 0.5, (out + inn) / 2, len, 1, Math.abs(out - inn) + 2.4, 0x77756f, PLAIN, 0x77756f);
    f.box(0, high / 2 - 0.3, inn, len, high + 1, 1, 0xc9c2b0, STONE);
    f.box(0, 0.7, out, len, 1.6, 0.9, 0xb7b2a6, STONE);
    f.box(0, high / 2, out + side * 0.2, 0.9, high, 1.1, 0xc9c5ba);
    f.box(0, high - 0.35, out, len, 0.8, 1.1, 0xc9c5ba);
    for (const t of [0.28, 0.72]) f.box(0, high - 0.12, inn + (out - inn) * t, 3.6, 0.14, 0.4, 0xffd7a0, GLOW);
    // the hotel stands on the first part
    if (k < n * 0.42 && k % 3 === 1) f.box(0, high + 11, (out + inn) / 2 - side * 2, 20.4, 20, Math.abs(out - inn) - 1, 0xe9e2d2, BALCONY, 0xb8ae9c);
  }
}

function spielberg(y: Yard) {
  // the bull: 15 m of rusted steel leaping through an arch, horns covered in gold
  const f = y.at(36, 150, 22, -0.25) ?? y.at(120, 120, 22, -0.25);
  if (f) {
    const rust = 0x6a3f28, dark = 0x4a2c1e, gold = 0xe9b53a;
    f.box(0, 0.2, 0, 34, 1, 16, 0x9a968c, STONE);
    for (const s of [-1, 1]) f.tube(range(0, 1, 0.05).map((t) => { const a = Math.PI * t; return [Math.cos(a) * 9.5 + 1.5, Math.sin(a) * 18 + 0.4, s * 2.1] as V; }), (t) => 0.95 - 0.25 * Math.sin(t * Math.PI), rust, 6, METAL);
    for (const t of range(0.06, 0.94, 0.08)) { const a = Math.PI * t, p: V = [Math.cos(a) * 9.5 + 1.5, Math.sin(a) * 18 + 0.4, 0]; f.tube([[p[0], p[1], -2.1], [p[0], p[1], 2.1]], 0.3, dark, 4, METAL); }
    const body = (t: number): V => [-8.5 + t * 16.5, 6.2 + t * 5.4 + Math.sin(t * Math.PI) * 1.2, 0];
    f.sheet((u, v) => { const p = body(v), a = -u * Math.PI * 2, r = 0.35 + 2.7 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.12)), 0.6) * (0.75 + 0.45 * v), hump = Math.max(0, Math.sin(a)) * Math.exp(-((v - 0.7) ** 2) * 30) * 1.2; return [p[0], p[1] + Math.sin(a) * r * 1.05 + hump, Math.cos(a) * r * 0.78]; }, 12, 14, rust, METAL);
    f.sheet((u, v) => { const a = -u * Math.PI * 2, r = 1.55 * (1 - v * 0.62); return [7.2 + v * 4.1, 11.4 - v * 3 + Math.sin(a) * r, Math.cos(a) * r * 0.8]; }, 10, 4, dark, METAL);
    for (const s of [-1, 1]) {
      f.tube([[8.6, 12, s * 0.8], [9.2, 12.9, s * 2], [10.6, 13.9, s * 2.3], [11.9, 14.9, s * 1.9]], (t) => 0.42 * (1 - t * 0.85), gold, 7, METAL);
      f.tube([[4.6, 9.8, s * 1.4], [7.4, 7.2, s * 1.7], [9.9, 6.8, s * 1.7], [10.7, 5.2, s * 1.7]], (t) => 0.85 - t * 0.5, rust, 6, METAL);
      f.tube([[-6.4, 6.2, s * 1.3], [-8.6, 4.2, s * 1.6], [-7.4, 2.2, s * 1.6], [-9.2, 0.6, s * 1.6]], (t) => 1.1 - t * 0.65, rust, 6, METAL);
    }
    f.tube([[-8.4, 7, 0], [-11, 9.4, 0.4], [-12.6, 8.4, 0.9], [-13.6, 10, 1.2]], (t) => 0.24 - t * 0.08, dark, 5, METAL);
  }
  // the infield around it is open meadow, so it is seen from half the lap
  for (let k = 0; k < 5; k++) y.view([36 + Math.cos(k * 1.257) * 62, 150 + Math.sin(k * 1.257) * 62], [36, 150], 34);
  y.seen([0.46, 0.48, 0.49, 0.64, 0.665, 0.675, 0.69], [36, 150], 12);
  y.along([-250, 210], [-390, -20], -1, 14, 46, 24, { seat: 0x1d3c78, roof: 0xe9ebec, high: 6 });
  y.along([500, 330], [560, 190], -1, 12, 40, 18, { seat: 0xb3262a });
  y.along([-70, 45], [-160, 30], 1, 10, 40, 16, { seat: 0x1d3c78 });
}

function silverstone(y: Yard) {
  // the Wing: 390 m of glass under a roof of folded blades
  const f = y.at(-376, 305, 16, -0.93);
  if (f) {
    const L = 372, bays = 12, w = L / bays;
    f.box(0, 3.4, 0, L, 7, 26, 0xd5d9da, HALL, 0x9ea4a7);
    f.box(0, 11, 0, L - 4, 8, 23, 0x90a6b2, CURTAIN);
    for (const s of [-1, 1]) f.box(0, 7.1, s * 13.4, L, 0.5, 2.6, white);
    for (let k = 0; k < bays; k++) {
      const x = -L / 2 + k * w, up = 5 + 9 * Math.sin(((k + 0.5) / bays) * Math.PI) ** 2;
      const p = (u: number, v: number): V => [x + u * (w + 5), 15.5 + u * up * (1 - 0.35 * Math.abs(v - 0.5)), (v - 0.5) * 36];
      f.sheet((u, v) => p(u, 1 - v), 3, 4, k % 2 ? 0xdfe3e4 : 0xc3cacd, METAL, true);
      for (const s of [0, 1]) f.face(s ? [p(0, 1), p(1, 1), [x + w + 5, 15, 13], [x, 15, 13]] : [[x, 15, -13], [x + w + 5, 15, -13], p(1, 0), p(0, 0)], 0x7f8b92, CURTAIN, [[0, 0], [w, 0], [w, 6], [0, 6]]);
      f.tube([[x + w, 0, 15.5], [x + w, 16 + up * 0.8, 16]], 0.3, white, 5, METAL); f.tube([[x + w, 0, -15.5], [x + w, 16 + up * 0.8, -16]], 0.3, white, 5, METAL);
    }
  }
  bridge(y, [-455, 270], 7.6, 3.4, 0xdfe3e4);
  flag(y.put(-60, -690), 24, 12, 6, (u, v) => { const a = Math.abs(u - 0.5) * 2, b = Math.abs(v - 0.5) * 2; return a < 0.12 || b < 0.2 ? 0xc8102e : a < 0.2 || b < 0.33 ? 0xf4f4f4 : Math.abs(a - b) < 0.1 ? 0xc8102e : Math.abs(a - b) < 0.22 ? 0xf4f4f4 : 0x012169; });
  y.along([-60, -690], [-330, -660], 1, 12, 44, 16, { seat: 0x2b4a7d });
  y.along([330, 1010], [-30, 960], -1, 14, 46, 18, { seat: 0x2b4a7d, roof: 0xe2e5e6 });
}

/** Covered footbridge over the road, high above the cars. */
export function bridge(y: Yard, at: [number, number], high: number, w: number, color: number, glass = true) {
  const s = y.near(...at), f = y.lap(s, 0), l = -y.wall(s, -1) - 3.4, r = y.wall(s, 1) + 3.4, m = (l + r) / 2, L = r - l;
  if (Math.abs(((s + 0.5) % 1) - 0.5) * y.road.L < 170) return;
  f.box(0, high, m, w, 0.5, L, color, METAL); f.box(0, high + 3, m, w + 0.6, 0.3, L + 1, color, METAL);
  if (glass) for (const q of [-1, 1]) f.box((q * w) / 2, high + 1.6, m, 0.12, 2.6, L, 0x7d97a5, CURTAIN);
  for (const z of [l, r]) { f.box(0, high / 2, z, w * 0.8, high, 1.1, color, METAL); f.box(0, (high + 3) / 2 - 1, z + Math.sign(z) * 3, w + 0.6, high + 5, 4.2, 0x9ca6ab, CURTAIN); }
  for (const q of [-1, 1]) for (let z = l; z < r - 1; z += 5) f.beamTo([(q * w) / 2, high, z], [(q * w) / 2, high + 3, Math.min(r, z + 5)], 0.12, color);
}

function spa(y: Yard) {
  // the old pits and their stand on the way down to Eau Rouge
  y.along([-250, -1120], [70, -760], 1, 7, 60, 12, { seat: 0x7d8790, roof: 0x3f4a55, high: 5, lift: 5 });
  // the stands around the climb
  y.along([160, -650], [215, -560], -1, 9, 44, 20, { seat: 0xc0392b });
  y.along([110, -735], [160, -690], -1, 12, 30, 16, { seat: 0x2d5fa8 });
  y.along([-390, -1190], [-330, -1160], -1, 12, 40, 18, { seat: 0xc7a52b, roof: 0xe6e6e2 });
  const f = y.at(-235, -980, 12, 1.05);
  if (f) {
    f.box(0, 6, 0, 150, 12, 17, 0xd9dcdd, WINDOWS); f.box(0, 13.5, 0, 146, 3.4, 15, 0x7f95a1, CURTAIN);
    f.sheet((u, v) => [(u - 0.5) * 162, 16 + Math.sin(v * Math.PI) * 2.4 + v * 2, (0.5 - v) * 27], 6, 8, 0xe9ecec, METAL, true);
  }
  for (const [x, z, a] of [[-40, -820, 0.3], [70, -845, 0.5], [-330, -1290, 0.1], [300, -520, 1]] as const) chalet(y, x, z, a);
}
function chalet(y: Yard, x: number, z: number, a: number, wall = 0xe6dfd0, roof = 0x40464d) {
  const f = y.at(x, z, 9, a);
  if (!f) return;
  f.box(0, 2.4, 0, 13, 7, 9, wall, WINDOWS);
  f.face([[-7.2, 5.4, 5.4], [7.2, 5.4, 5.4], [7.2, 10, 0], [-7.2, 10, 0]], roof); f.face([[7.2, 5.4, -5.4], [-7.2, 5.4, -5.4], [-7.2, 10, 0], [7.2, 10, 0]], roof);
  for (const s of [-1, 1]) f.face(s > 0 ? [[6.5, 5.9, 4.5], [6.5, 5.9, -4.5], [6.5, 9.8, 0]] : [[-6.5, 5.9, -4.5], [-6.5, 5.9, 4.5], [-6.5, 9.8, 0]], 0x6f5138);
}

function budapest(y: Yard) {
  // new main building behind the pits, long stand across the straight, water slides over the hill
  const f = y.lap(0.995, 46);
  f.box(0, 9, 0, 126, 20, 18, 0xd4d8d9, CURTAIN);
  f.sheet((u, v) => [(u - 0.5) * 150, 20 + Math.sin(u * Math.PI) * 4 + v * 2.5, 13 - v * 30], 12, 3, 0xe9ebea, METAL, true);
  for (const x of range(-66, 66, 22)) f.tube([[x, 0, -13], [x * 1.04, 20 + Math.sin((x / 150 + 0.5) * Math.PI) * 4, -15]], 0.35, white, 6, METAL);
  tower(f.at(72, 0, 0), circle(5, 12), 32, 0xaebbc2, { crown: 3 });
  const s = y.put(110, -885);
  s.lathe([[1.4, -2], [1.4, 21]], 8, 0xd5d9da); s.box(0, 21, 0, 6, 0.6, 6, 0x6b7378); s.sheet((u, v) => [Math.cos(-u * 6.283) * 4.6 * (1 - v), 23.4 + v * 3, Math.sin(-u * 6.283) * 4.6 * (1 - v)], 8, 1, 0xd9452f);
  [0xe04a2f, 0x2f7de0, 0xf0b52c].forEach((c, k) => s.tube(range(0, 1, 0.04).map((t) => { const a = t * 9 + k * 2.1, r = 5 + t * 13; return [Math.cos(a) * r, 20.5 - t * 19, Math.sin(a) * r] as V; }), 0.9, c, 6));
  y.along([310, 480], [330, 300], -1, 10, 44, 16, { seat: 0x2f7d52 });
  y.along([-560, 60], [-600, -10], -1, 12, 40, 18, { seat: 0xb63a32 });
}

function zandvoort(y: Yard) {
  // orange stands in the banked corners, dunes with marram, the town and the wind farm at sea
  const orange = 0xe8731c;
  y.along([-140, -455], [-100, -400], -1, 9, 42, 24, { seat: orange, rake: 0.7 });
  y.along([-250, -30], [-160, -60], 1, 8, 40, 26, { seat: orange, rake: 0.7 });
  y.along([-215, 370], [-420, 300], 1, 9, 46, 28, { seat: orange, rake: 0.72 });
  y.along([-430, 200], [-380, 50], 1, 9, 46, 22, { seat: orange, rake: 0.65 });
  for (const [x, z, h, a] of [[-905, 640, 58, 1.1], [-860, 760, 44, 0.3], [-1010, 880, 36, 1.2], [-930, 960, 30, 0.6]] as const) tower(y.put(x, z, a), block(34, 15), h, 0xe3ded2, { kind: BALCONY });
  const [lx, lz] = y.geo(52.3719, 4.5268), water = y.put(lx, lz); water.lathe([[4.4, -2], [3.6, 30], [6.4, 36], [6.4, 45], [0, 51]], 14, 0x9c5a46, WINDOWS);
  const rnd = seeded(1948), sand = new T.Color(0xa8915f), marram = new T.Color(0x5b6338), mix = new T.Color();
  for (let k = 0, n = 0; k < 900 && n < 170; k++) {
    const r = 13 + rnd() * 17, h = r * (0.2 + rnd() * 0.13), q = y.lap(rnd(), (rnd() < 0.5 ? -1 : 1) * (y.road.w + 14 + r + rnd() * rnd() * 170)).world(0, 0, 0), x = q[0] - y.centre.x, z = q[2] - y.centre.z;
    if (y.clear(x, z, r * 1.6 + 6) < r * 1.6 + 2 || y.taken(x, z, r) || y.wet(x, z) > 0.05) continue;
    n++; y.take(x, z, r * 0.8);
    const f = y.put(x, z, rnd() * 6.28), a = rnd() * 6, b = rnd() * 6;
    f.sheet((u, v) => { const t = -u * Math.PI * 2, w = r * (1 - v) * (1 + 0.16 * Math.sin(t * 2 + a) + 0.09 * Math.sin(t * 5 + b)), g = f.world(Math.cos(t) * w * 1.25, 0, Math.sin(t) * w); return [Math.cos(t) * w * 1.25, y.height(g[0] - y.centre.x, g[2] - y.centre.z) - f.world(0, 0, 0)[1] - 0.4 + (h + 0.4) * v * v * (3 - 2 * v) + 0.25 * v * Math.sin(t * 4 + v * 9 + b), Math.sin(t) * w]; }, 13, 6, (u, v) => mix.copy(marram).lerp(sand, Math.min(1, Math.max(0, 0.42 + 0.5 * Math.sin(u * 19 + a) * Math.sin(v * 7 + b) + (v > 0.8 ? 0.2 : 0)))).getHex());
  }
  y.b.into = 'far';
  for (let k = 0; k < 24; k++) {
    const f = y.put(-4600 - (k % 6) * 330, -2600 + Math.floor(k / 6) * 620 + (k % 6) * 150, 1.2, y.level);
    f.lathe([[2.4, 0], [1.4, 82]], 5, 0xe6e9ea);
    for (let b = 0; b < 3; b++) { const a = k * 0.7 + b * 2.094; f.tube([[0, 82, 1.5], [Math.cos(a) * 52, 82 + Math.sin(a) * 52, 1.5]], (t) => 1.9 - t * 1.5, 0xeef0f0, 3); }
  }
  y.b.into = 'near';
  flag(y.put(-300, -330), 22, 11, 7, (_u, v) => (v < 0.33 ? 0xae1c28 : v < 0.67 ? 0xf4f4f4 : 0x21468b));
}

function monza(y: Yard) {
  // the old banking on its concrete legs, broken where the road passes under or beside it
  for (const line of y.lines) {
    const p: [number, number][] = []; for (let k = 0; k < line.length; k += 2) p.push([line[k], line[k + 1]]);
    let cross = 0; for (let k = 2; k < p.length; k++) cross += (p[k - 1][0] - p[k - 2][0]) * (p[k][1] - p[k - 1][1]) - (p[k - 1][1] - p[k - 2][1]) * (p[k][0] - p[k - 1][0]);
    const out = cross > 0 ? -1 : 1, pts: { x: number; z: number; a: number }[] = [];
    for (let k = 1; k < p.length; k++) { const [ax, az] = p[k - 1], [bx, bz] = p[k], l = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax); for (let d = 0; d < l; d += 11) pts.push({ x: ax + ((bx - ax) * d) / l, z: az + ((bz - az) * d) / l, a }); }
    const end = p[p.length - 1]; pts.push({ x: end[0], z: end[1], a: pts[pts.length - 1].a });
    let clear = pts.map((q) => Math.min(...[-7, 0, 9].map((t) => y.clear(q.x - Math.sin(q.a) * t * out, q.z + Math.cos(q.a) * t * out, 14))) > 2);
    if (pts.length < 4) continue;
    clear = clear.map((v, i) => v && (clear[i - 1] !== false || clear[i + 1] !== false));
    for (let i = 1; i < pts.length; i++) {
      if (!clear[i - 1] || !clear[i]) continue;
      const m = [pts[i - 1], pts[i]].map((q) => { const nx = -Math.sin(q.a) * out, nz = Math.cos(q.a) * out; return { q, nx, nz, y: y.height(q.x, q.z) }; });
      const g = y.put(0, 0, 0, 0), at = (k: number, v: number, drop = 0): V => { const { q, nx, nz, y: h } = m[k], t = -5 + v * 11; return [q.x + nx * t, h + 0.6 + Math.pow(v, 1.9) * 7.4 - drop, q.z + nz * t]; };
      g.sheet((u, v) => { const a = at(0, out > 0 ? v : v), b = at(1, v); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }, 1, 5, 0x8b877d, STONE, true, [11, 0]);
      const a = at(0, 1), b = at(1, 1);
      g.tube([[a[0], a[1] + 0.8, a[2]], [b[0], b[1] + 0.8, b[2]]], 0.12, 0x7e8488, 4, METAL);
      g.tube([a, b], 0.3, 0x9a958a, 4, STONE);
      for (const v of [0.55, 0.96]) { const t = at(0, v, 0.3); g.box(t[0], (t[1] + m[0].y) / 2 - 0.5, t[2], 0.6, Math.max(0.5, t[1] - m[0].y + 1), 0.6, 0x99948a, STONE); }
      y.take(pts[i].x, pts[i].z, 9);
    }
  }
  // the banking crosses over the road on a flat deck between Lesmo and Ascari
  const over = y.put(225.5, -201.5, Math.atan2(17, 13), y.height(225.5, -201.5) + 1);
  const foot = (s: number) => { for (let d = 9; d < 40; d += 1) if ([-6, 0, 6].every((v) => { const q = over.world(s * d, 0, v); return y.clear(q[0] - y.centre.x, q[2] - y.centre.z, 14) > 1.6; })) return d; return 0; };
  const left = foot(-1), right = foot(1);
  if (left && right) {
    const L = left + right + 5, mid = (right - left) / 2, old = 0x9a958a;
    over.box(mid, 6.7, 0, L, 1.1, 12.4, old, STONE);
    for (const s of [-1, 1]) {
      over.box(mid, 7.8, s * 6, L, 1.1, 0.35, 0xb3aea2, STONE); over.box(mid, 6.2, s * 4.4, L, 0.8, 0.7, 0x858177, STONE);
      const x = s < 0 ? -left - 1.2 : right + 1.2; over.box(x, 2.9, 0, 1.5, 7.4, 12, old, STONE);
      over.box(x + s * 7, 2.2, 0, 13, 7.6, 11.4, 0x8d897f, STONE);
    }
    y.view([225, -201], [260, -150], 14); y.view([225, -201], [190, -240], 14);
  }
  // the round podium that hangs over the pit lane exit
  const f = y.lap(62 / y.road.L, y.road.w + 6);
  f.lathe([[5.8, 9.6], [6.1, 9.9], [6.1, 10.6], [5.9, 10.6], [0, 10.65]], 20, 0xd9dcdc, METAL);
  for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.283; f.tube([[Math.cos(a) * 5.9, 10.6, Math.sin(a) * 5.9], [Math.cos(a) * 5.9, 11.7, Math.sin(a) * 5.9]], 0.05, white, 3, METAL); }
  f.box(0, 9.7, 8, 3.2, 0.8, 9, 0xc9cdce, METAL); f.box(0, 5, 12.5, 6, 12, 4, 0xdadddc, WINDOWS);
  [0x1f7f4c, 0xf4f4f4, 0xc9201e].forEach((c, k) => f.box(-1.7 + k * 1.7, 9.9, -6.02, 1.7, 0.8, 0.16, c));
  // scoreboard towers and the long concrete stands
  for (const [x, z] of [[-389, 172], [-442, 756]] as const) { const t = y.at(x, z, 4, 1.5); if (t) { mast(t, 26, 3.4, 0x9aa1a5, 0.9); t.box(0, 27.5, 0, 9, 6, 1.4, 0x15191d); t.box(0, 31.2, 0, 9, 1.2, 1.5, 0xc9201e); } }
  y.along([-404, 420], [-390, 180], -1, 14, 60, 22, { seat: 0x8f958f, roof: 0xd8d9d4, high: 6 });
  y.along([-175, 1160], [-300, 1240], -1, 14, 50, 18, { seat: 0x8c9196 });
  y.along([-420, 1050], [-440, 860], -1, 14, 50, 16, { seat: 0x8c9196 });
  flag(y.put(-350, 520), 22, 11, 7, (u) => (u < 0.33 ? 0x009246 : u < 0.67 ? 0xf4f4f4 : 0xce2b37));
}

function madrid(y: Yard) {
  // the big bowl around the banked corner, the four towers of the city, the mast of the fairground
  y.along([-300, -700], [-150, -760], -1, 10, 48, 34, { seat: 0xb7352d, rake: 0.62, roof: 0xe9e7e0, high: 7 });
  y.along([-350, -940], [-150, -800], -1, 10, 48, 34, { seat: 0xb7352d, rake: 0.62 });
  y.along([-150, -990], [-150, -800], -1, 10, 48, 34, { seat: 0xd0a63a, rake: 0.62 });
  y.b.into = 'far';
  const [tx, tz] = y.geo(40.4765, -3.6873), k = 0.86;
  tower(y.put(tx * k, tz * k, 0.2), block(42, 36), 236, 0x9fb2bd, { crown: 14 });
  tower(y.put(tx * k + 20, tz * k - 130, 0.2), circle(23, 14), 236, 0x7f97a5);
  tower(y.put(tx * k + 34, tz * k - 250, 0.4), block(36, 36), 249, 0xb9c4c9, { taper: 0.25 });
  tower(y.put(tx * k + 48, tz * k - 380, 0.2), block(44, 22), 224, 0xd1d3cf, { kind: WINDOWS });
  y.b.into = 'near';
  const t = y.at(-300, -270, 5); if (t) { mast(t, 42, 4, 0xc9cfd2); }
  flag(y.put(120, 760), 34, 15, 10, (_u, v) => (v < 0.25 || v > 0.75 ? 0xaa151b : 0xf1bf00));
}

function barcelona(y: Yard) {
  const seat = 0xc4452f;
  // the main stand under its white wing, held by cables from tall masts
  const f = y.lap(0.998, -y.wall(0, -1) - 30);
  f.sheet((u, v) => [(u - 0.5) * 178, 19.5 + v * 3.2 + Math.sin(u * Math.PI) * 1.2, 5 + (v - 0.5) * 26], 10, 3, 0xe9ebea, METAL, true);
  for (const x of range(-80, 80, 32)) { f.tube([[x, 0, -9], [x, 34, -10]], 0.5, white, 7, METAL); for (const [a, b] of [[-14, 17], [14, 17], [0, 2]]) f.tube([[x, 33, -10], [x + a, 21, b]], 0.09, 0xd9dcdd, 3, METAL); }
  y.along([-90, 480], [-200, 495], 1, 14, 46, 20, { seat });
  y.along([-420, 540], [-470, 450], -1, 15, 46, 16, { seat });
  y.along([300, -330], [90, -470], -1, 14, 44, 18, { seat, roof: 0xe6e8e6 });
  y.along([-240, 80], [-330, 200], 1, 14, 40, 16, { seat });
  const w = y.at(40, -190, 9); if (w) { w.lathe([[2.2, -2], [1.7, 24], [6, 29], [6.4, 33], [6, 34], [0, 35.5]], 14, 0xdad8d0); }
  flag(y.put(-20, 90), 30, 14, 9, (_u, v) => (Math.floor(v * 9) % 2 ? 0xda121a : 0xfcdd09));
}

function mugello(y: Yard) {
  const red = 0xb9252b;
  y.along([330, -640], [380, -720], -1, 16, 44, 16, { seat: red });
  y.along([500, -350], [440, -190], -1, 14, 44, 16, { seat: red });
  y.along([-330, 510], [-420, 470], 1, 14, 40, 14, { seat: 0x9da3a5 });
  const f = y.lap(0.99, -y.wall(0, -1) - 28); f.sheet((u, v) => [(u - 0.5) * 140, 18.6 + v * 2.2, 3 + (v - 0.5) * 22], 1, 2, 0xd9dbd8, METAL, true); for (const x of range(-66, 66, 22)) f.tube([[x, 0, -8], [x, 19, -8]], 0.35, white, 6, METAL);
  // farmhouses and cypress avenues on the slopes
  for (const [x, z, a] of [[-565, -300, 0.4], [640, -60, 1.1], [-640, 250, 0.2], [250, 640, 0.8], [620, -560, 0.4], [-180, -620, 1.3]] as const) {
    const h = y.at(x, z, 13, a); if (!h) continue;
    h.box(0, 2.5, 0, 17, 9, 11, 0xdcb98a, WINDOWS); h.box(11, 1.5, 1, 9, 7, 8, 0xd3ad7c, WINDOWS, 0xa6603f);
    h.face([[-9, 6.8, 6.2], [9, 6.8, 6.2], [9, 9.6, 0], [-9, 9.6, 0]], 0xa6603f); h.face([[9, 6.8, -6.2], [-9, 6.8, -6.2], [-9, 9.6, 0], [9, 9.6, 0]], 0xa6603f);
    for (let k = 0; k < 9; k++) h.lathe([[0.5, -1], [1.1, 2], [0.9, 7], [0, 12 + (k % 3)]], 6, 0x24331f, PLAIN, -16 - k * 6, 8 + (k % 2) * 7);
  }
  flag(y.put(60, 120), 22, 11, 7, (u) => (u < 0.33 ? 0x009246 : u < 0.67 ? 0xf4f4f4 : 0xce2b37));
}

function hockenheim(y: Yard) {
  // the stadium: high stands on every side of the last corners
  const o = { rake: 0.62, lift: 4 };
  y.along([-300, 140], [-380, 170], -1, 10, 46, 30, { ...o, seat: 0x3a5f94 });
  y.along([-385, 250], [-240, 390], -1, 10, 46, 30, { ...o, seat: 0x3a5f94 });
  y.along([-260, 440], [-400, 450], -1, 10, 50, 36, { ...o, seat: 0x4b5358, roof: 0xdfe2e2, high: 7 });
  y.along([-420, 400], [-480, 300], -1, 10, 50, 34, { ...o, seat: 0x4b5358, roof: 0xdfe2e2, high: 7 });
  y.along([-600, 40], [-600, -60], -1, 11, 46, 28, { ...o, seat: 0x3a5f94, roof: 0xdfe2e2 });
  y.along([200, -60], [80, -60], -1, 12, 46, 26, { seat: 0x8f979b, roof: 0x24292d, high: 7 });
  const f = y.at(-468, 50, 13, -0.45); if (f) { f.box(0, 8, 0, 26, 18, 22, 0xc6ccce, CURTAIN); f.box(0, 17.6, 0, 30, 0.8, 26, white); f.box(0, 20, 0, 12, 4, 10, 0x15191d); }
}

function imola(y: Yard) {
  // the glass tower at the end of the pits
  const f = y.at(84, -377, 11, 0); if (f) { f.box(0, 13, 0, 20, 28, 14, 0x8fa6b2, CURTAIN); f.box(0, 27.6, 0, 23, 0.9, 17, white); f.box(0, 29.6, 0, 9, 3.4, 7, 0xd9dcdc); for (const y0 of [7, 14, 21]) f.box(0, y0, 0, 21.4, 0.6, 15.4, white); }
  y.along([-810, 510], [-740, 520], -1, 14, 46, 18, { seat: 0xb7352d });
  y.along([960, -400], [900, -430], 1, 14, 40, 20, { seat: 0x8f979b });
  y.along([930, -330], [980, -340], 1, 12, 36, 18, { seat: 0x8f979b });
  flag(y.put(300, -235), 20, 10, 6.5, (u) => (u < 0.33 ? 0x009246 : u < 0.67 ? 0xf4f4f4 : 0xce2b37));
  // poplars along the river
  const r = y.near(-560, -20);
  for (let k = 0; k < 26; k++) { const p = y.lap(r - 0.06 + k * 0.006, (y.wall((r - 0.06 + k * 0.006 + 1) % 1, 1) + 18) * 1), a = p.x - y.centre.x, b = p.z - y.centre.z; if (y.clear(a, b, 12) > 3 && y.wet(a, b) < 0.2) p.lathe([[0.4, -1], [0.4, 2], [2.2, 6], [1.9, 14], [0, 23 + (k % 4)]], 7, 0x3d5226); }
}

/** A flame of glass: three storeys-high petals leaning together. */
function flame(f: Frame, h: number, lit: boolean) {
  const color = 0x86a3b4;
  f.sheet((u, v) => {
    const a = -u * Math.PI * 2, belly = Math.pow(Math.sin(Math.PI * Math.min(1, 0.2 + v * 0.8)), 0.8), r = 27 * (0.86 * belly + 0.05) * (1 - 0.32 * v), pinch = 1 - 0.45 * Math.abs(Math.sin(a));
    return [Math.cos(a) * r * 1.18 + v * v * 13, v * h, Math.sin(a) * r * pinch];
  }, 18, 16, color, lit ? SCREEN : CURTAIN, false, lit ? [1, 1] : [130, h]);
  f.tube(range(0, 1, 0.1).map((v) => [27 * (0.86 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.2 + v * 0.8)), 0.8) + 0.05) * (1 - 0.32 * v) * 1.18 + v * v * 13, v * h, 0] as V), 0.9, 0xdfe6e9, 4, METAL);
}

function baku(y: Yard) {
  y.b.into = 'far';
  for (const [x, z, h, a] of [[-1305, 1169, 182, 0.6], [-1328, 998, 161, 2.7], [-1399, 1079, 165, 4.5]] as const) { const f = y.put(x, z, a); flame(f, h, y.night); f.box(0, 4, 0, 74, 16, 58, 0xc9cfd1, CURTAIN); }
  const [tx, tz] = y.geo(40.3411, 49.8261), t = y.put(tx, tz);
  t.lathe([[13, -4], [7.5, 40], [5, 150], [5, 172], [13, 178], [13.5, 190], [8, 196], [3.4, 200], [2.6, 240], [0.8, 245], [0.5, 310]], 12, 0xd6d6d0); t.lathe([[13.8, 180], [13.8, 187]], 14, y.night ? 0x4aa8ff : 0x32424c, y.night ? GLOW : CURTAIN);
  y.b.into = 'near';
  // Maiden Tower: ribbed stone drum with its long buttress
  const m = y.at(-427, 387, 13, -0.15);
  if (m) {
    for (let k = 0; k < 14; k++) m.lathe([[8.25, -1.5 + k * 2.2], [8.5, 0.2 + k * 2.2], [8.15, 0.7 + k * 2.2]], 22, 0xc9a877, STONE);
    m.box(9.5, 13.5, 0, 9, 30, 5, 0xc4a272, STONE); m.lid(circle(8.2, 22), 29.4, 0xb59468, STONE);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; m.box(Math.cos(a) * 7.9, 30, Math.sin(a) * 7.9, 1.2, 1.4, 1.2, 0xc9a877, STONE); }
  }
  castle(y, [-440, 270], [-770, 190]);
  castle(y, [-930, 260], [-960, 620]);
  // House of Government: arcades, stepped towers
  const g = y.at(883, -464, 46, -0.41);
  if (g) {
    g.box(0, 14, 0, 100, 32, 50, 0xd9c08f, WINDOWS, 0xb39c74);
    for (const [x, z] of [[-40, -20], [40, -20], [-40, 20], [40, 20], [0, 0]]) { g.box(x, 22, z, 19, 50, 17, 0xe0c99a, WINDOWS); g.box(x, 49, z, 14, 6, 12, 0xe0c99a, STONE); g.box(x, 54, z, 8, 5, 7, 0xd2b987, STONE); }
    for (const x of range(-44, 44, 8)) { g.box(x, 10, 26, 1.6, 22, 2.4, 0xeedcb4, STONE); g.box(x, 10, -26, 1.6, 22, 2.4, 0xeedcb4, STONE); } g.box(0, 21.4, 0, 104, 1.4, 56, 0xeedcb4, STONE);
  }
  const c = y.at(-567, 1083, 34, 0.16);
  if (c) { c.sheet((u, v) => { const a = v * 5.3 - 0.4, r = 13 - v * 6.5; return [(u - 0.5) * 118, 14 + Math.sin(a) * r, Math.cos(a) * r]; }, 6, 22, (u, v) => ([0x9c2f2a, 0xc9a24a, 0x31476b, 0xb84a33][Math.floor(u * 24 + Math.floor(v * 14) * 1.5) % 4]), PLAIN, true); c.box(0, 5, 0, 110, 10, 16, 0x8fa3ad, CURTAIN); }
  const [wx, wz] = y.geo(40.3557, 49.8438), w = y.at(wx, wz, 16, -0.9); if (w) wheel(w, 28, 30, { rim: white, cabin: 0xdfe5e8, legs: white, glow: y.night ? 0x35a7ff : undefined });
  const [hx, hz] = y.geo(40.3443, 49.8502), h = y.put(hx, hz, 0.4, Math.max(y.level + 2, y.height(hx, hz)));
  h.sheet((u, v) => { const a = -u * 6.283, b = v * Math.PI * 0.5; return [Math.cos(a) * 82 * Math.cos(b * 0.9), 3 + Math.sin(b) * 27 + Math.sin(a * 9) * 1.4 * (1 - v), Math.sin(a) * 58 * Math.cos(b * 0.9)]; }, 36, 5, 0xc3d2da, y.night ? SCREEN : CURTAIN, false, [1, 0.6]);
  flag(y.put(...y.geo(40.3447, 49.8420), 0), 162, 70, 35, (_u, v) => (v < 0.33 ? 0x00b5e2 : v < 0.67 ? 0xef3340 : 0x509e2f));
  y.fleet(-380, 700, 700, 1100, 8, [14, 34], 0.5, 1);
}
/** The wall of the old town: crenellated stone with half-round towers, just behind the barrier. */
function castle(y: Yard, from: [number, number], to: [number, number]) {
  let a = y.near(...from), b = y.near(...to);
  if ((((b - a) % 1) + 1) % 1 > 0.5) [a, b] = [b, a];
  if (b < a) b += 1;
  const L = y.road.L, n = Math.round(((b - a) * L) / 5), gold = 0xcdb080;
  // the old town lies on the side of its centre
  const probe = y.lap((a + b) / 2, 30), side = Math.hypot(probe.x - y.centre.x + 640, probe.z - y.centre.z - 420) < Math.hypot(y.lap((a + b) / 2, -30).x - y.centre.x + 640, y.lap((a + b) / 2, -30).z - y.centre.z - 420) ? 1 : -1;
  for (let k = 0; k < n; k++) {
    const share = (a + ((b - a) * (k + 0.5)) / n) % 1, t = side * (y.wall(share, side) + 3.4), f = y.lap(share, t), x = f.x - y.centre.x, z = f.z - y.centre.z;
    if (y.clear(x, z, 12) < 1.2) continue;
    f.box(0, 3.2, 0, 5.5, 11, 1.8, gold, STONE);
    for (const q of [-1.7, 0, 1.7]) f.box(q, 9.3, -side * 0.5, 0.95, 1.4, 0.8, gold, STONE);
    if (k % 7 === 3 && y.clear(x, z, 12) > 1.8) { const p = f.at(0, 0, side * 1.4); p.lathe([[3.3, -3], [3, 11.4], [3.3, 11.6], [3.3, 12.2]], 12, gold, STONE); p.lid(circle(3.2, 12), 12, 0xb59468, STONE); for (let j = 0; j < 9; j++) { const q = (j / 9) * 6.283; p.box(Math.cos(q) * 3, 12.8, Math.sin(q) * 3, 0.8, 1.3, 0.8, gold, STONE); } }
    y.take(x, z, 4);
  }
}

/** Umbrella pine: bare leaning trunk, flat dark crown in a few cushions. */
function pine(y: Yard, x: number, z: number, h: number, k: number) {
  if (y.clear(x, z, 14) < 6 || y.wet(x, z) > 0.3) return;
  const f = y.put(x, z, k * 1.7), r = h * 0.42;
  f.tube([[0, -1, 0], [h * 0.03, h * 0.45, 0], [h * 0.08, h * 0.86, h * 0.02]], (t) => 0.42 - t * 0.2, 0x6d5442, 5);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + k, q = r * 0.42, w = r * (0.62 + 0.12 * ((i * 7 + k) % 3)), cx = h * 0.08 + Math.cos(a) * q, cz = Math.sin(a) * q, base = h * (0.82 + 0.02 * (i % 3)); f.tube([[h * 0.06, h * 0.66, 0], [cx, base + 0.4, cz]], 0.14, 0x6d5442, 3); f.lathe([[w * 0.3, base], [w, base + h * 0.05], [w * 0.86, base + h * 0.12], [w * 0.4, base + h * 0.17], [0, base + h * 0.18]], 8, i % 2 ? 0x34482a : 0x3d5230, PLAIN, cx, cz); }
  y.take(x, z, 2.5);
}

function misano(y: Yard) {
  const blue = 0x2f6fb5, o = { seat: blue, rake: 0.55 };
  // the covered main stand with its white masts, the tower by the start
  const f = y.lap(0.997, -y.wall(0, -1) - 25);
  f.sheet((u, v) => [(u - 0.5) * 170, 20 + v * 3 + 1.4 * Math.abs(Math.sin(u * Math.PI * 5)), 6 - v * 25], 30, 3, 0xf1f3f3, METAL, true);
  for (const x of range(-85, 85, 34)) { f.tube([[x, -2, 7], [x, 31, 8]], 0.42, white, 6, METAL); for (const d of [-13, 13]) f.tube([[x, 30, 8], [x + d, 22, -14]], 0.1, white, 3, METAL); }
  const t = y.at(80, -160, 8, 0.7) ?? y.at(140, 60, 8, 0.7); if (t) { t.box(0, 14, 0, 7, 30, 7, 0xe7e9e8, WINDOWS); for (const s of [-1, 1]) t.box(s * 3.8, 14, 0, 0.8, 32, 7.6, blue, METAL); t.prism(circle(8, 14), 29, 34, 0x8fa9b6, CURTAIN, white); t.box(0, 34.4, 0, 18, 0.7, 18, white); mast(t.at(0, 34.6, 0), 12, 1.4, 0xd5dadc); }
  y.stand(-169, 32, 0.78, 88, 26, o); y.stand(-431, 483, -2.9, 140, 14, o); y.stand(-36, 336, 2.3, 90, 18, o); y.stand(429, -56, -1.83, 110, 16, o); y.stand(386, -148, 0.72, 74, 18, o); y.along([470, 20], [540, -60], -1, 12, 42, 20, { ...o, roof: 0xf1f3f3 });
  // hotels along the beach, the wheel on the sea front, umbrellas pines by the car parks
  y.b.into = 'far';
  for (let k = 0; k < 46; k++) { const d = -1900 + k * 84, x = 1250 + d * 0.62 + ((k * 37) % 60), z = -1330 + d * 0.78 + ((k * 53) % 40); if (y.wet(x, z) > 0.2) continue; tower(y.put(x, z, 0.9), block(30 + (k % 3) * 8, 15), 17 + ((k * 7) % 5) * 5, [0xf0ece2, 0xe6dcc8, 0xd9e2e6, 0xf3e6d2][k % 4], { kind: BALCONY }); }
  y.b.into = 'near';
  for (let k = 0; k < 34; k++) pine(y, -640 + ((k * 263) % 1300), -420 + ((k * 171) % 1000), 11 + (k % 4) * 1.5, k);
  flag(y.put(120, 140), 24, 12, 7.6, (u) => (u < 0.33 ? 0x009246 : u < 0.67 ? 0xf4f4f4 : 0xce2b37));
}

function vallelunga(y: Yard) {
  const f = y.at(90, 133, 30, 1.44); if (f) { f.box(0, 5, 0, 78, 12, 38, 0xd9dcda, CURTAIN); f.sheet((u, v) => [(u - 0.5) * 92, 12.5 + Math.sin(u * Math.PI) * 5, (0.5 - v) * 48], 12, 3, 0xeceeec, METAL, true); for (const x of range(-42, 42, 14)) for (const s of [-1, 1]) f.tube([[x, -1, s * 22], [x, 14, s * 22]], 0.4, white, 6, METAL); }
  const t = y.at(-20, 575, 6, 0.1); if (t) { t.box(0, 9, 0, 7, 20, 7, 0xe2d8c4, WINDOWS); t.box(0, 20.5, 0, 10, 4, 10, 0x8fa9b6, CURTAIN); t.box(0, 23, 0, 12, 0.7, 12, white); }
  y.stand(-109, 303, 1.44, 66, 14, { seat: 0xb7352d }); y.along([-90, 200], [-70, 300], -1, 12, 44, 16, { seat: 0x2f6f4a, roof: 0xe6e8e6 }); y.along([-90, -640], [30, -640], -1, 14, 40, 12, { seat: 0xb7352d });
  for (let k = 0; k < 95; k++) pine(y, -520 + ((k * 331) % 1100), -820 + ((k * 197) % 1650), 13 + (k % 5) * 1.6, k);
  // a farm on the hill and the lap board
  for (const [x, z, a] of [[-430, -260, 0.4], [420, -520, 1.2], [470, 380, 0.7], [-420, 520, 0.2]] as const) chalet(y, x, z, a, 0xdcb98a, 0xa6603f);
  flag(y.put(-20, 480), 22, 11, 7, (u) => (u < 0.33 ? 0x009246 : u < 0.67 ? 0xf4f4f4 : 0xce2b37));
}

export const europe: Record<string, (y: Yard) => void> = {
  'mc-1929': monaco, 'at-1969': spielberg, 'gb-1948': silverstone, 'be-1925': spa, 'hu-1986': budapest, 'nl-1948': zandvoort,
  'it-1922': monza, 'es-2026': madrid, 'es-1991': barcelona, 'it-1914': mugello, 'de-1932': hockenheim, 'it-1953': imola, 'az-2016': baku, 'it-1972': misano, 'it-1951': vallelunga,
};
