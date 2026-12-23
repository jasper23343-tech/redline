// npm run test:career. Runs the career checks side by side, a few at a time.
import { spawn } from 'node:child_process';
const jobs = [['record'], ['seasons'], ['rules'], ['season'], ...[0, 1, 2, 3, 4].flatMap((t) => [['race', t], ['practice', t]])];
let bad = 0;
const work = async () => {
  for (let j; (j = jobs.shift()); ) {
    const t = Date.now();
    await new Promise((done) => {
      const p = spawn(process.execPath, ['tools/run-ts.mjs', ['record', 'seasons'].includes(j[0]) ? `tools/check-${j[0]}.ts` : 'tools/check-career.ts', ...j.map(String)]);
      let out = '';
      p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
      p.on('close', (code) => { if (code) bad++; console.log((code ? 'FAIL ' : 'ok   ') + j.join(' ') + ` (${((Date.now() - t) / 1000).toFixed(0)}s) ` + out.trim().slice(0, code ? 1500 : 900)); done(); });
    });
  }
};
await Promise.all(Array.from({ length: 4 }, work));
process.exitCode = bad ? 1 : 0;
