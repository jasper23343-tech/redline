// Renders the downloaded SVG logos to big PNGs in art/ (run from the repo root so 'sharp' resolves).
import sharp from 'sharp';
import path from 'node:path';
const dir = path.resolve(import.meta.dirname);
const jobs = [['zurich.svg', 2000], ['dpost.svg', 3000], ['dunlop2.svg', 2400], ['falken.svg', 2400], ['adac2.svg', 600]];
for (const [f, w] of jobs) {
  await sharp(path.join(dir, 'logos', f), { density: 600 }).resize({ width: w }).png().toFile(path.join(dir, 'art', f.replace('.svg', '.png')));
  console.log('rendered', f);
}
