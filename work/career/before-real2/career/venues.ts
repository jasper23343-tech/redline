import * as T from 'three';
import { facades } from './facades';
import type { Road } from './sim';
import type { Ground } from './scene/ground';

// Architectural studies scaled to the shared pit lane. Local axes are
// distance down the straight, height above road, and offset to the right.
const accents: Record<string, number> = {
  'it-1914': 0xcc2831,
  'de-1932': 0x3374bf,
  'it-1953': 0xdf2922,
  'at-1969': 0xd42233,
  'it-1922': 0x12734d,
  'bh-2002': 0xcb1826,
  'es-1991': 0xc6262c,
  'gb-1948': 0x135889,
  'hu-1986': 0xa6353f,
  'be-1925': 0xe1a632,
  'au-1953': 0x068883,
  'nl-1948': 0xec6f14,
  'ae-2009': 0x17b9c1,
  'cn-2004': 0xbb2832,
  'us-2022': 0x17cacc,
  'mc-1929': 0xca3341,
  'ca-1978': 0xb32e31,
  'az-2016': 0x21a5bd,
  'sg-2008': 0x404ec1,
  'us-2012': 0xde3427,
  'mx-1962': 0x238451,
  'br-1940': 0xd7ba21,
  'qa-2004': 0x852644,
};
export function venueAccent(id: string) {
  return accents[id] ?? 0xd63735;
}

type V = [number, number, number];
const steel = 0x7f8a95,
  glass = 0x294055,
  ivory = 0xe0e2df,
  black = 0x202930;
const tau = Math.PI * 2;
export function addVenue(scene: T.Scene, road: Road, id: string, dusk = false, _land?: Ground, _wet = false) {
  const accent = venueAccent(id),
    w = road.w;
  const matrices: T.Matrix4[] = [],
    colors: number[] = [];
  let basis = new T.Matrix4();
  const sites: { x: number; z: number; r: number }[] = [];
  function at(s: number, offset: number) {
    const { p, a } = road.at(s, offset);
    basis.makeRotationY(-a).setPosition(p);
  }
  function part(center: V, size: V, color: number, q = new T.Quaternion()) {
    const m = new T.Matrix4().compose(new T.Vector3(...center), q, new T.Vector3(...size));
    matrices.push(m.premultiply(basis));
    colors.push(color);
  }
  // Rectangular trusses, latticework and folded roofs share the box batch.
  function beam(start: V, end: V, width: number, color: number, depth = width) {
    const d = new T.Vector3(...end).sub(new T.Vector3(...start));
    const mid = new T.Vector3(...start).addScaledVector(d, 0.5);
    const length = d.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.normalize());
    part([mid.x, mid.y, mid.z], [length + 0.01, width, depth], color, q);
  }
  // Protect parallel sections, chicanes and other pit buildings. Reject the
  // whole landmark rather than dropping individual supports on tight layouts.
  function site(s: number, t: number, r: number) {
    for (const move of [0, 8, 16, 28]) {
      const target = t + Math.sign(t) * move;
      const { p } = road.at(s, target);
      if (road.path.some((v) => p.distanceToSquared(v) < (r + w + 4.5) ** 2)) continue;
      at(s, target);
      sites.push({ x: p.x, z: p.z, r });
      return true;
    }
    return false;
  }
  if (id === 'it-1922' || id === 'es-1991') {
    at(18, w + 5);
    const podium = id === 'it-1922';
    part([0, 9.82, -3.4], [7.4, 1, 10.2], black);
    part([0, 10.58, -8.45], [7.4, 0.65, 0.12], accent);
    for (const sign of [-1, 1]) {
      part([sign * 3.65, 10.55, -3.43], [0.12, 0.7, 10.1], accent);
      beam([3.5 * sign, 6.3, 0.7], [3.5 * sign, 9.6, -6], 0.28, steel);
    }
    if (!podium) {
      part([0, 11.98, -3.5], [7.1, 3.24, 9.7], glass);
      part([0, 13.69, -3.5], [8.1, 0.47, 11.6], ivory);
    } else
      for (let i = -1; i <= 1; i++)
        part([0, 9.63, -3.42 + i * 3.33], [7.54, 0.49, 3.33], [0xd52c31, ivory, accent][i + 1]);
  }
  if (id === 'cn-2004') {
    for (const s of [-34, 22]) {
      at(s, 0);
      for (const sign of [-1, 1]) {
        part([0, 10.16, sign * (w + 7.5)], [6.5, 8.32, 7.75], steel);
        part([0, 14.15, sign * (w + 7.5)], [8, 0.8, 10], ivory);
      }
      part([0, 16.33, 0], [7.86, 4.36, 2 * w + 25], glass);
      for (let z = -18; z <= 18; z += 1.8) part([-3.96, 16.33, z], [0.12, 4.36, 0.11], steel);
      part([0, 18.61, 0], [10.2, 0.57, 2 * w + 31], ivory);
      part([0, 14.12, 0], [8, 0.42, 2 * w + 25], accent);
    }
  }
  if (id === 'it-1953' || id === 'bh-2002') {
    const round = id === 'bh-2002';
    if (site(18, w + 26, 11)) {
      const levels = round ? 8 : 7;
      part([0, levels * 1.75, 0], [9, levels * 3.5, 9], glass);
      for (let j = 0; j < levels; j++) {
        if (round) {
          for (let k = 0; k < 16; k++) {
            const a = (k * tau) / 16,
              q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -a);
            const radius = 7.2 + 0.16 * j;
            part(
              [radius * Math.cos(a), j * 3.5 + 1.75, radius * Math.sin(a)],
              [0.36, 3.5, radius * 0.41],
              glass,
              q,
            );
            part(
              [radius * Math.cos(a), j * 3.5 + 3.45, radius * Math.sin(a)],
              [1.42, 0.59, radius * 0.445],
              ivory,
              q,
            );
          }
        } else {
          part([0, 3.5 * j + 3.2, 0], [11, 0.82, 11], accent);
          part([0, 3.5 * j + 3.68, 0], [11.4, 0.19, 11.4], ivory);
        }
      }
      part([0, levels * 3.5 + 0.15, 0], [11, 0.46, 11], steel);
      part([0, levels * 3.5 + 3, 0], [0.22, 6, 0.22], ivory);
    }
  }
  if (id === 'us-2012' && site(24, -w - 39, 18)) {
    for (const x of [-2, 2]) {
      for (const z of [-2, 2]) part([x, 27, z], [0.56, 54, 0.56], ivory);
      for (let i = 0; i < 9; i++) {
        const z = i % 2 ? 2 : -2;
        beam([x, i * 6, z], [x, (i + 1) * 6, -z], 0.26, steel);
      }
    }
    part([0, 51, 0], [8, 2.8, 9], glass);
    part([0, 52.6, 0], [10, 0.68, 12], ivory);
    for (let i = -4; i <= 4; i++) {
      const z = i * 1.04;
      const arch: V[] = [
        [-12, 0, z],
        [-6, 6, z],
        [-4, 13, z],
        [-4, 52, z],
        [-3, 55, z],
        [0, 56, z],
        [7, 56, z],
      ];
      for (let j = 1; j < arch.length; j++) beam(arch[j - 1], arch[j], 0.54, accent);
    }
  }
  if (id === 'sg-2008' && site(76, -w - 67, 42)) {
    function rim(i: number, r: number): V {
      const a = (tau * i) / 56;
      return [0, 43 + r * Math.sin(a), r * Math.cos(a)];
    }
    for (let i = 0; i < 56; i++) {
      for (const r of [34, 36]) beam(rim(i, r), rim(i + 1, r), 0.55, ivory);
      beam(rim(i, 34), rim(i + 1, 36), 0.19, steel);
      if (i % 2 === 0) {
        beam([0, 43, 0], rim(i, 34), 0.099, ivory);
        part(rim(i, 36), [4.8, 2.3, 3.25], glass);
      }
    }
    for (const sign of [-1, 1]) beam([0, 43, 0], [12 * sign, 0, 13 * sign], 1.72, ivory);
    part([0, 43, 0], [9, 4.5, 4.5], steel);
  }
  if (id === 'ae-2009' && site(8, w + 43, 29)) {
    part([0, 9, 0], [36, 18, 18], glass);
    function shell(i: number, j: number): V {
      const a = (Math.PI * j) / 16;
      return [2 * i, 2 + Math.sin(a) * (21 - 0.047 * i * i), 14 * Math.cos(a)];
    }
    for (let i = -12; i < 12; i += 2)
      for (let j = 0; j < 16; j++) {
        beam(shell(i, j), shell(i + 2, j + 1), 0.29, 0xadbfff);
        beam(shell(i, j + 1), shell(i + 2, j), 0.29, 0xc8bae7);
      }
    for (const sign of [-1, 1])
      for (let i = -12; i <= 12; i += 2) part([i * 2, 1, sign * 14], [0.29, 2, 0.29], steel);
  }
  if (id === 'us-2022' && site(60, w + 69, 51)) {
    part([0, 14, 0], [57, 28, 50], steel);
    part([0, 26, 0], [60, 5, 54], glass);
    part([0, 29, 0], [68, 1.3, 60], ivory);
    for (const x of [-27, 27])
      for (const z of [-25, 25]) {
        part([x, 23, z], [1.42, 46, 1.42], ivory);
        for (const r of [0.33, 0.66]) {
          beam([x, 46, z], [x * r, 29, z], 0.19, ivory);
          beam([x, 46, z], [x, 29, z * r], 0.19, ivory);
        }
      }
  }
  if (['mc-1929', 'az-2016', 'au-1953', 'br-1940', 'sg-2008'].includes(id)) {
    const apartments = id === 'mc-1929' || id === 'br-1940';
    for (let i = -2; i < 6; i++) {
      const z = apartments ? -w - 29 : (i % 2 ? -1 : 1) * (w + 72 + 11 * (i % 3));
      if (!site(24 + 24 * i, z, 14)) continue;
      const count = (apartments ? 7 : 12) + (((i + 2) * 7) % 9);
      const base = apartments ? [0xd5b399, 0xe0d2b7, 0xb6b0a6][(i + 2) % 3] : 0x667e8c;
      part([0, 1.75 * count, 0], [16, count * 3.5, 14], base);
      for (let j = 1; j < count; j++) {
        part([0, 3.5 * j - 1, 0], [16.15, 2.12, 14.15], glass);
        if (apartments) {
          part([0, 3.5 * j - 2.09, 0], [17, 0.29, 16.1], ivory);
          part([0, 3.5 * j - 1.26, 7.95], [17, 0.14, 0.11], black);
        }
      }
      if (id === 'az-2016' && i >= 1)
        for (let j = 0; j < 9; j++)
          part([j * 0.67, count * 3.5 + 1 + j * 2, 0], [16 - j * 1.67, 2.1, 14 - j * 1.5], 0x526f85);
    }
  }
  if (!matrices.length) return sites;
  const props = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), matrices.length);
  facades(props.material,dusk);
  const color = new T.Color();
  matrices.forEach((m, i) => {
    props.setMatrixAt(i, m);
    props.setColorAt(i, color.setHex(colors[i]));
  });
  props.name = 'Pit architecture';
  props.castShadow = props.receiveShadow = true;
  props.computeBoundingSphere();
  scene.add(props);

  return sites;
}
