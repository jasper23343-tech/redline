// A person on a keyboard: on/off keys, 8 decisions a second, late by `lag` seconds, alone on track.
// node tools/run-ts.mjs tools/check-keys.ts <tier> [round]
import fs from 'node:fs';
import * as S from '../src/career/state.ts';
import { Heat, Road } from '../src/career/sim.ts';
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8')), tier = Number(process.argv[3]), dt = 1 / 60;
const [g1, g2, pace] = (process.env.STYLE ?? '1.6,2.6,0.88').split(',').map(Number);
for (const round of process.argv[4] ? [Number(process.argv[4])] : [0, 1, 2]) for (const lag of [0.12, 0.2]) {
  const c = S.start('Bot', 'India', 0, 1); Object.assign(c, { tier, round, seed: 420, decision: 1 }); c.tyre = S.rain(c) ? 2 : 0;
  const r = new Road(S.venue(c), routes), h = new Heat(c, r, 'quali'), a = h.you, line: { at: number; u: object }[] = [];
  let u: object = { gas: 0, stop: 0, steer: 0, boost: false, wing: false }, next = 0, off = 0, n = 0, slip = 0, flips = 0, was = 0, far = 0, before = a.s;
  while (h.clock < 95 && !h.finished) {
    if (h.clock >= next) {
      next = h.clock + 0.125;
      const v = a.v, see = lag + 0.1, look = 4 + v * 0.55, s = a.s + v * see, t = a.t + a.vt * see, head = h.heading + (h.yawRate - r.sample(r.curve, a.s) * v) * see * 0.7;
      const k = r.sample(r.lineCurve, s), want = k * v * v + (((r.sample(r.line, s + look) - t) / look) * g1 - head) * v * g2;
      const cap = (h.car.lat[0] + h.car.lat[1] * v * v) * h.grip * (h.wet ? 0.74 : 1), x = want / cap, dir = Math.abs(x) < 0.15 ? 0 : Math.sign(x);
      if (dir && was && dir !== was) flips++; if (dir) was = dir;
      const ref = h.recommended(a.s + v * (lag + 0.08)) * pace;
      line.push({ at: h.clock + lag, u: { gas: v < ref ? 1 : 0, stop: v > ref * 1.05 ? 1 : 0, steer: dir, boost: false, wing: false } });
      // short corrections are taps, not holds
      if (dir && Math.abs(x) < 0.8) line.push({ at: h.clock + lag + 0.125 * Math.abs(x), u: { ...line.at(-1)!.u, steer: 0 } });
    }
    while (line.length && line[0].at <= h.clock) u = line.shift()!.u;
    h.step(dt, u as never);
    let d = a.s - before; if (d < -r.L / 2) d += r.L; far += d; before = a.s;
    if (h.clock > 0) { n++; if (Math.abs(a.t) > r.w + 0.4) off++; if (a.v > 6) slip = Math.max(slip, Math.abs(Math.atan2(h.lat, a.v)) * 57.3); }
  }
  console.log(S.classes[tier].padEnd(8), S.tracks[S.venue(c)].padEnd(16), h.wet ? 'wet' : 'dry', `lag ${lag}  off track ${((off / n) * 100).toFixed(1)}%  crashes ${h.hits}  damage ${h.damage.toFixed(0)}%  max slide angle ${slip.toFixed(0)}deg  left-right swaps ${flips}  average ${((far / Math.max(1, h.clock)) * 3.6).toFixed(0)}km/h`);
}
