import * as THREE from 'three';
import { rng } from '../../gfx/noise';

/*
 * Procedural foliage atlas (2048 x 1024, painted once on a 2D canvas, then uploaded as a mipmapped
 * DataTexture with color bled into the transparent texels so mips never get dark halos).
 *   cell 0  Norway spruce   512 x 1024  narrow cone, drooping tiered branches, dark blue-green
 *   cell 1  European beech  768 x 1024  rounded crown of leaf clumps, smooth grey trunk
 *   cell 2  bush            768 x 512   hazel / bramble dome
 *   cell 3  young growth    768 x 512   saplings and shrubs for the forest edge
 */

export const ATLAS_W = 2048, ATLAS_H = 1024;
const CELLS: [number, number, number, number][] = [
  [0, 0, 512, 1024],
  [512, 0, 768, 1024],
  [1280, 512, 768, 512],
  [1280, 0, 768, 512],
];
/** card width / height that matches each cell's pixel aspect */
export const CELL_ASPECT = CELLS.map((c) => c[2] / c[3]);

export interface TreeAtlas {
  texture: THREE.DataTexture;
  /** per cell: u0, v0 (card base), du, dv (negative: canvas rows run top-down) */
  rects: THREE.Vector4[];
}

type Ell = [number, number, number, number, number]; // x, y, rx, ry, rotation

function fillEllipses(ctx: CanvasRenderingContext2D, list: Ell[], color: string) {
  if (!list.length) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y, rx, ry, rot] of list) {
    ctx.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  }
  ctx.fill();
}

const hex = (r: number, g: number, b: number) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
function ramp(stops: [number, number, number][], n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(t)), f = t - k;
    const a = stops[k], b = stops[k + 1];
    out.push(hex(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f));
  }
  return out;
}

function paintSpruce(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, seed: number, scale = 1, cxOff = 0) {
  const R = rng(seed);
  const cx = x0 + w / 2 + cxOff;
  const ground = y0 + h;
  const height = h * scale;
  const top = ground - height * 0.99;
  const crownBase = ground - height * 0.045;
  const pal = ramp([[16, 25, 18], [24, 38, 24], [36, 56, 32], [52, 76, 40], [78, 102, 52]], 7);
  // trunk
  ctx.fillStyle = '#3a2f26';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.022 * scale, ground);
  ctx.lineTo(cx + w * 0.022 * scale, ground);
  ctx.lineTo(cx + 1, top + height * 0.05);
  ctx.lineTo(cx - 1, top + height * 0.05);
  ctx.fill();
  const tiers = Math.round(46 * Math.sqrt(scale));
  const maxHalf = w * 0.47 * scale;
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1);
    const y = crownBase - t * (crownBase - top - height * 0.012);
    const halfW = Math.max(3, maxHalf * Math.pow(1 - t, 1.02) * (0.82 + 0.3 * R()) + 3);
    const layers: Ell[][] = pal.map(() => []);
    const branches = t > 0.94 ? 1 : 3;
    for (let bI = 0; bI < branches; bI++) {
      // two side branches and one foreshortened branch toward the viewer
      const side = bI === 0 ? -1 : bI === 1 ? 1 : (R() < 0.5 ? -1 : 1);
      const reach = bI === 2 ? halfW * (0.35 + 0.3 * R()) : halfW;
      const steps = Math.max(2, Math.round(reach / 5.5));
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const px = cx + side * u * reach + (R() - 0.5) * 3;
        const py = y - reach * 0.1 * u + reach * 0.3 * u * u + (R() - 0.5) * 3;
        const hang = (6 + 16 * Math.sin(Math.PI * Math.min(1, u * 1.15))) * (0.6 + 0.6 * R()) * Math.sqrt(scale);
        // curtain of hanging twigs (dark), body (mid), lit upper surface and fresh tips (light)
        const lit = Math.min(1, 0.25 + u * 0.65 + (1 - t) * 0.1);
        const base = Math.floor(lit * 2.2 + R() * 1.4);
        layers[Math.min(6, base)].push([px + (R() - 0.5) * 4, py + hang * 0.5, 3.2 + R() * 2.2, hang * 0.55, (R() - 0.5) * 0.25]);
        layers[Math.min(6, base + 1)].push([px, py + 1.5, 4.5 + R() * 2.5, 3.6 + R() * 1.8, (R() - 0.5) * 0.6]);
        if (R() < 0.75) layers[Math.min(6, base + 2 + (u > 0.8 ? 1 : 0))].push([px + (R() - 0.5) * 3, py - 1.5, 3.4 + R() * 1.6, 2.0 + R() * 1.2, (R() - 0.5) * 0.5]);
      }
    }
    for (let c = 0; c < pal.length; c++) fillEllipses(ctx, layers[c], pal[c]);
  }
  // leader
  ctx.strokeStyle = pal[2];
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx, top + height * 0.05);
  ctx.lineTo(cx, top);
  ctx.stroke();
}

function paintBroadleaf(ctx: CanvasRenderingContext2D, o: {
  x0: number; y0: number; w: number; h: number; seed: number;
  cx: number; cy: number; rx: number; ry: number; clumps: number; clumpR: [number, number]; leaves: number; leafR: [number, number];
  pal: [number, number, number][]; trunk?: { top: number; width: number } | null;
}) {
  const R = rng(o.seed);
  const pal = ramp(o.pal, 9);
  if (o.trunk) {
    const groundY = o.y0 + o.h;
    ctx.fillStyle = '#7b786c';
    ctx.beginPath();
    ctx.moveTo(o.cx - o.trunk.width, groundY);
    ctx.quadraticCurveTo(o.cx - o.trunk.width * 0.55, groundY - (groundY - o.trunk.top) * 0.5, o.cx - o.trunk.width * 0.35, o.trunk.top);
    ctx.lineTo(o.cx + o.trunk.width * 0.35, o.trunk.top);
    ctx.quadraticCurveTo(o.cx + o.trunk.width * 0.55, groundY - (groundY - o.trunk.top) * 0.5, o.cx + o.trunk.width, groundY);
    ctx.fill();
    // main limbs up into the crown
    ctx.strokeStyle = '#6c695e';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (R() - 0.5) * 1.6;
      const len = o.ry * (0.6 + 0.5 * R());
      ctx.lineWidth = o.trunk.width * (0.25 + 0.2 * R());
      ctx.beginPath();
      ctx.moveTo(o.cx, o.trunk.top + 20);
      ctx.quadraticCurveTo(o.cx + Math.cos(a) * len * 0.3, o.trunk.top - len * 0.4, o.cx + Math.cos(a) * len * 0.8, o.trunk.top + Math.sin(a) * len);
      ctx.stroke();
    }
  }
  // clumps from the back of the crown to the front; each clump shaded like a sphere lit from upper left
  const clumps: [number, number, number, number][] = [];
  for (let i = 0; i < o.clumps; i++) {
    const a = R() * Math.PI * 2, rr = Math.pow(R(), 0.55);
    const x = o.cx + Math.cos(a) * rr * o.rx, y = o.cy + Math.sin(a) * rr * o.ry;
    const r = o.clumpR[0] + (o.clumpR[1] - o.clumpR[0]) * R();
    clumps.push([x, y, r, rr + R() * 0.5]);
  }
  clumps.sort((a, b) => a[3] - b[3]);
  const L = [-0.45, -0.7, 0.55];
  const ll = Math.hypot(L[0], L[1], L[2]);
  for (const [x, y, r] of clumps) {
    const layers: Ell[][] = pal.map(() => []);
    // crown-level occlusion: lower and inner clumps darker
    const ao = 0.55 + 0.45 * Math.min(1, Math.max(0, (o.cy + o.ry - y) / (2 * o.ry)) * 1.1);
    const n = o.leaves;
    for (let k = 0; k < n; k++) {
      const a = R() * Math.PI * 2, d = Math.sqrt(R());
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      const nz = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
      const lam = Math.max(0, (dx * L[0] + dy * L[1] + nz * L[2]) / ll);
      const shade = Math.min(1, (0.18 + lam * 0.82) * ao + (R() - 0.5) * 0.18);
      const idx = Math.max(0, Math.min(pal.length - 1, Math.round(shade * (pal.length - 1))));
      const lr = o.leafR[0] + (o.leafR[1] - o.leafR[0]) * R();
      layers[idx].push([x + dx * r, y + dy * r, lr, lr * (0.5 + 0.2 * R()), R() * Math.PI]);
    }
    for (let c = 0; c < pal.length; c++) fillEllipses(ctx, layers[c], pal[c]);
  }
}

export function buildTreeAtlas(anisotropy: number): TreeAtlas {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W; canvas.height = ATLAS_H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.clearRect(0, 0, ATLAS_W, ATLAS_H);

  // 0: spruce
  {
    const [x, y, w, h] = CELLS[0];
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    paintSpruce(ctx, x, y, w, h, 11);
    ctx.restore();
  }
  // 1: beech
  {
    const [x, y, w, h] = CELLS[1];
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    paintBroadleaf(ctx, {
      x0: x, y0: y, w, h, seed: 23,
      cx: x + w / 2, cy: y + h * 0.4, rx: w * 0.4, ry: h * 0.34, clumps: 78, clumpR: [44, 88], leaves: 125, leafR: [3.2, 6.2],
      pal: [[24, 40, 16], [44, 68, 24], [74, 100, 36], [112, 136, 56], [150, 170, 80]],
      trunk: { top: y + h * 0.62, width: 15 },
    });
    ctx.restore();
  }
  // 2: bush
  {
    const [x, y, w, h] = CELLS[2];
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    paintBroadleaf(ctx, {
      x0: x, y0: y, w, h, seed: 37,
      cx: x + w / 2, cy: y + h * 0.56, rx: w * 0.42, ry: h * 0.4, clumps: 64, clumpR: [36, 70], leaves: 95, leafR: [2.6, 5.0],
      pal: [[22, 34, 15], [40, 60, 22], [66, 92, 34], [100, 126, 50], [138, 160, 72]],
      trunk: null,
    });
    // fill to the ground so the bush sits on it
    paintBroadleaf(ctx, {
      x0: x, y0: y, w, h, seed: 38,
      cx: x + w / 2, cy: y + h * 0.86, rx: w * 0.44, ry: h * 0.12, clumps: 26, clumpR: [26, 46], leaves: 70, leafR: [2.4, 4.4],
      pal: [[18, 28, 12], [32, 50, 18], [52, 76, 28], [80, 106, 42], [110, 134, 60]],
      trunk: null,
    });
    ctx.restore();
  }
  // 3: young growth: a few saplings over shrubs
  {
    const [x, y, w, h] = CELLS[3];
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    paintSpruce(ctx, x, y, w * 0.5, h, 51, 0.98, w * 0.02);
    paintSpruce(ctx, x + w * 0.42, y, w * 0.5, h, 52, 0.74, 0);
    paintBroadleaf(ctx, {
      x0: x, y0: y, w, h, seed: 53,
      cx: x + w * 0.72, cy: y + h * 0.45, rx: w * 0.2, ry: h * 0.3, clumps: 26, clumpR: [26, 50], leaves: 80, leafR: [2.6, 4.6],
      pal: [[26, 42, 16], [48, 72, 26], [80, 106, 40], [118, 142, 58], [156, 174, 82]],
      trunk: { top: y + h * 0.7, width: 6 },
    });
    paintBroadleaf(ctx, {
      x0: x, y0: y, w, h, seed: 54,
      cx: x + w / 2, cy: y + h * 0.84, rx: w * 0.46, ry: h * 0.14, clumps: 34, clumpR: [24, 44], leaves: 70, leafR: [2.4, 4.2],
      pal: [[20, 30, 13], [36, 54, 20], [60, 84, 30], [92, 116, 46], [126, 148, 66]],
      trunk: null,
    });
    ctx.restore();
  }

  const img = ctx.getImageData(0, 0, ATLAS_W, ATLAS_H);
  const data = new Uint8Array(img.data.buffer.slice(0));
  // bleed: transparent texels take the cell's mean foliage color
  for (const [cx, cy, cw, ch] of CELLS) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = cy; y < cy + ch; y++) for (let x = cx; x < cx + cw; x++) {
      const k = (y * ATLAS_W + x) * 4;
      if (data[k + 3] > 200) { r += data[k]; g += data[k + 1]; b += data[k + 2]; n++; }
    }
    n = Math.max(1, n); r /= n; g /= n; b /= n;
    for (let y = cy; y < cy + ch; y++) for (let x = cx; x < cx + cw; x++) {
      const k = (y * ATLAS_W + x) * 4;
      const a = data[k + 3];
      if (a < 250) {
        const f = a / 250;
        data[k] = data[k] * f + r * (1 - f); data[k + 1] = data[k + 1] * f + g * (1 - f); data[k + 2] = data[k + 2] * f + b * (1 - f);
      }
    }
  }
  canvas.width = 1; canvas.height = 1; // release the canvas backing store

  const texture = new THREE.DataTexture(data, ATLAS_W, ATLAS_H, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = anisotropy;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  const rects = CELLS.map(([x, y, w, h]) => new THREE.Vector4(x / ATLAS_W, (y + h) / ATLAS_H, w / ATLAS_W, -h / ATLAS_H));
  return { texture, rects };
}
