import * as THREE from 'three';
import type { Chunk, TrackModel } from './model';
import type { PartsRegistry } from './parts';
import { MeshBuilder } from './util';

/**
 * Double W-beam armco (the Nordschleife's stacked guardrail). Profile in (d = outward from the barrier face,
 * h = above ground). The peaks (d = 0) sit exactly on TrackData.barrierOffset, so what you hit is what you see.
 */
const BEAM: [number, number][] = [[0, 0.03], [0.03, 0], [0.085, 0], [0.155, 0.068], [0.225, 0], [0.28, 0], [0.31, 0.03]];
const PROFILE: [number, number][] = (() => {
  const p: [number, number][] = [];
  for (const base of [0.13, 0.44]) for (const [h, d] of BEAM) {
    const hh = base + h;
    if (p.length && Math.abs(p[p.length - 1][1] - hh) < 1e-6) continue;
    p.push([d, hh]);
  }
  return p;
})();
/** per profile vertex: normal toward the road in (d, h) */
const PROFILE_N: [number, number][] = PROFILE.map((_, i) => {
  const segN = (a: number, b: number): [number, number] => {
    const dd = PROFILE[b][0] - PROFILE[a][0], dh = PROFILE[b][1] - PROFILE[a][1];
    const l = Math.hypot(dd, dh) || 1;
    return [-dh / l, dd / l];
  };
  const n0 = i > 0 ? segN(i - 1, i) : segN(i, i + 1);
  const n1 = i < PROFILE.length - 1 ? segN(i, i + 1) : n0;
  const x = n0[0] + n1[0], y = n0[1] + n1[1], l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
});

export const RAIL_TOP = 0.75;

const _c = new THREE.Vector3(), _r = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3();

interface BarrierPt { s: number; off: number; y: number }

/** points of the barrier line for one side over samples [a..b] (no bridge samples), adaptively thinned */
function barrierPoints(model: TrackModel, a: number, b: number, side: number, extraEnd: number | null): BarrierPt[] {
  const T = model.track;
  const raw: BarrierPt[] = [];
  for (let k = a; k <= b; k++) {
    const s = model.sAt(k);
    const off = model.vergeBarrier(s, side);
    raw.push({ s, off, y: T.surfaceHeight(s, side * off) });
  }
  if (extraEnd !== null) {
    const off = model.vergeBarrier(extraEnd, side);
    raw.push({ s: extraEnd, off, y: T.surfaceHeight(extraEnd, side * off) });
  }
  if (raw.length < 2) return raw;
  // world positions for the chord test
  const W = raw.map((p) => {
    T.centerAt(p.s, _c); T.rightAt(p.s, _r);
    return new THREE.Vector3(_c.x + _r.x * side * p.off, p.y, _c.z + _r.z * side * p.off);
  });
  const keep: BarrierPt[] = [raw[0]];
  let last = 0;
  const TOL = 0.02, MAXGAP = 5;
  for (let k = last + 2; k <= raw.length; k++) {
    let ok = k < raw.length && k - last <= MAXGAP;
    if (ok) {
      const A = W[last], B = W[k];
      const ab = _q.subVectors(B, A);
      const L2 = ab.lengthSq();
      for (let m = last + 1; m < k && ok; m++) {
        const ap = _p.subVectors(W[m], A);
        const f = Math.min(1, Math.max(0, ap.dot(ab) / L2));
        const dx = ap.x - ab.x * f, dy = ap.y - ab.y * f, dz = ap.z - ab.z * f;
        if (dx * dx + dy * dy + dz * dz > TOL * TOL) ok = false;
      }
    }
    if (!ok) { keep.push(raw[k - 1]); last = k - 1; }
  }
  if (keep[keep.length - 1] !== raw[raw.length - 1]) keep.push(raw[raw.length - 1]);
  return keep;
}

/** runs of non-bridge samples inside the chunk; a run ending at a bridge gets the bridge-start point appended */
function railRuns(model: TrackModel, c: Chunk): { a: number; b: number; extraEnd: number | null }[] {
  const runs: { a: number; b: number; extraEnd: number | null }[] = [];
  let k = c.i0;
  while (k <= c.i1) {
    if (model.isBridgeK(k)) { k++; continue; }
    let b = k;
    while (b + 1 <= c.i1 && !model.isBridgeK(b + 1)) b++;
    // the armco runs on to the first bridge sample (physics switches to the parapet exactly there);
    // when that sample is the chunk's last one, the next chunk draws the piece
    const extraEnd = b < c.i1 ? model.sAt(b + 1) : null;
    if (b > k || extraEnd !== null) runs.push({ a: k, b, extraEnd });
    k = b + 1;
  }
  return runs;
}

type Run = { a: number; b: number; extraEnd: number | null };

/**
 * The runs of one barrier type on one side: segment k -> k+1 is TrackData.wallTypeAtK(k, side) (0 armco,
 * 1 concrete wall, 2 painted wall). Neighbouring runs share their end point, so the types meet without a gap.
 */
function typedRuns(model: TrackModel, c: Chunk, side: number, type: number): Run[] {
  const T = model.track;
  const out: Run[] = [];
  for (const run of railRuns(model, c)) {
    const last = run.extraEnd !== null ? run.b : run.b - 1; // last segment index
    let q = run.a;
    while (q <= last) {
      if (model.wallType(q, side) !== type) { q++; continue; }
      let q1 = q;
      while (q1 + 1 <= last && model.wallType(q1 + 1, side) === type) q1++;
      if (q1 === run.b) out.push({ a: q, b: run.b, extraEnd: run.extraEnd });
      else out.push({ a: q, b: q1 + 1, extraEnd: null });
      q = q1 + 1;
    }
  }
  return out;
}

export function buildRailGeometry(model: TrackModel, c: Chunk): THREE.BufferGeometry | null {
  const T = model.track;
  const mb = new MeshBuilder(false);
  const out = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const NP = PROFILE.length;
  for (const side of [-1, 1]) {
    for (const run of typedRuns(model, c, side, 0)) {
      const pts = barrierPoints(model, run.a, run.b, side, run.extraEnd);
      if (pts.length < 2) continue;
      const base = mb.vertexCount;
      for (const pt of pts) {
        T.centerAt(pt.s, _c); T.rightAt(pt.s, _r);
        out.copy(_r).multiplyScalar(side);
        for (let j = 0; j < NP; j++) {
          const [d, h] = PROFILE[j];
          _p.set(_c.x + out.x * (pt.off + d), pt.y + h, _c.z + out.z * (pt.off + d));
          n.copy(out).multiplyScalar(PROFILE_N[j][0]).addScaledVector(up, PROFILE_N[j][1]).normalize();
          mb.v(_p, n, pt.s - c.sOff, h);
        }
      }
      for (let i = 0; i < pts.length - 1; i++) {
        for (let j = 0; j < NP - 1; j++) {
          const a = base + i * NP + j, b = a + 1, cc = a + NP + 1, d = a + NP;
          // front face toward the road
          if (side > 0) mb.quad(a, b, cc, d); else mb.quad(a, d, cc, b);
        }
      }
    }
  }
  return mb.empty ? null : mb.toGeometry();
}

/** post + spacer block in post space: x along the barrier, y up, z outward (away from the road) */
let postGeo: THREE.BufferGeometry | null = null;
export function armcoPostGeometry(): THREE.BufferGeometry {
  if (postGeo) return postGeo;
  const mb = new MeshBuilder(false);
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  mb.box(new THREE.Vector3(0, 0.2, 0.2), X, Y, 0.055, 0.5, 0.045);
  mb.box(new THREE.Vector3(0, 0.56, 0.11), X, Y, 0.05, 0.14, 0.045);
  postGeo = mb.toGeometry();
  return postGeo;
}

/** one post per sample (~2 m) on both sides, skipping circuit bridges */
export function buildPosts(model: TrackModel, c: Chunk, mat: THREE.Material): THREE.InstancedMesh | null {
  const T = model.track;
  const mats: THREE.Matrix4[] = [];
  const m4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  for (let k = c.i0; k < c.i1; k++) {
    if (model.isBridgeK(k)) continue;
    const s = model.sAt(k);
    T.centerAt(s, _c); T.rightAt(s, _r);
    const fx = _r.z, fz = -_r.x; // forward = up x right ... (right = (-tz,0,tx) => forward = (tx,0,tz))
    for (const side of [-1, 1]) {
      if(T.clubOpening(s,side))continue;
      if (model.isWall(k, side) && model.isWall(k - 1, side)) continue; // inside a concrete wall run
      const off = model.vergeBarrier(s, side);
      Z.copy(_r).multiplyScalar(side);
      X.set(fx * side, 0, fz * side); // keeps (X, Y, Z) right-handed on both sides
      const y = T.surfaceHeight(s, side * (off + 0.2));
      m4.makeBasis(X, Y, Z).setPosition(_c.x + Z.x * off, y, _c.z + Z.z * off);
      mats.push(m4.clone());
    }
  }
  if (!mats.length) return null;
  const im = new THREE.InstancedMesh(armcoPostGeometry(), mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  im.instanceMatrix.needsUpdate = true;
  im.castShadow = true; im.receiveShadow = true;
  im.computeBoundingSphere();
  im.matrixAutoUpdate = false;
  return im;
}

// ------------------------------------------------------------------ concrete walls

export const WALL_H = 1.0;     // face height above the verge
export const WALL_T = 0.25;    // thickness (the face is the barrier line)
const WALL_SINK = 0.3;         // buried below the ground at the foot
const FENCE_H = 2.5;           // debris fence on top of the wall

/**
 * Concrete wall runs of one type (TrackData.wallTypeAtK: 1 plain, 2 painted blocks) for one chunk: the face
 * exactly on TrackData.barrierOffset, top and back face, end caps where the wall meets armco or a bridge.
 * uv = (s along the wall, height / depth) so the wall material draws the 4 m panel joints / paint blocks.
 */
export function buildWallGeometry(model: TrackModel, c: Chunk, type = 1): THREE.BufferGeometry | null {
  const T = model.track;
  const mb = new MeshBuilder(false);
  const out = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), nIn = new THREE.Vector3(), tan = new THREE.Vector3();
  for (const side of [-1, 1]) {
    for (const run of typedRuns(model, c, side, type)) {
      const pts = barrierPoints(model, run.a, run.b, side, run.extraEnd);
      if (pts.length < 2) continue;
      // per point: face foot, face top, back top, back foot
      const rows: THREE.Vector3[][] = [];
      for (const pt of pts) {
        T.centerAt(pt.s, _c); T.rightAt(pt.s, _r);
        out.copy(_r).multiplyScalar(side);
        const fx = _c.x + out.x * pt.off, fz = _c.z + out.z * pt.off;
        const bx = fx + out.x * WALL_T, bz = fz + out.z * WALL_T;
        const top = pt.y + WALL_H;
        const yBack = Math.min(model.groundHeight(pt.s, side * (pt.off + WALL_T)), pt.y) - WALL_SINK;
        rows.push([
          new THREE.Vector3(fx, pt.y - WALL_SINK, fz), new THREE.Vector3(fx, top, fz),
          new THREE.Vector3(bx, top, bz), new THREE.Vector3(bx, yBack, bz),
        ]);
      }
      // three faces: front (toward the road), top, back; each with its own vertices for hard edges
      const faces: [number, number, (o: THREE.Vector3) => THREE.Vector3, (pt: BarrierPt, j: number) => number][] = [
        [0, 1, (o) => o.copy(out).negate(), (_pt, j) => j === 0 ? -WALL_SINK : WALL_H],
        [1, 2, (o) => o.copy(up), (_pt, j) => WALL_H + (j === 0 ? 0 : WALL_T)],
        [2, 3, (o) => o.copy(out), (_pt, j) => j === 0 ? WALL_H + WALL_T : WALL_H + WALL_T + WALL_H + WALL_SINK],
      ];
      for (const [ja, jb, nrm, vOf] of faces) {
        const base = mb.vertexCount;
        for (let i = 0; i < pts.length; i++) {
          T.rightAt(pts[i].s, _r); out.copy(_r).multiplyScalar(side);
          nrm(nIn);
          mb.v(rows[i][ja], nIn, pts[i].s - c.sOff, vOf(pts[i], 0));
          mb.v(rows[i][jb], nIn, pts[i].s - c.sOff, vOf(pts[i], 1));
        }
        for (let i = 0; i < pts.length - 1; i++) {
          T.rightAt(pts[i].s, _r); out.copy(_r).multiplyScalar(side); nrm(nIn);
          const a = base + i * 2;
          mb.quadFacing(a, a + 2, a + 3, a + 1, nIn);
        }
      }
      // end caps: only at true ends (another chunk's run continues the wall otherwise)
      const capAt = (i: number, dir: number) => {
        const s = pts[i].s;
        T.frameAt(s, _frame);
        tan.copy(_frame.tan).setY(0).normalize().multiplyScalar(dir);
        const r = rows[i], b = mb.vertexCount;
        for (const p of r) mb.v(p, tan, s - c.sOff, p.y - r[0].y);
        mb.quadFacing(b, b + 1, b + 2, b + 3, tan);
      };
      const kA = run.a, kB = run.extraEnd !== null ? run.b + 1 : run.b;
      if (!(kA === c.i0 && model.isWall(kA - 1, side) && !model.isBridgeK(kA - 1))) capAt(0, -1);
      if (!(kB === c.i1 && run.extraEnd === null && model.isWall(kB, side))) capAt(pts.length - 1, 1);
    }
  }
  return mb.empty ? null : mb.toGeometry();
}

/**
 * Debris fence on top of every concrete wall: wire-mesh panels (the catch-fence material, 0.2 m tile) and
 * posts every 4 m, merged into the chunk's fence / metal builders like furniture.ts buildCatchFences.
 */
export function buildWallFences(model: TrackModel, parts: PartsRegistry) {
  const T = model.track;
  const n = model.n;
  const pos = (k: number, side: number, out: THREE.Vector3) => {
    const s = model.sAt(k);
    const off = model.vergeBarrier(s, side) + WALL_T * 0.5;
    T.centerAt(s, _c); T.rightAt(s, _r);
    return out.set(_c.x + _r.x * side * off, T.surfaceHeight(s, side * model.vergeBarrier(s, side)) + WALL_H, _c.z + _r.z * side * off);
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), at = new THREE.Vector3(), bt = new THREE.Vector3(), nn = new THREE.Vector3();
  for (const side of [-1, 1]) {
    const seg = (k: number) => model.isWall(k, side) && !model.isBridgeK(k) && !model.isBridgeK(k + 1);
    let u = 0;
    for (let k = 0; k < n; k++) {
      if (!seg(k)) { u = 0; continue; }
      pos(k, side, a); pos(k + 1, side, b);
      const p = parts.get(model.chunkIndexOf(model.sAt(k)));
      T.rightAt(model.sAt(k), _r); nn.copy(_r).multiplyScalar(-side); // faces the road
      const d = a.distanceTo(b);
      const ua = u / 0.2, ub = (u + d) / 0.2;
      at.copy(a); at.y += FENCE_H; bt.copy(b); bt.y += FENCE_H;
      const fb = p.fence;
      const i0 = fb.v(a, nn, ua, 0), i1 = fb.v(b, nn, ub, 0), i2 = fb.v(bt, nn, ub, FENCE_H / 0.2), i3 = fb.v(at, nn, ua, FENCE_H / 0.2);
      fb.quadFacing(i0, i1, i2, i3, nn);
      u += d;
      // posts every 4 m (every other sample) and at the ends of the run, top rail between them
      if (k % 2 === 0 || !seg(k - 1)) p.metal.tube(a, at, 0.035, 5);
      if (!seg(k + 1)) p.metal.tube(b, bt, 0.035, 5);
      p.metal.tube(at, bt, 0.012, 3);
    }
  }
}

/**
 * Continuous debris fence behind every barrier (a circuit option, circuits.ts catchFence): wire-mesh panels (the
 * catch-fence material, as above) H m tall, standing just behind the armco posts, or on top of concrete walls;
 * posts every 4 m. Replaces buildWallFences on such circuits. Merged into the chunks' fence / metal builders.
 */
export function buildBarrierFences(model: TrackModel, parts: PartsRegistry, H: number) {
  const T = model.track;
  const n = model.n;
  const BEHIND = 0.5; // behind the armco face: clear of the posts and spacer blocks
  type FP = { base: THREE.Vector3; top: THREE.Vector3 };
  const point = (k: number, side: number): FP => {
    const s = model.sAt(k);
    const off = model.vergeBarrier(s, side);
    T.centerAt(s, _c); T.rightAt(s, _r);
    const onWall = model.isWall(k, side) || model.isWall(k - 1, side);
    const d = onWall ? off + WALL_T * 0.5 : off + BEHIND;
    const x = _c.x + _r.x * side * d, z = _c.z + _r.z * side * d;
    const yb = onWall ? T.surfaceHeight(s, side * off) + WALL_H : model.groundHeight(s, side * d) - 0.05;
    const yt = onWall ? yb + H - WALL_H : yb + 0.05 + H;
    return { base: new THREE.Vector3(x, yb, z), top: new THREE.Vector3(x, yt, z) };
  };
  const nn = new THREE.Vector3();
  for (const side of [-1, 1]) {
    const seg = (k: number) => !T.clubOpening(model.sAt(k),side)&&!model.isBridgeK(k) && !model.isBridgeK(k + 1);
    let u = 0;
    let a = point(0, side);
    for (let k = 0; k < n; k++) {
      const b = point(k + 1, side);
      if (!seg(k)) { u = 0; a = b; continue; }
      const p = parts.get(model.chunkIndexOf(model.sAt(k)));
      T.rightAt(model.sAt(k), _r); nn.copy(_r).multiplyScalar(-side); // faces the road
      const d = a.base.distanceTo(b.base);
      const ua = u / 0.2, ub = (u + d) / 0.2;
      const ha = (a.top.y - a.base.y) / 0.2, hb = (b.top.y - b.base.y) / 0.2;
      const fb = p.fence;
      const i0 = fb.v(a.base, nn, ua, 0), i1 = fb.v(b.base, nn, ub, 0), i2 = fb.v(b.top, nn, ub, hb), i3 = fb.v(a.top, nn, ua, ha);
      fb.quadFacing(i0, i1, i2, i3, nn);
      u += d;
      if (k % 2 === 0 || !seg(k - 1)) p.metal.tube(a.base, a.top, 0.04, 5);
      if (!seg(k + 1)) p.metal.tube(b.base, b.top, 0.04, 5);
      p.metal.tube(a.top, b.top, 0.012, 3);
      a = b;
    }
  }
}

const _frame = { pos: new THREE.Vector3(), tan: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3() };
