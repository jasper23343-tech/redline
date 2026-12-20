import * as THREE from 'three';
import type { CarTelemetry, DriverInput } from '../core/types';
import type { TrackData } from '../world/TrackData';
import type { Vehicle } from '../car/Vehicle';
import type { LapState } from './LapTimer';
import type { Ghost } from './Ghost';
import { tyreGrip, type Compound, applyDriftSetup, applySetup, COMPOUND, setFuel, type CarSetup } from './Setup';
import { DRIFT_ATTACK_SECONDS, ENDURANCE_HOURS, OPEN_HOURS, type ModeDef } from './modes';
import { recordsFor, saveProfile, XP, type Profile } from './Profile';

/** drift scoring */
const DRIFT = {
  minAngle: 12,       // degrees of body slip before a slide scores
  minSpeed: 8,        // m/s
  rate: 0.35,         // points per (degree over the minimum) per (m/s) per second
  comboEvery: 1.5,    // s of unbroken sliding per +0.25 combo
  comboMax: 5,
  bankAfter: 1.2,     // s out of a slide before the chain is banked
  spinAngle: 110,     // degrees: past this the chain is lost
  offLimit: 0.3,      // s off the road before the chain is lost
};

/** endurance consumption and pit stops */
const ENDURO = {
  burn: 0.045,        // l/s at full throttle and full revs
  wearPerG: 2.2e-4,   // tyre life per second per g of combined acceleration (medium)
  wearBase: 4e-5,     // per second, just rolling
  gripLoss: 0.14,     // grip lost on fully worn tyres
  pitBefore: 300,     // tracks without a pit lane: the box is the main straight, m before the line
  pitAfter: 150,      // ... and after it
  tyreTime: 6,        // s for four tyres
  fuelRate: 2.5,      // l/s from the rig
};

export interface DriftView { score: number; chain: number; combo: number; angle: number; drifting: boolean; lost: number; timeLeft: number | null }
export interface EnduranceView { lap: number; laps: number; fuel: number; fuelLaps: number | null; wear: number; hour: number; pit: number | null; pitStops: number; elapsed: number; inBox: boolean }

export interface SessionResult {
  title: string;
  headline: [string, string];
  lines: [string, string][];
  xp: number;
  record: boolean;
}

export interface SessionHooks {
  setHour(hour: number): void;
}

const fmt = (t: number | null) => {
  if (t === null || !isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
};
const pts = (n: number) => Math.round(n).toLocaleString('en-US');

/**
 * One run of a mode: applies its rules, scores drifts, burns fuel and wears tyres, records and replays the
 * ghost, and adds up XP. main.ts owns the car, the clock and the lap timer; the session only reads them.
 */
export class Session {
  mode!: ModeDef;
  variant = '';
  result: SessionResult | null = null;
  drift: DriftView | null = null;
  endurance: EnduranceView | null = null;

  fit(c: Compound) {
    this.setup.compound = c;
    this.vehicle.gripScale = tyreGrip(c, this.vehicle.wetness);
    this.vehicle.repair();
    this.wear = 0;
  }
  requestFuel = false;
  private setup!: CarSetup;
  private xp = 0;
  private km = 0;
  private lapsDone = 0;
  private prevLap = 1;
  private prevBest: number | null = null;
  private prevCurrent = 0;
  private lapBest: number | null = null;
  private pb = false;
  // drift
  private slideTime = 0; private calmTime = 0; private offTime = 0; private bestChain = 0;
  // endurance
  private fuelL = 0; private wear = 0; private hourSent = -1; private pitLeft = 0; private pitFuel = 0;
  private lapStartFuel = 0; private fuelPerLap: number | null = null; private elapsed = 0; private outOfFuel = 0;

  constructor(
    private readonly track: TrackData,
    private readonly vehicle: Vehicle,
    private readonly carObject: THREE.Object3D,
    private readonly ghost: Ghost,
    private readonly profile: Profile,
    private readonly hooks: SessionHooks,
    /** where this car's records on this circuit are kept (recordKey in car/cars.ts) */
    private readonly recordKey: string,
  ) {}

  get active() { return !!this.mode && !this.result; }
  get ghostOn() { return !!this.mode?.rules.ghost && this.variant === 'ghost'; }

  start(mode: ModeDef, variant: string, setup: CarSetup, lap: LapState) {
    this.mode = mode; this.variant = variant; this.setup = {...setup}; this.requestFuel = false; this.result = null;
    this.xp = 0; this.km = 0; this.lapsDone = 0; this.prevLap = lap.lap; this.prevBest = lap.best; this.prevCurrent = 0;
    this.lapBest = null; this.pb = false;
    applySetup(this.vehicle, setup, mode.rules.tc);
    this.ghost.begin();
    this.ghost.object.visible = false;
    this.drift = null; this.endurance = null;
    if (mode.rules.drift) {
      applyDriftSetup(this.vehicle);
      this.drift = { score: 0, chain: 0, combo: 1, angle: 0, drifting: false, lost: 0, timeLeft: variant === 'attack' ? DRIFT_ATTACK_SECONDS : null };
      this.slideTime = 0; this.calmTime = 0; this.offTime = 0; this.bestChain = 0;
    }
    if (mode.rules.endurance) {
      this.fuelL = setup.fuel; this.wear = 0; this.pitLeft = 0; this.elapsed = 0; this.outOfFuel = 0;
      this.lapStartFuel = this.fuelL; this.fuelPerLap = null; this.hourSent = -1;
      this.endurance = { lap: 1, laps: Number(variant) || 3, fuel: this.fuelL, fuelLaps: null, wear: 0, hour: ENDURANCE_HOURS.start, pit: null, pitStops: 0, elapsed: 0, inBox: false };
      this.hooks.setHour(ENDURANCE_HOURS.start);
    }
    if (mode.id === 'open') this.hooks.setHour(OPEN_HOURS[variant] ?? OPEN_HOURS.day);
    this.profile.lastMode = mode.id; this.profile.lastVariant = variant;
    saveProfile(this.profile);
  }

  /** the time-of-day setting was just re-applied: put the mode's own clock back */
  refreshHour() {
    if (!this.active) return;
    if (this.endurance) this.hourSent = -1;
    else if (this.mode.id === 'open') this.hooks.setHour(OPEN_HOURS[this.variant] ?? OPEN_HOURS.day);
  }

  /** what the car may do this frame: no throttle on an empty tank or while the crew works */
  filter(di: DriverInput): DriverInput {
    const e = this.endurance;
    if (!e) return di;
    if (e.pit !== null) return { ...di, throttle: 0, brake: 1 };
    if (this.fuelL <= 0) return { ...di, throttle: 0 };
    return di;
  }

  update(dt: number, tel: CarTelemetry, lap: LapState) {
    if (!this.active) return;
    const v = Math.abs(tel.speed);
    this.km += (v * dt) / 1000;
    if (this.mode.rules.lapTimer) this.laps(lap);
    if (this.drift) this.updateDrift(dt, tel);
    if (this.endurance) this.updateEndurance(dt, tel, lap);
    if (this.ghostOn) this.ghost.play(lap.current);
  }

  private laps(lap: LapState) {
    if (lap.lap > this.prevLap) {
      this.lapsDone += lap.lap - this.prevLap;
      this.xp += XP.lap * (lap.lap - this.prevLap);
      if (lap.last !== null && (this.lapBest === null || lap.last < this.lapBest)) this.lapBest = lap.last;
      if (lap.best !== null && lap.best !== this.prevBest && lap.best === lap.last) {
        this.pb = true; this.xp += XP.personalBest;
        this.ghost.commit();
      }
      this.prevBest = lap.best;
      this.prevLap = lap.lap;
      this.ghost.begin();
    } else if (this.prevCurrent === 0 && lap.current > 0) {
      this.ghost.begin();
    }
    this.prevCurrent = lap.current;
    if (lap.current > 0) this.ghost.record(lap.current, this.carObject);
  }

  private updateDrift(dt: number, tel: CarTelemetry) {
    const d = this.drift!;
    const angle = Math.abs(THREE.MathUtils.radToDeg(this.vehicle.beta));
    const v = Math.abs(tel.speed);
    d.angle = angle;
    if (d.lost > 0) d.lost = Math.max(0, d.lost - dt);
    this.offTime = tel.onTrack ? 0 : this.offTime + dt;
    const lose = d.chain > 0 && (this.offTime > DRIFT.offLimit || tel.impact > 2 || angle > DRIFT.spinAngle);
    if (lose) {
      d.chain = 0; d.combo = 1; this.slideTime = 0; d.lost = 1.2; d.drifting = false;
    } else if (angle > DRIFT.minAngle && v > DRIFT.minSpeed && tel.onTrack && angle < DRIFT.spinAngle) {
      d.drifting = true; this.calmTime = 0; this.slideTime += dt;
      d.combo = Math.min(DRIFT.comboMax, 1 + 0.25 * Math.floor(this.slideTime / DRIFT.comboEvery));
      d.chain += (angle - DRIFT.minAngle) * v * DRIFT.rate * d.combo * dt;
    } else {
      d.drifting = false;
      this.calmTime += dt;
      if (d.chain > 0 && this.calmTime > DRIFT.bankAfter) this.bank();
    }
    if (d.timeLeft !== null) {
      d.timeLeft = Math.max(0, d.timeLeft - dt);
      if (d.timeLeft === 0) { this.bank(); this.finish(); }
    }
  }

  private bank() {
    const d = this.drift!;
    d.score += d.chain;
    this.bestChain = Math.max(this.bestChain, d.chain);
    d.chain = 0; d.combo = 1; this.slideTime = 0;
  }

  /** centre of the car inside the painted box in the pit lane (or, on a track without one, on the main straight) */
  private inPitBox(tel: CarTelemetry) {
    const T = this.track, P = T.pit, L = T.length;
    if (!P) return tel.s > L - ENDURO.pitBefore || tel.s < ENDURO.pitAfter;
    const ds = T.wrap(tel.s - P.box + L / 2) - L / 2;
    const e = Math.abs(tel.t) - T.halfWidth(tel.s);
    return Math.abs(ds) < 3.6 && Math.sign(tel.t) === P.side && e > P.width - 4.3 && e < P.width;
  }

  private updateEndurance(dt: number, tel: CarTelemetry, lap: LapState) {
    const e = this.endurance!;
    const v = Math.abs(tel.speed);
    this.elapsed += dt;
    // fuel and tyres
    if (e.pit === null) {
      this.fuelL = Math.max(0, this.fuelL - ENDURO.burn * tel.throttle * (tel.rpm / tel.maxRpm) * dt);
      const g = Math.hypot(tel.gLat, tel.gLong);
      this.wear = Math.min(1, this.wear + (ENDURO.wearBase + ENDURO.wearPerG * g) * COMPOUND[this.setup.compound].wear * dt * (v > 1 ? 1 : 0));
    }
    setFuel(this.vehicle, this.fuelL);
    this.vehicle.gripScale = tyreGrip(this.setup.compound, this.vehicle.wetness) * (1 - ENDURO.gripLoss * Math.pow(this.wear, 1.3));
    // pit stop: stop in the box, the crew fills the tank to the garage setting and fits new tyres
    e.inBox = this.inPitBox(tel);
    if (e.pit !== null) {
      this.pitLeft -= dt;
      this.fuelL = Math.min(this.setup.fuel, this.fuelL + ENDURO.fuelRate * dt);
      e.pit = Math.max(0, this.pitLeft);
      if (this.pitLeft <= 0) { e.pit = null; this.fuelL = Math.max(this.fuelL, this.pitFuel); this.wear = 0; e.pitStops++; }
    } else if (e.inBox && v < 1 && this.requestFuel) {
      this.requestFuel = false;
      this.pitFuel = this.setup.fuel;
      this.pitLeft = Math.max(ENDURO.tyreTime, (this.setup.fuel - this.fuelL) / ENDURO.fuelRate);
      e.pit = this.pitLeft;
    }
    // fuel use per lap, for the "laps of fuel" readout
    if (lap.lap !== e.lap) {
      const used = this.lapStartFuel - this.fuelL;
      if (used > 0.5) this.fuelPerLap = used;
      this.lapStartFuel = this.fuelL;
    }
    if (e.pit !== null) this.lapStartFuel = this.fuelL;
    e.lap = lap.lap;
    e.fuel = this.fuelL;
    e.fuelLaps = this.fuelPerLap ? this.fuelL / this.fuelPerLap : null;
    e.wear = this.wear;
    e.elapsed = this.elapsed;
    // the clock: the sun sets over the whole distance
    const progress = Math.min(1, (this.lapsDone + (lap.current > 0 ? (lap.distance ?? 0) / this.track.length : 0)) / e.laps);
    e.hour = ENDURANCE_HOURS.start + (ENDURANCE_HOURS.end - ENDURANCE_HOURS.start) * progress;
    if (Math.abs(e.hour - this.hourSent) > 0.02) { this.hourSent = e.hour; this.hooks.setHour(e.hour); }
    // finish or retire
    if (this.lapsDone >= e.laps) { this.finish(); return; }
    this.outOfFuel = this.fuelL <= 0 && v < 0.5 && !e.inBox ? this.outOfFuel + dt : 0;
    if (this.outOfFuel > 3) this.finish(true);
  }

  finishRace(race: import('./Race').Race) {
    this.lapsDone = race.laps;
    this.xp += XP.lap * race.laps;
    const result = this.finish();
    result.title = (race.director.realistic ? 'Realistic' : 'Arcade') + ' · ' + this.variant + ' · ' + race.laps + ' laps';
    result.headline = ['Finish position', 'P' + race.view.position + ' / ' + race.view.total];
    result.lines = race.standings().map(r => [r.pos + '   ' + r.name + ' · ' + r.car + (r.penalty ? ' (+' + r.penalty + 's)' : ''), r.gap]);
  }

  /** ends the session (time up, distance done, out of fuel, or the player quit) and banks XP */
  finish(retired = false): SessionResult {
    if (this.result) return this.result;
    const m = this.mode;
    this.ghost.object.visible = false;
    this.xp += this.km * XP.perKm;
    let headline: [string, string] = ['Distance', `${this.km.toFixed(1)} km`];
    const lines: [string, string][] = [];
    let record = false;
    if (this.drift) {
      if (this.drift.chain > 0) this.bank();
      const d = this.drift;
      this.xp += d.score * XP.driftPer;
      headline = [this.variant === 'attack' ? 'Score' : 'Best chain', pts(this.variant === 'attack' ? d.score : this.bestChain)];
      lines.push(['Best chain', pts(this.bestChain)]);
      const rec = recordsFor(this.profile, this.recordKey);
      if (this.variant === 'attack' && d.score > rec.driftBest) { rec.driftBest = d.score; record = d.score > 0; }
      if (this.bestChain > rec.driftChain) { rec.driftChain = this.bestChain; record = record || this.bestChain > 0; }
    } else if (this.endurance) {
      const e = this.endurance;
      const done = this.lapsDone >= e.laps;
      if (done) this.xp += XP.enduranceFinish;
      headline = done ? ['Race time', fmt(this.elapsed)] : ['Retired', retired ? 'Out of fuel' : `Lap ${e.lap} of ${e.laps}`];
      lines.push(['Laps', `${this.lapsDone} / ${e.laps}`], ['Best lap', fmt(this.lapBest)], ['Pit stops', String(e.pitStops)]);
      const rec = recordsFor(this.profile, this.recordKey), prev = rec.endurance[this.variant];
      if (done && (prev === undefined || this.elapsed < prev)) { rec.endurance[this.variant] = this.elapsed; record = true; }
      setFuel(this.vehicle, this.setup.fuel);
    } else if (m.rules.lapTimer) {
      headline = ['Best lap', fmt(this.lapBest)];
      lines.push(['Laps', String(this.lapsDone)]);
      record = this.pb;
    }
    lines.push(['Distance', `${this.km.toFixed(1)} km`]);
    const xp = Math.round(this.xp);
    this.profile.xp += xp;
    this.profile.km += this.km;
    this.profile.laps += this.lapsDone;
    saveProfile(this.profile);
    this.result = { title: m.title, headline, lines, xp, record };
    return this.result;
  }
}
