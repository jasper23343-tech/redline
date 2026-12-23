import { S, career, heat, run, pilot } from './lib.ts';
console.log('--- track limit warnings caused by the pit exit itself (robot drives, then a player who just steers gently)');
for (const [t, r] of [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [2, 1], [3, 0], [4, 0], [4, 7], [4, 14]]) for (const mode of ['robot', 'hands off 1 s']) {
  const c = career(t, r, { wet: false, distance: 1, team: 2 }), h: any = heat(c), L = h.road.L; h.contact = () => {}; run(h, { until: (h: any) => h.you.s > L * 1 - h.road.pitIn - 420 }); h.you.box = 1; run(h, { max: h.clock + 120, until: (h: any) => h.you.lane === 3 }); run(h, { max: h.clock + 60, until: (h: any) => !h.you.lane }); const w0 = h.warn, off = Math.abs(h.you.t) - h.road.w, t0 = h.clock; let worst = 0, surf = new Set();
  while (h.clock < t0 + 4) { const u = pilot(h, 0.95); h.step(1 / 60, mode === 'robot' || h.clock > t0 + 1 ? u : { gas: 1, stop: 0, steer: 0 }); surf.add(h.surface); }
  console.log(S.venue(c).padEnd(8), mode.padEnd(14), 'released', off.toFixed(2), 'm outside the line at', (h.you.stops ? '' : 'NO STOP '), 'warnings', w0, '>', h.warn, [...surf].join(), h.flag);
}
