import * as THREE from 'three';

/**
 * Circuit centerline + cross-section model (one per track.json). Single source of truth for the road surface:
 * the road meshes (world/track) and the vehicle physics (car/) both sample it, so what you see is what you drive on.
 *
 * Coordinates: x = east, y = up, z = south (meters). s = distance along the lap from the start line (0..length).
 * t = signed lateral offset from the centerline, + is the RIGHT-hand side in the driving direction.
 */
export interface Section { name: string; s0: number; s1: number }
export interface OverBridge { s: number; angle: number; width: number; kind: string; name: string }
export type Surface = 'asphalt' | 'kerb' | 'concrete' | 'verge';

export interface Frame {
  pos: THREE.Vector3;    // centerline point on the road surface
  tan: THREE.Vector3;    // unit 3D tangent (includes grade)
  right: THREE.Vector3;  // unit HORIZONTAL right vector (y = 0)
  up: THREE.Vector3;     // unit up, perpendicular to tan and right
}

interface TrackJSON {
  name: string; length: number; step: number; n: number;
  x: number[]; y: number[]; z: number[]; width: number[]; bank: number[]; bowl: number[]; verge: number[];
  kerb: number[]; curv: number[]; bridge: number[]; line: number[];
  sections: Section[]; overBridges: OverBridge[]; trackBridges: [number, number][];
  /** the circuit's own pit lane, from its OSM way (tools/build_world.py) */
  pit?: PitLane;
}

const CROWN = 0.015;        // 1.5 % crown on the asphalt
const VERGE_DROP = 0.04;    // grass falls away 4 % beyond the edge
const BOWL_SLOPE = 0.24;    // Karussell concrete dish slope at bowl = 1
export const KERB_WIDTH = 1.1;
export const KERB_HEIGHT = 0.03;
const PIT_FALL = 0.01;      // pit lane drains 1 % away from the circuit

/**
 * An enterable pit lane: an asphalt apron that widens off one edge of the circuit, a pit wall between it and
 * the racing surface, garages along the outside. Distances along it are circuit s (negative = before the line).
 */
export interface PitLane {
  side: 1 | -1;
  s0: number;              // the apron starts to widen
  s1: number;              // full width, speed limit line
  s2: number;              // end of the speed limit, the apron starts to narrow
  s3: number;              // back to the circuit edge
  width: number;           // full apron width beyond the asphalt edge
  wall: [number, number];  // pit wall, metres beyond the asphalt edge
  box: number;             // s of the player's pit box
  limit: number;           // m/s
}
/** The Nordschleife has no pits of its own (races use the GP circuit's); this is a compact lane on the T13 straight,
 * between the end of the Hohenrain kerbs and the bridge at +70 m */
export const PIT_T13: PitLane = { side: -1, s0: -74, s1: -40, s2: 36, s3: 66, width: 10, wall: [0.7, 1.25], box: -4.25, limit: 60 / 3.6 };
const smoother = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };

export class TrackData {
  readonly name: string;
  readonly length: number;
  readonly step: number;
  readonly n: number;
  readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array;
  readonly width: Float32Array; readonly bank: Float32Array; readonly bowl: Float32Array; readonly verge: Float32Array;
  readonly kerb: Uint8Array; readonly curv: Float32Array; readonly bridge: Uint8Array; readonly line: Float32Array;
  /** horizontal unit tangent per sample */
  readonly tx: Float32Array; readonly tz: Float32Array;
  readonly sections: Section[];
  readonly overBridges: OverBridge[];
  readonly trackBridges: [number, number][];
  readonly pit: PitLane | null;
  /** pit apron width beyond the asphalt edge per sample, on the pit side */
  private readonly apronK: Float32Array;

  static async load(base: string): Promise<TrackData> {
    const res = await fetch(base + 'track.json');
    if (!res.ok) throw new Error('track.json ' + res.status);
    return new TrackData(await res.json());
  }

  constructor(j: TrackJSON) {
    this.name = j.name; this.length = j.length; this.step = j.step; this.n = j.n;
    const f = (a: number[]) => Float32Array.from(a);
    this.x = f(j.x); this.y = f(j.y); this.z = f(j.z); this.width = f(j.width); this.bank = f(j.bank);
    this.bowl = f(j.bowl); this.verge = f(j.verge); this.curv = f(j.curv); this.line = f(j.line);
    this.kerb = Uint8Array.from(j.kerb); this.bridge = Uint8Array.from(j.bridge);
    this.sections = j.sections; this.overBridges = j.overBridges; this.trackBridges = j.trackBridges;
    const n = this.n;
    this.tx = new Float32Array(n); this.tz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = (i - 1 + n) % n, b = (i + 1) % n;
      const dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a];
      const l = Math.hypot(dx, dz) || 1;
      this.tx[i] = dx / l; this.tz[i] = dz / l;
    }
    this.pit = j.pit ?? (j.name.toLowerCase().includes('nordschleife') ? PIT_T13 : null);
    this.apronK = new Float32Array(n);
    if (this.pit) for (let i = 0; i < n; i++) this.apronK[i] = this.pitApronAt(i * this.step);
  }

  /** metres along the pit lane from where it leaves the circuit, or -1 outside it */
  pitU(s: number): number {
    const P = this.pit;
    if (!P) return -1;
    const u = this.wrap(s - P.s0);
    return u <= P.s3 - P.s0 ? u : -1;
  }
  private pitApronAt(s: number): number {
    const P = this.pit!, u = this.pitU(s);
    if (u < 0) return 0;
    return P.width * Math.min(smoother(u / (P.s1 - P.s0)), 1 - smoother((u - (P.s2 - P.s0)) / (P.s3 - P.s2)));
  }
  /** pit apron width (asphalt beyond the edge) on one side; 0 off the pit side */
  apron(s: number, side: number): number {
    if (!this.pit || Math.sign(side) !== this.pit.side) return 0;
    return this.lerpArr(this.apronK, s);
  }
  apronAtK(k: number, side: number): number {
    return this.pit && Math.sign(side) === this.pit.side ? this.apronK[((k % this.n) + this.n) % this.n] : 0;
  }
  /** verge width on one side at sample k: past the pit apron there is still a strip before the barrier */
  vergeAtK(k: number, side: number): number {
    const m = ((k % this.n) + this.n) % this.n;
    const a = this.apronAtK(m, side);
    return a > 0 ? Math.max(this.verge[m], a + 0.6) : this.verge[m];
  }
  /** is there pit wall at s (circuit s)? */
  pitWallAt(s: number): boolean {
    const P = this.pit, u = this.pitU(s);
    return !!P && u >= P.s1 - P.s0 - 8 && u <= P.s2 - P.s0 + 8;
  }
  /** speed the pit limiter allows at (s, t): Infinity unless the car is in the pit lane, eased in before the line */
  pitSpeedCap(s: number, t: number): number {
    const P = this.pit, u = this.pitU(s);
    if (!P || u < 0 || Math.sign(t) !== P.side) return Infinity;
    const e = Math.abs(t) - this.halfWidth(s);
    if (e < P.wall[0] || u > P.s2 - P.s0) return Infinity;
    const toLine = P.s1 - P.s0 - u;
    return toLine > 0 ? Math.sqrt(P.limit * P.limit + 2 * 7 * toLine) : P.limit;
  }

  /** wrap s into [0, length) */
  wrap(s: number): number { const L = this.length; return ((s % L) + L) % L; }

  /** sample index + fraction for s */
  private idx(s: number): [number, number, number] {
    const u = this.wrap(s) / this.step;
    const i = Math.floor(u) % this.n;
    return [i, (i + 1) % this.n, u - Math.floor(u)];
  }
  private lerpArr(a: Float32Array, s: number): number {
    const [i, j, f] = this.idx(s);
    return a[i] + (a[j] - a[i]) * f;
  }

  centerY(s: number) { return this.lerpArr(this.y, s); }
  halfWidth(s: number) { return this.lerpArr(this.width, s) * 0.5; }
  bankDeg(s: number) { return this.lerpArr(this.bank, s); }
  vergeWidth(s: number, side = 0) {
    const v = this.lerpArr(this.verge, s);
    const a = side ? this.apron(s, side) : 0;
    return a > 0 ? Math.max(v, a + 0.6) : v;
  }
  curvature(s: number) { return this.lerpArr(this.curv, s); }
  /** racing line lateral offset (m, + right) */
  racingLine(s: number) { return this.lerpArr(this.line, s); }
  isBridge(s: number) { return this.bridge[this.idx(s)[0]] === 1; }
  hasKerb(s: number) { const [i, j, f] = this.idx(s); return (f < 0.5 ? this.kerb[i] : this.kerb[j]) === 1; }

  /** horizontal centerline point (y = centerline height) */
  centerAt(s: number, out = new THREE.Vector3()): THREE.Vector3 {
    const [i, j, f] = this.idx(s);
    return out.set(
      this.x[i] + (this.x[j] - this.x[i]) * f,
      this.y[i] + (this.y[j] - this.y[i]) * f,
      this.z[i] + (this.z[j] - this.z[i]) * f,
    );
  }

  /** unit horizontal right vector at s */
  rightAt(s: number, out = new THREE.Vector3()): THREE.Vector3 {
    const [i, j, f] = this.idx(s);
    const tx = this.tx[i] + (this.tx[j] - this.tx[i]) * f;
    const tz = this.tz[i] + (this.tz[j] - this.tz[i]) * f;
    const l = Math.hypot(tx, tz) || 1;
    // right = travel x up = (-tz, 0, tx)
    return out.set(-tz / l, 0, tx / l);
  }

  /** full road frame at s */
  frameAt(s: number, out?: Frame): Frame {
    const fr = out ?? { pos: new THREE.Vector3(), tan: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3() };
    this.centerAt(s, fr.pos);
    fr.pos.y = this.surfaceHeight(s, 0);
    this.rightAt(s, fr.right);
    const a = this.centerAt(s - 1, _v1), b = this.centerAt(s + 1, _v2);
    a.y = this.surfaceHeight(s - 1, 0); b.y = this.surfaceHeight(s + 1, 0);
    fr.tan.subVectors(b, a).normalize();
    fr.up.crossVectors(fr.right, fr.tan).normalize();
    return fr;
  }

  /**
   * Surface height of the road cross-section at (s, t). Valid from the centerline out to the barrier
   * (and a few meters beyond, where the verge mesh meets the terrain).
   */
  surfaceHeight(s: number, t: number): number {
    const [i, j, f] = this.idx(s);
    const L = (a: Float32Array) => a[i] + (a[j] - a[i]) * f;
    const hw = L(this.width) * 0.5;
    const yc = L(this.y);
    const bank = L(this.bank) * (Math.PI / 180);
    const at = Math.abs(t);
    let y = yc - Math.tan(bank) * t - CROWN * Math.min(at, hw);
    const bowl = L(this.bowl);
    if (bowl !== 0 && Math.sign(t) === Math.sign(bowl)) {
      const u = Math.max(0, Math.min(at, hw + 1.5) - hw * 0.15);
      y -= Math.abs(bowl) * BOWL_SLOPE * u;
    }
    let e = at - hw;
    const ap = this.pit && e > 0 ? this.apron(s, t) : 0;
    if (ap > 0) {
      y -= PIT_FALL * Math.min(e, ap);
      e -= ap;
      if (e > 0) y -= VERGE_DROP * Math.min(e, L(this.verge) + 4);
    } else if (e > 0) {
      const kerb = (f < 0.5 ? this.kerb[i] : this.kerb[j]) === 1;
      if (kerb && e < KERB_WIDTH) y += KERB_HEIGHT * Math.min(1, e / 0.15 + 0.4);
      else y -= VERGE_DROP * Math.min(e, L(this.verge) + 4);
    }
    return y;
  }

  /** surface type at (s, t) */
  surfaceAt(s: number, t: number): Surface {
    const hw = this.halfWidth(s);
    const at = Math.abs(t);
    const bowl = this.lerpArr(this.bowl, s);
    if (bowl !== 0 && Math.abs(bowl) > 0.3 && Math.sign(t) === Math.sign(bowl) && at > hw * 0.15 && at < hw + 1.5) return 'concrete';
    if (at <= hw || (this.pit && at - hw <= this.apron(s, t))) return 'asphalt';
    if (this.hasKerb(s) && at - hw < KERB_WIDTH) return 'kerb';
    return 'verge';
  }

  /** lateral distance from the centerline to the barrier face on one side (always positive) */
  barrierOffset(s: number, side: number = 1): number {
    if (this.isBridge(s)) return this.halfWidth(s) + 0.9;
    return this.halfWidth(s) + this.vergeWidth(s, side);
  }

  /** world point on the surface at (s, t) */
  worldPoint(s: number, t: number, out = new THREE.Vector3()): THREE.Vector3 {
    this.centerAt(s, out);
    this.rightAt(s, _v3);
    out.x += _v3.x * t; out.z += _v3.z * t;
    out.y = this.surfaceHeight(s, t);
    return out;
  }

  /**
   * Project a horizontal position onto the centerline. hint = last sample index (keeps it O(1) while driving).
   * Returns s (wrapped), t (signed lateral) and the sample index to use as the next hint.
   */
  project(x: number, z: number, hint = -1, out: { s: number; t: number; i: number } = { s: 0, t: 0, i: 0 }) {
    const n = this.n;
    let i = hint;
    if (i < 0 || i >= n) {
      let best = 1e18;
      for (let k = 0; k < n; k += 4) {
        const d = (this.x[k] - x) ** 2 + (this.z[k] - z) ** 2;
        if (d < best) { best = d; i = k; }
      }
    }
    let f = 0;
    for (let it = 0; it < 200; it++) {
      const j = (i + 1) % n;
      const ex = this.x[j] - this.x[i], ez = this.z[j] - this.z[i];
      const len2 = ex * ex + ez * ez || 1;
      f = ((x - this.x[i]) * ex + (z - this.z[i]) * ez) / len2;
      if (f < 0) { i = (i - 1 + n) % n; continue; }
      if (f > 1) { i = j; continue; }
      break;
    }
    f = Math.min(1, Math.max(0, f));
    const s = (i + f) * this.step;
    this.centerAt(s, _v1); this.rightAt(s, _v2);
    out.s = this.wrap(s);
    out.t = (x - _v1.x) * _v2.x + (z - _v1.z) * _v2.z;
    out.i = i;
    return out;
  }

  sectionAt(s: number): string {
    s = this.wrap(s);
    for (const sec of this.sections) {
      if (sec.s0 <= sec.s1 ? s >= sec.s0 && s < sec.s1 : s >= sec.s0 || s < sec.s1) return sec.name;
    }
    return '';
  }
}

const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
