import type { DriverInput } from '../core/types';
import type { TrackData } from '../world/TrackData';
import type { Car } from '../car/cars';
import { Vehicle } from '../car/Vehicle';
import { makeBot, speedProfile, type Bot, type BotControl } from '../car/Bot';

/**
 * AI opponents: each one is a Vehicle on the real physics, driven by the line-following bot (car/Bot.ts)
 * with a little racecraft on top (an offset from the line to get past the car ahead, a speed cap so it
 * does not run into it) and a push-apart contact between every pair of cars, the player's included.
 */

/** grip the bot assumes at skill 1: sim-test.mjs's default, clean laps on every circuit */
const BOT_MU = 1.42;
/** the profile runs on the centreline's curvature, which is sharper than the line's */
const LAT_SCALE = 0.82;
/** share of asphalt grip a fully wet track takes away (Vehicle's WET_LOSS.asphalt) */
const WET_LOSS = 0.24;

/** a car in the race: the player's or an AI's */
export interface Racer {
  name: string;
  car: Car;
  vehicle: Vehicle;
  ai: AiDriver | null;
}

export const HOLD: DriverInput = { throttle: 0, brake: 1, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false };

export class AiDriver {
  readonly vehicle: Vehicle;
  readonly control: BotControl = { offset: 0, vmax: Infinity };
  /** the car this driver is passing, and on which side (+1 right of it) */
  passing: Racer | null = null;
  passSide = 0;
  /** the brake input of the last step (brake lights) */
  brake = 0;
  stuck = 0;
  private bot!: Bot;
  private profile!: Float64Array;

  /** `skill` scales the grip the bot drives to (1 = the bot's full pace) */
  constructor(readonly car: Car, track: TrackData, readonly skill: number) {
    this.vehicle = new Vehicle(car.spec, track, car.model.hull);
    Object.assign(this.vehicle.assists, { transmission: 'auto', abs: 4, tc: 3, steeringAssist: true });
    this.setWetness(0);
  }

  /** the wet takes grip away: the bot drives a slower profile to match */
  setWetness(wet: number) {
    const v = this.vehicle;
    v.wetness = wet;
    this.profile = speedProfile(v.track, this.car.spec, BOT_MU * this.skill * (1 - WET_LOSS * wet - (wet > .7 ? .035 * wet : 0)), LAT_SCALE);
    // The two downhill compressions need more margin than a plan based on horizontal curvature.
    if (/nordschleife/i.test(v.track.name)) {
      for (let i=0; i<this.profile.length; i++) {
        const s = i*v.track.step;
        const dist = Math.min(Math.abs(s-6740), Math.abs(s-12130));
        const margin = Math.max(0,Math.min(1,(340-dist)/210));
        this.profile[i] *= 1 - 0.22*margin;
      }
    }
    this.bot = makeBot(v, this.profile, { control: this.control });
  }

  /** the speed (m/s) this driver takes at track distance `s` */
  speedAt(s: number): number {
    const tr = this.vehicle.track;
    return this.profile[Math.floor(tr.wrap(s) / tr.step) % tr.n];
  }

  drive(): DriverInput {
    const i = this.bot();
    this.brake = i.brake;
    return i;
  }
}

const CAR_W = 2.0;
/** lateral gap (centre to centre) the AI keeps from a car beside it */
const SIDE_GAP = CAR_W + 0.6;
/** centre-to-centre distance it keeps behind the car ahead when there is no room to pass */
const FOLLOW_GAP = 7;
/** how fast it moves across the track (m/s) */
const LATERAL_RATE = 2.2;
/** how far ahead it looks for cars (m): a stopped car must be seen in time to stop */
const LOOK = 150;
/** deceleration it counts on when braking for the car ahead (m/s², well inside what the tyres give) */
const FOLLOW_DECEL = 9;

/**
 * Picks where across the track the driver aims and how fast it may go: it lines up a pass on the side with
 * more room when it is closing on the car ahead in its path, keeps clear of a car alongside, and follows
 * at a safe gap when there is no room. Writes `d.control`.
 */
export function racecraft(d: AiDriver, racers: Racer[], track: TrackData, dt: number) {
  const L = track.length;
  const sd = (a: number) => { a = ((a % L) + L) % L; return a > L / 2 ? a - L : a; };
  const me = d.vehicle.telemetry;
  const s = me.s, t = me.t, v = Math.max(0, me.speed);
  const lim = Math.max(0.5, track.halfWidth(s) - 1.25);
  const lineHere = track.racingLine(s);
  // the nearest car ahead that sits in the path this driver is taking
  let ahead: Racer | null = null, gap = Infinity;
  for (const r of racers) {
    if (r.vehicle === d.vehicle) continue;
    const o = r.vehicle.telemetry;
    const ds = sd(o.s - s);
    if (ds <= 0 || ds > LOOK || ds >= gap) continue;
    const path = track.racingLine(o.s) + d.control.offset;
    if (Math.abs(o.t - path) < SIDE_GAP + 0.2) { gap = ds; ahead = r; }
  }
  // a braking zone coming up: no new pass, and one not yet alongside is called off (no lunges three wide)
  const braking = d.speedAt(s + 30 + 1.5 * v) < v - 8;
  // a pass in progress lasts until this car is clear ahead of the other (or has dropped well back)
  if (d.passing) {
    const ds = sd(d.passing.vehicle.telemetry.s - s);
    if (ds < -6 || ds > 45 || (braking && ds > 2.5)) d.passing = null;
  }
  if (!d.passing && ahead && !braking) {
    const o = ahead.vehicle.telemetry;
    const closing = v - o.speed;
    if (closing > -1 && gap < 14 + Math.max(0, closing) * 2.5) {
      const right = lim - o.t, left = o.t + lim;
      if (Math.max(left, right) > SIDE_GAP) { d.passing = ahead; d.passSide = right > left ? 1 : -1; }
    }
  }
  let want = lineHere;
  if (d.passing) want = d.passing.vehicle.telemetry.t + d.passSide * (SIDE_GAP + 0.3);
  // never turn into a car alongside
  for (const r of racers) {
    if (r.vehicle === d.vehicle) continue;
    const o = r.vehicle.telemetry;
    if (Math.abs(sd(o.s - s)) > 5.5) continue;
    const dl = o.t - t;
    if (Math.abs(dl) > SIDE_GAP + 1.2) continue;
    if (dl > 0) want = Math.min(want, o.t - SIDE_GAP); else want = Math.max(want, o.t + SIDE_GAP);
  }
  want = Math.max(-lim, Math.min(lim, want));
  const step = LATERAL_RATE * dt;
  d.control.offset += Math.max(-step, Math.min(step, want - lineHere - d.control.offset));
  // no room beside the car ahead: no faster than lets it stop FOLLOW_GAP behind it, should it stop
  d.control.vmax = Infinity;
  if (ahead) {
    const o = ahead.vehicle.telemetry, vo = Math.max(0, o.speed);
    if (Math.abs(o.t - t) < SIDE_GAP) d.control.vmax = Math.sqrt(vo * vo + 2 * FOLLOW_DECEL * Math.max(0, gap - FOLLOW_GAP));
  }
}

// two circles along each car's axis stand for its body in car-to-car contact
const CIRCLE_R = 1.02;
const CIRCLE_OFF = 1.28;
const RESTITUTION = 0.15;
/** share of the contact impulse's yaw moment applied (the circles' contact points are rough) */
const YAW_SHARE = 0.5;

/**
 * Car-to-car contact, once a frame: each car is two circles on the ground plane; overlapping pairs are
 * pushed apart (by mass) and lose their closing speed along the contact normal, with a yaw kick from where
 * they touched. Returns the hardest closing speed (m/s) per racer, 0 for none.
 */
export function collide(racers: Racer[], out: Float32Array, fault?: Float32Array) {
  fault?.fill(0);
  out.fill(0);
  let playerImpact = 0;
  for (let i = 0; i < racers.length; i++) {
    const a = racers[i].vehicle;
    const ha = a.telemetry.heading, fax = Math.cos(ha), faz = Math.sin(ha);
    for (let j = i + 1; j < racers.length; j++) {
      const b = racers[j].vehicle;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
      if (dx * dx + dz * dz > 36 || Math.abs(b.pos.y - a.pos.y) > 2.5) continue;
      const hb = b.telemetry.heading, fbx = Math.cos(hb), fbz = Math.sin(hb);
      // deepest overlap among the four circle pairs
      let pen = 0, nx = 0, nz = 0, cx = 0, cz = 0;
      for (const ka of [-1, 1]) for (const kb of [-1, 1]) {
        const ax = a.pos.x + fax * CIRCLE_OFF * ka, az = a.pos.z + faz * CIRCLE_OFF * ka;
        const bx = b.pos.x + fbx * CIRCLE_OFF * kb, bz = b.pos.z + fbz * CIRCLE_OFF * kb;
        const ex = bx - ax, ez = bz - az, dist = Math.hypot(ex, ez);
        const p = 2 * CIRCLE_R - dist;
        if (p > pen && dist > 1e-4) { pen = p; nx = ex / dist; nz = ez / dist; cx = (ax + bx) / 2; cz = (az + bz) / 2; }
      }
      if (pen <= 0) continue;
      const ma = a.spec.mass, mb = b.spec.mass, inv = 1 / ma + 1 / mb;
      // push apart, prev too so the render interpolation does not jump
      const pa = (pen * (1 / ma)) / inv, pb = (pen * (1 / mb)) / inv;
      a.pos.x -= nx * pa; a.pos.z -= nz * pa; a.prev.pos.x -= nx * pa; a.prev.pos.z -= nz * pa;
      b.pos.x += nx * pb; b.pos.z += nz * pb; b.prev.pos.x += nx * pb; b.prev.pos.z += nz * pb;
      const vn = (b.vel.x - a.vel.x) * nx + (b.vel.z - a.vel.z) * nz;
      if (vn >= 0) continue;
      // Attribute hard contact to the car contributing more closing speed along the normal.
      // A slower car struck from behind should not receive the other driver's penalty.
      const intoA = a.vel.x * nx + a.vel.z * nz;
      const intoB = -b.vel.x * nx - b.vel.z * nz;
      if ((!racers[i].ai && intoA > intoB) || (!racers[j].ai && intoB > intoA))
        playerImpact = Math.max(playerImpact, -vn);
      if (fault) {
        const responsible = intoA > intoB ? i : j;
        fault[responsible] = Math.max(fault[responsible], -vn);
      }
      const jn = (-(1 + RESTITUTION) * vn) / inv;
      a.vel.x -= (nx * jn) / ma; a.vel.z -= (nz * jn) / ma;
      b.vel.x += (nx * jn) / mb; b.vel.z += (nz * jn) / mb;
      // yaw moment (r × J).y = rz·Jx − rx·Jz about each CG
      const rax = cx - a.pos.x, raz = cz - a.pos.z, rbx = cx - b.pos.x, rbz = cz - b.pos.z;
      a.angVel.y += YAW_SHARE * (raz * -nx * jn - rax * -nz * jn) * a.invI.y;
      b.angVel.y += YAW_SHARE * (rbz * nx * jn - rbx * nz * jn) * b.invI.y;
      out[i] = Math.max(out[i], -vn); out[j] = Math.max(out[j], -vn);
    }
  }
  return playerImpact;
}
