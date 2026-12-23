// node work/hangar-sunset/gar.cjs <outdir> <W> <H> <spec…>   spec: car[:skin][@yaw] | home | menu | drive
const { chromium } = require(process.env.USERPROFILE + '/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [, , out, W, H, ...specs] = process.argv; require('fs').mkdirSync(out, { recursive: true });
(async () => { const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--mute-audio'] });
 try { const p = await b.newPage({ viewport: { width: +W, height: +H } }); await p.routeWebSocket(/localhost:5188/, () => {});
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.stack?.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') console.log('error', m.text().slice(0, 500)); });
  const first = specs.find((s) => !['home', 'menu', 'drive', 'teams', 'chase'].includes(s)) ?? 'redline';
  await p.goto(`http://localhost:5188/?car=${first.split(/[:@]/)[0]}`); await p.waitForFunction(() => window.__redline?.front.inLobby, null, { timeout: 100000 }); await p.waitForTimeout(500);
  for (const s of specs) { const [, car, skin, yaw] = /^([^:@]+)(?::([^@]+))?(?:@(.+))?$/.exec(s);
    if (car === 'home') { await p.screenshot({ path: `${out}/home.jpg`, quality: 90 }); continue; }
    if (car === 'menu') { await p.evaluate(() => window.__redline.front.showLobby()); await p.click('[data-home="play"]'); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/menu.jpg`, quality: 90 }); console.log('play opens', await p.evaluate(() => window.__redline.front.currentScreen)); continue; }
    if (car === 'teams') { await p.click('[data-browse="1"]'); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/teams.jpg`, quality: 90 }); await p.click('[data-browse="0"]'); continue; }
    if (car === 'chase') { await p.evaluate(() => window.__redline.car.setCameraMode('chase')); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/chase.jpg`, quality: 90 }); continue; }
    if (car === 'drive') { await p.evaluate(() => { window.__redline.front.hide(); }); await p.evaluate(() => window.__redline.front.emit({ type: 'start', mode: 'gt3', variant: 'hotlap' })); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/drive.jpg`, quality: 90 }); console.log('state', await p.evaluate(() => window.__redline.state)); continue; }
    if (!(await p.evaluate(() => window.__redline.front.inHangar))) { await p.click('[data-home="garage"]'); await p.waitForTimeout(400); }
    if ((await p.evaluate(() => window.__redline.car.car.id)) !== car) { await p.evaluate((id) => window.__redline.front.emit({ type: 'car', id }), car); await p.waitForFunction((id) => window.__redline.car.car.id === id && !window.__redline.front.loadingCar, car, { timeout: 60000 }); }
    if (skin) await p.click(`[data-skin="${skin}"]`);
    await p.waitForTimeout(3500); if (yaw) { await p.evaluate((y) => window.__redline.front.emit({ type: 'orbit', dx: -y / .009 }), +yaw); await p.waitForTimeout(300); }
    await p.screenshot({ path: `${out}/${s.replace(/[:@]/g, '_')}.jpg`, quality: 92 }); console.log('shot', s); }
 } finally { await b.close(); } })().catch((e) => { console.log(e.message.slice(0, 600)); process.exit(1); });
