import type { Runner } from '../sim';
import type { Fast, Pose, Slow } from './client';

export const RATE = 15;
/** Remote cars are shown this far in the past, in seconds. */
const NEAR = 0.1, FAR = 0.15;
/** How quickly a wrong guess is blended out, per second. */
const SETTLE = 10;
const bits = { done: 1, parked: 2, dnf: 4, spin: 8, boost: 16, flap: 32, overtake: 256 };
const r3 = (x: number) => Math.round(x * 1000) / 1000;

export function pack(r: Runner, target: number, steer = 0): Fast {
  const flags = (r.done ? bits.done : 0) | (r.parked ? bits.parked : 0) | (r.dnf ? bits.dnf : 0) | (r.spin > 0 ? bits.spin : 0) | (r.boost ? bits.boost : 0) | (r.flap > 0.5 ? bits.flap : 0) | (r.lane << 6) | (r.overtake ? bits.overtake : 0);
  return [r.id, r3(Math.min(r.s, target)), r3(r.t), r3(r.v), r3(r.yaw), r3(Math.max(-1, Math.min(1, steer))), r3(Math.max(-1, Math.min(1, r.pedal))), flags];
}
export const packSlow = (r: Runner, damage = 0): Slow =>
  [r.id, r.tyre, Math.round(r.life * 10) / 10, r.stops, r.penalty, r3(r.best), r3(Math.max(0, r.last)), r.done && !r.dnf ? r3(r.time) : 0, Math.round(damage)];

/** Sideways movement carries on for 0.15 s and then dies out. */
const ease = (run: number) => (run < 0.15 ? run : 0.15 + 0.1 * (1 - Math.exp(-(run - 0.15) / 0.1)));
type Sample = { at: number; f: Fast };
/** The recent positions of one car driven on another computer. */
export class Track {
  list: Sample[] = [];
  slow?: Slow;
  private off = 0;
  private side = 0;

  /** `clock` is the moment shown now: whatever changes there is blended in. */
  add(at: number, f: Fast, clock: number) {
    const last = this.list[this.list.length - 1];
    if (last && at <= last.at) return;
    const before = last && clock > last.at ? this.read(clock) : null;
    this.list.push({ at, f });
    while (this.list.length > 24) this.list.shift();
    if (before) {
      const now = this.read(clock)!;
      this.off += before.s - now.s;
      this.side += before.t - now.t;
      if (Math.abs(this.off) > 25 || Math.abs(this.side) > 6) this.off = this.side = 0;
    }
  }
  get latest() { return this.list[this.list.length - 1]; }
  /** Position at a moment, interpolated, or carried on for a short time when packets are late. */
  read(clock: number) {
    const l = this.list;
    if (!l.length) return null;
    let i = l.length - 1;
    while (i > 0 && l[i].at > clock) i--;
    const a = l[i], b = l[i + 1];
    if (!b || clock < a.at) {
      const late = Math.max(0, clock - a.at), p = l[i - 1], gap = p ? a.at - p.at : 0;
      // half a second at most, then the car waits where it is
      const run = late < 0.3 ? late : 0.3 + 0.2 * (1 - Math.exp(-(late - 0.3) / 0.2));
      const push = gap > 0.02 && gap < 0.3 ? Math.max(-30, Math.min(12, (a.f[3] - p.f[3]) / gap)) : 0, slide = gap > 0.02 && gap < 0.3 ? Math.max(-9, Math.min(9, (a.f[2] - p.f[2]) / gap)) : 0;
      const brake = push < 0 ? Math.min(run, a.f[3] / -push) : run, pace = gap > 0.02 && gap < 0.3 ? ratio(p, a) : 1;
      return { s: a.f[1] + (a.f[3] * brake + 0.5 * push * brake * brake) * pace, t: a.f[2] + slide * ease(run), v: Math.max(0, a.f[3] + push * brake), vt: run < 0.15 ? slide : slide * Math.exp(-(run - 0.15) / 0.1), yaw: a.f[4], pedal: a.f[6], flags: a.f[7], late };
    }
    const h = b.at - a.at, u = (clock - a.at) / h, k = ratio(a, b);
    const slope = (j: number) => { const p = l[Math.max(0, j - 1)], n = l[Math.min(l.length - 1, j + 1)]; return n.at > p.at ? (n.f[2] - p.f[2]) / (n.at - p.at) : 0; };
    const s = curve(a.f[1], b.f[1], a.f[3] * k * h, b.f[3] * k * h, u), m0 = slope(i) * h, m1 = slope(i + 1) * h, t = curve(a.f[2], b.f[2], m0, m1, u);
    const mix = (n: number) => a.f[n] + (b.f[n] - a.f[n]) * u;
    return { s, t, v: mix(3), vt: (b.f[2] - a.f[2]) / h, yaw: mix(4), pedal: mix(6), flags: u < 0.5 ? a.f[7] : b.f[7], late: 0 };
  }
  /** What the runner should look like at this moment of the race. */
  at(clock: number, dt: number): (Partial<Runner> & { late: number }) | null {
    const p = this.read(clock);
    if (!p) return null;
    const keep = Math.exp(-dt * SETTLE);
    this.off *= keep; this.side *= keep;
    const has = (bit: number) => (p.flags & bit) > 0, g = this.slow;
    return {
      s: p.s + this.off, t: p.t + this.side, v: p.v, vt: p.vt, yaw: p.yaw, pedal: p.pedal, late: p.late,
      done: has(bits.done), parked: has(bits.parked), dnf: has(bits.dnf), spin: has(bits.spin) ? 1 : 0, boost: has(bits.boost), overtake: has(bits.overtake), flap: has(bits.flap) ? 1 : 0, lane: (p.flags >> 6) & 3,
      ...(g ? { tyre: g[1], life: g[2], stops: g[3], penalty: g[4], best: g[5], time: g[7] } : {}),
    };
  }
}
/** Distance along the lap covers a little more or less ground than the speed says, on the inside or outside of a bend. */
const ratio = (a: Sample, b: Sample) => { const way = ((a.f[3] + b.f[3]) / 2) * (b.at - a.at); return way > 0.2 ? Math.max(0.5, Math.min(1.7, (b.f[1] - a.f[1]) / way)) : 1; };
const curve = (a: number, b: number, m0: number, m1: number, u: number) => { const q = u * u, c = q * u; return (2 * c - 3 * q + 1) * a + (c - 2 * q + u) * m0 + (3 * q - 2 * c) * b + (c - q) * m1; };

/** All remote cars, and how far behind they are shown. */
export class Remotes {
  tracks = new Map<number, Track>();
  delay = 0.12;
  private ages: number[] = [];
  get(id: number) { return this.tracks.get(id) ?? this.tracks.set(id, new Track()).get(id)!; }
  take(p: Pose, clock: number) {
    if (!p.old) {
      this.ages.push(clock - p.c);
      if (this.ages.length > 40) this.ages.shift();
      const sorted = this.ages.slice().sort((a, b) => a - b), late = sorted[Math.floor(sorted.length * 0.9)];
      const want = Math.max(NEAR, Math.min(FAR, late + 1 / RATE + 0.015));
      this.delay += Math.max(-0.002, Math.min(0.002, want - this.delay));
    }
    for (const f of p.f) this.get(f[0]).add(p.c, f, clock - this.delay);
    for (const g of p.g ?? []) this.get(g[0]).slow = g;
  }
}
