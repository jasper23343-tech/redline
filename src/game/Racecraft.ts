import type { Racer, AiDriver } from './AI';
import type { RaceDirector } from './RaceDirector';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ramp = (x: number) => { const t = clamp(x); return t*t*(3-2*t); };

/** Only a nearby, aligned car ahead supplies a wake. Do not sum overlapping wakes. */
export function draft(field: Racer[], dt: number) {
  for (const r of field) {
    const v = r.vehicle, a = v.telemetry;
    let wake = 0;
    if (a.speed > 18 && !a.pitLimiter) for (const other of field) {
      if (other === r) continue;
      const b = other.vehicle.telemetry;
      if (b.speed < 20 || b.pitLimiter || Math.cos(a.heading - b.heading) < .96) continue;
      const dx = b.position.x - a.position.x, dz = b.position.z - a.position.z;
      const x = Math.cos(b.heading), z = Math.sin(b.heading);
      const along = dx*x + dz*z;
      if (along < 3 || along > 85 || Math.abs(a.position.y - b.position.y) > 5) continue;
      const lateral = Math.abs(dx*z - dz*x);
      wake = Math.max(wake, ramp((85-along)/75) * ramp(1-lateral/(2.2+along*.018)) * ramp((b.speed-20)/22));
    }
    v.tow += (wake - v.tow) * (1-Math.exp(-dt*5));
  }
}

/** Guided pit lane. Each team uses a separate stall, with a common fast lane and a speed-limited approach. */
export class PitPilot {
  active = false;
  private u = 0;
  private from = 0;
  private speed = 0;
  private initial = 0;
  private stops = 0;
  constructor(private d: AiDriver, private crew: RaceDirector, private index: number) {}

  drive(dt: number, distance: number, remaining: number, laps: number, traffic: PitPilot[]) {
    const v = this.d.vehicle, t = v.telemetry, tr = v.track, p = tr.pit;
    if (!p) return false;
    const entry = tr.wrap(p.s0-t.s);
    const start = p.s1-p.s0, end = p.s2-p.s0, exit = p.s3-p.s0;
    const box = this.crew.boxOffset + p.box-p.s0;
    if (!this.active) {
      const stint = Math.max(1, Math.floor(laps/2) + this.index%2);
      const mandatory = this.crew.mandatory && this.crew.stops === 0 && distance+entry-p.s0 >= stint*tr.length-5;
      const worn = this.crew.wear > .55 && remaining-entry > 1800 && this.crew.wear + (remaining-entry)/44000 > .85;
      if (distance < 0 || entry > 260 || entry < 150 || remaining < entry+exit || !(mandatory || worn || v.blownCount > 0 || (v.wetness > .65 && this.crew.compound !== 'wet' && remaining > tr.length))) return false;
      this.active = true;
      this.u = this.from = -entry;
      this.initial = t.t;
      this.speed = Math.max(0,t.speed);
      this.stops = this.crew.stops;
      this.d.passing = null;
    }
    const served = this.crew.stops > this.stops;
    const toBox = box-this.u;
    let target = Math.sqrt(p.limit**2 + 14*Math.max(0,-this.u));
    if (!served) target = Math.min(target, Math.sqrt(10*Math.max(0,toBox)));
    for (const o of traffic) {
      if (o === this || !o.active || o.u <= this.u || o.crew.service || Math.abs(o.d.vehicle.telemetry.t-t.t)>2.6) continue;
      target = Math.min(target, Math.sqrt(o.speed**2 + 14*Math.max(0,o.u-this.u-7)));
    }
    this.speed += Math.max(-10*dt, Math.min(4*dt,target-this.speed));
    this.u += this.speed*dt;
    if (!served && this.u >= box-.15) { this.u = box; this.speed = 0; }
    const s = tr.wrap(p.s0+this.u), edge = tr.halfWidth(s);
    const inside = edge-1.65;
    const merge = ramp(this.u/start)-ramp((this.u-end)/(exit-end));
    const stall = ramp(1-Math.abs(this.u-box)/Math.min(19,(end-start)*.22));
    const path = p.side*(inside + merge*(5.3 + (p.width-5.65)*stall));
    const offset = this.initial + (path-this.initial)*ramp((this.u-this.from)/Math.max(1,-this.from));
    this.d.brake = target < this.speed || !this.speed ? 1 : 0;
    v.guidePit(s,offset,this.speed,dt);
    if (this.u >= exit) {
      this.active = false;
      this.d.control.offset = offset-tr.racingLine(s);
      this.d.stuck = 0;
    }
    return true;
  }
}
