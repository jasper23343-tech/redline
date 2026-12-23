import { S, career, heat, roadOf, run, pilot } from './lib.ts';
import { limit } from '../../../src/career/road.ts';
console.log('--- late pit call: request at x m before the line, watch the stop');
for (const [t, r] of [[0, 0], [0, 2], [3, 0], [4, 0], [4, 7], [4, 14]]) for (const before of [170, 120, 90, 60, 40, 25]) for (const team of [0, 3]) {
  const c = career(t, r, { wet: false, distance: 1, team }); const h: any = heat(c), L = h.road.L; run(h, { until: (h: any) => h.you.s > L * 1 - before });
  const v = h.you.v; h.you.box = 1; const t0 = h.clock; let inAt = 0, stop = 0, out = 0, over = -1;
  while (h.clock < t0 + 150 && !h.finished) { h.step(1 / 60, pilot(h, 0.95)); if (h.you.lane && !inAt) inAt = h.clock; if (h.you.lane === 2 && !stop) stop = h.clock; if (inAt && !h.you.lane) { out = h.clock; break; } }
  const slow = (out || h.clock) - inAt; if (!stop || slow > 25) console.log(S.venue(c), 'team', team, 'ask', before, 'm before line at', (v * 3.6 | 0), 'km/h: in', inAt.toFixed(1), 'stopped', stop.toFixed(1), 'out', out.toFixed(1), 'time in lane', slow.toFixed(1), 'lane now', h.you.lane, 'v', h.you.v.toFixed(2), 's', (h.you.s % L | 0), 'P', h.position());
}
console.log('--- real laps far shorter than the reference, and tower order of finished cars');
let races = 0, shortLaps = 0, wrongOrder = 0, wrongSeen = 0;
for (const [t, r] of [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [2, 1], [3, 0], [4, 7], [4, 14]]) for (const seed of [420, 77, 901]) for (const grid of [4, 14]) {
  const c = career(t, r, { seed, grid: Math.min(grid, S.count(career(t, r))), ai: 90 }), h: any = heat(c); let bad = false, was = new Map();
  run(h, { nerve: 0.86, each: (h: any) => { const done = h.field.filter((q: any) => q.done && !q.dnf); if (done.length > 1) { const a = done.slice().sort((p: any, q: any) => q.s - p.s).map((q: any) => q.id).join(), b = done.slice().sort((p: any, q: any) => p.time - q.time).map((q: any) => q.id).join(); if (a !== b) bad = true; } } });
  races++; if (bad) wrongOrder++;
  for (const q of h.field) if (q.best && q.best < h.reference * 0.6) { shortLaps++; console.log('  short lap', S.venue(c), 'seed', c.seed, 'car', q.id, q === h.you ? 'PLAYER' : '', q.best.toFixed(3), 'ref', h.reference.toFixed(2)); }
}
console.log({ races, shortLaps, wrongOrder });
