import fs from 'node:fs';
import * as S from '../src/career/state.ts';
import { Heat, Road } from '../src/career/sim.ts';
import { pilot } from '../src/career/pilot.ts';
const [tier, round, nerve, from, to, keys = 0] = process.argv.slice(3).map(Number);
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
const c = S.start('Bot', 'India', 0, 1);
Object.assign(c, { tier, round, seed: 420, tyre: 0 });
const road = new Road(S.venue(c), routes), h = new Heat(c, road, 'quali');
let n = 0;
while (!h.finished && h.clock < to) {
  const p = pilot(h, nerve, !!keys); h.step(1 / 60, p);
  if (h.clock > from && n++ % 12 === 0) { const a = h.you, i = road.index(a.s);
    console.log(h.clock.toFixed(1), 's', a.s.toFixed(0), 'v', a.v.toFixed(1), 'rec', h.recommended().toFixed(1), 'k', road.lineCurve[i].toFixed(4), 'off', (a.t - road.sample(road.line, a.s)).toFixed(2), 'hd', h.heading.toFixed(3), 'yr', h.yawRate.toFixed(2), 'kv', (road.lineCurve[i]*a.v).toFixed(2), 'st', h.steer.toFixed(2), 'in', p.steer.toFixed(2), 'gas', p.gas, 'br', p.stop.toFixed(2), 'ay', h.ay.toFixed(1), 'sl', h.slide.toFixed(2), h.surface); }
}
