// Receives renders from work/cars/capture.js and writes them to disk (local only, http://localhost:5198):
//   POST /save/ingame/<name>.jpg  -> work/cars/ingame/<name>.jpg   (check shots)
//   POST /save/thumb/<name>.webp  -> public/assets/ui/cars/<name>.webp   (Play car strip thumbnails)
//   GET  /capture.js              -> work/cars/capture.js
// Run from the repo root: node tools/cars/shot-saver.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIRS = { ingame: path.resolve('work/cars/ingame'), thumb: path.resolve('public/assets/ui/cars') };
for (const d of Object.values(DIRS)) fs.mkdirSync(d, { recursive: true });
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') { res.end(); return; }
  if (req.method === 'GET' && req.url === '/capture.js') { res.setHeader('Content-Type', 'text/javascript'); res.end(fs.readFileSync('work/cars/capture.js')); return; }
  const m = /^\/save\/(ingame|thumb)\/([a-z0-9-]+\.(?:jpg|webp))$/.exec(req.url ?? '');
  if (req.method !== 'POST' || !m) { res.statusCode = 404; res.end(); return; }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const buf = Buffer.concat(chunks);
    fs.writeFileSync(path.join(DIRS[m[1]], m[2]), buf);
    console.log('saved', m[1], m[2], buf.length);
    res.end('ok');
  });
}).listen(5198, '127.0.0.1', () => console.log('shot saver on http://localhost:5198'));
