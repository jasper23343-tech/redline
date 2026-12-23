import * as T from 'three';
import type { Bend, Road } from '../../road';
import { shoulder } from '../ground';
import { SIGNAL, type Kit } from '../kit';
import type { Art, Cell, Signs } from './art';
import type { Taken } from './stands';
import type { Flags, People } from './people';

type Place = {
  rd: Road; kit: Kit; signs: Signs; art: Art; people: People; flags: Flags; taken: Taken; night: boolean;
  free: (x: number, z: number, r: number) => boolean; random: () => number; dry: (x: number, z: number) => boolean; ground: (x: number, z: number) => number; edge: (s: number, side: number) => number;
};
const AHEAD = 0, BACK = Math.PI;

/** Start gantry. The name is set in two halves with the lights between them, clear of the grid position in the middle of the screen. */
export function gantry({ rd, kit, signs, art, night }: Place) {
  const kart = rd.kart, { p, a } = rd.at(0, 0), { box, beam } = kit.frame(p, a), L = rd.sample(rd.wall[0], 0) + 0.7, R = rd.w + 4, W = (L + R) / 2, mid0 = (R - L) / 2, y = kart ? 4.4 : 6.6, high = kart ? 1 : 1.5;
  for (const z of [-L, R]) { for (const x of [-0.5, 0.5]) box(x, y / 2 + 0.6, z, 0.18, y + high, 0.18, 0x23272d); for (let q = 0; q < y; q += 1.2) beam([-0.5, q, z], [0.5, q + 1.2, z], 0.07, 0x3d444c); }
  for (const x of [-0.5, 0.5]) for (const q of [0, high]) box(x, y + q, mid0, 0.13, 0.13, W * 2, 0x23272d);
  for (let z = -L; z < R - 0.5; z += 1.2) beam([0, y, z], [0, y + high, z + 1.2], 0.07, 0x3d444c);
  const gap = kart ? 1.9 : 2.7, wide = rd.w + 3.2 - gap, h = Math.min(high, wide / 4.435);
  for (const [i, z] of [-1, 1].entries()) {
    const mid = z * (gap + wide / 2);
    box(-0.56, y + high / 2, mid, 0.06, high + 0.1, wide + 0.1, 0x101217); box(0.56, y + high / 2, mid, 0.06, high + 0.1, wide + 0.1, 0x101217);
    signs.on(p, a, -0.61, y + high / 2, mid, AHEAD, h * 4.435, h, art.cell('half' + i), night ? 0.5 : 0.16);
    signs.on(p, a, 0.61, y + high / 2, mid, BACK, wide, wide / 8, art.board(i ? 0 : 1), night ? 0.4 : 0.05);
  }
  box(-0.62, y - 0.42, 0, 0.3, 0.62, kart ? 2.7 : 4.2, 0x101317);
}

/** Footbridges and arches over the straights, a partner towards the cars and the name of the race behind. */
export function bridges({ rd, kit, signs, art, night, taken }: Place, spots: number[]) {
  spots.forEach((s, i) => {
    if (rd.inPits(s) || rd.inPits(s + 30) || Math.abs(rd.sample(rd.curve, s)) > 0.004) return;
    const L = rd.sample(rd.wall[0], s) + 1.2, R = rd.sample(rd.wall[1], s) + 1.2, mid = (R - L) / 2, span = L + R, { p, a } = rd.at(s, 0), { box, beam } = kit.frame(p, a);
    const arch = i % 2 === 0, y = 7.6, tall = Math.min(2.3, span / 8), face = arch ? art.board(i * 2) : art.cell('title')!, cols = arch ? Math.max(1, Math.round(span / (tall * 8))) : 1;
    const wide = arch ? span / cols : Math.min(span, 26);
    for (const t of [-L, R]) {
      if (arch) box(0, 4.3, t, 1.2, 8.8, 0.8, 0xe6e8e9);
      else { for (const x of [-1, 1]) box(x, 3.4, t, 0.3, 7, 0.3, 0x59616a); beam([-1, 0.2, t], [1, 6.2, t], 0.14, 0x59616a); }
      const q = rd.at(s, t).p; taken.push({ x: q.x, z: q.z, r: 2 });
    }
    box(0, y, mid, arch ? 1.1 : 2.4, tall, span + 0.4, 0x15181d);
    if (!arch) { box(0, y + tall / 2 + 1.9, mid, 2.7, 0.12, span + 0.8, 0xd9dddf); for (let z = -L; z <= R; z += 3) for (const x of [-1.15, 1.15]) box(x, y + tall / 2 + 0.9, z, 0.08, 1.9, 0.08, 0x8b9299); }
    const off = arch ? 0.6 : 1.26;
    for (let c = 0; c < cols; c++) {
      const z = mid + (c - (cols - 1) / 2) * wide, h = arch ? tall : Math.min(tall, wide / 15.5);
      signs.on(p, a, -off, y, z, AHEAD, wide, h, face, night ? 0.4 : 0.05);
      signs.on(p, a, off, y, z, BACK, wide, h, arch ? face : art.cell('title'), night ? 0.4 : 0.05);
    }
  });
}

/** Distance boards into the big stops, a number at every corner. Both stand on the barrier, not in front of it. */
export function plates({ rd, kit, signs, art, night, edge }: Place, bends: Bend[], stops: Bend[], high: (s: number, side: number) => boolean) {
  const board = (s: number, side: number, cell: Cell | undefined, w: number, h: number, up: number) => {
    const { p, a } = rd.at(s, side * (rd.sample(rd.wall[side < 0 ? 0 : 1], s) + edge(s, side) + 0.16)), { box } = kit.frame(p, a);
    box(0.05, up, 0, 0.05, h + 0.06, w + 0.06, 0x2c3137); box(0.08, up / 2, 0, 0.07, up, 0.07, 0x3a4047);
    signs.on(p, a, 0.02, up, 0, AHEAD, w, h, cell, night ? 0.5 : 0.08);
  };
  for (const b of stops) for (const d of [150, 100, 50]) { const s = b.entry + 45 - d; if (!rd.inPits(s)) for (const side of [-b.dir, b.dir]) board(s, side, art.cell('d' + d), 1.05, 1.37, high(s, side) ? 3.05 : 1.9); }
  let last = -1e9;
  bends.forEach((b, i) => { const s = b.s - (rd.kart ? 9 : 26); if (s - last < (rd.kart ? 14 : 40) || rd.inPits(s)) return; last = s; board(s, -b.dir, art.cell('turn' + (i + 1)), rd.kart ? 0.6 : 0.86, rd.kart ? 0.6 : 0.86, rd.kart ? 1.3 : high(s, -b.dir) ? 2.8 : 1.75); });
}

/** Marshal posts with a light panel, camera towers, recovery cranes, screens, flags along the straights. */
export function posts(q: Place, bends: Bend[]) {
  const { rd, kit, signs, art, people, flags, night, edge, random, free, taken, dry, ground } = q, kart = rd.kart;
  const spot = (s: number, side: number, out: number) => rd.at(s, side * (rd.sample(rd.wall[side < 0 ? 0 : 1], s) + out));
  for (let s = 180, i = 0; s < rd.L - 120; s += kart ? 130 : 340, i++) {
    const side = i % 2 ? 1 : -1, { p, a } = spot(s, side, edge(s, side) + 0.35), { box } = kit.frame(p, a);
    if (!dry(p.x, p.z)) continue;
    box(0, 1.4, 0, 0.12, 2.8, 0.12, 0x3d444b); box(0, 3.1, 0, 0.16, 1.2, 1.7, 0x0c0e11); box(-0.09, 3.1, 0, 0.04, 1.04, 1.54, 0x222222, SIGNAL); box(0, 3.76, 0, 0.5, 0.06, 1.8, 0x23272c);
    if (kart) { const m = spot(s + 1.4, side, 1.6).p; if (dry(m.x, m.z)) people.add(m, a - (side * Math.PI) / 2 + 0.6, 0xf26a1b); continue; }
    { const m = spot(s + 2.4, side, 2.6).p; if (!dry(m.x, m.z)) continue; }
    box(2.4, 0.5, side * 1.5, 3, 1, 2, 0x8d9296); for (const x of [1, 3.8]) for (const z of [0.6, 2.4]) box(x, 2.1, side * z, 0.07, 2.3, 0.07, 0xd7dbdd);
    box(2.4, 3.3, side * 1.5, 3.4, 0.1, 2.5, 0xe9ebec); box(2.4, 1.5, side * 0.52, 3, 0.9, 0.06, 0xe8641c);
    signs.on(p, a, 2.4, 1.5, side * 0.48, (side * Math.PI) / 2, 3, 0.375, art.board(i * 7 + 3));
    for (const x of [1.7, 3]) { const m = rd.at(s + x, side * (rd.sample(rd.wall[side < 0 ? 0 : 1], s) + edge(s, side) + 1.6)); m.p.y += 1; people.add(m.p, a - (side * Math.PI) / 2 + (random() - 0.5), 0xf26a1b); }
  }
  // camera towers on the outside of the corners, a crane beside every other one
  let towers = 0;
  bends.forEach((b, i) => {
    if (towers >= (kart ? 3 : 9) || i % 2) return;
    for (const at of [b.s + 6, b.s + 40, b.s - 30]) {
      const out = kart ? 3 : 6.5, { p, a } = spot(at, -b.dir, out);
      if (rd.inPits(at) || !free(p.x, p.z, kart ? 1.2 : 2.4)) continue;
      const { box, beam } = kit.frame(p, a), h = kart ? 3 : 6.4, foot = Math.max(0.5, p.y - ground(p.x, p.z) + 0.6);
      for (const x of [-1, 1]) for (const z of [-1, 1]) box(x, (h - foot) / 2, z, 0.08, h + foot, 0.08, 0xb9bec2);
      for (let y = 0.4; y < h - 1; y += 1.9) for (const z of [-1, 1]) { beam([-1, y, z], [1, y + 1.9, z], 0.05, 0xb9bec2); beam([z, y, -1], [z, y + 1.9, 1], 0.05, 0xb9bec2); }
      box(0, h, 0, 2.3, 0.12, 2.3, 0x4b5259); for (const z of [-1.1, 1.1]) { box(0, h + 1, z, 2.3, 0.05, 0.05, 0xd7dbdd); box(z, h + 1, 0, 0.05, 0.05, 2.3, 0xd7dbdd); }
      box(-0.5, h + 1.35, b.dir * 0.5, 0.75, 0.3, 0.3, 0x15171a); box(-0.4, h + 0.65, b.dir * 0.5, 0.08, 1.2, 0.08, 0x2a2e33);
      const m = p.clone(); m.y += h + 0.06; people.add(m, a - (b.dir * -Math.PI) / 2, 0x22262b);
      taken.push({ x: p.x, z: p.z, r: 2.4 }); towers++;
      if (!kart && towers % 2) {
        const c = spot(at + 14, -b.dir, 9);
        const low = ground(c.p.x, c.p.z);
        if (free(c.p.x, c.p.z, 3.4) && Math.abs(low - c.p.y) < 2.5) {
          c.p.y = low;
          const { box: b2, beam: arm } = kit.frame(c.p, c.a), y = 0xe6a91c;
          b2(0, 0.9, 0, 5.4, 1, 2.3, y); b2(1.6, 2, 0, 1.7, 1.5, 2, 0x2a2f35); b2(-1.2, 1.9, 0, 1.6, 1.1, 1.8, y);
          for (const x of [-1.8, 1.8]) for (const z of [-1.1, 1.1]) b2(x, 0.5, z, 1.1, 1, 0.4, 0x17181a);
          arm([-1.2, 2.4, 0], [1.6, 11.5, b.dir * 1.6], 0.42, y); arm([1.6, 11.5, b.dir * 1.6], [2, 6.4, b.dir * 1.8], 0.05, 0x22262b);
          taken.push({ x: c.p.x, z: c.p.z, r: 3.6 });
        }
      }
      return;
    }
  });
  // screens for the stands, turned towards the oncoming cars
  if (!kart) [bends[1], bends[Math.floor(bends.length * 0.45)], bends[Math.floor(bends.length * 0.8)]].forEach((b) => {
    if (!b) return;
    for (const at of [b.s + 24, b.s + 52, b.s - 40]) {
      const { p, a } = spot(at, -b.dir, 8);
      if (rd.inPits(at) || !free(p.x, p.z, 4.5)) continue;
      const turn = -b.dir * 0.75, frame = kit.frame(p, a + turn), foot = Math.max(1, p.y - ground(p.x, p.z) + 0.8);
      for (const z of [-3, 3]) frame.box(0.5, (7 - foot) / 2, z, 0.3, 7 + foot, 0.3, 0x3a4047);
      frame.box(0.3, 5.6, 0, 0.5, 5.2, 8.8, 0x0b0d10);
      signs.on(p, a + turn, 0.03, 5.6, 0, AHEAD, 8.3, 4.67, art.cell('screen'), night ? 0.9 : 0.75);
      taken.push({ x: p.x, z: p.z, r: 5 });
      return;
    }
  });
  const teams = kart ? 5 : 10, step = kart ? 9 : 15;
  for (let k = 0; k < (kart ? 8 : 16); k++) {
    const s = (kart ? 32 : 104) + k * step, { p, a } = spot(s, -1, 1.7);
    if (!free(p.x, p.z, 0.3)) continue;
    kit.frame(p, a).box(0, kart ? 2.4 : 3.4, 0, 0.08, kart ? 6 : 8, 0.08, 0xd7dbdd);
    p.y += kart ? 4.9 : 6.7;
    flags.add(p, a + 2.6, kart ? 1.4 : 2, art.cell(k % 3 === 0 ? 'flag' : k % 3 === 1 ? 'series' : 'fan' + (k % teams)) ?? art.cell('flag'));
  }
}

/** Logos on the grass and the asphalt runoff, laid over the ribbon and read from the road. */
export function painted({ rd, art, random }: Place, trap: [Float32Array, Float32Array], stops: Bend[]) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const lay = (s0: number, long: number, side: number, t0: number, deep: number, cell: Cell, facing: boolean) => {
    const cols = Math.max(2, Math.round(long / rd.step)), rows = 5, k = pos.length / 3;
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const s = s0 + (long * c) / cols, t = side * (t0 + (deep * r) / rows), { p } = rd.at(s, t);
      pos.push(p.x, p.y + shoulder(rd, s, t) + 0.018, p.z);
      // along the road: the foot of the letters is at the road. facing: across it, foot towards the cars
      const u = facing ? (side > 0 ? r / rows : 1 - r / rows) : side > 0 ? 1 - c / cols : c / cols, v = facing ? c / cols : r / rows;
      uv.push(cell[0] + (cell[2] - cell[0]) * u, cell[1] + (cell[3] - cell[1]) * v);
      if (r && c) { const q = k + r * (cols + 1) + c; index.push(q - cols - 2, q - cols - 1, q, q - cols - 2, q, q - 1); }
    }
  };
  let next = 0;
  const cell = () => art.cell('paint' + (next++ % 6))!;
  const room = (s: number, long: number, side: number) => { let m = 1e9; for (let q = 0; q <= long; q += rd.step) { const j = side < 0 ? 0 : 1, i = rd.index(s + q); if (rd.inPits(s + q) || (rd.trap === 1 && trap[j][i] > 0.25) || Math.abs(rd.curve[i]) > 0.006) return 0; m = Math.min(m, rd.wall[j][i] - rd.w); } return m; };
  for (let s = 200; s < rd.L - 260; s += 45 + random() * 60) for (const side of random() < 0.5 ? [-1, 1] : [1, -1]) {
    const free = room(s, 24, side);
    if (free < 7.5) continue;
    const deep = Math.min(5.4, free - 3.6);
    lay(s, deep * 3.55, side, rd.w + 2.3, deep, cell(), false); s += 60;
    break;
  }
  if (rd.trap === 2) for (const b of stops) {
    const side = -b.dir, s = b.entry + (b.s - b.entry) * 0.55, free = rd.sample(rd.wall[side < 0 ? 0 : 1], s) - rd.w;
    if (free > 8 && !rd.inPits(s)) lay(s, 7, side, rd.w + 2.4, Math.min(12, free - 3.4), cell(), true);
  }
  if (!index.length) return null;
  // every face looks up
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
    if ((pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) < 0) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  const nor = g.getAttribute('normal'); for (let i = 0; i < nor.count; i++) nor.setXYZ(i, 0, 1, 0);
  const mat = new T.MeshStandardMaterial({ map: art.signs, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  mat.name = 'painted';
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'vec4 ink=texture2D(map,vMapUv); diffuseColor=vec4(ink.rgb/max(ink.a,.02)*.72,ink.a*.86);'); };
  const m = new T.Mesh(g, mat); m.name = 'painted'; m.receiveShadow = true; m.renderOrder = 1;
  return m;
}

/** Yellow sausage kerbs behind the inside kerb of the Monza chicanes. */
export function sausages({ rd, kit }: Place, bends: Bend[]) {
  if (rd.id !== 'it-1922' && rd.id !== 'at-1969') return;
  for (const b of bends) if (b.speed < 42) for (let s = b.s - 9; s <= b.s + 9; s += 1.5) {
    const t = b.dir * (rd.w + 1.35), { p, a } = rd.at(s, t);
    if (rd.inPits(s)) continue;
    p.y += shoulder(rd, s, t);
    kit.frame(p, a).box(0, 0.05, 0, 1.44, 0.1, 0.42, 0xe8a51b); kit.frame(p, a).box(0, 0.115, 0, 1.4, 0.05, 0.22, 0xeeb02a);
  }
}
