// Headless vehicle test on the real Nordschleife data. From the repo root:
//   npx rolldown src/car/sim-test.mjs -o <tmp>/sim.mjs -p node && node <tmp>/sim.mjs [all|rest|launch|brake|lap|keys]
// Drives the physics with a simple line-following controller and prints acceleration, braking, lateral g,
// stability and standstill numbers. No browser, no rendering.
import fs from 'node:fs';
import { TrackData } from '../world/TrackData.ts';
import { Vehicle } from './Vehicle.ts';
import { CARS, carById } from './cars.ts';
// CAR=<id> (src/car/cars.ts) drives another car
const CAR = carById(process.env.CAR || 'redline') ?? CARS[0];
const SPEC = CAR.spec;
import { RAMP } from './Input.ts';

// TRACK=spa (a folder under public/data) drives another circuit
const track = new TrackData(JSON.parse(fs.readFileSync(`public/data/${process.env.TRACK || 'nordschleife'}/track.json`, 'utf8')));
const which = process.argv[2] || 'all';
const DT = 1 / 60;
const KMH = 3.6;
const G = 9.81;
const START_S = track.length - 60;

const mk = (opts = {}) => {
  const v = new Vehicle(SPEC, track, CAR.model.hull);
  Object.assign(v.assists, { transmission: 'auto', abs: 4, tc: 3, steeringAssist: true }, opts);
  return v;
};
const inp = (o = {}) => ({ throttle: 0, brake: 0, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false, ...o });
const bad = (v) => !Number.isFinite(v.pos.x + v.pos.y + v.pos.z + v.vel.x + v.vel.y + v.vel.z + v.angVel.x + v.angVel.y + v.angVel.z + v.engineW);
const f = (x, n = 2) => x.toFixed(n);

// ---------------------------------------------------------------- speed profile for the driver bot
function buildProfile(mu, latScale, curv = track.curv) {
  const n = track.n, st = track.step;
  const k = 0.5 * SPEC.aero.rho * SPEC.aero.cla / SPEC.mass;
  const vmax = new Float64Array(n), cs = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let j = -5; j <= 5; j++) c += Math.abs(curv[(i + j + n) % n]);
    c = (c / 11) * latScale;
    cs[i] = c;
    vmax[i] = c > mu * k ? Math.min(92, Math.sqrt((mu * G) / (c - mu * k))) : 92;
  }
  // braking (backward) passes, friction circle: braking uses what cornering leaves
  const aBrake = (v, c) => {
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
// LINEPROFILE=1: curvature of the racing line itself (heading change over ±4 samples), not the centreline's
function lineCurv() {
  const n = track.n, P = new Array(n), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { const q = track.worldPoint(i * track.step, track.line[i]); P[i] = [q.x, q.z]; }
  for (let i = 0; i < n; i++) {
    const [x0, z0] = P[(i - 4 + n) % n], [x1, z1] = P[i], [x2, z2] = P[(i + 4) % n];
    const ax = x1 - x0, az = z1 - z0, bx = x2 - x1, bz = z2 - z1;
    out[i] = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) / (0.5 * (Math.hypot(ax, az) + Math.hypot(bx, bz)));
  }
  return out;
}

function makeBot(v, profile, opts = {}) {
  const lineK = opts.lineK ?? 1;
  const R = v.pos.clone();
  let pwmT = 0, steerKey = 0, latch = 0;
  return (keyboard) => {
    const tl = v.telemetry;
    const spd = Math.max(0, tl.speed);
    // Stanley controller on the racing line: heading error at a short preview + cross-track error
    const sp = tl.s + 3 + 0.18 * spd;
    track.rightAt(sp, R);
    const tx = R.z, tz = -R.x;                                  // path tangent
    const fx = Math.cos(tl.heading), fz = Math.sin(tl.heading); // car forward
    const rx = -fz, rz = fx;                                    // car right
    let psi = Math.atan2(tx * rx + tz * rz, tx * fx + tz * fz);
    // LINEPROFILE: steer by the line's own heading (it turns away from the centreline's by d(line)/ds)
    if (process.env.LINEPROFILE) psi += Math.atan((track.racingLine(sp + 2) - track.racingLine(sp - 2)) * lineK / 4);
    const e = track.racingLine(tl.s) * lineK - tl.t;
    const delta = psi + Math.atan((1.4 * e) / (spd + 3));
    // invert the car's speed-sensitive steering map (road-wheel angle -> key/stick value)
    const lockV = SPEC.steering.lock / (1 + spd / 7);
    let steer = v.steerInputFor ? v.steerInputFor(delta) : Math.sign(delta) * Math.min(1, Math.abs(delta) / lockV) ** (1 / 1.5);
    const i = Math.floor(track.wrap(tl.s + spd * 0.3) / track.step) % track.n;
    const vt = profile[i] * (tl.onTrack ? 1 : 0.6);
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
      const key = (x) => (x > 0.85 || ph < x ? 1 : 0);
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
    return inp({ throttle, brake, steer });
  };
}

// keyboard smoothing, the same ramps and rules as KeyboardInput.poll (target steer is -1, 0 or +1)
function ramp(state, target, dt) {
  const r = (cur, tgt, [up, down]) => (tgt > cur ? Math.min(tgt, cur + dt / up) : Math.max(tgt, cur - dt / down));
  state.throttle = r(state.throttle, target.throttle, RAMP.throttle);
  state.brake = r(state.brake, target.brake, RAMP.brake);
  const dir = Math.sign(target.steer);
  const back = dir === 0 || (state.steer !== 0 && Math.sign(state.steer) !== dir);
  const st = back ? RAMP.steer[1] : RAMP.steer[0];
  state.steer = dir > state.steer ? Math.min(dir, state.steer + dt / st) : Math.max(dir, state.steer - dt / st);
  return inp({ throttle: state.throttle, brake: state.brake, steer: state.steer });
}

// ---------------------------------------------------------------- tests
function restTests() {
  console.log('\n== standstill');
  // flat, brakes on
  let v = mk(); v.reset(START_S);
  const p0 = v.pos.clone();
  let vmax = 0;
  for (let k = 0; k < 300; k++) { v.step(DT, inp({ brake: 1 })); vmax = Math.max(vmax, v.vel.length()); }
  console.log(`flat, brake: drift ${f(v.pos.distanceTo(p0) * 1000, 1)} mm, max |v| ${f(vmax * 1000, 2)} mm/s, rpm ${f(v.telemetry.rpm, 0)}`);
  // flat, no brake, in gear, idle
  v = mk(); v.reset(START_S); p0.copy(v.pos); vmax = 0;
  for (let k = 0; k < 300; k++) { v.step(DT, inp()); vmax = Math.max(vmax, v.vel.length()); }
  console.log(`flat, released: drift ${f(v.pos.distanceTo(p0) * 1000, 1)} mm (grade ${f(gradeAt(START_S) * 100, 1)} %), max |v| ${f(vmax * 1000, 1)} mm/s`);
  // steepest grade, brakes on
  let best = 0, bs = 0;
  for (let s = 0; s < track.length; s += 4) { const g = Math.abs(gradeAt(s)); if (g > best) { best = g; bs = s; } }
  v = mk(); v.reset(bs); p0.copy(v.pos); vmax = 0;
  for (let k = 0; k < 600; k++) { v.step(DT, inp({ brake: 1 })); vmax = Math.max(vmax, v.vel.length()); if (bad(v)) { console.log('NaN!'); break; } }
  console.log(`steepest grade ${f(best * 100, 1)} % at s=${f(bs, 0)} (${track.sectionAt(bs)}), brake 10 s: drift ${f(v.pos.distanceTo(p0) * 1000, 1)} mm, max |v| ${f(vmax * 1000, 2)} mm/s`);
  v = mk(); v.reset(bs); p0.copy(v.pos);
  for (let k = 0; k < 120; k++) v.step(DT, inp());
  console.log(`  released 2 s: rolled ${f(v.pos.distanceTo(p0), 2)} m (it should roll)`);
  // reverse gesture (auto): stop, release brake, hold brake
  v = mk(); v.reset(START_S); p0.copy(v.pos);
  for (let k = 0; k < 20; k++) v.step(DT, inp());
  for (let k = 0; k < 150; k++) v.step(DT, inp({ brake: 1 }));
  const gR = v.gear;
  for (let k = 0; k < 120; k++) v.step(DT, inp({ brake: 1 }));
  console.log(`auto reverse: gear after hold ${gR}, speed after 2 s ${f(v.telemetry.speed * KMH, 1)} km/h`);
}

function gradeAt(s) { return (track.surfaceHeight(s + 5, 0) - track.surfaceHeight(s - 5, 0)) / 10; }

function launchTest(opts = {}, label = 'launch') {
  console.log(`\n== ${label}`);
  const v = mk(opts);
  // longest low-curvature stretch for straight-line tests: start of Döttinger Höhe region
  const s0 = findStraight();
  v.reset(s0.s);
  const profile = new Float64Array(track.n).fill(92);
  const bot = makeBot(v, profile, { lineK: 0 });
  let t = 0, t100 = 0, t200 = 0, vtop = 0, shifts = [];
  let lastGear = v.gear;
  const startS = v.telemetry.s;
  for (let k = 0; k < 60 * 40; k++) {
    const i = bot();
    i.throttle = 1; i.brake = 0;
    v.step(DT, i); t += DT;
    const sp = v.telemetry.speed * KMH;
    if (!t100 && sp >= 100) t100 = t;
    if (!t200 && sp >= 200) t200 = t;
    vtop = Math.max(vtop, sp);
    if (v.telemetry.gear !== lastGear) { shifts.push(`${lastGear}->${v.telemetry.gear}@${f(sp, 0)}`); lastGear = v.telemetry.gear; }
    if (bad(v)) { console.log('NaN'); break; }
    if (track.wrap(v.telemetry.s - startS) > s0.len - 50) break;
  }
  console.log(`straight ${f(s0.len, 0)} m from s=${f(s0.s, 0)}: 0-100 ${f(t100)} s, 0-200 ${f(t200)} s, top ${f(vtop, 1)} km/h after ${f(t, 1)} s`);
  console.log('shifts', shifts.join(' '));
}

let _straight = null;
function findStraight() {
  if (_straight) return _straight;
  let best = { s: 0, len: 0 }, cur = -1;
  for (let i = 0; i < track.n * 2; i++) {
    const j = i % track.n;
    if (Math.abs(track.curv[j]) < 0.0025) { if (cur < 0) cur = i; }
    else { if (cur >= 0 && (i - cur) * track.step > best.len) best = { s: (cur % track.n) * track.step, len: (i - cur) * track.step }; cur = -1; }
  }
  _straight = best;
  return best;
}

function brakeTest(opts = {}, label = 'braking 200-0') {
  console.log(`\n== ${label}`);
  const v = mk(opts);
  const s0 = findStraight();
  v.reset(s0.s);
  const profile = new Float64Array(track.n).fill(92);
  const bot = makeBot(v, profile, { lineK: 0 });
  let t = 0;
  for (let k = 0; k < 60 * 30 && v.telemetry.speed * KMH < 200.5; k++) { const i = bot(); i.throttle = 1; v.step(DT, i); t += DT; }
  const pB = v.pos.clone();
  let maxG = 0, dist100 = 0, p100 = null, tB = 0, absOn = 0, maxYaw = 0;
  const startV = v.telemetry.speed;
  while (v.telemetry.speed > 0.5 && tB < 15) {
    const i = bot(); i.throttle = 0; i.brake = 1;
    v.step(DT, i); tB += DT;
    maxG = Math.max(maxG, -v.telemetry.gLong);
    if (v.telemetry.absActive) absOn++;
    maxYaw = Math.max(maxYaw, Math.abs(v.telemetry.yawRate));
    if (!p100 && v.telemetry.speed * KMH <= 100) p100 = v.pos.clone();
    if (bad(v)) { console.log('NaN'); break; }
  }
  const dist = v.pos.distanceTo(pB);
  if (p100) dist100 = v.pos.distanceTo(p100);
  console.log(`from ${f(startV * KMH, 0)} km/h: stop in ${f(tB)} s / ${f(dist, 1)} m (100-0 ${f(dist100, 1)} m), peak decel ${f(maxG)} g, avg ${f(startV / tB / G)} g, ABS active ${f((absOn * DT / tB) * 100, 0)} %, max yaw rate ${f(maxYaw, 3)} rad/s`);
}

function lapTest(opts = {}, label = 'lap', keyboard = false, mu = +(process.env.BOTMU || 1.42)) {
  console.log(`\n== ${label}`);
  const v = mk(opts);
  v.reset(START_S);
  const profile = process.env.LINEPROFILE ? buildProfile(mu, +(process.env.LINESCALE || 1), lineCurv()) : buildProfile(mu, 0.82);
  const kb = { throttle: 0, brake: 0, steer: 0 };
  const bot = makeBot(v, profile, { kb, steerTrack: !process.env.PWMSTEER });
  let t = 0, lastS = v.telemetry.s, laps = 0, tLap0 = 0;
  const airBy = {};
  let latMidAt = '', stuckT = 0, resets = 0;
  let latF = 0, latMid = 0, latHi = 0, cleanT = 0;
  let maxLat = 0, maxBrake = 0, impacts = 0, offT = 0, maxBeta = 0, vtop = 0, maxSlip = 0, spins = 0, airT = 0, offs = 0, wasOn = true;
  let nextLog = 1000, stepCost = 0, steps = 0, yawHi = 0, yawHiN = 0;
  const secTimes = [];
  let lastSec = '', secT0 = 0;
  for (let k = 0; k < 60 * 900; k++) {
    let i = bot(keyboard);
    if (keyboard) i = ramp(kb, i, DT);
    globalThis.__dbg = process.env.DBG && t > +process.env.DBG && t < +process.env.DBG + 0.1;
    if (process.env.DUMP && Math.abs(t - +process.env.DUMP) < DT / 2) {
      console.log('DUMP t', f(t, 2), 'pos', v.pos.toArray().map((x) => f(x, 2)).join(','), 'vel', v.vel.toArray().map((x) => f(x, 3)).join(','), 'clutchT', f(v.clutchTorque, 0), 'Te', f(v.engineTorque, 0));
      { const R = v.pos.clone(); track.rightAt(v.telemetry.s, R); const th = Math.atan2(R.x, -R.z); console.log("  track heading", f(th, 2), "car heading", f(v.telemetry.heading, 2));
        console.log('  hull clearance', v.hullLocal.map((h) => { const P = h.clone().applyQuaternion(v.quat).add(v.pos); const p = track.project(P.x, P.z, -1); return f(track.barrierOffset(p.s) - Math.abs(p.t), 2); }).join(' ')); }
      for (const w of v.wheels) console.log('  w', w.index, 'surf', w.surface, 'load', f(w.load, 0), 'fx', f(w.fx, 0), 'fy', f(w.fy, 0), 'om', f(w.omega, 2), 'vx', f(w.vx, 3), 'vy', f(w.vy, 3), 'ux', f(w.ux, 4), 'uy', f(w.uy, 4), 'cap', f(w.cap, 0), 'lam', f(w.lam, 0), 'M', f(w.M, 0), 'damp', f(w.damp, 0), 'd', f(w.d, 3), 'steer', f(w.steer, 3));
    }
    const c0 = performance.now();
    v.step(DT, i);
    stepCost += performance.now() - c0; steps++;
    t += DT;
    const tl = v.telemetry;
    if (process.env.NANW && t > +process.env.NANW) console.log(`  N ${f(t, 3)} pos=${v.pos.toArray().map((x) => f(x, 2))} vel=${v.vel.toArray().map((x) => f(x, 2))} w=${v.angVel.toArray().map((x) => f(x, 2))} q=${v.quat.toArray().map((x) => f(x, 3))} om=${v.wheels.map((w) => f(w.omega, 1))} d=${v.wheels.map((w) => f(w.d, 3))} ld=${v.wheels.map((w) => f(w.load, 0))} ux=${v.wheels.map((w) => f(w.ux, 3))} uy=${v.wheels.map((w) => f(w.uy, 3))} eng=${f(v.engineW, 1)} s=${f(tl.s, 1)} t=${f(tl.t, 2)} imp=${f(tl.impact, 1)}`);
    if (tl.speed < 2 && t > 5) stuckT += DT; else stuckT = 0;
    if (stuckT > 4) { v.reset(tl.s); resets++; stuckT = 0; }
    if (bad(v)) { console.log('NaN at', f(tl.s, 0), 't', f(t, 3)); break; }
    const T0 = +(process.env.TRACE0 || 0), TN = process.env.TRACEN ? +process.env.TRACEN : 30;
    if (process.env.TRACE && t >= T0 && t < T0 + 1.5 && !(k % 2)) { const upY = 1 - 2 * (v.quat.x ** 2 + v.quat.z ** 2); console.log(`      t=${f(t, 3)} s=${f(tl.s, 1)} lat=${f(tl.t, 2)} bo=${f(track.barrierOffset(tl.s), 2)} hw=${f(track.halfWidth(tl.s), 2)} v=${f(tl.speed * KMH, 0)} upY=${f(upY, 3)} w=${v.angVel.toArray().map((x) => f(x, 2)).join(',')} vel=${v.vel.toArray().map((x) => f(x, 1)).join(',')} y-h=${f(v.pos.y - track.surfaceHeight(tl.s, tl.t), 2)} air=${tl.airborne} imp=${f(tl.impact, 1)} d=${v.wheels.map((w) => f(w.d, 3)).join(',')} ld=${v.wheels.map((w) => f(w.load, 0)).join(',')}`); }
    if (process.env.TRACE && k % TN === 0 && t < +process.env.TRACE) console.log(`   t=${f(t, 1)} s=${f(tl.s, 0)} lat=${f(tl.t, 2)} v=${f(tl.speed * KMH, 0)} vt=${f(profile[Math.floor(track.wrap(tl.s) / track.step) % track.n] * KMH, 0)} g${tl.gear} thr=${f(i.throttle)} brk=${f(i.brake)} st=${f(i.steer)} sa=${f(v.steerAngle, 3)} air=${tl.airborne} surf=${tl.wheelSurface.map((x) => x[0]).join('')} imp=${f(tl.impact, 1)} lat=${f(tl.gLat)}${process.env.XT ? ` rpm=${f(tl.rpm, 0)} cl=${f(v.clutch)} lk=${v.clutchLocked} tc=${f(v.tcFactor)} om=${v.wheels.map((w) => f(w.omega * w.radius, 1)).join(',')} bo=${f(track.barrierOffset(tl.s), 2)} hd=${f(tl.heading, 2)}` : ''}`);
    if (lastS > track.length - 300 && tl.s < 300) {
      laps++;
      if (laps === 1) { tLap0 = t; }
      else { const lt = t - tLap0; console.log(`LAP ${Math.floor(lt / 60)}:${f(lt % 60, 2).padStart(5, '0')}`); break; }
    }
    lastS = tl.s;
    if (laps >= 1) {
      const sec = track.sectionAt(tl.s);
      if (sec !== lastSec) { if (lastSec) secTimes.push(`${lastSec} ${f(t - secT0, 1)}`); lastSec = sec; secT0 = t; }
      maxLat = Math.max(maxLat, Math.abs(tl.gLat));
      latF += (tl.gLat - latF) * Math.min(1, DT / 0.5);           // 0.5 s average
      if (tl.onTrack && !tl.airborne) {
        const kmh = tl.speed * KMH;
        if (kmh > 80 && kmh < 160 && Math.abs(latF) > latMid) { latMid = Math.abs(latF); latMidAt = `${track.sectionAt(tl.s)} s=${f(tl.s, 0)} ${f(kmh, 0)} km/h`; }
        else if (kmh >= 160) latHi = Math.max(latHi, Math.abs(latF));
      }
      maxBrake = Math.max(maxBrake, -tl.gLong);
      if (tl.impact > 1) impacts++;
      if (!tl.onTrack) offT += DT;
      if (wasOn && !tl.onTrack) offs++;
      wasOn = tl.onTrack;
      if (tl.airborne >= 2) { airT += DT; const sec = track.sectionAt(tl.s); airBy[sec] = (airBy[sec] || 0) + DT; }
      vtop = Math.max(vtop, tl.speed * KMH);
      // body slip angle
      const fx = Math.cos(tl.heading), fz = Math.sin(tl.heading);
      if (tl.speed > 10) {
        const beta = Math.atan2(v.vel.x * -fz + v.vel.z * fx, v.vel.x * fx + v.vel.z * fz);
        maxBeta = Math.max(maxBeta, Math.abs(beta));
        if (Math.abs(beta) > 0.6) spins++;
      }
      for (const s of tl.wheelSlip) maxSlip = Math.max(maxSlip, s);
      if (process.env.WIN && t > +process.env.WIN && t < +process.env.WIN + 3 && !(k % (+process.env.WINK || 5))) {
        const fx2 = Math.cos(tl.heading), fz2 = Math.sin(tl.heading);
        const beta2 = Math.atan2(v.vel.x * -fz2 + v.vel.z * fx2, v.vel.x * fx2 + v.vel.z * fz2);
        console.log(`  ${f(t, 2)} v=${f(tl.speed * KMH, 0)} st=${f(i.steer)} sa=${f(v.steerAngle, 3)} beta=${f(beta2 * 57.3, 1)} r=${f(tl.yawRate, 3)} thr=${f(tl.throttle)} brk=${f(tl.brake)} tc=${f(v.tcFactor)} g${tl.gear} lat=${f(tl.gLat)} lon=${f(tl.gLong)} slip=${tl.wheelSlip.map((x) => f(x, 2)).join(',')} load=${tl.wheelLoad.map((x) => f(x / 1000, 1)).join(',')} fy=${v.wheels.map((w) => f(w.fy / 1000, 1)).join(',')} fx=${v.wheels.map((w) => f(w.fx / 1000, 1)).join(',')} t=${f(tl.t, 1)}`);
      }
      if (process.env.OFFDIAG) {
        // what the car was doing in the 1.5 s before each excursion: key, front/rear tyre use, speed vs plan
        const hist = (globalThis.__hist ||= []);
        hist.push({ t, key: Math.abs(i.steer), fr: (tl.wheelSlip[0] + tl.wheelSlip[1]) / 2, rr: (tl.wheelSlip[2] + tl.wheelSlip[3]) / 2, v: tl.speed * KMH, lat: Math.abs(tl.gLat), brk: tl.brake, thr: tl.throttle });
        if (hist.length > 90) hist.shift();
        if ((globalThis.__wasOn ?? true) && !tl.onTrack) {
          const m = (k) => hist.reduce((a, h) => a + h[k], 0) / hist.length;
          console.log(`  OFF ${f(t, 1)} s=${f(tl.s, 0)} ${track.sectionAt(tl.s).padEnd(20)} v=${f(tl.speed * KMH, 0)} | last 1.5 s: key ${f(m('key'))} front ${f(m('fr'))} rear ${f(m('rr'))} lat ${f(m('lat'))} brk ${f(m('brk'))} thr ${f(m('thr'))}`);
        }
        globalThis.__wasOn = tl.onTrack;
      }
      if (process.env.EV) {
        const fx2 = Math.cos(tl.heading), fz2 = Math.sin(tl.heading);
        const beta2 = tl.speed > 5 ? Math.atan2(v.vel.x * -fz2 + v.vel.z * fx2, v.vel.x * fx2 + v.vel.z * fz2) : 0;
        const ev = (!tl.onTrack ? 'OFF ' : '') + (tl.impact > 1 ? `IMPACT ${f(tl.impact, 1)} ` : '') + (Math.abs(beta2) > 0.26 ? `SLIDE ${f(beta2 * 57.3, 0)} ` : '');
        if (ev && t - (globalThis.__lastEv || 0) > 0.4) { globalThis.__lastEv = t; console.log(`  ${f(t, 1)} s=${f(tl.s, 0)} ${track.sectionAt(tl.s)} v=${f(tl.speed * KMH, 0)} g${tl.gear} t=${f(tl.t, 1)}/${f(track.halfWidth(tl.s), 1)} lat=${f(tl.gLat)} thr=${f(tl.throttle)} brk=${f(tl.brake)} sa=${f(v.steerAngle, 3)} tc=${f(v.tcFactor)} key=${f(i.steer)} slip=${tl.wheelSlip.map((x) => f(x, 2)).join(',')} ${ev}`); }
      }
      if (tl.speed * KMH > 240) { yawHi += tl.yawRate * tl.yawRate; yawHiN++; }
      if (laps >= 1 && track.wrap(tl.s) > nextLog && track.wrap(tl.s) < nextLog + 200) {
        console.log(`  s=${f(tl.s, 0).padStart(5)} ${track.sectionAt(tl.s).padEnd(22)} ${f(tl.speed * KMH, 0).padStart(3)} km/h g${tl.gear} ${f(tl.rpm, 0).padStart(4)} rpm lat ${f(tl.gLat)} long ${f(tl.gLong)} t=${f(tl.t, 1)}`);
        nextLog += 1000;
      }
    }
  }
  if (process.env.AIR) console.log('airborne by section', Object.entries(airBy).map(([k, x]) => `${k} ${f(x, 2)}`).join(', '));
  console.log(`sustained lateral (0.5 s avg, on track): ${f(latMid)} g at 80-160 km/h (${latMidAt}), ${f(latHi)} g above 160 km/h`);
  if (resets) console.log(`bot needed ${resets} reset(s) after getting stuck`);
  console.log(`max lat ${f(maxLat)} g, max braking ${f(maxBrake)} g, top ${f(vtop, 1)} km/h, impacts ${impacts}, off-track ${offs}x / ${f(offT, 1)} s, 2+ wheels airborne ${f(airT, 2)} s`);
  console.log(`max body slip ${f(maxBeta * 57.3, 1)} deg, frames >34deg ${spins}, max wheel slip ${f(maxSlip)}, yaw-rate RMS >240 km/h ${f(Math.sqrt(yawHi / Math.max(1, yawHiN)), 4)} rad/s`);
  console.log(`physics cost ${f((stepCost / steps), 3)} ms per 60 Hz frame (8 substeps)`);
  if (which === 'lap' || which === 'keys') console.log('sectors: ' + secTimes.join(', '));
}

const t0 = Date.now();
if (which === 'all' || which === 'rest') restTests();
if (which === 'all' || which === 'launch') { launchTest(); launchTest({ tc: 0 }, 'launch, TC off'); }
if (which === 'all' || which === 'brake') { brakeTest(); brakeTest({ abs: 0 }, 'braking 200-0, ABS off'); }
if (which === 'all' || which === 'lap') lapTest();
if (which === 'all' || which === 'keys') lapTest({}, 'lap, binary keys + ramps', true);
console.log(`\n(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
