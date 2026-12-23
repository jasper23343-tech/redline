// Builds a painted livery for the game from its 4096x4096 source.
//   node tools/livery/build.mjs <key>
// source: work/liveries/<key>/livery.svg (preferred) or livery.png
// writes: public/liveries/<key>.webp (4096), public/liveries/<key>-2k.webp, and
//         work/liveries/<key>/check.png (2048, the car's template outlines over the livery)
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CAR = { classic: 'bentley' };
const key = process.argv[2];
if (!key) { console.error('usage: node tools/livery/build.mjs <key>'); process.exit(2); }
const root = path.resolve(import.meta.dirname, '../..');
const dir = path.join(root, 'work/liveries', key);
const svg = path.join(dir, 'livery.svg'), pngSrc = path.join(dir, 'livery.png');
const src = fs.existsSync(svg) ? svg : pngSrc;
if (!fs.existsSync(src)) { console.error('no livery.svg or livery.png in ' + dir); process.exit(1); }
sharp.cache(false);
const img = fs.existsSync(svg) ? sharp(svg, { density: 72, limitInputPixels: false, unlimited: true }) : sharp(src, { limitInputPixels: false });
const raw = path.join(dir, '.build-raw.png'), bled = path.join(dir, '.build-bled.png');
await img.resize(4096, 4096, { fit: 'fill' }).flatten({ background: '#808080' }).removeAlpha().png().toFile(raw);
// paint outside the silhouette takes the nearest car pixel's colour (no background at the edges)
const mask = path.join(root, 'work/liveries/templates', CAR[key] ?? key, 'mask.png');
execFileSync('python', ['-I', path.join(import.meta.dirname, 'bleed.py'), raw, mask, bled], { stdio: 'inherit' });
const full = fs.readFileSync(bled);
fs.rmSync(raw); fs.rmSync(bled);
fs.mkdirSync(path.join(root, 'public/liveries'), { recursive: true });
await sharp(full).webp({ quality: 90, effort: 5 }).toFile(path.join(root, 'public/liveries', key + '.webp'));
const half = await sharp(full).resize(2048, 2048, { kernel: 'lanczos3' }).png().toBuffer();
await sharp(half).webp({ quality: 88, effort: 5 }).toFile(path.join(root, 'public/liveries', key + '-2k.webp'));
const lines = path.join(root, 'work/liveries/templates', CAR[key] ?? key, 'lines.png');
let check = sharp(half);
if (fs.existsSync(lines)) check = check.composite([{ input: await sharp(lines).resize(2048, 2048).ensureAlpha(0.55).toBuffer(), blend: 'over' }]);
await check.png().toFile(path.join(dir, 'check.png'));
const kb = (f) => Math.round(fs.statSync(path.join(root, 'public/liveries', f)).size / 1024);
console.log(`built public/liveries/${key}.webp (${kb(key + '.webp')} KB), ${key}-2k.webp (${kb(key + '-2k.webp')} KB), work/liveries/${key}/check.png`);
