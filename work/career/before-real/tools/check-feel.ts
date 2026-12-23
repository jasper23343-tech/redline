// How the car answers the steering keys on an open, flat road: node tools/run-ts.mjs tools/check-feel.ts
import fs from 'node:fs';
import * as S from '../src/career/state.ts';
import { Heat, Road } from '../src/career/sim.ts';
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8')), dt = 1 / 120, deg = 180 / Math.PI;
const speeds = [[8, 14, 22, 30], [15, 30, 50], [15, 35, 60], [15, 40, 70], [15, 40, 75]];
for (const steer of [true, false]) for (let tier = 0; tier < 5; tier++) for (const v of speeds[tier]) {
  const c = S.start('Bot', 'India', 0, 1); Object.assign(c, { tier, round: 1, seed: 420 }); c.assists.steer = steer;
  c.tyre = S.rain(c) ? 2 : 0;
  const road = new Road(S.venue(c), routes); road.curve.fill(0); road.grade.fill(0); (road as { w: number }).w = 500;
  const run = (hold: number, total: number, gas: number) => {
    const h = new Heat(c, road, 'quali'), a = h.you; h.step(dt, { gas: 0, stop: 0, steer: 0 } as never);
    a.v = v; a.t = 0; h.heading = h.yawRate = h.lat = h.steer = 0; h.wingReady = false;
    const out: { yaw: number; slip: number; head: number; v: number }[] = [];
    for (let t = 0; t < total; t += dt) { h.step(dt, { gas, stop: 0, steer: t < hold ? 1 : 0, boost: false, wing: false } as never); if (!gas) a.v = v; out.push({ yaw: h.yawRate, slip: Math.atan2(h.lat, a.v) * deg, head: h.heading * deg, v: a.v }); }
    return out;
  };
  const on = run(9, 0.9, 0), end = on.at(-1)!.yaw, reach = on.findIndex((o) => o.yaw > end * 0.9) * dt;
  const off = run(0.7, 2.2, 0), k = Math.round(0.7 / dt), y0 = off[k].yaw, gone = (off.length - [...off].reverse().findIndex((o) => Math.abs(o.yaw) > y0 * 0.1) - k) * dt;
  const back = -Math.min(...off.slice(k).map((o) => o.yaw)) / y0, coast = Math.max(...off.map((o) => o.head)) - off[k].head;
  const tap = run(0.1, 1.2, 0), pow = run(9, 0.7, 1);
  console.log(steer ? 'assist' : 'manual', S.classes[tier].padEnd(8), `${(v * 3.6).toFixed(0)}km/h`.padEnd(8), `90% ${reach.toFixed(2)}s  over ${(Math.max(...on.map((o) => o.yaw)) / end).toFixed(2)}  g ${(end * v / 9.81).toFixed(2)}  slip ${Math.max(...on.map((o) => Math.abs(o.slip))).toFixed(1)}  | let go: stops ${gone.toFixed(2)}s  turns on ${coast.toFixed(1)}deg  swings back ${(back * 100).toFixed(0)}% | tap ${tap.at(-1)!.head.toFixed(1)}deg | on gas slip ${Math.max(...pow.map((o) => Math.abs(o.slip))).toFixed(1)}`);
}
