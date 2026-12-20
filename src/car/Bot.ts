import * as THREE from 'three';
import type { DriverInput } from '../core/types';
import type { TrackData } from '../world/TrackData';
import type { CarSpec } from './config';
import type { Vehicle } from './Vehicle';

/**
 * The driver bot: a speed profile from the track's curvature and the car's grip and downforce, and a
 * controller that follows the racing line at that speed. It drives the headless sim (sim-test.mjs) and
 * the AI opponents (game/AI.ts) through the same Vehicle physics the player has.
 */

const G = 9.81;

/**
 * Highest speed (m/s) at each track sample. `mu` is the grip the bot assumes; `latScale` scales the
 * curvature (the centreline's is sharper than the line's). Two backward passes add the braking zones,
 * on a friction circle: braking gets what cornering leaves.
 */
export function speedProfile(track: TrackData, spec: CarSpec, mu: number, latScale: number, curv: ArrayLike<number> = track.curv): Float64Array {
  const n = track.n, st = track.step;
  const k = 0.5 * spec.aero.rho * spec.aero.cla / spec.mass;
  const vmax = new Float64Array(n), cs = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let j = -5; j <= 5; j++) c += Math.abs(curv[(i + j + n) % n]);
    c = (c / 11) * latScale;
    cs[i] = c;
    vmax[i] = c > mu * k ? Math.min(92, Math.sqrt((mu * G) / (c - mu * k))) : 92;
  }
  const aBrake = (v: number, c: number) => {
    const a = mu * (G + k * v * v), al = c * v * v;
    return 0.85 * Math.sqrt(Math.max(0.15 * a * a, a * a - al * al));
  };
  for (let pass = 0; pass < 2; pass++)
    for (let i = n - 1; i >= 0; i--) {
      const nx = vmax[(i + 1) % n];
      const lim = Math.sqrt(nx * nx + 2 * aBrake(nx, cs[(i + 1) % n]) * st);
      if (lim < vmax[i]) vmax[i] = lim;
    }
  return vmax;
}

/** curvature of the racing line itself (heading change over ±4 samples), not the centreline's */
export function lineCurvature(track: TrackData): Float64Array {
  const n = track.n, P: [number, number][] = new Array(n), out = new Float64Array(n);
  const q = new THREE.Vector3();
  for (let i = 0; i < n; i++) { track.worldPoint(i * track.step, track.line[i], q); P[i] = [q.x, q.z]; }
  for (let i = 0; i < n; i++) {
    const [x0, z0] = P[(i - 4 + n) % n], [x1, z1] = P[i], [x2, z2] = P[(i + 4) % n];
    const ax = x1 - x0, az = z1 - z0, bx = x2 - x1, bz = z2 - z1;
    out[i] = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) / (0.5 * (Math.hypot(ax, az) + Math.hypot(bx, bz)));
  }
  return out;
}

/** what a race driver adds on top of the line: a lateral offset from it and a speed it must not exceed */
export interface BotControl {
  /** metres right of the racing line to aim for */
  offset: number;
  /** speed cap (m/s), e.g. to stay behind the car ahead */
  vmax: number;
}

export interface BotOptions {
  /** scales the racing line's offset from the centreline (1 = the line) */
  lineK?: number;
  /** steer by the line's own heading too (goes with a profile built on lineCurvature) */
  lineProfile?: boolean;
  /** keyboard mode: Input's ramped state, for steering by key taps */
  kb?: { throttle: number; brake: number; steer: number };
  steerTrack?: boolean;
  /** frame time, for the keyboard mode's pedal pulses */
  dt?: number;
  control?: BotControl;
}

export type Bot = (keyboard?: boolean) => DriverInput;

/**
 * A controller for `v` that follows the racing line at `profile`'s speeds: Stanley steering (heading error
 * at a short preview plus cross-track error), pedals from the profile a little ahead, and a lift when the
 * car is running out of road. `keyboard` turns the pedals and steering into binary key taps.
 */
export function makeBot(v: Vehicle, profile: Float64Array, opts: BotOptions = {}): Bot {
  const track = v.track;
  const lineK = opts.lineK ?? 1;
  const DT = opts.dt ?? 1 / 60;
  const ctl = opts.control;
  const R = v.pos.clone();
  let pwmT = 0, steerKey = 0, latch = 0;
  return (keyboard = false) => {
    const tl = v.telemetry;
    const spd = Math.max(0, tl.speed);
    const sp = tl.s + 3 + 0.18 * spd;
    track.rightAt(sp, R);
    const tx = R.z, tz = -R.x;                                  // path tangent
    const fx = Math.cos(tl.heading), fz = Math.sin(tl.heading); // car forward
    const rx = -fz, rz = fx;                                    // car right
    let psi = Math.atan2(tx * rx + tz * rz, tx * fx + tz * fz);
    // the line's own heading (it turns away from the centreline's by d(line)/ds)
    if (opts.lineProfile) psi += Math.atan((track.racingLine(sp + 2) - track.racingLine(sp - 2)) * lineK / 4);
    const e = track.racingLine(tl.s) * lineK + (ctl ? ctl.offset : 0) - tl.t;
    const delta = psi + Math.atan((1.4 * e) / (spd + 3));
    // invert the car's speed-sensitive steering map (road-wheel angle -> key/stick value)
    let steer = v.steerInputFor(delta);
    const i = Math.floor(track.wrap(tl.s + spd * 0.3) / track.step) % track.n;
    let vt = profile[i] * (tl.onTrack ? 1 : 0.6);
    // Leave more margin for worn rubber, especially before a braking zone.
    if (ctl && v.gripScale < 1) vt *= Math.sqrt(v.gripScale);
    if (ctl && ctl.vmax < vt) vt = ctl.vmax;
    let throttle = 0, brake = 0;
    if (spd > vt + 0.8) brake = Math.min(1, (spd - vt) / 3);
    else throttle = Math.max(0, Math.min(1, (vt - spd) / 1.5 + 0.25));
    // running out of road: lift (the bot's version of a driver reading the exit)
    const hw = track.halfWidth(tl.s);
    const vLat = (v.vel.x * R.x + v.vel.z * R.z) / Math.hypot(R.x, R.z); // drift toward the right edge (m/s)
    const tAhead = tl.t + vLat * 0.6;
    const margin = hw - Math.abs(tAhead);
    if (margin < 1.2 && Math.sign(vLat) === Math.sign(tl.t)) throttle *= Math.max(0, margin / 1.2);
    if (keyboard) {
      // binary keys tapped like a human: pedals on for a fraction of a ~0.15 s period (pulse-width
      // modulation); steering held while Input's ramped value is short of what the line needs and
      // released once it is past it, each decision held for at least 3 frames (50 ms)
      pwmT = (pwmT + DT) % 0.15;
      const ph = pwmT / 0.15;
      const key = (x: number) => (x > 0.85 || ph < x ? 1 : 0);
      if (opts.kb && opts.steerTrack !== false) {
        if (latch > 0) latch--;
        else {
          const cur = opts.kb.steer, want = Math.abs(steer), sg = Math.sign(steer);
          let k = steerKey;
          if (want < 0.04) k = 0;
          else if ((cur !== 0 && Math.sign(cur) !== sg) || want > 0.97 || Math.abs(cur) < want - 0.03) k = sg;
          else if (Math.abs(cur) > want + 0.03) k = 0;
          if (k !== steerKey) { steerKey = k; latch = 2; }
        }
        steer = steerKey;
      } else steer = Math.sign(steer) * key(Math.abs(steer));
      throttle = key(throttle);
      brake = key(brake);
    }
    return { throttle, brake, steer, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false };
  };
}
