// Replays a recorded race through the interpolation: shown as designed, and moved forward by the delay.
import fs from 'node:fs';
import { Track } from '../../../src/career/net/remote.ts';
const { A, B } = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
for (const [name, own] of [['A', A.own], ['B', B.own]] as const) for (const transit of [0.01, 0.15]) {
  const t = new Track(), delay = transit > 0.1 ? 0.15 : 0.1, queue: any[] = []; let last = -1; const now: number[] = [], ahead: number[] = [];
  for (const [c, s, tt, v] of own) {
    if (c - last >= 0.0627) { last = c; queue.push([c + transit, c, [0, s, tt, v, 0, 0, 0, 0]]); }
    while (queue.length && queue[0][0] <= c) { const q = queue.shift(); t.add(q[1], q[2], c - delay); }
    const p = t.at(c - delay, 1 / 60); if (!p || c < 3) continue;
    now.push(Math.abs(p.s! - s)); ahead.push(Math.abs(p.s! + p.v! * delay - s));
  }
  const st = (l: number[]) => { l.sort((a, b) => a - b); return (l.reduce((a, b) => a + b, 0) / l.length).toFixed(2) + ' p95 ' + l[Math.floor(l.length * 0.95)].toFixed(2); };
  console.log(name, 'transit', transit, 'as designed', st(now), '| moved forward', st(ahead));
}
