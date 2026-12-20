exec(open('work/ai/config.py',encoding='utf-8-sig').read().split("edit('ui/front.ts'")[0])
edit('car/Vehicle.ts',('  gripScale = 1;', '  gripScale = 1;\n  tow = 0;'),('ae.cda * vmag','ae.cda * vmag * (1 - 0.24 * this.tow)'),('  reset(s: number) {',"""  /** Pit assist follows the circuit surface and hands a rolling car back to the driver. */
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
    this.frameImpact = this.steerAngle = 0;
    this.pitCap = this.track.pitSpeedCap(s,t);
    for (const w of this.wheels) {
      w.omega = speed/w.radius; w.spin += w.omega*dt;
      w.ux = w.uy = w.dDot = 0; w.hint = -1; w.surface = 'asphalt';
    }
    this.updateTelemetry(dt);
    this.telemetry.s = s; this.telemetry.t = t;
  }

  reset(s: number) {
    this.tow = 0;"""))
edit('game/RaceDirector.ts',('  wear = 0;',"""  wear = 0;
  stops = 0;
  readonly mandatory: boolean;
  boxOffset = 0;
  get due() { return this.mandatory && !this.stops; }
  get totalPenalty() { return this.penalty + (this.due ? 20 : 0); }"""),('    this.realistic = !!options.realistic;',"""    this.realistic = !!options.realistic;
    this.mandatory = this.realistic && options.laps >= 3 && !!car.track.pit;"""),('pit.box - t.s','pit.box + this.boxOffset - t.s'),('const boxSoon = remaining','const boxSoon = (this.due && remaining < track.length * 1.65) || remaining'),('this.compound = this.fitting; this.wear = 0;', 'this.compound = this.fitting; this.wear = 0; this.stops++;'),("else if (view.clock < 5)", """else if (car.tow > .45) advice = 'In the tow. Stay tucked in.';
    else if (view.clock < 5)"""))
edit('game/AI.ts',('out: Float32Array) {','out: Float32Array, fault?: Float32Array) {\n  fault?.fill(0);'),('      const jn =',"""      if (fault) {
        const responsible = intoA > intoB ? i : j;
        fault[responsible] = Math.max(fault[responsible], -vn);
      }
      const jn ="""))
edit('game/Race.ts',("import { RaceDirector }", """import { draft, PitPilot } from './Racecraft';
import { RaceDirector }"""),('  readonly director:',"""  readonly crews: RaceDirector[];
  private readonly pilots: PitPilot[];
  private readonly fault: Float32Array;
  readonly director:"""),('    this.progress = new Float64Array(n);',"""    this.fault = new Float32Array(n);
    this.crews = this.racers.map(r => r.ai ? new RaceDirector(r.vehicle, { ...o, compound: 'medium', engineer: false }) : this.director);
    this.pilots = this.drivers.map((d,i) => {
      const crew = this.crews[this.racers.findIndex(r => r.ai === d)];
      crew.boxOffset = (i%2 ? -1 : 1) * (1 + Math.floor(i/2)) * 7;
      return new PitPilot(d,crew,i);
    });
    this.progress = new Float64Array(n);"""),('    const field = this.classifiedIn', '    const field = this.classifiedIn'),('    for (let i = 0; i < this.racers.length; i++) {\n      const d =',"""    if (this.green) draft(field,dt);
    for (let i = 0; i < this.racers.length; i++) {
      const d ="""),('        racecraft(d, field, track, dt);',"""        const pilot = this.pilots[this.drivers.indexOf(d)];
        if (this.finish[i] === null && pilot.drive(dt, this.progress[i], this.laps*track.length-this.progress[i], this.laps, this.pilots)) continue;
        racecraft(d, field, track, dt);"""),('collide(field, this.contact);',"""collide(field, this.contact, this.fault);
    if (this.green) for (let k=0; k<field.length; k++) {
      const r = field[k], i = this.racers.indexOf(r);
      if (r.ai && this.finish[i] === null)
        this.crews[i].update(dt,v,this.laps*track.length-this.progress[i],this.fault[k],false);
    }"""),('    d.vehicle.reset(s);','    this.crews[i].resetPenalty();\n    d.vehicle.reset(s);'),('(i === this.slot ? this.director.penalty : 0)','this.crews[i].totalPenalty'),('  pos: number;', '  penalty: number;\n  pos: number;'),('return { pos: k + 1,','return { penalty: this.crews[i].totalPenalty, pos: k + 1,'))
edit('game/Session.ts',("r.you && race.director.penalty ? ' (+' + race.director.penalty", "r.penalty ? ' (+' + r.penalty"))
edit('ui/front.ts',('Off track for 1s  +3s · Heavy impact  +5s · Reset  +5s','Track limits +3s · Impact or reset +5s · 3+ laps require a stop (+20s if missed)'))
edit('main.ts',('    race = null;', '    car.vehicle.tow = 0;\n    race = null;'),('const toMenu = () => {','const toMenu = () => {\n    car.vehicle.tow = 0;'))
