// Opens the hangar in a headless Edge (its own throwaway profile, so no saved settings are touched), then saves
// a screenshot and optionally measures frame time: 30 frames in one task, one pixel readback, 7 runs, median.
//   node work/hangar-sunset/shoot.mjs http://localhost:5189/?car=amg work/hangar-sunset/amg.png [w h] [bench]
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [url, out, w = '1024', h = '768', bench, js] = process.argv.slice(2);
const port = 9300 + Math.floor(Math.random() * 200);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hangar-edge-'));
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const p = spawn(edge, ['--headless=new', `--user-data-dir=${dir}`, `--remote-debugging-port=${port}`, `--window-size=${w},${h}`,
  '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--no-first-run', '--disable-extensions',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
};
let code = 0;
try {
  await send('Page.enable');
  await send('Page.navigate', { url });
  const info = await evaluate(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 240 && !window.__redline; i++) await wait(500);
    await wait(1500);
    if (!document.querySelector('[data-home="garage"]')) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    await wait(800);
    document.querySelector('[data-home="garage"]')?.click();
    await wait(6000);
    const gl = window.__redline.renderer.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info');
    return { inHangar: window.__redline.front.inHangar, gpu: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?', car: window.__redline.car.car.id };
  })()`);
  console.log(JSON.stringify(info));
  if (js) { console.log('js ' + JSON.stringify(await evaluate(`(async () => { ${js} })()`))); await sleep(800); }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
  console.log('saved ' + out);
  if (bench) {
    const b = await evaluate(`(async () => {
      const R = window.__redline, gl = R.renderer.getContext(), px = new Uint8Array(4);
      const ch = new MessageChannel(), y = () => new Promise((r) => { ch.port1.onmessage = r; ch.port2.postMessage(0); });
      for (let i = 0; i < 20; i++) R.frame();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const per = [];
      for (let k = 0; k < 7; k++) {
        await y();
        const t0 = performance.now();
        for (let i = 0; i < 30; i++) R.frame();
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        per.push((performance.now() - t0) / 30);
      }
      per.sort((a, b) => a - b);
      const i = R.renderer.info;
      return { inHangar: R.front.inHangar, median: +per[3].toFixed(2), runs: per.map((v) => +v.toFixed(2)), buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], calls: i.render.calls, tris: i.render.triangles };
    })()`);
    console.log('bench ' + JSON.stringify(b));
  }
} catch (e) { console.error(e.message); code = 1; }
ws.close();
try { execSync(`taskkill /pid ${p.pid} /T /F`, { stdio: 'ignore' }); } catch {}
setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(code); }, 600);
