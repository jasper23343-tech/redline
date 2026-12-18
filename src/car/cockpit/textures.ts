import * as THREE from 'three';

/**
 * Canvas textures for the cockpit: brushed aluminium, harness webbing, the switch panel face and
 * the steering wheel legends. Built once, null without a DOM (node sim test).
 * Layout tables are shared with the geometry so the 3D buttons sit on their printed legends.
 */

const hasDOM = typeof document !== 'undefined';
function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (!hasDOM) return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  return g ? [c, g] : null;
}
function tex(c: HTMLCanvasElement, color: boolean, repeat = 1, wrap = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}
let seed = 98765;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** normal map from a height field (wraps) */
function heightToNormal(h: Float32Array, W: number, H: number, k: number): ImageData | null {
  const n = canvas(W, H);
  if (!n) return null;
  const img = n[1].createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4;
    const dx = (h[y * W + ((x + 1) % W)] - h[y * W + ((x + W - 1) % W)]) * k;
    const dy = (h[((y + 1) % H) * W + x] - h[((y + H - 1) % H) * W + x]) * k;
    const l = Math.hypot(dx, dy, 1);
    img.data[o] = (-dx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l) * 255; img.data[o + 3] = 255;
  }
  return img;
}

// ------------------------------------------------------------------ brushed aluminium

export interface TexSet { map: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture }
let brushed: TexSet | null | undefined;
/** fine streaks along u; tile = 8 cm with UVs in metres (repeat 12.5) */
export function brushedTextures(): TexSet | null {
  if (brushed !== undefined) return brushed;
  const S = 256;
  const a = canvas(S, S), r = canvas(S, S);
  if (!a || !r) return (brushed = null);
  const img = a[1].createImageData(S, S), rim = r[1].createImageData(S, S);
  const row = new Float32Array(S);
  for (let y = 0; y < S; y++) row[y] = rnd();
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const k = (y * S + x) * 4;
      // long streaks: per-row value, slowly varying along x, plus fine grain
      const s = 0.55 * row[y] + 0.25 * row[(y + 1) % S] + 0.2 * Math.sin(x * 0.05 + row[y] * 40) * row[(y + 3) % S];
      const lum = 150 + 60 * s + 8 * rnd();
      img.data[k] = lum; img.data[k + 1] = lum + 2; img.data[k + 2] = lum + 6; img.data[k + 3] = 255;
      const rough = 70 + 70 * s;
      rim.data[k] = rough; rim.data[k + 1] = rough; rim.data[k + 2] = rough; rim.data[k + 3] = 255;
    }
  }
  a[1].putImageData(img, 0, 0);
  r[1].putImageData(rim, 0, 0);
  return (brushed = { map: tex(a[0], true, 12.5), roughnessMap: tex(r[0], false, 12.5) });
}

// ------------------------------------------------------------------ harness webbing

const webbing = new Map<number, TexSet | null>();
/** woven strap along u (v across the 50 mm width): herringbone weave, darker edges, a centre stripe */
export function webbingTextures(color: number): TexSet | null {
  if (webbing.has(color)) return webbing.get(color)!;
  const W = 256, H = 64;
  const a = canvas(W, H);
  if (!a) { webbing.set(color, null); return null; }
  const c = new THREE.Color(color);
  const h = new Float32Array(W * H);
  const img = a[1].createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const twill = ((x + (y < H / 2 ? y : H - y)) >> 1) & 3;
    const rib = twill < 2 ? 1 : 0.55;
    h[i] = rib;
    const edge = y < 4 || y > H - 5 ? 0.55 : 1;
    const stripe = Math.abs(y - H / 2) < 2 ? 1.35 : 1;
    const f = (0.72 + 0.28 * rib) * edge * stripe * (0.95 + 0.05 * rnd());
    const o = i * 4;
    img.data[o] = Math.min(255, c.r * 255 * f * 1.6); img.data[o + 1] = Math.min(255, c.g * 255 * f * 1.6); img.data[o + 2] = Math.min(255, c.b * 255 * f * 1.6); img.data[o + 3] = 255;
  }
  a[1].putImageData(img, 0, 0);
  const nimg = heightToNormal(h, W, H, 1.2);
  const n = canvas(W, H);
  let normalMap: THREE.Texture | undefined;
  if (nimg && n) { n[1].putImageData(nimg, 0, 0); normalMap = tex(n[0], false); }
  const set = { map: tex(a[0], true), normalMap };
  webbing.set(color, set);
  return set;
}

// ------------------------------------------------------------------ switch panel

/** physical layout of the dash switch panel, metres, panel-local (x right, y up), centre origin */
export const PANEL = { w: 0.27, h: 0.13 };
export interface PanelButton { x: number; y: number; label: string; cap: number; kind: 'push' | 'toggle' | 'rotary' }
export const PANEL_BUTTONS: PanelButton[] = (() => {
  const out: PanelButton[] = [];
  const cols = [-0.098, -0.05, -0.002, 0.046, 0.094];
  const rows = [0.036, -0.006, -0.048];
  const grid: Array<Array<[string, number, PanelButton['kind']]>> = [
    [['MASTER', 0xd8141c, 'toggle'], ['START', 0x1fa83a, 'push'], ['PIT LIM', 0xf0c018, 'push'], ['LIGHTS', 0xe8e8e8, 'push'], ['FLASH', 0xf0c018, 'push']],
    [['IGN', 0xd8141c, 'toggle'], ['WIPER', 0xe8e8e8, 'push'], ['RAIN LT', 0xd8141c, 'push'], ['FAN', 0xe8e8e8, 'push'], ['DRINK', 0x1d62d8, 'push']],
    [['FUEL', 0xd8141c, 'toggle'], ['RADIO', 0x1d62d8, 'push'], ['MAP', 0xe8e8e8, 'push'], ['TC', 0xf08a18, 'rotary'], ['ABS', 0xf08a18, 'rotary']],
  ];
  rows.forEach((y, r) => cols.forEach((x, c) => { const [label, cap, kind] = grid[r][c]; out.push({ x, y, label, cap, kind }); }));
  return out;
})();

let panelTex: THREE.Texture | null | undefined;
/** panel face: anodised black plate, engraved legends (also the emissive backlight), bolt heads */
export function panelFaceTexture(): THREE.Texture | null {
  if (panelTex !== undefined) return panelTex;
  const W = 1024, H = Math.round(1024 * PANEL.h / PANEL.w);
  const c = canvas(W, H);
  if (!c) return (panelTex = null);
  const [cv, g] = c;
  const sx = W / PANEL.w, sy = H / PANEL.h;
  const px = (x: number) => (x + PANEL.w / 2) * sx, py = (y: number) => (PANEL.h / 2 - y) * sy;
  g.fillStyle = '#0d0e10'; g.fillRect(0, 0, W, H);
  // brushed grain
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${0.012 + 0.02 * rnd()})`; g.fillRect(0, rnd() * H, W, 1); }
  // section frames
  g.strokeStyle = 'rgba(200,200,205,0.35)'; g.lineWidth = 2;
  g.strokeRect(px(-0.125), py(0.06), (0.054) * sx, 0.124 * sy);
  g.strokeRect(px(-0.071), py(0.06), (0.191) * sx, 0.124 * sy);
  // bolt heads in the corners
  for (const [bx, by] of [[-0.128, 0.058], [0.128, 0.058], [-0.128, -0.058], [0.128, -0.058]]) {
    const cx = px(bx), cy = py(by);
    const gr = g.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 9);
    gr.addColorStop(0, '#9a9ea4'); gr.addColorStop(1, '#2c2e32');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx + 5, cy); g.stroke();
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const b of PANEL_BUTTONS) {
    const cx = px(b.x), cy = py(b.y);
    // legend under the button
    g.font = 'bold 21px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
    g.fillStyle = '#e9ebee';
    g.fillText(b.label, cx, cy + 0.0135 * sy + 4);
    if (b.kind === 'rotary') {
      // position ticks
      g.strokeStyle = '#d8dadd'; g.lineWidth = 2.5;
      for (let k = 0; k < 9; k++) {
        const a = Math.PI * (0.8 + k * 0.175);
        g.beginPath(); g.moveTo(cx + Math.cos(a) * 46, cy + Math.sin(a) * 46); g.lineTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54); g.stroke();
      }
    } else {
      // bezel ring printed around the switch
      g.strokeStyle = 'rgba(210,212,216,0.5)'; g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.stroke();
    }
    if (b.kind === 'toggle') {
      g.font = 'bold 14px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
      g.fillStyle = '#8d9096';
      g.fillText('ON', cx, cy - 0.0145 * sy);
    }
  }
  // section headings
  g.font = 'bold 16px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
  g.fillStyle = '#ffc21f';
  g.fillText('POWER', px(-0.098), py(0.0565));
  g.fillText('REDLINE GT3  -  SYSTEMS', px(0.024), py(0.0565));
  const t = tex(cv, true, 1, false);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return (panelTex = t);
}

// ------------------------------------------------------------------ steering wheel legends

/** wheel face layout, metres, wheel-local (x right, y up), plate centre origin */
export interface WheelControl { x: number; y: number; label: string; cap: number; kind: 'push' | 'rotary' | 'thumb' }
export const WHEEL_CONTROLS: WheelControl[] = [
  { x: -0.083, y: 0.03, label: 'PIT', cap: 0xf0c018, kind: 'push' },
  { x: -0.083, y: 0.002, label: 'RADIO', cap: 0x1d62d8, kind: 'push' },
  { x: -0.083, y: -0.026, label: 'FLASH', cap: 0xe8e8e8, kind: 'push' },
  { x: -0.083, y: -0.054, label: 'N', cap: 0xd8141c, kind: 'push' },
  { x: 0.083, y: 0.03, label: 'BOX OK', cap: 0x1fa83a, kind: 'push' },
  { x: 0.083, y: 0.002, label: 'DRINK', cap: 0x1d62d8, kind: 'push' },
  { x: 0.083, y: -0.026, label: 'WIPE', cap: 0xe8e8e8, kind: 'push' },
  { x: 0.083, y: -0.054, label: 'MARK', cap: 0xf0c018, kind: 'push' },
  { x: -0.03, y: -0.058, label: 'TC', cap: 0xf08a18, kind: 'rotary' },
  { x: 0.0, y: -0.064, label: 'MAP', cap: 0xe8e8e8, kind: 'rotary' },
  { x: 0.03, y: -0.058, label: 'ABS', cap: 0xf08a18, kind: 'rotary' },
  { x: -0.086, y: 0.062, label: 'BB', cap: 0x2a2a2e, kind: 'thumb' },
  { x: 0.086, y: 0.062, label: 'ENG', cap: 0x2a2a2e, kind: 'thumb' },
];
export const WHEEL_PLATE = { w: 0.214, h: 0.17 };

let wheelTex: THREE.Texture | null | undefined;
/** transparent overlay with legends and rotary ticks, mapped over the plate */
export function wheelFaceTexture(): THREE.Texture | null {
  if (wheelTex !== undefined) return wheelTex;
  const W = 1024, H = Math.round(W * WHEEL_PLATE.h / WHEEL_PLATE.w);
  const c = canvas(W, H);
  if (!c) return (wheelTex = null);
  const [cv, g] = c;
  const sx = W / WHEEL_PLATE.w, sy = H / WHEEL_PLATE.h;
  const px = (x: number) => (x + WHEEL_PLATE.w / 2) * sx, py = (y: number) => (WHEEL_PLATE.h / 2 - y) * sy;
  g.clearRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const b of WHEEL_CONTROLS) {
    const cx = px(b.x), cy = py(b.y);
    g.fillStyle = '#f2f3f5';
    if (b.kind === 'push') {
      g.font = 'bold 26px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
      const left = b.x < 0;
      g.textAlign = left ? 'left' : 'right';
      // legend beside the button, toward the centre
      g.fillText(b.label, cx + (left ? 1 : -1) * 0.0105 * sx, cy);
      g.textAlign = 'center';
    } else if (b.kind === 'rotary') {
      g.font = 'bold 24px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
      g.fillText(b.label, cx, cy - 0.0165 * sy);
      g.strokeStyle = '#e8e9eb'; g.lineWidth = 3;
      for (let k = 0; k < 10; k++) {
        const a = Math.PI * (0.75 + k * (1.5 / 9));
        const r0 = 0.0108 * sx, r1 = 0.0128 * sx;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
      }
    } else {
      g.font = 'bold 22px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
      g.fillText(b.label, cx + (b.x < 0 ? 1 : -1) * 0.018 * sx, cy - 0.004 * sy);
    }
  }
  // bezel around the LCD and the maker's mark
  g.strokeStyle = 'rgba(235,235,240,0.55)'; g.lineWidth = 3;
  const lw = 0.094 * sx, lh = 0.052 * sy;
  g.strokeRect(px(0) - lw / 2, py(0.034) - lh / 2, lw, lh);
  g.font = 'italic bold 20px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
  g.fillStyle = '#ffc21f';
  g.fillText('REDLINE', px(0), py(-0.025));
  const t = tex(cv, true, 1, false);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return (wheelTex = t);
}
