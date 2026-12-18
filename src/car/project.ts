import type { TrackData } from '../world/TrackData';

export interface Projection { s: number; t: number; i: number }

/**
 * Projection of a horizontal position onto the track, the exact inverse of TrackData.worldPoint:
 * finds s where (P - C(s)) . T(s) = 0 with C and T linearly interpolated between samples, so adjacent
 * segments agree at the vertices (no gap on the outside of a bend, no double cover on the inside).
 *
 * TrackData.project walks per-segment chord projections; for a point in the gap outside a vertex its
 * walk oscillates and can return s one sample (2 m) off, which is a 35 cm step on a 17 % grade under a
 * wheel. The car uses this one instead. `hint` = previous result's i (O(1) while driving).
 */
export function projectTrack(tr: TrackData, x: number, z: number, hint: number, out: Projection): Projection {
  const n = tr.n, X = tr.x, Z = tr.z, TX = tr.tx, TZ = tr.tz;
  let i = hint;
  if (i < 0 || i >= n) {
    let best = 1e30;
    for (let k = 0; k < n; k += 4) {
      const dx = X[k] - x, dz = Z[k] - z;
      const d = dx * dx + dz * dz;
      if (d < best) { best = d; i = k; }
    }
    // refine around the coarse hit
    const c = i;
    for (let k = c - 4; k <= c + 4; k++) {
      const kk = (k + n) % n;
      const dx = X[kk] - x, dz = Z[kk] - z;
      const d = dx * dx + dz * dz;
      if (d < best) { best = d; i = kk; }
    }
  }
  let f = 0;
  for (let it = 0; it < 400; it++) {
    const j = i + 1 === n ? 0 : i + 1;
    const ex = X[j] - X[i], ez = Z[j] - Z[i];
    const px = x - X[i], pz = z - Z[i];
    const ti = TX[i], tk = TZ[i];
    const dtx = TX[j] - ti, dtz = TZ[j] - tk;
    // g(f) = (P - C(f)) . T(f) = c0 + c1 f + c2 f^2
    const c0 = px * ti + pz * tk;
    const c1 = px * dtx + pz * dtz - ex * ti - ez * tk;
    const c2 = -(ex * dtx + ez * dtz);
    if (c0 < 0) { i = i === 0 ? n - 1 : i - 1; continue; }
    const g1 = c0 + c1 + c2;
    if (g1 > 0) { i = j; continue; }
    // root in [0, 1]: secant then Newton
    f = c0 / (c0 - g1 || 1);
    for (let k = 0; k < 2; k++) {
      const g = c0 + f * (c1 + c2 * f), dg = c1 + 2 * c2 * f;
      if (Math.abs(dg) > 1e-9) f -= g / dg;
    }
    if (f < 0) f = 0; else if (f > 1) f = 1;
    break;
  }
  const j = i + 1 === n ? 0 : i + 1;
  const cx = X[i] + (X[j] - X[i]) * f, cz = Z[i] + (Z[j] - Z[i]) * f;
  let tx = TX[i] + (TX[j] - TX[i]) * f, tz = TZ[i] + (TZ[j] - TZ[i]) * f;
  const l = Math.hypot(tx, tz) || 1;
  tx /= l; tz /= l;
  // right = (-tz, 0, tx), same as TrackData.rightAt
  out.s = tr.wrap((i + f) * tr.step);
  out.t = (x - cx) * -tz + (z - cz) * tx;
  out.i = i;
  return out;
}
