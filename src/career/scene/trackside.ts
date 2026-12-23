import * as T from 'three';
import { Crowd } from '../../world/env/Crowd';
import type { Heat } from '../sim';
import { wrap } from '../road';
import { fbm, noise2, type Ground } from './ground';
import { GLOW, Kit, WINDOWS } from './kit';
import type { Look } from './looks';
import { art as atlas, Signs } from './trackside/art';
import { barriers, BLOCKS, TYRES, type Edge } from './trackside/barriers';
import { bridges, gantry, painted, plates, posts, sausages } from './trackside/furniture';
import { paintOf } from './trackside/partners';
import { Flags, People } from './trackside/people';
import { pits } from './trackside/pits';
import { dress, stands, type Taken } from './trackside/stands';

export function trackside(h: Heat, land: Ground, look: Look, id: string, taken: Taken = []) {
  const rd = h.road, w = rd.w, n = rd.n, kart = rd.kart, kit = new Kit(look.night), group = new T.Group();
  let seed = [...id].reduce((a, c) => (31 * a + c.charCodeAt(0)) % 2147483647, 17);
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const entries = [5, 6, 10, 11, 11][h.k], art = atlas(h.k, id, entries, h.bends.length), signs = new Signs(art, look.night), people = new People(), flags = new Flags();
  const point = (s: number, t: number, up = 0) => { const { p, a } = rd.at(s, t); p.y += up; return { p, a }; };
  const wallAt = (s: number, side: number) => rd.sample(rd.wall[side < 0 ? 0 : 1], s);
  const garages = (s: number, side: number) => side > 0 && (wrap(s + 52, rd.L) < 98);
  const free = (x: number, z: number, r: number) => land.near.clear(x, z, r + 6) > r && !taken.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r);
  const paint = paintOf(id, look.kerb, kart), accent = paint.kerb[0];

  // ------------------------------------------------------------------ where the big stops are, and what waits behind them
  const drops = h.bends.map((b) => ({ ...b, drop: rd.sample(h.plan.ideal, b.entry) - b.speed })).sort((a, b) => b.drop - a.drop);
  const stops = kart ? [] : drops.filter((q) => q.drop > 14), edge: Edge = { soft: [new Uint8Array(n), new Uint8Array(n)], fenced: new Uint8Array(n), heavy: [] };
  if (!rd.street) for (const j of [0, 1]) for (let i = 0; i < n; i++) if (land.trap[j][i] > 0.5) edge.soft[j][i] = TYRES;
  for (const b of stops) {
    // the outside of this corner may be the inside of the next: stop before it hides the way
    const next = h.bends.find((q) => wrap(q.s - b.s, rd.L) > 1 && wrap(q.s - b.s, rd.L) < 130 && q.dir !== b.dir);
    const from = b.entry + (b.s - b.entry) * 0.45, to = next ? b.s : b.s + 34;
    edge.heavy.push({ from, to, side: -b.dir });
    for (let s = from; s <= (rd.street ? b.s + 12 : to); s += rd.step) if (!rd.inPits(s)) edge.soft[b.dir > 0 ? 0 : 1][rd.index(s)] = BLOCKS;
  }
  const thick = (s: number, side: number) => (edge.soft[side < 0 ? 0 : 1][rd.index(s)] ? (kart ? 0.6 : 1) : 0.4);
  const place = { rd, kit, signs, art, people, flags, taken, night: look.night, free, random, edge: thick, dry: (x: number, z: number) => land.near.clear(x, z, 4) > 0.25, ground: land.heightAt };

  // ------------------------------------------------------------------ grandstands
  const { stand, records } = stands(rd, kit, signs, art, taken, random);
  const fence = (s: number, reach: number) => { for (let k = -reach; k <= reach; k += rd.step) edge.fenced[rd.index(s + k)] = 1; };
  if (kart) for (const s of [-22, 5]) { const { p, a } = point(s, -wallAt(s, -1) - 1.4); stand(p, a, -1, 24, 6, true, accent); }
  else for (let s = -99; s <= 82; s += 30.2) { const { p, a } = point(s, -wallAt(s, -1) - 2); stand(p, a, -1, 30, 14, true, accent); }
  fence(0, kart ? 40 : 120);
  let built = 0;
  for (const b of drops) {
    if (built >= (kart ? 3 : rd.street ? 9 : 8)) break;
    const length = kart ? 16 : rd.street ? 24 : 42, rows = kart ? 5 : rd.street ? 11 : 15, deep = rows * 0.95 + 3;
    place: for (const at of [b.s + 12, b.s, b.entry + 30, b.entry + 70, b.s + 45])
      for (const side of [-b.dir, b.dir]) {
        if (rd.inPits(at)) continue;
        const { p, a } = point(at, side * (wallAt(at, side) + (kart ? 2 : 3.6)), 0.2);
        const m = new T.Matrix4().makeRotationY(-a).setPosition(p), v = new T.Vector3();
        let ok = true;
        for (const [x, z] of [[-0.5, 0], [0, 0], [0.5, 0], [-0.5, 1], [0, 1], [0.5, 1], [-0.25, 0], [0.25, 0]]) {
          v.set(x * length, 0, side * z * deep).applyMatrix4(m);
          if (land.near.clear(v.x, v.z, 12) < 1.2 || taken.some((o) => Math.hypot(o.x - v.x, o.z - v.z) < o.r)) ok = false;
        }
        if (!ok) continue;
        stand(p, a, side, length, rows, !kart && random() > 0.45, [accent, 0x2b5ea7, 0xb6342c, 0x4a5561][built % 4]);
        fence(at, length / 2 + 18);
        built++;
        break place;
      }
  }

  // ------------------------------------------------------------------ pit building, open garages facing the road
  pits(rd, h.k, kit, signs, art, people, flags, entries, accent, random, (x, z) => land.near.clear(x, z, 6) > 0.35);
  if (!kart) for (let s = -46; s <= 40; s += 8.6) { const { p } = point(s, w + 9); taken.push({ x: p.x, z: p.z, r: 11 }); }
  else for (let s = -56; s <= 44; s += 9) { const { p } = point(s, w + 9); taken.push({ x: p.x, z: p.z, r: 8 }); }

  // ------------------------------------------------------------------ gantry, bridges, boards, posts, lamps
  gantry(place);
  const lamps = new T.InstancedMesh(new T.CircleGeometry(kart ? 0.16 : 0.24, 20), new T.MeshBasicMaterial({ color: new T.Color(4.2, 0.1, 0.03) }), 10);
  const lampAt = (i: number) => { const row = Math.floor(i / 5), { p, a } = point(-0.8, ((i % 5) - 2) * (kart ? 0.5 : 0.8)); p.y += (kart ? 4.4 : 6.6) - 0.28 - row * 0.3; return new T.Matrix4().makeRotationY(-Math.PI / 2 - a).setPosition(p); };
  for (let i = 0; i < 10; i++) lamps.setMatrixAt(i, lampAt(i));
  lamps.frustumCulled = false;
  group.add(lamps);

  if (!kart) bridges(place, [...h.zones, { from: rd.L * 0.36, length: 120 }, { from: rd.L * 0.71, length: 120 }].slice(0, 4).map((z) => z.from + z.length * 0.55));
  plates(place, h.bends, stops, (s, side) => edge.heavy.some((z) => z.side === side && wrap(s - z.from, rd.L) <= z.to - z.from + 3));
  posts(place, h.bends);
  sausages(place, h.bends);
  if (look.night || id === 'ae-2009') {
    const tall = kart ? 9 : 17;
    for (let s = 0, i = 0; s < rd.L - 15; s += kart ? 30 : 46, i++) {
      const side = i % 2 ? 1 : -1, out = garages(s, side) ? 15 : 1.6, { p, a } = point(s, side * (wallAt(s, side) + out)), { box, beam } = kit.frame(p, a);
      if (land.near.clear(p.x, p.z, 4) < 0.3) continue;
      box(0, tall / 2, 0, 0.3, tall, 0.3, 0x70777e); beam([0, tall, 0], [0, tall + 0.9, -side * 3], 0.2, 0x70777e);
      box(0, tall + 0.7, -side * 3, 3.4, 0.5, 0.35, 0x2b3036); box(0, tall + 0.5, -side * 3.05, 3.2, 0.22, 0.42, 0xfff3dd, GLOW);
    }
  }
  for (let i = 0; i < n; i += Math.max(1, Math.round(5 / rd.step))) if (edge.fenced[i] || rd.street) for (const side of [-1, 1]) {
    if (garages(i * rd.step, side) || (kart && rd.inPits(i * rd.step) && side > 0)) continue;
    const s = i * rd.step, { p, a } = point(s, side * (wallAt(s, side) + thick(s, side) + 0.02)), { box, beam } = kit.frame(p, a);
    box(0, 2, 0, 0.09, 3.9, 0.09, 0x565d64); beam([0, 3.9, 0], [0, 4.5, -side * 0.7], 0.07, 0x565d64);
  }

  // ------------------------------------------------------------------ barriers and fences
  const wall = barriers(rd, land, art, look.night, paint.kerb, edge, garages, random);
  group.add(wall.group);
  const logos = rd.street || kart ? null : painted(place, land.trap, stops);
  if (logos) group.add(logos);

  // ------------------------------------------------------------------ bridges where the course crosses itself
  for (let i = 0; i < n; i += 2) for (let j = i + 60; j < Math.min(n, i + n - 60); j += 2) {
    const a = rd.path[i], b = rd.path[j];
    if (Math.abs(a.x - b.x) > 3.2 || Math.abs(a.z - b.z) > 3.2 || Math.abs(a.y - b.y) < 4) continue;
    const up = a.y > b.y ? i : j, down = up === i ? j : i, { box } = kit.frame(rd.path[up].clone(), rd.yaw[up]);
    const W = rd.wall[0][up] + rd.wall[1][up] + 2, c = Math.cos(rd.yaw[up]), q = Math.sin(rd.yaw[up]), o = rd.path[up];
    // the piers stand behind the barriers of the road below
    const blocked = (x: number) => [-0.5, -0.25, 0, 0.25, 0.5].some((e) => {
      const px = o.x + c * x - q * e * W, pz = o.z + q * x + c * e * W;
      for (let k = -40; k <= 40; k++) {
        const m = wrap(down + k, n), dx = px - rd.path[m].x, dz = pz - rd.path[m].z, y = rd.yaw[m], along = dx * Math.cos(y) + dz * Math.sin(y), t = -dx * Math.sin(y) + dz * Math.cos(y);
        if (Math.abs(along) < rd.step && Math.abs(t) < rd.wall[t < 0 ? 0 : 1][m] + 2.4) return true;
      }
      return false;
    });
    const pier = (side: number) => { let x = 12; while (x < 70 && blocked(side * x)) x += 2; return x; };
    const back = pier(-1), front = pier(1);
    box((front - back) / 2, -1.05, 0, front + back + 6, 1.5, W, 0x8d8f8e);
    for (const x of [-back, front]) box(x, -5, 0, 3, 8, W, 0x9b9d9b);
    j += 60; i += 20;
  }

  // ------------------------------------------------------------------ town and trees
  const { x0, z0, x1, z1 } = land.bounds;
  if (look.blocks) {
    const pale = id === 'mc-1929' ? [0xe3c9a4, 0xd9a78a, 0xe9ddc6, 0xcfc4ae, 0xe6b98d] : [0x9aa3aa, 0xb8b4aa, 0x7d8a96, 0xc7c9c8, 0x8b8377];
    for (let x = x0 + 60; x < x1 - 60; x += 27) for (let z = z0 + 60; z < z1 - 60; z += 27) {
      if (random() > look.blocks * 1.1) continue;
      const px = x + random() * 9, pz = z + random() * 9, sx = 13 + random() * 11, sz = 13 + random() * 11, r = Math.hypot(sx, sz) / 2;
      const clear = land.near.clear(px, pz, 260);
      if (clear < r + 2 || clear > 235 || taken.some((o) => Math.hypot(o.x - px, o.z - pz) < o.r + r)) continue;
      const tower = noise2(px / 140, pz / 140) > 0.55 && id !== 'mc-1929', floors = Math.round(tower ? 9 + random() * 16 : 3 + random() * (id === 'mc-1929' ? 8 : 5));
      const y = land.heightAt(px, pz), hgt = floors * 3.4 + 1, yaw = Math.round(noise2(px / 200, pz / 200) * 6) * 0.35;
      const { box } = kit.frame(new T.Vector3(px, y, pz), yaw), c = pale[Math.floor(random() * 5)];
      const dim = new T.Color(c).multiplyScalar(look.night ? 0.4 : 1).getHex();
      // foundations reach the lowest corner, so nothing floats on a slope
      let foot = -4;
      for (const u of [-0.55, 0.55]) for (const w of [-0.55, 0.55]) {
        const ox = u * sx, oz = w * sz;
        foot = Math.min(foot, land.heightAt(px + ox * Math.cos(yaw) - oz * Math.sin(yaw), pz + ox * Math.sin(yaw) + oz * Math.cos(yaw)) - y - 1.5);
      }
      box(0, (hgt + foot) / 2, 0, sx, hgt - foot, sz, dim, WINDOWS);
      box(0, hgt + 0.3, 0, sx + 0.5, 0.7, sz + 0.5, look.night ? 0x2c3034 : 0xb9b6ae);
      if (random() > 0.5) box(sx * 0.2, hgt + 1.6, 0, 3.4, 2.4, 3, 0x7b7f82);
      taken.push({ x: px, z: pz, r: r * 0.8 });
    }
  }
  const trees: { x: number; z: number; y: number; w: number; h: number; code: number; seed: number }[] = [];
  const cell = kart ? 5.4 : 7.4;
  for (let x = x0 + 8; x < x1 - 8; x += cell) for (let z = z0 + 8; z < z1 - 8; z += cell) {
    const px = x + (random() - 0.5) * cell, pz = z + (random() - 0.5) * cell;
    const wood = fbm(px / 85 + 3, pz / 85 - 8);
    const cover = T.MathUtils.smoothstep(wood, 0.78 - look.trees * 0.75, 0.9 - look.trees * 0.72);
    if (random() > cover * 0.93 + 0.004 * (look.trees > 0.1 ? 1 : 0)) continue;
    const clear = land.near.clear(px, pz, 40);
    if (clear < (kart ? 3.5 : 6)) continue;
    const young = clear < 14 && random() < 0.55, fir = !young && random() < look.fir + (noise2(px / 40, pz / 40) - 0.5) * 0.5 * Math.min(1, look.fir * 4);
    const size = young ? 2.4 + random() * 4 : fir ? 13 + random() * 13 : 9 + random() * 10;
    if (!free(px, pz, Math.min(4.5, size * 0.2))) continue;
    const code = young ? 8 + Math.floor(random() * 3) : fir ? Math.floor(random() * 3) : 4;
    trees.push({ x: px, z: pz, y: land.heightAt(px, pz) - size * 0.04, w: 0, h: size, code, seed: random() });
  }

  group.add(kit.build(), signs.build(), people.build(), flags.build(art.signs));
  const crowd = new Crowd(records, { heightAt: () => -1e4 }, true);
  crowd.material.color.set(look.night ? 0xb9bdc6 : 0xcfd2da);
  dress(crowd, h.k, id, entries);
  group.add(crowd.group);
  return {
    group, crowd, trees, kit, textures: [art.boards, art.signs, wall.mesh],
    update() {
      flags.time.value = performance.now() * 0.001;
      lamps.count = h.racing && h.clock < 0 ? 2 * Math.min(5, Math.max(0, Math.ceil(5 + h.clock * 1.01))) : 0;
      // instances are ordered by column so both rows light together
      if (lamps.count) for (let i = 0; i < 5; i++) { lamps.setMatrixAt(i * 2, lampAt(i)); lamps.setMatrixAt(i * 2 + 1, lampAt(i + 5)); }
      if (lamps.count) lamps.instanceMatrix.needsUpdate = true;
      const blink = Math.sin(performance.now() * 0.012) > -0.2 ? 1 : 0.08;
      if (h.vsc > 0) kit.signal.value.set(1, 0.62, 0.02, blink);
      else if (h.yellow > 0) kit.signal.value.set(1, 0.72, 0.02, blink);
      else kit.signal.value.set(0.05, 0.9, 0.2, h.clock > 0 && h.clock < 25 ? 0.7 : 0.05);
    },
  };
}
