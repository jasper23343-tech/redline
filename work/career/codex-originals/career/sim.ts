import * as T from 'three';
import {
  type Career,
  type Result,
  clamp,
  count,
  gridList,
  me,
  power,
  eventId,
  noise,
  venue,
  laps,
  rain,
} from './state';

type Data = { length: number; points: number[][] };
const kart: Record<string, Data> = {
  k1: {
    length: 890,
    points: [
      [0, 0],
      [90, 0],
      [126, 27],
      [116, 64],
      [55, 80],
      [32, 117],
      [-47, 120],
      [-95, 86],
      [-98, 50],
      [-70, 9],
    ],
  },
  k2: {
    length: 1120,
    points: [
      [0, 0],
      [120, 0],
      [141, -24],
      [128, -65],
      [72, -75],
      [55, -43],
      [10, -38],
      [-7, -77],
      [-64, -86],
      [-93, -55],
      [-85, -15],
    ],
  },
  k3: {
    length: 1230,
    points: [
      [0, 0],
      [110, 0],
      [150, 32],
      [125, 65],
      [76, 51],
      [34, 85],
      [85, 117],
      [69, 153],
      [-38, 147],
      [-104, 92],
      [-66, 45],
      [-103, 18],
      [-82, 0],
    ],
  },
  k4: {
    length: 1340,
    points: [
      [0, 0],
      [136, 0],
      [162, 34],
      [104, 67],
      [66, 32],
      [20, 69],
      [53, 118],
      [11, 145],
      [-42, 116],
      [-18, 64],
      [-72, 42],
      [-105, 94],
      [-162, 92],
      [-160, 38],
      [-106, 0],
    ],
  },
};
export const wrap = (v: number, L: number) => ((v % L) + L) % L;
export const pace = [31, 66, 78, 89, 98];
const accel = [5.9, 8.5, 10.3, 12.1, 14.9],
  brake = [10, 14, 18, 22, 29];
export class Road {
  path: T.Vector3[] = [];
  yaw: number[] = [];
  curve: number[] = [];
  n: number;
  L: number;
  step: number;
  w: number;
  constructor(id: string, routes: Record<string, Data>) {
    const data = kart[id] || routes[id];
    this.L = data.length;
    this.w = kart[id] ? 4.7 : 7.6;
    this.n = Math.round(this.L / (kart[id] ? 1.6 : 3));
    this.step = this.L / this.n;
    const pts = data.points
      .map(([x, z]) => new T.Vector3(x, 0, z))
      .filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > 0.2);
    const spline = new T.CatmullRomCurve3(pts, true);
    spline.arcLengthDivisions = this.n * 3;
    const scale = this.L / spline.getLength();
    for (let i = 0; i < this.n; i++) this.path.push(spline.getPointAt(i / this.n).multiplyScalar(scale));
    for (let k = 0; k < 5; k++)
      this.path = this.path.map((p, i, a) =>
        p
          .clone()
          .multiplyScalar(0.5)
          .addScaledVector(a[wrap(i - 1, this.n)], 0.25)
          .addScaledVector(a[(i + 1) % this.n], 0.25),
      );
    for (let i = 0; i < this.n; i++) {
      const d = this.path[(i + 1) % this.n].clone().sub(this.path[wrap(i - 1, this.n)]);
      this.yaw.push(Math.atan2(d.z, d.x));
    }
    for (let i = 0; i < this.n; i++) {
      const d = this.yaw[(i + 2) % this.n] - this.yaw[wrap(i - 2, this.n)];
      this.curve.push(Math.atan2(Math.sin(d), Math.cos(d)) / (4 * this.step));
    }
  }
  index(s: number) {
    return Math.floor(wrap(s, this.L) / this.step) % this.n;
  }
  at(s: number, t = 0) {
    const i = this.index(s),
      j = (i + 1) % this.n,
      f = wrap(s, this.L) / this.step - i;
    const diff = this.yaw[j] - this.yaw[i],
      a = this.yaw[i] + Math.atan2(Math.sin(diff), Math.cos(diff)) * f;
    const p = this.path[i].clone().lerp(this.path[j], f);
    p.x -= Math.sin(a) * t;
    p.z += Math.cos(a) * t;
    return { p, a };
  }
}
export type Controls = { gas: boolean; stop: boolean; steer: number };
export type Runner = Result & {
  s: number;
  t: number;
  v: number;
  skill: number;
  lane: number;
  life: number;
  pit: number;
  stops: number;
  last: number;
  done: boolean;
  cool: number;
  // Optional for races saved before pedal travel and tactical decisions.
  pedal?: number;
  moveUntil?: number;
  defendUntil?: number;
  checkAfter?: number;
  wideUntil?: number;
};
export class Heat {
  k: number;
  wet: boolean;
  speed: number[] = [];
  field: Runner[];
  you: Runner;
  target: number;
  clock = -4;
  finished = false;
  damage = 0;
  hits = 0;
  drs = false;
  flag = '';
  until = 0;
  lat = 0;
  heading = 0;
  yawRate = 0;
  steer = 0;
  warn = 0;
  off = 0;
  yellow = 0;
  compound: number;
  requested = -1;
  invalid = false;
  constructor(
    public c: Career,
    public road: Road,
    public quali = false,
  ) {
    this.k = c.tier;
    this.wet = rain(c);
    this.compound = c.tyre;
    this.target = road.L * (quali ? 1 : laps(c));
    const k = this.k;
    this.speed = road.curve.map((v) =>
      Math.min(
        pace[k],
        Math.sqrt(([12, 16, 20, 24, 31][k] * (this.wet ? 0.79 : 1)) / Math.max(0.0001, Math.abs(v))),
      ),
    );
    for (let i = road.n * 2 - 1; i >= 0; i--) {
      const j = i % road.n;
      this.speed[j] = Math.min(
        this.speed[j],
        Math.sqrt(this.speed[(j + 1) % road.n] ** 2 + 2 * brake[k] * 0.76 * road.step),
      );
    }
    const ids = gridList(c)
      .filter((i) => i !== me(c))
      .sort((a, b) => this.rating(b) - this.rating(a));
    ids.splice((c.grid || count(c)) - 1, 0, me(c));
    this.field = (quali ? [me(c)] : ids).map((id, j) => ({
      id,
      s: quali ? 0 : -3 - j * (k ? 6.7 : 3.6),
      t: quali ? 0 : (j % 2 ? 1 : -1) * (k ? 2.05 : 1.34),
      v: 0,
      time: 0,
      best: 0,
      last: 0,
      penalty: 0,
      dnf: false,
      done: false,
      life: 100,
      pit: 0,
      stops: 0,
      cool: 0,
      skill: [0.77, 0.921, 0.982, 1.018][c.level] * this.rating(id),
      lane: 0,
    }));
    this.you = this.field.find((r) => r.id === me(c))!;
  }
  rating(i: number) {
    return (
      0.961 +
      power(i >> 1) +
      noise(this.c, i) * 0.035 +
      (i === me(this.c) + 1 && (eventId(this.c) === 1 || eventId(this.c) === 4) && this.c.decision === 0
        ? 0.024
        : 0)
    );
  }
  get grip() {
    const wet = this.wet,
      tyre = this.compound;
    return (
      (wet ? (tyre === 2 ? 1 : 0.71) : [1.042, 0.99, 0.83][tyre]) *
      (1 - Math.max(0, 40 - this.you.life) * 0.006) *
      (1 + this.c.parts[1] * 0.015)
    );
  }
  get motor() {
    const c = this.c,
      bonus = eventId(c);
    return (
      1 +
      power(c.team) +
      0.012 * c.parts[0] +
      0.0003 * (c.trust - 50) -
      c.wear * 0.0009 -
      this.damage * 0.002 +
      (c.decision === 1 && (bonus === 1 || bonus === 4)
        ? 0.021
        : bonus === 6 && !c.decision
          ? 0
          : bonus === 6
            ? -0.025
            : 0)
    );
  }
  recommended(s = this.you.s) {
    return Math.min(pace[this.k] * this.motor, this.speed[this.road.index(s)] * Math.min(1.04, this.grip) * 0.958);
  }
  notice(msg: string, sec = 3) {
    this.flag = msg;
    this.until = this.clock + sec;
  }
  penalty(n: number, msg: string) {
    if (this.quali) {
      this.invalid = true;
      this.notice('Lap invalid · ' + msg);
      return;
    }
    this.you.penalty += n;
    this.notice(msg + '  +' + n + 's');
  }
  reset() {
    const a = this.you;
    if (this.clock < 0 || a.pit || a.done) return;
    a.t = 0;
    a.v = 0;
    a.pedal = 0;
    this.steer = this.yawRate = this.heading = this.lat = 0;
    this.penalty(5, 'Recovery');
    a.cool = 2;
  }
  contact(severity: number) {
    const a = this.you;
    if (a.cool > 0) return;
    a.cool = 1.45;
    this.hits++;
    this.yellow = 4;
    this.damage = clamp(this.damage + Math.min(58, 7 + severity * 1.45) * (1 - this.c.parts[3] * 0.1));
    this.notice('Yellow flag · contact' + (a.penalty ? ' · +' + a.penalty + 's total' : ''));
    if (this.damage >= 100) {
      a.dnf = true;
      a.done = true;
    }
  }
  position() {
    return 1 + this.field.filter((b) => b !== this.you && b.s > this.you.s && !b.dnf).length;
  }
  step(dt: number, input: Controls) {
    if (this.finished) return;
    this.clock += dt;
    if (this.clock < 0) return;
    this.yellow = Math.max(0, this.yellow - dt);
    this.drs = false;
    const a = this.you,
      k = this.k,
      rd = this.road,
      L = rd.L,
      carLen = k ? 4.95 : 2.05,
      w = k ? 2 : 1.4;
    for (const r of this.field) {
      if (r.done) continue;
      r.cool = Math.max(0, r.cool - dt);
      if (r.pit > 0) {
        r.pit = Math.max(0, r.pit - dt);
        if (!r.pit) {
          r.stops++;
          r.life = 100;
          if (r === a) {
            this.compound = this.requested;
            this.requested = -1;
            this.damage = Math.max(0, this.damage - 55);
            this.notice('Go · new tyres');
          }
          r.cool = 2;
          r.t = rd.w - 0.75;
        }
        continue;
      }
      const idx = rd.index(r.s),
        turn = rd.curve[idx],
        limit = this.speed[idx];
      let nearest = Infinity,
        behind = Infinity,
        rivalAhead = false,
        lead: Runner | undefined;
      for (const b of this.field) {
        if (b === r || b.done || b.pit) continue;
        const gap = wrap(b.s - r.s, L);
        if (gap < r.v) rivalAhead = true;
        if (r.s > b.s && b.v > r.v - 1.5) behind = Math.min(behind, r.s - b.s);
        if (gap < nearest && Math.abs(b.t - r.t) < w * 1.04) {
          nearest = gap;
          lead = b;
        }
      }
      // A simplified DRS zone needs a full lap, a dry green track and a rival
      // inside one second. It closes under braking or when the straight ends.
      const drs =
        k >= 2 &&
        !this.wet &&
        !this.yellow &&
        r.s > L &&
        r.v > 35 &&
        (r !== a || !input.stop) &&
        rivalAhead &&
        Math.abs(turn) < 0.0016 &&
        Math.abs(rd.curve[rd.index(r.s + 65)]) < 0.002;
      if (r === a) this.drs = drs;
      const tow = (nearest < 42 && r.v > 21 ? 1.024 : 1) * (drs ? 1.042 : 1);
      if (r === a) {
        const outside = Math.abs(r.t) > rd.w + 0.26;
        const grip = this.grip,
          drive = this.motor,
          max = pace[k] * drive * tow;
        const v = r.v,
          wetFactor = this.wet ? 0.79 : 1;
        const cornerGrip = [12.8, 16, 20, 24, 31][k] * wetFactor * grip ** 2 * (outside ? 0.55 : 1);
        const assist = this.c.assist;
        // Smooth a digital wheel, then limit its lock at speed. A/D creates yaw,
        // not a lateral translation. Both axes consume the same tyre budget.
        const unwind = !input.steer || this.steer * input.steer < 0;
        const rate = k ? (input.steer ? 4.9 : 7.8) : unwind ? 9 : 6.6 - Math.min(v, 30) * 0.064;
        this.steer += clamp(input.steer - this.steer, -dt * rate, dt * rate);
        const wheelbase = [1.035, 2.62, 2.86, 3.1, 3.38][k];
        const lateralDemand = cornerGrip * (assist ? 1.14 : 1.36);
        const lock = Math.min(0.53, Math.atan((wheelbase * lateralDemand) / Math.max(1, v * v)));
        const angle = lock * this.steer;
        const demand = (v * v * Math.tan(angle)) / wheelbase;
        // Kart pedals: brake priority and fast release for a short trail-brake
        // phase on turn-in. Rising throttle is slower than lifting off.
        const request = input.stop ? -1 : input.gas ? 1 : 0;
        const prior = r.pedal ?? 0;
        const start = prior * request < 0 ? 0 : prior;
        r.pedal = k ? request : start + clamp(request - start, -dt * 14, dt * (start < 0 ? 12 : 8));
        const brakeInput = Math.max(0, -r.pedal);
        const throttle = Math.max(0, r.pedal);
        const driveForce = accel[k] * drive * throttle * (1 - 0.46 * Math.pow(v / max, 1.45));
        const resistance = accel[k] * drive * 0.54 * (v / max) ** 2 + (1 - throttle) * 1.05 + (outside ? 6.2 : 0);
        const brakeForce =
          brake[k] * grip * (1 + this.c.parts[2] * 0.046) * (outside ? 0.56 : 1) * Math.sqrt(wetFactor);
        const brakeUse = brakeInput * (assist ? 0.72 : 0.86);
        const traction = k ? 0.075 * throttle : Math.min(0.95, driveForce / cornerGrip) ** 2;
        const available = cornerGrip * Math.sqrt(1 - brakeUse ** 2 - traction);
        const lateral = clamp(demand, -available, available);
        const braking = brakeInput * brakeForce * (1 - (0.24 * Math.abs(lateral)) / cornerGrip);
        // A kart's locked axle scrubs speed at high corner loads. Leaving
        // a slipstream should bleed speed under drag, never snap to the cap.
        const load = Math.abs(lateral) / cornerGrip;
        const scrub = k ? 0 : (0.45 + 0.032 * v) * load ** 2;
        r.v = clamp(v + dt * (driveForce - resistance - braking - scrub), 0, Math.max(v, max));
        // Heading is relative to the local tangent. Subtract the actual change
        // in tangent so holding throttle on its own sends the kart straight on.
        const radiusCorrection = clamp(1 - r.t * turn, 0.68, 1.36);
        const along = (v * Math.cos(this.heading)) / radiusCorrection;
        const rotation = k ? 1 : 1 + brakeInput * load * (assist ? 0.09 : 0.23);
        const yaw = rotation * lateral / Math.max(v, 1);
        const response = k ? 12 : (unwind ? 22 : 18) * Math.sqrt(wetFactor) * grip;
        this.yawRate += (yaw - this.yawRate) * (1 - Math.exp(-dt * response));
        const straightening = assist ? (input.steer ? 0.72 : 2.65) : 0.27;
        this.heading = clamp(
          this.heading + dt * (this.yawRate - turn * along - straightening * this.heading),
          -1.33,
          1.33,
        );
        this.lat = r.v * Math.sin(this.heading);
        r.t += this.lat * dt;
        if (outside) {
          this.off += dt;
          if (this.off > 0.52 && this.off - dt <= 0.52) {
            this.warn++;
            if (this.quali || this.warn % 3 === 0) this.penalty(5, 'Track limits');
            else this.notice('Track limits · ' + (this.warn % 3) + '/3');
          }
        } else this.off = 0;
        if (Math.abs(r.t) > rd.w + 3.4) {
          r.t = Math.sign(r.t) * (rd.w + 3.35);
          if (r.cool <= 0) {
            this.contact(Math.abs(this.lat) + r.v * 0.21);
            r.v *= 0.42;
          }
          this.heading = -Math.sign(r.t) * 0.115;
          this.yawRate = 0;
          this.lat = -Math.sign(r.t) * 2.5;
        }
      } else {
        const top = pace[k] * (1 + power(r.id >> 1)) * tow;
        const tyreLoss = 1 - Math.max(0, 35 - r.life) * 0.004;
        const next = rd.index(r.s + Math.max(3, r.v * 0.37));
        const apex = clamp(rd.curve[next] * rd.w * (k ? 25 : 16), -rd.w * 0.57, rd.w * 0.57);
        let target = Math.min(top, limit * r.skill * tow * tyreLoss);
        const sideClear = (lane: number) =>
          !this.field.some(
            (b) =>
              b !== r &&
              !b.done &&
              !b.pit &&
              b.t > Math.min(lane, r.t) - w &&
              b.t < Math.max(lane, r.t) + w &&
              Math.abs(wrap(b.s - r.s + L / 2, L) - L / 2) < carLen + 1.5 &&
              // Always allow opening the gap after a glancing impact.
              (Math.abs(b.t - r.t) >= w || (lane - r.t) * (b.t - r.t) > 0),
          );
        let desired = apex;
        // Let a car lapping us through without weaving back into its lane.
        const blue =
          a.s - r.s > L * 0.75 &&
          (wrap(r.s - a.s, L) < Math.max(25, a.v * 1.35) || wrap(a.s - r.s, L) < carLen + 9);
        // Commit to one line before braking. Roll errors once per approach,
        // keyed to the corner and lap rather than the frame rate.
        const entry = rd.curve[rd.index(r.s + r.v * 0.95)];
        const inside = Math.sign(entry);
        if (r.s > (r.checkAfter ?? 0) && r.v > 10 && Math.abs(turn) < 0.008 &&
            Math.abs(entry) * r.v ** 2 > (k ? 11 : 6) && !blue && !this.yellow) {
          r.checkAfter = r.s + Math.max(35, r.v * 2.2);
          const pressure = behind < r.v * 0.65;
          const chance = [0.085, 0.047, 0.026, 0.012][this.c.level] *
            (this.wet ? 1.6 : 1) * (pressure ? 1.45 : 1) * (r.life < 30 ? 1.5 : 1);
          const roll = noise(this.c, 1000 + r.id + 23 * Math.floor((r.s + r.v * 0.95) / 60));
          if (roll < chance) r.wideUntil = this.clock + 1.85;
          else if (pressure && behind > carLen + r.v * 0.15 && nearest > r.v * 0.8 &&
                   this.clock >= (r.moveUntil ?? 0) && roll < 0.42 + this.c.level * 0.17) {
            const defend = inside * rd.w * 0.38;
            if (sideClear(defend)) {
              r.lane = defend;
              r.defendUntil = this.clock + 1.15;
            }
          }
        }
        const committed = this.clock < (r.moveUntil ?? 0) || this.clock < (r.defendUntil ?? 0);
        const mistake = this.clock < (r.wideUntil ?? 0);
        if (committed) desired = r.lane;
        if (mistake) {
          // Miss the apex, run wide, then smoothly recover pace.
          const left = r.wideUntil! - this.clock;
          target *= 1 - 0.17 * Math.min(1, left * 2);
          desired = -Math.sign(apex || entry) * rd.w * 0.59;
        }
        if (lead && nearest < carLen + Math.max(10, r.v * 0.87) && r.v > lead.v - 3) {
          const preferred = Math.abs(entry) > 0.004 ? inside : lead.t > 0 ? -1 : 1;
          const lane1 = lead.t + preferred * w * 1.35,
            lane2 = lead.t - preferred * w * 1.35;
          const free = (lane: number) => Math.abs(lane) < rd.w - w * 0.6 && sideClear(lane);
          if (!committed && !mistake && !blue && !this.yellow) {
            desired = free(lane1) ? lane1 : free(lane2) ? lane2 : r.t;
            if (desired !== r.t) r.moveUntil = this.clock + 1.35;
          }
          const room = Math.max(0, nearest - carLen - 0.7);
          target = Math.min(target, Math.sqrt(lead.v ** 2 + 2 * brake[k] * 0.8 * room));
          if (room < 0.4) target = Math.min(target, Math.max(0, lead.v - 0.7));
        }
        if (blue) {
          const yieldLane = rd.w * 0.7 * (r.t < -0.6 ? -1 : 1);
          desired = sideClear(yieldLane) ? yieldLane : sideClear(-yieldLane) ? -yieldLane : r.t;
          if (Math.abs(desired) < w && Math.abs(r.t) < w) target = Math.min(target, r.v * 0.95);
        }
        const giving = r.id === me(this.c) + 1 && this.c.bond > 70 && r.s > a.s && r.s - a.s < 16;
        if (giving && !blue) {
          desired = -rd.w * 0.62;
          target *= 0.963;
        }
        r.lane = sideClear(desired) ? desired : r.t;
        const rate = Math.min(r.v * 0.32, blue ? 5.5 : 2.4 + this.c.level * 0.48);
        r.t = clamp(r.t + clamp(r.lane - r.t, -dt * rate, dt * rate), -rd.w + 0.25, rd.w - 0.25);
        const thrust =
          accel[k] *
          (1 + power(r.id >> 1)) *
          Math.min(1, r.skill) *
          (1 - 0.46 * (r.v / top) ** 1.45 - 0.54 * (r.v / top) ** 2);
        r.v = clamp(r.v + clamp(target - r.v, -brake[k] * dt, Math.max(0, thrust) * dt), 0, top);
      }
      const old = r.s;
      r.s +=
        r.v *
        dt *
        (r === a
          ? Math.cos(this.heading) / clamp(1 - r.t * turn, 0.68, 1.36)
          : 1 / clamp(1 - r.t * turn, 0.88, 1.12));
      r.life = Math.max(
        0,
        r.life -
          ((r.s - old) / L) *
            (r === a ? [18, 10, 12][this.compound] : 13) *
            (this.wet && r === a && this.compound !== 2 ? 1.4 : 1),
      );
      if (old < 0 && r.s >= 0) r.last = this.clock;
      if (Math.floor(old / L) < Math.floor(r.s / L) && r.s >= L) {
        const lap = this.clock - r.last;
        r.last = this.clock;
        if (!r.best || lap < r.best) r.best = lap;
        if (r.s >= this.target) {
          r.done = true;
          r.time = this.clock;
          if (!this.quali && k >= 3 && !r.stops && !this.wet) {
            r.penalty += 25;
            if (r === a) this.notice('Missed stop +25s');
          }
        } else if (
          !this.quali &&
          ((r === a && this.requested >= 0) ||
            (r !== a &&
              !r.stops &&
              k >= 3 &&
              !this.wet &&
              Math.round(r.s / L) === Math.floor(laps(this.c) / 2) + (r.id % 2)))
        ) {
          r.pit = 8.5 + (r === a ? this.damage * 0.052 : 0);
          r.v = 0;
          r.t = rd.w + 1.55;
          if (r === a) {
            this.lat = 0;
            this.heading = this.yawRate = this.steer = 0;
            r.pedal = 0;
            this.drs = false;
          }
        }
      }
      if (r.t > rd.w - 1 && r.stops && r.cool > 0 && !r.pit) r.t -= dt * 4;
    }
    for (let i = 0; i < this.field.length; i++)
      for (let j = i + 1; j < this.field.length; j++) {
        const b = this.field[i],
          d = this.field[j];
        if (b.done || d.done || b.pit || d.pit) continue;
        const ds = wrap(d.s - b.s + L / 2, L) - L / 2;
        if (Math.abs(ds) >= carLen || Math.abs(b.t - d.t) >= w) continue;
        const rear = ds > 0 ? b : d,
          front = rear === b ? d : b,
          dv = rear.v - front.v;
        if ((b === a || d === a) && a.cool <= 0) {
          const other = a === b ? d : b;
          if (Math.abs(dv) > 3.4 || Math.abs(this.lat) > 3) {
            if (rear === a && dv > 3) this.penalty(5, 'Causing contact');
            if (rear !== a && dv > 3) rear.penalty += 5;
            this.contact(Math.abs(dv) + Math.abs(this.lat));
            if (other.id === me(this.c) + 1 && !this.quali) this.c.bond = clamp(this.c.bond - 6);
          }
        }
        if (Math.abs(ds) > carLen * 0.75) {
          rear.s -= Math.min(carLen - Math.abs(ds), Math.max(0.01, rear.v * dt));
          rear.v = Math.min(rear.v, front.v * 0.96);
        } else {
          const push = (w - Math.abs(d.t - b.t)) * 0.51 * (d.t >= b.t ? 1 : -1);
          b.t -= push;
          d.t += push;
        }
      }
    this.finished = a.done;
  }
  qualifyingGrid() {
    const base = this.speed.reduce((v, s) => v + this.road.step / s, 0) + (pace[this.k] / accel[this.k]) * 0.55;
    const n = gridList(this.c).filter(
      (id) =>
        id !== me(this.c) && base / (this.rating(id) * [0.77, 0.921, 0.982, 1.018][this.c.level]) < this.clock,
    ).length;
    return this.invalid || this.you.dnf ? count(this.c) : Math.min(count(this.c), n + 1 + this.c.drop);
  }
  results() {
    return this.field
      .map((r) => {
        const remaining = Math.max(0, this.target - r.s);
        const projected = remaining / Math.max(6, r.s / Math.max(0.1, this.clock));
        const due = this.k >= 3 && !this.wet && !r.stops && !r.pit && !r.done ? 8.5 : 0;
        return {
          id: r.id,
          penalty: r.penalty,
          dnf: r.dnf,
          best: r.best,
          time: (r.time || this.clock + projected + r.pit + due) + r.penalty,
        };
      })
      .sort((a, b) => Number(a.dnf) - Number(b.dnf) || a.time - b.time);
  }
}
