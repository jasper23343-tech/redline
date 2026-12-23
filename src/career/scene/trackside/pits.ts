import * as T from 'three';
import type { Road } from '../../road';
import { teamOf } from '../../state';
import { GLASS, PLAIN, GLOW, type Kit } from '../kit';
import { bright, hex, type Art, type Signs } from './art';
import type { Flags, People } from './people';

const RIGHT = Math.PI / 2;
/** Garages face the road in the order of the pit boxes: slot i stands at (i - 6) * 9 + 4 metres. */
export function pits(rd: Road, tier: number, kit: Kit, signs: Signs, art: Art, people: People, flags: Flags, entries: number, accent: number, random: () => number, open: (x: number, z: number) => boolean) {
  const w = rd.w, point = (s: number, t: number) => rd.at(s, t);
  const crew = (p: T.Vector3, a: number, x: number, z: number, look: number, color: number) => {
    const c = Math.cos(a), s = Math.sin(a);
    people.add(new T.Vector3(p.x + c * x - s * z, p.y + 0.06, p.z + s * x + c * z), a + look + (random() - 0.5) * 0.7, color, 0.95 + random() * 0.1);
  };
  if (rd.kart) {
    const { p, a } = point(-6, w + 4.6), { box } = kit.frame(p, a), slope = (way: number) => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), way * 0.3565);
    // some kart tracks fold back right behind the paddock: nothing is put on that part
    const fits = (x: number, z0: number, z1: number) => [-4.4, 0, 4.4].every((e) => [z0, (z0 + z1) / 2, z1].every((z) => { const c = Math.cos(a), q = Math.sin(a); return open(p.x + c * (x + e) - q * z, p.z + q * (x + e) + c * z); }));
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * 9, t = i < entries ? teamOf(0, i) : null, color = t ? hex(t.paint) : 0xe9ebec, trim = t ? hex(t.trim) : 0xc4c9cd;
      if (!fits(x, 0.6, 6.8)) continue;
      box(x, 0.06, 3, 9, 0.12, 7.6, 0x8a8d8e);
      for (const q of [-4.1, 4.1]) for (const z of [0.2, 5.6]) box(x + q, 1.35, z, 0.09, 2.7, 0.09, 0xb9bec2);
      box(x, 3.16, 1.45, 8.6, 0.07, 3.1, color, PLAIN, slope(-1));
      box(x, 3.16, 4.35, 8.6, 0.07, 3.1, trim, PLAIN, slope(1));
      // valance with the name, side walls of the tent
      box(x, 2.44, 0.02, 8.6, 0.5, 0.05, color);
      signs.on(p, a, x, 2.44, -0.02, RIGHT, 3.4, 0.48, t ? art.cell('team' + i) : art.board(i * 3));
      box(x, 1.3, 5.75, 8.4, 2.5, 0.04, t ? trim : 0xd5d9db);
      signs.on(p, a, x, 1.75, 5.7, RIGHT, 5.6, 0.8, t ? art.cell('team' + i) : art.board(i * 3));
      // bench, tool chest, tyres, a kart stand
      box(x + 0.4, 0.62, 5, 4.6, 0.08, 0.7, 0xa9afb4); box(x + 0.4, 0.4, 5, 4.4, 0.5, 0.6, 0x2b3036);
      box(x - 3, 0.5, 4.6, 1, 0.9, 0.7, color); box(x - 3, 1.0, 4.6, 1.04, 0.1, 0.74, 0x202428);
      for (const q of [0, 0.3]) box(x + 3.4, 0.24 + q, 4.7, 0.5, 0.24, 0.5, 0x17181a);
      if (t) {
        box(x + 1.6, 0.55, 2.6, 1.5, 0.06, 0.6, 0x9aa1a6); for (const q of [-0.6, 0.6]) box(x + 1.6 + q, 0.3, 2.6, 0.05, 0.5, 0.5, 0x6a7177);
        box(x + 1.6, 0.68, 2.6, 1.7, 0.14, 0.9, color); box(x + 0.7, 0.72, 2.6, 0.2, 0.22, 0.9, trim);
        crew(p, a, x + 0.6, 3.7, -RIGHT, hex(t.suit.body)); crew(p, a, x - 1.7, 1.5, -RIGHT, hex(t.suit.body)); crew(p, a, x + 3, 2.8, 2.6, hex(t.suit.body));
      } else if (random() > 0.4) crew(p, a, x + random() * 3, 3.4, -RIGHT, 0x6d757d);
    }
    for (let i = 0; i < 10; i++) {
      const x = (i - 4.5) * 9;
      if (!fits(x, 6.6, 12.4)) continue;
      box(x, 2.1, 9.5, 9, 4.2, 4.6, 0xb7bab8); box(x, 4.35, 9.2, 9, 0.24, 6.2, 0x3b4147); box(x, 2.3, 7.16, 8.8, 1.3, 0.05, 0, GLASS);
      box(x, 4.0, 7.1, 9, 0.7, 0.1, 0x23272c); signs.on(p, a, x, 4.0, 7.03, RIGHT, 5.6, 0.68, art.board(i));
    }
    return;
  }
  for (let i = -6; i <= 4; i++) {
    const slot = i + 6, s = i * 9 + 4, { p, a } = point(s, w + 4.1), { box, beam } = kit.frame(p, a);
    const t = slot < entries ? teamOf(tier, slot) : null, color = t ? hex(t.paint) : 0xe2e5e7, trim = t ? hex(t.trim) : 0x8b9299, suit = t ? hex(t.suit.body) : 0x3a4149;
    const inside = t && bright(t.paint) < 0.08 ? 0x23262a : color;
    box(0, 0.03, 5, 9, 0.06, 10, 0x9da2a5);
    for (const x of [-4.42, 4.42]) {
      box(x, 2.1, 5, 0.18, 4.2, 10, 0xe6e9ea);
      // team panels along the side walls, a dark plinth, tool cabinets
      const q = Math.sign(x) * -0.12;
      box(x + q, 2.55, 5, 0.05, 1.7, 9.2, inside); box(x + q * 1.3, 1.62, 5, 0.05, 0.16, 9.2, trim); box(x + q * 3.4, 0.5, 6, 0.62, 0.96, 5.6, 0x24282d); box(x + q * 3.4, 1.0, 6, 0.66, 0.05, 5.6, trim);
    }
    box(0, 2.1, 9.9, 9, 4.2, 0.2, 0x1c2025); box(0, 2.5, 9.78, 8.4, 2.1, 0.06, inside); box(0, 1.36, 9.76, 8.4, 0.12, 0.08, trim);
    signs.on(p, a, 0, 2.7, 9.7, RIGHT, 6, 0.85, t ? art.cell('team' + slot) : art.cell('spare' + (slot - entries) % 5), 0.12);
    for (const x of [-2.6, 0, 2.6]) box(x, 4.02, 4.6, 0.16, 0.05, 8.4, 0xf3f7ff, GLOW);
    // monitors on a rack, tyres in blankets, wing stand, overhead boom with the air lines
    for (const x of [-1.5, 0, 1.5]) box(x, 1.75, 8.9, 1.05, 0.62, 0.06, 0x1d3a55); box(0, 1.0, 8.9, 5, 0.9, 0.6, 0x2a2f35);
    for (const z of [2.2, 2.95, 3.7]) { box(-3.5, 0.4, z, 0.68, 0.7, 0.66, 0x15171a); box(-3.5, 1.1, z, 0.68, 0.7, 0.66, 0x15171a); box(-3.5, 0.76, z, 0.7, 0.05, 0.68, [0xd8261d, 0xe8c22e, 0xeceeee][slot % 3]); }
    box(3.4, 0.85, 1.5, 0.08, 1.7, 0.08, 0x9aa1a6); box(3.4, 1.2, 1.5, 0.5, 0.08, 1.7, color); box(3.4, 0.6, 1.5, 0.5, 0.08, 1.7, color);
    if (t) {
      // the header over the door carries the team, the boom reaches over the box
      box(0, 4.55, 5, 9, 0.7, 10, 0x30363c); box(0, 4.42, -0.06, 9, 0.84, 0.22, color); box(0, 3.98, -0.07, 9, 0.07, 0.24, trim);
      signs.on(p, a, 0, 4.42, -0.19, RIGHT, 5.6, 0.8, art.cell('team' + slot), 0.05);
      beam([-2.2, 3.5, 0.4], [-2.2, 3.5, -1.1], 0.14, 0xc9cdd0); beam([2.2, 3.5, 0.4], [2.2, 3.5, -1.1], 0.14, 0xc9cdd0); box(0, 3.5, -1.1, 4.6, 0.12, 0.14, color);
      for (const [x, z] of [[-2.9, 0.55], [-1.7, 1.5], [1.3, 1.2], [2.8, 0.6], [0.2, 3.4], [-0.9, 5.6]]) crew(p, a, x + random() * 0.4, z, -RIGHT, suit);
    } else {
      box(0, 4.55, 5, 9, 0.7, 10, 0x30363c); box(0, 4.42, -0.06, 9, 0.84, 0.22, 0xe9ebec); box(0, 3.98, -0.07, 9, 0.07, 0.24, 0xe2231a);
      signs.on(p, a, 0, 4.42, -0.19, RIGHT, 5.6, 0.8, art.cell('spare' + (slot - entries) % 5), 0.05);
      crew(p, a, -1.4, 1.4, -RIGHT, 0x20252b);
    }
    for (const x of [-4.5, 4.5]) box(x, 2, -0.08, 0.34, 4, 0.2, 0xd8dcde);
    // hospitality floor behind glass, terrace with partner boards, cantilevered roof
    box(0, 6.5, 5.6, 9, 3.2, 8.4, 0x9aa1a6); box(0, 6.5, 1.32, 8.9, 2.9, 0.1, 0, GLASS);
    box(0, 5.2, 0.5, 9, 0.1, 1.9, 0xc9cdd0); box(0, 5.62, -0.4, 9, 0.86, 0.05, 0x1a1d22);
    signs.on(p, a, 0, 5.62, -0.44, RIGHT, 6.7, 0.84, art.board(slot * 2));
    for (const x of [-3.2, -1.1, 0.8, 2.9]) if (random() > 0.45) people.add(rd.at(s + x, w + 4.1 + 0.4).p.add(new T.Vector3(0, 5.26, 0)), a - RIGHT, [0xe9e6df, 0x22314f, 0x8d1c22, 0x4d5964][Math.floor(random() * 4)]);
    box(0, 8.3, 3.6, 9, 0.2, 12.4, 0xe9ebec); box(0, 8.17, 3.6, 8.9, 0.06, 12.2, 0x6c737a); box(0, 8.3, -2.62, 9, 0.42, 0.12, accent);
    if (slot % 2 === 0) {
      const top = rd.at(s, w + 6).p; top.y += 8.4;
      kit.frame(top, a).box(0, 2, 0, 0.09, 4, 0.09, 0xd7dbdd);
      flags.add(top.clone().add(new T.Vector3(0, 3.35, 0)), a + 2.7, 1.9, art.cell(['flag', 'series', 'flag', 'chequer', 'flag', 'series'][slot >> 1]));
    }
  }
}
