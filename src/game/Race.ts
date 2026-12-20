import { draft, PitPilot } from './Racecraft';
import { recommendedTyre, tyreGrip } from './Setup';
import { RaceDirector } from './RaceDirector';
import * as THREE from 'three';
import type { DriverInput } from '../core/types';
import type { TrackData } from '../world/TrackData';
import type { Vehicle } from '../car/Vehicle';
import { badge, GT_ENTRIES, playerEntry, teamEntry, type Entry } from './Teams';
import { type Car } from '../car/cars';
import { AiDriver, HOLD, collide, racecraft, type Racer } from './AI';

/**
 * A race against AI opponents: a staggered grid behind the start line, a five-light start, N laps from the
 * line, live positions by distance covered, and a finishing order with gaps. The player's car is one of the
 * racers; main.ts steps it, the race steps the others and the contact between all of them.
 */

export type RacePhase = 'grid' | 'lights' | 'racing';

export interface RaceView {
  phase: RacePhase;
  /** start lights lit, 0..5 */
  lights: number;
  /** seconds since the lights went out (0 before) */
  clock: number;
  position: number;
  total: number;
  lap: number;
  laps: number;
  /** seconds to the car one place ahead / behind (null when there is none) */
  ahead: number | null;
  behind: number | null;
  finished: boolean;
}

export interface Standing {
  penalty: number;
  pos: number;
  name: string;
  car: string;
  you: boolean;
  /** race time, or an estimate for a car still running when the player finished */
  time: number;
  gap: string;
  best: number | null;
}

export interface RaceOptions {
  team?: string; damage?: boolean;
  realistic?: boolean;
  engineer?: boolean;
  compound?: import('./Setup').Compound;
  laps: number;
  /** AI cars on the grid */
  rivals?: number;
  /** grid slot the player starts in (0 = pole) */
  playerSlot?: number;
  /** 0..1 scale on the grip the AI drives to; each driver varies a little around it */
  skill?: number;
}

const DRIVERS = ['L. Moretti', 'J. Okafor', 'A. Lindqvist', 'K. Sato', 'M. Duarte', 'E. Brandt', 'R. Varga'];
/** each driver's skill, as a factor on the race's: a spread so the field strings out */
const SPREAD = [1.0, 0.985, 0.995, 0.975, 0.99, 0.98, 0.97];

/** the grid's front slot is this far before the line (the player's practice start) */
export const GRID_FRONT = 60;
const ROW = 8;       // metres between consecutive (staggered) slots
const COLUMN = 2.6;  // metres either side of the centreline

const _f = new THREE.Vector3();

/**
 * Puts a car that `reset(s)` just placed on the centreline `t` metres to the side, and lets it settle there
 * with the brakes on.
 */
export function placeAcross(v: Vehicle, s: number, t: number) {
  if (t === 0) return;
  const tr = v.track;
  tr.rightAt(s, _f).normalize();
  const dy = tr.surfaceHeight(s, t) - tr.surfaceHeight(s, 0);
  v.pos.addScaledVector(_f, t);
  v.pos.y += dy;
  v.prev.pos.copy(v.pos);
  for (let k = 0; k < 30; k++) v.step(1 / 60, HOLD);
  v.vel.set(0, 0, 0); v.angVel.set(0, 0, 0);
  v.prev.pos.copy(v.pos); v.prev.quat.copy(v.quat);
}

export class Race {
  readonly crews: RaceDirector[];
  private readonly pilots: PitPilot[];
  private readonly fault: Float32Array;
  readonly director: RaceDirector;
  get classifiedIn() { return Math.max(0, (this.finish[this.slot] ?? 0) - this.view.clock); }

  private readonly splits = new Map<number,number>();
  get tow() { return this.player.vehicle.tow; }

  board() {
    const order = this.order();
    return order.map((i, rank) => {
      const gap = this.progress[order[0]] - this.progress[i];
      const time = this.finish[i];
      const crew = this.crews[i], r = this.racers[i];
      const pit = r.ai && this.pilots[this.drivers.indexOf(r.ai)].active && this.track.pitU(r.vehicle.telemetry.s) >= 0;
      const marker = this.progress[i]/5, lower = Math.floor(marker);
      const a = this.splits.get(lower), b = this.splits.get(lower+1);
      const split = a === undefined || b === undefined ? null : a+(b-a)*(marker-lower);
      const interval = this.view.clock < 6 ? '+' + Math.round(gap) + 'm'
        : '+' + (split === null ? gap/Math.max(10,r.vehicle.telemetry.speed) : Math.max(0,this.view.clock-split)).toFixed(2);
      return { name: r.name, you: i === this.slot, compound: crew.compound, penalty: time !== null ? crew.totalPenalty : crew.penalty,
        color: this.entries[i].color, short:this.entries[i].short, logo:badge(this.entries[i].team), teamName:this.entries[i].team?.name,
        gap: time !== null ? 'FIN' : crew.service ? crew.service.toFixed(1)+'s' : pit || r.vehicle.telemetry.pitLimiter ? 'PIT' : !rank ? 'Leader' : gap >= this.track.length ? '+' + Math.floor(gap / this.track.length) + 'L' : interval };
    });
  }

  readonly entries: Entry[];
  readonly racers: Racer[];
  readonly drivers: AiDriver[];
  readonly view: RaceView;
  readonly laps: number;
  private readonly track: TrackData;
  private readonly player: Racer;
  /** distance covered from the line (negative on the grid) */
  private readonly progress: Float64Array;
  private readonly lastS: Float64Array;
  private readonly finish: (number | null)[];
  private readonly best: (number | null)[];
  private readonly lapStart: Float64Array;
  private readonly contact: Float32Array;
  private readonly slot: number;
  private phaseT = 0;
  private hold: number;
  private results: Standing[] | null = null;

  constructor(track: TrackData, player: { car: Car; vehicle: Vehicle }, o: RaceOptions) {
    this.track = track;
    this.director = new RaceDirector(player.vehicle, o);
    this.laps = o.laps;
    this.director.manual = true;
    const owner = playerEntry(player.car,o.team);
    const pool = GT_ENTRIES.filter(t => t.car !== player.car.id);
    for (let i=pool.length-1; i>0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]] = [pool[j],pool[i]];
    }
    const rivals = pool.slice(0, Math.min(DRIVERS.length, o.rivals ?? 5));
    const field = rivals.map(t => teamEntry(t,0));
    const skill = o.skill ?? 0.95;
    this.drivers = field.map((e, i) => new AiDriver(e.car, track, skill * SPREAD[i % SPREAD.length]));
    this.player = { name: 'You', car: player.car, vehicle: player.vehicle, ai: null };
    const ais: Racer[] = this.drivers.map((d, i) => ({ name: DRIVERS[i % DRIVERS.length], car: d.car, vehicle: d.vehicle, ai: d }));
    this.slot = Math.min(o.playerSlot ?? 3, ais.length);
    // racers in grid order
    this.racers = [...ais.slice(0, this.slot), this.player, ...ais.slice(this.slot)];
    const n = this.racers.length;
    this.entries = [...field.slice(0,this.slot), owner, ...field.slice(this.slot)];
    for (const r of this.racers) r.vehicle.damageOn = o.damage ?? true;
    this.fault = new Float32Array(n);
    this.crews = this.racers.map(r => r.ai ? new RaceDirector(r.vehicle, { ...o, compound: 'medium', engineer: false }) : this.director);
    this.pilots = this.drivers.map((d,i) => {
      const crew = this.crews[this.racers.findIndex(r => r.ai === d)];
      crew.boxOffset = (i%2 ? -1 : 1) * (1 + Math.floor(i/2)) * 7;
      return new PitPilot(d,crew,i);
    });
    this.progress = new Float64Array(n); this.lastS = new Float64Array(n); this.lapStart = new Float64Array(n);
    this.finish = new Array(n).fill(null); this.best = new Array(n).fill(null);
    this.contact = new Float32Array(n);
    this.hold = 0.4 + Math.random() * 1.2;
    this.view = { phase: 'grid', lights: 0, clock: 0, position: this.slot + 1, total: n, lap: 1, laps: o.laps, ahead: null, behind: null, finished: false };
  }

  /** grid slot `i` (0 = pole): staggered rows, alternating sides */
  gridSlot(i: number): { s: number; t: number } {
    const s = this.track.wrap(this.track.length - GRID_FRONT - i * ROW);
    const side = i % 2 === 0 ? -1 : 1;
    return { s, t: side * Math.min(COLUMN, this.track.halfWidth(s) - 1.4) };
  }

  get playerSlot() { return this.gridSlot(this.slot); }

  /** the AI cars to their slots (the player's car is reset by its owner to `playerSlot`) */
  placeGrid(wet: number) {
    this.racers.forEach((r, i) => {
      const g = this.gridSlot(i);
      if (r.ai) {
        r.ai.setWetness(wet);
        const compound = recommendedTyre(wet,this.laps*this.track.length);
        this.crews[i].compound = compound;
        r.vehicle.gripScale = tyreGrip(compound,wet);
        r.vehicle.reset(g.s);
        placeAcross(r.vehicle, g.s, g.t);
        r.ai.control.offset = g.t - this.track.racingLine(g.s);
        r.ai.passing = null; r.ai.stuck = 0;
      }
    });
  }

  /** the player's car is in its slot: start the countdown */
  begin() {
    const L = this.track.length;
    this.racers.forEach((r, i) => {
      const s = r.vehicle.telemetry.s;
      this.lastS[i] = s;
      this.progress[i] = s > L / 2 ? s - L : s;
      this.finish[i] = null; this.best[i] = null; this.lapStart[i] = 0;
    });
    this.splits.clear();
    this.phaseT = 0;
    this.results = null;
    Object.assign(this.view, { phase: 'grid', lights: 0, clock: 0, finished: false, lap: 1 });
  }

  /** the player may drive (the lights are out) */
  get green() { return this.view.phase === 'racing'; }

  /** what the player's car may do: held on the brakes until the lights go out */
  filter(di: DriverInput): DriverInput {
    if (this.director.service || this.classifiedIn) {
      this.player.vehicle.stopArmed = false;
      if (this.player.vehicle.reverseByBrake) {
        this.player.vehicle.reverseByBrake = false;
        this.player.vehicle.gear = 1;
      }
      return HOLD;
    }
    return this.green ? di : { ...di, throttle: 0, brake: 1, shiftDown: false, shiftUp: false };
  }

  setWetness(wet: number) {
    for (const d of this.drivers) d.setWetness(wet);
  }

  /** the countdown, the AI cars' driving and physics, contact between every car, and the order */
  step(dt: number) {
    const v = this.view;
    this.phaseT += dt;
    if (v.phase === 'grid' && this.phaseT > 1.2) { v.phase = 'lights'; this.phaseT = 0; }
    if (v.phase === 'lights') {
      v.lights = Math.min(5, 1 + Math.floor(this.phaseT));
      if (this.phaseT > 4 + 1 + this.hold) { v.phase = 'racing'; v.lights = 0; this.phaseT = 0; }
    }
    if (v.phase === 'racing') v.clock += dt;
    const track = this.track;
    // Once the player takes the flag, the stopped car cannot block rivals while the clock runs out.
    const field = this.classifiedIn ? this.racers.filter(r => r.ai) : this.racers;
    if (this.green) draft(field,dt);
    for (let i = 0; i < this.racers.length; i++) {
      const d = this.racers[i].ai;
      if (!d) continue;
      let input = HOLD;
      if (this.green) {
        const pilot = this.pilots[this.drivers.indexOf(d)];
        if (this.finish[i] === null && pilot.drive(dt, this.progress[i], this.laps*track.length-this.progress[i], this.laps, this.pilots)) continue;
        racecraft(d, field, track, dt);
        // past the flag: a cool-down lap
        if (this.finish[i] !== null) d.control.vmax = Math.min(d.control.vmax, 30);
        input = d.drive();
      }
      d.vehicle.step(dt, input);
      this.recover(d, i, dt);
    }
    const playerImpact = collide(field, this.contact, this.fault);
    if (this.green) for (let k=0; k<field.length; k++) {
      const r = field[k], i = this.racers.indexOf(r);
      if (r.ai && this.finish[i] === null)
        this.crews[i].update(dt,v,this.laps*track.length-this.progress[i],this.fault[k],false);
    }
    if (this.green && this.finish[this.slot] === null) {
      const here = this.player.vehicle.telemetry.s;
      const hazard = this.racers.some((r, i) => {
        const t = r.vehicle.telemetry;
        return r.ai && this.track.wrap(t.s - here) < 160 &&
          (this.contact[i] > 4 || r.vehicle.wallImpact > 4 || !t.onTrack || (v.clock > 6 && t.speed < 3 && !t.pitLimiter));
      });
      this.director.update(dt, v, this.laps * track.length - this.progress[this.slot], playerImpact, hazard);
    }
    this.tally();
  }

  /** a car stuck (spun into a wall, facing the wrong way, far off the road) goes back on the line */
  private recover(d: AiDriver, i: number, dt: number) {
    if (!this.green) return;
    const tl = d.vehicle.telemetry, tr = this.track;
    tr.rightAt(tl.s, _f);
    const fx = Math.cos(tl.heading), fz = Math.sin(tl.heading);
    const wrongWay = fx * _f.z - fz * _f.x < -0.3; // forward against the track tangent
    const lost = tl.speed < 2 || wrongWay || Math.abs(tl.t) > tr.halfWidth(tl.s) + 8;
    d.stuck = lost ? d.stuck + dt : 0;
    if (d.stuck < 3) return;
    // back on the line, clear of the others: a few metres on if a car is in the way (one stuck with it may stay)
    const L = tr.length;
    let s = tl.s;
    for (let tries = 0; tries < 6; tries++) {
      let clear = true;
      for (let j = 0; j < this.racers.length; j++) {
        if (j === i) continue;
        const o = this.racers[j].vehicle.telemetry;
        const ds = ((((o.s - s) % L) + L * 1.5) % L) - L / 2;
        // a moving car close behind would run into it; any car within a car length is in the way
        if (Math.abs(ds) < 7 || (ds < 0 && ds > -40 && o.speed > 5)) { clear = false; break; }
      }
      if (clear) break;
      s += 12;
    }
    this.crews[i].resetPenalty();
    d.vehicle.reset(s);
    d.control.offset = -tr.racingLine(s);
    d.passing = null; d.stuck = 0;
  }

  /** distance covered, laps, finish times and the running order */
  private tally() {
    const L = this.track.length, v = this.view;
    for (let i = 0; i < this.racers.length; i++) {
      const s = this.racers[i].vehicle.telemetry.s;
      let ds = s - this.lastS[i];
      if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L;
      this.lastS[i] = s;
      const before = this.progress[i];
      this.progress[i] += ds;
      // a lap boundary crossed forwards: lap time (laps after the first standing-start one count too)
      const k0 = Math.floor(before / L), k1 = Math.floor(this.progress[i] / L);
      if (this.finish[i] === null && k1 > k0 && v.phase === 'racing') {
        if (k1 >= 1) {
          const lt = v.clock - this.lapStart[i];
          if (this.best[i] === null || lt < this.best[i]!) this.best[i] = lt;
        }
        this.lapStart[i] = v.clock;
        if (k1 >= this.laps && this.finish[i] === null) this.finish[i] = v.clock + this.crews[i].totalPenalty;
      }
    }
    const order = this.order();
    const marker = Math.floor(this.progress[order[0]]/5);
    if (!this.splits.has(marker)) {
      this.splits.set(marker, v.clock);
      this.splits.delete(marker - Math.ceil(L/5) - 5);
    }
    const me = order.indexOf(this.slot);
    v.position = me + 1;
    const pp = this.progress[this.slot];
    v.lap = Math.max(1, Math.min(this.laps, Math.floor(pp / L) + 1));
    const spd = Math.max(10, this.player.vehicle.telemetry.speed);
    v.ahead = me > 0 && this.finish[order[me - 1]] === null ? (this.progress[order[me - 1]] - pp) / spd : null;
    v.behind = me < order.length - 1 ? (pp - this.progress[order[me + 1]]) / spd : null;
    if (this.finish[this.slot] !== null && !this.classifiedIn && !v.finished) { v.finished = true; this.results = this.standings(); }
  }

  /** racer indices, leader first: finished cars by time, then by distance */
  private order(): number[] {
    const idx = this.racers.map((_, i) => i);
    return idx.sort((a, b) => {
      const fa = this.finish[a], fb = this.finish[b];
      if (fa !== null || fb !== null) return fa === null ? 1 : fb === null ? -1 : fa - fb;
      return this.progress[b] - this.progress[a];
    });
  }

  /** the classification when the player took the flag; cars still running get an estimated time */
  standings(): Standing[] {
    if (this.results) return this.results;
    const L = this.track.length, v = this.view, total = this.laps * L;
    const est = this.racers.map((_, i) => {
      const f = this.finish[i];
      if (f !== null) return f;
      const covered = this.progress[i] + GRID_FRONT;
      const avg = covered / Math.max(1, v.clock);
      return v.clock + this.crews[i].penalty + (total - this.progress[i]) / Math.max(5, avg);
    });
    // Cars still running can swap places on projected time once penalties are added.
    const idx = this.order().sort((a,b) => est[a]-est[b]);
    const lead = idx[0];
    return idx.map((i, k) => {
      const r = this.racers[i];
      const down = Math.floor((total - this.progress[i]) / L);
      const gap = k === 0 ? fmtTime(est[i]) : this.finish[i] === null && down >= 1 ? `+${down} lap${down > 1 ? 's' : ''}` : `+${(est[i] - est[lead]).toFixed(1)}`;
      return { penalty: this.crews[i].totalPenalty, pos: k + 1, name: r.name, car: r.car.name, you: r.ai === null, time: est[i], gap: this.finish[i] === null && down < 1 ? '≈ ' + gap : gap, best: this.best[i] };
    });
  }
}

const fmtTime = (t: number) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
};
