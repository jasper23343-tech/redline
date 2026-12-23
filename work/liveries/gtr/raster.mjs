// node raster.mjs in.svg out.png width  -> transparent PNG of an SVG logo at the given width
import sharp from 'sharp';
const [, , inp, out, w] = process.argv;
const meta = await sharp(inp).metadata();
const dens = Math.min(2400, Math.max(72, 72 * Number(w) / (meta.width || 100)));
await sharp(inp, { density: dens }).resize({ width: Number(w) }).png().toFile(out);
console.log(out);
