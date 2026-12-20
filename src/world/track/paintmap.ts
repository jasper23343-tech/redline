/**
 * Ground paint map: one surface class per texel in track (s, t) space, classified from an aerial photo
 * (tools/ortho_classify.py). Optional per circuit: public/data/<id>/paint.json + paint.png.
 *
 * Layout (paint.json): ds m along the lap, de m across, t from -E to +E (t > 0 = right of travel), the columns
 * cut into segCols-wide segments stacked vertically in the PNG (8-bit grey, one class per texel).
 *   col = floor(wrap(s) / ds), row = round((t + E) / de), seg = floor(col / segCols)
 *   x = col - seg * segCols, y = seg * rows + row
 */

export const PAINT_UNKNOWN = 0, PAINT_ASPHALT = 1, PAINT_GRASS = 2, PAINT_GRAVEL = 3, PAINT_GREEN = 4,
  PAINT_RED = 5, PAINT_YELLOW = 6, PAINT_WHITE = 7, PAINT_DARK = 8;

/** classes the paint overlay draws (everything else shows the verge grass underneath) */
export const paintDrawn = (c: number) => c === PAINT_ASPHALT || (c >= PAINT_GRAVEL && c <= PAINT_WHITE);
/** classes that drive as asphalt */
export const paintPaved = (c: number) => c === PAINT_ASPHALT || (c >= PAINT_GREEN && c <= PAINT_WHITE);

export interface PaintMeta { ds: number; de: number; E: number; rows: number; cols: number; segCols: number; classes?: string[] }

export class PaintMap {
  readonly segs: number;
  constructor(readonly meta: PaintMeta, readonly width: number, readonly height: number, readonly data: Uint8Array) {
    this.segs = Math.ceil(meta.cols / meta.segCols);
  }
  /** texel index of (col, row), or -1 outside the map */
  index(col: number, row: number): number {
    const M = this.meta;
    col = ((col % M.cols) + M.cols) % M.cols;
    if (row < 0 || row >= M.rows) return -1;
    const seg = Math.floor(col / M.segCols);
    return (seg * M.rows + row) * this.width + (col - seg * M.segCols);
  }
  /** class at wrapped s (0..length) and t */
  at(s: number, t: number): number {
    const M = this.meta;
    const i = this.index(Math.floor(s / M.ds), Math.round((t + M.E) / M.de));
    return i < 0 ? PAINT_UNKNOWN : this.data[i];
  }
}

// ------------------------------------------------------------------ PNG (8-bit greyscale, non-interlaced)

export type Inflate = (zlib: Uint8Array) => Promise<Uint8Array> | Uint8Array;

/** browser inflate (zlib stream) */
export async function inflateStream(z: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate');
  const out = new Response(new Blob([z as BlobPart]).stream().pipeThrough(ds));
  return new Uint8Array(await out.arrayBuffer());
}

/** decode an 8-bit greyscale PNG exactly (no colour management): width, height, one byte per texel */
export async function decodeGreyPNG(png: Uint8Array, inflate: Inflate): Promise<{ width: number; height: number; data: Uint8Array }> {
  const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
  if (dv.getUint32(0) !== 0x89504e47) throw new Error('paint.png: not a PNG');
  let p = 8, width = 0, height = 0;
  const idat: Uint8Array[] = [];
  while (p < png.length) {
    const len = dv.getUint32(p);
    const type = String.fromCharCode(png[p + 4], png[p + 5], png[p + 6], png[p + 7]);
    if (type === 'IHDR') {
      width = dv.getUint32(p + 8); height = dv.getUint32(p + 12);
      const depth = png[p + 16], ctype = png[p + 17], inter = png[p + 20];
      if (depth !== 8 || ctype !== 0 || inter !== 0) throw new Error('paint.png: need 8-bit grey, non-interlaced');
    } else if (type === 'IDAT') idat.push(png.subarray(p + 8, p + 8 + len));
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  const z = new Uint8Array(idat.reduce((a, b) => a + b.length, 0));
  let o = 0;
  for (const b of idat) { z.set(b, o); o += b.length; }
  const raw = await inflate(z);
  const data = new Uint8Array(width * height);
  const stride = width + 1;
  for (let y = 0; y < height; y++) {
    const f = raw[y * stride], src = y * stride + 1, dst = y * width, prev = dst - width;
    for (let x = 0; x < width; x++) {
      const r = raw[src + x];
      const a = x > 0 ? data[dst + x - 1] : 0;
      const b = y > 0 ? data[prev + x] : 0;
      const c = x > 0 && y > 0 ? data[prev + x - 1] : 0;
      let v: number;
      switch (f) {
        case 0: v = r; break;
        case 1: v = r + a; break;
        case 2: v = r + b; break;
        case 3: v = r + ((a + b) >> 1); break;
        default: {
          const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c);
          v = r + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
        }
      }
      data[dst + x] = v & 255;
    }
  }
  return { width, height, data };
}

/** fetch + decode a circuit's paint map; null when the circuit has none */
export async function loadPaintMap(base: string, inflate: Inflate = inflateStream): Promise<PaintMap | null> {
  const [jr, pr] = await Promise.all([fetch(base + 'paint.json'), fetch(base + 'paint.png')]);
  // a static server may answer a missing file with index.html: check the type, not only the status
  if (!jr.ok || !pr.ok || !(jr.headers.get('content-type') ?? '').includes('json')
    || !(pr.headers.get('content-type') ?? '').includes('png')) return null;
  const meta = await jr.json() as PaintMeta;
  const img = await decodeGreyPNG(new Uint8Array(await pr.arrayBuffer()), inflate);
  return new PaintMap(meta, img.width, img.height, img.data);
}

// ------------------------------------------------------------------ cleanup

/**
 * Tidy the classified photo where it would read wrong on the ground, in place:
 * - lone texels (no equal neighbour of 8) take their neighbours' majority class;
 * - per column (across the track): shade / unknown runs up to 4 m inside paved / painted / gravel ground take the
 *   inner neighbour's class (armco and tree shadows on the run-off); wide white areas are gravel (pale stone reads
 *   white in the photo); thin gravel / white fringes along the asphalt edge (the anti-aliased edge line) and thin
 *   gravel slivers anywhere join their outer neighbour.
 * halfWidth(s) locates the asphalt edge in each column.
 */
export function cleanPaintMap(map: PaintMap, halfWidth: (s: number) => number) {
  const M = map.meta, W = map.width, H = map.height, d = map.data;
  // ---- lone texels (8-neighbourhood, within the image; segment seams are rare enough to ignore)
  const src = d.slice();
  const cnt = new Uint8Array(16);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, c = src[i];
      if (src[i - 1] === c || src[i + 1] === c || src[i - W] === c || src[i + W] === c
        || src[i - W - 1] === c || src[i - W + 1] === c || src[i + W - 1] === c || src[i + W + 1] === c) continue;
      cnt.fill(0);
      let best = c, bn = 0;
      for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) {
        const q = src[j] & 15;
        if (++cnt[q] > bn) { bn = cnt[q]; best = q; }
      }
      d[i] = best;
    }
  }
  // ---- column runs
  const R = M.rows, mid = Math.round(M.E / M.de);
  const col = new Uint8Array(R);
  const rs: number[] = [], re: number[] = [], rc: number[] = [];
  const paintedOrGravel = (c: number) => c === PAINT_ASPHALT || (c >= PAINT_GRAVEL && c <= PAINT_WHITE);
  for (let cI = 0; cI < M.cols; cI++) {
    const base = map.index(cI, 0);
    for (let r = 0; r < R; r++) col[r] = d[base + r * W];
    const hwR = halfWidth((cI + 0.5) * M.ds) / M.de; // asphalt edge, in rows from the centre
    for (const side of [-1, 1]) {
      // runs from the centre outward on this side
      rs.length = re.length = rc.length = 0;
      for (let k = 0; k <= mid; k++) {
        const r = mid + side * k;
        if (r < 0 || r >= R) break;
        if (rc.length && rc[rc.length - 1] === col[r]) re[re.length - 1] = k;
        else { rs.push(k); re.push(k); rc.push(col[r]); }
      }
      const nRun = rc.length;
      const len = (q: number) => re[q] - rs[q] + 1;
      for (let pass = 0; pass < 2; pass++) {
        for (let q = 0; q < nRun; q++) {
          const c = rc[q], L = len(q);
          const inner = q > 0 ? rc[q - 1] : -1, outer = q + 1 < nRun ? rc[q + 1] : -1;
          const nearEdge = Math.abs(rs[q] - hwR) <= 2.5;
          let to = c;
          if ((c === PAINT_DARK || c === PAINT_UNKNOWN) && L <= 16 && rs[q] > hwR) {
            if (paintedOrGravel(inner)) to = inner;
            else if (paintedOrGravel(outer) && L <= 6) to = outer;
          } else if (c === PAINT_WHITE && rs[q] > hwR && (L >= 12 || (L >= 5 && (inner === PAINT_GRAVEL || outer === PAINT_GRAVEL)))) {
            to = PAINT_GRAVEL;
          } else if ((c === PAINT_WHITE || c === PAINT_GRAVEL) && L <= 2 && nearEdge && outer >= 0) {
            to = outer === PAINT_WHITE || outer === PAINT_GRAVEL ? (q + 2 < nRun ? rc[q + 2] : outer) : outer;
          } else if (c === PAINT_GRAVEL && L <= 1 && inner >= 0 && outer >= 0) {
            to = len(q + 1) >= len(q - 1) ? outer : inner;
          }
          rc[q] = to;
        }
      }
      for (let q = 0; q < nRun; q++) {
        for (let k = rs[q]; k <= re[q]; k++) {
          const r = mid + side * k;
          if (k === 0 && side > 0) continue; // the centre row belongs to the left pass
          d[base + r * W] = rc[q];
        }
      }
    }
  }
}
