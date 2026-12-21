import * as THREE from 'three';
import type { TrackModel } from './model';
import type { PartsRegistry } from './parts';

/**
 * The pit lane (TrackData.pit): its asphalt in the road material, the pit wall, the garages behind the armco and
 * the paint (speed limit lines, the fast / working lane split, the player's box). The physics side (surface,
 * heights, wall and limiter) lives in TrackData and Vehicle; everything here is built from the same functions.
 */
const LANE_F = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1];
const UP = new THREE.Vector3(0, 1, 0);
const _p = new THREE.Vector3(), _r = new THREE.Vector3();

/** apron asphalt from the circuit's edge to the lane's outer edge; uv.x is centred on it so the shader paints its own edge lines */
export function buildPitLaneGeometry(model: TrackModel): THREE.BufferGeometry | null {
  const T = model.track, P = T.pit;
  if (!P) return null;
  const side = P.side;
  const k0 = Math.floor(P.s0 / model.step), k1 = Math.ceil(P.s3 / model.step);
  const rows = k1 - k0 + 1, C = LANE_F.length;
  const pos = new Float32Array(rows * C * 3), tan = new Float32Array(rows * C * 4), uv = new Float32Array(rows * C * 2);
  const aT = new Float32Array(rows * C * 4), aT2 = new Float32Array(rows * C * 2);
  const width = new Float32Array(rows);
  let v = 0;
  for (let r = 0; r < rows; r++) {
    const k = k0 + r, s = k * model.step;
    const hw = T.halfWidth(s), X = T.apronAtK(k, side);
    width[r] = X;
    T.rightAt(s, _r);
    for (const f of LANE_F) {
      const e = f * X, t = side * (hw + e);
      T.worldPoint(s, t, _p);
      pos.set([_p.x, _p.y, _p.z], v * 3);
      tan.set([_r.x, 0, _r.z, 1], v * 4);
      uv.set([t - side * (hw + X / 2), s - P.s0], v * 2);
      aT.set([T.wrap(s), Math.max(X / 2, 0.01), 99, 0], v * 4);
      v++;
    }
  }
  const idx: number[] = [];
  for (let r = 0; r < rows - 1; r++) {
    if (width[r] < 0.02 && width[r + 1] < 0.02) continue;
    for (let j = 0; j < C - 1; j++) {
      const a = r * C + j, b = a + 1, c = a + C + 1, d = a + C;
      // CCW from above: on the left side e grows to the left, on the right side to the right
      if (side < 0) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aTrack', new THREE.BufferAttribute(aT, 4));
  g.setAttribute('aTrack2', new THREE.BufferAttribute(aT2, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** pit wall, garages and lane paint into the chunk parts */
export function buildPitDressing(model: TrackModel, parts: PartsRegistry) {
  const T = model.track, P = T.pit;
  if (!P) return;
  const side = P.side;
  const frame = (s: number) => {
    const c = T.centerAt(s, new THREE.Vector3()), r = T.rightAt(s, new THREE.Vector3());
    return { c, r, f: new THREE.Vector3(r.z, 0, -r.x), hw: T.halfWidth(s) };
  };
  const at = (fr: ReturnType<typeof frame>, s: number, e: number, y?: number) => {
    const t = side * (fr.hw + e);
    const p = fr.c.clone().addScaledVector(fr.r, t);
    p.y = y ?? T.surfaceHeight(s, t);
    return p;
  };
  const col = (h: number) => new THREE.Color(h);
  const white = col(0xe8e6df), yellow = col(0xe8c22a), wallTop = col(0xd9d4c7), red = col(0xc8352b);
  const shell = col(0xcfccc4), roof = col(0x3a3f44), door = col(0x23272b), band = col(0x2e5d8a);

  // ---- pit wall: concrete, 1.05 m, red / white painted ends
  const w0 = P.s1 - 8, w1 = P.s2 + 8, wMid = (P.wall[0] + P.wall[1]) / 2, wHalf = (P.wall[1] - P.wall[0]) / 2;
  // swept along the samples so it has no joints; red / white painted ends
  const kA = Math.round(w0 / model.step), kB = Math.round(w1 / model.step);
  const sec = (k: number) => {
    const s = k * model.step, fr = frame(s);
    const y = T.surfaceHeight(s, side * (fr.hw + wMid));
    const i0 = at(fr, s, P.wall[0], y - 0.15), i1 = at(fr, s, P.wall[0], y + 1.05);
    const o1 = at(fr, s, P.wall[1], y + 1.05), o0 = at(fr, s, P.wall[1], y - 0.15);
    return { s, fr, pts: [i0, i1, o1, o0] };
  };
  let prev = sec(kA);
  for (let k = kA + 1; k <= kB; k++) {
    const cur = sec(k);
    const b = parts.get(model.chunkIndexOf(T.wrap(cur.s))).concrete;
    const toTrack = prev.fr.r.clone().multiplyScalar(-side);
    const normals = [toTrack, UP, toTrack.clone().negate()];
    for (let f = 0; f < 3; f++) {
      const n = normals[f];
      const a0 = b.v(prev.pts[f], n, prev.s, f), a1 = b.v(prev.pts[f + 1], n, prev.s, f + 1);
      const c1 = b.v(cur.pts[f + 1], n, cur.s, f + 1), c0 = b.v(cur.pts[f], n, cur.s, f);
      b.quadFacing(a0, a1, c1, c0, n);
    }
    prev = cur;
  }
  for (const [s, c, dir] of [[w0, red, -1], [w1, white, 1]] as const) {
    const fr = frame(s + dir * 2), p = parts.get(model.chunkIndexOf(T.wrap(s)));
    p.structure.box(at(fr, s + dir * 2, wMid).addScaledVector(UP, 0.45), fr.f, UP, 2.02, 0.61, wHalf + 0.015, c);
  }

  // ---- the pit building behind the armco: a row of garages (door, blue band), a glazed hospitality floor
  // above them, and a roof terrace with a railing and a sun canopy facing the lane
  const G = 7.5, DEPTH = 12, H = 4.4, UPPER = 3.6;
  const front = P.width + 0.6 + 2.6;
  const glass = col(0x2b3a46), mullion = col(0x8d949b), canopy = col(0xc4c7ca), canopyUnder = col(0x3e4246);
  const g0 = P.s1 + 2, n = Math.floor((P.s2 - 2 - g0) / G);
  for (let i = 0; i < n; i++) {
    const sm = g0 + (i + 0.5) * G;
    if(T.clubOpening(sm,side,3.8))continue;
    const fr = frame(sm);
    const ground = model.groundHeight(T.wrap(sm), side * (fr.hw + front));
    const top = ground + H + UPPER;
    const c = at(fr, sm, front + DEPTH / 2, ground - 0.6 + (H + UPPER + 0.6) / 2);
    const p = parts.get(model.chunkIndexOf(T.wrap(sm)));
    p.structure.box(c, fr.f, UP, G / 2 - 0.02, (H + UPPER + 0.6) / 2, DEPTH / 2, shell);
    p.structure.box(at(fr, sm, front + DEPTH / 2, top + 0.09), fr.f, UP, G / 2 + 0.02, 0.09, DEPTH / 2 + 0.1, roof, false);
    const faceC = at(fr, sm, front - 0.012, ground);
    const u = fr.f.clone().multiplyScalar(-side);                        // u x UP = toward the lane
    const out = new THREE.Vector3().crossVectors(u, UP);
    p.structure.face(faceC.clone().addScaledVector(UP, 1.6), u, UP, G / 2 - 1.0, 1.6, i === Math.floor(n / 2) ? col(0x3a1f1c) : door);
    p.structure.face(faceC.clone().addScaledVector(UP, 3.75), u, UP, G / 2 - 0.05, 0.22, band);
    // upper floor: glass between mullions every 1.5 m
    const upC = faceC.clone().addScaledVector(UP, H + UPPER / 2 + 0.15);
    p.structure.face(upC, u, UP, G / 2 - 0.02, UPPER / 2 - 0.35, glass);
    for (let k = 0; k <= 5; k++) {
      const m = upC.clone().addScaledVector(fr.f, -G / 2 + k * (G / 5)).addScaledVector(out, 0.004);
      p.structure.face(m, u, UP, 0.05, UPPER / 2 - 0.35, mullion);
    }
    // terrace: a railing along the front edge, a canopy on a post over the front of the roof
    const post = at(fr, sm, front + 0.3, top + 0.18);
    for (const y of [1.05, 0.55]) {
      const r = post.clone().setY(top + y);
      p.metal.tube(r.clone().addScaledVector(fr.f, -G / 2), r.clone().addScaledVector(fr.f, G / 2), 0.03, 5);
    }
    p.metal.tube(post, post.clone().setY(top + 1.05), 0.03, 5);
    const cp = at(fr, sm, front + 3.2, top);
    p.metal.tube(cp, cp.clone().setY(top + 2.95), 0.06, 6);
    const cc = at(fr, sm, front + 2.6, top + 3.0);
    p.structure.box(cc, fr.f, UP, G / 2 + 0.01, 0.06, 2.9, canopy);
    // underside darker: the sky light it gets from below is mostly the grass bounce
    p.structure.face(cc.clone().addScaledVector(UP, -0.06), fr.f, new THREE.Vector3().crossVectors(fr.f, UP).normalize(), G / 2 + 0.01, 2.9, canopyUnder);
  }

  // ---- paint, a hair above the asphalt (vertex-coloured faces, normal up: face(c, right, forward))
  const paint = (s: number, e: number, len: number, wide: number, c: THREE.Color) => {
    const fr = frame(s);
    const p = parts.get(model.chunkIndexOf(T.wrap(s)));
    p.structure.face(at(fr, s, e).addScaledVector(UP, 0.012), fr.r, fr.f, wide / 2, len / 2, c);
  };
  // speed limit lines across the lane
  for (const s of [P.s1, P.s2]) paint(s, (P.wall[1] + P.width) / 2, 0.3, P.width - P.wall[1] - 0.4, white);
  // fast lane / working lane split: dashes
  const split = P.width - 4.2;
  for (let s = P.s1 + 2; s < P.s2 - 2; s += 6) paint(s + 1.5, split, 3, 0.12, white);
  // the player's box: yellow outline in the working lane
  const bx0 = P.width - 3.6, bx1 = P.width - 0.8, bl = 6.4;
  paint(P.box - bl / 2, (bx0 + bx1) / 2, 0.14, bx1 - bx0, yellow);
  paint(P.box + bl / 2, (bx0 + bx1) / 2, 0.14, bx1 - bx0, yellow);
  for (let s = P.box - bl / 2; s < P.box + bl / 2 - 0.01; s += 1.6) {
    paint(s + 0.8, bx0, 1.6, 0.14, yellow);
    paint(s + 0.8, bx1, 1.6, 0.14, yellow);
  }
  // other teams' boxes: white outlines
  for (let i = 0; i < n; i++) {
    const sm = g0 + (i + 0.5) * G;
    if (Math.abs(sm - P.box) < G / 2) continue;
    paint(sm - bl / 2, (bx0 + bx1) / 2, 0.1, bx1 - bx0, white);
    paint(sm + bl / 2, (bx0 + bx1) / 2, 0.1, bx1 - bx0, white);
  }
}
