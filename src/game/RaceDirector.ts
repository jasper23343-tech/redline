import type { Vehicle } from '../car/Vehicle';
import { recommendedTyre, tyreGrip, COMPOUND, type Compound } from './Setup';
import type { RaceOptions, RaceView } from './Race';

/** Player steward and pit crew. All timers follow the simulation clock, including pauses. */
export class RaceDirector {
  readonly realistic: boolean;
  readonly engineer: boolean;
  compound: Compound;
  wear = 0;
  stops = 0;
  readonly mandatory: boolean;
  boxOffset = 0;
  get due() { return this.mandatory && !this.stops; }
  get totalPenalty() { return this.penalty + (this.due ? 20 : 0); }
  penalty = 0;
  flag = '';
  message = '';
  service = 0;
  private off = 0;
  private limitsDelay = 0;
  private cooldown = 0;
  private notice = '';
  private noticeTime = 0;
  private caution = 0;
  private hold = 0;
  manual = false;
  recommendation: Compound = 'medium';
  choose(c: Compound) {
    this.fitting = c;
    this.service = 6;
  }
  private fitting: Compound = 'medium';

  constructor(private car: Vehicle, options: RaceOptions) {
    this.realistic = !!options.realistic;
    this.mandatory = this.realistic && options.laps >= 3 && !!car.track.pit;
    this.engineer = options.engineer !== false;
    this.compound = options.compound ?? 'medium';
  }

  private charge(seconds: number, reason: string) {
    if (!this.realistic) return;
    this.penalty += seconds;
    this.notice = reason + '  +' + seconds + 's';
    this.noticeTime = 4;
  }

  resetPenalty() { this.charge(5, 'Car reset'); }

  update(dt: number, view: RaceView, remaining: number, impact: number, hazard: boolean) {
    const car = this.car, t = car.telemetry, track = car.track, pit = track.pit;
    const speed = Math.abs(t.speed);
    const edge = Math.abs(t.t) - track.halfWidth(t.s);
    const lane = pit && track.pitU(t.s) >= 0 && Math.sign(t.t) === pit.side && edge > 0 && edge <= pit.width + 0.5;
    const box = pit ? track.wrap(pit.box + this.boxOffset - t.s + track.length / 2) - track.length / 2 : Infinity;
    const parked = lane && pit && Math.abs(box) < 3.6 && edge > pit.width - 4.3 && speed < 1;
    const outside = !t.onTrack && !lane;
    this.noticeTime -= dt;
    this.cooldown -= dt;
    this.limitsDelay -= dt;
    this.caution = hazard || outside ? 3 : this.caution - dt;
    const before = this.off;
    this.off = outside ? before + dt : 0;
    if (this.off >= 1 && before < 1 && this.limitsDelay <= 0 && this.cooldown <= 0) {
      this.charge(3, 'Track limits');
      this.limitsDelay = 6;
    }
    if (Math.max(impact, car.wallImpact ?? t.impact) >= 5 && this.cooldown <= 0) {
      this.charge(5, 'Heavy impact');
      this.cooldown = 6;
      this.caution = 3;
    }
    this.flag = !this.realistic ? '' : this.caution > 0 ? 'Yellow' : view.clock < 4 ? 'Green' : view.lap === view.laps ? 'Final lap' : '';
    // Distance-based degradation with extra wear under lateral and braking loads.
    this.wear = Math.min(1, this.wear + speed * dt * COMPOUND[this.compound].wear *
      (1 + 0.12 * Math.hypot(t.gLat, t.gLong)) / 42000);
    const next: Compound = this.recommendation = recommendedTyre(car.wetness,remaining);
    const boxSoon = car.blownCount > 0 || (car.wetness > .65 && this.compound !== 'wet') || (this.due && remaining < track.length * 1.65 && remaining > track.length * .75) || remaining > 1500 && this.wear >= 0.6 &&
      this.wear + remaining * COMPOUND[this.compound].wear / 42000 > 0.86;
    this.hold = parked ? this.hold + dt : 0;
    if (!this.manual && this.hold >= 0.45 && !this.service && (this.wear > 0.01 || this.due)) {
      this.fitting = next;
      this.service = 6;
    }
    if (this.service) {
      this.service = Math.max(0, this.service - dt);
      if (!this.service) { car.repair(); this.compound = this.fitting; this.wear = 0; this.stops++; }
    }
    car.gripScale = tyreGrip(this.compound, car.wetness) * (1 - 0.23 * this.wear ** 1.5);
    const entry = pit ? track.wrap(pit.s0 - t.s) : Infinity;
    let advice = '';
    if (parked && this.manual && !this.service && !this.stops) advice = 'Recommend ' + next + 's. Confirm your choice.';
    else if (lane && pit && this.stops && this.wear < .005) advice = 'Tyres fitted. Watch the pit exit.';
    else if (lane && pit) advice = box < -4 ? 'Box passed. Rejoin safely.' : box < 4 ? 'Stop in the outer pit box' : 'Pit box in ' + Math.round(box) + ' m · Move to the outer edge';
    else if (outside) advice = 'Ease off and rejoin safely';
    else if (this.flag === 'Yellow') advice = 'Incident nearby. Slow down.';
    else if (boxSoon && pit && entry < 2500) advice = 'Box for ' + next + 's · Pit ' + (pit.side > 0 ? 'right' : 'left') + ' in ' + Math.round(entry) + ' m';
    else if (car.tow > .45) advice = 'In the tow. Stay tucked in.';
    else if (view.clock < 5) advice = 'Clean start. Watch the cars alongside.';
    else if (remaining < 750) advice = 'Stay out. Push to the finish.';
    else if (view.behind !== null && view.behind < 0.6) advice = 'Car close behind. Check your mirrors.';
    else if (view.ahead !== null && view.ahead < 0.8) advice = 'Within a second. Look for a clean pass.';
    this.message = this.service ? 'Fitting ' + this.fitting + 's · ' + this.service.toFixed(1) + 's'
      : this.noticeTime > 0 ? this.notice : this.engineer ? advice : '';
  }
}
