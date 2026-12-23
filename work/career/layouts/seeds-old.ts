import fs from 'node:fs';
import * as S from './old/src/career/state.ts';
import { Heat, Road } from './old/src/career/sim.ts';
const cals = [0,1,2,3,4].map(() => ['az-2016','az-2016','az-2016','az-2016','az-2016','sa-2021','mc-1929','sg-2008']) as any;
S.calendars.forEach((_: any, i: number) => ((S.calendars as any)[i] = cals[i]));
const tiers = process.argv[3] ? process.argv[3].split(',').map(Number) : [0,1,2,3,4], out: any = {};
const routes = JSON.parse(fs.readFileSync('work/career/layouts/routes-before.json', 'utf8'));
for (const tier of tiers) for (let round = 0; round < cals[tier].length; round++) {
  const id = cals[tier][round], c: any = S.start('Bot', 'India', 0, 1);
  Object.assign(c, { tier, round, ai: 80, seed: 420 + round * 17, tyre: 0 });
  // a dry session on every circuit
  for (let k = 0; k < 50 && S.rain(c); k++) c.seed++;
  c.grid = S.count(c);
  const road = new Road(id, routes), q = new Heat(c, road, 'quali'), h = new Heat(c, road, 'race');
  const pole = Math.min(...h.field.filter((r) => r !== h.you).map((r) => q.qualiTime(r.id)));
  h.you.done = true; h.field.forEach((r) => (r.failAt = Infinity));
  let spins = 0, wide = 0, slow = 0, vmax = 0, jam = 0; const s = new Set<number>(); const slowAt: any = {};
  while (h.field.some((r) => r !== h.you && !r.done) && h.clock < 900) {
    h.finished = false; h.step(1 / 60, { gas: 0, stop: 0, steer: 0 });
    let n = 0;
    for (const r of h.field) { if (r === h.you) continue;
      vmax = Math.max(vmax, r.v);
      if (!r.lane && !r.slip && !r.spin && !r.done) wide = Math.max(wide, Math.abs(r.t) - road.w);
      if (h.clock > 15 && r.v < 7 && !r.lane && !r.done) { slow += 1 / 60; n++; const b = Math.round((r.s % road.L) / 50) * 50; slowAt[b] = (slowAt[b] ?? 0) + 1 / 60; }
      if (r.spin > 0) { if (!s.has(r.id)) { s.add(r.id); spins++; } } else s.delete(r.id); }
    if (n >= 3) jam += 1 / 60;
  }
  const best = h.field.filter((r) => r.best && r !== h.you).map((r) => r.best).sort((a, b) => a - b);
  out[tier + id] = { L: +road.L.toFixed(1), ref: +h.reference.toFixed(1), pole, best: best[0], vmax, wet: h.wet };
  console.log(tier, id.padEnd(8), 'L', road.L.toFixed(0), h.wet ? 'WET' : '', 'ref', h.reference.toFixed(1), 'pole', pole.toFixed(2), 'race best', best[0]?.toFixed(2), 'vmax', (vmax * 3.6).toFixed(0), 'spins', spins, 'wide', wide.toFixed(1), 'slow', slow.toFixed(1), 'jam', jam.toFixed(1), 'done', h.field.filter((r) => r.done && !r.dnf).length - 1, '/', S.count(c) - 1, 'clock', h.clock.toFixed(0), Object.entries(slowAt).filter((x: any) => x[1] > 1).map((x: any) => x[0] + ':' + x[1].toFixed(0)).join(' '));
}
fs.writeFileSync(`work/career/layouts/seed-old-${tiers.join('')}.json`, JSON.stringify(out));
