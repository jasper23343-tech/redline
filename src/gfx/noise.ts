import * as THREE from 'three';

/**
 * Shared tileable noise texture (256², RGBA8, repeat-wrapped, mipmapped) used by the terrain,
 * the canopy, the sky clouds and the trees. Sampling a texture is far cheaper than ALU noise.
 *   R  = 5-octave value-noise fbm (0..1)
 *   G,B = d(R)/dx, d(R)/dy remapped to 0..1 (0.5 = flat) for cheap bump mapping
 *   A  = an independent, finer fbm
 */
let cached: THREE.DataTexture | null = null;

export function getNoiseTexture(anisotropy = 8): THREE.DataTexture {
  if (cached) return cached;
  const N = 256;
  const r = fbm(N, [4, 8, 16, 32, 64], [0.5, 0.25, 0.13, 0.07, 0.04], 1);
  const a = fbm(N, [8, 16, 32, 64, 128], [0.4, 0.27, 0.16, 0.1, 0.07], 7);
  normalize(r); normalize(a);
  const data = new Uint8Array(N * N * 4);
  let gmax = 1e-6;
  const gx = new Float32Array(N * N), gy = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const dx = r[y * N + ((x + 1) & (N - 1))] - r[y * N + ((x - 1) & (N - 1))];
      const dy = r[((y + 1) & (N - 1)) * N + x] - r[((y - 1) & (N - 1)) * N + x];
      gx[i] = dx; gy[i] = dy;
      gmax = Math.max(gmax, Math.abs(dx), Math.abs(dy));
    }
  }
  const gs = 0.5 / (gmax * 0.6);
  for (let i = 0; i < N * N; i++) {
    data[i * 4] = Math.round(r[i] * 255);
    data[i * 4 + 1] = clamp255(128 + gx[i] * gs * 255);
    data[i * 4 + 2] = clamp255(128 + gy[i] * gs * 255);
    data[i * 4 + 3] = Math.round(a[i] * 255);
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  cached = tex;
  return tex;
}

function clamp255(v: number) { return Math.max(0, Math.min(255, Math.round(v))); }

function normalize(a: Float32Array) {
  let lo = Infinity, hi = -Infinity;
  for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const s = 1 / (hi - lo || 1);
  for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) * s;
}

/** periodic value-noise fbm: each octave has `periods[k]` lattice cells across the texture */
function fbm(N: number, periods: number[], amps: number[], seed: number): Float32Array {
  const out = new Float32Array(N * N);
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let k = 0; k < periods.length; k++) {
    const P = periods[k];
    const lat = new Float32Array(P * P);
    for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    const cell = N / P;
    for (let y = 0; y < N; y++) {
      const fy = y / cell, iy = Math.floor(fy), ty = smooth(fy - iy);
      const y0 = (iy % P) * P, y1 = ((iy + 1) % P) * P;
      for (let x = 0; x < N; x++) {
        const fx = x / cell, ix = Math.floor(fx), tx = smooth(fx - ix);
        const x0 = ix % P, x1 = (ix + 1) % P;
        const a = lat[y0 + x0], b = lat[y0 + x1], c = lat[y1 + x0], d = lat[y1 + x1];
        out[y * N + x] += amps[k] * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
      }
    }
  }
  return out;
}

function smooth(t: number) { return t * t * t * (t * (t * 6 - 15) + 10); }

/** small deterministic hash-based value noise for CPU-side placement (period-free) */
export function valueNoise2(x: number, z: number, seed = 0): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const tx = fx * fx * (3 - 2 * fx), tz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
}

export function hash2(x: number, z: number, seed = 0): number {
  let h = (x * 374761393 + z * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** mulberry32 PRNG */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
