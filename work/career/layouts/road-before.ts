import * as T from 'three';
import { courses, profile, streets, trace } from './layouts';

export type Data = { length: number; points: number[][] };
export const wrap = (v: number, L: number) => ((v % L) + L) % L;
const G = 9.81;

/** What a category's car can do. Lateral and braking limits are m/s^2, `a + b v^2` up to a cap. */
export type Spec = {
  lat: [number, number, number];
  brake: [number, number, number];
  /** traction-limited acceleration */
  drive: number;
  /** engine power per kilogram, W/kg */
  power: number;
  /** aerodynamic drag, 1/m */
  drag: number;
  length: number;
  width: number;
  wheelbase: number;
};
const spec = (
  lat: Spec['lat'], brake: Spec['brake'], drive: number, power: number, top: number,
  length: number, width: number, wheelbase: number,
): Spec => ({ lat, brake, drive, power, drag: (power / top - 0.15) / (top * top), length, width, wheelbase });
export const specs: Spec[] = [
  spec([18.5, 0, 19], [11.5, 0, 12], 6.6, 178, 37, 1.95, 1.36, 1.05),
  spec([15, 0.0021, 26], [13, 0.0019, 24], 7.4, 235, 68, 4.7, 1.8, 2.75),
  spec([16.5, 0.0042, 36], [15.5, 0.0038, 36], 9.4, 430, 82, 4.95, 1.9, 2.88),
  spec([17, 0.005, 42], [17, 0.0045, 43], 10.8, 590, 90, 5.2, 1.9, 3.13),
  spec([18.5, 0.0057, 50], [19.5, 0.0054, 52], 12.4, 760, 89, 5.3, 1.9, 3.4),
];
export const limit = (k: [number, number, number], v: number) => Math.min(k[2], k[0] + k[1] * v * v);

export type Zone = { from: number; length: number };
export type Bend = { s: number; dir: number; speed: number; entry: number };

export class Road {
  path: T.Vector3[] = [];
  yaw: number[] = [];
  /** curvature of the centreline, positive to the right */
  curve: number[] = [];
  /** slope along the lap and its rate of change (crests negative) */
  grade: number[] = [];
  crest: number[] = [];
  /** barrier distance from the centreline, left and right */
  wall: [Float32Array, Float32Array];
  /** racing line: offset from the centreline and its curvature */
  line: Float32Array;
  lineCurve: Float32Array;
  n: number;
  L: number;
  step: number;
  w: number;
  kart: boolean;
  street: boolean;
  trap: 0 | 1 | 2;
  /** pit lane beside the start straight, metres before and after the line */
  pitIn: number;
  pitOut: number;

  constructor(public id: string, routes: Record<string, Data>) {
    const course = courses[id] ?? { climb: [[0, 0], [0.5, 2]] };
    this.kart = !!course.corners;
    this.street = streets.has(id);
    this.w = course.width ?? (this.kart ? 4 : 6.2);
    this.trap = course.trap ?? 0;
    const drawn = course.corners ? trace(course.corners, 1) : routes[id].points;
    const pts = drawn
      .map(([x, z]) => new T.Vector3(x, 0, z))
      .filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > 0.2);
    if (pts[0].distanceTo(pts[pts.length - 1]) < 0.2) pts.pop();
    const spline = this.kart ? null : new T.CatmullRomCurve3(pts, true, 'centripetal');
    const lengths = (a: T.Vector3[]) => a.reduce((sum, p, i) => sum + p.distanceTo(a[(i + 1) % a.length]), 0);
    if (spline) spline.arcLengthDivisions = 4000;
    const raw = spline ? spline.getLength() : lengths(pts);
    this.L = spline ? routes[id].length : raw;
    this.n = Math.round(this.L / (this.kart ? 1.5 : 3));
    let path: T.Vector3[] = [];
    if (spline) for (let i = 0; i < this.n; i++) path.push(spline.getPointAt(i / this.n).multiplyScalar(this.L / raw));
    else path = resample(pts, this.n);
    // short transition curves into and out of each arc
    for (let k = 0; k < (this.kart ? 6 : 4); k++)
      path = path.map((p, i, a) =>
        p.clone().multiplyScalar(0.5).addScaledVector(a[wrap(i - 1, this.n)], 0.25).addScaledVector(a[(i + 1) % this.n], 0.25),
      );
    path = resample(path, this.n);
    if (this.street) path = resample(this.part(path), this.n);
    this.L = lengths(path);
    this.step = this.L / this.n;
    this.path = path;
    const n = this.n;
    for (let i = 0; i < n; i++) {
      const d = path[(i + 1) % n].clone().sub(path[wrap(i - 1, n)]);
      this.yaw.push(Math.atan2(d.z, d.x));
    }
    const reach = this.kart ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const d = this.yaw[(i + reach) % n] - this.yaw[wrap(i - reach, n)];
      this.curve.push(Math.atan2(Math.sin(d), Math.cos(d)) / (2 * reach * this.step));
    }
    this.pitIn = this.kart ? 58 : Math.min(150, this.straightBack() - 15);
    this.pitOut = this.kart ? 44 : Math.min(120, this.straightAhead() - 25);
    this.elevate(course.climb);
    this.wall = this.barriers(course.runoff ?? (this.kart ? 7 : 14));
    this.line = this.optimise();
    this.lineCurve = this.curvatureOf(this.line);
  }

  /** Streets that double back beside themselves on a hillside: ease the two levels apart to fit a wall between them. */
  private part(path: T.Vector3[]) {
    const n = path.length, need = 2 * (this.w + 1.5) + 2.6, apart = Math.round(90 / (this.L / n));
    for (let round = 0; round < 14; round++) {
      let mx = new Float64Array(n), mz = new Float64Array(n), any = false;
      for (let i = 0; i < n; i++) for (let k = apart; k <= n - apart; k++) {
        const p = path[i], q = path[(i + k) % n], dx = p.x - q.x, dz = p.z - q.z;
        if (dx > need || dx < -need || dz > need || dz < -need) continue;
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d >= need || d < 0.01) continue;
        const push = ((need - d) * 0.5) / d;
        if (d * push > Math.hypot(mx[i], mz[i])) { mx[i] = dx * push; mz[i] = dz * push; any = true; }
      }
      if (!any) break;
      for (let s = 0; s < 10; s++) {
        const ease = (a: Float64Array) => a.map((v, i) => v * 0.5 + (a[wrap(i - 1, n)] + a[(i + 1) % n]) * 0.25);
        mx = ease(mx); mz = ease(mz);
      }
      path = path.map((p, i) => new T.Vector3(p.x + mx[i], 0, p.z + mz[i]));
    }
    return path;
  }

  private straightAhead() {
    let i = 0;
    while (i < this.n / 3 && Math.abs(this.curve[i]) < 0.003) i++;
    return Math.max(70, i * this.step);
  }
  private straightBack() {
    let i = 0;
    while (i < this.n / 3 && Math.abs(this.curve[this.n - 1 - i]) < 0.003) i++;
    return Math.max(80, i * this.step);
  }

  private elevate(climb: [number, number][]) {
    const n = this.n, h = new Float64Array(n);
    for (let i = 0; i < n; i++) h[i] = profile(climb, i / n);
    // Where the course crosses itself, lift the later pass onto a bridge.
    for (const [i, j] of this.crossings()) {
      const need = 7.4 - (h[j] - h[i]);
      if (need <= 0) continue;
      const span = 170 / this.step;
      for (let k = -span * 2; k <= span * 2; k++) {
        const g = Math.exp(-((k / span) ** 2) * 2.2) * need;
        h[wrap(Math.round(j + k), n)] += g * 0.6;
        h[wrap(Math.round(i + k), n)] -= g * 0.4;
      }
    }
    // The grid and the pit complex stand on level ground.
    const flat = (this.kart ? 60 : 105) / this.step, ease = (this.kart ? 40 : 125) / this.step;
    for (let i = 0; i < n; i++) {
      const d = Math.min(i, n - i);
      const f = T.MathUtils.smoothstep(d, flat, flat + ease);
      h[i] *= f;
    }
    let a = h;
    for (let k = 0; k < (this.kart ? 30 : 24); k++) a = a.map((v, i) => v * 0.5 + (a[wrap(i - 1, n)] + a[(i + 1) % n]) * 0.25);
    for (let i = 0; i < n; i++) this.path[i].y = a[i];
    for (let i = 0; i < n; i++) this.grade.push((a[(i + 1) % n] - a[wrap(i - 1, n)]) / (2 * this.step));
    for (let i = 0; i < n; i++) this.crest.push((this.grade[(i + 2) % n] - this.grade[wrap(i - 2, n)]) / (4 * this.step));
  }

  private crossings() {
    const out: [number, number][] = [], n = this.n, p = this.path;
    if (this.kart) return out;
    const gap = Math.round(150 / this.step);
    for (let i = 0; i < n; i++)
      for (let j = i + gap; j < Math.min(n, i + n - gap); j++) {
        const a = p[i], b = p[(i + 1) % n], c = p[j], d = p[(j + 1) % n];
        if (Math.abs(a.x - c.x) > 7 || Math.abs(a.z - c.z) > 7) continue;
        const side = (o: T.Vector3, u: T.Vector3, v: T.Vector3) => (u.x - o.x) * (v.z - o.z) - (u.z - o.z) * (v.x - o.x);
        if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) out.push([i, j]);
      }
    return out;
  }

  /** Barrier distance per side: open runoff, squeezed where another piece of road is close. */
  private barriers(runoff: number): [Float32Array, Float32Array] {
    const n = this.n, w = this.w;
    const make = (side: number) => {
      const d = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const outside = Math.sign(this.curve[i]) === -side && Math.abs(this.curve[i]) > 0.002;
        let free = this.street ? (outside ? 3.2 : 1.5) : runoff * (outside ? 1.25 : 0.8);
        const p = this.path[i], a = this.yaw[i], nx = -Math.sin(a) * side, nz = Math.cos(a) * side;
        const reach = (w + free) * 2 + 4;
        for (let k = 6; k < n - 6; k++) {
          const q = this.path[(i + k) % n], dx = q.x - p.x, dz = q.z - p.z;
          if (Math.abs(dx) > reach || Math.abs(dz) > reach || (!this.street && Math.abs(q.y - p.y) > 4.5)) continue;
          const across = dx * nx + dz * nz, dist = Math.hypot(dx, dz);
          if (across > dist * 0.62) free = Math.min(free, dist / 2 - w - (Math.abs(q.y - p.y) > 2 && this.street ? 1.1 : 0.35));
        }
        d[i] = free;
      }
      // the pit wall side and the main stand sit close to the road
      const near = this.kart ? 3.9 : 4;
      for (let i = 0; i < n; i++) {
        const s = i * this.step;
        if (s < this.pitOut || s > this.L - this.pitIn) d[i] = near;
      }
      // the nearest limit wins, then the barrier eases between them
      let e = d.slice();
      const slope = 0.2 * this.step;
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < n; i++) e[i] = Math.min(e[i], e[wrap(i - 1, n)] + slope);
        for (let i = n - 1; i >= 0; i--) e[i] = Math.min(e[i], e[(i + 1) % n] + slope);
      }
      for (let k = 0; k < 4; k++) e = e.map((v, i) => Math.min(v, v * 0.5 + (e[wrap(i - 1, n)] + e[(i + 1) % n]) * 0.25));
      return e.map((v) => w + Math.max(1.3, v)) as Float32Array;
    };
    return [make(-1), make(1)];
  }

  /**
   * Racing line after Remi Coulom's K1999: move every point across the road until its curvature is the average
   * of its neighbours', from a coarse spacing down to a fine one.
   */
  private optimise() {
    const n = this.n, room = this.w - (this.kart ? 0.62 : 1.05);
    const nx = this.yaw.map((a) => -Math.sin(a)), nz = this.yaw.map((a) => Math.cos(a));
    const t = new Float32Array(n), x = new Float64Array(n), z = new Float64Array(n);
    const set = (i: number, v: number) => {
      t[i] = v;
      x[i] = this.path[i].x + nx[i] * v;
      z[i] = this.path[i].z + nz[i] * v;
    };
    for (let i = 0; i < n; i++) set(i, 0);
    const bend = (a: number, px: number, pz: number, b: number) => {
      const x1 = x[b] - px, z1 = z[b] - pz, x2 = x[a] - px, z2 = z[a] - pz, x3 = x[b] - x[a], z3 = z[b] - z[a];
      const m = Math.sqrt((x1 * x1 + z1 * z1) * (x2 * x2 + z2 * z2) * (x3 * x3 + z3 * z3));
      return m > 1e-9 ? (2 * (x1 * z2 - x2 * z1)) / m : 0;
    };
    const adjust = (a: number, i: number, b: number, want: number) => {
      const dx = x[b] - x[a], dz = z[b] - z[a];
      const den = dz * nx[i] - dx * nz[i];
      if (Math.abs(den) < 1e-9) return;
      const flat = -(dz * (this.path[i].x - x[a]) - dx * (this.path[i].z - z[a])) / den;
      const base = Math.max(-room * 1.4, Math.min(room * 1.4, flat));
      set(i, base);
      const e = 0.001, d = bend(a, x[i] + nx[i] * e, z[i] + nz[i] * e, b);
      if (Math.abs(d) > 1e-9) set(i, Math.max(-room, Math.min(room, base + (e / d) * want)));
      else set(i, Math.max(-room, Math.min(room, base)));
    };
    for (let size = 64; size >= 1; size = size >> 1) {
      const m = Math.floor(n / size);
      const at = (k: number) => (((k % m) + m) % m) * size;
      for (let pass = Math.round(70 * Math.sqrt(size)); pass > 0; pass--)
        for (let k = 0; k < m; k++) {
          const i = at(k), a = at(k - 1), b = at(k + 1);
          const before = bend(at(k - 2), x[a], z[a], i), after = bend(i, x[b], z[b], at(k + 2));
          const la = wrap(i - a, n), lb = wrap(b - i, n);
          adjust(a, i, b, (lb * before + la * after) / (la + lb));
        }
      if (size === 1) break;
      for (let k = 0; k < m; k++) {
        const a = at(k), b = at(k + 1), span = wrap(b - a, n) || n;
        const r0 = bend(at(k - 1), x[a], z[a], b), r1 = bend(a, x[b], z[b], at(k + 2));
        for (let j = span - 1; j > 0; j--) adjust(a, (a + j) % n, b, (j * r1 + (span - j) * r0) / span);
      }
    }
    let out: Float32Array = t;
    for (let k = 0; k < 3; k++) out = out.map((v, i) => v * 0.5 + (out[wrap(i - 1, n)] + out[(i + 1) % n]) * 0.25) as Float32Array;
    return out;
  }

  /** Curvature of a path at the given offsets, positive to the right. */
  curvatureOf(offset: ArrayLike<number>) {
    const n = this.n, out = new Float32Array(n), reach = this.kart ? 2 : 2;
    const px = new Float64Array(n), pz = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      px[i] = this.path[i].x - Math.sin(this.yaw[i]) * offset[i];
      pz[i] = this.path[i].z + Math.cos(this.yaw[i]) * offset[i];
    }
    for (let i = 0; i < n; i++) {
      const a = wrap(i - reach, n), b = (i + reach) % n;
      const ax = px[i] - px[a], az = pz[i] - pz[a], bx = px[b] - px[i], bz = pz[b] - pz[i];
      out[i] = Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / (0.5 * (Math.hypot(ax, az) + Math.hypot(bx, bz)));
    }
    return out;
  }

  /** Normal load factor at speed: lighter over crests, heavier in dips. */
  load(i: number, v: number) {
    return T.MathUtils.clamp(1 + (this.crest[i] * v * v) / G, 0.55, 1.5);
  }

  /** Fastest speed at every sample along a path, braking for what is ahead. */
  speeds(car: Spec, curvature: ArrayLike<number>, grip: number, top: number) {
    const n = this.n, v = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const k = Math.abs(curvature[i]);
      let u = top;
      for (let j = 0; j < 5; j++) u = Math.min(top, Math.sqrt((limit(car.lat, u) * grip * this.load(i, u)) / Math.max(1e-5, k)));
      v[i] = u;
    }
    for (let pass = 0; pass < 2; pass++)
      for (let i = n - 1; i >= 0; i--) {
        const next = v[(i + 1) % n];
        const used = Math.min(1, (Math.abs(curvature[i]) * next * next) / (limit(car.lat, next) * grip));
        const slow = limit(car.brake, next) * grip * Math.sqrt(Math.max(0.06, 1 - used * used)) * 0.93 + G * this.grade[i];
        v[i] = Math.min(v[i], Math.sqrt(next * next + 2 * Math.max(1, slow) * this.step));
      }
    return v;
  }

  /** Traction left while cornering, and the speed that cornering scrubs off. */
  effort(car: Spec, curve: number, v: number, grip: number) {
    const lat = limit(car.lat, v) * grip, used = Math.min(1, (Math.abs(curve) * v * v) / lat);
    return { used, drive: car.drive * grip * Math.sqrt(Math.max(0.12, 1 - used * used * 0.88)), scrub: 0.055 * lat * used * used };
  }

  /** Lap time of a car that follows a speed profile as well as its engine allows. */
  lapTime(car: Spec, profile: ArrayLike<number>, power = 1, drag = 1, scale = 1, grip = 1) {
    let v = profile[0] * scale, time = 0;
    for (let lap = 0; lap < 2; lap++) {
      time = 0;
      for (let i = 0; i < this.n; i++) {
        const dist = this.step * Math.max(0.4, 1 - this.line[i] * this.curve[i]);
        const { drive, scrub } = this.effort(car, this.lineCurve[i], v, grip);
        const a = Math.min(drive, (car.power * power) / Math.max(4, v)) - car.drag * drag * v * v - 0.15 - scrub - G * this.grade[i];
        const u = Math.min(profile[(i + 1) % this.n] * scale, Math.sqrt(Math.max(4, v * v + 2 * a * dist)));
        time += (2 * dist) / (u + v);
        v = u;
      }
    }
    return time;
  }

  /** Straights long enough for the wings to open. */
  zones(profile: ArrayLike<number>): Zone[] {
    const n = this.n, open = new Uint8Array(n);
    for (let i = 0; i < n; i++)
      open[i] = Math.abs(this.lineCurve[i]) * profile[i] ** 2 < 9 && profile[(i + 1) % n] > profile[i] - 0.25 ? 1 : 0;
    const out: Zone[] = [];
    const start = open.indexOf(0);
    if (start < 0) return out;
    for (let k = 0, run = 0; k <= n; k++) {
      const i = (start + k) % n;
      if (open[i] && k < n) run++;
      else {
        const length = run * this.step;
        if (length > 330) out.push({ from: wrap((i - run) * this.step + 30, this.L), length: length - 45 });
        run = 0;
      }
    }
    return out.sort((a, b) => b.length - a.length).slice(0, 5);
  }

  /** Corners in lap order: apex, direction and where braking starts. */
  bends(profile: ArrayLike<number>): Bend[] {
    const n = this.n, out: Bend[] = [], k = this.lineCurve;
    const floor = this.kart ? 0.014 : 0.0034;
    for (let i = 0; i < n; i++) {
      const a = Math.abs(k[i]);
      if (a < floor) continue;
      let peak = true;
      const reach = Math.round((this.kart ? 9 : 24) / this.step);
      for (let j = 1; j <= reach && peak; j++) {
        const p = wrap(i - j, n), q = (i + j) % n;
        if (Math.sign(k[p]) === Math.sign(k[i]) && Math.abs(k[p]) > a) peak = false;
        if (Math.sign(k[q]) === Math.sign(k[i]) && Math.abs(k[q]) >= a) peak = false;
      }
      if (!peak) continue;
      let e = i;
      for (let j = 0; j < n / 4 && profile[wrap(e - 1, n)] > profile[e]; j++) e = wrap(e - 1, n);
      out.push({ s: i * this.step, dir: Math.sign(k[i]), speed: profile[i], entry: e * this.step });
    }
    return out;
  }

  index(s: number) {
    return Math.floor(wrap(s, this.L) / this.step) % this.n;
  }
  /** Interpolate a per-sample array at a distance. */
  sample(a: ArrayLike<number>, s: number) {
    const i = this.index(s), f = wrap(s, this.L) / this.step - i;
    return a[i] + (a[(i + 1) % this.n] - a[i]) * f;
  }
  inPits(s: number) {
    const d = wrap(s, this.L);
    return d < this.pitOut || d > this.L - this.pitIn;
  }
  at(s: number, t = 0) {
    const i = this.index(s), j = (i + 1) % this.n, f = wrap(s, this.L) / this.step - i;
    const diff = this.yaw[j] - this.yaw[i], a = this.yaw[i] + Math.atan2(Math.sin(diff), Math.cos(diff)) * f;
    const p = this.path[i].clone().lerp(this.path[j], f);
    p.x -= Math.sin(a) * t;
    p.z += Math.cos(a) * t;
    return { p, a };
  }
}

function resample(pts: T.Vector3[], n: number) {
  const m = pts.length, acc = [0];
  for (let i = 0; i < m; i++) acc.push(acc[i] + pts[i].distanceTo(pts[(i + 1) % m]));
  const out: T.Vector3[] = [];
  for (let i = 0, j = 0; i < n; i++) {
    const d = (acc[m] * i) / n;
    while (acc[j + 1] < d) j++;
    out.push(pts[j].clone().lerp(pts[(j + 1) % m], (d - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j])));
  }
  return out;
}
