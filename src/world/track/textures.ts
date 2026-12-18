import * as THREE from 'three';
import { configureTexture, rng } from './util';

/**
 * All trackside textures are generated here at load time (no downloads).
 *   detail    1 m tile, 512 px:  R aggregate albedo, G roughness, B cavity, A height     (linear data)
 *   detailN   1 m tile normal map of the aggregate
 *   macro     tileable fBm, 4 independent channels (sampled at 64 m / 8 m / 16 m)      (linear data)
 *   macroN    normal map of macro.r, used at 8 m: long asphalt undulation -> sheen breakup
 *   grass     verge ground detail, 2 m tile: R blade luminance, G dryness, B soil gaps
 *   chainLink catch-fence wire mesh with alpha, 0.2 m tile
 *   grassAtlas 4x2 cells of grass tufts (0-3) and wildflowers (4-7), dilated, alpha
 *   graffiti  4x2 cells of fan graffiti, dilated, alpha
 */
export interface TrackTextures {
  detail: THREE.DataTexture;
  detailN: THREE.DataTexture;
  macro: THREE.DataTexture;
  macroN: THREE.DataTexture;
  grass: THREE.DataTexture;
  chainLink: THREE.DataTexture;
  grassAtlas: THREE.DataTexture;
  graffiti: THREE.DataTexture;
}

export const GRAFFITI_COLS = 2, GRAFFITI_ROWS = 4;

function dataTex(data: Uint8Array, w: number, h: number) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.flipY = false;
  return t;
}

// ---------------------------------------------------------------- noise helpers

/** tileable value noise, `period` lattice cells across the texture */
function tileNoise(size: number, period: number, r: () => number): Float32Array {
  const lat = new Float32Array(period * period);
  for (let i = 0; i < lat.length; i++) lat[i] = r();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * period, iy = Math.floor(fy), ty = fy - iy;
    const sy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
    const y0 = iy % period, y1 = (iy + 1) % period;
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * period, ix = Math.floor(fx), tx = fx - ix;
      const sx = tx * tx * tx * (tx * (tx * 6 - 15) + 10);
      const x0 = ix % period, x1 = (ix + 1) % period;
      const a = lat[y0 * period + x0], b = lat[y0 * period + x1];
      const c = lat[y1 * period + x0], d = lat[y1 * period + x1];
      out[y * size + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    }
  }
  return out;
}

function fbm(size: number, basePeriod: number, octaves: number, seed: number, gain = 0.5): Float32Array {
  const r = rng(seed);
  const out = new Float32Array(size * size);
  let amp = 1, period = basePeriod;
  for (let o = 0; o < octaves && period <= size; o++) {
    const n = tileNoise(size, period, r);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    amp *= gain; period *= 2;
  }
  return normalize(out);
}

function normalize(a: Float32Array): Float32Array {
  // stretch to 0..1 using the 1st / 99th percentiles (keeps contrast consistent between channels)
  const sorted = Float32Array.from(a).sort();
  const lo = sorted[Math.floor(sorted.length * 0.01)], hi = sorted[Math.floor(sorted.length * 0.99)];
  const k = 1 / Math.max(1e-6, hi - lo);
  for (let i = 0; i < a.length; i++) a[i] = Math.min(1, Math.max(0, (a[i] - lo) * k));
  return a;
}

function boxBlurWrap(src: Float32Array, size: number, radius: number): Float32Array {
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
  const w = radius * 2 + 1;
  for (let y = 0; y < size; y++) {
    let acc = 0;
    for (let k = -radius; k <= radius; k++) acc += src[y * size + ((k + size) % size)];
    for (let x = 0; x < size; x++) {
      tmp[y * size + x] = acc / w;
      acc += src[y * size + ((x + radius + 1) % size)] - src[y * size + ((x - radius + size) % size)];
    }
  }
  for (let x = 0; x < size; x++) {
    let acc = 0;
    for (let k = -radius; k <= radius; k++) acc += tmp[((k + size) % size) * size + x];
    for (let y = 0; y < size; y++) {
      out[y * size + x] = acc / w;
      acc += tmp[((y + radius + 1) % size) * size + x] - tmp[((y - radius + size) % size) * size + x];
    }
  }
  return out;
}

/** tangent-space normal map from a tileable height field. `slope` scales the gradient. */
function normalMapFrom(h: Float32Array, size: number, slope: number): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const yu = ((y + 1) % size) * size, yd = ((y - 1 + size) % size) * size;
    for (let x = 0; x < size; x++) {
      const xr = (x + 1) % size, xl = (x - 1 + size) % size;
      const dx = (h[y * size + xr] - h[y * size + xl]) * slope;
      const dy = (h[yu + x] - h[yd + x]) * slope;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      out[i] = Math.round((-dx / l * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round((-dy / l * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255);
      out[i + 3] = 255;
    }
  }
  return out;
}

// ---------------------------------------------------------------- asphalt aggregate

function makeAsphalt(): { detail: Uint8Array; normal: Uint8Array; size: number } {
  const N = 512; // 1 m tile -> ~2 mm per texel
  const h = new Float32Array(N * N), alb = new Float32Array(N * N), rough = new Float32Array(N * N);
  const fine = fbm(N, 32, 4, 101);
  const grit = fbm(N, 128, 2, 202);
  for (let i = 0; i < N * N; i++) {
    h[i] = fine[i] * 0.18 + grit[i] * 0.08;
    alb[i] = 0.24 + fine[i] * 0.07 + grit[i] * 0.05;
    rough[i] = 0.88 + grit[i] * 0.1;
  }
  const r = rng(77);
  const STONES = 24000;
  for (let k = 0; k < STONES; k++) {
    const cx = r() * N, cy = r() * N;
    const rad = 0.8 + Math.pow(r(), 2.4) * 3.8;
    const el = 0.55 + r() * 0.45, ang = r() * Math.PI;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const top = 0.5 + r() * 0.5;
    const q = r();
    const tone = q < 0.1 ? 0.72 + r() * 0.22 : q < 0.32 ? 0.52 + r() * 0.16 : 0.33 + r() * 0.17;
    const sr = 0.42 + r() * 0.26;
    const R = Math.ceil(rad + 1);
    for (let oy = -R; oy <= R; oy++) {
      for (let ox = -R; ox <= R; ox++) {
        const px = Math.floor(cx) + ox, py = Math.floor(cy) + oy;
        const dx = px + 0.5 - cx, dy = py + 0.5 - cy;
        const lx = dx * ca + dy * sa, ly = (-dx * sa + dy * ca) / el;
        const d2 = (lx * lx + ly * ly) / (rad * rad);
        if (d2 >= 1) continue;
        const dome = Math.sqrt(1 - d2);
        const hh = 0.25 + top * dome;
        const i = (((py % N) + N) % N) * N + (((px % N) + N) % N);
        if (hh > h[i]) {
          h[i] = hh;
          alb[i] = tone * (0.82 + 0.18 * dome);
          rough[i] = sr + (1 - dome) * 0.15;
        }
      }
    }
  }
  const blur = boxBlurWrap(h, N, 3);
  const detail = new Uint8Array(N * N * 4);
  let hmax = 0; for (let i = 0; i < N * N; i++) hmax = Math.max(hmax, h[i]);
  for (let i = 0; i < N * N; i++) {
    const cav = Math.min(1, Math.max(0, 0.6 + (h[i] - blur[i]) * 2.2));
    detail[i * 4] = Math.round(Math.min(1, alb[i]) * 255);
    detail[i * 4 + 1] = Math.round(Math.min(1, rough[i]) * 255);
    detail[i * 4 + 2] = Math.round(cav * 255);
    detail[i * 4 + 3] = Math.round((h[i] / hmax) * 255);
  }
  return { detail, normal: normalMapFrom(h, N, 1.6), size: N };
}

// ---------------------------------------------------------------- macro noise

function makeMacro(): { macro: Uint8Array; normal: Uint8Array; size: number } {
  const N = 256;
  const r = fbm(N, 4, 6, 11, 0.55);
  const g = fbm(N, 8, 5, 12);
  const b = fbm(N, 6, 4, 13, 0.45);
  const a = fbm(N, 16, 3, 14);
  const out = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    out[i * 4] = Math.round(r[i] * 255);
    out[i * 4 + 1] = Math.round(g[i] * 255);
    out[i * 4 + 2] = Math.round(b[i] * 255);
    out[i * 4 + 3] = Math.round(a[i] * 255);
  }
  // undulation normal: macro.r over an 8 m tile; bumps of a few mm per meter
  const und = fbm(N, 8, 5, 15, 0.5);
  return { macro: out, normal: normalMapFrom(und, N, 1.2), size: N };
}

// ---------------------------------------------------------------- verge ground

function makeGrassGround(): { data: Uint8Array; size: number } {
  const N = 256; // 2 m tile -> ~8 mm per texel
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  g.fillStyle = 'rgb(110,110,110)';
  g.fillRect(0, 0, N, N);
  const r = rng(303);
  g.lineCap = 'round';
  for (let k = 0; k < 9000; k++) {
    const x = r() * N, y = r() * N;
    const len = 3 + r() * 11, ang = r() * Math.PI * 2;
    const l = Math.round(40 + r() * 200);
    g.strokeStyle = `rgb(${l},${l},${l})`;
    g.lineWidth = 0.8 + r() * 1.6;
    const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      if (x + ox + Math.abs(dx) < -2 || x + ox - Math.abs(dx) > N + 2) continue;
      if (y + oy + Math.abs(dy) < -2 || y + oy - Math.abs(dy) > N + 2) continue;
      g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + dx, y + oy + dy); g.stroke();
    }
  }
  const img = g.getImageData(0, 0, N, N).data;
  const dry = fbm(N, 4, 4, 304);
  const gaps = fbm(N, 16, 3, 305);
  const out = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    out[i * 4] = img[i * 4];
    out[i * 4 + 1] = Math.round(dry[i] * 255);
    out[i * 4 + 2] = Math.round(Math.min(1, Math.max(0, (gaps[i] - 0.62) * 4)) * 255);
    out[i * 4 + 3] = 255;
  }
  return { data: out, size: N };
}

// ---------------------------------------------------------------- chain link

function makeChainLink(): { data: Uint8Array; size: number } {
  const N = 128; // 0.2 m tile, 4 diamonds across
  const cell = N / 4;
  const out = new Uint8Array(N * N * 4);
  const half = 1.15; // wire half-thickness in texels (~3.5 mm wire)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = (((x + y) % cell) + cell) % cell, v = (((x - y) % cell) + cell) % cell;
      const du = Math.min(u, cell - u) / Math.SQRT2, dv = Math.min(v, cell - v) / Math.SQRT2;
      const d = Math.min(du, dv);
      const a = Math.min(1, Math.max(0, half + 0.5 - d));
      // the wire nearer the viewer at crossings is a touch brighter (weave hint)
      const shade = du < dv ? 205 : 180;
      const i = (y * N + x) * 4;
      out[i] = shade; out[i + 1] = shade + 3; out[i + 2] = shade + 6;
      out[i + 3] = Math.round(a * 255);
    }
  }
  return { data: out, size: N };
}

// ---------------------------------------------------------------- canvas -> dilated, GL-oriented data

/**
 * Copy a canvas into RGBA bytes with rows flipped (row 0 = bottom, so v=1 is the top of the drawing) and
 * the RGB of transparent texels filled from their neighbours, so mipmaps do not get dark fringes.
 */
function canvasToDilated(cv: HTMLCanvasElement, passes = 6): Uint8Array {
  const W = cv.width, H = cv.height;
  const src = cv.getContext('2d')!.getImageData(0, 0, W, H).data;
  const out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const sy = H - 1 - y;
    out.set(src.subarray(sy * W * 4, (sy + 1) * W * 4), y * W * 4);
  }
  const known = new Uint8Array(W * H);
  let ar = 0, ag = 0, ab = 0, an = 0;
  for (let i = 0; i < W * H; i++) {
    if (out[i * 4 + 3] > 8) { known[i] = 1; ar += out[i * 4]; ag += out[i * 4 + 1]; ab += out[i * 4 + 2]; an++; }
  }
  const next = known.slice();
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (known[i]) continue;
        let r = 0, g = 0, b = 0, n = 0, j = 0;
        if (x + 1 < W && known[j = i + 1]) { r += out[j * 4]; g += out[j * 4 + 1]; b += out[j * 4 + 2]; n++; }
        if (x > 0 && known[j = i - 1]) { r += out[j * 4]; g += out[j * 4 + 1]; b += out[j * 4 + 2]; n++; }
        if (y + 1 < H && known[j = i + W]) { r += out[j * 4]; g += out[j * 4 + 1]; b += out[j * 4 + 2]; n++; }
        if (y > 0 && known[j = i - W]) { r += out[j * 4]; g += out[j * 4 + 1]; b += out[j * 4 + 2]; n++; }
        if (n) { out[i * 4] = r / n; out[i * 4 + 1] = g / n; out[i * 4 + 2] = b / n; next[i] = 1; }
      }
    }
    known.set(next);
  }
  // everything further than `passes` texels from paint gets the mean paint color (only seen in deep mips)
  if (an) {
    ar /= an; ag /= an; ab /= an;
    for (let i = 0; i < W * H; i++) if (!known[i]) { out[i * 4] = ar; out[i * 4 + 1] = ag; out[i * 4 + 2] = ab; }
  }
  return out;
}

// ---------------------------------------------------------------- grass tufts + wildflowers

function makeGrassAtlas(): { data: Uint8Array; w: number; h: number } {
  const C = 256, W = C * 4, H = C * 2;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const r = rng(909);
  const blade = (x0: number, y0: number, len: number, lean: number, w: number, color: string) => {
    const tipX = x0 + lean * len, tipY = y0 - len;
    const cx = x0 + lean * len * 0.35, cy = y0 - len * 0.6;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x0 - w, y0);
    g.quadraticCurveTo(cx - w * 0.5, cy, tipX, tipY);
    g.quadraticCurveTo(cx + w * 0.5, cy, x0 + w, y0);
    g.closePath();
    g.fill();
  };
  const green = (dry: number, light: number) => {
    const h = 78 + (1 - dry) * 18 - dry * 30, s = 38 + (1 - dry) * 18, l = 22 + light * 26 + dry * 12;
    return `hsl(${h.toFixed(0)},${s.toFixed(0)}%,${l.toFixed(0)}%)`;
  };
  for (let cell = 0; cell < 8; cell++) {
    const ox = (cell % 4) * C, oy = Math.floor(cell / 4) * C;
    g.save();
    g.beginPath(); g.rect(ox + 2, oy + 2, C - 4, C - 4); g.clip();
    const flower = cell >= 4;
    const blades = flower ? 26 : 46 + cell * 8;
    const dryBias = cell === 3 ? 0.55 : cell === 2 ? 0.25 : 0.08;
    // back blades darker, front lighter
    for (let k = 0; k < blades; k++) {
      const f = k / blades;
      const x0 = ox + C * 0.5 + (r() - 0.5) * C * (flower ? 0.4 : 0.55);
      const len = C * (0.35 + r() * 0.55) * (flower ? 0.8 : 1);
      const lean = (r() - 0.5) * 0.9;
      const dry = Math.min(1, dryBias + r() * 0.35 * (r() < 0.2 ? 2 : 1));
      blade(x0, oy + C - 2, len, lean, 1.6 + r() * 2.6, green(dry, 0.25 + f * 0.6 + r() * 0.15));
    }
    if (flower) {
      const kind = cell - 4; // 0 daisy, 1 buttercup, 2 knapweed/clover, 3 chicory
      const heads = 3 + Math.floor(r() * 4);
      for (let k = 0; k < heads; k++) {
        const x0 = ox + C * 0.5 + (r() - 0.5) * C * 0.6, h = C * (0.45 + r() * 0.45);
        const hx = x0 + (r() - 0.5) * 20, hy = oy + C - h;
        g.strokeStyle = green(0.1, 0.35); g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(x0, oy + C - 2); g.quadraticCurveTo(x0, hy + h * 0.4, hx, hy); g.stroke();
        const rad = 9 + r() * 8;
        if (kind === 0 || kind === 3) {
          const petal = kind === 0 ? '#f4f1ea' : '#8fa8e8';
          g.fillStyle = petal;
          const n = kind === 0 ? 12 : 9;
          for (let p = 0; p < n; p++) {
            const a = (p / n) * Math.PI * 2;
            g.beginPath();
            g.ellipse(hx + Math.cos(a) * rad * 0.55, hy + Math.sin(a) * rad * 0.35, rad * 0.5, rad * 0.18, a, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = kind === 0 ? '#e8b21c' : '#5d74c4';
          g.beginPath(); g.arc(hx, hy, rad * 0.25, 0, Math.PI * 2); g.fill();
        } else if (kind === 1) {
          g.fillStyle = '#f2c81e';
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2;
            g.beginPath(); g.arc(hx + Math.cos(a) * rad * 0.35, hy + Math.sin(a) * rad * 0.25, rad * 0.38, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = '#c99a10'; g.beginPath(); g.arc(hx, hy, rad * 0.18, 0, Math.PI * 2); g.fill();
        } else {
          for (let p = 0; p < 22; p++) {
            const a = r() * Math.PI * 2, d = r() * rad * 0.6;
            g.fillStyle = r() < 0.5 ? '#b05fb0' : '#d07ac8';
            g.beginPath(); g.arc(hx + Math.cos(a) * d, hy + Math.sin(a) * d * 0.8 - rad * 0.2, 2.6, 0, Math.PI * 2); g.fill();
          }
        }
      }
    }
    g.restore();
  }
  return { data: canvasToDilated(cv, 16), w: W, h: H };
}

// ---------------------------------------------------------------- fan graffiti

export interface GraffitiSpec { text: string; color: string; heart?: boolean; outline?: string }

function makeGraffiti(specs: GraffitiSpec[]): { data: Uint8Array; w: number; h: number } {
  const CW = 512, CH = 256, W = CW * GRAFFITI_COLS, H = CH * GRAFFITI_ROWS;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const r = rng(4242);
  specs.slice(0, GRAFFITI_COLS * GRAFFITI_ROWS).forEach((sp, i) => {
    const ox = (i % GRAFFITI_COLS) * CW, oy = Math.floor(i / GRAFFITI_COLS) * CH;
    g.save();
    g.beginPath(); g.rect(ox + 4, oy + 4, CW - 8, CH - 8); g.clip();
    g.translate(ox + CW / 2, oy + CH / 2);
    g.rotate((r() - 0.5) * 0.12);
    const text = sp.text;
    let size = 150;
    const font = (s: number) => `900 ${s}px Impact, 'Arial Black', 'Helvetica Neue', Arial, sans-serif`;
    g.font = font(size);
    const room = sp.heart ? CW * 0.62 : CW * 0.88;
    const m = g.measureText(text).width;
    if (m > room) size = Math.floor(size * room / m);
    g.font = font(size);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const tx = sp.heart ? -CW * 0.12 : 0;
    // overspray halo
    g.shadowColor = sp.color; g.shadowBlur = 14;
    g.globalAlpha = 0.35;
    g.fillStyle = sp.color;
    g.fillText(text, tx, 6);
    g.shadowBlur = 0; g.globalAlpha = 1;
    if (sp.outline) {
      g.lineWidth = 10; g.strokeStyle = sp.outline; g.lineJoin = 'round';
      g.strokeText(text, tx, 6);
    }
    g.fillStyle = sp.color;
    g.fillText(text, tx, 6);
    if (sp.heart) {
      const hx = CW * 0.3, hy = 4, s = size * 0.42;
      g.beginPath();
      g.moveTo(hx, hy + s * 0.9);
      g.bezierCurveTo(hx - s * 1.4, hy - s * 0.1, hx - s * 0.7, hy - s * 1.1, hx, hy - s * 0.35);
      g.bezierCurveTo(hx + s * 0.7, hy - s * 1.1, hx + s * 1.4, hy - s * 0.1, hx, hy + s * 0.9);
      g.fill();
    }
    // drips
    g.strokeStyle = sp.color; g.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const x = tx + (r() - 0.5) * m * 0.9, y0 = size * 0.25, len = 8 + r() * 34;
      g.lineWidth = 2 + r() * 3;
      g.globalAlpha = 0.85;
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (r() - 0.5) * 2, y0 + len); g.stroke();
    }
    // speckle overspray
    g.fillStyle = sp.color;
    for (let k = 0; k < 420; k++) {
      const x = (r() - 0.5) * CW * 0.95, y = (r() - 0.5) * CH * 0.85;
      g.globalAlpha = 0.25 + r() * 0.5;
      g.beginPath(); g.arc(x, y, 0.6 + r() * 1.6, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  });
  return { data: canvasToDilated(cv, 10), w: W, h: H };
}

// ---------------------------------------------------------------- public

export function createTrackTextures(renderer: THREE.WebGLRenderer, graffiti: GraffitiSpec[]): TrackTextures {
  const asph = makeAsphalt();
  const detail = configureTexture(dataTex(asph.detail, asph.size, asph.size), renderer, false);
  const detailN = configureTexture(dataTex(asph.normal, asph.size, asph.size), renderer, false);
  const mac = makeMacro();
  const macro = configureTexture(dataTex(mac.macro, mac.size, mac.size), renderer, false);
  const macroN = configureTexture(dataTex(mac.normal, mac.size, mac.size), renderer, false);
  const gg = makeGrassGround();
  const grass = configureTexture(dataTex(gg.data, gg.size, gg.size), renderer, false);
  const cl = makeChainLink();
  const chainLink = configureTexture(dataTex(cl.data, cl.size, cl.size), renderer, true);
  const ga = makeGrassAtlas();
  const grassAtlas = configureTexture(dataTex(ga.data, ga.w, ga.h), renderer, true, false);
  const gf = makeGraffiti(graffiti);
  const graffitiTex = configureTexture(dataTex(gf.data, gf.w, gf.h), renderer, true, false);
  return { detail, detailN, macro, macroN, grass, chainLink, grassAtlas, graffiti: graffitiTex };
}

// ---------------------------------------------------------------- sign atlas (canvas text)

export interface AtlasRect { u0: number; v0: number; u1: number; v1: number; aspect: number }

export interface SignItem {
  key: string;
  w: number; h: number;                 // pixels
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void;
}

/** shelf-pack sign items into one canvas; returns uv rects (flipY canvas texture: v = 1 - y/H) */
export function buildSignAtlas(renderer: THREE.WebGLRenderer, items: SignItem[]): { tex: THREE.CanvasTexture; rects: Map<string, AtlasRect> } {
  const W = 2048, PAD = 4;
  const sorted = [...items].sort((a, b) => b.h - a.h);
  const place = new Map<string, { x: number; y: number }>();
  let x = 0, y = 0, rowH = 0;
  for (const it of sorted) {
    const w = it.w + PAD * 2, h = it.h + PAD * 2;
    if (x + w > W) { x = 0; y += rowH; rowH = 0; }
    place.set(it.key, { x: x + PAD, y: y + PAD });
    x += w; rowH = Math.max(rowH, h);
  }
  const H = Math.ceil((y + rowH) / 64) * 64;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
  const rects = new Map<string, AtlasRect>();
  for (const it of items) {
    const p = place.get(it.key)!;
    g.save();
    g.translate(p.x, p.y);
    g.beginPath(); g.rect(-PAD, -PAD, it.w + PAD * 2, it.h + PAD * 2); g.clip();
    it.draw(g, it.w, it.h);
    g.restore();
    // half-texel inset keeps bilinear taps inside the cell
    rects.set(it.key, {
      u0: (p.x + 0.5) / W, u1: (p.x + it.w - 0.5) / W,
      v0: 1 - (p.y + it.h - 0.5) / H, v1: 1 - (p.y + 0.5) / H,
      aspect: it.w / it.h,
    });
  }
  const tex = new THREE.CanvasTexture(cv);
  configureTexture(tex, renderer, true, false);
  return { tex, rects };
}

/** draw centered text shrunk to fit `maxW` */
export function fitText(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, maxW: number, size: number, weight = 800, family = "'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', Arial, sans-serif") {
  g.font = `${weight} ${size}px ${family}`;
  const m = g.measureText(text).width;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (m > maxW) {
    g.save(); g.translate(cx, cy); g.scale(maxW / m, 1); g.fillText(text, 0, 0); g.restore();
  } else g.fillText(text, cx, cy);
}
