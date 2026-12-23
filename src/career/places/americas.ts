import { BALCONY, CURTAIN, GLOW, HALL, METAL, PLAIN, SCREEN, STONE, WINDOWS, type Frame, type V } from './build';
import type { Yard } from './index';
import { block, circle, flag, lattice, mast, range, sailboat, tower, wheel } from './parts';

const white = 0xeceeec, TAU = Math.PI * 2;
const stars = (u: number, v: number) => (u < 0.4 && v < 0.54 ? ((Math.floor(u * 32) + Math.floor(v * 22)) % 3 === 0 && Math.floor(v * 22) % 2 ? 0xf4f4f4 : 0x2b3564) : Math.floor(v * 13) % 2 ? 0xf4f4f4 : 0xb22234);

function melbourne(y: Yard) {
  // the towers of the city over the north end of the lake
  y.b.into = 'far';
  const near = 0.8, city: [number, number, number, number, number, number][] = [
    [-37.8218, 144.9645, 297, 34, 34, 0x9fb6c4], [-37.8226, 144.9622, 316, 34, 30, 0x8ba0ac], [-37.8232, 144.9612, 254, 40, 24, 0xb9c4c8], [-37.8189, 144.9578, 251, 42, 42, 0x4d6272], [-37.8151, 144.9700, 260, 38, 38, 0xb0a898],
    [-37.8147, 144.9693, 264, 40, 40, 0x6b7f8c], [-37.8140, 144.9552, 268, 34, 34, 0x7f95a2], [-37.8108, 144.9620, 271, 36, 30, 0xc4ccd0], [-37.8160, 144.9630, 211, 38, 38, 0x8d9ba2], [-37.8175, 144.9600, 192, 36, 44, 0xa9b4b8], [-37.8130, 144.9720, 180, 34, 40, 0x5f7480],
    [-37.8245, 144.9660, 160, 30, 30, 0xc9d0d2], [-37.8252, 144.9628, 190, 32, 28, 0x8397a2], [-37.8262, 144.9600, 172, 30, 30, 0xb4bdc0], [-37.8290, 144.9690, 110, 30, 26, 0xd9d6cc], [-37.8270, 144.9720, 128, 34, 28, 0x93a5ae], [-37.8199, 144.9500, 170, 34, 34, 0x9db0ba], [-37.8180, 144.9480, 150, 34, 30, 0xc4c9c9],
  ];
  city.forEach(([la, lo, h, a, b, c], k) => {
    const [x, z] = y.geo(la, lo), f = y.put(x * near, z * near, 0.33, 0);
    if (k === 0) { f.prism(block(a, b), -4, 262, c, CURTAIN); f.prism(block(a * 0.96, b * 0.96), 262, 292, 0xd8a83c, CURTAIN); f.box(9, 293, 0, 12, 8, 26, 0xd8a83c, METAL); f.box(a / 2 + 0.4, 226, 0, 0.8, 70, 2, 0xc9302b); } else if (k === 1) { tower(f, circle(20, 14, 1, 0.8), h, c); f.prism(circle(21.5, 14, 1, 0.8), 208, 226, 0xd8a83c, METAL); } else tower(f, block(a, b), h, c, { crown: 8, taper: k % 3 === 0 ? 0.12 : 0 });
    if (k % 4 === 3) f.box(0, h + 26, 0, 1.2, 44, 1.2, 0xd0d4d6);
  });
  y.b.into = 'near';
  // sails on the lake, boat sheds, fountain, white tents
  for (let k = 0, n = 0; k < 400 && n < 16; k++) { const x = -560 + ((k * 197) % 1000), z = -760 + ((k * 331) % 1400); if (y.wet(x, z) < 1 || y.clear(x, z, 26) < 18 || y.wet(x + 14, z) < 1 || y.wet(x - 14, z) < 1) continue; sailboat(y.put(x, z, k, y.level), 5.5 + (k % 3)); n++; }
  for (const [a, b] of [[[120, -330], [-120, -420]], [[60, -100], [-150, -200]], [[40, 80], [-120, 0]], [[-560, -420], [-330, -400]], [[-470, -230], [-250, -260]], [[100, -620], [-60, -560]], [[330, 330], [180, 330]]] as [[number, number], [number, number]][]) y.view(a, b, 18);
  const j = y.put(-160, -60, 0, y.level); j.tube([[0, 0, 0], [0, 26, 0]], (t) => 0.7 * (1 - t) + 0.25, 0xeaf4f7, 6); j.lathe([[0.4, 25], [3.5, 21], [5.5, 9], [6.5, 0]], 12, 0xdcebf0);
  const o = { seat: 0x2f6b8c, roof: 0xf1f3f2, high: 5 };
  y.along([-380, 70], [-370, 0], -1, 9, 40, 20, o); y.along([-580, -360], [-700, -540], -1, 9, 40, 16, o); y.along([560, 730], [420, 770], -1, 9, 38, 18, { seat: 0x2f6b8c }); y.along([-230, -940], [-120, -900], -1, 9, 38, 14, o);
  for (let k = 0; k < 14; k++) { const f = y.lap(0.93 + k * 0.004, -y.wall(0.93, -1) - 30), x = f.x - y.centre.x, z = f.z - y.centre.z; if (y.clear(x, z, 16) > 9) { f.box(0, 1.5, 0, 9, 3, 9, 0xf4f4f0); f.lathe([[6.6, 3], [3, 5.2], [0.2, 9]], 4, 0xfbfbf7, PLAIN); } }
  flag(y.put(-120, 420), 30, 16, 8, (u, v) => { const a = u * 4, b = v * 2; return u < 0.5 && v < 0.5 ? (Math.abs(a - 1) < 0.13 || Math.abs(b - 0.5) < 0.09 ? 0xc8102e : Math.abs(a - 1) < 0.26 || Math.abs(b - 0.5) < 0.18 || Math.abs(Math.abs(a - 1) - Math.abs(b - 0.5) * 2) < 0.16 ? 0xf4f4f4 : 0x012169) : Math.hypot(a - 1, b - 1.5) < 0.2 || [[3, 0.35], [2.5, 0.85], [3.45, 0.75], [3, 1.6]].some(([p, q]) => Math.hypot(a - p, b - q) < 0.12) ? 0xf4f4f4 : 0x012169; });
}

function miami(y: Yard) {
  // Hard Rock Stadium: square of white canopies on four masts
  const f = y.at(-135, 9, 118, 0.55) ?? y.put(-135, 9, 0.55);
  {
    const sq = (r: number, h: number, u: number, e = 0.5): V => { const a = -u * TAU, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), e) * r, h, Math.sign(s) * Math.pow(Math.abs(s), e) * r * 0.92]; };
    f.sheet((u, v) => sq(104 + v * 14, -2 + v * 36, u), 48, 4, 0xe9ebea, HALL, false, [760, 38]);
    for (let k = 0; k < 4; k++) f.sheet((u, v) => sq(118.6 + 0.4 * v, 8 + k * 7 + v * 1.6, u), 48, 1, k % 2 ? 0x1597a5 : 0xf4f6f5, METAL);
    f.sheet((u, v) => sq(118 - v * 60, 40 + v * 10, u), 48, 3, 0xf6f7f6, METAL, true); f.sheet((u, v) => sq(58 + v * 46, 8 + v * 24, 1 - u), 40, 3, 0x1a8d99, 6, false, [560, 50]);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = a * 98, z = b * 90;
      f.tube([[x, 0, z], [x * 0.93, 107, z * 0.93]], (t) => 2.3 - t * 1.7, white, 8, METAL);
      for (const [p, q, h] of [[56, 88, 48], [92, 50, 48], [58, 54, 50], [112, 40, 40], [44, 104, 40]]) f.tube([[x * 0.935, 98, z * 0.935], [a * p, h, b * q]], 0.22, 0xe4e8e9, 3, METAL);
    }
    for (const s of [-1, 1]) f.box(0, 27, s * 109.5, 44, 12, 1.5, 0x101820, SCREEN);
  }
  // the painted harbour: flat blue floor, boats on stands, white decks, all of it dry
  const m = y.near(...y.geo(25.9548, -80.2405)), side = 1;
  let done = 0;
  for (const share of [m, 0.165, 0.2, 0.33]) for (const s of [side, -side]) {
    if (done > 0) break;
    const p = y.lap(share, s * (y.wall(share % 1, s) + 30)), x = p.x - y.centre.x, z = p.z - y.centre.z;
    if (y.clear(x, z, 60) < 26) continue;
    done++; y.take(x, z, 40);
    p.box(0, 0.1, 0, 95, 1.1, 45, 0xf1efe8); p.box(0, 0.68, 0, 92, 0.1, 42, 0x1c9fc0, METAL);
    for (const q of range(-42, 42, 14)) p.box(q, 0.8, 0, 1.6, 0.4, 42, 0xf1efe8);
    for (let k = 0; k < 11; k++) sailboat(p.at(-35 + (k % 6) * 14, 0.9, k < 6 ? -11 : 11, Math.PI / 2 + (k % 2) * Math.PI), 9 + (k % 3) * 2);
    for (const q of range(-44, 44, 11)) y.palm(x + Math.cos(p.yaw) * q, z + Math.sin(p.yaw) * q - 23, 10);
  }
  for (const q of [[330, -100], [430, 60], [150, 110], [-300, -180], [-420, 60], [200, 230]] as [number, number][]) y.view(q, [-135, 9], 16);
  // cable cars over the infield
  const a = y.put(-290, -75, 0), b = y.put(330, -30, 0), n = 5;
  const at = (t: number, h = 0): V => [a.x + (b.x - a.x) * t, a.y + 24 - 5 * Math.sin(((t * n) % 1) * Math.PI) + h, a.z + (b.z - a.z) * t], g = y.b.frame(0, 0, 0);
  for (let k = 0; k <= n; k++) { const p = at(k / n), x = p[0] - y.centre.x, z = p[2] - y.centre.z; if (y.clear(x, z, 14) > 4 && Math.hypot(x + 135, z - 9) > 120) { g.tube([[p[0], a.y - 2, p[2]], [p[0], p[1] + 1, p[2]]], 0.55, 0x1597a5, 8, METAL); g.box(p[0], p[1] + 1, p[2], 1, 0.8, 8, white, METAL); } }
  const o = { seat: 0x1597a5, roof: 0xf4f6f5, high: 6 };
  y.along([610, 30], [600, -20], 1, 12, 44, 22, o); y.along([480, 280], [300, 310], -1, 12, 44, 18, { seat: 0xe45b8f, roof: 0xf4f6f5, high: 6 }); y.along([-540, -170], [-430, -210], 1, 12, 40, 16, o); y.along([190, 60], [150, 110], -1, 12, 40, 20, o);
  flag(y.put(60, 200), 34, 17, 9, stars);
  y.b.into = 'far';
  for (let k = 0; k < 20; k++) tower(y.put(4200 + (k % 5) * 90, -2300 + k * 260, 0.1, 0), block(36, 20), 60 + ((k * 53) % 90), [0xf0ece2, 0xbfd2da, 0xe2d8c6][k % 3], { kind: BALCONY });
}

function montreal(y: Yard) {
  // Biosphere: three-quarter ball of steel
  const f = y.put(-415, -986, 0, Math.max(y.level + 2, y.height(-415, -986)));
  const at = (u: number, v: number): V => { const a = u * TAU, b = -0.62 + v * (Math.PI / 2 + 0.62) * 0.985, r = 38; return [Math.cos(a) * Math.cos(b) * r, 23 + Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r]; };
  lattice(f, at, 26, 14, 0.24, 0xc3cacc); for (let j = 1; j < 14; j++) f.tube(range(0, 1, 1 / 26).map((u) => at(u + ((j % 2) * 0.5) / 26, j / 14)), 0.18, 0xb4bcbf, 3, METAL);
  f.box(0, 12, 0, 26, 24, 20, 0xd9dcda, CURTAIN); f.box(4, 28, 2, 18, 7, 16, 0xc9cdcc, CURTAIN);
  // the casino: white fins stepping up like a ship, and the gold pavilion beside it
  const c = y.at(18, 18, 52, -0.84);
  if (c) {
    for (let k = 0; k < 6; k++) { const L = 138 - k * 17, W = 72 - k * 8; c.box(0, 4 + k * 6.6, 0, L, 5.6, W, 0x7f97a2, CURTAIN); c.box(0, 7.4 + k * 6.6, 0, L + 5, 1.2, W + 5, 0xf2f2ee); }
    for (const x of range(-72, 72, 6)) { const h = 40 - Math.abs(x) * 0.38; for (const s of [-1, 1]) c.face(s > 0 ? [[x, 0, 38], [x, 0, 40], [x, h, 24], [x, h, 19]] : [[x, 0, -40], [x, 0, -38], [x, h, -19], [x, h, -24]], 0xf4f4f0), c.face(s > 0 ? [[x, 0, 40], [x, 0, 38], [x, h, 19], [x, h, 24]] : [[x, 0, -38], [x, 0, -40], [x, h, -24], [x, h, -19]], 0xf4f4f0); }
  }
  const q = y.at(11, -57, 16, 0.4); if (q) { q.prism(block(34, 34), -2, 17, 0xc9a040, CURTAIN, 0xd0a94a); q.prism(block(24, 24), 17, 26, 0xd8ad48, CURTAIN, 0xd0a94a); q.lathe([[13, 26], [6, 31], [0, 33]], 4, 0xd8ad48, METAL); }
  const p = y.at(-234, 173, 24, 0.3); if (p) { p.face([[-14, 16, -14], [14, 16, -14], [2, 3, 0], [-2, 3, 0]].map((v) => v as V), 0x8b8076); for (const s of range(0, 3, 1)) { const r = p.at(0, 0, 0, (s * Math.PI) / 2); r.sheet((u, v) => [(u - 0.5) * 2 * (2 + v * 22), 2 + v * 17, 2 + v * 22], 2, 3, 0xe6e4dc, PLAIN, true); } p.box(0, 2, 26, 42, 6, 14, 0xe9e7df, CURTAIN); }
  for (const q of [[60, -230], [110, 0], [150, 180], [-240, -60]] as [number, number][]) y.view(q, [18, 18], 14);
  y.view([-100, -900], [-415, -986], 14); y.view([-140, -650], [-415, -986], 14);
  y.seen([0.38, 0.4, 0.42, 0.44, 0.46, 0.8, 0.82, 0.83, 0.84, 0.86], [-415, -986], 13); y.seen([0.67, 0.68, 0.7, 0.72, 0.75, 0.79], [18, 18], 12);
  // the green steel bridge over the river
  y.b.into = 'far';
  const [ax, az] = y.geo(45.5258, -73.5477), [bx, bz] = y.geo(45.5178, -73.5268), L = Math.hypot(bx - ax, bz - az), g = y.put((ax + bx) / 2, (az + bz) / 2, Math.atan2(bz - az, bx - ax), y.level), green = 0x54796b;
  const top = (x: number) => { const t = Math.abs(x + 230); return t < 330 ? 62 + 44 * Math.pow(Math.abs(t - 165) < 165 ? 1 - Math.abs(t - 165) / 165 : 0, 1.3) + 10 : 58; };
  g.box(0, 47, 0, L, 2.2, 24, 0x6f7a76); for (const s of [-11, 11]) { const xs = range(-L / 2, L / 2, 27.5); g.tube(xs.map((x) => [x, top(x), s] as V), 1.1, green, 4, METAL); xs.forEach((x, k) => { g.beamTo([x, 47, s], [x, top(x), s], 0.6, green); if (k) g.beamTo([xs[k - 1], k % 2 ? 47 : top(xs[k - 1]), s], [x, k % 2 ? top(x) : 47, s], 0.6, green); }); }
  for (const x of range(-L / 2, L / 2, 82.5)) g.box(x, 20, 0, 6, 54, 26, 0x9a948a, STONE); for (const x of [-395, -65]) for (const s of [-11, 11]) g.lathe([[1.6, 100], [1, 122], [0, 130]], 6, green, METAL, x, s);
  // Habitat 67: a heap of concrete boxes
  const [hx, hz] = y.geo(45.4999, -73.5436), h = y.put(hx, hz, 0.35, y.level + 3);
  for (let k = 0; k < 150; k++) { const lev = Math.floor(k / 15), i = k % 15, off = ((k * 37) % 7) * 1.4; h.box(-110 + i * 16 + (lev % 2) * 8 + off, 2 + lev * 3.2, (lev % 3) * 6 - lev * 1.6 + ((k * 13) % 5) * 3, 12, 3.1, 6, 0xc9bca6, WINDOWS); }
  y.b.into = 'near';
  const o = { seat: 0x8f979c }; y.along([-140, 270], [-220, 200], -1, 9, 38, 18, o); y.along([-120, -1180], [-130, -1240], -1, 9, 38, 22, o); y.along([-100, -1230], [-60, -1140], -1, 12, 38, 22, o); y.along([140, 400], [220, 420], -1, 9, 38, 20, { seat: 0xb23a30 });
  y.fleet(-900, -500, -330, 900, 10, [8, 20], 1.6, 0.8);
  flag(y.put(60, 330), 30, 16, 8, (u, v) => { const a = Math.abs(u - 0.5) * 2, b = v; return u < 0.25 || u > 0.75 || (b > 0.18 && b < 0.68 && a < 0.36 - Math.abs(b - 0.45) * 0.9 - (Math.floor(b * 16) % 2) * 0.07) || (a < 0.03 && b < 0.85 && b > 0.5) ? 0xd52b1e : 0xf4f4f4; });
}

function austin(y: Yard) {
  // 77 m tower: glass deck, red tubes that fall over its back and fan out
  const f = y.at(-321, 132, 12, 0.72) ?? y.put(-321, 132, 0.72), red = 0xc8202a;
  f.box(-3, 35, 0, 5, 76, 5.4, 0xb9bfc1, METAL); mast(f.at(3.4, 0, 0), 71, 6, 0xd4d9da, 0.95);
  f.box(1, 70.4, 0, 16, 0.8, 11, 0x7c8b92, METAL); f.box(1, 72.6, 0, 15, 3.8, 10, 0x9fb8c4, CURTAIN); f.box(1, 76, 0, 17, 0.6, 12, white, METAL);
  for (let k = 0; k < 18; k++) { const z = (k - 8.5) * 0.62; f.tube([[9, 78, z], [2, 81.5, z], [-5, 80, z], [-7.4, 70, z], [-8, 40, z * 1.1], [-9.5, 16, z * 1.7], [-16, 7, z * 3], [-28, 4.5, z * 4.6]], 0.17, red, 4, METAL); }
  // amphitheatre at its foot
  const a = y.at(-355, 85, 22, 0.72); if (a) { a.box(0, 9, 0, 38, 20, 22, 0x33383c, HALL); a.sheet((u, v) => [(u - 0.5) * 50, 21 + Math.sin(u * Math.PI) * 3, (0.5 - v) * 34], 8, 2, red, METAL, true); }
  // giant flags on the hill and by the straight
  flag(y.put(195, -14), 46, 27, 14.5, stars); flag(y.put(-176, 684), 60, 34, 18, (u, v) => (u < 0.33 ? (Math.hypot((u - 0.165) * 1.9, v - 0.5) < 0.12 ? 0xf4f4f4 : 0x002868) : v < 0.5 ? 0xf4f4f4 : 0xbf0a30));
  const o = { seat: 0x6c757a, rake: 0.6 };
  y.stand(-243, 682, 2.2, 120, 30, o); y.along([-330, 40], [-250, 0], -1, 10, 44, 28, { ...o, seat: 0x27509b }); y.along([-270, 40], [-300, 90], 1, 10, 40, 26, { ...o, seat: 0xb22234 }); y.along([560, -650], [600, -600], -1, 14, 44, 24, o);
  // stars and stripes on the run-off are ground paint, so the hill gets a row of banners instead
  for (let k = 0; k < 9; k++) { const p = y.lap(y.near(-420, 640) - 0.02 + k * 0.004, -y.wall(0.02, -1) - 9), x = p.x - y.centre.x, z = p.z - y.centre.z; if (y.clear(x, z, 9) > 2.5) { p.tube([[0, 0, 0], [0, 11, 0]], 0.09, white, 5, METAL); p.box(0.9, 7.6, 0, 1.6, 6, 0.06, [0xb22234, 0xf4f4f4, 0x27509b][k % 3]); } }
}

function mexico(y: Yard) {
  // the old ball park: a horseshoe of stands around the road, and the podium on the infield
  const cx = 422, cz = -70, o = { rake: 0.58, lift: 4 };
  for (let k = 0; k < 13; k++) { const a = 0.35 + k * 0.42, r = 104, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.86; y.stand(x, z, a - Math.PI / 2, 42, 40, { ...o, seat: k % 2 ? 0x1f7f4c : 0xb7352d }); }
  const p = y.at(cx - 10, cz + 4, 14, -0.5); if (p) { p.box(0, 2, 0, 26, 5, 12, 0x20262a, HALL); p.box(0, 11, 5, 26, 13, 1, 0x101820, SCREEN); p.box(0, 18.2, 2, 30, 0.8, 12, 0xe9ecec, METAL); for (const x of [-14, 14]) p.box(x, 9, 6, 1, 19, 1, 0xd5dadc, METAL); }
  // copper dome of the sports palace, faceted, with its ring of legs
  const [dx, dz] = y.geo(19.4053, -99.1), d = y.put(dx, dz, 0);
  const dome = (u: number, v: number): V => { const a = u * TAU, b = v * Math.PI * 0.5; return [Math.cos(a) * 78 * Math.cos(b), 9 + Math.sin(b) * 36, Math.sin(a) * 78 * Math.cos(b)]; };
  for (let j = 0; j < 7; j++) for (let i = 0; i < 28; i++) { const q = [dome(i / 28, j / 7), dome((i + 1) / 28, j / 7), dome((i + 1) / 28, (j + 1) / 7), dome(i / 28, (j + 1) / 7)], m = dome((i + 0.5) / 28, (j + 0.5) / 7), t: V = [m[0] * 1.045, 9 + (m[1] - 9) * 1.05 + 1, m[2] * 1.045]; for (let k = 0; k < 4; k++) d.face([q[(k + 1) % 4], q[k], t], k % 2 ? 0x9a5f38 : 0xb27343, METAL); }
  d.lathe([[72, -2], [72, 9]], 28, 0x8f8578, WINDOWS); for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; d.beamTo([Math.cos(a) * 90, -1, Math.sin(a) * 90], [Math.cos(a) * 77, 10, Math.sin(a) * 77], 1.1, 0xb5ab9c); }
  // stands of the first corner and the esses
  y.along([-620, -300], [-640, -390], -1, 12, 44, 24, { seat: 0x1f7f4c }); y.along([-420, -400], [-330, -390], -1, 12, 44, 20, { seat: 0xb7352d });
  flag(y.put(60, -40), 74, 40, 23, (u, v) => (u < 0.33 ? 0x006847 : u > 0.67 ? 0xce1126 : Math.hypot((u - 0.5) * 1.75, v - 0.5) < 0.15 ? 0x8a6a34 : 0xf4f4f4));
  // the two volcanoes in the haze to the south-east
  y.b.into = 'far';
  for (const [x, z, r, h] of [[7200, 5200, 2600, 900], [6200, 3000, 3000, 760]] as const) { const m = y.put(x, z, 0, 0); m.sheet((u, v) => { const a = -u * TAU, q = 1 - v, n = 1 + 0.12 * Math.sin(a * 5 + v * 4) + 0.07 * Math.sin(a * 11); return [Math.cos(a) * r * q * n, h * Math.pow(v, 1.5) - 20, Math.sin(a) * r * q * n]; }, 30, 10, (_u, v) => (v > 0.72 ? 0xe9edf0 : 0x6f7f8c)); }
}

function interlagos(y: Yard) {
  // covered stands on the start straight, painted yellow and green, and the towers of the south zone
  const o = { seat: 0xd8b62a, roof: 0xe9ebe8, high: 6, rake: 0.6 };
  y.along([-290, 60], [-280, -90], -1, 13, 46, 30, o); y.along([-230, 300], [-220, 460], -1, 13, 46, 26, { ...o, seat: 0x1f7f4c }); y.along([-120, -330], [-40, -250], 1, 12, 42, 20, { seat: 0x2d5fa8, rake: 0.6 });
  y.along([-400, -330], [-430, -280], -1, 14, 40, 18, { seat: 0x1f7f4c });
  const t = y.at(-319, 75, 6); if (t) { mast(t, 48, 5, 0xd9dcdc); }
  const w = y.at(-329, -393, 9); if (w) { w.lathe([[3.2, -2], [2.7, 18], [7.4, 23], [7.4, 29], [0, 31]], 16, 0xe3e0d6); w.lathe([[7.5, 25], [7.5, 27]], 16, 0x1f7f4c); }
  y.b.into = 'far';
  for (let k = 0; k < 95; k++) { const a = -2.5 + ((k * 0.618) % 1) * 3.6, r = 1500 + ((k * 389) % 1700), h = 48 + ((k * 61) % 75); tower(y.put(Math.cos(a) * r, Math.sin(a) * r, k), block(24 + (k % 3) * 6, 18), h, [0xe9e5da, 0xd8d0c0, 0xc9cfd0, 0xe0c9a8, 0xd9b48c][k % 5], { kind: k % 4 ? BALCONY : WINDOWS, crown: 5 }); }
  y.b.into = 'near';
  flag(y.put(-150, 130), 34, 18, 11, (u, v) => { const a = (u - 0.5) * 1.6, b = v - 0.5; return Math.hypot(a, b) < 0.2 ? (Math.abs(b + 0.03 - a * 0.18) < 0.035 ? 0xf4f4f4 : 0x002776) : Math.abs(a) / 0.66 + Math.abs(b) / 0.4 < 1 ? 0xffdf00 : 0x009c3b; });
}

function vegas(y: Yard) {
  // the Sphere
  const [sx, sz] = y.geo(36.1209, -115.1617), s = y.put(sx, sz, 0);
  s.ball(0, 34, 0, 78, 0x2f7dff, SCREEN, 48, 26, 0.355); s.lathe([[70, -2], [73, 6], [73, 9]], 40, 0x2b2f34, METAL);
  // High Roller
  const [hx, hz] = y.geo(36.1175, -115.1681), h = y.put(hx, hz, 1.73); wheel(h, 79, 28, { rim: 0xe6eaec, cabin: 0xdff1ff, legs: white, hub: 88, glow: y.night ? 0xff3fa0 : undefined, double: false, size: [6.4, 6.4, 6.4] });
  // half-size Eiffel Tower, legs through the casino, warm lights
  const e = y.put(-475, 388, 0.02), steel = y.night ? 0xe0a050 : 0x7f6a4c, wide = (v: number) => 31 * Math.pow(Math.max(0, 1 - v), 2.3) + 1.6 * (1 - v) + 0.5;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    e.tube(range(0, 1, 0.05).map((v) => [a * wide(v), v * 158, b * wide(v)] as V), (v) => 1.5 * (1 - v) + 0.35, steel, 5, METAL);
    e.tube(range(0, 0.4, 0.05).map((v) => [a * (wide(v) - 9 * (1 - v * 2.4)), v * 158, b * (wide(v) - 9 * (1 - v * 2.4))] as V), (v) => 1.2 - v * 0.6, steel, 4, METAL);
  }
  for (let k = 0; k < 26; k++) { const v = k / 27, w = (k + 1) / 27, p = wide(v), q = wide(w); for (let i = 0; i < 4; i++) { const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]], [a, b] = c[i], [d, g] = c[(i + 1) % 4]; if (k > 7) { e.beamTo([a * p, v * 158, b * p], [d * q, w * 158, g * q], 0.32, steel); e.beamTo([d * p, v * 158, g * p], [a * q, w * 158, b * q], 0.32, steel); } else { e.beamTo([a * p, v * 158, b * p], [a * q - Math.sign(a - d) * 4, w * 158, b * q - Math.sign(b - g) * 4], 0.4, steel); } } }
  for (const [v, r] of [[0.2, 2.5], [0.4, 2], [0.93, 2.6]] as const) { const w = wide(v) + r; e.box(0, v * 158, 0, w * 2, 3.4, w * 2, y.night ? 0xffc26a : steel, y.night ? GLOW : METAL); } for (const i of [0, 1, 2, 3]) e.at(0, 0, 0, (i * Math.PI) / 2).tube(range(0, Math.PI, Math.PI / 12).map((a) => [Math.cos(a) * 21, 6 + Math.sin(a) * 22, wide(0.12) - 1] as V), 0.8, steel, 4, METAL);
  e.tube([[0, 156, 0], [0, 167, 0]], 0.4, steel, 5, METAL);
  // the balloon sign and the lake fountains
  const b = y.at(-560, 470, 7); if (b) { b.ball(0, 34, 0, 14, 0x2456c8, y.night ? GLOW : METAL, 16, 12); b.lathe([[14.3, 32], [14.3, 36]], 20, 0xffc84a, y.night ? GLOW : METAL); b.lathe([[1.2, 0], [1, 14], [3, 18], [3, 21]], 8, 0xc9a34a, METAL); }
  const w = y.put(-652, 349, 1.57, y.height(-652, 349)); for (let k = 0; k < 33; k++) { const t = (k - 16) * 7, g = 14 + 30 * Math.sin(k * 0.55) ** 2; w.tube([[t, 0, Math.sin(k * 0.4) * 12], [t, g, Math.sin(k * 0.4) * 12]], (q) => 0.35 + q * 0.7, y.night ? 0xd9ecff : 0xeaf4f7, 5, y.night ? GLOW : PLAIN); }
  // needle at the north end, black pyramid with its beam in the south
  y.b.into = 'far';
  const n = y.put(1022, -3501); n.lathe([[24, 0], [9, 40], [7, 180], [8, 235], [24, 246], [25, 262], [14, 270], [4, 276], [2, 300], [0.4, 350]], 18, 0xd9d4c8, METAL); if (y.night) { n.lathe([[25.2, 250], [25.2, 260]], 18, 0xff5a3a, GLOW); n.lathe([[1.6, 276], [0.6, 348]], 6, 0xff2f2f, GLOW); }
  const [px, pz] = y.geo(36.0955, -115.1761), k = 0.72, p = y.put(px * k, pz * k, 0); p.face([[-90, 0, 90], [90, 0, 90], [0, 107, 0]], 0x1b2126, CURTAIN, [[0, 0], [180, 0], [90, 107]]); p.face([[90, 0, 90], [90, 0, -90], [0, 107, 0]], 0x1b2126, CURTAIN, [[0, 0], [180, 0], [90, 107]]); p.face([[90, 0, -90], [-90, 0, -90], [0, 107, 0]], 0x1b2126, CURTAIN, [[0, 0], [180, 0], [90, 107]]); p.face([[-90, 0, -90], [-90, 0, 90], [0, 107, 0]], 0x1b2126, CURTAIN, [[0, 0], [180, 0], [90, 107]]);
  if (y.night) p.tube([[0, 105, 0], [0, 900, 0]], (t) => 1.6 + t * 5, 0x3a4a5c, 6, GLOW);
  y.b.into = 'near';
  // pylons with moving pictures along the Strip
  const from = y.near(-300, -1050), to = y.near(-560, 800), hues = [0xff2f6d, 0x2f7dff, 0xffa42a, 0xb04dff, 0x24d6c8, 0xff5a3a];
  for (let j = 0; j < 22; j++) for (const side of [-1, 1]) {
    const share = from + ((to - from) * (j + 0.3 + (side > 0 ? 0.45 : 0))) / 22, f = y.lap(share, side * (y.wall(share, side) + 9)), x = f.x - y.centre.x, z = f.z - y.centre.z;
    if (y.clear(x, z, 14) < 5.5) continue;
    y.take(x, z, 6); const H = 13 + ((j * 7 + side * 3 + 10) % 5) * 4.5, hue = hues[(j + (side > 0 ? 3 : 0)) % 6];
    f.box(0, H * 0.18, 0, 1.6, H * 0.36 + 2, 4, 0x2a2d31, METAL); f.box(0, H * 0.66, 0, 1.4, H * 0.62, 8, hue, SCREEN); for (const q of [-1, 1]) f.box(0, H * 0.66, q * 4.3, 1.8, H * 0.66, 0.5, hue, GLOW); f.box(0, H + 0.3, 0, 1.8, 0.7, 9.2, hue, GLOW);
    if (j % 3 === 0) f.at(0, H + 0.6, 0).lathe([[2.4, 0], [3, 1.6], [2.2, 3.2], [0, 4.4]], 10, 0xffe08a, GLOW);
  }
  const o = { seat: 0x2a2d33, roof: 0x24282c, high: 6 }; y.along([600, -60], [620, 60], -1, 10, 42, 22, o); y.along([330, 270], [330, 200], 1, 10, 40, 18, o); y.along([560, -330], [610, -260], -1, 10, 40, 22, o); y.along([-560, 720], [-510, 760], -1, 10, 40, 16, o);
}
export const americas: Record<string, (y: Yard) => void> = { 'au-1953': melbourne, 'us-2022': miami, 'ca-1978': montreal, 'us-2012': austin, 'mx-1962': mexico, 'br-1940': interlagos, 'us-2023': vegas };
export type { Frame };
