import type { Garage } from '../club/Garage';
import { standingWater } from '../world/water';
import * as THREE from 'three';
import type { TrackData, Surface } from '../world/TrackData';
import type { DriverInput, CarTelemetry } from '../core/types';
import type { CarSpec, Vec3 } from './config';
import { TyreModel, type TyreForce } from './Tyre';
import { projectTrack } from './project';
import { TyreDamage, HIT_MIN } from './Damage';

/**
 * 6-DOF rigid-body GT3 car on the analytic Nordschleife surface.
 *
 * Fixed 480 Hz substeps, semi-implicit Euler for the body. Per substep:
 *   1. four struts raycast along body-down onto TrackData's surface (normal from finite differences)
 *   2. springs (preload + rate), digressive bump/rebound dampers, anti-roll bars, progressive bump stops
 *   3. tyres: relaxation-length transient slip + normalized combined-slip magic formula
 *   4. wheel spin, engine, clutch, LSD and brakes solved together, implicitly linearized in the tyre
 *      slip and projected Gauss-Seidel over the friction elements (stable at any speed incl. standstill)
 *   5. aero drag / downforce, gravity, integration, barrier and floor contacts
 */

export const PHYS_HZ = 480;
const H = 1 / PHYS_HZ;
const GRAV = 9.81;
const TO_RPM = 60 / (2 * Math.PI);
const FROM_RPM = (2 * Math.PI) / 60;

export interface VehicleAssists {
  transmission: 'auto' | 'manual';
  /** 0 = off, 1 (least) .. 5 (most intervention); 4 is the tuned default */
  abs: number;
  /** 0 = off, 1 (least) .. 5 (most intervention); 3 is the tuned default */
  tc: number;
  steeringAssist: boolean;
}

export const ABS_DEFAULT = 4;
export const TC_DEFAULT = 3;

/** telemetry with extra channels the car's own audio / cockpit / camera use */
export interface CarTelemetryEx extends CarTelemetry {
  limiter: boolean;
  shiftSeq: number;
  shiftCut: boolean;
  load: number;
  wheelLoad: number[];
  wheelSpeed: number[];
  wheelOmega: number[];
  roadRough: number;
  kerb: number;
  verge: number;
  steerAngle: number;
  wheelSteer: number;
  yawRate: number;
  accel: THREE.Vector3;
  airborne: number;
  brakeHeat: number[];
  impactSeq: number;
}

const SURF_GRIP: Record<Surface, number> = { asphalt: 1, concrete: 0.95, kerb: 0.9, verge: 0.55 };
/** share of a surface's grip a fully wet surface loses (slicks on wet asphalt; painted kerbs worst) */
const WET_LOSS: Record<Surface, number> = { asphalt: 0.24, concrete: 0.32, kerb: 0.45, verge: 0.3 };
const SURF_ROLL: Record<Surface, number> = { asphalt: 1, concrete: 1.15, kerb: 1.4, verge: 6.5 };

/** small-scale height texture the visual road does not model: kerb ripple, bumpy grass */
function surfaceTexture(surface: Surface, s: number, t: number): number {
  if (surface === 'kerb') return 0.007 * (0.5 + 0.5 * Math.sin(s * (2 * Math.PI / 0.9)));
  if (surface === 'verge') return 0.007 * Math.sin(s * 0.9 + t * 1.3) * Math.sin(s * 0.37 - t * 0.7) + 0.0025 * Math.sin(s * 5.3 + t * 3.1);
  return 0;
}

/**
 * The rear slick is wider than the front (GT3: 30/68-18 front, 31/71-18 rear): more grip and a stiffer
 * carcass that peaks at a smaller slip angle. This margin is what keeps a GT3 car's rear end planted at
 * the limit; with identical tyres the 57 % rear weight and its load sensitivity leave the rear axle with
 * less grip per kilogram than the front. (Candidate for CarSpec.tyre once the spec owner adds it.)
 */
const REAR_TYRE = { mu: 1.04, slipPeak: 0.7 };

/** steering input curve: road-wheel angle ~ |input|^gamma (soft around centre for keys and sticks) */
const STEER_GAMMA = 1.5;

/** stability-assisted steering (VehicleAssists.steeringAssist) */
const ASSIST = {
  yawDamp: 0.12,      // s: road-wheel angle (rad) per rad/s of body-slip rate, at speed
  dampV0: 20,         // m/s where the speed-scheduled damping starts ...
  dampVSpan: 25,      // ... and the span to full gain
  slideDamp: 0.15,    // s: extra damping as the rear axle works into its slip curve
  slideDampStart: 0.6,
  rateFilter: 0.03,   // s: low-pass on the body-slip rate
  follow: 0.5,        // key released: share of the front axle's direction of travel the wheels follow
  slideStart: 0.9,    // rear slip angle / its peak where the front starts to give up rotation
  slideSpan: 0.5,     // ... and the extra slide over which it reaches full counter
  slideCounter: 1.4,  // 1 = front slip into the slide goes to zero, > 1 = the front actively counters
  lockSlip: 0.031,    // rad: front minus rear slip angle at the limit, added to the kinematic lock
  escStart: 1.1,      // rear slip / peak where the stability brake starts ...
  escSpan: 0.6,       // ... and the extra slide to full intervention
  escTorque: 3000,    // N m on the outside front wheel at full intervention
};

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const smooth01 = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

class Wheel {
  readonly local = new THREE.Vector3();   // static wheel centre, body frame (relative to CG)
  readonly car = new THREE.Vector3();     // static wheel centre, car space
  readonly front: boolean;
  readonly side: number;                  // -1 left, +1 right
  radius: number;
  inertia: number;
  // suspension
  d = 0; dDot = 0; contact = false; load = 0; spring = 0; cosA = 1;
  // tyre
  omega = 0; spin = 0; ux = 0; uy = 0; fx = 0; fy = 0; rho = 0; vx = 0; vy = 0;
  slipRatio = 0; slipAngle = 0; steer = 0; grip = 1; surface: Surface = 'asphalt';
  hint = -1; s = 0; t = 0;
  readonly n = new THREE.Vector3(0, 1, 0);
  readonly hard = new THREE.Vector3();
  readonly cp = new THREE.Vector3();
  readonly fw = new THREE.Vector3();
  readonly rw = new THREE.Vector3();
  // solver scratch
  A = 1; M = 1; a = 0; b = 0; w = 0; cap = 0; lam = 0; damp = 0; sat = false;
  absFactor = 1; brakeTorque = 0; heat = 0;
  constructor(readonly index: number, pos: Vec3, cg: THREE.Vector3, radius: number, inertia: number, readonly tyre: TyreModel) {
    this.front = index < 2;
    this.side = index % 2 === 0 ? -1 : 1;
    this.car.set(pos[0], pos[1], pos[2]);
    this.local.copy(this.car).sub(cg);
    this.radius = radius;
    this.inertia = inertia;
  }
}

interface BodyState { pos: THREE.Vector3; quat: THREE.Quaternion }

// scratch
const _right = new THREE.Vector3(), _up = new THREE.Vector3(), _fwd = new THREE.Vector3();
const _F = new THREE.Vector3(), _T = new THREE.Vector3(), _r = new THREE.Vector3(), _v = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _q = new THREE.Quaternion(), _qi = new THREE.Quaternion();
const _tf: TyreForce = { fx: 0, fy: 0, rho: 0 };
const _proj = { s: 0, t: 0, i: 0 };
const _rgt = new THREE.Vector3();
const _ci = new THREE.Quaternion();
const _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _cv = new THREE.Vector3(), _cj = new THREE.Vector3();
const _ct = new THREE.Vector3(), _cr = new THREE.Vector3(), _cp = new THREE.Vector3(), _cn = new THREE.Vector3();

export class Vehicle {
  garage?: Garage;
  readonly spec: CarSpec;
  readonly tyre: TyreModel;                 // front slick
  readonly tyreR: TyreModel;                // rear slick (wider)
  readonly track: TrackData;
  readonly wheels: Wheel[] = [];
  readonly cg = new THREE.Vector3();        // CG in car space
  readonly hullLocal: THREE.Vector3[] = []; // collision points, body frame
  readonly floorLocal: THREE.Vector3[] = [];

  // rigid body state
  readonly pos = new THREE.Vector3();
  readonly quat = new THREE.Quaternion();
  readonly vel = new THREE.Vector3();
  readonly angVel = new THREE.Vector3();    // world frame
  readonly prev: BodyState = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  acc = 0;                                  // substep accumulator (s)

  readonly invI = new THREE.Vector3();
  readonly I = new THREE.Vector3();
  wheelbase = 2.65;
  frontZ = -1.15;
  rearZ = 1.5;
  private readonly hullCar: Vec3[];

  assists: VehicleAssists = { transmission: 'auto', abs: ABS_DEFAULT, tc: TC_DEFAULT, steeringAssist: true };
  /** tyre compound and wear: scales every tyre's friction */
  gripScale = 1;
  tow = 0;
  wallImpact = 0;
  /** crash damage: wall and car hits damage the tyre nearest the contact (off in the bot lap tests) */
  damageOn = true;
  /** per-wheel tyre health in wheel order (0 FL, 1 FR, 2 RL, 3 RR): 1 sound, 0 blown (on the rim) */
  readonly tyreHealth = new Float32Array([1, 1, 1, 1]);
  get blownCount(): number { let n = 0; for (const h of this.tyreHealth) if (h <= 0) n++; return n; }
  /** slow punctures and the per-wheel grip / drop / drag factors (src/car/Damage.ts) */
  readonly damage = new TyreDamage(this.tyreHealth);
  /** a hit at a car-space point (x right, -z forward) with closing speed v (m/s): damages the nearest tyre */
  hitTyre(local: { x: number; z: number }, v: number): void { if (this.damageOn) this.damage.hit(this.wheels, local, v); }
  /** sound tyres all round (pit service, car reset) */
  repair(): void { this.damage.repair(); }
  /** extra factor on the rear tyres' grip (drift setup: < 1 lets the rear step out) */
  rearGrip = 1;
  /** factor on the speed-tapered steering lock (drift setup: > 1 allows the angle a slide needs) */
  lockScale = 1;
  /** how wet the track is (0..1), from the weather */
  wetness = 0;
  /** pit limiter speed for where the car is (Infinity outside the pit lane) */
  pitCap = Infinity;

  // drivetrain
  engineW = 0;
  gear = 1;
  clutch = 0;                 // engagement 0..1
  clutchLocked = false;
  clutchTorque = 0;
  limiterCut = false;
  shifting = false;
  shiftT = 0;
  shiftDur = 0;
  shiftTo = 1;
  shiftUp = true;
  engageRamp = 1;
  sinceShift = 10;
  shiftSeq = 0;
  tcFactor = 1;
  engineTorque = 0;
  // stability assist state
  beta = 0;                   // body slip angle at the CG (rad), + = moving to the right of the heading
  betaRate = 0;               // filtered d(beta)/dt (rad/s): yaw rate minus course rate, sign flipped
  rearSlide = 0;              // rear axle slip angle / its peak (1 = rear at the limit)
  slideDir = 0;               // direction the rear slide rotates the car: +1 right, -1 left
  esc = 0;                    // stability control intervention 0..1
  // controls
  steerAngle = 0;             // road wheel angle (rad), + right
  thr = 0;
  brk = 0;
  reverseByBrake = false;
  stopArmed = false;
  brakeHold = 0;
  // telemetry
  readonly telemetry: CarTelemetryEx;
  private frameImpact = 0;
  private impactSeq = 0;
  private hint = -1;
  private readonly sfSum = new THREE.Vector3();
  private sfCount = 0;
  private readonly accelFilt = new THREE.Vector3();
  private roughAcc = 0;

  constructor(spec: CarSpec, track: TrackData, hull: Vec3[]) {
    this.spec = spec;
    this.track = track;
    this.tyre = new TyreModel(spec.tyre);
    this.tyreR = new TyreModel(spec.tyre, REAR_TYRE);
    this.hullCar = hull;
    for (let i = 0; i < 4; i++) {
      this.wheels.push(new Wheel(i, spec.wheelPos[i], this.cg, spec.wheelRadius, spec.wheelInertia[i < 2 ? 0 : 1], i < 2 ? this.tyre : this.tyreR));
    }
    this.layout(spec.wheelPos);
    this.I.set(spec.inertia[0], spec.inertia[1], spec.inertia[2]);
    this.invI.set(1 / spec.inertia[0], 1 / spec.inertia[1], 1 / spec.inertia[2]);

    this.telemetry = {
      speed: 0, rpm: 0, maxRpm: spec.engine.limiter, shiftRpm: spec.engine.shiftRpm, gear: 1, gearCount: spec.gearbox.ratios.length,
      throttle: 0, brake: 0, steer: 0, absActive: false, tcActive: false, gLat: 0, gLong: 0,
      wheelSlip: [0, 0, 0, 0], wheelSurface: ['asphalt', 'asphalt', 'asphalt', 'asphalt'],
      s: 0, t: 0, position: new THREE.Vector3(), heading: 0, onTrack: true, pitLimiter: false, impact: 0,
      limiter: false, shiftSeq: 0, shiftCut: false, load: 0, wheelLoad: [0, 0, 0, 0], wheelSpeed: [0, 0, 0, 0], wheelOmega: [0, 0, 0, 0],
      roadRough: 0, kerb: 0, verge: 0, steerAngle: 0, wheelSteer: 0, yawRate: 0, accel: new THREE.Vector3(), airborne: 0,
      brakeHeat: [0, 0, 0, 0], impactSeq: 0,
    };
  }

  /** static corner load (N) */
  private preload(w: Wheel): number {
    const s = this.spec;
    const share = w.front ? s.frontWeight : 1 - s.frontWeight;
    return (s.mass * GRAV * share) / 2;
  }

  // ------------------------------------------------------------------ reset

  /** Pit assist follows the circuit surface and hands a rolling car back to the driver. */
  guidePit(s: number, t: number, speed: number, dt: number) {
    const fr = this.track.frameAt(s);
    this.prev.pos.copy(this.pos);
    this.prev.quat.copy(this.quat);
    const lateral = (t - this.telemetry.t) / Math.max(.01, dt);
    const forward = fr.tan.clone().multiplyScalar(Math.max(speed, 1)).addScaledVector(fr.right, clamp(lateral,-4,4)).normalize();
    const right = _right.crossVectors(forward,fr.up).normalize();
    this.quat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,fr.up,forward.clone().negate()));
    this.pos.copy(fr.pos).addScaledVector(fr.right,t);
    this.pos.y = this.track.surfaceHeight(s,t);
    this.pos.add(_a.copy(this.cg).applyQuaternion(this.quat));
    this.vel.copy(forward).multiplyScalar(speed);
    this.angVel.set(0,0,0);
    this.gear = Math.max(1,Math.round(speed/15));
    this.shifting = this.reverseByBrake = this.stopArmed = false;
    this.clutchLocked = false; this.clutch = this.brk = this.thr = 0;
    this.wallImpact = this.frameImpact = this.steerAngle = 0;
    this.pitCap = this.track.pitSpeedCap(s,t);
    for (const w of this.wheels) {
      w.omega = speed/w.radius; w.spin += w.omega*dt;
      w.ux = w.uy = w.dDot = 0; w.hint = -1; w.surface = 'asphalt';
    }
    this.updateTelemetry(dt);
    this.telemetry.s = s; this.telemetry.t = t;
  }

  reset(s: number, parked = false) {
    this.tow = 0;
    this.repair();
    const tr = this.track;
    s = tr.wrap(s);
    const fr = tr.frameAt(s);
    const m = new THREE.Matrix4().makeBasis(fr.right, fr.up, _a.copy(fr.tan).negate());
    this.quat.setFromRotationMatrix(m);
    // car-space origin on the road surface, CG above it
    this.pos.copy(this.cg).applyQuaternion(this.quat).add(fr.pos);
    this.pos.addScaledVector(fr.up, 0.01);
    if(parked && this.garage){
      this.quat.copy(this.garage.rotation);
      this.pos.copy(this.cg).applyQuaternion(this.quat).add(this.garage.spawn);
      this.pos.y+=.01;
    }
    this.vel.set(0, 0, 0);
    this.angVel.set(0, 0, 0);
    this.hint = -1;
    for (const w of this.wheels) {
      w.hint = -1; w.omega = 0; w.ux = 0; w.uy = 0; w.d = 0; w.dDot = 0; w.absFactor = 1; w.lam = 0; w.heat = 0;
    }
    this.engineW = this.spec.engine.idle * FROM_RPM;
    this.gear = 1; this.clutch = 0; this.clutchLocked = false; this.shifting = false; this.engageRamp = 1;
    this.sinceShift = 10; this.tcFactor = 1; this.limiterCut = false;
    this.steerAngle = 0; this.thr = 0; this.brk = 0;
    this.beta = 0; this.betaRate = 0; this.rearSlide = 0; this.slideDir = 0; this.esc = 0;
    this.reverseByBrake = false; this.stopArmed = false; this.brakeHold = 0;
    this.acc = 0;
    // settle onto the springs with the brakes on
    const hold: DriverInput = { throttle: 0, brake: 1, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false };
    for (let i = 0; i < 360; i++) this.substep(hold);
    this.vel.set(0, 0, 0);
    this.angVel.set(0, 0, 0);
    for (const w of this.wheels) { w.omega = 0; w.ux = 0; w.uy = 0; w.dDot = 0; }
    this.prev.pos.copy(this.pos);
    this.prev.quat.copy(this.quat);
    this.frameImpact = 0;
    this.sfSum.set(0, GRAV, 0); this.sfCount = 1;
    this.accelFilt.set(0, 0, 0);
    this.updateTelemetry(1 / 60);
  }

  // ------------------------------------------------------------------ public step

  step(dt: number, input: DriverInput) {
    if (input.shiftUp) this.requestShift(1);
    if (input.shiftDown) this.requestShift(-1);
    this.wallImpact = this.frameImpact = 0;
    this.sfSum.set(0, 0, 0); this.sfCount = 0; this.roughAcc = 0;
    this.damage.step(Math.min(dt, 0.1));
    this.acc += Math.min(dt, 0.1);
    let n = 0;
    while (this.acc >= H && n < 60) {
      this.prev.pos.copy(this.pos);
      this.prev.quat.copy(this.quat);
      this.substep(input);
      this.acc -= H;
      n++;
    }
    if (n >= 60) this.acc = 0;
    this.updateTelemetry(dt);
  }

  /** render interpolation factor between prev and current substep */
  get alpha() { return clamp(this.acc / H, 0, 1); }

  // ------------------------------------------------------------------ gearbox

  private ratio(g: number): number {
    const gb = this.spec.gearbox;
    if (g === 0) return 0;
    if (g < 0) return -gb.reverse * gb.final;
    return gb.ratios[g - 1] * gb.final;
  }

  private rearMeanOmega() { return (this.wheels[2].omega + this.wheels[3].omega) / 2; }

  requestShift(dir: 1 | -1) {
    if (this.shifting) return;
    const n = this.spec.gearbox.ratios.length;
    const v = Math.abs(this.vel.dot(_c.set(0, 0, -1).applyQuaternion(this.quat)));
    const from = this.gear;
    let to = from + dir;
    if (to > n || to < -1) return;
    if (from === 1 && to === 0 && v > 1.5) return;
    if (from === 0 && to === -1 && v > 1.0) return;
    if (from === -1 && to === 0) { this.gear = 0; this.reverseByBrake = false; this.shiftSeq++; return; }
    if (to >= 1 && from >= 1) {
      // over-rev protection on downshifts
      const wTarget = Math.abs(this.ratio(to) * this.rearMeanOmega()) * TO_RPM;
      if (dir < 0 && wTarget > this.spec.engine.limiter + 250) return;
      this.shifting = true;
      this.shiftUp = dir > 0;
      this.shiftT = 0;
      this.shiftDur = dir > 0 ? this.spec.gearbox.upTime : this.spec.gearbox.downTime;
      this.shiftTo = to;
      this.shiftSeq++;
      return;
    }
    // N <-> 1, N <-> R: dog engagement at (near) rest, auto clutch takes over
    this.gear = to;
    this.clutchLocked = false;
    this.clutch = Math.min(this.clutch, 0.2);
    this.sinceShift = 0;
    this.shiftSeq++;
  }

  private autoGearbox(inp: DriverInput, vFwd: number) {
    const a = this.assists;
    const eng = this.spec.engine;
    // auto reverse: stop, release the brake, then hold it
    if (a.transmission === 'auto') {
      const stopped = Math.abs(vFwd) < 0.4;
      if (!stopped && Math.abs(vFwd) > 1.0) this.stopArmed = false;
      if (this.gear >= 0) {
        if (stopped && inp.brake < 0.1) this.stopArmed = true;
        if (stopped && this.stopArmed && inp.brake > 0.5 && inp.throttle < 0.1) this.brakeHold += H; else this.brakeHold = 0;
        if (this.brakeHold > 0.35) {
          this.gear = -1; this.reverseByBrake = true; this.clutchLocked = false; this.clutch = 0; this.brakeHold = 0; this.shiftSeq++;
        }
        if (this.gear === 0 && inp.throttle > 0.1) { this.gear = 1; this.clutchLocked = false; this.shiftSeq++; }
      } else if (inp.throttle > 0.3 && Math.abs(vFwd) < 0.6) {
        this.gear = 1; this.reverseByBrake = false; this.clutchLocked = false; this.clutch = 0; this.shiftSeq++;
      }
    }
    if (a.transmission !== 'auto' || this.shifting || this.gear < 1 || this.sinceShift < 0.3) return;
    const n = this.spec.gearbox.ratios.length;
    const rpmW = Math.abs(this.ratio(this.gear) * this.rearMeanOmega()) * TO_RPM;
    const rpm = this.clutchLocked ? this.engineW * TO_RPM : rpmW;
    if (this.gear < n && rpm > eng.shiftRpm && this.thr > 0.2) { this.requestShift(1); return; }
    if (this.gear > 1) {
      const lower = (rpmW * this.ratio(this.gear - 1)) / this.ratio(this.gear);
      const braking = this.brk > 0.15;
      if ((braking && lower < 7900) ||
          (this.thr > 0.6 && rpmW < 5400 && lower < 8300) ||
          (!braking && this.thr <= 0.6 && rpmW < 3600 && lower < 7200)) this.requestShift(-1);
    }
  }

  // ------------------------------------------------------------------ controls

  private controls(inp: DriverInput, vFwd: number) {
    let thr = clamp(inp.throttle, 0, 1), brk = clamp(inp.brake, 0, 1);
    if (this.gear === -1 && this.reverseByBrake) { const t = thr; thr = brk; brk = t; }
    // hill hold (auto gearbox): stopped with no pedal input, the brakes hold the car instead of letting it
    // roll down the slope (on the Nordschleife's grades it reached 40 km/h backwards)
    // reverse is for getting out of a gravel trap, not a 60 km/h drag race: cut drive above ~25 km/h
    if (this.gear === -1 && vFwd < -7) thr = 0;
    if (this.assists.transmission === 'auto' && inp.throttle < 0.02 && inp.brake < 0.02 && Math.abs(vFwd) < 0.8) brk = 1;
    // pit limiter: holds the lane speed, and brakes the car down to it on the way in
    if (this.pitCap < Infinity) {
      const over = vFwd - this.pitCap;
      if (over > -1.5) thr = Math.min(thr, clamp(-over / 1.5, 0, 1));
      if (over > 1) brk = Math.max(brk, clamp(over / 6, 0, 0.8));
    }
    // Keep full keyboard pedal travel usable within a few metres of the doors.
    if(this.garage?.manoeuvring(this.pos)){
      const over=Math.abs(vFwd)-4;
      thr=Math.min(thr,clamp(-over,0,.55));
      if(over>0)brk=Math.max(brk,Math.min(.65,over*.4));
    }
    this.thr = thr; this.brk = brk;

    const st = this.spec.steering;
    const sIn = clamp(inp.steer, -1, 1);
    const V = Math.abs(vFwd);
    this.slipState(vFwd);
    // keyboard-friendly: soft response to light input, and the lock shrinks with speed so a full press
    // asks for roughly the grip limit instead of 24 degrees at motorway speed. Below ~90 km/h the
    // 1/(1 + V/7) taper would stop short of the limit (1.2 g at 60 km/h), so there the lock is the
    // kinematic angle for the limit radius plus the front/rear slip-angle difference at the limit.
    const lockV = this.lockAt(V);
    const shaped = Math.sign(sIn) * Math.pow(Math.abs(sIn), STEER_GAMMA);
    const raw = shaped * lockV;
    let target: number, rate: number;
    if (this.assists.steeringAssist) {
      // Stability-assisted steering (pad/keyboard style). Three layers on top of the driver's angle:
      //  1. yaw damper: steer against the rate the body slip angle changes. Zero in any steady state,
      //     so it never fights a held input; it trims the yaw overshoot of a sudden key press and
      //     catches the start of a slide before the driver could.
      //  2. with the key released the front wheels follow the front axle's direction of travel
      //  3. front slip limited to the tyre's peak, and in the direction that adds rotation only while
      //     the rear holds: as the rear axle slides past its peak the front may no longer pull the nose
      //     in (holding the key into a slide straightens the car instead of spinning it)
      const w = smooth01((V - 3) / 7);
      _a.set(0, 0, this.frontZ - this.cg.z).applyQuaternion(this.quat);
      _v.crossVectors(this.angVel, _a).add(this.vel);
      const vf = _v.dot(_fwd), vr = _v.dot(_right);
      const betaF = vf > 0.5 ? Math.atan(vr / vf) : 0;
      const aPk = Math.atan(this.tyre.tanAlphaPeak);
      // damper gain: scheduled with speed (the yaw mode loses damping as speed rises) and with how far
      // the rear is into its slip curve (catches a slide at any speed)
      const kd = ASSIST.yawDamp * smooth01((V - ASSIST.dampV0) / ASSIST.dampVSpan) +
        ASSIST.slideDamp * smooth01((this.rearSlide - ASSIST.slideDampStart) / 0.4);
      let cmd = raw + kd * this.betaRate + (1 - Math.abs(sIn)) * ASSIST.follow * betaF;
      const e = smooth01((this.rearSlide - ASSIST.slideStart) / ASSIST.slideSpan);
      let hi = aPk, lo = -aPk;
      if (this.slideDir > 0) hi = aPk * (1 - ASSIST.slideCounter * e);
      else if (this.slideDir < 0) lo = -aPk * (1 - ASSIST.slideCounter * e);
      cmd = clamp(cmd, betaF + lo, betaF + hi);
      target = w * cmd + (1 - w) * raw;
      rate = 2.2 / (1 + V / 14);
      if (Math.abs(target) < Math.abs(this.steerAngle) || Math.sign(target) !== Math.sign(this.steerAngle)) rate *= 1.8;
    } else {
      target = raw;
      rate = 2.6;
    }
    const d = target - this.steerAngle;
    const m = rate * H;
    this.steerAngle += d > m ? m : d < -m ? -m : d;
    this.steerAngle = clamp(this.steerAngle, -st.lock, st.lock);

    // ackermann
    const L = this.wheelbase, tw = Math.abs(this.wheels[1].car.x - this.wheels[0].car.x);
    const dl = this.steerAngle;
    if (Math.abs(dl) < 1e-5) { this.wheels[0].steer = this.wheels[1].steer = dl; }
    else {
      const R = L / Math.tan(Math.abs(dl));
      const inner = Math.atan(L / (R - tw / 2)), outer = Math.atan(L / (R + tw / 2));
      const k = st.ackermann, sg = Math.sign(dl), base = Math.abs(dl);
      const di = base + k * (inner - base), dO = base + k * (outer - base);
      // turning right (dl > 0): right wheel (1) is the inner one
      this.wheels[1].steer = sg * (dl > 0 ? di : dO);
      this.wheels[0].steer = sg * (dl > 0 ? dO : di);
    }
    this.wheels[2].steer = this.wheels[3].steer = 0;
  }

  /** road-wheel angle a full steering input asks for at forward speed V (m/s) */
  lockAt(V: number): number {
    const lock = this.spec.steering.lock;
    return Math.min(lock, Math.max(lock * this.lockScale / (1 + V / 7), this.limitLock(V)));
  }

  /** steering input (-1..1) that asks for road-wheel angle `angle` at the current speed: inverse of the input map */
  steerInputFor(angle: number): number {
    const V = Math.abs(this.telemetry.speed);
    return Math.sign(angle) * Math.pow(Math.min(1, Math.abs(angle) / this.lockAt(V)), 1 / STEER_GAMMA);
  }

  /** road-wheel angle for a steady turn at the grip limit at speed V (flat road, aero included) */
  private limitLock(V: number): number {
    const ae = this.spec.aero, v2 = Math.max(V * V, 1);
    const aLim = 0.95 * this.tyre.mu * (GRAV + (0.5 * ae.rho * ae.cla * v2) / this.spec.mass);
    return (this.wheelbase * aLim) / v2 + ASSIST.lockSlip;
  }

  /** body slip angle, its rate, and how far the rear axle is past its grip peak (stability assist inputs) */
  private slipState(vFwd: number) {
    const valid = vFwd > 2;
    const beta = valid ? Math.atan2(this.vel.dot(_right), vFwd) : 0;
    const db = valid && this.beta !== 0 ? clamp((beta - this.beta) / H, -4, 4) : 0;
    this.beta = beta;
    this.betaRate += (db - this.betaRate) * (H / ASSIST.rateFilter);
    // the rear axle's direction of travel is its slip angle (no rear steer)
    _a.set(0, 0, this.rearZ - this.cg.z).applyQuaternion(this.quat);
    _v.crossVectors(this.angVel, _a).add(this.vel);
    const rf = _v.dot(_fwd), rr = _v.dot(_right);
    const betaR = rf > 2 ? Math.atan(rr / rf) : 0;
    this.rearSlide = Math.abs(betaR) / Math.atan(this.tyreR.tanAlphaPeak);
    // rear moving out to the left rotates the car to the right
    this.slideDir = betaR < -1e-4 ? 1 : betaR > 1e-4 ? -1 : 0;
    // stability control: once the rear is clearly past its peak, brake the outside front wheel
    this.esc = this.assists.steeringAssist && vFwd > 5 ? smooth01((this.rearSlide - ASSIST.escStart) / ASSIST.escSpan) : 0;
  }

  // ------------------------------------------------------------------ substep

  private substep(inp: DriverInput) {
    const sp = this.spec, tr = this.track;
    const m = sp.mass;
    const q = this.quat;
    _right.set(1, 0, 0).applyQuaternion(q);
    _up.set(0, 1, 0).applyQuaternion(q);
    _fwd.set(0, 0, -1).applyQuaternion(q);
    const vFwd = this.vel.dot(_fwd);
    this.sinceShift += H;

    this.autoGearbox(inp, vFwd);
    this.controls(inp, vFwd);

    _F.set(0, -GRAV * m, 0);
    _T.set(0, 0, 0);
    const sf = this.sfSum; // specific force accumulator (non-gravity)

    // ---------------- suspension
    const W = this.wheels;
    for (const w of W) {
      w.hard.copy(w.local).applyQuaternion(q).add(this.pos);
      const pr = projectTrack(tr, w.hard.x, w.hard.z, w.hint >= 0 ? w.hint : this.hint, _proj);
      w.hint = pr.i; w.s = pr.s; w.t = pr.t;
      const s = pr.s, t = pr.t;
      const floor = this.garage?.ground(w.hard,w.n) ?? NaN;
      w.surface = Number.isFinite(floor) ? "asphalt" : tr.surfaceAt(s, t);
      w.grip = SURF_GRIP[w.surface] * this.gripScale * (w.front ? 1 : this.rearGrip) * (1 - this.wetness * WET_LOSS[w.surface]);
      // A tyre has less time to clear water as speed rises. Apply per wheel
      // so straddling a pool also affects the car's balance.
      if (this.wetness > .7 && w.surface === 'asphalt' && Math.abs(vFwd) > 15) {
        const edge = Math.min(1, Math.abs(t) / Math.max(.5, tr.halfWidth(s)));
        const water = standingWater(w.hard.x, w.hard.z, edge, this.wetness);
        const speed = Math.min(1, (Math.abs(vFwd) - 15) / 44);
        w.grip *= 1 - .17 * speed * speed * water * this.wetness;
      }
      w.grip *= this.damage.grip[w.index]; // a deflated tyre / bare rim (1 while sound)
      const h0 = Number.isFinite(floor) ? floor : this.groundNormal(s, t, w.n) + surfaceTexture(w.surface, s, t);
      const dist = (w.hard.y - h0) * w.n.y;
      const cosA = w.n.dot(_up);
      w.cosA = cosA;
      const d = cosA > 0.25 ? (w.radius - this.damage.lift(w.index, w.spin) - dist) / cosA : -1;
      _r.subVectors(w.hard, this.pos);
      _v.crossVectors(this.angVel, _r).add(this.vel);
      if (d < -sp.droop || cosA <= 0.25) {
        w.contact = false; w.d = -sp.droop; w.dDot = 0; w.spring = 0;
      } else {
        w.contact = true;
        w.d = d;
        const ax = w.front ? 0 : 1;
        const dDot = -_v.dot(w.n) / cosA;
        w.dDot = dDot;
        let S = this.preload(w) + sp.spring[ax] * d;
        if (d > sp.bumpStop) {
          // progressive rubber stop; travel past full bump is left to the floor contacts, so the force
          // stays bounded when the body lands on a strut sideways or upside down
          const x = Math.min(d - sp.bumpStop, 0.035);
          S += sp.bumpStopRate * x * (1 + x / 0.015);
        }
        const c = dDot > 0 ? sp.damperBump[ax] : sp.damperRebound[ax];
        const av = Math.abs(dDot), knee = sp.damperKnee;
        S += av < knee ? c * dDot : Math.sign(dDot) * c * (knee + sp.damperHighRatio * (av - knee));
        w.spring = S;
        this.roughAcc += av;
      }
    }
    // anti-roll bars
    for (let ax = 0; ax < 2; ax++) {
      const l = W[ax * 2], r = W[ax * 2 + 1];
      const f = sp.arb[ax] * (l.d - r.d);
      if (l.contact) l.spring += f;
      if (r.contact) r.spring -= f;
    }

    // ---------------- tyres: kinematics + linearization
    const eng = sp.engine;
    for (const w of W) {
      const tyre = w.tyre;
      w.load = w.contact ? Math.max(0, w.spring) / Math.max(0.3, w.cosA) : 0;
      // wheel heading on the ground plane
      const cs = Math.cos(w.steer), sn = Math.sin(w.steer);
      _a.copy(_fwd).multiplyScalar(cs).addScaledVector(_right, sn);
      w.fw.copy(_a).addScaledVector(w.n, -_a.dot(w.n)).normalize();
      w.rw.crossVectors(w.fw, w.n);
      w.cp.copy(w.hard).addScaledVector(_up, w.d).addScaledVector(w.n, -w.radius);
      _r.subVectors(w.cp, this.pos);
      _v.crossVectors(this.angVel, _r).add(this.vel);
      w.vx = _v.dot(w.fw);
      w.vy = _v.dot(w.rw);
      const avx = Math.abs(w.vx);
      const R = w.radius;
      if (w.load <= 0) {
        w.ux = 0; w.uy = 0; w.A = 1; w.a = 0; w.b = 0; w.damp = 0;
      } else {
        // lateral transient slip (implicit relaxation)
        w.uy = (w.uy - H * w.vy) / (1 + H * avx / tyre.sigmaY);
        w.A = 1 + H * avx / tyre.sigmaX;
        const F0 = tyre.force(w.ux, w.uy, w.load, w.grip, _tf).fx;
        const eps = tyre.uxPeak * 0.002;
        const kp = tyre.force(w.ux + eps, w.uy, w.load, w.grip, _tf).fx;
        const km = tyre.force(w.ux - eps, w.uy, w.load, w.grip, _tf).fx;
        const kloc = Math.max(0, (kp - km) / (2 * eps));
        const wLow = clamp(1 - avx / 4, 0, 1);
        // damped standstill model; off once the tyre saturates (the force is then friction-limited, not viscous)
        w.damp = w.sat ? 0 : 5.0 * w.load * wLow;
        const cx = w.damp;
        w.a = R * (F0 + (kloc * (w.ux * (1 - w.A) - H * w.vx)) / w.A - cx * w.vx);
        w.b = R * R * ((kloc * H) / w.A + cx);
      }
      w.M = w.inertia / H + w.b;
      w.w = (w.inertia * w.omega / H - w.a) / w.M;
    }

    // ---------------- engine
    const rpm = this.engineW * TO_RPM;
    const limiter = this.gear === -1 ? 5200 : eng.limiter;
    if (rpm > limiter) this.limiterCut = true;
    else if (rpm < limiter - 180) this.limiterCut = false;
    let thrE = this.gear === -1 ? this.thr * 0.5 : this.thr;
    if (this.limiterCut) thrE = 0;
    if (this.shifting && this.shiftUp) thrE = 0;
    // traction control trims engine torque
    thrE *= this.tcFactor;
    const idleThr = clamp((eng.idle + 60 - rpm) / 500, 0, 1) * 0.35;
    thrE = Math.max(thrE, idleThr);
    const full = this.torqueAt(rpm);
    const drag = rpm > 200 ? eng.dragBase + (eng.dragPerKrpm * rpm) / 1000 : 0;
    let Te = thrE * full - (1 - thrE) * drag;
    if (this.gear !== 0 && Te > 0) Te *= sp.gearbox.efficiency;
    this.engineTorque = Te;
    const Ie = eng.inertia;
    const Me = Ie / H;
    let we = this.engineW + (H * Te) / Ie;

    // ---------------- clutch / shift state
    const G = this.ratio(this.gear);
    let coupled = this.gear !== 0;
    let capC = 0;
    if (this.shifting) {
      this.shiftT += H;
      coupled = false;
      const target = Math.abs(this.ratio(this.shiftTo) * this.rearMeanOmega());
      we = this.engineW + (Math.max(target, eng.idle * FROM_RPM) - this.engineW) * (1 - Math.exp(-H / 0.014));
      if (this.shiftT >= this.shiftDur) {
        this.shifting = false; this.gear = this.shiftTo; this.engageRamp = 0.35; this.sinceShift = 0; this.clutchLocked = true; this.clutch = 1;
      }
    } else if (coupled) {
      const wm = this.rearMeanOmega();
      const drpm = Math.abs(G * wm) * TO_RPM;
      if (this.clutchLocked) {
        if (rpm < eng.idle + 120 && drpm < eng.idle + 120) this.clutchLocked = false;
      } else if (Math.abs(this.engineW - G * wm) * TO_RPM < 80 && drpm > eng.idle + 350) {
        this.clutchLocked = true;
      }
      let target: number;
      if (this.clutchLocked) target = 1;
      else {
        const lo = 1700 + 1600 * this.thr, hi = 3000 + 3700 * this.thr;
        target = smooth01((rpm - lo) / (hi - lo));
      }
      this.clutch += (target - this.clutch) * Math.min(1, H / 0.05);
      this.engageRamp = Math.min(1, this.engageRamp + H / 0.03);
      capC = sp.clutchTorque * this.clutch * this.clutch * this.engageRamp;
      if (capC < 1) coupled = false;
    }

    // ---------------- brakes, ABS, rolling resistance -> friction capacity per wheel
    const bt = sp.brakes;
    let absAny = false;
    // stability brake on the outside front: a rear sliding out to the left rotates the car right, so the
    // left front (0) is braked to pull the nose back
    const escWheel = this.esc > 0 ? (this.slideDir > 0 ? 0 : 1) : -1;
    // each ABS step away from the default moves the slip-ratio window by 12 %
    const absWin = 1 + 0.12 * (ABS_DEFAULT - this.assists.abs);
    for (const w of W) {
      const share = w.front ? bt.bias / 2 : (1 - bt.bias) / 2;
      const demand = this.brk * bt.torque * share + (w.index === escWheel ? this.esc * ASSIST.escTorque : 0);
      if (this.assists.abs > 0 && demand > 0.05 * bt.torque * share && Math.abs(w.vx) > 2.5 && w.load > 0) {
        const slip = (-(w.omega * w.radius - w.vx) * Math.sign(w.vx)) / Math.abs(w.vx);
        // cornering ABS: the slip-ratio target shrinks as the tyre's lateral slip uses up the friction
        // circle, so the car keeps steering under trail braking; the rear axle runs a little tighter
        const sy = Math.abs(w.uy) / w.tyre.uyPeak;
        const k = Math.sqrt(Math.max(0.12, 1.1 - sy * sy)) / 1.05 * (w.front ? 1 : 0.85);
        if (slip > 0.13 * k * absWin) w.absFactor -= H * 30;
        else if (slip < 0.08 * k * absWin) w.absFactor += H * 9;
        w.absFactor = clamp(w.absFactor, 0.04, 1);
      } else {
        w.absFactor = Math.min(1, w.absFactor + H * 9);
      }
      if (w.absFactor < 0.97 && this.brk > 0.05) absAny = true;
      w.brakeTorque = demand * w.absFactor;
      w.cap = w.brakeTorque + sp.tyre.rollingRes * SURF_ROLL[w.surface] * w.load * w.radius * this.damage.drag(w.index, w.omega * w.radius);
      w.lam = 0;
      w.heat += (Math.abs(w.omega) * w.brakeTorque * 1.2e-6 - w.heat * 0.18) * H;
    }
    this.telemetry.absActive = absAny;

    // ---------------- PGS: wheels + driveline
    const w2 = W[2], w3 = W[3];
    let lamC = 0, lamL = 0;
    const lsd = sp.lsd;
    const g2 = G / 2;
    for (let it = 0; it < 10; it++) {
      if (coupled) {
        const c = we - g2 * (w2.w + w3.w);
        const K = 1 / Me + g2 * g2 * (1 / w2.M + 1 / w3.M);
        const nl = clamp(lamC - c / K, -capC, capC);
        const dl = nl - lamC; lamC = nl;
        we += dl / Me; w2.w -= (g2 * dl) / w2.M; w3.w -= (g2 * dl) / w3.M;
      }
      {
        const tin = Math.abs(G * lamC);
        const capL = lsd.preload + (lamC < 0 ? lsd.power : lsd.coast) * tin;
        const c = w2.w - w3.w;
        const K = 1 / w2.M + 1 / w3.M;
        const nl = clamp(lamL - c / K, -capL, capL);
        const dl = nl - lamL; lamL = nl;
        w2.w += dl / w2.M; w3.w -= dl / w3.M;
      }
      for (const w of W) {
        const nl = clamp(w.lam - w.w * w.M, -w.cap, w.cap);
        const dl = nl - w.lam; w.lam = nl;
        w.w += dl / w.M;
      }
    }
    this.clutchTorque = -lamC;
    if (!this.shifting) this.engineW = Math.max(0, we);
    else this.engineW = we;
    if (!coupled && this.gear !== 0 && !this.shifting) {
      // the engine never stalls: anti-stall is the auto clutch, idle governor holds the revs
      this.engineW = Math.max(this.engineW, eng.idle * 0.85 * FROM_RPM);
    }
    if (this.gear === 0) this.engineW = Math.max(this.engineW, eng.idle * 0.85 * FROM_RPM);

    // traction control
    if (this.assists.tc > 0 && this.thr > 0.05) {
      // each TC step away from the default moves every threshold by 15 %
      const win = 1 + 0.15 * (TC_DEFAULT - this.assists.tc);
      // slip ratio limit plus a friction-circle limit: drive slip is only allowed while the rear tyre
      // still has grip left after the cornering force (power oversteer on corner exit); and no drive
      // at all to an axle already sliding past its peak slip angle
      let over = (this.rearSlide - win) / 0.25;
      const dir = Math.sign(G || 1);
      for (let i = 2; i < 4; i++) {
        const w = W[i];
        if (w.load <= 0) continue;
        const sl = ((w.omega * w.radius - w.vx) * dir) / Math.max(Math.abs(w.vx), 3);
        const sx = (w.ux * dir) / w.tyre.uxPeak, sy = w.uy / w.tyre.uyPeak;
        const rho = Math.hypot(sx, sy);
        const o = Math.max((sl - 0.11 * win) / 0.04, sx > 0.15 ? (rho - win) / 0.12 : 0);
        if (o > over) over = o;
      }
      if (over > 0) this.tcFactor -= H * (10 + 25 * Math.min(1, over));
      else this.tcFactor += H * 4;
      this.tcFactor = clamp(this.tcFactor, 0.08, 1);
    } else this.tcFactor = 1;
    this.telemetry.tcActive = this.tcFactor < 0.97;

    // ---------------- tyre forces with the new wheel speeds
    for (const w of W) {
      w.omega = w.w;
      w.spin += w.omega * H;
      if (w.spin > 1e4 || w.spin < -1e4) w.spin %= 2 * Math.PI;
      if (w.load <= 0) { w.fx = 0; w.fy = 0; w.rho = 0; w.slipRatio = 0; w.slipAngle = 0; continue; }
      const R = w.radius;
      w.ux = (w.ux + H * (w.omega * R - w.vx)) / w.A;
      const tyre = w.tyre;
      tyre.force(w.ux, w.uy, w.load, w.grip, _tf);
      let fx = _tf.fx + w.damp * (w.omega * R - w.vx);
      let fy = _tf.fy - w.damp * 0.6 * w.vy;
      const lim = tyre.muAt(w.load) * w.grip * w.load;
      const f2 = fx * fx + fy * fy;
      w.sat = f2 > lim * lim;
      if (w.sat) { const k = lim / Math.sqrt(f2); fx *= k; fy *= k; }
      w.fx = fx; w.fy = fy; w.rho = _tf.rho;
      // limit carcass wind-up at low speed (keeps standstill a damped spring, no rock-back)
      const avx = Math.abs(w.vx);
      const rhoLim = 1.25 + 3.75 * clamp(avx / 8, 0, 1);
      if (_tf.rho > rhoLim) { const k = rhoLim / _tf.rho; w.ux *= k; w.uy *= k; }
      w.slipRatio = (w.omega * R - w.vx) / Math.max(avx, 1);
      w.slipAngle = Math.atan2(-w.vy, Math.max(avx, 0.5));
      // apply to body: normal load through the strut, planar forces at roll-centre height
      _a.copy(w.n).multiplyScalar(w.load);
      _F.add(_a);
      _r.subVectors(w.hard, this.pos);
      _T.add(_b.crossVectors(_r, _a));
      _c.copy(w.fw).multiplyScalar(fx).addScaledVector(w.rw, fy);
      _F.add(_c);
      _r.subVectors(w.cp, this.pos).addScaledVector(_up, sp.rollCentre[w.front ? 0 : 1]);
      _T.add(_b.crossVectors(_r, _c));
    }

    // ---------------- aero
    const ae = sp.aero;
    const vmag = this.vel.length();
    if (vmag > 0.01) _F.addScaledVector(this.vel, -0.5 * ae.rho * ae.cda * vmag * (1 - 0.24 * this.tow));
    const vx = Math.max(0, vFwd);
    const down = 0.5 * ae.rho * ae.cla * vx * vx;
    if (down > 0) {
      _a.copy(_up).multiplyScalar(-down * ae.front);
      _r.set(0, 0, this.frontZ - this.cg.z).applyQuaternion(q);
      _F.add(_a); _T.add(_b.crossVectors(_r, _a));
      _a.copy(_up).multiplyScalar(-down * (1 - ae.front));
      _r.set(0, 0, this.rearZ - this.cg.z).applyQuaternion(q);
      _F.add(_a); _T.add(_b.crossVectors(_r, _a));
    }

    // ---------------- integrate
    sf.x += _F.x / m; sf.y += _F.y / m + GRAV; sf.z += _F.z / m; this.sfCount++;
    this.vel.addScaledVector(_F, H / m);
    // angular: body-frame Euler equations
    _qi.copy(q).invert();
    const tb = _a.copy(_T).applyQuaternion(_qi);
    const wb = _b.copy(this.angVel).applyQuaternion(_qi);
    const Iw = _c.set(this.I.x * wb.x, this.I.y * wb.y, this.I.z * wb.z);
    const gx = wb.y * Iw.z - wb.z * Iw.y, gy = wb.z * Iw.x - wb.x * Iw.z, gz = wb.x * Iw.y - wb.y * Iw.x;
    wb.x += (tb.x - gx) * this.invI.x * H;
    wb.y += (tb.y - gy) * this.invI.y * H;
    wb.z += (tb.z - gz) * this.invI.z * H;
    this.angVel.copy(wb).applyQuaternion(q);
    this.pos.addScaledVector(this.vel, H);
    const wv = this.angVel;
    _q.set(wv.x * H * 0.5, wv.y * H * 0.5, wv.z * H * 0.5, 0).multiply(q);
    q.set(q.x + _q.x, q.y + _q.y, q.z + _q.z, q.w + _q.w).normalize();

    // ---------------- contacts
    this.collideBarriers();
    this.collideGround();
  }

  /** road height at (s, t) and the surface normal (finite differences over the analytic cross-section) */
  private groundNormal(s: number, t: number, n: THREE.Vector3): number {
    const tr = this.track;
    const h0 = tr.surfaceHeight(s, t);
    const ds = 0.5, dt = 0.15;
    const hs = (tr.surfaceHeight(s + ds, t) - tr.surfaceHeight(s - ds, t)) / (2 * ds);
    const ht = (tr.surfaceHeight(s, t + dt) - tr.surfaceHeight(s, t - dt)) / (2 * dt);
    tr.rightAt(s, _rgt);
    const rx = _rgt.x, rz = _rgt.z, tx = rz, tz = -rx;
    n.set(-(hs * tx + ht * rx), 1, -(hs * tz + ht * rz)).normalize();
    return h0;
  }

  private torqueAt(rpm: number): number {
    const e = this.spec.engine;
    const r = e.rpm, t = e.torque;
    if (rpm <= r[0]) return t[0];
    for (let i = 1; i < r.length; i++) {
      if (rpm <= r[i]) { const f = (rpm - r[i - 1]) / (r[i] - r[i - 1]); return t[i - 1] + (t[i] - t[i - 1]) * f; }
    }
    return t[t.length - 1];
  }

  // ------------------------------------------------------------------ contacts

  /** world-frame inverse inertia applied to v (in place) */
  private invInertiaWorld(v: THREE.Vector3): THREE.Vector3 {
    _ci.copy(this.quat).invert();
    v.applyQuaternion(_ci);
    v.set(v.x * this.invI.x, v.y * this.invI.y, v.z * this.invI.z);
    return v.applyQuaternion(this.quat);
  }

  private applyImpulse(r: THREE.Vector3, j: THREE.Vector3) {
    this.vel.addScaledVector(j, 1 / this.spec.mass);
    this.angVel.add(this.invInertiaWorld(_e1.crossVectors(r, j)));
  }

  /** effective mass of the body at offset r along unit direction n */
  private effMass(r: THREE.Vector3, n: THREE.Vector3): number {
    const rn = this.invInertiaWorld(_e1.crossVectors(r, n));
    return 1 / (1 / this.spec.mass + n.dot(_e2.crossVectors(rn, r)));
  }

  /** impulse contact at body offset r against a surface with normal n; returns approach speed */
  private contact(r: THREE.Vector3, n: THREE.Vector3, restitution: number, friction: number, verticalFriction: number): number {
    _cv.crossVectors(this.angVel, r).add(this.vel);
    const vn = _cv.dot(n);
    if (vn >= 0) return 0;
    const jn = -(1 + restitution) * vn * this.effMass(r, n);
    _cj.copy(n).multiplyScalar(jn);
    _ct.copy(_cv).addScaledVector(n, -vn);
    _ct.y *= verticalFriction;
    const vtl = _ct.length();
    if (vtl > 1e-4) {
      _ct.multiplyScalar(1 / vtl);
      const jt = Math.min(vtl * this.effMass(r, _ct), friction * jn);
      _cj.addScaledVector(_ct, -jt);
    }
    this.applyImpulse(r, _cj);
    return -vn;
  }

  private collideBarriers() {
    const tr = this.track;
    const pc = projectTrack(tr, this.pos.x, this.pos.z, this.hint, _proj);
    this.hint = pc.i;
    // pit wall: two-sided, the car stays on whichever side of it its centre is
    const P = tr.pit, wallMid = P ? (P.wall[0] + P.wall[1]) / 2 : 0;
    const eC = P && Math.sign(pc.t) === P.side ? Math.abs(pc.t) - tr.halfWidth(pc.s) : -1e3;
    const nearWall = !!P && tr.pitWallAt(pc.s) && Math.abs(eC - wallMid) < 3.5;
    if (!nearWall && Math.abs(pc.t) < tr.barrierOffset(pc.s, pc.t) - 3.2) return;
    for (const hl of this.hullLocal) {
      _cr.copy(hl).applyQuaternion(this.quat);
      _cp.copy(_cr).add(this.pos);
      const p = projectTrack(tr, _cp.x, _cp.z, this.hint, _proj);
      const side = p.t < 0 ? -1 : 1;
      let pen = Math.abs(p.t) - tr.barrierOffset(p.s, side), dir = -side; // back toward the track
      const garageDepth=this.garage?.contact(_cp,_cn) ?? -1;
      if(garageDepth>=0)pen=garageDepth;
      if (pen <= 0 && nearWall && side === P!.side && tr.pitWallAt(p.s)) {
        const e = Math.abs(p.t) - tr.halfWidth(p.s);
        if (eC < wallMid) pen = e - P!.wall[0];
        else { pen = P!.wall[1] - e; dir = side; }
      }
      if (pen <= 0) continue;
      if(garageDepth<=0)tr.rightAt(p.s, _cn).multiplyScalar(dir);
      const v = this.contact(_cr, _cn, 0.2, 0.35, 0.3);
      this.wallImpact = Math.max(this.wallImpact, v);
      if (v > this.frameImpact) this.frameImpact = v;
      if (v > HIT_MIN) this.hitTyre({ x: hl.x + this.cg.x, z: hl.z + this.cg.z }, v);
      this.pos.addScaledVector(_cn, pen * 0.6);
    }
  }

  private collideGround() {
    const tr = this.track;
    const upY = _cn.set(0, 1, 0).applyQuaternion(this.quat).y;
    let need = upY < 0.92;
    if (!need) for (const w of this.wheels) if (w.d > this.spec.bumpStop + 0.01 || !w.contact) { need = true; break; }
    if (!need) return;
    for (const fl of this.floorLocal) {
      _cr.copy(fl).applyQuaternion(this.quat);
      _cp.copy(_cr).add(this.pos);
      const p = projectTrack(tr, _cp.x, _cp.z, this.hint, _proj);
      const floor = this.garage?.ground(_cp,_cn) ?? NaN;
      const h = Number.isFinite(floor) ? floor : this.groundNormal(p.s, p.t, _cn);
      const pen = (h - _cp.y) * _cn.y;     // depth along the surface normal
      if (pen <= 0) continue;
      const v = this.contact(_cr, _cn, 0.05, 0.45, 1);
      if (v > 1.5 && v > this.frameImpact) this.frameImpact = v;
      this.pos.addScaledVector(_cn, Math.min(pen, 0.05) * 0.5);
    }
  }

  // ------------------------------------------------------------------ telemetry

  private updateTelemetry(dt: number) {
    const T = this.telemetry;
    const q = this.quat;
    _right.set(1, 0, 0).applyQuaternion(q);
    _up.set(0, 1, 0).applyQuaternion(q);
    _fwd.set(0, 0, -1).applyQuaternion(q);
    T.speed = this.vel.dot(_fwd);
    T.rpm = this.engineW * TO_RPM;
    T.gear = this.shifting ? this.shiftTo : this.gear;
    T.throttle = this.thr;
    T.brake = this.brk;
    T.steer = this.steerAngle / this.spec.steering.lock;
    if (this.sfCount > 0) {
      const sf = _a.copy(this.sfSum).multiplyScalar(1 / this.sfCount);
      const ax = sf.dot(_right), ay = sf.dot(_up), az = sf.dot(_fwd);
      const k = 1 - Math.exp(-dt / 0.06);
      this.accelFilt.x += (ax - this.accelFilt.x) * k;
      this.accelFilt.y += (ay - this.accelFilt.y) * k;
      this.accelFilt.z += (az - this.accelFilt.z) * k;
      T.accel.copy(this.accelFilt);
      T.roadRough = this.roughAcc / this.sfCount / 4;
    }
    T.gLat = this.accelFilt.x / GRAV;
    T.gLong = this.accelFilt.z / GRAV;
    let verge = 0, kerb = 0, air = 0;
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i];
      T.wheelSlip[i] = w.load > 0 ? w.rho : 0;
      T.wheelSurface[i] = w.surface;
      T.wheelLoad[i] = w.load;
      T.wheelSpeed[i] = w.omega * w.radius;
      T.wheelOmega[i] = w.omega;
      T.brakeHeat[i] = Math.min(1, w.heat);
      if (w.surface === 'verge') verge++;
      if (w.surface === 'kerb' && w.contact) kerb++;
      if (!w.contact || w.load <= 0) air++;
    }
    T.verge = verge / 4;
    T.kerb = kerb / 4;
    T.airborne = air;
    const p = projectTrack(this.track, this.pos.x, this.pos.z, this.hint, _proj);
    this.hint = p.i;
    T.s = p.s;
    T.t = p.t;
    T.position.copy(this.pos);
    T.heading = Math.atan2(_fwd.z, _fwd.x);
    T.onTrack = verge < 2;
    this.pitCap = this.track.pitSpeedCap(p.s, p.t);
    T.pitLimiter = this.pitCap < Infinity;
    T.impact = this.frameImpact;
    if (this.frameImpact > 1.5) this.impactSeq++;
    T.impactSeq = this.impactSeq;
    T.limiter = this.limiterCut;
    T.shiftSeq = this.shiftSeq;
    T.shiftCut = this.shifting;
    const full = this.torqueAt(T.rpm);
    T.load = clamp(this.engineTorque / Math.max(100, full), -1, 1);
    T.steerAngle = this.steerAngle;
    T.wheelSteer = (this.steerAngle / this.spec.steering.lock) * (this.spec.steering.wheelLockDeg * Math.PI / 180);
    T.yawRate = this.angVel.dot(_up);
  }

  /** wheel centre offset along the strut (m, + = compressed) and visual data for the renderer */
  wheelVisual(i: number) {
    const w = this.wheels[i];
    return { d: w.d, steer: w.steer, spin: w.spin, omega: w.omega, contact: w.contact, heat: w.heat };
  }

  /**
   * Wheel / CG / hull geometry from static wheel centres (car space). Called with the spec at
   * construction and again with the visual model's wheel nodes once it loads.
   */
  layout(wp: ReadonlyArray<Vec3>) {
    const spec = this.spec;
    const zF = (wp[0][2] + wp[1][2]) / 2, zR = (wp[2][2] + wp[3][2]) / 2;
    this.frontZ = zF; this.rearZ = zR;
    this.wheelbase = zR - zF;
    this.cg.set(0, spec.cgHeight, zF + (1 - spec.frontWeight) * this.wheelbase);
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i];
      w.car.set(wp[i][0], wp[i][1], wp[i][2]);
      w.local.copy(w.car).sub(this.cg);
    }
    this.hullLocal.length = 0;
    for (const p of this.hullCar) this.hullLocal.push(new THREE.Vector3(p[0], p[1], p[2]).sub(this.cg));
    const fl: Vec3[] = [[-0.75, 0.1, zF - 0.55], [0.75, 0.1, zF - 0.55], [-0.75, 0.12, zR + 0.4], [0.75, 0.12, zR + 0.4], [0, 0.08, (zF + zR) / 2],
      [-0.55, 1.2, -0.2], [0.55, 1.2, -0.2], [-0.55, 1.15, 0.45], [0.55, 1.15, 0.45]];
    this.floorLocal.length = 0;
    for (const p of fl) this.floorLocal.push(new THREE.Vector3(p[0], p[1], p[2]).sub(this.cg));
  }
}
