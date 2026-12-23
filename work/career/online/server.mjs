// Test server: node server.mjs <port> [delay ms each way] [loss 0..1] [speed]. Game server plus a proxy with a bad line.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [port, delay = 0, loss = 0, speed = 1] = process.argv.slice(2).map(Number);
const real = Date.now.bind(Date), t0 = real(); if (speed !== 1) Date.now = () => t0 + (real() - t0) * speed;
const { WebSocket, WebSocketServer } = await import('ws'); const { clubServer } = await import('../../../tools/club.mjs');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const app = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/$/, '/index.html'); for (const d of ['work/career/out/online/dist', 'public']) { const f = path.join(d, p); if (!p.includes('..') && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); } } r.writeHead(404).end(); });
clubServer({ httpServer: app });
if (!delay && !loss) app.listen(port, '0.0.0.0'); else {
  app.listen(port + 1, '0.0.0.0');
  const front = http.createServer((q, r) => app.emit('request', q, r)), wss = new WebSocketServer({ noServer: true });
  front.on('upgrade', (q, s, head) => wss.handleUpgrade(q, s, head, (a) => {
    const b = new WebSocket(`ws://127.0.0.1:${port + 1}${q.url}`, { origin: `http://127.0.0.1:${port + 1}` });
    // positions can get lost; anything else is sent again, as TCP does, and holds up what follows
    const pipe = (from, to, ready) => { let at = 0; from.on('message', (m) => { const t = m.toString(), bad = Math.random() < loss; if (bad && t.startsWith('{"k":"p"')) return; const now = performance.now(); at = Math.max(at, now + delay + Math.random() * delay * 0.2 + (bad ? delay * 2 : 0)); setTimeout(async () => { await ready; if (to.readyState === 1) to.send(t); }, at - now); }); from.on('close', (code) => to.close(code === 4001 ? 4001 : 1000)); from.on('error', () => to.close()); };
    const open = new Promise((r) => b.on('open', r)); pipe(a, b, open); pipe(b, a);
  }));
  front.listen(port, '0.0.0.0');
}
console.log('ready');
