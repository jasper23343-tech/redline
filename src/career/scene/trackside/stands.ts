import * as T from 'three';
import type { StandRec } from '../../../world/env/Buildings';
import type { Crowd } from '../../../world/env/Crowd';
import type { Road } from '../../road';
import { teamOf } from '../../state';
import { PLAIN, type Kit } from '../kit';
import { hex, type Art, type Signs } from './art';
import { home } from './partners';

export type Taken = { x: number; z: number; r: number }[];
/** Grandstands: concrete steps with seats, roof on raking trusses, partner boards along the front and the roof edge. */
export function stands(rd: Road, kit: Kit, signs: Signs, art: Art, taken: Taken, random: () => number) {
  const records: StandRec[] = [];
  let built = 0;
  function stand(p: T.Vector3, a: number, side: number, length: number, rows: number, roof: boolean, color: number) {
    // local z points away from the road
    const { box, beam } = kit.frame(p, a);
    const depth = 0.95, rise = 0.52, y0 = 1.5, back = side * (rows * depth + 1.2), top = y0 + rows * rise, look = (side * Math.PI) / 2, brand = built++ * 5 + 2;
    box(0, y0 / 2 - 1.2, side * 0.35, length, y0 + 2.4, 0.5, 0x6f757b);
    box(0, y0 + 0.15, side * 0.12, length, 0.5, 0.06, 0x2a2f36);
    const wide = rd.kart ? 6 : 7.4, count = Math.floor(length / wide);
    for (let i = 0; i < count; i++) signs.on(p, a, (i - (count - 1) / 2) * (length / count), 0.95, side * 0.07, look, length / count - 0.04, wide / 8, art.board(brand));
    for (let j = 0; j < rows; j++) {
      const z = side * (1.1 + j * depth), y = y0 + j * rise;
      box(0, y / 2 - 1, z, length, y + 2, depth, 0x74787c);
      if (j) box(0, y + 0.2, z + side * 0.3, length - 0.6, 0.34, 0.09, (j >> 1) % 2 ? color : 0x3b4650);
    }
    box(0, top / 2 - 0.6, back, length, top + 2.4, 0.3, 0x59616a);
    for (const x of [-length / 2, length / 2]) {
      box(x, top / 2 - 0.9, back / 2, 0.24, top + 0.4, Math.abs(back) - 0.4, 0x4d545c);
      // seen on the way in and in the mirrors: a banner on the end wall
      const sign = Math.sign(x), h = Math.min(top - 0.5, 6.2);
      if (!rd.kart) for (const z of [0.36, 0.72]) signs.on(p, a, x + sign * 0.14, h / 2 + 0.2, back * z, sign < 0 ? 0 : Math.PI, h * 0.403, h, art.cell('venue'));
    }
    for (let x = -length / 2 + 6; x < length / 2 - 3; x += 12) box(x, y0 + 0.75, side * 0.12, 0.06, 0.9, 0.06, 0xc4c9cd);
    if (roof) {
      const high = top + 3.3, deep = Math.abs(back) + 1.4, tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), side * -0.075);
      for (let x = -length / 2 + 1; x <= length / 2 - 0.9; x += 9) {
        box(x, high / 2, back, 0.3, high, 0.3, 0x9aa1a7);
        beam([x, high, back], [x, high + 0.9, side * 0.6], 0.28, 0xb4babf);
        beam([x, high - 2.4, back], [x, high + 0.4, back * 0.5], 0.16, 0xb4babf);
      }
      box(0, high + 0.66, back / 2 + side * 0.2, length + 1, 0.1, deep, 0xe2e5e7, PLAIN, tilt);
      box(0, high + 0.54, back / 2 + side * 0.2, length + 0.9, 0.08, deep - 0.1, 0x5c636b, PLAIN, tilt);
      box(0, high + 0.98, -side * 0.5, length + 1, 0.86, 0.14, 0xeceeef);
      const n = Math.max(1, Math.floor(length / 14));
      for (let i = 0; i < n; i++) signs.on(p, a, (i - (n - 1) / 2) * (length / n), high + 0.98, -side * 0.585, look, 6.4, 0.8, art.board(brand + 3 * i));
    }
    const ux = Math.cos(a), uz = Math.sin(a), fx = uz * side, fz = -ux * side, mid = p.x * ux + p.z * uz;
    records.push({ ux, uz, fx, fz, a0: mid - length / 2 + 0.2, a1: mid + length / 2 - 0.2, d1: p.x * fx + p.z * fz - 0.62 + depth * 0.02, yFront: p.y + y0, rise, rd: depth, rows, seed: random() });
    for (let x = -length / 2; x <= length / 2; x += 8) {
      const q = new T.Vector3(x, 0, back / 2).applyMatrix4(new T.Matrix4().makeRotationY(-a).setPosition(p));
      taken.push({ x: q.x, z: q.z, r: Math.abs(back) / 2 + 3 });
    }
  }
  return { stand, records };
}

/** Blocks of supporters in the colours of the real teams, the local favourites most of all. */
export function dress(crowd: Crowd, tier: number, id: string, entries: number) {
  const names = home[id.slice(0, 2)] ?? [], teams = Array.from({ length: entries }, (_, i) => teamOf(tier, i));
  const local = teams.flatMap((t, i) => (names.some((q) => t.name.toLowerCase().includes(q.toLowerCase())) ? [i] : []));
  const share = tier === 4 ? 0.46 : tier ? 0.24 : 0.3, tint = new T.Color(), tone = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const orange = id === 'nl-1948';
  const seen = new Set<unknown>();
  crowd.group.traverse((o) => {
    const g = (o as T.Mesh).geometry, at = g?.getAttribute('iPos'), col = g?.getAttribute('iCol'), hat = g?.getAttribute('iCol2');
    if (!at || !col || !hat || seen.has(col)) return;
    seen.add(col);
    const flags = o.name === 'crowd-flags', shirt = col.array as Uint8Array, cap = hat.array as Uint8Array;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i), y = at.getY(i), one = tone(x * 1.7 + z * 2.3 + y);
      if (!flags && one > share) continue;
      const patch = tone(Math.floor((x + z * 0.6) / 9) + Math.floor(y / 1.6) * 17.3), pick = tone(one * 91 + patch * 13);
      const team = teams[local.length && pick < 0.6 ? local[Math.floor(patch * local.length)] : Math.floor(((patch * 7.7) % 1) * entries)];
      const main = orange && pick < 0.75 ? 0xff6a00 : hex(team.paint), other = orange && pick < 0.75 ? 0x21468b : hex(team.trim);
      const dye = 0.78 + 0.2 * tone(one * 37);
      tint.setHex(main, T.NoColorSpace); shirt[i * 4] = tint.r * 255 * dye; shirt[i * 4 + 1] = tint.g * 255 * dye; shirt[i * 4 + 2] = tint.b * 255 * dye;
      if (flags || one < share * 0.45) { tint.setHex(flags ? other : main, T.NoColorSpace); cap[i * 4] = tint.r * 235; cap[i * 4 + 1] = tint.g * 235; cap[i * 4 + 2] = tint.b * 235; }
    }
    col.needsUpdate = hat.needsUpdate = true;
  });
}
