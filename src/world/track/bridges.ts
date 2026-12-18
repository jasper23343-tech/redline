import * as THREE from 'three';
import type { TrackModel } from './model';
import type { PartsRegistry } from './parts';
import { col, type MeshBuilder } from './util';

const UP = new THREE.Vector3(0, 1, 0);
const _c = new THREE.Vector3(), _r = new THREE.Vector3();

export interface BridgeRun { i0: number; i1: number; k1: number }

/** runs of circuit-bridge samples, exactly as TrackData.isBridge sees them */
export function findBridgeRuns(model: TrackModel): BridgeRun[] {
  const runs: BridgeRun[] = [];
  const n = model.n;
  let k = 0;
  // start scanning at a non-bridge sample so runs never straddle the seam
  let start = 0;
  while (model.isBridgeK(start) && start < n) start++;
  for (let q = 0; q < n; q++) {
    k = start + q;
    if (!model.isBridgeK(k) || model.isBridgeK(k - 1)) continue;
    let b = k;
    while (model.isBridgeK(b + 1)) b++;
    runs.push({ i0: k, i1: b, k1: b + 1 });
  }
  return runs;
}

/**
 * Extrude a closed-ish cross-section (list of (x = |t| outward, y) points traversed so the solid is on the
 * right, i.e. outward normal = (-dy, dx)) along a list of s values, flat-shaded per segment.
 */
function extrude(mb: MeshBuilder, model: TrackModel, sList: number[], side: number,
  profile: (s: number) => [number, number][], sOff: number) {
  const T = model.track;
  const rows = sList.map((s) => {
    T.centerAt(s, _c); T.rightAt(s, _r);
    return { s, cx: _c.x, cz: _c.z, rx: _r.x * side, rz: _r.z * side, prof: profile(s) };
  });
  const segs = rows[0].prof.length - 1;
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let sg = 0; sg < segs; sg++) {
    const base = mb.vertexCount;
    for (const r of rows) {
      const [x0, y0] = r.prof[sg], [x1, y1] = r.prof[sg + 1];
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l;
      n.set(r.rx * nx, ny, r.rz * nx).normalize();
      const along = Math.hypot(dx, dy);
      p.set(r.cx + r.rx * x0, y0, r.cz + r.rz * x0); mb.v(p, n, r.s - sOff, 0);
      p.set(r.cx + r.rx * x1, y1, r.cz + r.rz * x1); mb.v(p, n, r.s - sOff, along);
    }
    for (let i = 0; i < rows.length - 1; i++) {
      const a = base + i * 2, b = a + 1, c = a + 3, d = a + 2;
      const r = rows[i];
      const [x0, y0] = r.prof[sg], [x1, y1] = r.prof[sg + 1];
      const dx = x1 - x0, dy = y1 - y0;
      const want = new THREE.Vector3(r.rx * -dy, dx, r.rz * -dy);
      mb.quadFacing(a, b, c, d, want);
    }
  }
}

/** circuit bridges: concrete walkway, parapet walls at barrierOffset, fascia + soffit, wing walls, abutments */
export function buildTrackBridges(model: TrackModel, parts: PartsRegistry, terrain: ((x: number, z: number) => number) | null) {
  const T = model.track;
  for (const run of findBridgeRuns(model)) {
    const sA = model.sAt(run.i0), sB = model.sAt(run.k1);
    const chunk = model.chunkIndexOf((sA + sB) * 0.5);
    const mb = parts.get(chunk).concrete;
    const sOff = 0;
    const deckDepth = 1.45;
    // walkway from the previous sample (covers the gap where the verge stops) to the end
    const walkS: number[] = [];
    for (let k = run.i0 - 1; k <= run.k1; k++) walkS.push(model.sAt(k));
    const parS: number[] = [];
    for (let k = run.i0; k <= run.k1; k++) parS.push(model.sAt(k));
    for (const side of [-1, 1]) {
      extrude(mb, model, walkS, side, (s) => {
        const hw = T.halfWidth(s), off = hw + 0.9;
        return [[hw, T.surfaceHeight(s, side * hw) - 0.003], [off + 0.01, T.surfaceHeight(s, side * off) - 0.003]];
      }, sOff);
      extrude(mb, model, parS, side, (s) => {
        const hw = T.halfWidth(s), off = hw + 0.9;
        const yg = T.surfaceHeight(s, side * off);
        const yc = T.surfaceHeight(s, 0);
        // inner face up, chamfer, top, outer chamfer, fascia down, soffit back to the centreline
        return [
          [off, yg - 0.02], [off, yg + 0.85], [off + 0.06, yg + 0.95], [off + 0.3, yg + 0.95],
          [off + 0.36, yg + 0.88], [off + 0.36, yc - deckDepth], [0, yc - deckDepth - 0.05],
        ];
      }, sOff);

      // wing walls where the armco offset steps in to the parapet (physics barrier step at sA and sB)
      for (const [sW, dir] of [[sA, 1], [sB, -1]] as const) {
        const hw = T.halfWidth(sW);
        const inner = hw + 0.9, outer = model.vergeBarrier(sW) + 0.4;
        if (outer - inner < 0.3) continue;
        T.centerAt(sW, _c); T.rightAt(sW, _r);
        const out = _r.clone().multiplyScalar(side);
        const ax = out.clone();
        const fwd = new THREE.Vector3(_r.z, 0, -_r.x); // travel direction
        const yTop = T.surfaceHeight(sW, side * inner) + 0.95;
        const yBot = Math.min(model.groundHeight(sW, side * outer), T.surfaceHeight(sW, side * inner)) - 0.8;
        const mid = (inner + outer) / 2;
        const cen = new THREE.Vector3(_c.x + out.x * mid, (yTop + yBot) / 2, _c.z + out.z * mid)
          .addScaledVector(fwd, 0.175 * dir);
        mb.box(cen, ax, UP, (outer - inner) / 2, (yTop - yBot) / 2, 0.175);
      }
    }

    // abutments: entry fills the gap between the verge end and the deck, exit sits under the deck end
    const yRoad = T.surfaceHeight(sA, 0);
    for (const [s0, s1] of [[model.sAt(run.i0 - 1), sA + 0.5], [sB - 2.5, sB]] as const) {
      const sm = (s0 + s1) / 2;
      T.centerAt(sm, _c); T.rightAt(sm, _r);
      const fwd = new THREE.Vector3(_r.z, 0, -_r.x);
      const halfT = model.vergeBarrier(sm) + 3;
      const top = Math.min(T.surfaceHeight(sm, -T.halfWidth(sm)), T.surfaceHeight(sm, T.halfWidth(sm))) - 0.1;
      let bottom = yRoad - 10;
      if (terrain) {
        const tc = terrain(_c.x, _c.z);
        bottom = Math.min(bottom, tc - 2);
      }
      const cen = new THREE.Vector3(_c.x, (top + bottom) / 2, _c.z);
      mb.box(cen, _r.clone(), UP, halfT, (top - bottom) / 2, (s1 - s0) / 2);
      void fwd;
    }

    // a pier under long spans
    if (sB - sA > 36) {
      const sm = (sA + sB) / 2;
      T.centerAt(sm, _c); T.rightAt(sm, _r);
      const top = T.surfaceHeight(sm, 0) - deckDepth - 0.05;
      let bottom = top - 12;
      if (terrain) bottom = Math.min(bottom, terrain(_c.x, _c.z) - 1.5);
      mb.box(new THREE.Vector3(_c.x, (top + bottom) / 2, _c.z), _r.clone(), UP, T.halfWidth(sm) * 0.8, (top - bottom) / 2, 0.6);
    }
  }
}

/** forest-track bridges crossing over the circuit (Aremberg, Antoniusbuche) */
export function buildOverBridges(model: TrackModel, parts: PartsRegistry, terrain: ((x: number, z: number) => number) | null) {
  const T = model.track;
  const railCol = col(0x4b5a4a);
  for (const ob of T.overBridges) {
    const s = ob.s;
    const chunk = parts.get(model.chunkIndexOf(s));
    const C = T.worldPoint(s, 0, new THREE.Vector3());
    const D = new THREE.Vector3(Math.cos(ob.angle), 0, Math.sin(ob.angle));
    T.rightAt(s, _r);
    const F = new THREE.Vector3(_r.z, 0, -_r.x);
    const sinT = Math.abs(F.x * D.z - F.z * D.x);
    const cosT = Math.abs(F.x * D.x + F.z * D.z);
    const reach = model.vergeBarrier(s) + 4.5;
    const halfSpan = Math.min(48, reach / Math.max(sinT, 0.35));
    const W = Math.max(3, ob.width) + 1.2;
    // highest road point under the deck footprint
    let yMax = -1e9;
    const along = halfSpan * cosT + W;
    for (let ds = -along; ds <= along; ds += 2) {
      for (let tt = -1; tt <= 1; tt += 0.5) yMax = Math.max(yMax, T.surfaceHeight(s + ds, tt * T.halfWidth(s + ds)));
    }
    const deckBottom = yMax + 5.5, deckTop = deckBottom + 0.9;
    const deckMid = new THREE.Vector3(C.x, (deckTop + deckBottom) / 2, C.z);
    const cm = chunk.concrete;
    cm.box(deckMid, D, UP, halfSpan, 0.45, W / 2, undefined, false);
    // edge beams (upstands)
    const L = new THREE.Vector3().crossVectors(D, UP).normalize();
    for (const sd of [-1, 1]) {
      const c = deckMid.clone().addScaledVector(L, sd * (W / 2 - 0.22));
      c.y = deckTop + 0.17;
      cm.box(c, D, UP, halfSpan, 0.17, 0.22);
    }
    // abutments into the terrain at both ends
    for (const sd of [-1, 1]) {
      const E = C.clone().addScaledVector(D, sd * (halfSpan - 1.4));
      let bottom = Math.min(C.y - 3, deckBottom - 8);
      if (terrain) bottom = Math.min(bottom, terrain(E.x, E.z) - 2.5);
      const top = deckTop;
      cm.box(new THREE.Vector3(E.x, (top + bottom) / 2, E.z), D, UP, 1.4, (top - bottom) / 2, W / 2 + 0.5, undefined, false);
      // short wing walls retaining the cutting
      for (const lw of [-1, 1]) {
        const wc = E.clone().addScaledVector(L, lw * (W / 2 + 0.25)).addScaledVector(D, sd * 3.2);
        wc.y = (top + bottom) / 2;
        cm.box(wc, D, UP, 2.2, (top - bottom) / 2, 0.25);
      }
    }
    // steel railings on the upstands
    const mt = chunk.metal;
    for (const sd of [-1, 1]) {
      const lat = sd * (W / 2 - 0.22);
      const y0 = deckTop + 0.34;
      for (let x = -halfSpan + 0.3; x <= halfSpan - 0.3; x += 1.6) {
        const p = C.clone().addScaledVector(D, x).addScaledVector(L, lat);
        mt.tube(new THREE.Vector3(p.x, y0, p.z), new THREE.Vector3(p.x, y0 + 0.95, p.z), 0.03, 6);
      }
      for (const hy of [0.5, 0.95]) {
        const a = C.clone().addScaledVector(D, -halfSpan + 0.3).addScaledVector(L, lat); a.y = y0 + hy;
        const b = C.clone().addScaledVector(D, halfSpan - 0.3).addScaledVector(L, lat); b.y = y0 + hy;
        mt.tube(a, b, hy > 0.9 ? 0.035 : 0.022, 6);
      }
    }
    void railCol;
  }
}
