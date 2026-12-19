// Handling suite on a flat, unbounded skidpad (no barriers, no verge), driven through the real
// KeyboardInput ramps. From the repo root:
//   npx rolldown src/car/steer-test.mjs -o <tmp>/steer.mjs -p node && node <tmp>/steer.mjs [all|step|exit|lift|trail|kerb]
// env TRACE=1 prints each run at 10 Hz. Beta is the body slip angle at the CG; yaw rate r is signed so a
// right turn is positive; r_kin = V tan(delta) / L is the kinematic (no-slip) yaw rate for the road-wheel angle.
globalThis.document = { addEventListener() {}, removeEventListener() {}, hidden: false };
import * as THREE from 'three';
import { Vehicle } from './Vehicle.ts';
import { KeyboardInput } from './Input.ts';
import { CARS, carById } from './cars.ts';
// CAR=<id> (src/car/cars.ts) drives another car
const CAR = carById(process.env.CAR || 'redline') ?? CARS[0];
const SPEC = CAR.spec;

const DT = 1 / 60, KMH = 3.6, G = 9.81, R2D = 180 / Math.PI;
const which = process.argv[2] || 'all';
const TRACE = !!process.env.TRACE;
const f = (x, n = 1) => (Number.isFinite(x) ? x.toFixed(n) : 'NaN');
const inp = (o) => ({ throttle: 0, brake: 0, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false, ...o });
const ON = { transmission: 'auto', abs: 4, tc: 3, steeringAssist: true };
const OFF = { transmission: 'auto', abs: 0, tc: 0, steeringAssist: false };

// ---------------------------------------------------------------- flat skidpad: 20 km "track" along +x
// right = +z, so the lateral coordinate t is z. Optional kerb band z in [kerbZ, kerbZ + 1.1] with the
// real track's kerb profile (1.2 cm lip rising to 3 cm) and a 3 cm drop back to asphalt behind it.
function makePad(kerbZ = null, surface = 'asphalt') {
  const n = 10001, step = 2, length = n * step, x0 = ((n - 1) / 2) * step;
  const x = new Float32Array(n), z = new Float32Array(n), tx = new Float32Array(n).fill(1), tz = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = i * step - x0;
  const inKerb = (t) => kerbZ !== null && t >= kerbZ && t < kerbZ + 1.1;
  return {
    n, step, length, x, z, tx, tz, start: x0,
    wrap: (s) => ((s % length) + length) % length,
    rightAt: (_s, out = new THREE.Vector3()) => out.set(0, 0, 1),
    frameAt: (s, out) => {
      const fr = out ?? { pos: new THREE.Vector3(), tan: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3() };
      fr.pos.set(s - x0, 0, 0); fr.tan.set(1, 0, 0); fr.right.set(0, 0, 1); fr.up.set(0, 1, 0);
      return fr;
    },
    surfaceHeight: (_s, t) => (inKerb(t) ? 0.03 * Math.min(1, (t - kerbZ) / 0.15 + 0.4) : 0),
    surfaceAt: (_s, t) => (inKerb(t) ? 'kerb' : surface),
    barrierOffset: () => 1e6, halfWidth: () => 1e6, sectionAt: () => 'pad', racingLine: () => 0,
    pitSpeedCap: () => Infinity, // no pit lane on the pad
  };
}

// ---------------------------------------------------------------- keyboard driven through Input.ts
function makeKb() {
  const ls = {};
  const win = { addEventListener: (t, fn) => { (ls[t] ||= []).push(fn); }, removeEventListener() {} };
  const kb = new KeyboardInput(win);
  const ev = (type, code) => (ls[type] || []).forEach((fn) => fn({ code, key: code, repeat: false, preventDefault() {} }));
  return { kb, down: (c) => ev('keydown', c), up: (c) => ev('keyup', c) };
}

const L = SPEC.wheelPos[2][2] - SPEC.wheelPos[0][2];
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
function state(v) {
  _f.set(0, 0, -1).applyQuaternion(v.quat); _r.set(1, 0, 0).applyQuaternion(v.quat); _u.set(0, 1, 0).applyQuaternion(v.quat);
  const vf = v.vel.dot(_f), vr = v.vel.dot(_r);
  return {
    V: vf, beta: vf > 3 ? Math.atan2(vr, vf) * R2D : 0, r: -v.angVel.dot(_u) * R2D,
    delta: v.steerAngle * R2D, rKin: (vf * Math.tan(v.steerAngle) / L) * R2D, gLat: v.telemetry.gLat,
    z: v.pos.z, thr: v.telemetry.throttle, brk: v.telemetry.brake, gear: v.telemetry.gear, tc: v.tcFactor,
  };
}

/** car on the pad at speed in a sensible gear, then 2 s of straight cruise to settle springs, aero and tyres */
function launchAt(assists, kmh, kerbZ = null, surface = 'asphalt') {
  const pad = makePad(kerbZ, surface);
  const v = new Vehicle(SPEC, pad, CAR.model.hull);
  Object.assign(v.assists, assists);
  v.reset(pad.start);
  const V = kmh / KMH, gb = SPEC.gearbox, R = SPEC.wheelRadius;
  _f.set(0, 0, -1).applyQuaternion(v.quat);
  v.vel.copy(_f).multiplyScalar(V);
  let g = 1;
  while (g < gb.ratios.length && (V / R) * gb.ratios[g - 1] * gb.final * 60 / (2 * Math.PI) > 7600) g++;
  v.gear = g; v.clutchLocked = true; v.clutch = 1; v.sinceShift = 10;
  for (const w of v.wheels) w.omega = V / w.radius;
  v.engineW = (V / R) * gb.ratios[g - 1] * gb.final;
  const run = { v, kb: makeKb(), t: 0, thr: 0.3, log: [] };
  for (let k = 0; k < 120; k++) tick(run, { hold: V });
  run.t = 0; run.log = [];
  return run;
}

/** one 60 Hz frame; hold = speed to hold with an analogue throttle (cruise), else thr/brk as given */
function tick(run, o = {}) {
  const { v, kb } = run;
  const st = kb.kb.poll(DT);
  let thr = o.thr ?? st.throttle, brk = o.brk ?? st.brake;
  if (o.hold !== undefined) {
    const sp = v.telemetry.speed;
    run.thr = Math.max(0, Math.min(1, run.thr + (o.hold - sp) * 0.04));
    thr = run.thr;
  }
  v.step(DT, inp({ throttle: thr, brake: brk, steer: st.steer }));
  run.t += DT;
  const s = state(v);
  s.t = run.t; s.steer = st.steer;
  run.log.push(s);
  if (TRACE && Math.round(run.t * 60) % 6 === 0) {
    console.log(`    t=${f(run.t, 2)} v=${f(s.V * KMH, 0)} key=${f(s.steer, 2)} d=${f(s.delta, 2)} beta=${f(s.beta, 2)} r=${f(s.r, 1)} rKin=${f(s.rKin, 1)} lat=${f(s.gLat, 2)} thr=${f(s.thr, 2)} brk=${f(s.brk, 2)} g${s.gear} tc=${f(s.tc, 2)} z=${f(s.z, 2)}`);
  }
  return s;
}

const isBad = (v) => !Number.isFinite(v.pos.x + v.pos.y + v.pos.z + v.vel.x + v.vel.y + v.vel.z + v.angVel.x + v.angVel.y + v.angVel.z);
const span = (log, t0, t1) => log.filter((s) => s.t >= t0 && s.t < t1);
const maxAbs = (arr, k) => arr.reduce((m, s) => Math.max(m, Math.abs(s[k])), 0);
const mean = (arr, k) => arr.reduce((m, s) => m + s[k], 0) / Math.max(1, arr.length);

// ---------------------------------------------------------------- (a) keyboard step steer
function stepSteer(kmh, assists, label) {
  const run = launchAt(assists, kmh);
  const hold = 3.0;
  run.kb.down('KeyD');
  const t0 = run.t;
  // throttle frozen at the cruise value: a classic fixed-control step steer
  const thr = run.thr;
  while (run.t - t0 < hold) tick(run, { thr });
  run.kb.up('KeyD');
  const tRel = run.t;
  while (run.t - tRel < 2.0) tick(run, { thr });
  const on = span(run.log, t0, tRel), after = span(run.log, tRel, tRel + 2);
  const ss = span(run.log, tRel - 0.5, tRel);
  const rss = mean(ss, 'r'), bss = mean(ss, 'beta');
  const rPk = on.reduce((m, s) => Math.max(m, s.r), 0);
  let settle = 0;
  for (const s of on) if (Math.abs(s.r - rss) > 0.1 * Math.abs(rss)) settle = s.t - t0 + DT;
  // after release: counter-yaw (fishtail) and residual slip
  const rNeg = after.reduce((m, s) => Math.min(m, s.r), 0);
  const tStraight = (after.find((s) => Math.abs(s.r) < 0.1 * Math.abs(rss)) || { t: NaN }).t - tRel;
  const res = {
    label, kmh, betaPk: maxAbs(on, 'beta'), bss, rss, rKin: mean(ss, 'rKin'), over: (rPk - rss) / Math.abs(rss) * 100, settle,
    lat: mean(ss, 'gLat'), vEnd: ss[ss.length - 1].V * KMH, delta: mean(ss, 'delta'), betaRel: maxAbs(after, 'beta'), rNeg, tStraight,
    bad: isBad(run.v),
  };
  console.log(`${label.padEnd(10)} ${String(kmh).padStart(3)} km/h | beta pk ${f(res.betaPk, 2).padStart(5)} ss ${f(res.bss, 2).padStart(5)} deg | r ss ${f(res.rss, 1).padStart(5)} (kin ${f(res.rKin, 1).padStart(5)}) deg/s overshoot ${f(res.over, 0).padStart(3)} % settle ${f(res.settle, 2)} s | lat ${f(-res.lat, 2)} g delta ${f(res.delta, 2)} deg v_end ${f(res.vEnd, 0)} | release: beta ${f(res.betaRel, 2)} counter-yaw ${f(res.rNeg, 1)} deg/s straight ${f(res.tStraight, 2)} s${res.bad ? ' NaN!' : ''}`);
  return res;
}

// ---------------------------------------------------------------- (b) full throttle out of a corner
function exitTest(kmh, assists, label, release) {
  const run = launchAt(assists, kmh);
  run.kb.down('KeyD');
  const t0 = run.t;
  while (run.t - t0 < 2.0) tick(run, { hold: kmh / KMH });
  const tW = run.t;
  run.kb.down('KeyW');
  let released = false;
  while (run.t - tW < 2.5) {
    if (release !== undefined && !released && run.t - tW >= release) { run.kb.up('KeyD'); released = true; }
    tick(run);
  }
  const ex = span(run.log, tW, tW + 2.5);
  const pre = span(run.log, tW - 0.3, tW);
  const res = { betaPk: maxAbs(ex, 'beta'), betaPre: mean(pre, 'beta'), rPre: mean(pre, 'r'), rPk: maxAbs(ex, 'r'), vOut: ex[ex.length - 1].V * KMH, spin: maxAbs(ex, 'beta') > 30, bad: isBad(run.v) };
  console.log(`${label.padEnd(26)} | corner beta ${f(res.betaPre, 2)} r ${f(res.rPre, 1)} | exit beta pk ${f(res.betaPk, 2).padStart(5)} deg  r pk ${f(res.rPk, 1)} deg/s  v_out ${f(res.vOut, 0)} km/h${res.spin ? '  SPIN' : ''}${res.bad ? ' NaN!' : ''}`);
  return res;
}

// ---------------------------------------------------------------- (c) lift-off mid-corner
function liftTest(kmh, assists, label) {
  const run = launchAt(assists, kmh);
  run.kb.down('KeyD');
  const t0 = run.t;
  while (run.t - t0 < 2.5) tick(run, { hold: kmh / KMH });
  const tL = run.t;
  while (run.t - tL < 1.5) tick(run, { thr: 0 });
  const pre = span(run.log, tL - 0.4, tL), post = span(run.log, tL, tL + 1.5);
  const rPre = mean(pre, 'r');
  const rPk = post.reduce((m, s) => Math.max(m, s.r), 0);
  const res = { betaPre: mean(pre, 'beta'), betaPk: maxAbs(post, 'beta'), rPre, tighten: (rPk - rPre) / rPre * 100, spin: maxAbs(post, 'beta') > 30, bad: isBad(run.v) };
  console.log(`${label.padEnd(26)} | corner beta ${f(res.betaPre, 2)} r ${f(rPre, 1)} | lift beta pk ${f(res.betaPk, 2).padStart(5)} deg  yaw +${f(res.tighten, 0)} %${res.spin ? '  SPIN' : ''}${res.bad ? ' NaN!' : ''}`);
  return res;
}

// ---------------------------------------------------------------- (d) trail braking
function trailTest(kmh, assists, label, turnInOnBrakes) {
  const run = launchAt(assists, kmh);
  let tB;
  if (turnInOnBrakes) {
    // brake in a straight line, then turn in with the brake still held
    run.kb.down('KeyS'); tB = run.t;
    while (run.t - tB < 0.5) tick(run);
    run.kb.down('KeyD');
    while (run.t - tB < 2.5 && run.v.telemetry.speed > 8) tick(run);
  } else {
    run.kb.down('KeyD');
    const t0 = run.t;
    while (run.t - t0 < 1.5) tick(run, { hold: kmh / KMH });
    run.kb.down('KeyS'); tB = run.t;
    while (run.t - tB < 2.0 && run.v.telemetry.speed > 8) tick(run);
  }
  const pre = span(run.log, tB - 0.4, tB), post = span(run.log, tB, run.t);
  const rPre = mean(pre, 'r');
  const res = { betaPk: maxAbs(post, 'beta'), rPk: maxAbs(post, 'r'), spin: maxAbs(post, 'beta') > 30, bad: isBad(run.v) };
  console.log(`${label.padEnd(26)} | before beta ${f(mean(pre, 'beta'), 2)} r ${f(rPre, 1)} | braking beta pk ${f(res.betaPk, 2).padStart(5)} deg  r pk ${f(res.rPk, 1)} deg/s${res.spin ? '  SPIN' : ''}${res.bad ? ' NaN!' : ''}`);
  return res;
}

// ---------------------------------------------------------------- (e) kerb strike mid-corner
function kerbTest(kmh, assists, label) {
  const run = launchAt(assists, kmh, 3.0);
  run.kb.down('KeyD');
  const t0 = run.t;
  let tK = -1;
  while (run.t - t0 < 4.0) {
    const s = tick(run, { hold: kmh / KMH });
    if (tK < 0 && s.z > 3.0 - 1.0) tK = run.t;
  }
  const pre = span(run.log, tK - 0.4, tK), post = span(run.log, tK, tK + 1.5);
  const rPre = mean(pre, 'r'), bPre = mean(pre, 'beta');
  const res = {
    betaPk: maxAbs(post, 'beta'), dBeta: post.reduce((m, s) => Math.max(m, Math.abs(s.beta - bPre)), 0),
    dr: post.reduce((m, s) => Math.max(m, Math.abs(s.r - rPre)), 0), spin: maxAbs(post, 'beta') > 30, bad: isBad(run.v),
  };
  console.log(`${label.padEnd(26)} | before beta ${f(bPre, 2)} r ${f(rPre, 1)} | over kerb beta pk ${f(res.betaPk, 2).padStart(5)} (d ${f(res.dBeta, 2)}) deg  yaw disturbance ${f(res.dr, 1)} deg/s${res.spin ? '  SPIN' : ''}${res.bad ? ' NaN!' : ''}`);
  return res;
}

// ---------------------------------------------------------------- steady-state limit: slow analogue steer ramp
function limitTest(kmh, assists, label) {
  const run = launchAt(assists, kmh);
  const { v } = run;
  let best = { lat: 0 }, latF = 0;
  for (let k = 0; k < 60 * 8; k++) {
    const steer = Math.min(1, k / (60 * 6));
    const sp = v.telemetry.speed;
    run.thr = Math.max(0, Math.min(1, run.thr + (kmh / KMH - sp) * 0.04));
    v.step(DT, inp({ throttle: run.thr, steer }));
    latF += (Math.abs(v.telemetry.gLat) - latF) * (DT / 0.3);
    if (latF > best.lat) best = { lat: latF, steer, delta: v.steerAngle * R2D, rho: v.wheels.map((w) => w.rho), beta: state(v).beta, V: sp * KMH };
  }
  const r = best.rho || [0, 0, 0, 0];
  console.log(`${label.padEnd(10)} ${String(kmh).padStart(3)} km/h | max lat ${f(best.lat, 2)} g at key ${f(best.steer, 2)} delta ${f(best.delta, 2)} deg beta ${f(best.beta, 2)} | tyre slip/peak F ${f(r[0], 2)} ${f(r[1], 2)} R ${f(r[2], 2)} ${f(r[3], 2)} | ${f(best.V, 0)} km/h`);
}

// ---------------------------------------------------------------- (f) slide on grass, then hands off
// Full throttle and full lock on the verge (grip 0.55, bumpy) until the car slides, then every key released.
// Counts the fishtail: how many times the slip angle swings through zero beyond +-5 deg before it settles.
function grassTest(kmh, assists, label) {
  const run = launchAt(assists, kmh, null, 'verge');
  run.kb.down('KeyD'); run.kb.down('KeyW');
  const t0 = run.t;
  while (run.t - t0 < 1.2) tick(run);
  run.kb.up('KeyD'); run.kb.up('KeyW');
  const tR = run.t;
  while (run.t - tR < 4) tick(run);
  const post = span(run.log, tR, tR + 4);
  let swings = 0, sgn = 0;
  for (const s of post) if (Math.abs(s.beta) > 5 && Math.sign(s.beta) !== sgn) { if (sgn) swings++; sgn = Math.sign(s.beta); }
  const settled = post.find((s, k) => post.slice(k).every((q) => Math.abs(q.beta) < 3));
  console.log(`${label.padEnd(26)} | at release beta ${f(post[0].beta, 1)} r ${f(post[0].r, 0)} | after: beta pk ${f(maxAbs(post, 'beta'), 1)} deg, ${swings} swing(s), settled ${settled ? f(settled.t - tR, 2) + ' s' : 'no'}, v ${f(post[post.length - 1].V * KMH, 0)} km/h${isBad(run.v) ? ' NaN!' : ''}`);
}

const sets = [['assist on', ON], ['assist off', OFF]];
if (which === 'all' || which === 'grass') {
  console.log('\n== (f) grass: full throttle + lock on the verge for 1.2 s, then all keys released');
  for (const [n, a] of sets) for (const kmh of [80, 140]) grassTest(kmh, a, `${n} ${kmh}`);
}
if (which === 'limit') for (const [n, a] of sets) for (const kmh of [60, 100, 150, 200, 250]) limitTest(kmh, a, n);
if (process.env.MIX) sets.push(['TC off/steer on', { ...ON, tc: false }], ['ABS off/steer on', { ...ON, abs: false }]);
if (which === 'all' || which === 'step') {
  console.log('\n== (a) keyboard step steer (D held 3 s, throttle frozen), then release');
  for (const [n, a] of sets) for (const kmh of [80, 150, 220]) stepSteer(kmh, a, n);
}
if (which === 'all' || which === 'exit') {
  console.log('\n== (b) full throttle out of a corner (W pressed after 2 s on D)');
  for (const [n, a] of sets) {
    for (const kmh of [65, 100]) {
      exitTest(kmh, a, `${n} ${kmh} D held`);
      exitTest(kmh, a, `${n} ${kmh} D off +0.3s`, 0.3);
    }
  }
}
if (which === 'all' || which === 'lift') {
  console.log('\n== (c) lift-off mid-corner (D held, throttle snapped shut)');
  for (const [n, a] of sets) for (const kmh of [90, 140, 200]) liftTest(kmh, a, `${n} ${kmh}`);
}
if (which === 'all' || which === 'trail') {
  console.log('\n== (d) trail braking (S with D held)');
  for (const [n, a] of sets) {
    for (const kmh of [120, 180]) trailTest(kmh, a, `${n} ${kmh} brake in corner`, false);
    for (const kmh of [150, 230]) trailTest(kmh, a, `${n} ${kmh} turn in on brakes`, true);
  }
}
if (which === 'all' || which === 'kerb') {
  console.log('\n== (e) kerb strike (outside wheels ride a 3 cm kerb mid-corner)');
  for (const [n, a] of sets) for (const kmh of [100, 160]) kerbTest(kmh, a, `${n} ${kmh}`);
}
