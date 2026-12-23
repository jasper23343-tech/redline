// node work/career/trackside/pairs.mjs <round> <times>: alternating before/after runs, medians per spot
import { execFileSync } from 'node:child_process';
const [round, times] = process.argv.slice(2).map(Number), all = { before: [], after: [] };
for (let k = 0; k < times; k++) {
  execFileSync('node', ['work/career/trackside/perf.cjs', String(round)]);
  const out = execFileSync('node', ['work/career/turn.mjs', 'trackside', 'node', 'work/career/trackside/shoot.cjs', 'work/career/out/trackside/r3', '@work/career/trackside/perf.json'], { encoding: 'utf8' });
  for (const m of out.matchAll(/PERF (before|after) (\{.*?\}) \{/g)) { const r = JSON.parse(m[2]); if (r.step === 0) all[m[1]].push(r.ms); console.log(m[1], m[2]); }
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const b = all.before[0].map((_, i) => med(all.before.map((r) => r[i]))), a = all.after[0].map((_, i) => med(all.after.map((r) => r[i])));
console.log('round', round, 'runs', all.before.length, all.after.length, 'before', b, 'after', a, 'diff', a.map((v, i) => +(v - b[i]).toFixed(2)));
