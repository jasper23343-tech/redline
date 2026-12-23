import { S, career, heat, roadOf, run, pilot, Heat } from './lib.ts';
const L0 = (h: any) => h.road.L;
for (let n = 0; n < 2; n++) {
  console.log('=== run', n + 1);
  { // forced nose to tail contact on the line
    const c = career(4, 14, { wet: false, distance: 1 }), h: any = heat(c), L = L0(h); run(h, { until: (h: any) => h.you.s > L * 2 - 400 });
    const a = h.you, b = h.field.find((q: any) => q !== a); for (const q of h.field) if (q !== a && q !== b) q.parked = true; const best0 = a.best;
    a.s = 2 * L - 0.3; a.t = b.t = 0; a.v = 60; b.v = 50; b.s = 2 * L - 0.3 + h.car.length - 0.02; const lapsSeen: number[] = []; let last = a.last;
    for (let i = 0; i < 30; i++) { h.step(1 / 120, { gas: 1, stop: 0, steer: 0 }); if (a.last !== last) { lapsSeen.push(+(a.last - last).toFixed(3)); last = a.last; } }
    console.log('contact on the line: laps counted', lapsSeen, 'best before', best0.toFixed(3), 'after', a.best.toFixed(3));
  }
  { // vsc counters
    const c = career(4, 14, { wet: false, distance: 1 }), h: any = heat(c); run(h, { until: (h: any) => h.you.s > L0(h) * 1.05 }); h.vsc = 13; h.vscOver = 0; let margin = 0, pen = 0; const you = h.you;
    let i = 0; const p0 = you.penalty; while (h.vsc > 0) { const lim = h.plan.ideal[h.road.index(you.s)] * 0.63; const phase = (i++ / 60) % 2; you.v = lim * (phase < 0.75 ? 1.04 : 0.8); h.step(1 / 60, { gas: 0.4, stop: 0, steer: pilot(h).steer }); margin = Math.max(-3, Math.min(3, margin + (1 - you.v / lim) / 60)); if (you.penalty > p0 && !pen) { pen = margin; console.log('VSC penalty while HUD delta shows', margin.toFixed(3), 'vscOver clock', h.clock.toFixed(1)); } }
  }
  { // teammate contact then flashback
    const c = career(4, 14, { wet: false }), h: any = heat(c); run(h, { until: (h: any) => h.clock > 20 }); const bond = c.bond, m = h.field.find((q: any) => q.id === S.me(c) + 1), a = h.you; m.s = a.s + h.car.length + 0.3; m.t = a.t; m.v = a.v - 8; for (let i = 0; i < 30; i++) h.step(1 / 60, pilot(h)); const hit = c.bond; h.flashback(); console.log('bond', bond, 'after hit', hit, 'after flashback', c.bond);
  }
  { // terminal damage
    const c = career(4, 14, { wet: false }), h: any = heat(c); run(h, { until: (h: any) => h.clock > 20 }); h.you.cool = 0; h.damage = 90; h.contact(9); console.log('terminal: dnf', h.you.dnf, 'canRewind now', h.canRewind); h.step(1 / 60, { gas: 0, stop: 0, steer: 0 }); console.log(' finished next frame', h.finished, 'canRewind', h.canRewind, 'flashbacks unused', h.rewinds);
  }
  { // run-up offence in qualifying
    const c = career(4, 14, { wet: false }), h: any = heat(c, 'quali'); h.you.t = h.road.w + 2; h.you.v = 60; for (let i = 0; i < 60; i++) { h.you.t = h.road.w + 2; h.step(1 / 60, { gas: 1, stop: 0, steer: 0 }); } console.log('run-up: s', h.you.s.toFixed(0), 'invalid before the timed lap', h.invalid, h.flag);
  }
  { // pit call kept into the last lap
    const c = career(4, 14, { wet: false, distance: 0 }), h: any = heat(c), L = L0(h); run(h, { until: (h: any) => h.you.s > h.target - L - 15 }); h.you.box = 3; run(h, { until: (h: any) => h.you.s > h.target - L * 0.5 }); console.log('called 15 m before the last lap: lane', h.you.lane, 'box still', h.you.box, 'stops', h.you.stops);
  }
}
