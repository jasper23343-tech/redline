import { S, career, heat, run, pilot } from './lib.ts';
// repeats of the late pit call with other teams, plus the pit window that works
for (const [t, r, team] of [[4, 0, 0], [4, 14, 0], [4, 14, 1], [4, 14, 2], [2, 2, 0], [1, 1, 1], [0, 1, 0]]) for (const before of [100, 60, 50, 40, 30, 22]) {
  const c = career(t, r, { wet: false, distance: 1, team, seed: 99 }), h: any = heat(c), L = h.road.L; run(h, { until: (h: any) => h.you.s > L - before }); if (h.finished) { console.log('robot out'); continue; }
  const p0 = h.position(); h.you.box = 1; const t0 = h.clock; while (h.clock < t0 + 260 && !h.finished) { h.step(1 / 60, { gas: 1, stop: 0, steer: 0 }); if (h.clock > t0 + 1 && (!h.you.lane)) break; }
  console.log(S.venue(c), 'team', team, 'box at', h.boxAt(h.you.id), 'asked', before, 'm before the line:', (h.clock - t0).toFixed(0) + ' s without control', 'stops', h.you.stops, 'P', p0, '>', h.position());
}
