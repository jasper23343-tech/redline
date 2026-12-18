/**
 * Minimal PNG decoder (8-bit gray / gray+alpha / RGB / RGBA, non-interlaced) -> RGBA8.
 * The landcover raster stores data in its alpha channel, so it must never pass through a 2D canvas
 * (premultiplication would destroy RGB wherever alpha is small). Inflate uses DecompressionStream.
 */
export interface DecodedImage { width: number; height: number; data: Uint8Array }

export async function decodePNG(buf: ArrayBuffer): Promise<DecodedImage> {
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) if (u8[i] !== sig[i]) throw new Error('landcover: not a PNG');
  let off = 8;
  let width = 0, height = 0, depth = 0, colorType = 0, interlace = 0;
  const parts: Uint8Array[] = [];
  let total = 0;
  while (off + 8 <= u8.length) {
    const len = dv.getUint32(off);
    const type = String.fromCharCode(u8[off + 4], u8[off + 5], u8[off + 6], u8[off + 7]);
    const body = u8.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = dv.getUint32(off + 8); height = dv.getUint32(off + 12);
      depth = u8[off + 16]; colorType = u8[off + 17]; interlace = u8[off + 20];
    } else if (type === 'IDAT') {
      parts.push(body); total += len;
    } else if (type === 'IEND') break;
    off += 12 + len;
  }
  const channels = ({ 0: 1, 2: 3, 4: 2, 6: 4 } as Record<number, number>)[colorType];
  if (depth !== 8 || interlace !== 0 || !channels) throw new Error(`landcover: unsupported PNG (depth ${depth}, type ${colorType}, interlace ${interlace})`);

  const z = new Uint8Array(new ArrayBuffer(total));
  let p = 0;
  for (const part of parts) { z.set(part, p); p += part.length; }
  const stream = new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'));
  const raw = new Uint8Array(await new Response(stream).arrayBuffer());

  const bpp = channels, stride = width * bpp;
  const img = new Uint8Array(height * stride);
  let r = 0;
  for (let y = 0; y < height; y++) {
    const ft = raw[r++];
    const row = y * stride, prev = row - stride;
    switch (ft) {
      case 0: for (let i = 0; i < stride; i++) img[row + i] = raw[r + i]; break;
      case 1:
        for (let i = 0; i < stride; i++) img[row + i] = (raw[r + i] + (i >= bpp ? img[row + i - bpp] : 0)) & 255;
        break;
      case 2:
        for (let i = 0; i < stride; i++) img[row + i] = (raw[r + i] + (y > 0 ? img[prev + i] : 0)) & 255;
        break;
      case 3:
        for (let i = 0; i < stride; i++) {
          const a = i >= bpp ? img[row + i - bpp] : 0, b = y > 0 ? img[prev + i] : 0;
          img[row + i] = (raw[r + i] + ((a + b) >> 1)) & 255;
        }
        break;
      case 4:
        for (let i = 0; i < stride; i++) {
          const a = i >= bpp ? img[row + i - bpp] : 0;
          const b = y > 0 ? img[prev + i] : 0;
          const c = i >= bpp && y > 0 ? img[prev + i - bpp] : 0;
          const pp = a + b - c;
          const pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c);
          img[row + i] = (raw[r + i] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
        }
        break;
      default: throw new Error('landcover: bad PNG filter ' + ft);
    }
    r += stride;
  }
  if (channels === 4) return { width, height, data: img };
  const out = new Uint8Array(width * height * 4);
  for (let i = 0, n = width * height; i < n; i++) {
    const s = i * channels, d = i * 4;
    if (channels === 3) { out[d] = img[s]; out[d + 1] = img[s + 1]; out[d + 2] = img[s + 2]; out[d + 3] = 255; }
    else if (channels === 1) { out[d] = out[d + 1] = out[d + 2] = img[s]; out[d + 3] = 255; }
    else { out[d] = out[d + 1] = out[d + 2] = img[s]; out[d + 3] = img[s + 1]; }
  }
  return { width, height, data: out };
}
