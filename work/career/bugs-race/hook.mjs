import { registerHooks } from 'node:module';
import fs from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url'; import path from 'node:path';
registerHooks({ resolve(s, c, n) { if (s.startsWith('.') && c.parentURL && !path.extname(s)) { const f = path.resolve(path.dirname(fileURLToPath(c.parentURL)), s); for (const e of ['.ts', '/index.ts']) if (fs.existsSync(f + e)) return { url: pathToFileURL(f + e).href, shortCircuit: true }; } return n(s, c); } });
