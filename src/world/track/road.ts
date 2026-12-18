import * as THREE from 'three';
import type { Chunk, TrackModel } from './model';

/**
 * Asphalt ribbon for one chunk: one cross-section per track sample, 13 lateral vertices across the road
 * (vertex at the crown and at the bowl kink, |t| = 0.15 hw), plus 2 per side out to hw + 1.5 m in chunks
 * that contain the Karussell concrete bowl. Every height comes from TrackData.surfaceHeight.
 */
const ROAD_F = [-1, -0.85, -0.7, -0.5, -0.3, -0.15, 0, 0.15, 0.3, 0.5, 0.7, 0.85, 1];
const BOWL_EXT = [0.75, 1.5];

const _p = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const _dT = new THREE.Vector3(), _dS = new THREE.Vector3(), _n = new THREE.Vector3();

export function buildRoadGeometry(model: TrackModel, c: Chunk): THREE.BufferGeometry {
  const T = model.track;
  let ext = false;
  for (let k = c.i0; k <= c.i1 && !ext; k++) if (model.concrete[k % model.n]) ext = true;
  // column layout: fractions of hw, plus (side, meters beyond the edge) extension columns
  type Col = { f: number; extSide: number; e: number };
  const cols: Col[] = [];
  if (ext) for (let j = BOWL_EXT.length - 1; j >= 0; j--) cols.push({ f: -1, extSide: -1, e: BOWL_EXT[j] });
  for (const f of ROAD_F) cols.push({ f, extSide: 0, e: 0 });
  if (ext) for (const e of BOWL_EXT) cols.push({ f: 1, extSide: 1, e });
  const C = cols.length;
  const rows = c.i1 - c.i0 + 1;
  const N = rows * C;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), tan = new Float32Array(N * 4);
  const uv = new Float32Array(N * 2), aT = new Float32Array(N * 4), aT2 = new Float32Array(N * 2);

  let v = 0;
  for (let r = 0; r < rows; r++) {
    const k = c.i0 + r;
    const m = k % model.n;
    const s = model.sAt(k);
    const hw = T.halfWidth(s);
    const cL = model.concreteK(k, -1), cR = model.concreteK(k, 1);
    const tMin = -(hw + (cL ? 1.5 : 0)), tMax = hw + (cR ? 1.5 : 0);
    const line = T.racingLine(s);
    for (let j = 0; j < C; j++) {
      const col = cols[j];
      let t: number;
      if (col.extSide === 0) t = col.f * hw;
      else {
        const on = col.extSide < 0 ? cL : cR;
        t = col.extSide * (hw + (on ? col.e : 0));
      }
      T.worldPoint(s, t, _p);
      // analytic-ish normal from the surface: lateral derivative kept inside this cross-section's extent
      const h = 0.2;
      const ta = Math.max(tMin, t - h), tb = Math.min(tMax, t + h);
      T.worldPoint(s, ta, _a); T.worldPoint(s, tb, _b);
      _dT.subVectors(_b, _a);
      if (_dT.lengthSq() < 1e-8) _dT.set(-T.tz[m], 0, T.tx[m]);
      T.worldPoint(s - 1, t, _a); T.worldPoint(s + 1, t, _b);
      _dS.subVectors(_b, _a);
      _n.crossVectors(_dT, _dS).normalize();
      if (_n.y < 0) _n.negate();
      _dT.normalize();

      pos[v * 3] = _p.x; pos[v * 3 + 1] = _p.y; pos[v * 3 + 2] = _p.z;
      nor[v * 3] = _n.x; nor[v * 3 + 1] = _n.y; nor[v * 3 + 2] = _n.z;
      // tangent = +t direction (u axis), bitangent = n x tangent = +s (w = +1)
      tan[v * 4] = _dT.x; tan[v * 4 + 1] = _dT.y; tan[v * 4 + 2] = _dT.z; tan[v * 4 + 3] = 1;
      uv[v * 2] = t; uv[v * 2 + 1] = s - c.sOff;
      aT[v * 4] = s; aT[v * 4 + 1] = hw; aT[v * 4 + 2] = line; aT[v * 4 + 3] = model.rubber[m];
      aT2[v * 2] = T.bowl[m]; aT2[v * 2 + 1] = model.brake[m];
      v++;
    }
  }

  const idx: number[] = [];
  for (let r = 0; r < rows - 1; r++) {
    for (let j = 0; j < C - 1; j++) {
      const a = r * C + j, b = a + 1, cc = a + C + 1, d = a + C;
      // skip collapsed extension columns (zero-width quads)
      const pa = a * 3, pb = b * 3, pd = d * 3, pc = cc * 3;
      const w0 = Math.hypot(pos[pb] - pos[pa], pos[pb + 2] - pos[pa + 2]);
      const w1 = Math.hypot(pos[pc] - pos[pd], pos[pc + 2] - pos[pd + 2]);
      if (w0 < 1e-4 && w1 < 1e-4) continue;
      // t increases with j (to the right), s with r: (a, b, c) is CCW seen from above
      idx.push(a, b, cc, a, cc, d);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aTrack', new THREE.BufferAttribute(aT, 4));
  g.setAttribute('aTrack2', new THREE.BufferAttribute(aT2, 2));
  g.setIndex(N > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}
