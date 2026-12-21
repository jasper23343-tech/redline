import * as THREE from 'three';
import { KERB_HEIGHT, KERB_WIDTH, type TrackData } from '../TrackData';
import { sOffsetFor } from './util';
import { paintDrawn } from './paintmap';

/** samples per chunk (~400 m): the unit of frustum / distance culling for everything trackside */
export const CHUNK_SAMPLES = 200;

/** verge rings per side; see ringE() for the lateral layout */
export const RINGS = 11;
/** how much each ring is pulled onto the terrain (ring 9 sits exactly on it, ring 10 is a buried skirt) */
const RING_BLEND = [0, 0, 0, 0, 0, 0, 0.18, 0.52, 0.84, 1, 1];
const VERGE_DROP = 0.04; // mirrors TrackData (grass falls away 4 % beyond the edge)
const PAVE_DROP = 0.015; // mirrors TrackData (paved run-off falls 1.5 %)

export interface Chunk {
  index: number;
  i0: number;            // first sample (inclusive)
  i1: number;            // last sample (inclusive, may equal n = lap seam)
  s0: number; s1: number;
  sOff: number;          // texture origin along s (multiple of S_PERIOD)
  center: THREE.Vector3;
  radius: number;
}

export interface SlowCorner { s: number; turnIn: number; vmin: number; drop: number; dir: 1 | -1 }

/**
 * Everything the trackside builders derive from TrackData, computed once:
 * speed profile (for rubber / braking zones / brake boards), concrete sides, verge rings, chunking.
 */
export class TrackModel {
  readonly n: number;
  readonly step: number;
  readonly length: number;
  readonly speed: Float32Array;   // m/s, quasi-steady lap speed profile
  readonly brake: Float32Array;   // 0..1 braking-zone intensity (skid marks)
  readonly rubber: Float32Array;  // 0..1 racing-line rubber build-up
  readonly curvS: Float32Array;   // smoothed signed curvature (+ = right turn)
  /** per sample: concrete bowl on the left (bit 0) / right (bit 1) */
  readonly concrete: Uint8Array;
  /** verge ring lateral offsets e (m beyond the asphalt edge) and heights, [k][side 0=left,1=right][ring] */
  readonly ringE: Float32Array;
  readonly ringY: Float32Array;
  readonly ringX: Float32Array;
  readonly ringZ: Float32Array;
  readonly chunks: Chunk[] = [];
  /** draw TrackData wall type 2 as red / yellow painted concrete (circuits.ts paintedWalls); off: as armco */
  paintedWalls = false;
  readonly slowCorners: SlowCorner[] = [];

  constructor(readonly track: TrackData, readonly terrain: ((x: number, z: number) => number) | null) {
    const T = track;
    this.n = T.n; this.step = T.step; this.length = T.length;
    const n = this.n;

    // ---- smoothed curvature
    this.curvS = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let k = -4; k <= 4; k++) acc += T.curv[(i + k + n) % n];
      this.curvS[i] = acc / 9;
    }

    // ---- quasi-steady speed profile: lateral-grip limit, then accel / brake passes around the loop
    const ds = this.step;
    const vmax = new Float32Array(n);
    for (let i = 0; i < n; i++) vmax[i] = Math.min(80, Math.sqrt(13.0 / Math.max(Math.abs(this.curvS[i]), 1e-5)));
    const vf = Float32Array.from(vmax);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        const p = (i - 1 + n) % n;
        const acc = 6.5 - vf[p] * 0.06; // drag-limited acceleration
        vf[i] = Math.min(vmax[i], Math.sqrt(vf[p] * vf[p] + 2 * Math.max(0.6, acc) * ds));
      }
    }
    const v = Float32Array.from(vf);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = n - 1; i >= 0; i--) {
        const q = (i + 1) % n;
        v[i] = Math.min(v[i], Math.sqrt(v[q] * v[q] + 2 * 10.5 * ds));
      }
    }
    this.speed = v;

    // ---- braking zones: where the brake pass cut the accel profile, strongest late in the zone
    const brakeRaw = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const cut = vf[i] - v[i];
      const decel = v[(i + 1) % n] < v[i] - 0.02 ? 1 : 0.25;
      brakeRaw[i] = smooth01((cut - 2) / 22) * decel;
    }
    this.brake = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let k = -6; k <= 6; k++) acc += brakeRaw[(i + k + n) % n];
      this.brake[i] = acc / 13;
    }
    this.rubber = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      this.rubber[i] = Math.min(1, 0.28 + 11 * Math.abs(this.curvS[i]) + 0.45 * this.brake[i]);
    }

    // ---- slowest corners (brake boards): deep local speed minima after a long fast run
    const cand: SlowCorner[] = [];
    const W = 25;
    for (let i = 0; i < n; i++) {
      let isMin = true;
      for (let k = 1; k <= W && isMin; k++) if (v[(i + k) % n] < v[i] || v[(i - k + n) % n] < v[i]) isMin = false;
      if (!isMin || v[i] > 32) continue;
      let peak = 0;
      for (let k = 1; k <= 200; k++) peak = Math.max(peak, v[(i - k + n) % n]);
      const drop = peak - v[i];
      if (drop < 16) continue;
      // turn-in: walk back until speed is clearly above the minimum
      let ti = i;
      for (let k = 1; k < 60; k++) { const j = (i - k + n) % n; ti = j; if (v[j] > v[i] + 0.25 * drop) break; }
      cand.push({ s: i * ds, turnIn: ti * ds, vmin: v[i], drop, dir: this.curvS[i] >= 0 ? 1 : -1 });
    }
    cand.sort((a, b) => b.drop - a.drop);
    for (const c of cand) {
      if (this.slowCorners.length >= 9) break;
      if (this.slowCorners.some((o) => Math.abs(wrapDiff(o.s - c.s, this.length)) < 600)) continue;
      this.slowCorners.push(c);
    }

    // ---- concrete bowl sides (mirrors TrackData.surfaceAt: |bowl| > 0.3, on the bowl's side)
    this.concrete = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const b = T.bowl[i];
      if (Math.abs(b) > 0.3) this.concrete[i] = b < 0 ? 1 : 2;
    }

    // ---- verge rings for every sample and side
    this.ringE = new Float32Array(n * 2 * RINGS);
    this.ringY = new Float32Array(n * 2 * RINGS);
    this.ringX = new Float32Array(n * 2 * RINGS);
    this.ringZ = new Float32Array(n * 2 * RINGS);
    const e = new Float32Array(RINGS);
    for (let k = 0; k < n; k++) {
      const s = k * ds;
      const hw = T.width[k] * 0.5;
      const rx = -T.tz[k], rz = T.tx[k];
      for (let si = 0; si < 2; si++) {
        const side = si === 0 ? -1 : 1;
        this.ringOffsets(k, side, e);
        for (let j = 0; j < RINGS; j++) {
          const o = (k * 2 + si) * RINGS + j;
          const t = side * (hw + e[j]);
          const x = T.x[k] + rx * t, z = T.z[k] + rz * t;
          this.ringE[o] = e[j];
          this.ringX[o] = x; this.ringZ[o] = z;
          this.ringY[o] = this.ringHeight(k, s, side, j, e[j], x, z);
        }
      }
    }

    // ---- chunks
    for (let c = 0, i0 = 0; i0 < n; c++, i0 += CHUNK_SAMPLES) {
      const i1 = Math.min(i0 + CHUNK_SAMPLES, n);
      const center = new THREE.Vector3();
      for (let k = i0; k <= i1; k++) { const m = k % n; center.x += T.x[m]; center.y += T.y[m]; center.z += T.z[m]; }
      center.multiplyScalar(1 / (i1 - i0 + 1));
      let radius = 0;
      for (let k = i0; k <= i1; k++) {
        const m = k % n;
        radius = Math.max(radius, Math.hypot(T.x[m] - center.x, T.y[m] - center.y, T.z[m] - center.z));
      }
      this.chunks.push({
        index: c, i0, i1, s0: i0 * ds, s1: i1 * ds, sOff: sOffsetFor(i0 * ds),
        center, radius: radius + 22,
      });
    }
  }

  /** sample s (k may be n at the lap seam) */
  sAt(k: number) { return k >= this.n ? this.length : k * this.step; }
  isBridgeK(k: number) { return this.track.bridge[((k % this.n) + this.n) % this.n] === 1; }
  /** kerb at sample k on one side (side 0: either side) */
  hasKerbK(k: number, side = 0) { return this.track.kerbAtK(k, side); }
  /** barrier type to draw at sample k on one side: 0 armco, 1 concrete wall, 2 painted wall (see paintedWalls) */
  wallType(k: number, side: number): number {
    if(this.track.clubOpening(this.sAt(k),side))return -1;
    const w = this.track.wallTypeAtK(k, side);
    return w === 2 && !this.paintedWalls ? 0 : w;
  }
  isWall(k: number, side: number) { return this.wallType(k, side) > 0; }
  /** concrete bowl on this side at sample k */
  concreteK(k: number, side: number) {
    const c = this.concrete[((k % this.n) + this.n) % this.n];
    return side < 0 ? (c & 1) !== 0 : (c & 2) !== 0;
  }
  chunkIndexOf(s: number) {
    const k = Math.floor(this.track.wrap(s) / this.step);
    return Math.min(this.chunks.length - 1, Math.floor(k / CHUNK_SAMPLES));
  }
  /** 0..1 verge wear at sample k on one side: the outside of corners, where cars run wide */
  wear(k: number, side: number) {
    const c = this.curvS[((k % this.n) + this.n) % this.n];
    const outside = Math.sign(c) === -side ? 1 : 0.25;
    return Math.min(1, Math.max(0, (Math.abs(c) - 0.008) * 45)) * outside;
  }
  /**
   * The grass parts of [z0, z1] (e beyond the edge) at sample k on one side: paved run-off and the gravel trap
   * cut out with a margin (checked at both ends of the sample step, so jittered placements stay clear).
   */
  grassSpans(k: number, side: number, z0: number, z1: number, margin = 0.3): [number, number][] {
    const T = this.track;
    if (T.paint) return this.paintGrassSpans(k, side, z0, z1, margin);
    const pave = Math.max(T.paveAtK(k, side), T.paveAtK(k + 1, side));
    const ga = T.gravelAtK(k, side, _g0), gb = T.gravelAtK(k + 1, side, _g1);
    if (pave > 0) z0 = Math.max(z0, pave + margin);
    const spans: [number, number][] = [];
    const g0 = Math.min(ga[1] > ga[0] ? ga[0] : Infinity, gb[1] > gb[0] ? gb[0] : Infinity);
    const g1 = Math.max(ga[1] > ga[0] ? ga[1] : -Infinity, gb[1] > gb[0] ? gb[1] : -Infinity);
    if (g1 > g0) {
      if (g0 - margin > z0) spans.push([z0, Math.min(z1, g0 - margin)]);
      if (g1 + margin < z1) spans.push([Math.max(z0, g1 + margin), z1]);
    } else spans.push([z0, z1]);
    return spans.filter(([a, b]) => b > a);
  }
  /** grassSpans from the paint map: grass wherever no texel of the step [k, k + 1] draws run-off / paint / gravel */
  private paintGrassSpans(k: number, side: number, z0: number, z1: number, margin: number): [number, number][] {
    const T = this.track, P = T.paint!, M = P.meta;
    const sA = this.sAt(k), sB = sA + this.step;
    const c0 = Math.floor(T.wrap(sA) / M.ds), c1 = c0 + Math.ceil((sB - sA) / M.ds);
    const hw = Math.min(T.halfWidth(sA), T.halfWidth(sB)), hw2 = Math.max(T.halfWidth(sA), T.halfWidth(sB));
    const spans: [number, number][] = [];
    let open = -1, lastFree = 0;
    const de = M.de;
    for (let e = z0; e <= z1 + 1e-6; e += de) {
      let blocked = false;
      // rows covering e at both ends' half widths
      const rA = Math.round((side * (hw + e) + M.E) / de), rB = Math.round((side * (hw2 + e) + M.E) / de);
      for (let c = c0; c <= c1 && !blocked; c++) {
        for (let r = Math.min(rA, rB); r <= Math.max(rA, rB); r++) {
          const i = P.index(c, r);
          if (i >= 0 && paintDrawn(P.data[i])) { blocked = true; break; }
        }
      }
      if (!blocked) { if (open < 0) open = e; lastFree = e; }
      else if (open >= 0) { spans.push([open, lastFree]); open = -1; }
    }
    if (open >= 0) spans.push([open, Math.min(z1, lastFree + de)]);
    // shrink by the margin (the texel half-width is already outside), except at the ends of the asked range
    return spans
      .map(([a, b]): [number, number] => [a > z0 + 1e-6 ? a + margin : a, b < z1 - de ? b - margin : z1])
      .filter(([a, b]) => b > a);
  }
  /** barrier lateral offset ignoring the bridge override (the verge-side barrier line) */
  vergeBarrier(s: number, side = 0) { return this.track.halfWidth(s) + this.track.vergeWidth(s, side); }

  /** lateral ring layout (e = meters beyond the asphalt edge) */
  ringOffsets(k: number, side: number, out: Float32Array) {
    const T = this.track;
    const eB = T.vergeAtK(k, side);
    const e0 = Math.max(this.concreteK(k, side) ? 1.5 : 0, T.apronAtK(k, side));
    const e2 = Math.max(e0 + 0.7, KERB_WIDTH + 0.02);
    const eBf = eB - 0.35;
    out[0] = e0;                 // asphalt / concrete edge
    out[1] = e0 + 0.3;           // worn dirt strip (under a kerb when there is one)
    out[2] = e2;                 // just past the kerb
    out[3] = (e2 + eBf) * 0.5;   // mid verge
    // paved run-off: surfaceHeight breaks from 1.5 % to 4 % at e = pave, so a ring sits exactly on the break
    const pave = T.paveAtK(k, side);
    if (pave > e2 + 0.05 && pave < eBf - 0.05 && T.apronAtK(k, side) <= 0) out[3] = pave;
    out[4] = eBf;                // in front of the armco
    out[5] = eB + 0.3;           // behind the armco posts
    out[6] = eB + 1.6;           // blending onto the terrain ...
    out[7] = eB + 3.2;
    out[8] = eB + 4.6;
    out[9] = eB + 6.0;           // exactly on the terrain
    out[10] = eB + 6.8;          // buried skirt (hides terrain-mesh triangulation gaps)
  }

  private ringHeight(k: number, s: number, side: number, j: number, e: number, x: number, z: number) {
    const T = this.track;
    // same half width the road ribbon and surfaceHeight use, so ring 0 is bit-identical to the asphalt edge
    const hw = T.halfWidth(s);
    let y = T.surfaceHeight(s, side * (hw + e));
    // under a kerb the grass continues at verge level (the kerb mesh sits on top)
    if (e > 0 && e < KERB_WIDTH && T.kerbAtK(k, side) && !this.concreteK(k, side)) {
      y -= KERB_HEIGHT * Math.min(1, e / 0.15 + 0.4) + (T.paveAtK(k, side) > 0 ? PAVE_DROP : VERGE_DROP) * e + 0.012;
    }
    const w = RING_BLEND[j];
    if (this.terrain && j >= 5) {
      const th = this.terrain(x, z);
      if (j === RINGS - 1) y = th - 0.6;                 // buried skirt
      else if (j === RINGS - 2) y = th;                  // exactly on the terrain
      // behind the armco (outside the drivable surface): blend toward the terrain, never below it
      else y = Math.max(y + (th - y) * w, th + 0.03);
    }
    return y;
  }

  ringIndex(k: number, side: number, j: number) {
    return ((((k % this.n) + this.n) % this.n) * 2 + (side < 0 ? 0 : 1)) * RINGS + j;
  }

  /**
   * Ground height anywhere near the track: the road surface inside the asphalt / concrete, the verge
   * mesh out to the terrain ring, the terrain beyond. Matches the meshes to within a couple of cm.
   */
  groundHeight(s: number, t: number): number {
    const T = this.track;
    s = T.wrap(s);
    const u = s / this.step;
    const k = Math.floor(u) % this.n, f = u - Math.floor(u);
    const side = t < 0 ? -1 : 1;
    const hw = T.halfWidth(s);
    const e = Math.abs(t) - hw;
    const ya = this.ringLookup(k, side, e), yb = this.ringLookup(k + 1, side, e);
    if (ya === null || yb === null) {
      if (e > 0 && this.terrain) {
        const p = T.worldPoint(s, t, _p);
        if (e > T.vergeWidth(s, side) + 6) return this.terrain(p.x, p.z);
      }
      return T.surfaceHeight(s, t);
    }
    return ya + (yb - ya) * f;
  }

  /** verge-mesh height at sample k (no lap seam wrap needed), e beyond the edge; null outside rings 0..RINGS-2 */
  ringLookup(k: number, side: number, e: number): number | null {
    const base = this.ringIndex(k, side, 0);
    const E = this.ringE, Y = this.ringY;
    if (e < E[base]) return null;
    for (let j = 0; j < RINGS - 2; j++) {
      const e0 = E[base + j], e1 = E[base + j + 1];
      if (e <= e1) {
        const f = (e - e0) / Math.max(1e-4, e1 - e0);
        return Y[base + j] + (Y[base + j + 1] - Y[base + j]) * f;
      }
    }
    return null;
  }
}

const _p = new THREE.Vector3();
const _g0: [number, number] = [0, 0], _g1: [number, number] = [0, 0];

function smooth01(x: number) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
export function wrapDiff(d: number, L: number) { d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; }
