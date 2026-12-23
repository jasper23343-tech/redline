// Receives card renders from work/capture-cards.js and writes them to public/assets/ui/cards/<name>.webp.
// Run: node tools/card-saver.mjs   (listens on http://localhost:5199, local only)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('public/assets/ui/cards');
fs.mkdirSync(OUT, { recursive: true });
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') { res.end(); return; }
  // the capture script itself, so the page can load it without a build
  if (req.method === 'GET' && req.url === '/capture-cards.js') { res.setHeader('Content-Type', 'text/javascript'); res.end(fs.readFileSync('work/capture-cards.js')); return; }
  const m = /^\/save\/([a-z0-9-]+)$/.exec(req.url ?? '');
  if (req.method !== 'POST' || !m) { res.statusCode = 404; res.end(); return; }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const buf = Buffer.concat(chunks);
    fs.writeFileSync(path.join(OUT, m[1] + '.webp'), buf);
    console.log('saved', m[1], buf.length);
    res.end('ok');
  });
}).listen(5199, '127.0.0.1', () => console.log('card saver on http://localhost:5199'));
