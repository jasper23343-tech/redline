import fs from 'node:fs';
import { Track } from '../../../src/career/net/remote.ts';
const st = (l: number[]) => { l.sort((a, b) => a - b); return (l.reduce((a, b) => a + b, 0) / l.length).toFixed(2) + '/' + (l[Math.floor(l.length * 0.95)] ?? 0).toFixed(2) + '/' + (l[l.length - 1] ?? 0).toFixed(1); };
export function test(name: string, line: number) {
  for (const file of ['kart', 'kart-slow2', 'f1', 'f1-slow']) {
    const { A, B } = JSON.parse(fs.readFileSync(`work/career/out/online/${file}/logs.json`, 'utf8'));
    const al: number[] = [], ac: number[] = [], br: number[] = [], js: number[] = [], jt: number[] = [], ld: number[] = [];
    for (const own of [A.own, B.own]) {
      let z = 7; const rnd = () => (z = (z * 48271) % 2147483647) / 2147483647;
      const t = new Track(), delay = line ? 0.15 : 0.1, q: any[] = []; let last = -1, block = 0, prev: any, pv = 0;
      for (const [c, s, tt, v] of own) {
        if (c - last >= 0.0627) { last = c; if (!line || rnd() > 0.098) { block = Math.max(block, c + (line ? 0.165 + rnd() * 0.03 : 0.012)); q.push([block, c, [0, s, tt, v, 0, 0, 0, 0]]); } }
        while (q.length && q[0][0] <= c) { const x = q.shift(); t.add(x[1], x[2], c, delay); }
        const dt = prev ? c - prev[0] : 1 / 60, p = t.at(c, dt, delay), dv = dt > 0 ? (v - pv) / dt : 0; pv = v;
        if (!p || c < 3 || dt > 0.2) { prev = [c]; continue; }
        al.push(Math.abs(s - p.s!)); ac.push(Math.abs(tt - p.t!)); ld.push(t.lead); if (dv < -8) br.push(Math.abs(s - p.s!));
        if (prev[1] !== undefined && dt > 0.004) { const vs = (p.s! - prev[1]) / dt, vt = (p.t! - prev[2]) / dt; if (prev[3] !== undefined) { js.push(Math.abs(vs - prev[3])); jt.push(Math.abs(vt - prev[4])); } prev = [c, p.s, p.t, vs, vt]; } else if (dt > 0.004) prev = [c, p.s, p.t];
      }
    }
    console.log(name.padEnd(10), file.padEnd(10), 'along', st(al), '| across', st(ac), '| braking', st(br), '| speed step', st(js), 'side', st(jt), '| lead', (ld.reduce((a, b) => a + b, 0) / ld.length).toFixed(2));
  }
}
test('CLEAN', 0); test('BAD LINE', 1);
