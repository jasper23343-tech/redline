import { teamPaint, type Look } from './state';

/** Shell artwork size. The front of the helmet is at x = W / 2, the crown at y = 0. */
export const W = 1024, H = 320;

/** A point on the shell in centimetres: x to the right of the driver's face, y up from the eyes, z forward. Below zero is inside the shape. */
type Shape = (x: number, y: number, z: number, side: number) => number;
const { abs, max, min, hypot, sin, cos, atan2, PI } = Math;
const band = (v: number, at: number, half: number) => abs(v - at) - half;
/** Repeating pointed teeth along `u`, `step` apart. */
const tooth = (u: number, step: number) => abs((((u % step) + step) % step) - step / 2);
/** Layers from the bottom up: paint index and shape. Paint 0 is the main colour, 1 the base, 2 the accent. */
const designs: [number, Shape][][] = [
  // Crest: a broad stripe over the crown with a coloured jaw
  [[0, (x, y, z) => y + 1.2 - 0.16 * abs(x) + 0.12 * z], [2, (x, y, z) => band(y + 0.6 - 0.16 * abs(x) + 0.12 * z, 0, 0.55)], [2, (x, y, z) => max(abs(x) - 4.4, 4 - y - 0.25 * z)], [0, (x, y, z) => max(abs(x) - 3.5, 4.6 - y - 0.25 * z)], [1, (x, y, z) => max(abs(x) - 0.55, 5 - y - 0.25 * z)]],
  // Halo: rings round the crown
  [[0, (_x, y) => 8.6 - y], [2, (_x, y) => band(y, 8.1, 0.5)], [1, (_x, y) => band(y, 7.2, 0.4)], [0, (_x, y) => band(y, 6.3, 0.35)], [2, (_x, y) => y + 6.4], [0, (_x, y) => band(y, -5.8, 0.6)], [1, (x, y, z) => max(hypot(x, z) - 4.2, 9 - y)], [2, (x, y, z) => max(hypot(x, z) - 2.6, 9 - y)]],
  // Arrow: chevrons that run forward along each side
  [[2, (x, y, z) => max(abs(y - 1 + 0.12 * z) - 5.2 + 0.0 * x, z - 7 + abs(y - 1) * 1.1)], [0, (_x, y, z) => max(abs(y - 1 + 0.12 * z) - 4.2, z - 4.6 + abs(y - 1) * 1.1)], [1, (_x, y, z) => max(abs(y - 1 + 0.12 * z) - 4.2, abs(z + 0.8 + abs(y - 1) * 1.1) - 0.8)], [2, (_x, y, z) => max(abs(y - 1 + 0.12 * z) - 4.2, abs(z + 4 + abs(y - 1) * 1.1) - 0.8)], [0, (x, y) => max(abs(x) - 2.2, 7 - y)], [0, (_x, y) => y + 8.4]],
  // Split: one half in each colour, cut on the slant
  [[0, (x, y, z) => x + 0.34 * y + 0.22 * z - 2], [2, (x, y, z) => band(x + 0.34 * y + 0.22 * z, 2.6, 0.7)], [1, (x, y, z) => band(x + 0.34 * y + 0.22 * z, 0.4, 0.35)], [2, (x, y, z) => max(-(x + 0.34 * y + 0.22 * z - 5), abs(y + 7) - 0.5)]],
  // Wave: three ribbons from the chin up to the back
  [[0, (x, y, z) => y + 2.4 + 0.42 * z + 2.4 * sin(z * 0.24 + 0.6) - 0.02 * x], [2, (_x, y, z) => band(y + 1.2 + 0.42 * z + 2.2 * sin(z * 0.24 + 0.4), 0, 0.7 + 0.03 * (12 - z))], [0, (_x, y, z) => band(y - 1.6 + 0.4 * z + 2 * sin(z * 0.24), 0, 0.5 + 0.03 * (12 - z))], [2, (_x, y, z) => band(y - 4.4 + 0.36 * z + 1.8 * sin(z * 0.24 - 0.4), 0, 0.25 + 0.03 * (12 - z))]],
  // Star: eight points from the crown
  [[2, (x, y, z) => { const a = tooth(atan2(x, z), PI / 4) / (PI / 8); return 3.4 + 7.4 * a - y; }], [0, (x, y, z) => { const a = tooth(atan2(x, z), PI / 4) / (PI / 8); return 5 + 7.4 * a - y; }], [1, (x, y, z) => max(hypot(x, z) - 3, 8 - y)], [0, (_x, y) => y + 6.2], [2, (_x, y) => band(y, -5.6, 0.5)]],
  // Check: a chequered band under a plain crown
  [[0, (_x, y) => 5.6 - y], [2, (_x, y) => band(y, 5.1, 0.45)], [2, (_x, y) => band(y, -7.2, 2.5)], [1, (x, y, z) => { const u = (atan2(x, z) / PI) * 16, r = Math.floor((y + 9.7) / 1.25); const q = Math.floor(u) + r; return max(band(y, -7.2, 2.5), q & 1 ? 1 : -min(abs(u - Math.round(u)) * 2.6, 1)); }], [2, (x, y) => max(abs(x) - 1.6, 6.4 - y)]],
  // Blade: shards that sweep back from the visor
  [[0, (_x, y, z) => { const t = tooth(y + 0.5 * z, 5.4) / 2.7; return max(z - 6 + 13 * t, -y - 9); }], [2, (_x, y, z) => { const t = tooth(y + 0.5 * z + 2.7, 5.4) / 2.7; return max(z - 1 + 11 * t, -y - 9); }], [0, (_x, y, z) => 10.4 - y + 0.2 * z], [2, (_x, y, z) => band(y - 0.2 * z, 9.9, 0.4)]],
];
export const helmetNames = ['Crest', 'Halo', 'Arrow', 'Split', 'Wave', 'Star', 'Check', 'Blade'];

const rgb = (hex: string) => hex.slice(1).match(/../g)!.map((v) => parseInt(v, 16));
const light = (hex: string) => { const [r, g, b] = rgb(hex); return r * 0.3 + g * 0.59 + b * 0.11 > 140; };
/** The three colours in use; empty ones follow the team. */
export const helmetPaint = (look: Look, tier: number, team: number) => look.paint.map((x, i) => (/^#[0-9a-f]{6}$/i.test(x) ? x : [teamPaint(tier, team), '#f3f3ed', '#101421'][i]));

/** Paint the shell of a helmet. Shared by the race car, the menus and the editor. `fine` draws more pixels for close views. */
export function paintHelmet(p: CanvasRenderingContext2D, look: Look, tier: number, team: number, fine = 1) {
  const paint = helmetPaint(look, tier, team), w = W * fine, h = H * fine, own = document.createElement('canvas');
  own.width = w; own.height = h;
  const q = own.getContext('2d')!, img = q.createImageData(w, h), px = img.data, soft = 0.09 / fine;
  const layers = designs[look.helmet] ?? designs[0], colours = paint.map(rgb);
  const turn = Array.from({ length: w }, (_, i) => { const a = ((i + 0.5) / w - 0.5) * 2 * PI; return [sin(a), cos(a)]; });
  for (let j = 0, o = 0; j < h; j++) {
    const y = 15.8 - ((j + 0.5) / h) * 27, k = (y - 2.4) / 13.4, ring = y > 2.4 ? Math.sqrt(max(0, 1 - k * k)) : 1;
    for (let i = 0; i < w; i++, o += 4) {
      const x = 12.3 * ring * turn[i][0], z = 14.8 * ring * turn[i][1];
      let [r, g, b] = colours[1];
      for (const [c, shape] of layers) {
        const t = min(1, max(0, 0.5 - shape(x, y, z, x < 0 ? -1 : 1) / soft / 2));
        if (!t) continue;
        const n = colours[c];
        r += (n[0] - r) * t; g += (n[1] - g) * t; b += (n[2] - b) * t;
      }
      px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255;
    }
  }
  q.putImageData(img, 0, 0);
  q.scale(fine, fine);
  // number on both sides behind the visor, and at the back
  q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
  const at = (x: number, y: number, size: number) => {
    const face = light(paint[0]) ? '#101318' : '#ffffff', edge = light(paint[0]) ? '#ffffff' : '#101318';
    q.font = `italic 900 ${size}px "Saira Variable", Arial`;
    q.strokeStyle = edge; q.lineWidth = size * 0.17; q.strokeText(String(look.number), x, y);
    q.fillStyle = face; q.fillText(String(look.number), x, y);
  };
  at(W * 0.5 - 318, 158, 78); at(W * 0.5 + 318, 158, 78);
  p.drawImage(own, 0, 0, W, H);
}
