import { BALCONY, CURTAIN, GLOW, HALL, METAL, PLAIN, SCREEN, SEATS, STONE, WINDOWS, type Frame, type V } from './build';
import type { Yard } from './index';
import { block, circle, flag, lattice, mast, range, tower, wheel } from './parts';

const white = 0xeceeec, TAU = Math.PI * 2;

function singapore(y: Yard) {
  const lit = (c: number) => (y.night ? c : undefined);
  // the big wheel over its round hall
  const w = y.at(542, 151, 20, 2.48);
  if (w) { wheel(w, 76, 28, { rim: 0xdfe5e8, cabin: 0xcfe2ec, legs: white, hub: 88, glow: lit(0x6f7dff), size: [4, 4, 7] }); w.lathe([[34, -1], [34, 11], [35.5, 11.4], [35.5, 12.6], [20, 13.4], [0, 13.6]], 32, 0xa9bcc6, CURTAIN); }
  // Marina Bay Sands: three towers, each of two slabs that lean together, and the long deck
  const row = -1.16;
  for (const [x, z] of [[215, 901], [259, 800], [303, 699]] as const) {
    const f = y.put(x, z, row, y.level + 2), H = 191;
    for (const s of [-1, 1]) {
      const lean = (v: number) => (s < 0 ? -5.5 : 5.5 + 23 * Math.pow(Math.max(0, 1 - v * 1.55), 1.5)), half = 5.4, wide = (v: number) => 31 - 3 * v;
      f.sheet((u, v) => [(s > 0 ? u - 0.5 : 0.5 - u) * -2 * wide(v) * -1, v * H, lean(v) + s * half], 1, 12, 0xb9c6cc, s < 0 ? CURTAIN : BALCONY, true, [62, H]);
      f.sheet((u, v) => [(s > 0 ? 0.5 - u : u - 0.5) * 2 * wide(v), v * H, lean(v) - s * half], 1, 12, 0x8d999f, CURTAIN, true, [62, H]);
      for (const e of [-1, 1]) f.sheet((u, v) => [e * wide(v), v * H, lean(v) + (u - 0.5) * half * 2], 1, 12, 0xd5d9d8, METAL, true);
    }
    f.box(0, H + 1.5, 2, 58, 5, 27, 0xc9d0d2, CURTAIN);
  }
  const deck = y.put(262, 792, row, y.level + 2), hull = (u: number) => 19 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 3.2)), 0.55);
  deck.sheet((u, v) => { const a = Math.PI * (1 - v); return [(u - 0.5) * 342 - 10, 204 - Math.sin(a) * 8.5 * Math.min(1, hull(u) / 12), Math.cos(a) * hull(u) + 2]; }, 28, 6, 0xd9dedf, METAL, true);
  deck.sheet((u, v) => [(u - 0.5) * 342 - 10, 204.4, (0.5 - v) * 2 * hull(u) + 2], 28, 1, 0x6f7d62);
  deck.tube(range(0, 1, 0.05).map((u) => [(u - 0.5) * 342 - 10, 204.8, -hull(u) + 2] as V), 0.7, y.night ? 0xbfe2ff : white, 4, y.night ? GLOW : METAL);
  deck.box(110, 208, 2, 46, 7, 20, 0xaebdc4, CURTAIN);
  // the low halls along the water with their arched roofs
  for (const [k, z] of [[-1, -92], [0, -92], [1, -92]] as const) { const f = deck.at(k * 118, -204, z); f.box(0, 10, 0, 104, 26, 52, 0xb9c4c8, CURTAIN); f.sheet((u, v) => [(u - 0.5) * 112, 24 + Math.sin(v * Math.PI) * 9, (0.5 - v) * 62], 4, 8, 0xe2e5e5, METAL, true); }
  // the lotus: ten fingers of different length
  const [ax, az] = y.geo(1.2863, 103.8593), l = y.put(ax, az, 0, y.level + 1);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU, h = 30 + 28 * Math.sin(k * 0.62 + 0.3) ** 2, c = Math.cos(a), s = Math.sin(a);
    l.sheet((u, v) => { const r = 8 + v * 31 + v * v * 6, q = (u - 0.5) * (0.3 + v * 0.32) * (1 - v * 0.42), e = 7 + Math.pow(v, 1.7) * h * 0.86 + Math.abs(u - 0.5) * 7 * v; return [Math.cos(a + q) * r, e, Math.sin(a + q) * r]; }, 4, 7, 0xe9ebe9, PLAIN, true);
    l.face([[c * 43 - s * 5, 6 + h * 0.86, s * 43 + c * 5], [c * 43 + s * 5, 6 + h * 0.86, s * 43 - c * 5], [c * 34 + s * 6, 5 + h * 0.66, s * 34 - c * 6], [c * 34 - s * 6, 5 + h * 0.66, s * 34 + c * 6]], 0x5e7480, CURTAIN);
  }
  l.lathe([[30, -2], [30, 0.6]], 24, 0x2b4a56, METAL);
  // the two spiky shells by the bridge
  for (const [x, z, a, r] of [[-343, 154, -0.39, 50], [-300, 61, 0.55, 42]] as const) {
    const f = y.at(x, z, 34, a); if (!f) continue;
    const at = (u: number, v: number): V => { const p = u * TAU, q = (v * Math.PI) / 2, c = Math.pow(Math.cos(q), 0.72); return [Math.cos(p) * r * c, 5 + Math.sin(q) * r * 0.52, Math.sin(p) * r * 0.66 * c]; };
    f.lathe([[r * 1.02, -2], [r * 1.02, 6]], 28, 0x8fa5af, CURTAIN, 0, 0, 1, 0.66);
    f.sheet((u, v) => at(1 - u, v), 28, 9, y.night ? 0xd3b67a : 0x9fa6a4, CURTAIN);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 30; i++) { const u = (i + (j % 2) * 0.5) / 30, v = j / 8.6, p = at(u, v), q = at(u + 0.016, v), m = at(u - 0.016, v), t = at(u, v + 0.075); f.face([q, m, [t[0] * 1.05, t[1] + 2.2, t[2] * 1.05]], 0xc3c5bd, METAL); f.face([m, q, [p[0] * 0.99, p[1] - 0.5, p[2] * 0.99]], 0x8b8d86, METAL); }
  }
  // white trusses of the old bridge, on both sides of the road
  const at = y.near(...y.geo(1.28675, 103.8533));
  for (const s of [-1, 1]) for (const k of [0, 1, 2]) {
    const own = at + ((k - 1) * 24) / y.road.L, f = y.lap(own, s * (Math.max(y.wall(own, s), y.wall(own - 12 / y.road.L, s), y.wall(own + 12 / y.road.L, s)) + 1.6)), arc = (x: number) => 1.2 + 6 * (1 - (x / 12) ** 2);
    if ([-12, -6, 0, 6, 12].some((x) => { const p = f.world(x, 0, 0); return y.clear(p[0] - y.centre.x, p[2] - y.centre.z, 8) < 0.9; })) continue;
    f.tube(range(-12, 12, 3).map((x) => [x, arc(x), 0] as V), 0.38, white, 5, METAL); f.box(0, 0.7, 0, 24, 0.8, 0.5, white, METAL);
    for (const x of range(-9, 9, 3)) { f.box(x, arc(x) / 2, 0, 0.3, arc(x), 0.3, white, METAL); f.beamTo([x, 1, 0], [x + 3, arc(x + 3), 0], 0.12, white); }
  }
  // hotel with columns, the lion of the bay, trees of steel
  const m = y.put(-417, 444, 1.2, y.level + 1.4);
  m.lathe([[4, -2], [3.4, 0], [2.6, 1.4], [2, 3.6], [1.7, 5.4], [2, 6.6], [1.5, 8], [0, 8.7]], 12, 0xf0f0ec); m.box(1.7, 6.7, 0, 1.8, 1.4, 1.5, 0xf0f0ec);
  m.tube(range(0, 1, 0.125).map((t) => [2.5 + t * 11, 6.7 + t * 2 - t * t * 9.5, 0] as V), (t) => 0.22 + t * 0.35, y.night ? 0xcfe8ff : 0xe9f3f7, 6, y.night ? GLOW : PLAIN);
  for (const [x, z, h] of [[633, 968, 50], [612, 996, 42], [660, 990, 37], [640, 940, 34], [590, 960, 30], [676, 950, 40]] as const) {
    const f = y.put(x, z, x); f.lathe([[3.4, -2], [2.2, h * 0.55], [2.6, h * 0.72]], 10, 0x5b3a52);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; f.tube([[Math.cos(a) * 2.6, h * 0.6, Math.sin(a) * 2.6], [Math.cos(a) * 6, h * 0.84, Math.sin(a) * 6], [Math.cos(a) * h * 0.4, h, Math.sin(a) * h * 0.4]], 0.24, y.night ? 0xb86bff : 0x8f5f86, 3, y.night ? GLOW : METAL); }
  }
  // stand on the floating platform
  y.stand(...y.geo(1.2893, 103.8583), 0.16, 180, 34, { seat: 0xb4452f, rake: 0.5 });
  for (const [a, b] of [[[330, -190], [330, -30]], [[-120, 110], [-10, 130]]] as [[number, number], [number, number]][]) y.along(a, b, -1, 9, 40, 14, { seat: 0x2d4f86, roof: 0xdfe3e4 });
  y.fleet(-330, 330, 200, 700, 9, [10, 26], 0.5, 2);
}

function suzuka(y: Yard) {
  // the wheel behind the main stand
  const f = y.at(531, -184, 9, 0.5);
  if (f) {
    wheel(f, 24, 24, { rim: 0xd6322a, cabin: 0xf2f2ee, legs: white, hub: 28.5, size: [2.4, 2.6, 2.4] });
    for (const s of [-1, 1]) { const h = f.at(0, 28.5, s * 2.3, s < 0 ? Math.PI : 0); h.sheet((u, v) => { const a = u * TAU, r = (1 - v) * 6.4; return [Math.cos(a) * r, Math.sin(a) * r, 0.1]; }, 28, 1, 0xd6322a); h.box(0, 0.5, 0.2, 7.4, 1.7, 0.14, white); h.box(0, -1.9, 0.2, 5, 0.9, 0.14, white); }
    f.box(0, 1.6, 0, 26, 5, 15, 0xf0f0ea, WINDOWS, 0xd6322a);
  }
  const t = y.at(736, 218, 5); if (t) { t.lathe([[2.5, -2], [2, 24], [4.8, 27], [4.8, 32], [2, 34], [0.4, 36], [0.2, 46]], 14, 0xe9e9e3, METAL); t.lathe([[4.9, 28], [4.9, 31]], 14, 0x2c3a42, CURTAIN); }
  y.seen([0.9, 0.915, 0.925, 0.95, 0.975, 0.99, 0.19, 0.22, 0.245], [531, -184], 10);
  y.view([300, 40], [531, -184]); y.view([420, 80], [531, -184]); y.view([520, 0], [531, -184], 12);
  // coaster on the hill of the park
  const [px, pz] = [640, -330], c = y.at(px, pz, 30, 0.5);
  if (c) {
    const loop = range(0, 1, 1 / 40).map((k) => { const a = k * TAU; return [Math.cos(a) * 44, 9 + 7 * Math.sin(a * 3) + 6 * Math.cos(a), Math.sin(a) * 17] as V; });
    for (const s of [-0.6, 0.6]) c.tube(loop.map((p) => [p[0], p[1], p[2] + s] as V), 0.16, 0x2f6fc0, 4, METAL);
    loop.forEach((p, k) => { if (k % 2 === 0) c.tube([[p[0], -4, p[2]], p], 0.17, white, 4, METAL); });
  }
  const o = { seat: 0x33557f };
  y.along([600, 50], [690, 170], -1, 14, 46, 22, { seat: 0x8c2f2b, rake: 0.6 });
  y.along([420, 230], [330, 180], -1, 12, 42, 18, o);
  y.along([150, 130], [40, 160], -1, 12, 42, 16, o);
  y.along([-790, 40], [-860, 130], -1, 14, 42, 14, o);
  y.along([330, -260], [420, -230], -1, 12, 42, 18, { seat: 0x33557f });
  flag(y.put(660, -40), 24, 11, 7.4, (u, v) => (Math.hypot((u - 0.5) * 1.5, v - 0.5) < 0.31 ? 0xbc002d : 0xf6f6f4));
}

function sakhir(y: Yard) {
  // ten ringed floors under a white tent crown
  const f = y.at(-188, -391, 22);
  if (f) {
    f.lathe([[20, -3], [20, 4], [22, 4.3], [22, 5], [13, 5.4]], 32, 0xe9dfc8, PLAIN); f.lathe([[12.2, 4], [12.2, 41]], 32, 0x9db4bf, CURTAIN);
    for (let k = 0; k < 9; k++) { const h = 8 + k * 4.1, r = 15.6 + (k % 2) * 0.6; f.lathe([[12, h], [r, h + 0.1], [r, h + 1.3], [12, h + 1.5]], 32, 0xf3efe3); if (y.night) f.lathe([[r - 0.6, h - 0.08], [r - 0.5, h]], 32, 0xffcf8c, GLOW); }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; f.tube([[Math.cos(a) * 15, 2, Math.sin(a) * 15], [Math.cos(a) * 15, 43, Math.sin(a) * 15]], 0.7, 0xf3efe3, 6); }
    f.sheet((u, v) => { const a = -u * TAU, tip = Math.abs(Math.cos(a * 4)), r = (20 - v * 18.6) * (0.86 + 0.14 * tip); return [Math.cos(a) * r, 42 + Math.pow(v, 1.5) * 12 + tip * 2.4 * (1 - v), Math.sin(a) * r]; }, 48, 6, 0xf8f6ef, PLAIN, true);
    f.tube([[0, 53, 0], [0, 63, 0]], 0.2, 0xd9dcdc, 5, METAL);
  }
  // square wind towers and tents over the main stand
  const s = y.lap(0.997, -y.wall(0, -1) - 25);
  for (const x of range(-126, 126, 28)) {
    const t = s.at(x, 0, 0);
    for (const [a, b] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) t.box(a, 12, b, 1, 27, 1, 0xf1ead8);
    for (const h of [16, 20.4, 25]) t.box(0, h, 0, 6.6, 0.9, 6.6, 0xf1ead8); t.box(0, 18.2, 0, 4, 3.6, 4, 0x4a4235); t.face([[-3.4, 25.4, 3.4], [3.4, 25.4, 3.4], [0, 30, 0]], 0xf8f6ef); t.face([[3.4, 25.4, 3.4], [3.4, 25.4, -3.4], [0, 30, 0]], 0xf8f6ef); t.face([[3.4, 25.4, -3.4], [-3.4, 25.4, -3.4], [0, 30, 0]], 0xf8f6ef); t.face([[-3.4, 25.4, -3.4], [-3.4, 25.4, 3.4], [0, 30, 0]], 0xf8f6ef);
    if (x < 120) s.sheet((u, v) => { const p = Math.sin(u * Math.PI); return [x + u * 28, 22 - p * 3.4 + 2.2 * Math.sin(v * Math.PI) * (1 - p), 9 - v * 21]; }, 8, 5, 0xf8f6ef, PLAIN, true);
  }
  const o = { seat: 0x9a4a3a, roof: 0xf4f0e4, high: 6 };
  y.along([-270, -60], [-240, 60], 1, 13, 44, 16, o);
  y.along([-20, -560], [-80, -560], -1, 16, 44, 16, o);
  y.along([-140, 640], [-260, 660], -1, 16, 44, 16, o);
  flag(y.put(-190, -330), 40, 20, 12, (u, v) => (u < 0.3 + 0.09 * (1 - Math.abs(((v * 5) % 1) * 2 - 1)) ? 0xf4f4f4 : 0xce1126));
  y.b.into = 'far';
  for (const [x, z] of [[-900, 1500], [1400, 900], [1600, -700], [-300, -1900]] as const) { const t = y.put(x, z); for (let k = 0; k < 5; k++) { t.box(k * 16, 5, (k % 2) * 14, 12, 12, 12, 0xe0cfa8, WINDOWS); } }
}

function shanghai(y: Yard) {
  // two leaves 30 m up, laid across the straight on glass towers
  for (const at of [-138, 128]) {
    const s = (((at / y.road.L) % 1) + 1) % 1, f = y.lap(s, 0), L = y.wall(s, -1) + 34, R = y.wall(s, 1) + 40, mid = (R - L) / 2, half = (R + L) / 2 + 24;
    const leaf = (u: number, v: number, low: number): V => { const q = u * 2 - 1, wide = 19 * Math.pow(Math.max(0, 1 - Math.abs(q) ** 2.6), 0.6); return [(v - 0.5) * 2 * wide * (at < 0 ? 1 : -1), 31 + 3.6 * (1 - q * q) - low * 5.4 * Math.max(0, 1 - q * q) * (1 - (v * 2 - 1) ** 2), mid + q * half]; };
    f.sheet((u, v) => leaf(u, v, 0), 22, 6, 0xe3e6e6, METAL, true);
    f.sheet((u, v) => leaf(u, v, 1), 22, 6, 0xc4cbcd, METAL, true);
    f.sheet((u, v) => { const q = u * 2 - 1; return [(at < 0 ? 1 : -1) * 18 * Math.pow(Math.max(0, 1 - Math.abs(q) ** 2.6), 0.6), 29.4 + 3.6 * (1 - q * q) + v * 3, mid + q * half]; }, 20, 1, 0x86a0ad, CURTAIN, true, [half * 2, 3]);
    for (const z of [-L, R]) if (y.clear(f.x + 0 - y.centre.x, f.z - y.centre.z) !== null) { f.lathe([[5.5, -2], [5.5, 30]], 18, 0x9fb1ba, CURTAIN, 0, z, 1.2, 1); for (const x of [-8.5, 8.5]) f.box(x, 14, z, 1.3, 32, 2.2, 0xe3e6e6, METAL); }
  }
  // the pit building seen from the back and the high main stand
  // a row of round roofs like lotus leaves over the stands at the hairpin and the long straight
  const lotus = (p: Frame, r: number, h: number) => {
    p.tube([[0, -2, 0], [0, h - 1, 0]], 0.7, white, 8, METAL);
    p.lathe([[0.9, h - 6], [r * 0.45, h - 1.2], [r, h + 1.4], [r * 0.98, h + 1.8], [r * 0.3, h + 0.8], [0, h + 2.6]], 20, 0xdfe4e1, METAL);
  };
  for (const [x, z, a, n] of [[525, 398, 0.95, 11], [626, 324, 0.99, 11]] as const) for (let k = 0; k < n; k++) {
    const d = (k - (n - 1) / 2) * 25, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    if (y.clear(px, pz, 24) > 15) lotus(y.put(px, pz, a), 12.6, 17 + (k % 2) * 1.6);
  }
  y.stand(525, 398, 0.95, 270, 20, { seat: 0xb23a30 }); y.stand(626, 324, 0.99 + Math.PI, 270, 20, { seat: 0xb23a30 });
  const o = { seat: 0xc8a33a, roof: 0xe1e4e3, high: 7 };
  y.stand(-345, 417, 2.4, 100, 24, o); y.stand(-545, 329, 1.2, 100, 24, o);
  flag(y.put(-40, 210), 28, 13, 8.7, (u, v) => (Math.hypot((u - 0.17) * 1.5, v - 0.27) < 0.13 || (u > 0.28 && u < 0.38 && v > 0.08 && v < 0.5 && Math.floor(v * 13) % 2 === 1) ? 0xffde00 : 0xde2910));
  // housing blocks and cranes on the plain
  y.b.into = 'far';
  for (let k = 0; k < 40; k++) { const a = k * 0.61, r = 1500 + ((k * 397) % 900), f = y.put(Math.cos(a) * r, Math.sin(a) * r, 0.1 + (k % 3) * 0.05); tower(f, block(38, 14), 54 + ((k * 31) % 40), [0xd9cfc0, 0xc9b8a4, 0xe2ddd2][k % 3], { kind: BALCONY }); }
}

function jeddah(y: Yard) {
  const S = y.level + 1.5;
  y.b.into = 'far';
  // the sail-shaped tower, the unfinished needle, the glass wedge
  const f = y.put(519, 1633, 0.4);
  f.sheet((u, v) => { const a = (u - 0.5) * 2.3, w = 30 * Math.sqrt(Math.max(0, 1 - v * v * 0.98)) + 3; return [Math.sin(a) * w, v * 252, -Math.cos(a) * 16 - v * v * 6]; }, 10, 14, 0x86a7b8, CURTAIN, true, [80, 252]);
  f.prism(block(46, 18), -3, 170, 0xc9d3d6, CURTAIN); f.tube([[0, 200, -8], [0, 262, -14]], 1.2, white, 6, METAL);
  const d = y.put(58, -1017, 0.6), n = 14; for (let k = 0; k < n; k++) { const t = k * 0.13, r = 18 - k * 0.6; d.at(0, 0, 0, t).prism(block(r * 1.5, r * 1.5), k * 25, k * 25 + 25.2, k % 2 ? 0x8d9ea6 : 0x7a8b94, k < 11 ? CURTAIN : PLAIN); } d.box(5, 365, 0, 1.4, 34, 1.4, 0xd9a23a, METAL); d.box(16, 380, 0, 52, 1.6, 1.6, 0xd9a23a, METAL);
  for (const [x, z, h, a, c] of [[816, 30, 128, 0.2, 0xb9c4c8], [430, 700, 90, 0.4, 0xd9d2c2], [470, 420, 74, 0.1, 0x8aa0ac], [380, 150, 62, 0.3, 0xe4dccb], [420, -250, 105, 0.5, 0x9fb4be], [360, -520, 70, 0.2, 0xd9d2c2], [330, -760, 84, 0, 0xb9c4c8], [560, -900, 60, 0.3, 0xe4dccb], [620, 860, 115, 0.6, 0x9fb4be], [700, 1200, 82, 0.1, 0xd9d2c2], [350, -1500, 64, 0.4, 0xe4dccb], [600, -1650, 96, 0.2, 0xb9c4c8]] as const) { tower(y.put(x, z, a), block(30, 24), h, c, { crown: 5, kind: c > 0xc0c0c0 ? BALCONY : CURTAIN }); if (y.night) { const t = y.put(x, z, a); t.box(0, h - 2, 0, 31, 1.2, 25, 0x7fd0ff, GLOW); } }
  // blocks of the town behind the coast road
  for (let k = 0; k < 90; k++) { const z = -1700 + ((k * 211) % 3500), x = 330 + ((k * 137) % 520) + (z > 900 ? 160 : 0); if (y.clear(x, z, 60) < 40) continue; const t = y.put(x, z, 0.32); t.box(0, 7 + (k % 4) * 2, 0, 24 + (k % 3) * 8, 17 + (k % 4) * 4, 20, [0xe4dccb, 0xd6c9b2, 0xefece4, 0xc8bba4][k % 4], WINDOWS, 0xb9ad98); }
  y.b.into = 'near';
  // the white mosque on its piles over the water
  const [mx, mz] = y.geo(21.6494, 39.1010), m = y.put(mx, mz, 0.6, S);
  m.box(0, 1.6, 0, 46, 1, 40, white); for (const x of range(-20, 20, 8)) for (const z of [-17, 0, 17]) m.box(x, -1.6, z, 1, 6, 1, 0xc9c6bd);
  m.box(0, 7, 0, 34, 10, 28, 0xf4f2ea, WINDOWS); m.lathe([[8.4, 12], [8.4, 15], [9, 17], [7.6, 21.5], [4, 25], [0.4, 27], [0.1, 31]], 18, 0x7fb6bd, METAL);
  for (const [a, b] of [[-14, -11], [14, -11], [-14, 11], [14, 11]]) m.lathe([[3, 12], [3.2, 13.4], [2, 15.8], [0, 17]], 10, 0xf4f2ea, PLAIN, a, b);
  m.lathe([[2, 0], [1.7, 24], [2.8, 25], [2.8, 26.4], [1.4, 26.6], [1.3, 34], [2, 34.6], [0, 42]], 10, 0xf4f2ea, PLAIN, 21, 15); if (y.night) m.lathe([[2.9, 25.4], [2.9, 26]], 10, 0x5fe08a, GLOW, 21, 15);
  // yacht club, lagoon and boats
  y.fleet(-420, -1850, -120, -1250, 26, [16, 48], 0.2, 0.3); y.fleet(-420, -1000, -60, 1300, 16, [12, 40], 1.4, 1.5);
  const c = y.at(-193, -1412, 20, 0.2); if (c) { for (const k of [0, 1, 2]) c.box(0, 4 + k * 5, 0, 62 - k * 12, 4, 26 - k * 5, 0xf0efe9, CURTAIN); c.sheet((u, v) => [(u - 0.5) * 74, 19 + Math.sin(u * Math.PI) * 5, (0.5 - v) * 34], 10, 3, 0xf6f6f2, METAL, true); }
  const o = { seat: 0x1c7a4c, roof: 0xe9ecec, high: 6 };
  y.along([150, 150], [90, -20], 1, 9, 40, 14, o); y.along([-20, -1700], [-140, -1690], -1, 9, 36, 12, o); y.along([290, 940], [340, 1130], -1, 9, 40, 14, o);
  flag(y.put(260, 420), 60, 28, 18, (u, v) => ((v > 0.32 && v < 0.55 && u > 0.18 && u < 0.82 && Math.sin(u * 60) + Math.sin(v * 50) > -0.3) || (v > 0.66 && v < 0.71 && u > 0.26 && u < 0.76) ? 0xf4f4f4 : 0x006c35));
}

function yas(y: Yard) {
  // two hulls joined over the road, wrapped in one net of glass scales
  const hull = (f: Frame, L: number, W: number, H: number) => {
    const plan = (g: number): [number, number][] => { const p: [number, number][] = []; for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU, c = Math.cos(a), s = Math.sin(a); p.push([Math.sign(c) * Math.pow(Math.abs(c), 0.72) * (L / 2 + g), Math.sign(s) * Math.pow(Math.abs(s), 0.8) * (W / 2 + g)]); } return p; };
    f.prism(plan(-1), -2, H, 0x8fa4ae, CURTAIN, 0xc9c9c2); for (let h = 4; h < H; h += 4.2) f.prism(plan(0.6), h, h + 0.7, 0xe9eae6, PLAIN, 0xe9eae6);
  };
  const a = y.at(47, 279, 22, 3.09), b = y.at(177, 266, 20, -1.68);
  // as long as the road leaves room for at both ends
  const fit = (f: Frame, W: number) => { for (let L = 124; L > 50; L -= 4) if (Array.from({ length: 24 }, (_, k) => (k / 24) * TAU).every((t) => { const c = Math.cos(t), q = Math.sin(t), p = f.world(Math.sign(c) * Math.abs(c) ** 0.72 * (L / 2 + 2), 0, Math.sign(q) * Math.abs(q) ** 0.8 * (W / 2 + 2)); return y.clear(p[0] - y.centre.x, p[2] - y.centre.z, 20) > 1.2; })) return L; return 50; };
  const la = a ? fit(a, 34) : 0, lb = b ? fit(b, 30) : 0;
  if (a) hull(a, la, 34, 32); if (b) hull(b, lb, 30, 32);
  const net = (c: Frame, L: number, W: number, base: number, top: number, seedy: number) => {
    const at = (u: number, v: number): V => { const q = u * 2 - 1, p = v * 2 - 1, w = W * (1 - 0.28 * q * q), sag = 5 * Math.sin(u * 9 + seedy); return [q * L, base + (top - base + sag) * Math.pow(Math.max(0, 1 - Math.abs(p) ** 3), 0.55) * (1 - 0.5 * Math.abs(q) ** 4), p * w]; };
    const glow = [0x7a3cff, 0x3c6bff, 0xc23cff, 0x29b6ff, 0xff4fa8];
    lattice(c, at, 28, 16, 0.22, 0xc9ced0);
    // glass scales, each lit from below at dusk
    for (let j = 1; j < 15; j++) for (let i = j % 2; i < 28; i += 2) { const p = at((i + 0.5) / 28, j / 16), q = at((i + 1.3) / 28, j / 16), r = at((i + 0.9) / 28, (j + 0.8) / 16), g = y.night && (i * 5 + j * 3) % 4 < 2; c.face([p, q, r], g ? glow[Math.floor(i / 7 + j / 6) % 5] : 0xa9bcc6, g ? GLOW : METAL); c.face([q, p, r], 0x8fa3ad, METAL); }
  };
  if (a) net(a, la * 0.6, 27, 9, 44, 0); if (b) net(b, lb * 0.6, 25, 9, 47, 2);
  if (a && b) {
    const p = a, u: V = [b.x - a.x, 0, b.z - a.z], yaw = Math.atan2(u[2], u[0]), L = Math.hypot(u[0], u[2]), c = y.b.frame((a.x + b.x) / 2, Math.max(a.y, b.y), (a.z + b.z) / 2, yaw); void p;
    c.box(0, 19, 0, L, 6, 9, 0x9fb1ba, CURTAIN); c.box(0, 15.7, 0, L, 0.7, 11, 0xe9eae6); c.box(0, 22.4, 0, L, 0.7, 11, 0xe9eae6); net(c, L * 0.42, 14, 14, 41, 4);
  }
  // red three-pointed roof of the Ferrari park
  y.b.into = 'far';
  const r = y.put(260, -1555, 0.52), arm = (t: number) => 118 + 285 * Math.pow(Math.abs(Math.cos(t * 1.5)), 5);
  r.sheet((u, v) => { const t = -u * TAU, q = v * arm(t); return [Math.cos(t) * q, 44 - 36 * Math.pow(q / 403, 1.4) - (v > 0.96 ? 5 : 0), Math.sin(t) * q]; }, 96, 8, 0xc4141c, METAL, true); r.lathe([[62, 0], [62, 42]], 32, 0x9fb1ba, CURTAIN); r.lathe([[20, 44], [16, 47], [0, 48]], 24, 0xe8c12c, METAL);
  r.sheet((u, v) => { const t = -u * TAU, q = 0.97 * arm(t); return [Math.cos(t) * q, v * (38 - 36 * Math.pow(q / 403, 1.4)), Math.sin(t) * q]; }, 96, 1, 0xd9d9d4, HALL, true, [1400, 20]);
  y.b.into = 'near';
  // control tower by the last corners
  const t = y.at(358, -63, 9); if (t) { t.lathe([[5, -2], [4.2, 34], [9, 39], [9.6, 45], [8, 47.4], [2, 49], [0.5, 50], [0.2, 62]], 18, 0xe9e6dc, METAL); t.lathe([[9.75, 40.6], [9.95, 44.4]], 18, 0x2c3d47, CURTAIN); if (y.night) t.lathe([[9.9, 45.2], [9.4, 46]], 18, 0x4aa8ff, GLOW); }
  // sails over the stands
  const o = { seat: 0x2f6ea8, roof: 0xf2efe6, high: 8 };
  y.along([30, -960], [60, -960], -1, 16, 40, 24, o); y.along([-330, 40], [-350, 130], -1, 14, 44, 22, o); y.along([-120, 480], [30, 560], 1, 14, 44, 18, o);
  y.fleet(-80, 60, 330, 220, 28, [14, 46], 1.5, 0.2); y.fleet(150, 260, 420, 520, 20, [16, 62], 0.1, 0.4);
  flag(y.put(-20, 130), 34, 16, 9, (u, v) => (u < 0.25 ? 0xff0000 : v < 0.33 ? 0x00732f : v < 0.67 ? 0xf4f4f4 : 0x101010));
}

function lusail(y: Yard) {
  // the long roof that hangs over the start stand, lit like a crescent
  const f = y.lap(0.997, -y.wall(0, -1) - 24), n = 26, L = 400;
  f.sheet((u, v) => { const q = u * 2 - 1, d = 15 + 24 * Math.sqrt(Math.max(0, 1 - q * q)); return [q * L * 0.42, 20 + 8 * (1 - q * q) + v * 5, 7 - v * d + 4]; }, n, 4, 0xe6e2d6, METAL, true);
  f.tube(range(0, 1, 1 / n).map((u) => { const q = u * 2 - 1; return [q * L * 0.42, 25.2 + 8 * (1 - q * q), 11 - 15 - 24 * Math.sqrt(Math.max(0, 1 - q * q))] as V; }), 0.55, y.night ? 0xff5a86 : 0x8a1538, 5, y.night ? GLOW : METAL);
  f.tube(range(0, 1, 1 / n).map((u) => { const q = u * 2 - 1; return [q * L * 0.42, 20 + 8 * (1 - q * q), 11] as V; }), 0.8, white, 6, METAL);
  for (const x of range(-150, 150, 30)) { const q = x / (L * 0.42), h = 21 + 8 * (1 - q * q); f.tube([[x, -2, 13], [x, h, 9]], 0.6, white, 6, METAL); f.tube([[x, h - 9, 10.5], [x, h + 2, -4]], 0.3, white, 5, METAL); }
  const o = { seat: 0x7b1c3c, roof: 0xe9e4d8, high: 7 };
  y.along([-290, -130], [-180, -330], -1, 18, 46, 20, o); y.along([330, 700], [250, 780], -1, 18, 46, 18, o); y.along([420, -250], [470, -90], -1, 18, 46, 16, o);
  const t = y.at(29, -1026, 6); if (t) mast(t, 60, 6, 0xc9563c);
  y.b.into = 'far';
  // gold bowl of the stadium and the new city towards the sea, moved in to stay above the haze
  const s = y.put(1250, 2300, 0.4); s.lathe([[96, -2], [132, 22], [146, 50], [140, 68], [104, 70]], 48, 0xc99a4a, y.night ? CURTAIN : METAL); if (y.night) s.lathe([[142, 66], [140, 69]], 48, 0xffc46a, GLOW);
  for (const [x, z, h, a] of [[1900, 1900, 301, 0.2], [1960, 1980, 301, 0.2], [2040, 1900, 215, 0.3], [2090, 1990, 215, 0.3]] as const) { const p = y.put(x, z, a); p.sheet((u, v) => { const q = -u * TAU, w = 23 * (0.62 + 0.38 * Math.cos((v - 0.35) * 2.6)); return [Math.cos(q) * w, v * h, Math.sin(q) * w * 0.72]; }, 14, 12, 0x9fb3bd, CURTAIN, false, [130, h]); if (y.night) p.lathe([[14, h - 4], [13.5, h]], 12, 0xffd08a, GLOW, 0, 0, 1, 0.72); }
  for (let k = 0; k < 26; k++) tower(y.put(1500 + ((k * 173) % 1100), 700 + ((k * 331) % 1500), k), block(30, 24), 40 + ((k * 47) % 85), [0xd9cfbc, 0xaebcc2, 0xe6dcc6][k % 3], { kind: k % 2 ? CURTAIN : BALCONY });
  y.b.into = 'near';
  flag(y.put(-430, 120), 34, 20, 9, (u, v) => (u < 0.3 + 0.07 * (1 - Math.abs(((v * 9) % 1) * 2 - 1)) ? 0xf4f4f4 : 0x8a1538));
}

export const asia: Record<string, (y: Yard) => void> = { 'sg-2008': singapore, 'jp-1962': suzuka, 'bh-2002': sakhir, 'cn-2004': shanghai, 'sa-2021': jeddah, 'ae-2009': yas, 'qa-2004': lusail };
void SCREEN; void SEATS; void STONE; void circle;
