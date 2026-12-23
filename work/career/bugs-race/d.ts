import { S, career, heat, run, pilot } from './lib.ts';
for (let n = 0; n < 2; n++) {
  const c = career(4, 14, { wet: false, distance: 1 }), h: any = heat(c), L = h.road.L; run(h, { until: (h: any) => h.you.s > L * 2 - 400 });
  const a = h.you, b = h.field.find((q: any) => q !== a); for (const q of h.field) if (q !== a && q !== b) q.parked = true;
  a.s = 2 * L - 0.495; a.t = b.t = 0; a.v = 60; b.v = 40; b.s = 2 * L - 0.495 + h.car.length + 0.02; const seen: number[] = []; let last = a.last;
  for (let i = 0; i < 30; i++) { h.step(1 / 120, { gas: 1, stop: 0, steer: 0 }); if (a.last !== last) { seen.push(+(a.last - last).toFixed(4)); last = a.last; } }
  console.log('line contact, laps counted', seen, 'best', a.best);
}
console.log('--- retirements of the robot per track, and field health');
for (const [t, r] of [[0, 1], [1, 2], [2, 3], [3, 5], [4, 7], [4, 16], [4, 17], [4, 21]]) for (const wet of [false, true]) { const c = career(t, r, { wet, distance: 0, seed: 77 }), h: any = heat(c); if (h.wet !== wet) continue; const notes: string[] = []; let was = ''; run(h, { each: (h: any) => { if (h.hits !== +was) { was = String(h.hits); notes.push(h.clock.toFixed(0) + 's s' + (h.you.s | 0) + ' dmg' + h.damage.toFixed(0)); } } });
  console.log(S.venue(c), wet ? 'wet' : 'dry', 'end', h.clock.toFixed(0), 'P', h.position(), 'dnf', h.you.dnf, 'pen', h.you.penalty, 'hits', notes.slice(1, 6).join(' | '), '| AI out', h.field.filter((q: any) => q.dnf && q !== h.you).length, 'AI stops', h.field.filter((q: any) => q.stops).length, 'best AI pen', Math.max(...h.field.map((q: any) => q.penalty)), 'spread', (h.you.s - Math.min(...h.field.filter((q: any) => !q.dnf).map((q: any) => q.s)) | 0)); }
