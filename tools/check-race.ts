// Race report: node tools/run-ts.mjs tools/check-race.ts <tier> <round> <ai> [nerve] [keys]
import fs from 'node:fs';
import * as S from '../src/career/state.ts';
import { Heat, Road } from '../src/career/sim.ts';
import { pilot } from '../src/career/pilot.ts';
const [tier, round, ai, nerve = 0.97, keys = 0] = process.argv.slice(3).map(Number);
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
const c = S.start('Bot', 'India', 0, 1);
Object.assign(c, { tier, round, ai, seed: 420, decision: 1 });
c.tyre = S.rain(c) ? 2 : 0; c.assists.aero = c.assists.energy = true;
const road = new Road(S.venue(c), routes);
const q = new Heat(c, road, 'quali');
let g = 0, maxSlide = 0, off = 0;
while (!q.finished && q.clock < 300) { q.step(1 / 60, pilot(q, nerve, !!keys)); g = Math.max(g, Math.abs(q.ay)); maxSlide = Math.max(maxSlide, q.slide); if (q.surface !== 'road' && q.surface !== 'kerb') off += 1 / 60; }
const grid = q.qualifying();
const place = grid.findIndex((x) => x.id === S.me(c)) + 1;
console.log(S.tracks[S.venue(c)], 'ai', ai, q.wet ? 'wet' : 'dry', '| quali you', q.you.best.toFixed(2), q.invalid ? 'INVALID' : '', 'P' + place, 'pole', grid[0].time.toFixed(2), 'last', grid.at(-1)!.time.toFixed(2), '| maxG', (g / 9.81).toFixed(1), 'slide', maxSlide.toFixed(2), 'off', off.toFixed(1), 'hits', q.hits);
c.grid = Math.ceil(S.count(c) / 2);
const h = new Heat(c, road, 'race');
let passes = 0, prev = h.field.map((r) => r.id), slips = 0, spins = 0, wasSlip = new Set<number>(), t0 = performance.now(), ticks = 0, close = 0, samples = 0, vmax = 0, bad = 0;
while (!h.finished && h.clock < 1500) {
  if (S.count(c) && tier >= 3 && !h.wet && h.you.s > h.target * 0.45 && !h.you.stops && h.you.box < 0) h.you.box = 1;
  h.step(1 / 60, pilot(h, nerve, !!keys)); ticks++;
  for (const r of h.field) { if (r.slip && !wasSlip.has(r.id)) { wasSlip.add(r.id); slips++; } if (!r.slip) wasSlip.delete(r.id); if (r.spin > 2.58) spins++; if (r !== h.you) vmax = Math.max(vmax, r.v); if (!Number.isFinite(r.s + r.t + r.v)) bad++; }
  if (ticks % 30 === 0 && h.clock > 12) {
    const now = h.field.filter((r) => !r.done && !r.lane).sort((a, b) => b.s - a.s);
    const ids = now.map((r) => r.id);
    const was = prev.filter((i) => ids.includes(i));
    ids.filter((i) => was.includes(i)).forEach((id, p) => { if (was.indexOf(id) > p) passes++; });
    prev = ids; samples++; close += now.filter((r) => r.gap < 1).length;
  }
}
const res = h.results(), laps = h.field.filter((r) => r.best && r !== h.you).map((r) => r.best).sort((a, b) => a - b);
console.log('  race from P' + c.grid, 'to P' + (res.findIndex((r) => r.id === S.me(c)) + 1), h.you.dnf ? 'DNF' : '', 'best', h.you.best.toFixed(2), 'AI best', laps[0]?.toFixed(2), 'to', laps.at(-1)?.toFixed(2), '| passes', passes, 'mistakes', slips, 'spins', spins, 'dnf', h.field.filter((r) => r.dnf).length, 'cars within 1s', (close / Math.max(1, samples)).toFixed(1), '| your hits', h.hits, 'dmg', Math.round(h.damage), 'pen', h.you.penalty, 'warn', h.warn, '| AI vmax', (vmax * 3.6).toFixed(0), 'nan', bad, 'spread', (res.filter((r) => !r.dnf).at(-1)!.time - res[0].time).toFixed(1), 'ms/tick', ((performance.now() - t0) / ticks).toFixed(2), 'tyre', h.you.life.toFixed(0));
