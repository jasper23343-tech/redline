// node: decode + clean the paint map like the game does and dump the cleaned bytes (for previews)
import fs from 'node:fs';
import zlib from 'node:zlib';
import { TrackData } from '../../../src/world/TrackData.ts';
import { decodeGreyPNG, PaintMap } from '../../../src/world/track/paintmap.ts';
const id = process.env.TRACK || 'spa';
const T = new TrackData(JSON.parse(fs.readFileSync(`public/data/${id}/track.json`, 'utf8')));
const meta = JSON.parse(fs.readFileSync(`public/data/${id}/paint.json`, 'utf8'));
const img = await decodeGreyPNG(new Uint8Array(fs.readFileSync(`public/data/${id}/paint.png`)), (z) => zlib.inflateSync(z));
const raw = img.data.slice();
const t0 = performance.now();
T.setPaint(new PaintMap(meta, img.width, img.height, img.data));
console.log('clean ms', (performance.now() - t0).toFixed(1), img.width, img.height);
fs.writeFileSync(process.argv[2] + '/paint-raw.bin', raw);
fs.writeFileSync(process.argv[2] + '/paint-clean.bin', T.paint.data);
let diff = 0; for (let i = 0; i < raw.length; i++) if (raw[i] !== T.paint.data[i]) diff++;
console.log('changed texels', diff);
