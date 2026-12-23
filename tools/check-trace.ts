// Where the player gains and loses places: node tools/run-ts.mjs tools/check-trace.ts <tier> <round> <ai> [nerve]
import fs from 'node:fs';
import * as S from '../src/career/state.ts';
import { Heat, Road } from '../src/career/sim.ts';
import { pilot } from '../src/career/pilot.ts';
const [tier, round, ai, nerve = 0.93] = process.argv.slice(3).map(Number), routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
const c = S.start('Bot', 'India', 0, 1); Object.assign(c, { tier, round, ai, seed: 420, decision: 1, grid: Math.ceil([10, 12, 16, 20, 22][tier] / 2) }); c.tyre = S.rain(c) ? 2 : 0;
const h = new Heat(c, new Road(S.venue(c), routes), 'race'); let next = 0, last = '', lane = 0, inAt = 0, stops = h.field.map(() => 0), lost: number[] = [];
while (!h.finished && h.clock < 1500) {
  if (tier >= 3 && !h.wet && h.you.s > h.target * 0.45 && !h.you.stops && h.you.box < 0) h.you.box = 1;
  const u = pilot(h, nerve, true); if (h.wingReady && !u.stop) h.wantWing = true;
  h.step(1 / 60, u);
  if (h.you.lane !== lane) { if (!lane) inAt = h.clock; console.log(`   lane ${lane}>${h.you.lane} at ${h.clock.toFixed(1)}s, ${(h.clock - inAt).toFixed(1)}s in, hold ${h.you.hold.toFixed(1)}`); lane = h.you.lane; }
  h.field.forEach((r, i) => { if (r !== h.you && r.lane) stops[i] += 1 / 60; });
  if (h.flag !== last && h.until > h.clock) { last = h.flag; console.log(`   ${h.clock.toFixed(1)}s "${h.flag}"`); }
  if (h.clock > next) { next += 8; const o = h.field.slice().sort((a, b) => b.s - a.s), p = o.indexOf(h.you); console.log(h.clock.toFixed(0).padStart(4), 's P' + (p + 1), 's/L', (h.you.s / h.road.L).toFixed(2), 'v', (h.you.v * 3.6).toFixed(0), 'life', h.you.life.toFixed(0), 'dmg', h.damage.toFixed(0), 'to leader', ((o[0].s - h.you.s) / 55).toFixed(1), 'to last', ((h.you.s - o.at(-1)!.s) / 55).toFixed(1)); }
}
console.log('AI seconds in the pit lane', stops.filter(Boolean).map((x) => x.toFixed(0)).join(' '), 'zones', h.zones.length);
