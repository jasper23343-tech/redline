import * as THREE from 'three';
import type { Chunk, TrackModel } from './model';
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

export function buildRailGeometry(model: TrackModel, c: Chunk): THREE.BufferGeometry | null {
  const T = model.track;
  const mb = new MeshBuilder(false);
  const out = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const NP = PROFILE.length;
  for (const run of railRuns(model, c)) {
    for (const side of [-1, 1]) {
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
