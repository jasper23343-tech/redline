import {
  type Career, type ProgrammeId, type Result,
  clamp, confidence, count, eventId, gridList, laps, me, nameOf, noise, perf, power, programmes, rain, rating, rivalGrowth, weekendFx, type Effects,
} from './state';
import type { SessionKind } from './session';
import { Road, limit, specs, wrap, type Bend, type Spec, type Zone } from './road';

export { Road, wrap } from './road';

export type Controls = { gas: number; stop: number; steer: number; boost?: boolean; wing?: boolean };
export type Runner = Result & {
  /** distance along the lap since the start line, offset from the centreline, speed */
  s: number;
  t: number;
  v: number;
  /** lateral speed and yaw relative to the road */
  vt: number;
  yaw: number;
  /** opponents: sideways speed against the racing line */
  rel: number;
  /** pedal position for lights, sound and audio: -1 brake to 1 throttle */
  pedal: number;
  skill: number;
  engine: number;
  tyre: number;
  life: number;
  stops: number;
  box: number; // compound waiting in the pits, -1 none
  lane: number; // pit lane: 0 on track, 1 driving in, 2 stopped, 3 leaving
  hold: number;
  last: number;
  done: boolean;
  parked: boolean;
  cool: number;
  soc: number;
  boost: boolean;
  overtake: boolean;
  drs: boolean;
  flap: number;
  gap: number; // seconds to the car ahead
  // AI driver
  side: number;
  prey: number;
  planUntil: number;
  guardUntil: number;
  bend: number;
  slip: number; // kind of mistake in progress: 0 none, 1 wide, 2 lock-up
  slipUntil: number;
  spin: number;
  react: number;
  failAt: number;
  /** seconds spent crawling, and time left to drive clear of a jam */
  stuck: number;
  ghost: number;
  splits: number[];
  bestSplits: number[];
};
/** A race between several computers. `remote` cars are driven elsewhere: tick() leaves them to feed(). */
export type Online = { grid: number[]; laps: number; wet: boolean; remote: Set<number> };
type Plan = { ideal: Float32Array; left: Float32Array; right: Float32Array };

// Compounds by id: soft, hard, wet, medium, intermediate.
export const dryGrip = [1.022, 0.985, 0.8, 1, 0.86];
export const wetGrip = [0.72, 0.69, 1, 0.71, 0.95];
const endurance = [0.8, 1.55, 1.35, 1.1, 1.2];
/** Player tyre slip angle at peak grip, per category. */
const peakSlip = [0.135, 0.105, 0.098, 0.092, 0.086];
export const mustStop = (c: Career, wet: boolean) => c.tier >= 3 && !wet;
/** AI difficulty 0..110 to a speed factor in corners. */
export const aiPace = (ai: number) => 0.74 + 0.25 * Math.pow(clamp(ai, 0, 110) / 110, 0.8);

const SUB = 1 / 120;
const saved = [
  'clock', 'damage', 'hits', 'warn', 'off', 'lat', 'heading', 'yawRate', 'steer', 'yellow', 'vsc', 'vscOver', 'invalid', 'gateHits', 'gateSeen', 'rewinds',
  'ax', 'ay', 'slide', 'surface', 'wantWing', 'wingReady', 'bondLost',
] as const;
export type Snapshot = Record<string, unknown> & { field: Runner[]; kind: SessionKind; format: 2 };

export class Heat {
  k: number;
  car: Spec;
  wet: boolean;
  plan: Plan;
  zones: Zone[] = [];
  bends: Bend[];
  field: Runner[];
  you: Runner;
  target: number;
  clock = -5.2;
  finished = false;
  damage = 0;
  hits = 0;
  flag = '';
  until = 0;
  /** sideways body speed, heading against the road, yaw rate, steering position */
  lat = 0;
  heading = 0;
  yawRate = 0;
  steer = 0;
  /** measured acceleration, for the camera and the g meter */
  ax = 0;
  ay = 0;
  /** 0..1 how far past the grip peak the tyres are, and what is under them */
  slide = 0;
  surface: 'road' | 'kerb' | 'grass' | 'gravel' = 'road';
  warn = 0;
  off = 0;
  yellow = 0;
  vsc = 0;
  /** seconds given away (negative) or gained over the safety car speed; -99 once punished */
  vscOver = 0;
  /** teammate bond lost to contact, taken off when the race is settled */
  bondLost = 0;
  /** seconds since the car was wrecked: time to decide on a flashback */
  wrecked = 0;
  invalid = false;
  sectorBest = [Infinity, Infinity, Infinity];
  gates: { s: number; t: number; hit: number }[] = [];
  gateHits = 0;
  /** half the gap between the posts */
  get gateWidth() { return this.road.kart ? 1.05 : 1.55 + 0.13 * this.k; }
  gateSeen = 0;
  rewinds: number;
  reference: number;
  wantWing = false;
  private limiter = false;
  /** set to run the same session again */
  redo = false;
  private rest = 0;
  private tape: string[] = [];
  private nextTape = 0;
  private fx;
  private you2: { grip: number; power: number };
  private rounds: number;
  remote: Set<number>;
  /** called at the start of every step, to place the remote cars */
  feed?: (clock: number) => void;
  private shoved = 0;

  constructor(public c: Career, public road: Road, public kind: SessionKind = 'race', public online?: Online) {
    const k = (this.k = c.tier);
    const car = (this.car = specs[k]);
    this.wet = online ? online.wet : rain(c);
    this.rounds = online?.laps ?? laps(c);
    this.remote = online?.remote ?? new Set();
    this.fx = perf(c);
    for (const [key, v] of Object.entries(weekendFx(c))) this.fx[key as keyof Effects] += v;
    this.rewinds = kind === 'race' || kind === 'sprint' ? c.assists.flashbacks : 0;
    const grip = this.wet ? 0.74 : 1;
    const top = [40, 74, 90, 98, 100][k];
    const lanes = (at: number) => road.curvatureOf(new Float32Array(road.n).fill(at));
    this.plan = {
      ideal: road.speeds(car, road.lineCurve, grip, top),
      left: road.speeds(car, lanes(-road.w * 0.55), grip, top),
      right: road.speeds(car, lanes(road.w * 0.55), grip, top),
    };
    this.bends = road.bends(this.plan.ideal);
    if (k >= 2 && !this.wet) this.zones = road.zones(this.plan.ideal);
    const mine = online ? 0.02 : power(c.team);
    const event = eventId(c);
    this.you2 = {
      power: 1 + mine + this.fx.power / 100 - c.wear * 0.0009 +
        (c.decision === 1 && (event === 1 || event === 4) ? 0.018 : c.decision === 1 && event === 6 ? -0.02 : 0),
      grip: 1 + mine * 0.6 + this.fx.grip / 100 + confidence(c) * 0.012,
    };
    const count_ = count(c), solo = !this.racing;
    this.target = road.L * (kind === 'race' ? this.rounds : kind === 'sprint' ? laps(c, true) : kind === 'practice:race' ? 3 : kind === 'practice:track' || kind === 'practice:tyre' ? 2 : 1);
    const order = gridList(c).filter((i) => i !== me(c)).sort((a, b) => this.qualiTime(a) - this.qualiTime(b));
    order.splice((c.grid || count_) - 1, 0, me(c));
    if (online) order.splice(0, order.length, ...online.grid);
    const row = road.kart ? 3.7 : 8;
    this.field = (solo ? [me(c)] : order).map((id, j) => {
      const { skill, engine } = this.driver(id);
      return {
        id, skill, engine,
        s: solo ? -this.runUp : -(road.kart ? 2.5 : 5) - j * row,
        t: solo ? road.sample(road.line, -this.runUp) : (j % 2 ? 1 : -1) * (road.kart ? 1.55 : 2.5),
        v: 0, vt: 0, rel: 0, yaw: 0, pedal: 0, time: 0, best: 0, last: 0, penalty: 0, dnf: false, done: false, parked: false,
        tyre: id === me(c) ? c.tyre : this.wet ? 2 : k >= 3 ? (noise(c, 640 + id) < 0.55 ? 0 : 3) : k === 2 ? 1 : 0,
        life: 100, stops: 0, box: -1, lane: 0, hold: 0, cool: 0, soc: 0.85, boost: false, overtake: false, drs: false, flap: 0, gap: 99,
        side: 0, prey: -1, planUntil: 0, guardUntil: 0, bend: -1, slip: 0, slipUntil: 0, spin: 0,
        react: 0.12 + 0.34 * noise(c, 500 + id) * (1.5 - c.ai / 110),
        failAt: !solo && id !== me(c) && noise(c, 820 + id) < 0.012 + 0.004 * k ? (0.15 + 0.7 * noise(c, 860 + id)) * this.target : Infinity,
        stuck: 0, ghost: 0, splits: [0, 0, 0], bestSplits: [0, 0, 0],
      };
    });
    this.you = this.field.find((r) => r.id === me(c))!;
    if (solo) {
      this.clock = 0;
      this.you.v = this.plan.ideal[road.index(-this.runUp)] * 0.72;
    }
    this.reference = this.paceLap(this.driver(me(c) + 1).skill, 1);
    if (kind === 'practice:track')
      this.gates = this.bends.map((b) => ({ s: b.s, t: road.sample(road.line, b.s), hit: 0 }));
  }

  /** Time simulated short of the clock, to draw cars where they are now instead of at the last step. */
  get lead() {
    return this.finished ? 0 : this.rest;
  }
  get racing() {
    return this.kind === 'race' || this.kind === 'sprint';
  }
  get quali() {
    return !this.racing;
  }
  get programme(): ProgrammeId | undefined {
    return this.kind.startsWith('practice:') ? (this.kind.slice(9) as ProgrammeId) : undefined;
  }
  private get runUp() {
    return Math.min(this.road.kart ? 70 : 260, this.road.L * 0.09);
  }

  /** What an opponent gets out of the car: difficulty, driver rating, team and its development. */
  driver(id: number) {
    const c = this.c, r = rating(c, id), team = id >> 1;
    const event = eventId(c);
    const mate = id === me(c) + 1 && c.decision === 0 && (event === 1 || event === 4) ? 0.006 : 0;
    const form = (noise(c, 40 + id) - 0.5) * 0.012;
    const grow = rivalGrowth(c, team);
    return {
      skill: aiPace(c.ai) * (this.k ? 1 : 0.962) * (1 + (r.pace - 80) * 0.0009 + power(team) * 0.32 + grow * 0.3 + form + mate),
      engine: (0.93 + 0.07 * Math.min(1, c.ai / 90)) * (1 + power(team) + grow * 0.6),
    };
  }
  /** Flying lap of an opponent, in seconds. */
  paceLap(skill: number, engine: number) {
    return this.road.lapTime(this.car, this.plan.ideal, engine, this.k === 4 ? 0.92 : 1, skill * 1.004, this.wet ? 0.74 : 1);
  }
  qualiTime(id: number) {
    const { skill, engine } = this.driver(id);
    return this.paceLap(skill * (1 + (noise(this.c, 900 + id) - 0.5) * 0.008), engine);
  }

  get grip() {
    return this.grips(this.you);
  }
  private grips(r: Runner) {
    const worn = 1 - r.life / 100;
    return (this.wet ? wetGrip : dryGrip)[r.tyre] * (1 - 0.075 * Math.pow(worn, 1.6) - Math.max(0, worn - 0.82) * 0.55);
  }
  /** Speed the racing line allows the player here. */
  recommended(s = this.you.s) {
    return this.plan.ideal[this.road.index(s)] * Math.sqrt(this.grip * this.you2.grip) * 0.985;
  }
  notice(msg: string, sec = 3) {
    this.flag = msg;
    this.until = this.clock + sec;
  }
  penalty(n: number, msg: string) {
    if (!this.racing) {
      if (this.you.s < 0) return this.notice(msg + ', the lap has not started yet');
      this.invalid = true;
      this.notice('Lap invalid: ' + msg.toLowerCase());
      return;
    }
    this.you.penalty += n;
    this.notice(msg + ', ' + n + ' second penalty');
  }
  reset() {
    const a = this.you;
    if (this.clock < 0 || a.lane || a.done) return;
    a.t = this.road.sample(this.road.line, a.s);
    a.v = 4;
    a.pedal = this.steer = this.yawRate = this.heading = this.lat = 0;
    this.penalty(5, 'Recovery');
    a.cool = 2;
  }
  /** `most` caps the damage of one hit: bodywork contact costs less than a wall */
  contact(severity: number, most = 55) {
    const a = this.you;
    if (a.cool > 0) return;
    a.cool = 0.7;
    if (severity < 1.6) return;
    this.hits++;
    this.damage = clamp(this.damage + Math.min(most, severity * severity * 0.3 + severity * 0.5) * (1 - Math.min(0.5, this.fx.tough * 0.07)));
    if (this.damage >= 100) {
      a.dnf = a.done = true;
      this.wrecked = 0;
      this.notice('Car damaged beyond repair' + (this.canRewind && !this.online ? ', flashback available' : ''), 9);
    } else this.notice(severity > 7 ? 'Heavy contact, damage ' + Math.round(this.damage) + '%' : 'Contact');
  }
  position() {
    return 1 + this.field.filter((b) => b !== this.you && b.s > this.you.s && !b.dnf).length;
  }

  // ---------------------------------------------------------------- flashback and checkpoints
  snapshot(): Snapshot {
    const o: Record<string, unknown> = { format: 2, kind: this.kind, field: this.field, sectors: this.sectorBest };
    for (const key of saved) o[key] = this[key];
    return o as Snapshot;
  }
  restore(o: Snapshot) {
    for (const key of saved) if (key in o) (this as unknown as Record<string, unknown>)[key] = o[key];
    this.field = o.field.map((r) => ({ ...r, failAt: r.failAt ?? Infinity, planUntil: r.planUntil ?? 0, stuck: r.stuck ?? 0, ghost: r.ghost ?? 0, rel: r.rel ?? 0 }));
    this.you = this.field.find((r) => r.id === me(this.c))!;
    if (Array.isArray(o.sectors)) this.sectorBest = o.sectors.map((x) => (x as number | null) ?? Infinity);
    this.finished = false;
    this.wrecked = 0;
    this.rest = 0;
  }
  get canRewind() {
    return this.racing && this.rewinds > 0 && this.tape.length > 1 && !this.finished;
  }
  /** Go back about six seconds. */
  flashback() {
    if (!this.canRewind) return false;
    const left = this.rewinds - 1;
    const back = Math.min(this.tape.length, 7);
    const at = this.tape[this.tape.length - back];
    this.tape.length = this.tape.length - back;
    this.restore(JSON.parse(at) as Snapshot);
    this.rewinds = left;
    this.nextTape = this.clock + 1;
    this.notice('Flashback, ' + left + ' left');
    return true;
  }

  // ---------------------------------------------------------------- stepping
  step(dt: number, input: Controls) {
    this.rest += dt;
    while (this.rest >= SUB - 1e-9 && !this.finished) {
      this.rest -= SUB;
      this.tick(SUB, input);
    }
  }
  private tick(dt: number, input: Controls) {
    this.clock += dt;
    if (this.clock < 0) return;
    this.shoved = Math.max(0, this.shoved - dt * 2);
    this.feed?.(this.clock);
    if (this.racing && !this.online && !this.you.done && this.clock >= this.nextTape) {
      this.nextTape = this.clock + 1;
      this.tape.push(JSON.stringify(this.snapshot()));
      if (this.tape.length > 14) this.tape.shift();
    }
    this.yellow = Math.max(0, this.yellow - dt);
    if (this.vsc > 0) {
      this.vsc -= dt;
      if (this.vsc <= 0) this.notice('Green flag');
    }
    const order = this.field.filter((r) => !r.done && !r.parked).sort((a, b) => b.s - a.s);
    order.forEach((r, i) => (r.gap = i && !order[i - 1].lane ? (order[i - 1].s - r.s) / Math.max(5, r.v) : 99));
    for (const r of this.field) {
      // a finished rival rolls on past the line instead of vanishing on it
      if (r.done && !r.dnf && !this.online && r !== this.you) { r.v = Math.max(18, r.v - 5 * dt); r.s += r.v * dt; r.yaw = 0; r.pedal = 0; continue; }
      if (r.done || r.parked || this.remote.has(r.id)) continue;
      r.cool = Math.max(0, r.cool - dt);
      const from = r.s;
      if (this.pits(r, dt)) {
        this.laps(r, from);
        continue;
      }
      this.systems(r, dt, r === this.you ? input : undefined);
      if (r === this.you) this.player(dt, input);
      else this.opponent(r, dt);
      const used = (r.s - from) / this.road.L;
      const share = r === this.you ? 0.55 + 0.45 * Math.min(1.2, Math.abs(this.ay) / limit(this.car.lat, r.v)) ** 2 + 2.4 * this.slide : 0.92 / Math.sqrt(aiPace(this.c.ai));
      const stint = this.racing ? this.rounds * (this.k >= 3 ? 0.72 : 1.35) : 7;
      r.life = Math.max(0, r.life - ((100 * used) / (stint * endurance[r.tyre])) * share * (this.wet || r.tyre !== 2 ? 1 : 1.8) *
        (r === this.you ? 1 - this.fx.tyre / 100 : 1));
      this.laps(r, from);
    }
    this.collisions();
    this.finished = this.you.done && !this.online && !(this.you.dnf && this.canRewind && (this.wrecked += dt) < 6);
  }

  /** Online: move a remote car to where its own computer has it. */
  follow(r: Runner, at: Partial<Runner>) {
    const from = r.s, stopped = at.parked && !r.parked, spun = !!at.spin && !r.spin;
    Object.assign(r, at);
    if (stopped) {
      this.vsc = 13;
      this.vscOver = 0;
      this.notice(nameOf(this.c, r.id) + ' has stopped. Virtual safety car', 5);
    }
    if (spun) this.yellow = 5;
    if (!r.done && r.s > from && r.s - from < 20) this.laps(r, from);
  }
  /** Online: this computer now drives an opponent that another one drove before. */
  adopt(id: number) {
    const r = this.field.find((b) => b.id === id);
    if (!r || !this.remote.delete(id)) return;
    r.rel = r.vt = r.yaw = r.slip = r.planUntil = r.guardUntil = r.stuck = 0;
    r.bend = -1;
    if (r.spin) r.spin = 1;
    if (r.failAt < r.s) r.failAt = Infinity;
    if ((r.lane === 1 || r.lane === 2) && r.box < 0) { r.box = r.tyre ? 0 : this.k >= 3 ? 3 : 1; r.hold = 1.5; }
  }
  /** Online: enter a race that is already running. */
  enter(clock: number) {
    this.clock = clock;
    this.rest = 0;
  }

  /** Wings and battery. Closes the wings under braking, tapers the battery at high speed. */
  private systems(r: Runner, dt: number, input?: Controls) {
    const k = this.k, d = wrap(r.s, this.road.L), mine = r === this.you, as = this.c.assists;
    const zone = this.zones.find((z) => wrap(d - z.from, this.road.L) < z.length);
    let open = false;
    if (zone && !this.vsc && !this.yellow && r.v > 30) {
      if (k < 4) {
        // DRS: within a second of the car ahead at the start of the zone, from lap two
        if (wrap(d - zone.from, this.road.L) < r.v * 0.05) r.drs = r.gap < 1 && (r.s > this.road.L || !this.racing);
        open = r.drs || !this.racing;
      } else open = true;
    } else r.drs = false;
    if (mine) {
      const braking = (input?.stop ?? 0) > 0.05;
      if (!open || braking) this.wantWing = false;
      else if (as.aero && Math.abs(this.steer) < 0.3) this.wantWing = true;
      this.wingReady = open;
      open = open && this.wantWing;
    } else open = open && r.pedal > 0.5;
    r.flap = clamp(r.flap + (open ? dt : -dt) * 4.5, 0, 1);
    r.boost = false;
    if (k < 4) return;
    let want = false;
    // straight mode is closed in the rain, but the battery still works on any straight
    const at = this.road.index(d), straight = !!zone || (this.wet && Math.abs(this.road.lineCurve[at]) < 0.002 && this.plan.ideal[this.road.index(d + r.v * 1.3)] > r.v);
    if (mine) want = as.energy ? r.pedal > 0.9 && r.v > 42 && straight && r.soc > (r.overtake ? 0.08 : 0.3) : !!input?.boost && r.pedal > 0.3;
    else {
      const fight = r.gap < 1.1 || r.guardUntil > this.clock;
      want = r.pedal > 0.9 && r.v > 40 && straight && r.soc > (fight ? 0.12 : 0.5);
    }
    if (want && r.soc > 0.005 && !this.vsc) {
      r.boost = true;
      r.soc = Math.max(0, r.soc - dt / (r.overtake ? 15 : 13));
    }
    const store = 1 + (mine ? this.fx.energy / 100 : 0);
    const harvest = r.pedal < 0 ? 0.105 * -r.pedal : r.pedal < 0.1 ? 0.03 : 0.006;
    if (!r.boost && r.v > 12) r.soc = Math.min(1, r.soc + dt * harvest * store);
  }
  wingReady = false;
  /** Push from the battery in W/kg. It fades out at top speed unless overtake mode is armed. */
  private battery(r: Runner) {
    if (!r.boost) return 0;
    return r.overtake ? 260 : 220 * clamp((97 - r.v) / 16, 0, 1);
  }
  private tow(r: Runner) {
    let best = 0;
    for (const b of this.field) {
      if (b === r || b.done || b.lane || b.parked) continue;
      const d = wrap(b.s - r.s, this.road.L);
      const reach = this.k ? 48 : 16;
      if (d < reach && d > 1 && Math.abs(b.t - r.t) < 1.7) best = Math.max(best, 1 - d / reach);
    }
    return best;
  }

  /** Steering assist: extra yaw rate that eases the car back when it is about to run off the road. */
  private guard(most: number, asked: number) {
    const a = this.you, rd = this.road, v = a.v, at = a.s + v * 0.16, T = 0.7;
    const bend = rd.sample(rd.curve, a.s + v * T * 0.5) * v;
    // where the car will be across the road shortly if nothing changes
    const soon = a.t + v * Math.sin(this.heading) * T + 0.5 * (asked - bend) * v * T * T;
    const danger = clamp((Math.abs(soon) - (rd.w - this.car.width * 0.9)) / (rd.kart ? 1.3 : 2.6), 0, 1);
    const aim = rd.sample(rd.line, a.s + v * 0.6), line = rd.sample(rd.lineCurve, at) * v;
    const ideal = clamp(line + (clamp((aim - a.t) / Math.max(6, v * 0.8), -0.3, 0.3) - this.heading) * 3.2, -most, most);
    // only ever towards the road, and nothing at all while the car is safely on it
    return Math.sign(ideal - asked) === -Math.sign(soon) ? (ideal - asked) * 0.75 * danger : 0;
  }

  private player(dt: number, input: Controls) {
    const a = this.you, rd = this.road, car = this.car, as = this.c.assists, k = this.k;
    const i = rd.index(a.s), turn = rd.curve[i], v = Math.max(0.01, a.v);
    // --- what is under the car
    const edge = Math.abs(a.t) - rd.w;
    const half = car.width / 2;
    this.surface = edge < -half * 0.4 ? 'road' : edge < 0.95 ? 'kerb'
      : rd.trap === 1 && edge > (rd.kart ? 2.2 : 4.6) && Math.sign(a.t) === -Math.sign(turn) && Math.abs(turn) > 0.003 ? 'gravel'
      : rd.trap === 2 || rd.street ? 'kerb' : 'grass';
    const ground = this.surface === 'road' ? 1 : this.surface === 'kerb' ? 0.975 : this.surface === 'grass' ? (this.wet ? 0.4 : 0.52) : 0.5;
    const tow = this.tow(a);
    const wind = 1 - a.flap * (k === 4 ? 0.5 : 0.2);
    const hurt = 1 - this.damage * 0.0016;
    const grip = this.grip * this.you2.grip * ground * hurt * (this.wet ? 0.74 : 1) * rd.load(i, v);
    const lat = Math.min(car.lat[2] * 1.04, car.lat[0] + car.lat[1] * (1 + this.fx.aero * 0.018) * v * v * wind * (1 - tow * 0.07)) * grip;
    // --- pedals
    let stop = clamp(input.stop, 0, 1), gas = clamp(input.gas, 0, 1);
    if (as.brake && !stop && this.clock > 0) {
      const ahead = this.recommended(a.s + v * 0.1);
      if (v > ahead * 1.005) { stop = clamp((v - ahead) / (ahead * 0.045), 0, 1); gas = 0; }
    }
    const ask = stop > 0.02 ? -stop : gas;
    a.pedal += clamp(ask - a.pedal, -dt * 11, dt * (a.pedal < 0 ? 14 : k ? 5.5 : 7));
    const push = Math.max(0, a.pedal), press = Math.max(0, -a.pedal);
    // --- steering: the wheel follows a key quickly and straightens even quicker
    const back = !input.steer || this.steer * input.steer < 0;
    const rate = (back ? 9 : 6) * (k ? 1 : 1.2) * (1 - 0.35 * Math.min(1, v / 80));
    this.steer += clamp(input.steer - this.steer, -dt * rate, dt * rate);
    const L = car.wheelbase, peak = peakSlip[k];
    const corner = Math.min(1, Math.abs(v * this.yawRate) / Math.max(1, lat));
    // engine and brakes share the tyre with cornering
    const power = car.power * this.you2.power * (1 - this.damage * 0.0012) + this.battery(a);
    // what the driven tyres can still put down while cornering
    const room = car.drive * Math.min(1, grip * 1.02) * Math.sqrt(Math.max(0.12, 1 - corner ** 2 * 0.8));
    let drive = Math.min(car.drive * (as.traction ? 1.06 : 1.35), power / Math.max(4, v)) * push;
    // without traction control, too much throttle spins the wheels: less drive, and the back steps out
    const spin = as.traction || v < 1 ? 0 : clamp(drive / Math.max(0.5, room) - 1.12, 0, 1);
    drive = as.traction ? Math.min(drive, room * 0.98) : Math.min(drive, room * (1.1 - 0.22 * Math.min(1, spin * 1.6)));
    const stopForce = limit(car.brake, v) * grip * (1 + this.fx.brake / 100) * press;
    // Full lock asks for all the grip there is. Braking uses some of it up, and without the
    // steering assist you can ask for more than the tyres have and push wide.
    const cap = lat * Math.sqrt(1 - ((as.steer ? 0.6 : 0.72) * press) ** 2) * (1 - (k ? 0.13 : 0.1) * Math.min(1, spin * 1.5));
    const ask_ = Math.abs(this.steer) * Math.min((v * v * Math.tan(k ? 0.5 : 0.36)) / L, (as.steer ? cap : lat * 1.08));
    const over = clamp(ask_ / Math.max(1, cap) - 1, 0, 1);
    // wheelspin without traction control lets the back step out a little
    const loose = Math.min(0.75, spin * 1.7) * corner;
    let turnTo = (Math.sign(this.steer) * Math.min(ask_, cap) * (1 - over * 0.35) * (1 + loose * 0.2)) / Math.max(1, v);
    if (as.steer && !input.steer && Math.abs(turn) < 0.0025 && Math.abs(this.heading) < 0.06) turnTo -= this.heading * 0.5;
    if (as.steer && v > 5 && this.clock > 0) turnTo += this.guard(cap / v, turnTo);
    this.yawRate += (turnTo - this.yawRate) * (1 - Math.exp(-dt * (Math.abs(turnTo) < Math.abs(this.yawRate) ? 20 : 17)));
    // the tyres run at a small angle in a corner, never a drift
    const fy = clamp(v * this.yawRate, -lat, lat);
    const lean = -(fy / Math.max(1, lat)) * peak * (0.3 + loose * 2) * v;
    this.lat += (lean - this.lat) * (1 - Math.exp(-dt * 12));
    const angle = (L * Math.abs(this.yawRate)) / Math.max(4, v) + peak * corner * 0.2;
    const drag = car.drag * v * v * (1 - (k === 4 ? 0.15 : 0.11) * a.flap) * (1 - tow * 0.24) * (1 - this.fx.drag / 100) * (1 + this.damage * 0.002);
    const rolling = 0.15 + (1 - push) * (k ? 0.9 + v * 0.012 : 1.3) + (this.surface === 'grass' ? 2.6 : this.surface === 'gravel' ? 8.5 : 0);
    const scrub = Math.abs(fy * Math.sin(angle)) * (k ? 0.55 : 0.4);
    const force = drive - (v > 0.4 ? stopForce * Math.sqrt(1 - 0.45 * corner * corner) + rolling + drag + scrub : 0) - (v > 0.4 ? 9.81 * rd.grade[i] * Math.cos(this.heading) : 0);
    this.ax += (force - this.ax) * Math.min(1, dt * 14);
    this.ay += (fy - this.ay) * Math.min(1, dt * 14);
    this.slide += (clamp(over * 3 + loose + Math.min(0.5, spin) + (corner > 0.9 ? 0.14 : 0), 0, 1) * (v > 6 ? 1 : 0) - this.slide) * Math.min(1, dt * 10);
    a.v = clamp(v + force * dt, 0, 130);
    const along = (a.v * Math.cos(this.heading) - this.lat * Math.sin(this.heading)) / clamp(1 - a.t * turn, 0.45, 1.6);
    this.heading += (this.yawRate - turn * along) * dt;
    if (Math.abs(this.heading) > 1.5) { this.heading = 1.5 * Math.sign(this.heading); a.v *= 1 - dt * 2.4; this.yawRate *= 1 - dt * 6; }
    a.vt = a.v * Math.sin(this.heading) + this.lat * Math.cos(this.heading);
    a.s += Math.max(-4, along) * dt;
    a.t += a.vt * dt;
    a.yaw = this.heading;
    // --- track limits
    if (Math.abs(a.t) - half > rd.w + 0.35) {
      this.off += dt;
      if (this.off > 0.5 && this.off - dt <= 0.5 && a.v > 9) {
        if (!this.racing) this.penalty(0, 'Track limits');
        else {
          this.warn++;
          if (this.warn % 4 === 0) this.penalty(5, 'Track limits');
          else this.notice('Track limits, warning ' + (this.warn % 4) + ' of 3');
        }
      }
    } else this.off = 0;
    // --- barriers
    const side = Math.sign(a.t), wall = rd.wall[side < 0 ? 0 : 1][i] - half;
    if (Math.abs(a.t) > wall) {
      a.t = side * wall;
      const into = a.vt * side;
      if (into > 0) {
        this.contact(into);
        const keep = clamp(1 - into * 0.045, 0.35, 0.995);
        a.v *= keep;
        this.lat = -side * into * 0.22;
        this.heading *= 0.25;
        this.heading -= side * 0.02;
        this.yawRate *= 0.2;
      }
    }
    if (this.vsc > 0 && v > this.plan.ideal[i] * 0.63 && v > 20) {
      if (this.vscOver > -50) this.vscOver += (v / (this.plan.ideal[i] * 0.63) - 1) * dt;
      if (this.vscOver > 2) { this.vscOver = -99; this.penalty(5, 'Speeding under the virtual safety car'); }
    } else if (this.vsc > 0 && this.vscOver > -50) this.vscOver = Math.max(-3, this.vscOver - (1 - Math.min(1, v / (this.plan.ideal[i] * 0.63))) * dt);
  }

  private opponent(r: Runner, dt: number) {
    const rd = this.road, car = this.car, L = rd.L, k = this.k, i = rd.index(r.s), v = r.v;
    const wid = car.width, len = car.length, ideal = rd.sample(rd.line, r.s), room = rd.w - wid / 2 - 0.08;
    if (this.clock < r.react) return;
    if (r.spin > 0) {
      r.spin -= dt;
      r.v = Math.max(0, v - 13 * dt);
      r.yaw += dt * 5 * (r.id % 2 ? 1 : -1) * Math.min(1, v / 14);
      r.t = clamp(r.t + r.vt * dt, -rd.wall[0][i] + 1, rd.wall[1][i] - 1);
      r.vt *= 1 - dt;
      r.s += r.v * dt;
      if (r.spin <= 0) { r.yaw = 0; r.rel = 0; }
      return;
    }
    if (r.s > r.failAt) {
      // a mechanical failure: pull off the road and stop
      const edge = (rd.wall[r.t < 0 ? 0 : 1][i] - 1.2) * (r.t < 0 ? -1 : 1);
      r.v = Math.max(0, v - (Math.abs(edge - r.t) > 1.5 && v > 14 ? 2.6 : 5) * dt);
      r.t += clamp(edge - r.t, -dt * 2.6, dt * 2.6) * Math.min(1, v / 5);
      r.s += r.v * dt;
      r.pedal = 0;
      if (r.v < 0.3) {
        r.dnf = r.parked = true;
        this.vsc = 13;
        this.vscOver = 0;
        this.notice(nameOf(this.c, r.id) + ' has stopped. Virtual safety car', 5);
      }
      return;
    }
    // --- jammed behind an accident: other opponents let the car through
    r.stuck = v < 5 && this.clock > 6 ? r.stuck + dt : 0;
    if (r.stuck > 1.4) { r.ghost = 3.5; r.stuck = 0; }
    r.ghost = Math.max(0, r.ghost - dt);
    // --- who is around
    let front: Runner | undefined, gapF = Infinity, rear: Runner | undefined, gapR = Infinity;
    const beside: Runner[] = [];
    let hazard: Runner | undefined, hazardAt = Infinity;
    for (const b of this.field) {
      if (b === r || b.done || b.lane || (r.ghost > 0 && b !== this.you)) continue;
      const ds = wrap(b.s - r.s + L / 2, L) - L / 2;
      // a slow or stopped car ahead: steer for the wider gap in good time
      const reach = ((v * v - b.v * b.v) / (2 * limit(car.brake, v) * 0.55)) + v * 0.6;
      if (ds > 0 && ds < reach && ds < hazardAt && (b.v < v * 0.55 || b.spin > 0 || b.parked) && v > 6) { hazard = b; hazardAt = ds; }
      if (b.parked) continue;
      if (Math.abs(ds) < len + 0.6) beside.push(b);
      else if (ds > 0 && ds - len < gapF) { gapF = ds - len; front = b; }
      else if (ds < 0 && -ds - len < gapR) { gapR = -ds - len; rear = b; }
    }
    // --- the next corner
    const at = wrap(r.s, L);
    let next = 0, toApex = Infinity;
    this.bends.forEach((b, j) => {
      const d = wrap(b.s - at, L);
      if (d < toApex) { toApex = d; next = j; }
    });
    const bend = this.bends[next];
    let toBrake = wrap(bend.entry - at + L / 2, L) - L / 2;
    if (toBrake > toApex) toBrake -= L;
    const mind = rating(this.c, r.id), ai = this.c.ai / 110;
    if (next !== r.bend) {
      r.bend = next;
      const pressure = rear && gapR < v * 0.5 ? 1.7 : 1;
      const risk = (0.034 - 0.026 * ai) * pressure * (this.wet ? 1.7 : 1) * (r.life < 25 ? 1.6 : 1) * (2 - mind.awareness / 80);
      const roll = noise(this.c, 1000 + r.id * 57 + Math.round(r.s / 19));
      if (roll < risk && r.s > L * 0.25 && !this.vsc) {
        r.slip = roll < risk * 0.45 ? 2 : 1;
        r.slipUntil = this.clock + Math.max(1.2, Math.min(6, toApex / Math.max(12, v) + 1.3));
      }
    }
    if (r.slip && this.clock > r.slipUntil) r.slip = 0;
    const slipping = r.slip && toApex < v * 1.5 + 8;
    // --- choose a lane: default racing line
    let lane = ideal, late = 1, special = false;
    const free = (x: number) => Math.abs(x) <= room && !beside.some((b) => (b.t - r.t) * (x - r.t) > 0 && Math.abs(b.t - x) < wid + 0.2);
    const blue = rear && rear.s - r.s > L * 0.5 && gapR < v * 0.9;
    if (front && !this.vsc && !blue && r.spin <= 0) {
      const closing = v - front.v;
      const quick = closing > 0.4 || r.flap > front.flap + 0.4 || r.boost !== front.boost && r.boost || front.slip > 0 || r.skill > front.skill * 1.004 || front.v < this.plan.ideal[i] * r.skill * 0.93;
      if (r.planUntil < this.clock && gapF < Math.max(4, v * (0.34 + 0.3 * ai)) && quick) {
        const inside = bend.dir, near = toBrake < v * 2.4;
        const wide = front.t > 0 ? -1 : 1;
        const first = near ? inside : wide;
        const dare = noise(this.c, 3000 + r.id * 13 + Math.round(r.s / 45)) < 0.35 + 0.5 * ai + (mind.racecraft - 78) * 0.012;
        for (const side of [first, -first]) {
          if (!dare && near) break;
          if (near && side !== inside && toBrake < v * 0.8) continue;
          if (free(front.t + side * (wid + 0.45))) {
            r.side = side; r.prey = front.id; r.planUntil = this.clock + 2.6;
            break;
          }
        }
      }
    }
    if (r.planUntil > this.clock) {
      const prey = this.field.find((b) => b.id === r.prey);
      const ds = prey ? wrap(prey.s - r.s + L / 2, L) - L / 2 : 99;
      if (!prey || prey.lane || ds < -len - 1.5 || ds > len + v * 1.3 || this.vsc) r.planUntil = 0;
      else {
        lane = clamp(prey.t + r.side * (wid + 0.5), -room, room);
        if (r.side === bend.dir && toBrake < 20 && toBrake > -30) late = 1.012 + 0.012 * ai;
        special = true;
      }
    } else if (rear && !blue && gapR < v * 0.42 && rear.v > v - 1 && toBrake > 5 && toBrake < v * 2.2 && r.guardUntil < this.clock - 4 &&
      noise(this.c, 5000 + r.id * 29 + Math.round(r.s / 60)) < 0.2 + 0.45 * ai) r.guardUntil = this.clock + Math.min(3.5, toBrake / v + 0.5);
    if (!special && r.guardUntil > this.clock && Math.abs(bend.dir * rd.w * 0.42 - ideal) < rd.w) { lane = bend.dir * rd.w * 0.42; special = true; }
    if (blue) { lane = (r.t < 0 ? -1 : 1) * room * 0.95; special = true; }
    if (r.id === me(this.c) + 1 && this.c.bond > 70 && rear === this.you && gapR < 14 && this.position() > 1) late *= 0.985;
    if (slipping) {
      lane = -bend.dir * (rd.w + (r.slip === 2 ? 1.4 : 0.4)) * (toApex < v * 0.7 ? 1 : 0.6);
      special = true;
    }
    if (hazard) {
      const clear = wid + 0.7;
      if (Math.abs(lane - hazard.t) < clear || Math.abs(r.t - hazard.t) < clear) {
        const a = hazard.t - clear, b = hazard.t + clear;
        lane = a < -rd.w ? b : b > rd.w ? a : Math.abs(r.t - a) < Math.abs(r.t - b) ? a : b;
      }
      special = true;
    }
    // leave a car's width to anyone alongside
    for (const b of beside) {
      const side = b.t >= r.t ? 1 : -1, keep = b.t - side * (wid + (b === this.you ? 0.55 : 0.34));
      lane = side > 0 ? Math.min(lane, keep) : Math.max(lane, keep);
    }
    if (!slipping) lane = clamp(lane, -room, room);
    // --- speed for this lane
    const idx = rd.index(r.s + v * 0.03), off = r.t - ideal;
    const alt = off < 0 ? this.plan.left[idx] : this.plan.right[idx];
    const mix = clamp((Math.abs(off) - 0.5) / (rd.w * 0.9), 0, 1);
    let want = (this.plan.ideal[idx] * (1 - mix) + Math.min(alt, this.plan.ideal[idx]) * mix) * r.skill * Math.sqrt(this.grips(r)) * late;
    if (slipping) want *= r.slip === 2 ? (toApex < v * 0.8 ? 0.8 : 1.04) : 0.93;
    if (blue) want *= 0.94;
    if (this.vsc > 0) want = Math.min(want, this.plan.ideal[idx] * 0.6);
    else if (this.yellow > 0 && front && front.v < 15) want = Math.min(want, 24);
    for (const b of [front, hazard, ...beside]) {
      if (!b) continue;
      const ds = wrap(b.s - r.s + L / 2, L) - L / 2;
      if (ds <= 0) continue;
      const across = Math.min(Math.abs(b.t - r.t), Math.abs(b.t - lane) + 0.5);
      if (across > wid + 0.12) continue;
      const space = Math.max(0, ds - len - (0.35 + v * (k ? 0.045 : 0.03)));
      want = Math.min(want, Math.sqrt(b.v * b.v + 2 * limit(car.brake, v) * 0.62 * space) + (space > 0 ? 0 : -0.8));
    }
    // --- longitudinal
    const effort = rd.effort(car, rd.lineCurve[i], v, this.wet ? 0.74 : 1);
    const engine = Math.min(effort.drive, (car.power * r.engine + this.battery(r)) / Math.max(4, v));
    const drag = car.drag * v * v * (1 - (k === 4 ? 0.15 : 0.11) * r.flap) * (1 - this.tow(r) * 0.24) + 0.15 + effort.scrub + 9.81 * rd.grade[i];
    const need = (want - v) / 0.09;
    const accel = clamp(need, -limit(car.brake, v) * (this.wet ? 0.74 : 1) * 1.02 - drag, engine * (this.clock < 4 ? 0.9 + 0.1 * ai : 1) - drag);
    r.pedal = need < -2.5 ? clamp(need / 14, -1, -0.2) : need > 1 ? 1 : 0.35;
    r.v = Math.max(0, v + accel * dt);
    // --- lateral, as an offset from the racing line
    const goal = special || beside.length ? lane - ideal : 0;
    const cap = Math.min(k ? 4.4 : 2.9, 0.4 + v * 0.13);
    // holding a lane means steering against the drift of the racing line
    const drift = Math.abs(lane - ideal) > 0.02 && goal ? ((rd.sample(rd.line, r.s + 2) - ideal) / 2) * v : 0;
    const ask = clamp((goal - off) * 2.2 - drift, -cap - Math.abs(drift), cap + Math.abs(drift));
    r.rel += clamp(ask - r.rel, -dt * (k ? 11 : 13), dt * (k ? 11 : 13));
    const from = r.s;
    r.s += (r.v * dt) / clamp(1 - r.t * rd.curve[i], 0.6, 1.5);
    const before = r.t;
    r.t = rd.sample(rd.line, r.s) + off + r.rel * dt;
    if (r.v < 6) r.t = before + clamp(r.t - before, -r.v * dt * 0.25, r.v * dt * 0.25);
    r.t = clamp(r.t, -rd.wall[0][i] + wid / 2, rd.wall[1][i] - wid / 2);
    r.vt = (r.t - before) / dt;
    r.yaw += (clamp((r.t - before) / Math.max(0.02, r.s - from), -0.3, 0.3) - r.yaw) * Math.min(1, dt * 9);
  }

  /** Pit lane under automatic control. True while the car is in it. */
  private pits(r: Runner, dt: number) {
    const rd = this.road, L = rd.L, d = wrap(r.s, L);
    if (!this.racing) return false;
    const lastLap = r.s > this.target - L;
    if (r !== this.you && r.box < 0 && !r.stops && !r.lane && !lastLap && this.kind === 'race' && mustStop(this.c, this.wet)) {
      const plan = 0.42 + 0.3 * noise(this.c, 700 + r.id), window = this.online ? Math.min(plan, 1 - 1.15 / this.rounds) : plan;
      if (r.s > this.target * window || r.life < 22) r.box = r.tyre === 0 ? (noise(this.c, 730 + r.id) < 0.5 ? 3 : 1) : 0;
    }
    if (r === this.you && lastLap && r.box >= 0 && !r.lane) { r.box = -1; this.notice('Last lap, the pit lane is closed'); }
    if (!r.lane && r.box >= 0 && !lastLap) {
      // braking to the limiter, then to the box: too late for that and the call stands for the next lap
      const slowing = this.braking(r.v, 22.2), box = this.boxAt(r.id), ahead = d > L / 2 ? L - d : -d;
      const stop = slowing + Math.min(r.v, 22.2) ** 2 / 16 + 5;
      if (r.s > 0 && ahead > 0 && ahead < slowing + Math.max(rd.pitIn + 12, 42 - box) && ahead + box > stop) {
        r.lane = 1;
        if (r === this.you) this.notice('Pitting this lap');
      }
    }
    if (!r.lane) return false;
    const spot = this.boxAt(r.id), togo = wrap(spot - r.s + L / 2, L) - L / 2;
    const inLane = d > L - rd.pitIn || d < rd.pitOut;
    if (r === this.you && r.lane === 1 && inLane && r.v <= 23.5 && !this.limiter) { this.limiter = true; this.notice('Pit limiter on'); }
    if (r.lane !== 1) this.limiter = r === this.you ? false : this.limiter;
    const side = rd.w + 2.55;
    r.flap = 0; r.boost = false; r.yaw = 0;
    if (r === this.you) { this.heading *= 1 - dt * 6; this.yawRate = this.lat = this.slide = 0; this.steer *= 1 - dt * 6; this.ax = this.ay = 0; }
    if (r.lane === 2) {
      r.hold -= dt; r.v = 0; r.pedal = -1;
      if (r.hold <= 0) {
        r.lane = 3; r.stops++; r.life = 100; r.tyre = r.box; r.box = -1;
        if (r === this.you) { this.damage = Math.max(0, this.damage - 70); this.notice('Go'); }
      }
      return true;
    }
    let want = inLane ? 22.2 : Math.max(22.2, r.v - limit(this.car.brake, r.v) * 0.7 * dt);
    if (r.lane === 1 && togo < 60) want = Math.min(want, Math.sqrt(Math.max(0.2, 2 * 8 * Math.max(0, togo))));
    r.pedal = want < r.v - 0.1 ? -0.8 : 0.4;
    r.v += clamp(want - r.v, -limit(this.car.brake, r.v) * dt, 7 * dt);
    const goal = r.lane === 1 && togo < 14 && inLane ? side + 0.75 : side;
    if (inLane || r.lane === 1) r.t += clamp(goal - r.t, -dt * 5, dt * 5) * Math.min(1, r.v / 6);
    r.s += r.v * dt;
    if (r.lane === 1 && inLane && Math.abs(togo) < 0.35) {
      r.lane = 2;
      r.v = 0;
      r.hold = 2.1 + 1.1 * noise(this.c, 760 + r.id + r.stops) + (r === this.you ? Math.min(6, this.damage * 0.08) : 0);
    }
    if (r.lane === 3 && !inLane) {
      r.lane = 0; r.cool = 2; r.vt = r.rel = 0;
      // the exit is outside the white line: time to rejoin before track limits count
      if (r === this.you) this.off = -4;
    }
    return true;
  }
  /** metres to slow from one speed to another at the pace cars brake for the pits */
  private braking(from: number, to: number) {
    let m = 0;
    for (let v = from; v > to; v -= 2) m += (2 * v) / (limit(this.car.brake, v) * 0.7);
    return m;
  }
  boxAt(id: number) {
    return ((id >> 1) - 6) * 9 + 4;
  }

  private laps(r: Runner, from: number) {
    const L = this.road.L;
    if (from < 0 && r.s >= 0) { r.last = this.clock; if (r === this.you) this.firstLine = this.clock; }
    if (r.s < 0) return;
    // three equal sectors
    const third = (x: number) => Math.floor((wrap(x, L) / L) * 3);
    const lap = Math.floor(r.s / L) > Math.floor(from / L) && from >= 0;
    // pushed back over the line and across it again
    if (lap && this.clock - r.last < 5) return;
    if (from >= 0 && third(from) !== third(r.s) && r.s > from) {
      const n = third(from), sum = n === 0 ? 0 : n === 1 ? r.splits[0] : r.splits[0] + r.splits[1];
      if (n === 0) r.splits = [0, 0, 0];
      r.splits[n] = this.clock - r.last - sum;
      if (!r.bestSplits[n] || r.splits[n] < r.bestSplits[n]) r.bestSplits[n] = r.splits[n];
      this.sectorBest[n] = Math.min(this.sectorBest[n], r.splits[n]);
    }
    if (r === this.you && this.gates.length)
      for (const g of this.gates) {
        const a = wrap(from - g.s, L), b = wrap(r.s - g.s, L);
        if (a > L / 2 && b < L / 2) {
          this.gateSeen++;
          const ok = Math.abs(r.t - g.t) < this.gateWidth;
          g.hit = ok ? 1 : -1;
          if (ok) this.gateHits++;
        }
      }
    if (!lap) return;
    const time = this.clock - r.last;
    r.last = this.clock;
    if (!r.best || time < r.best) r.best = time;
    if (this.racing && r.s < this.target) r.overtake = this.k === 4 && !this.wet && r.gap < 1;
    if (r.s < this.target || this.remote.has(r.id)) return;
    r.done = true;
    r.time = this.clock;
    if (this.online) r.s = this.finishedAt(r.time);
    if (this.kind === 'race' && !r.stops && mustStop(this.c, this.wet)) {
      r.penalty += 25;
      if (r === this.you) this.notice('Missed pit stop, 25 second penalty');
    }
  }

  /** Online: finished cars keep their order in the timing tower. */
  finishedAt(time: number) {
    return this.target + 600 - Math.min(5000, time) * 0.1;
  }

  /**
   * Contact with a car driven elsewhere. Only the local car reacts, and gently: the remote one is
   * shown a moment late, so it may never push anybody off the road or into a spin.
   */
  private brush(r: Runner, o: Runner, ds: number, dt: number, deepS: number, deepT: number) {
    if (o.ghost > 0) return;
    const mine = r === this.you;
    if (deepT < deepS * 0.55) {
      const away = dt >= 0 ? -1 : 1, into = Math.max(0, (o.vt - r.vt) * away);
      if (r.t * away < this.road.w - this.car.width / 2) {
        r.t += away * Math.min(deepT * 0.5, 0.012);
        const give = Math.min(into * 0.58, Math.max(0, 1.5 - (mine ? this.shoved : 0)));
        if (mine) this.shoved += give;
        this.nudge(r, away * give);
      }
      if (mine) this.contact(into * 0.3, 6);
      return;
    }
    if (ds > 0) {
      const hit = r.v - o.v;
      r.s -= Math.min(deepS * 0.5, 0.03);
      if (hit <= 0) return;
      r.v = Math.max(0, (r.v + o.v) / 2 - hit * 0.12);
      if (!mine || this.you.cool > 0) return;
      if (hit > 6) this.penalty(5, 'Causing a collision');
      this.contact(hit * 0.45, 12);
    } else {
      const push = Math.min(Math.max(0, (o.v - r.v) * 0.4), Math.max(0, 1.5 - (mine ? this.shoved : 0)));
      if (mine) this.shoved += push;
      r.s += Math.min(deepS * 0.5, 0.03);
      r.v += push;
      if (mine && push > 0.4 && this.you.cool <= 0) { this.you.cool = 0.7; this.notice('Contact'); }
    }
  }

  private collisions() {
    const L = this.road.L, len = this.car.length, wid = this.car.width, a = this.you, f = this.field;
    for (let i = 0; i < f.length; i++)
      for (let j = i + 1; j < f.length; j++) {
        const b = f[i], d = f[j];
        if (b.done || d.done || b.lane || d.lane || (b.parked && d.parked)) continue;
        if ((b.ghost > 0 || d.ghost > 0) && b !== a && d !== a) continue;
        const ds = wrap(d.s - b.s + L / 2, L) - L / 2, dt = d.t - b.t;
        if (Math.abs(ds) >= len || Math.abs(dt) >= wid) continue;
        const deepS = len - Math.abs(ds), deepT = wid - Math.abs(dt);
        const mine = b === a || d === a, far = this.remote.has(b.id), other = this.remote.has(d.id);
        if (far || other) {
          if (!other) this.brush(d, b, -ds, -dt, deepS, deepT);
          else if (!far) this.brush(b, d, ds, dt, deepS, deepT);
          continue;
        }
        if (deepT < deepS * 0.55) {
          // wheel to wheel: push apart and trade sideways speed
          const dir = dt >= 0 ? 1 : -1, into = Math.max(0, (b.vt - d.vt) * dir);
          const wb = b.parked ? 0 : d.parked ? 1 : 0.5;
          b.t -= dir * deepT * wb; d.t += dir * deepT * (1 - wb);
          this.nudge(b, -dir * into * 0.58); this.nudge(d, dir * into * 0.58);
          if (mine) this.contact(into * 0.45, 12);
        } else {
          const rear = ds > 0 ? b : d, front = ds > 0 ? d : b, hit = rear.v - front.v;
          rear.s -= deepS * 0.5; if (!front.parked) front.s += deepS * 0.5;
          if (hit > 0) {
            const mean = front.parked ? 0 : (rear.v + front.v) / 2;
            rear.v = Math.max(0, mean - hit * 0.12);
            if (!front.parked) front.v = mean + hit * 0.12;
            if (mine && a.cool <= 0) {
              const other = b === a ? d : b;
              if (rear === a && hit > 3.5 && this.racing) this.penalty(5, 'Causing a collision');
              else if (rear !== a && hit > 3.5) other.penalty += 5;
              if (other.id === me(this.c) + 1 && hit > 2) this.bondLost += 5;
              this.contact(hit * 0.55, 20);
            }
            if (hit > (mine ? 8 : 13)) for (const r of [rear, front]) if (r !== a && !r.parked) { r.spin = 2.6; this.yellow = 5; }
          }
        }
      }
  }
  private nudge(r: Runner, v: number) {
    if (r.parked) return;
    if (r !== this.you) { r.rel = clamp(r.rel + v, -7, 7); r.vt += v; return; }
    this.lat += v * Math.cos(this.heading);
    this.yawRate += v * 0.05;
  }

  // ---------------------------------------------------------------- results
  /** Classification of a qualifying lap against the simulated field. */
  qualifying() {
    const time = this.invalid || this.you.dnf || !this.you.best ? Infinity : this.you.best;
    return gridList(this.c)
      .map((id) => ({ id, time: id === me(this.c) ? time : this.qualiTime(id) }))
      .sort((a, b) => a.time - b.time);
  }
  qualifyingGrid() {
    return Math.min(count(this.c), this.qualifying().findIndex((q) => q.id === me(this.c)) + 1 + this.c.drop);
  }
  /** Practice programme grade, 0 to 3, with the figure that decided it. */
  grade(): { grade: number; text: string } {
    const id = this.programme, a = this.you, ref = this.reference;
    if (!id || a.dnf || !a.done) return { grade: 0, text: 'Programme not completed' };
    const step = (x: number, gold: number, silver: number, bronze: number) => (x <= gold ? 3 : x <= silver ? 2 : x <= bronze ? 1 : 0);
    if (id === 'track') {
      const share = this.gateHits / Math.max(1, this.gateSeen);
      // crawling round for the gates teaches nothing: the grade also needs pace
      const pace = a.best && !this.invalid ? step(a.best / ref, 1.06, 1.1, 1.16) : a.best ? 1 : 0;
      return { grade: Math.min(pace, step(1 - share, 0.2, 0.4, 0.62)), text: this.gateHits + ' of ' + this.gateSeen + ' gates' + (pace < 3 ? ', off the pace' : '') };
    }
    if (id === 'tyre') {
      const used = (100 - a.life) / 2, soft = 100 / (7 * endurance[a.tyre]);
      return { grade: a.best > ref * 1.08 ? 0 : step(used / soft, 0.92, 1.05, 1.22), text: used.toFixed(1) + '% wear per lap' };
    }
    if (id === 'energy') {
      const grade = a.best > ref * 1.03 ? Number(a.best <= ref * 1.05) : step(1 - a.soc, 0.45, 0.6, 0.75);
      return { grade, text: Math.round(a.soc * 100) + '% charge left' };
    }
    if (this.invalid && id === 'quali') return { grade: 0, text: 'Track limits' };
    const time = id === 'race' ? (a.time - this.firstLine) / Math.max(1, this.target / this.road.L) : a.best;
    return { grade: id === 'race' ? Math.min(this.invalid ? 1 : 3, step(time / ref, 1.02, 1.035, 1.06)) : step(time / ref, 1.002, 1.015, 1.035), text: ((time / ref - 1) * ref >= 0 ? '+' : '') + (time - ref).toFixed(2) + 's to target' };
  }
  /** Clock when the run-up reached the start line. */
  firstLine = 0;
  programmeName() {
    return programmes.find((p) => p.id === this.programme)?.name ?? '';
  }

  results(): Result[] {
    return this.field
      .map((r) => {
        const remaining = Math.max(0, this.target - r.s);
        const pace = Math.max(8, Math.max(0.1, r.s) / Math.max(20, this.clock));
        const due = this.kind === 'race' && mustStop(this.c, this.wet) && !r.stops && !r.done ? 9 : 0;
        return { id: r.id, penalty: r.penalty, dnf: r.dnf, best: r.best, time: (r.time || this.clock + remaining / pace + r.hold + due) + r.penalty };
      })
      .sort((a, b) => Number(a.dnf) - Number(b.dnf) || a.time - b.time);
  }
}
