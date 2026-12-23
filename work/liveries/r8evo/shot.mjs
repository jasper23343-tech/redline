// Runs the livery tool page in a headless Edge and waits for its output file.
//   node tools/livery/shot.mjs "mode=preview&livery=amg" work/liveries/amg/preview.png
//   node tools/livery/shot.mjs "mode=template&car=amg" work/liveries/templates/amg/info.json
// Needs the tool server on :5211 (launch config "redline-livery"). Exit code 1 on a page error or timeout.
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [query, out, timeoutS = '240'] = process.argv.slice(2);
if (!query || !out) { console.error('usage: node tools/livery/shot.mjs "<query>" <output path under work/liveries or public/liveries>'); process.exit(2); }
const root = path.resolve(import.meta.dirname, '../../..');
const file = path.join(root, out), errFile = file + '.error.txt';
const t0 = Date.now() - 1000;
fs.rmSync(errFile, { force: true });
const url = `http://localhost:5211/work/liveries/r8evo/preview.html?${query}&out=${encodeURIComponent(out)}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'livery-edge-'));
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const p = spawn(edge, ['--headless=new', `--user-data-dir=${dir}`, '--window-size=1280,800', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
  '--no-first-run', '--disable-extensions', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', url], { stdio: 'ignore' });
const fresh = (f) => { try { return fs.statSync(f).mtimeMs > t0; } catch { return false; } };
let code = 1;
const end = Date.now() + +timeoutS * 1000;
while (Date.now() < end) {
  await new Promise((r) => setTimeout(r, 300));
  if (fresh(errFile)) { console.error('page error:\n' + fs.readFileSync(errFile, 'utf8')); break; }
  if (fresh(file)) { await new Promise((r) => setTimeout(r, 300)); console.log('saved ' + out); code = 0; break; }
}
if (code && Date.now() >= end) console.error('timed out waiting for ' + out);
try { execSync(`taskkill /pid ${p.pid} /T /F`, { stdio: 'ignore' }); } catch {}
setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(code); }, 500);
