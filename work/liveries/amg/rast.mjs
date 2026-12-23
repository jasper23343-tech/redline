// Rasterise logo SVGs in logos/ to logos/png/<name>.png (height ~ H px). node rast.mjs
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
const d = path.join(import.meta.dirname, 'logos'); const out = path.join(d, 'png');
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(d).filter(f => f.endsWith('.svg'))) {
  try {
    const buf = fs.readFileSync(path.join(d, f));
    const m = await sharp(buf).metadata();
    const scale = 1600 / Math.max(m.width, m.height);
    await sharp(buf, { density: Math.max(72, Math.min(2400, 72 * scale)) }).png().toFile(path.join(out, f.replace('.svg', '.png')));
  } catch (e) { console.log('fail', f, e.message); }
}
