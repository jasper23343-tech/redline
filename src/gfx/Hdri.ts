import * as THREE from 'three';

/*
 * CPU-side analysis of an equirectangular HDR sky (three's convention: column angle = atan2(z, x),
 * row 0 = zenith). Finds the sun (brightest texel above the horizon), the mean sky luminance (to match
 * the procedural sky's exposure) and keeps a small float copy for haze / fill color lookups.
 */

export interface HdriInfo {
  texture: THREE.DataTexture;
  /** atan2(z, x) of the sun in the texture's own frame */
  sunAzimuth: number;
  sunElevation: number;
  /** solid-angle mean luminance of the upper hemisphere */
  meanLum: number;
  grid: Float32Array; // RGB, GW x GH, row 0 = zenith
}

const GW = 256, GH = 128;

export function analyzeHdri(texture: THREE.DataTexture): HdriInfo {
  const { width: W, height: H } = texture.image;
  const src = texture.image.data as Uint16Array | Float32Array;
  const half = src instanceof Uint16Array;
  const val = half ? (i: number) => THREE.DataUtils.fromHalfFloat(src[i]) : (i: number) => src[i];
  const grid = new Float32Array(GW * GH * 3);
  const fx = W / GW, fy = H / GH;
  let best = -1, bx = 0, by = 0, sumL = 0, sumW = 0;
  for (let y = 0; y < H; y++) {
    const gy = Math.min(GH - 1, Math.floor(y / fy));
    const elev = (0.5 - (y + 0.5) / H) * Math.PI;
    const w = Math.cos(elev);
    for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4;
      const r = val(k), g = val(k + 1), b = val(k + 2);
      const gk = (gy * GW + Math.min(GW - 1, Math.floor(x / fx))) * 3;
      grid[gk] += r; grid[gk + 1] += g; grid[gk + 2] += b;
      if (elev > 0) {
        const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        sumL += l * w; sumW += w;
        if (l > best) { best = l; bx = x; by = y; }
      }
    }
  }
  const inv = 1 / (fx * fy);
  for (let i = 0; i < grid.length; i++) grid[i] *= inv;
  return {
    texture,
    sunAzimuth: ((bx + 0.5) / W - 0.5) * Math.PI * 2,
    sunElevation: (0.5 - (by + 0.5) / H) * Math.PI,
    meanLum: Math.max(1e-4, sumL / Math.max(sumW, 1e-6)),
    grid,
  };
}

/** radiance of the HDRI seen along world direction `dir` when the sky is rotated by `rot` (same as the shader) */
export function sampleHdri(h: HdriInfo, dir: THREE.Vector3, rot: number, out: THREE.Vector3): THREE.Vector3 {
  const c = Math.cos(rot), s = Math.sin(rot);
  const rx = c * dir.x - s * dir.z, rz = s * dir.x + c * dir.z;
  const u = Math.atan2(rz, rx) / (Math.PI * 2) + 0.5;
  const v = 0.5 - Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1)) / Math.PI; // 0 = zenith row
  const fx = u * GW - 0.5, fy = THREE.MathUtils.clamp(v * GH - 0.5, 0, GH - 1);
  const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  const y1 = Math.min(GH - 1, y0 + 1);
  out.set(0, 0, 0);
  const add = (x: number, y: number, w: number) => {
    const k = (y * GW + ((x % GW) + GW) % GW) * 3;
    out.x += h.grid[k] * w; out.y += h.grid[k + 1] * w; out.z += h.grid[k + 2] * w;
  };
  add(x0, y0, (1 - tx) * (1 - ty)); add(x0 + 1, y0, tx * (1 - ty));
  add(x0, y1, (1 - tx) * ty); add(x0 + 1, y1, tx * ty);
  return out;
}
