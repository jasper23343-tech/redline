// How fast the robot driver laps against the opponents' pace: run-ts tools/check-pace.ts <tier> [keys]
import fs from 'node:fs';
import * as S from '../src/career/state.ts';
import { Heat, Road } from '../src/career/sim.ts';
import { pilot } from '../src/career/pilot.ts';
const [tier, keys = 0] = process.argv.slice(3).map(Number);
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
for (const round of [0, 1, 3, 5].filter((r) => r < S.calendars[tier].length)) {
  const out: string[] = [];
  for (const nerve of [0.9, 0.97, 1.03]) {
    const c = S.start('Bot', 'India', 0, 1);
    Object.assign(c, { tier, round, seed: 420, tyre: 0, ai: 110 }); if (S.rain(c)) c.tyre = 2;
    const road = new Road(S.venue(c), routes), h = new Heat(c, road, 'quali');
    let slide = 0, off = 0, worst = 0;
    while (!h.finished && h.clock < 250) { h.step(1 / 60, pilot(h, nerve, !!keys)); slide += h.slide > 0.4 ? 1 / 60 : 0; off += h.off > 0 ? 1 / 60 : 0; worst = Math.max(worst, Math.abs(h.you.t - road.sample(road.line, h.you.s))); }
    out.push(`${nerve}: ${h.you.best.toFixed(2)} slide ${slide.toFixed(1)}s off ${off.toFixed(1)}s err ${worst.toFixed(1)}m hits ${h.hits}`);
    if (nerve === 1.03) out.push('ref ' + h.reference.toFixed(2) + (h.wet ? ' wet' : ''));
  }
  console.log(tier, S.tracks[S.calendars[tier][round]] ?? round, '|', out.join(' | '));
}
