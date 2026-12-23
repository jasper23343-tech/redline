// Livery tool server (port 5211): the repo root served by Vite, plus POST /__save?to=<path> that writes the
// request body under work/liveries/ or public/liveries/. Start: npx vite --config tools/livery/vite.config.ts
import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const allowed = ['work/liveries/', 'public/liveries/'];

export default defineConfig({
  root,
  base: '/',
  server: { port: 5211, strictPort: true, fs: { allow: [root] } },
  plugins: [{
    name: 'livery-save',
    configureServer(server) {
      server.middlewares.use('/__save', (req, res) => {
        const to = new URL(req.url ?? '', 'http://x').searchParams.get('to') ?? '';
        const rel = path.posix.normalize(to);
        if (req.method !== 'POST' || rel.includes('..') || !allowed.some((a) => rel.startsWith(a))) {
          res.statusCode = 400; res.end('bad path'); return;
        }
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => {
          const file = path.join(root, rel);
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, Buffer.concat(chunks));
          res.end('ok');
        });
      });
    },
  }],
});
