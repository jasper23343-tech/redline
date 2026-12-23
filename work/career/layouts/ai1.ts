// AI only race: who spins, where and why. run-ts tools/check-ai.ts <tier> <round> <ai>
import fs from 'node:fs';
import * as S from '../../../src/career/state.ts';
import { Heat, Road } from '../../../src/career/sim.ts';
const [tier, round, ai] = process.argv.slice(3).map(Number); (S.calendars as any)[tier] = ['az-2016','bh-2002'];
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
const c = S.start('Bot', 'India', 0, 1);
Object.assign(c, { tier, round, ai, seed: 420, tyre: 0 }); if (S.rain(c)) c.tyre = 2;
c.grid = S.count(c);
const h = new Heat(c, new Road(S.venue(c), routes), 'race');
h.you.done = true; const fail = Number(process.argv[6] ?? 0); h.field.forEach((r, i) => (r.failAt = i === fail && fail ? h.target * 0.4 : Infinity));
let n = 0, passes = 0, close = 0, samples = 0, slow = 0, shown = 0, wide = 0, tick = 0, prev: number[] = []; const spun = new Map<number, number>(); let vprev = new Map<number, number>();
while (h.field.some((r) => r !== h.you && !r.done) && h.clock < 700) {
  h.finished = false; h.step(1 / 60, { gas: 0, stop: 0, steer: 0 });
  if (tick++ % 30 === 0 && h.clock > 12) {
    const now = h.field.filter((r) => !r.done && !r.lane && r !== h.you).sort((a, b) => b.s - a.s), ids = now.map((r) => r.id), was = prev.filter((i) => ids.includes(i));
    ids.filter((i) => was.includes(i)).forEach((id, p) => { if (was.indexOf(id) > p) passes++; });
    prev = ids; samples++; close += now.filter((r) => r.gap < 1).length;
  }
  for (const r of h.field) {
    if (r === h.you) continue;
    if (h.clock > 15 && r.v < 9 && !r.lane && r.failAt > r.s && r.s < h.target - 5) { slow += 1 / 60; if (slow > 3 && shown++ < 3) console.log('slow', h.clock.toFixed(1), `#${r.id} s${(r.s % h.road.L).toFixed(0)} t${r.t.toFixed(1)} v${r.v.toFixed(1)} ghost${r.ghost.toFixed(1)} plan${r.planUntil > h.clock} slip${r.slip} vsc${h.vsc.toFixed(0)} |`, h.field.filter((b) => b !== r && Math.abs(b.s - r.s) < 30).map((b) => `#${b.id} ds${(b.s - r.s).toFixed(1)} t${b.t.toFixed(1)} v${b.v.toFixed(0)} ${b.parked ? 'P' : ''}${b.s > b.failAt ? 'F' : ''}`).join(' ')); }
    if (!r.lane && !r.slip && !r.spin) wide = Math.max(wide, Math.abs(r.t) - h.road.w);
    if (r.spin > 0 && !spun.has(r.id)) { spun.set(r.id, 1); if (n++ < 6) { const near = h.field.filter((b) => b !== r && Math.abs(b.s - r.s) < 25).map((b) => `#${b.id} ds${(b.s - r.s).toFixed(1)} t${b.t.toFixed(1)} v${b.v.toFixed(0)}(${vprev.get(b.id)?.toFixed(0)}) lane${b.lane} slip${b.slip} side${b.planUntil > h.clock ? b.side : 0}`); console.log(h.clock.toFixed(1), `#${r.id} s${(r.s % h.road.L).toFixed(0)} t${r.t.toFixed(1)} v was ${vprev.get(r.id)?.toFixed(0)} slip${r.slip} plan${r.planUntil > h.clock ? r.side : 0}`, '|', near.join(' ')); } }
    if (r.spin <= 0) spun.delete(r.id);
    vprev.set(r.id, r.v);
  }
}
const best = h.field.filter((r) => r.best).map((r) => r.best).sort((a, b) => a - b);
const res = h.field.filter((r) => r.done && r !== h.you).sort((a, b) => a.time - b.time);
console.log(S.tracks[S.venue(c)], h.wet ? 'wet' : 'dry', 'ai', ai, 'best', best[0]?.toFixed(2), 'to', best.at(-1)?.toFixed(2), 'quali', h.qualiTime(1).toFixed(2), 'spread', (res.at(-1)!.time - res[0].time).toFixed(1), 'passes', passes, 'close', (close / samples).toFixed(1), 'off-lane max', wide.toFixed(1));
console.log('slow s', slow.toFixed(1), 'spins', n, 'finished', h.field.filter((r) => r.done && !r.dnf).length, 'clock', h.clock.toFixed(0));
