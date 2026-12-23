import * as T from 'three';
import type { Ground } from '../scene/ground';
import { look as lookOf } from '../scene/looks';
import type { Road } from '../sim';
import { BALCONY, Build, CURTAIN, GLOW, HALL, METAL, PLAIN, STONE, WINDOWS, type Frame } from './build';
import { Terrain, type Place } from './land';
import data from './map.json';
import { palms, seeded, stand, yacht } from './parts';
import { heroes } from './heroes';
import { styles, type Style } from './styles';
import { clock } from './surface';
import { glow, water } from './water';

type Point = { x: number; z: number };
export type Site = { x: number; z: number; r: number };
/** What the builders of a place work with. x is east and z south of the centre of the outline, in metres. */
export type Yard = {
  b: Build;
  road: Road;
  night: boolean;
  /** height of the water */
  level: number;
  low: number;
  centre: Point;
  /** a frame on the ground, or null when the course is in the way */
  at(x: number, z: number, r: number, yaw?: number): Frame | null;
  /** the same without a check, for things over water or far away */
  put(x: number, z: number, yaw?: number, y?: number): Frame;
  /** a frame on the road at a share of the lap, `t` metres to the right of the centreline */
  lap(share: number, t: number): Frame & { side: number };
  wall(share: number, side: number): number;
  clear(x: number, z: number, reach?: number): number;
  take(x: number, z: number, r: number): void;
  taken(x: number, z: number, r: number): boolean;
  height(x: number, z: number): number;
  wet(x: number, z: number): number;
  palm(x: number, z: number, h: number): void;
  /** keep a sight line free of trees */
  view(from: [number, number], to: [number, number], wide?: number): void;
  /** the same, from these shares of the lap to one spot */
  seen(shares: number[], spot: [number, number], wide?: number): void;
  /** east and south of the centre for a place on the globe */
  geo(lat: number, lon: number): [number, number];
  /** a stand facing along minus z of `yaw`, moved back until it is clear of the barriers */
  stand(x: number, z: number, yaw: number, length: number, rows: number, o?: Parameters<typeof stand>[3]): boolean;
  /** share of the lap nearest to a spot */
  near(x: number, z: number): number;
  /** stands that follow the road from beside one spot to beside another, in driving direction */
  along(from: [number, number], to: [number, number], side: number, off: number, length: number, rows: number, o?: Parameters<typeof stand>[3]): void;
  /** boats on open water inside a box */
  fleet(x0: number, z0: number, x1: number, z1: number, count: number, sizes: [number, number], yaw: number, turn?: number): void;
  /** any extra lines of the map file */
  lines: number[][];
};

/** Room kept for the pit lane, the garages and the main stand, in the frame of the start line. */
const pits = { from: -125, to: 112, left: 24, right: 27 };

export function place(scene: T.Scene, road: Road, id: string, dusk: boolean, land: Ground, wet: boolean): Site[] {
  const began = performance.now(), map = (data as unknown as Record<string, Place>)[id], style: Style = { ...styles.base, ...styles[id] }, look = lookOf(id, wet);
  if (!map) return [];
  const night = dusk, terrain = new Terrain(road, land, map, { relief: style.relief ?? 0, water: !!style.water, depth: style.depth ?? 1.8, round: 0 });
  terrain.shape(scene);
  terrain.pave(scene, look.night, style.paved);
  const b = new Build(night, terrain.cx, terrain.cz), { cx, cz } = terrain, start = road.path[0], a0 = road.yaw[0], c0 = Math.cos(a0), s0 = Math.sin(a0);
  const inPits = (x: number, z: number, r = 0) => {
    const u = (x - start.x) * c0 + (z - start.z) * s0, v = -(x - start.x) * s0 + (z - start.z) * c0;
    return u > pits.from - r && u < pits.to + r && v > -road.w - pits.left - r && v < road.w + pits.right + r;
  };
  const list: { x: number; y: number; z: number; h: number }[] = [];
  const tick: ((cam: T.Camera) => void)[] = [];
  const yard: Yard = {
    b, road, night, level: terrain.level, low: terrain.low, centre: { x: cx, z: cz },
    at(x, z, r, yaw = 0) {
      let px = x + cx, pz = z + cz;
      // away from the nearest piece of road, a few metres at a time, until it fits
      for (let k = 0; k < 8; k++) {
        if (terrain.clear(px, pz, r + 12) > r + 2.5 && !inPits(px, pz, r)) {
          terrain.take(px, pz, r);
          return b.frame(px, land.heightAt(px, pz), pz, yaw);
        }
        let near = road.path[0], best = Infinity;
        for (let i = 0; i < road.n; i += 3) { const d = (road.path[i].x - px) ** 2 + (road.path[i].z - pz) ** 2; if (d < best) { best = d; near = road.path[i]; } }
        const d = Math.sqrt(best) || 1;
        px += ((px - near.x) / d) * 6; pz += ((pz - near.z) / d) * 6;
      }
      return null;
    },
    put: (x, z, yaw = 0, y) => b.frame(x + cx, y ?? land.heightAt(x + cx, z + cz), z + cz, yaw),
    lap(share, t) { const { p, a } = road.at(((share % 1) + 1) % 1 * road.L, t); return Object.assign(b.frame(p.x, p.y, p.z, a), { side: Math.sign(t) }); },
    wall: (share, side) => road.sample(road.wall[side < 0 ? 0 : 1], share * road.L),
    clear: (x, z, reach) => (inPits(x + cx, z + cz) ? -5 : terrain.clear(x + cx, z + cz, reach)),
    taken: (x, z, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, c]) => terrain.isTaken(x + a + cx, z + c + cz) || inPits(x + a + cx, z + c + cz, 4)),
    take: (x, z, r) => terrain.take(x + cx, z + cz, r),
    height: (x, z) => land.heightAt(x + cx, z + cz),
    wet: (x, z) => terrain.wet(x + cx, z + cz),
    palm(x, z, h) {
      const px = x + cx, pz = z + cz;
      if (terrain.clear(px, pz, 20) < 2 || inPits(px, pz) || terrain.wet(px, pz) > 0.3 || terrain.isTaken(px, pz)) return;
      list.push({ x: px, y: land.heightAt(px, pz), z: pz, h });
    },
    view(from, to, wide = 9) { const l = Math.hypot(to[0] - from[0], to[1] - from[1]); for (let d = 0; d < l; d += 8) terrain.take(from[0] + ((to[0] - from[0]) * d) / l + cx, from[1] + ((to[1] - from[1]) * d) / l + cz, wide + (d / l) * 6); },
    seen(shares, spot, wide) { for (const q of shares) { const { p } = road.at(q * road.L, 0); yard.view([p.x - cx, p.z - cz], spot, wide); } },
    geo: (lat, lon) => [(lon - map.at[0]) * 111320 * Math.cos((map.at[1] * Math.PI) / 180), (map.at[1] - lat) * 111320],
    lines: map.lines ?? [],
    stand(x, z, yaw, length, rows, o) {
      const c = Math.cos(yaw), s = Math.sin(yaw), deep = rows * 0.85 + 2, bend = o?.bend ?? 0;
      for (let back = 0; back <= 30; back += 3) {
        const ox = x + cx - s * back, oz = z + cz + c * back;
        let ok = true;
        const spots: [number, number][] = [];
        for (let u = -0.5; u <= 0.501; u += 0.125) for (const v of [0, 0.5, 1]) {
          const w = bend ? Math.sin((u * length) / bend) * (bend + v * deep) : u * length, d = bend ? Math.cos((u * length) / bend) * (bend + v * deep) - bend : v * deep;
          spots.push([ox + w * c - d * s, oz + w * s + d * c]);
        }
        for (const [a, b1] of spots) if (terrain.clear(a, b1, 14) < 2.2 || inPits(a, b1) || terrain.isTaken(a, b1)) { ok = false; break; }
        if (!ok) continue;
        for (const [a, b1] of spots) terrain.take(a, b1, Math.min(9, deep / 2 + 1));
        const y0 = Math.min(...spots.slice(0).map(([a, b1]) => land.heightAt(a, b1)));
        const front = spots.filter((_, k) => k % 3 === 0).reduce((h, [a, b1]) => h + land.heightAt(a, b1), 0) / 9;
        stand(b.frame(ox, Math.max(y0, front - 1), oz, yaw), length, rows, o);
        return true;
      }
      return false;
    },
    near(x, z) {
      let k = 0, best = Infinity;
      road.path.forEach((p, i) => { const d = (p.x - cx - x) ** 2 + (p.z - cz - z) ** 2; if (d < best) { best = d; k = i; } });
      return k / road.n;
    },
    along(a0, b0, side, off, length, rows, o) {
      let from = yard.near(...a0), to = yard.near(...b0);
      if (to < from) to += 1;
      // spots given against the driving direction
      if (to - from > 0.5) { [from, to] = [to % 1, from]; side = -side; }
      const n = Math.max(1, Math.round(((to - from) * road.L) / (length + 2)));
      for (let k = 0; k < n; k++) {
        const s = (from + ((to - from) * (k + 0.5)) / n) * road.L, { p, a } = road.at(((s % road.L) + road.L) % road.L, side * (road.sample(road.wall[side < 0 ? 0 : 1], s) + off));
        yard.stand(p.x - cx, p.z - cz, side < 0 ? a + Math.PI : a, length, rows, o);
      }
    },
    fleet(x0, z0, x1, z1, count, [small, large], yaw, turn = 0.25) {
      const random = seeded(Math.round(x0 * 7 + z1)), set: [number, number, number][] = [];
      for (let k = 0; k < count * 14 && set.length < count; k++) {
        const x = x0 + (x1 - x0) * random(), z = z0 + (z1 - z0) * random(), L = small + (large - small) * random() ** 2, a = yaw + (random() - 0.5) * turn + (random() > 0.5 ? Math.PI : 0), c = Math.cos(a), s = Math.sin(a);
        if ([-0.6, -0.3, 0, 0.3, 0.6].some((t) => yard.wet(x + c * L * t, z + s * L * t) < 0.95) || terrain.clear(x + cx, z + cz, L + 10) < L * 0.55 + 6) continue;
        if (set.some(([u, v, l]) => Math.hypot(u - x, v - z) < (l + L) * 0.42)) continue;
        set.push([x, z, L]);
        yacht(b.frame(x + cx, terrain.level, z + cz, a), L, random() > 0.85 ? 0x1c2a3c : 0xf3f4f3);
      }
    },
  };
  heroes[id]?.(yard);
  town(yard, map, style, terrain, inPits);
  if (style.water) {
    if (style.quay) edges(yard, style.quay);
    scene.add(water(terrain.level, cx, cz, style.water, look.night, wet));
    if (map.shore && style.quay) quays(yard, map.shore, style.quay, terrain);
  }
  if (look.night && style.glow) scene.add(glow(style.glow, cx, terrain.low, cz));
  if (style.palms) rows(yard, style.palms);
  const half = (name: string) => name.startsWith('near');
  const group = b.done(half);
  if (list.length) {
    const trees = palms(list, night), shown = trees.children as T.InstancedMesh[];
    group.add(trees);
    // read by the next frame: every clump hides itself once it is far away
    const from = new T.Vector3();
    tick.push((cam) => { from.setFromMatrixPosition(cam.matrixWorld); for (const o of shown) { const d = o.boundingSphere!.center.distanceTo(from) - o.boundingSphere!.radius; o.visible = d < 300; o.geometry = o.userData.detail[d < 25 ? 0 : 1]; } });
  }
  const first = group.children[0] as T.Mesh | undefined;
  if (first) {
    first.frustumCulled = false;
    first.onBeforeRender = (_r, _s, cam) => { clock.value = performance.now() / 1000; if ((cam as T.PerspectiveCamera).isPerspectiveCamera) for (const f of tick) f(cam); };
  }
  scene.add(group);
  terrain.guard();
  if (import.meta.env.DEV) Object.assign(window, { __place: Math.round(performance.now() - began) });
  return [];
}

/** The real footprints around the course, raised to their real heights. */
function town(y: Yard, map: Place, style: Style, terrain: Terrain, inPits: (x: number, z: number, r?: number) => boolean) {
  const { b, night } = y, { cx, cz } = terrain, shade = new T.Color();
  map.b.forEach((q, n) => {
    const [height, flags, given] = q, p: [number, number][] = [];
    let x = 0, z = 0, mx = 0, mz = 0;
    for (let k = 3; k < q.length; k += 2) { x += q[k]; z += q[k + 1]; p.push([x / 2, z / 2]); mx += x / 2; mz += z / 2; }
    mx /= p.length; mz /= p.length;
    const far = terrain.clear(mx + cx, mz + cz, 160) >= 150;
    let foot = Infinity, area = 0, sum = 0;
    for (let k = 0; k < p.length; k++) {
      const [ax, az] = p[k], [bx, bz] = p[(k + 1) % p.length], steps = far ? 1 : Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 7));
      area += (ax * bz - bx * az) / 2;
      for (let s = 0; s < steps; s++) {
        const u = ax + ((bx - ax) * s) / steps + cx, v = az + ((bz - az) * s) / steps + cz;
        if (!far && (terrain.clear(u, v, 14) < 2.6 || inPits(u, v))) return;
        if (!s) { const h = y.height(u - cx, v - cz); foot = Math.min(foot, h); sum += h; }
      }
    }
    const random = seeded(n + 1), ground = Math.max(foot, sum / p.length), tall = height > 60, low = height <= 15 && area > 1300;
    b.into = far ? (tall || Math.hypot(mx, mz) > 1600 ? 'far' : 'mid') : 'near';
    const pool = tall ? style.towers : low ? style.halls : style.walls;
    const color = shade.setHex(given && !tall ? given : pool[Math.floor(random() * pool.length)]).multiplyScalar(0.92 + random() * 0.12).getHex();
    const kind = flags & 1 && random() < style.glass ? CURTAIN : low ? HALL : height < 5 ? PLAIN : height > 13 && random() < style.balcony ? BALCONY : WINDOWS;
    const f = b.frame(mx + cx, ground, mz + cz), own = p.map(([u, v]) => [u - mx, v - mz] as [number, number]), base = Math.min(0, foot - ground) - 1.5;
    terrain.takeShape(p.map(([u, v]) => [u + cx, v + cz]));
    if (flags & 2 && p.length === 4) { roofed(f, own, base, height, color, kind, style.tiles[Math.floor(random() * style.tiles.length)]); return; }
    f.prism(own, base, height, color, kind, style.roof);
    if (area > 160 && height > 9) {
      const s = 0.42 + random() * 0.2, top = height + (tall ? 5 + random() * 5 : 2.8);
      f.prism(own.map(([u, v]) => [u * s, v * s]), height, top, tall ? color : 0x8d9091, tall && night ? CURTAIN : PLAIN, 0x777b7d);
    }
    if (night && tall && style.neon && random() > 0.3) f.prism(own.map(([u, v]) => [u * 1.01, v * 1.01]), height - 3.2, height - 1.4, style.neon[Math.floor(random() * style.neon.length)], GLOW, style.roof, false);
    if (tall && random() > 0.6) f.box(0, height + 13, 0, 0.7, 22, 0.7, 0xc5c9cb);
  });
  b.into = 'near';
}

/** House with a ridge along its longer side. */
function roofed(f: Frame, p: [number, number][], base: number, h: number, color: number, kind: number, tiles: number) {
  const len = (a: number, c: number) => Math.hypot(p[a][0] - p[c][0], p[a][1] - p[c][1]), q = len(0, 1) >= len(1, 2) ? p : [p[1], p[2], p[3], p[0]];
  const wide = Math.min(len(0, 1), len(1, 2)), eave = Math.max(2.6, h - wide * 0.32), top = eave + wide * 0.32;
  f.prism(q, base, eave, color, kind, tiles, false);
  const mid = (a: number, c: number, out: number): [number, number, number] => { const m = [(q[a][0] + q[c][0]) / 2, (q[a][1] + q[c][1]) / 2], l = Math.hypot(...m) || 1; return [m[0] * (1 + out / l), top, m[1] * (1 + out / l)]; };
  const e = q.map(([x, z]) => { const l = Math.hypot(x, z) || 1; return [x * (1 + 0.7 / l), eave - 0.2, z * (1 + 0.7 / l)] as [number, number, number]; }), a = mid(3, 0, 0.5), c = mid(1, 2, 0.5);
  f.face([e[1], e[0], a, c], tiles); f.face([e[3], e[2], c, a], tiles);
  f.face([[q[0][0], eave, q[0][1]], [q[3][0], eave, q[3][1]], [a[0], top, a[2]]], color); f.face([[q[2][0], eave, q[2][1]], [q[1][0], eave, q[1][1]], [c[0], top, c[2]]], color);
}

/** A paved strip and a sea wall where the road runs beside water. */
function edges(y: Yard, color: number) {
  const { road } = y, step = Math.max(1, Math.round((8 / road.L) * road.n));
  for (const side of [-1, 1]) {
    let last: { x: number; z: number; ox: number; oz: number; y: number } | null = null;
    for (let i = 0; i <= road.n + step; i += step) {
      const s = ((i % road.n) / road.n) * road.L, w = road.sample(road.wall[side < 0 ? 0 : 1], s), a = road.at(s, side * (w + 0.5)).p, o = road.at(s, side * (w + 9)).p, d = road.at(s, side * (w + 20)).p;
      const cx = y.centre.x, cz = y.centre.z, ok = y.wet(d.x - cx, d.z - cz) > 0.4 && y.clear(o.x - cx, o.z - cz, 20) > 6;
      const now = ok ? { x: a.x, z: a.z, ox: o.x, oz: o.z, y: a.y - 0.12 } : null;
      if (now && last) {
        const g = y.b.frame(now.x, 0, now.z), foot = y.level - 2, n = { ...now, x: 0, z: 0, ox: now.ox - now.x, oz: now.oz - now.z }, q = { ...last, x: last.x - now.x, z: last.z - now.z, ox: last.ox - now.x, oz: last.oz - now.z };
        const top: [number, number, number][] = [[q.x, q.y, q.z], [n.x, n.y, n.z], [n.ox, n.y, n.oz], [q.ox, q.y, q.oz]], wall: [number, number, number][] = [[q.ox, q.y, q.oz], [n.ox, n.y, n.oz], [n.ox, foot, n.oz], [q.ox, foot, q.oz]];
        const l = Math.hypot(n.ox - q.ox, n.oz - q.oz), uv: [number, number][] = [[0, n.y - foot], [l, n.y - foot], [l, 0], [0, 0]];
        g.face(side > 0 ? top.slice().reverse() : top, color); g.face(side > 0 ? wall.slice().reverse() : wall, color, STONE, side > 0 ? uv.slice().reverse() : uv);
        g.tube([[q.ox, q.y + 1.05, q.oz], [n.ox, n.y + 1.05, n.oz]], 0.05, 0xdfe3e4, 4, METAL); g.tube([[n.ox, n.y, n.oz], [n.ox, n.y + 1.05, n.oz]], 0.05, 0xdfe3e4, 4, METAL);
      }
      last = now;
    }
  }
  y.b.into = 'near';
}

/** Stone edges along the water, with a paved strip behind them. */
function quays(y: Yard, lines: number[][], tone: number, terrain: Terrain) {
  const { cx, cz } = terrain, dim = y.night ? 0.3 : 1, color = new T.Color(tone).multiplyScalar(dim).getHex(), rim = new T.Color(0xc9c6bd).multiplyScalar(dim).getHex();
  for (const line of lines) {
    let x = 0, z = 0;
    const p: [number, number][] = [];
    for (let k = 0; k < line.length; k += 2) { x += line[k]; z += line[k + 1]; p.push([x, z]); }
    for (let k = 1; k < p.length; k++) {
      const [ax, az] = p[k - 1], [bx, bz] = p[k], l = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (l < 1 || terrain.clear(mx + cx, mz + cz, 420) >= 400) continue;
      const nx = -(bz - az) / l, nz = (bx - ax) / l, side = y.wet(mx + nx * 12, mz + nz * 12) - y.wet(mx - nx * 12, mz - nz * 12);
      if (Math.abs(side) < 0.2) continue;
      const free = Math.min(...[0, 0.5, 1].map((t) => terrain.clear(ax + (bx - ax) * t + cx, az + (bz - az) * t + cz, 30))) - 1.5;
      if (free < 1) continue;
      const s = Math.sign(side), deep = Math.min(6, free), f = y.b.frame(ax + cx, y.level, az + cz, Math.atan2(bz - az, bx - ax));
      f.box(l / 2, -1.4, -s * deep * 0.5, l + 0.6, 5.2, deep, color, PLAIN);
      f.box(l / 2, 1.26, -s * 0.35, l + 0.6, 0.16, 0.7, rim);
    }
  }
  y.b.into = 'near';
}

/** Palms on both sides of the road where there is room, `every` metres. */
function rows(y: Yard, o: NonNullable<Style['palms']>) {
  const { road } = y, random = seeded(road.n);
  for (const w of o.where ?? [null]) {
    const from = w ? y.near(w[0], w[1]) : 0, end = w ? y.near(w[2], w[3]) : 1, to = end <= from ? end + 1 : end;
    for (let s = from * road.L; s < to * road.L; s += o.every) for (const side of o.side ? [o.side] : [-1, 1]) {
    const q = s % road.L, t = side * (road.sample(road.wall[side < 0 ? 0 : 1], q) + o.off + random() * 2), { p } = road.at(q, t);
    const cx = p.x, cz = p.z;
    y.palm(cx - y.centre.x, cz - y.centre.z, o.h * (0.8 + random() * 0.4));
    }
  }
}
