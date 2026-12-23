// Player pace on a clear lap against the AI's own laps: node tools/run-ts.mjs tools/check-levels.ts <tier> [round]
import fs from 'node:fs';
import * as S from '../src/career/state.ts';
import { Heat, Road } from '../src/career/sim.ts';
import { pilot } from '../src/career/pilot.ts';
const tier = Number(process.argv[3]), round = Number(process.argv[4] ?? 1), routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
const make = (ai: number) => { const c = S.start('Bot', 'India', 0, 1); Object.assign(c, { tier, round, ai, seed: 420, decision: 1 }); c.tyre = S.rain(c) ? 2 : 0; return c; };
const road = new Road(S.venue(make(50)), routes), lap: string[] = [];
for (const nerve of [0.8, 0.86, 0.92, 0.97]) {
  const h = new Heat(make(50), road, 'quali');
  while (!h.finished && h.clock < 400) { const u = pilot(h, nerve, true); if (h.wingReady && !u.stop) h.wantWing = true; h.step(1 / 60, u); }
  lap.push(`${nerve}: ${h.you.best.toFixed(1)}${h.invalid ? '*' : ''}`);
}
const field = [0, 25, 55, 80, 100, 110].map((ai) => { const h = new Heat(make(ai), road, 'quali'), q = h.qualifying().filter((x) => x.id !== S.me(h.c)); return `${ai}: ${q[0].time.toFixed(1)}-${q.at(-1)!.time.toFixed(1)}`; });
console.log(S.classes[tier], S.tracks[S.venue(make(50))], '| keyboard robot', lap.join('  '), '| AI', field.join('  '));
