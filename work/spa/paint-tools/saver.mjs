// Local helper for the graphics work (http://127.0.0.1:5218):
//   GET  /rig.js             -> work/spa/compare/game/rig.js
//   POST /save/<name>.jpg    -> work/spa/compare/game/<name>.jpg
// Run from the repo root: node work/spa/compare/game/saver.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve('work/spa/compare/game');
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') { res.end(); return; }
  if (req.method === 'GET' && req.url?.startsWith('/rig.js')) {
    res.setHeader('Content-Type', 'text/javascript');
    res.end(fs.readFileSync(path.resolve('work/spa/paint-tools/rig.js')));
    return;
  }
  const m = /^\/save\/([a-z0-9-]+\.jpg)$/.exec(req.url ?? '');
  if (req.method !== 'POST' || !m) { res.statusCode = 404; res.end(); return; }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const buf = Buffer.concat(chunks);
    fs.writeFileSync(path.join(DIR, m[1]), buf);
    console.log('saved', m[1], buf.length);
    res.end('ok');
  });
}).listen(5218, '127.0.0.1', () => console.log('gfx saver on http://127.0.0.1:5218'));
