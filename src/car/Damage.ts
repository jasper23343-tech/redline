/**
 * Crash damage to the tyres. A hit's normal closing speed at the contact point decides it: a glancing
 * scrape along the armco does nothing, a firm hit starts a slow puncture, a big one bursts the tyre at
 * once. A deflating tyre loses grip, sinks its corner (the car leans and pulls that way), drags (rolling
 * resistance) and, near the rim, runs out of round (a once-per-turn vibration through the suspension).
 *
 * The state is `health` (the Vehicle's tyreHealth, wheel order 0 FL, 1 FR, 2 RL, 3 RR): 1 sound, 0 on the
 * rim. Every factor is exactly neutral (grip 1, drop 0, roll 1) while a tyre is sound, so a car that never
 * hits anything drives bit for bit as before.
 */

/** normal closing speed (m/s) below which a hit does no tyre damage */
export const HIT_MIN = 6;
/** at or above this (after the distance falloff) the tyre bursts at once */
export const HIT_BLOW = 12;
/** immediate pressure loss of a hit just under HIT_BLOW (the rest leaks away) */
const HIT_LOSS = 0.3;
/** leak rate (health/s) of a hit just under HIT_BLOW: flat in about half a minute */
const HIT_LEAK = 1 / 30;
/** hits on one tyre this close together (s) are one impact: several hull points, substeps, the rebound */
const COMBINE = 0.4;
/**
 * How far the support under a corner sinks on the rim (m). Stiff GT3 springs turn it into a diagonal
 * weight shift (1.5 cm takes ~20% of the corner's load off and onto the other diagonal; 2.5 cm took half,
 * enough for the diagonal to out-pull the rim's drag), so this is the effective drop of a rim still
 * riding on folded rubber; the model draws the rim lower (RIM_SAG).
 */
const RIM_DROP = 0.015;
/** how far a flat tyre's rim is drawn below a sound one (m): the tread spreads under it */
const RIM_SAG = 0.065;
/** out-of-round of a shredded tyre (m, peak): a once-per-turn bump */
const RIM_WOBBLE = 0.007;
/** friction of a rim on rubber shreds, as a factor on the slick's */
const RIM_GRIP = 0.3;
/** rolling resistance on the rim, as a factor on the slick's (the shreds flail and the rim digs in) */
const RIM_ROLL = 30;
/** the shreds flail harder with speed: the rim's drag doubles at this wheel speed (m/s) */
const SHRED_V = 30;
/** contacts nearer than this to a wheel (m, ground plane) take the full hit; beyond, it falls off */
const NEAR = 0.6;
/** other wheels within this much (m) of the nearest one's distance share the hit (a nose hit takes both fronts) */
const SHARE = 0.35;

export interface DamageWheel { readonly index: number; readonly car: { readonly x: number; readonly z: number } }

/** how much of a hit reaches a wheel `d` metres from the contact (1 near the wheel, 0.55 far along the door) */
const reach = (d: number) => Math.min(1, Math.max(0.55, 1 - 0.3 * (d - NEAR)));

export class TyreDamage {
  /** health lost per second (a slow puncture), per wheel */
  readonly leak = new Float32Array(4);
  /** per-wheel factors for the physics (neutral while sound) */
  readonly grip = new Float32Array([1, 1, 1, 1]);
  readonly roll = new Float32Array([1, 1, 1, 1]);
  readonly drop = new Float32Array(4);
  readonly wobble = new Float32Array(4);
  /** severity already applied by the current impact on each wheel, and the time since it */
  private readonly applied = new Float32Array(4);
  private readonly since = new Float32Array([1e3, 1e3, 1e3, 1e3]);
  /** the last hit, for the HUD / tests: wheel, closing speed after falloff, health after */
  last = { wheel: -1, v: 0, health: 1, seq: 0 };

  constructor(readonly health: Float32Array) {}

  /**
   * A hit at car-space point (x right, -z forward) with normal closing speed v (m/s): damages the
   * nearest tyre, and any other about as near (both fronts for a square nose hit). Returns true when a
   * tyre took damage.
   */
  hit(wheels: ReadonlyArray<DamageWheel>, local: { x: number; z: number }, v: number): boolean {
    if (!(v > HIT_MIN)) return false;
    let dMin = Infinity;
    for (const w of wheels) dMin = Math.min(dMin, Math.hypot(w.car.x - local.x, w.car.z - local.z));
    let any = false;
    for (const w of wheels) {
      const d = Math.hypot(w.car.x - local.x, w.car.z - local.z);
      if (d > dMin + SHARE) continue;
      // a hit on the other side of the car (centre line hits excepted) does not reach this tyre
      if (Math.abs(local.x) > 0.25 && Math.sign(local.x) !== Math.sign(w.car.x)) continue;
      if (this.damage(w.index, v * reach(d))) any = true;
    }
    return any;
  }

  /** one wheel takes a hit of effective closing speed ve */
  private damage(i: number, ve: number): boolean {
    const h = this.health;
    if (ve <= HIT_MIN || h[i] <= 0) return false;
    const sev = (ve - HIT_MIN) / (HIT_BLOW - HIT_MIN);
    // within one impact only the worst contact counts; a later, separate hit adds to the damage
    const prev = this.since[i] < COMBINE ? this.applied[i] : 0;
    if (sev <= prev) return false;
    if (prev === 0) this.since[i] = 0;
    this.applied[i] = sev;
    if (sev >= 1) {
      h[i] = 0; this.leak[i] = 0;
    } else {
      const ds = sev - prev;
      h[i] = Math.max(0, h[i] - HIT_LOSS * ds);
      this.leak[i] += HIT_LEAK * ds ** 1.5; // light knocks leak very slowly (flat after laps), hard ones in tens of seconds
    }
    this.last = { wheel: i, v: ve, health: h[i], seq: this.last.seq + 1 };
    this.refresh(i);
    return true;
  }

  /** advance slow punctures by dt seconds */
  step(dt: number) {
    const h = this.health;
    for (let i = 0; i < 4; i++) {
      this.since[i] += dt;
      if (this.leak[i] > 0 && h[i] > 0) {
        h[i] = Math.max(0, h[i] - this.leak[i] * dt);
        if (h[i] === 0) this.leak[i] = 0;
        this.refresh(i);
      }
    }
  }

  /** factor on wheel i's rolling resistance at wheel speed v (m/s): exactly 1 while sound */
  drag(i: number, v: number): number {
    const r = this.roll[i];
    return r === 1 ? 1 : r * (1 + Math.abs(v) / SHRED_V);
  }

  /** vertical offset (m, + = wheel centre lower) of wheel i at spin angle `spin` */
  lift(i: number, spin: number): number {
    const d = this.drop[i];
    return d === 0 ? 0 : d + this.wobble[i] * Math.sin(spin);
  }

  repair() {
    this.health.fill(1);
    this.leak.fill(0);
    this.applied.fill(0);
    this.since.fill(1e3);
    this.sync();
  }

  /** recompute the factors after `health` was written from outside (tests, a saved state) */
  sync() { for (let i = 0; i < 4; i++) this.refresh(i); }

  private refresh(i: number) {
    const f = 1 - Math.min(1, Math.max(0, this.health[i]));
    if (f === 0) {
      this.grip[i] = 1; this.roll[i] = 1; this.drop[i] = 0; this.wobble[i] = 0;
      return;
    }
    this.grip[i] = 1 - (1 - RIM_GRIP) * f ** 1.5;
    this.roll[i] = 1 + (RIM_ROLL - 1) * f * f;
    this.drop[i] = RIM_DROP * f ** 1.3;
    this.wobble[i] = tyreWobble(this.health[i]);
  }
}

/** how far the rim of a tyre at health h is drawn below a sound one (m, for the model) */
export function tyreSag(h: number): number {
  const f = 1 - Math.min(1, Math.max(0, h));
  return f === 0 ? 0 : RIM_SAG * f ** 1.3;
}
/** peak out-of-round (m) of a tyre at health h, once per turn */
export function tyreWobble(h: number): number {
  const f = 1 - Math.min(1, Math.max(0, h));
  return RIM_WOBBLE * f * f;
}
