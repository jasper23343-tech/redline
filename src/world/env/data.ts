import { decodePNG } from './png';

export interface TerrainMeta { x0: number; z0: number; cell: number; nx: number; nz: number; hmin: number; hmax: number }
export interface LandcoverMeta { x0: number; z0: number; cell: number; w: number; h: number }
/** a footprint from tools/buildings.py: class k, eave height h, roof shape r, wall / roof material w / rm, tints c / rc, grandstand facing f */
export interface BuildingRec {
  p: [number, number][]; h: number; k: string | null; r: string | null;
  w?: number; rm?: number; c?: number; rc?: number; f?: [number, number];
}
export interface RoadRec { w: number; p: [number, number][] }

/** Terrain heightfield. `h` is the ground (what heightAt returns); `hd` is the drawn surface incl. far canopy. */
export class Heightfield {
  readonly x0: number; readonly z0: number; readonly cell: number;
  readonly nx: number; readonly nz: number;
  readonly h: Float32Array;
  /** displayed height = ground + far-forest canopy (filled by computeCanopy) */
  readonly hd: Float32Array;
  /** canopy weight 0..1 per grid point */
  readonly canopy: Float32Array;

  constructor(m: TerrainMeta, h: Float32Array) {
    this.x0 = m.x0; this.z0 = m.z0; this.cell = m.cell; this.nx = m.nx; this.nz = m.nz;
    this.h = h;
    this.hd = new Float32Array(h);
    this.canopy = new Float32Array(h.length);
  }

  get width() { return (this.nx - 1) * this.cell; }
  get depth() { return (this.nz - 1) * this.cell; }

  /** bilinear ground height (clamped to the grid) */
  heightAt(x: number, z: number): number {
    return this.bilinear(this.h, x, z);
  }

  bilinear(a: Float32Array, x: number, z: number): number {
    const nx = this.nx, nz = this.nz;
    let gx = (x - this.x0) / this.cell, gz = (z - this.z0) / this.cell;
    gx = gx < 0 ? 0 : gx > nx - 1.0001 ? nx - 1.0001 : gx;
    gz = gz < 0 ? 0 : gz > nz - 1.0001 ? nz - 1.0001 : gz;
    const j = gx | 0, i = gz | 0, fx = gx - j, fz = gz - i;
    const k = i * nx + j;
    const a0 = a[k], a1 = a[k + 1], a2 = a[k + nx], a3 = a[k + nx + 1];
    return a0 + (a1 - a0) * fx + (a2 - a0) * fz + (a0 - a1 - a2 + a3) * fx * fz;
  }

  /**
   * Height of the drawn full-resolution terrain triangles (diagonal from (i, j+1) to (i+1, j)),
   * so ribbons draped on it neither float nor sink.
   */
  surfaceAt(x: number, z: number): number {
    const nx = this.nx, nz = this.nz, a = this.hd;
    let gx = (x - this.x0) / this.cell, gz = (z - this.z0) / this.cell;
    gx = gx < 0 ? 0 : gx > nx - 1.0001 ? nx - 1.0001 : gx;
    gz = gz < 0 ? 0 : gz > nz - 1.0001 ? nz - 1.0001 : gz;
    const j = gx | 0, i = gz | 0, fx = gx - j, fz = gz - i;
    const k = i * nx + j;
    const A = a[k], B = a[k + 1], C = a[k + nx], D = a[k + nx + 1];
    if (fx + fz <= 1) return A + (B - A) * fx + (C - A) * fz;
    return D + (C - D) * (1 - fx) + (B - D) * (1 - fz);
  }

  /** min/max of hd over a cell rectangle (inclusive grid indices) */
  rangeOf(i0: number, j0: number, i1: number, j1: number): [number, number] {
    let lo = Infinity, hi = -Infinity;
    i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(this.nz - 1, i1); j1 = Math.min(this.nx - 1, j1);
    for (let i = i0; i <= i1; i++) {
      const row = i * this.nx;
      for (let j = j0; j <= j1; j++) { const v = this.hd[row + j]; if (v < lo) lo = v; if (v > hi) hi = v; }
    }
    return [lo, hi];
  }
}

/** Landcover raster, RGBA8 decoded without premultiplication. */
export class Landcover {
  readonly x0: number; readonly z0: number; readonly cell: number; readonly w: number; readonly h: number;
  readonly data: Uint8Array;
  constructor(m: LandcoverMeta, data: Uint8Array) {
    this.x0 = m.x0; this.z0 = m.z0; this.cell = m.cell; this.w = m.w; this.h = m.h; this.data = data;
  }
  /** nearest-pixel channel value (0..255); outside the raster returns `fallback` */
  get(x: number, z: number, ch: number, fallback = 0): number {
    const px = Math.floor((x - this.x0) / this.cell), py = Math.floor((z - this.z0) / this.cell);
    if (px < 0 || py < 0 || px >= this.w || py >= this.h) return fallback;
    return this.data[(py * this.w + px) * 4 + ch];
  }
  /** bilinear channel value (0..255), pixel centers at x0 + (px + 0.5) * cell */
  sample(x: number, z: number, ch: number): number {
    let gx = (x - this.x0) / this.cell - 0.5, gz = (z - this.z0) / this.cell - 0.5;
    gx = Math.max(0, Math.min(this.w - 1.0001, gx));
    gz = Math.max(0, Math.min(this.h - 1.0001, gz));
    const j = gx | 0, i = gz | 0, fx = gx - j, fz = gz - i;
    const d = this.data, w4 = this.w * 4, k = (i * this.w + j) * 4 + ch;
    const a0 = d[k], a1 = d[k + 4], a2 = d[k + w4], a3 = d[k + w4 + 4];
    return a0 + (a1 - a0) * fx + (a2 - a0) * fz + (a0 - a1 - a2 + a3) * fx * fz;
  }
  /** meters beyond the circuit barrier (A channel * 2, saturates at 510) */
  distBeyondBarrier(x: number, z: number): number { return this.get(x, z, 3, 255) * 2; }
}

export interface EnvData {
  hf: Heightfield;
  lc: Landcover;
  trees: Float32Array;
  buildings: BuildingRec[];
  roads: RoadRec[];
}

async function fetchOk(url: string): Promise<Response> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
}

export async function loadEnvData(base: string): Promise<EnvData> {
  const [tMeta, tBuf, lMeta, lBuf, trBuf, bJson, rJson] = await Promise.all([
    fetchOk(base + 'terrain.json').then((r) => r.json() as Promise<TerrainMeta>),
    fetchOk(base + 'terrain.bin').then((r) => r.arrayBuffer()),
    fetchOk(base + 'landcover.json').then((r) => r.json() as Promise<LandcoverMeta>),
    fetchOk(base + 'landcover.png').then((r) => r.arrayBuffer()),
    fetchOk(base + 'trees.bin').then((r) => r.arrayBuffer()),
    fetchOk(base + 'buildings.json').then((r) => r.json() as Promise<BuildingRec[]>),
    fetchOk(base + 'roads.json').then((r) => r.json() as Promise<RoadRec[]>),
  ]);
  const h = littleEndianF32(tBuf);
  if (h.length !== tMeta.nx * tMeta.nz) throw new Error(`terrain.bin: ${h.length} samples, expected ${tMeta.nx * tMeta.nz}`);
  const img = await decodePNG(lBuf);
  if (img.width !== lMeta.w || img.height !== lMeta.h) throw new Error('landcover.png size mismatch');
  return {
    hf: new Heightfield(tMeta, h),
    lc: new Landcover(lMeta, img.data),
    trees: littleEndianF32(trBuf),
    buildings: bJson,
    roads: rJson,
  };
}

function littleEndianF32(buf: ArrayBuffer): Float32Array {
  const n = buf.byteLength >> 2;
  const le = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  if (le) return new Float32Array(buf, 0, n);
  const dv = new DataView(buf), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = dv.getFloat32(i * 4, true);
  return out;
}
