import { drawBrand } from './brand';
import { entries } from './data';
import { teamOf, teamPaint, type Look } from './state';

/** Shell artwork size. The front of the helmet is at x = W / 2, the crown at y = 0. */
export const W = 1024, H = 320;

/** A point on the shell in centimetres: x to the side, y up from the eyes, z forward. Below zero is inside the shape. */
type Shape = (x: number, y: number, z: number) => number;
const { abs, max, min, hypot, sin, cos, atan2, PI } = Math;
const band = (v: number, at: number, half: number) => abs(v - at) - half;
/** Distance from the middle of repeating steps along `u`. */
const tooth = (u: number, step: number) => abs((((u % step) + step) % step) - step / 2);
const spike = (x: number, z: number) => tooth(atan2(x, z), PI / 4) / (PI / 8);
const slant = (x: number, y: number, z: number) => x + 0.34 * y + 0.22 * z;
/** Layers from the bottom up: paint index and shape. Paint 0 is the main colour, 1 the base, 2 the accent. */
const designs: [name: string, layers: [number, Shape][]][] = [
  // a broad stripe over the crown and a coloured jaw
  ['Crest', [[0, (x, y, z) => y + 1.2 - 0.16 * abs(x) + 0.12 * z], [2, (x, y, z) => band(y - 0.16 * abs(x) + 0.12 * z, -0.6, 0.55)], [2, (x, y, z) => max(abs(x) - 4.4, 4 - y - 0.25 * z)], [0, (x, y, z) => max(abs(x) - 3.5, 4.6 - y - 0.25 * z)], [1, (x, y, z) => max(abs(x) - 0.55, 5 - y - 0.25 * z)]]],
  // rings round the crown
  ['Halo', [[0, (_x, y) => 8.6 - y], [2, (_x, y) => band(y, 8.1, 0.5)], [1, (_x, y) => band(y, 7.2, 0.4)], [0, (_x, y) => band(y, 6.3, 0.35)], [2, (_x, y) => y + 6.4], [0, (_x, y) => band(y, -5.8, 0.6)], [1, (x, y, z) => max(hypot(x, z) - 4.2, 9 - y)], [2, (x, y, z) => max(hypot(x, z) - 2.6, 9 - y)]]],
  // chevrons that point forward along each side
  ['Arrow', [[2, (_x, y, z) => max(abs(y - 1 + 0.12 * z) - 5.2, z - 7 + abs(y - 1) * 1.1)], [0, (_x, y, z) => max(abs(y - 1 + 0.12 * z) - 4.2, z - 4.6 + abs(y - 1) * 1.1)], [1, (_x, y, z) => max(abs(y - 1 + 0.12 * z) - 4.2, band(z + abs(y - 1) * 1.1, -0.8, 0.8))], [2, (_x, y, z) => max(abs(y - 1 + 0.12 * z) - 4.2, band(z + abs(y - 1) * 1.1, -4, 0.8))], [0, (x, y) => max(abs(x) - 2.2, 7 - y)], [0, (_x, y) => y + 8.4]]],
  // two halves, cut on the slant
  ['Split', [[0, (x, y, z) => slant(x, y, z) - 2], [2, (x, y, z) => band(slant(x, y, z), 2.6, 0.7)], [1, (x, y, z) => band(slant(x, y, z), 0.4, 0.35)], [2, (x, y, z) => max(5 - slant(x, y, z), band(y, -7, 0.5))]]],
  // three ribbons from the chin up to the back
  ['Wave', [[0, (_x, y, z) => y + 2.4 + 0.42 * z + 2.4 * sin(z * 0.24 + 0.6)], [2, (_x, y, z) => band(y + 0.42 * z + 2.2 * sin(z * 0.24 + 0.4), -1.2, 0.7 + 0.03 * (12 - z))], [0, (_x, y, z) => band(y + 0.4 * z + 2 * sin(z * 0.24), 1.6, 0.5 + 0.03 * (12 - z))], [2, (_x, y, z) => band(y + 0.36 * z + 1.8 * sin(z * 0.24 - 0.4), 4.4, 0.25 + 0.03 * (12 - z))]]],
  // eight points from the crown
  ['Star', [[2, (x, y, z) => 3.4 + 7.4 * spike(x, z) - y], [0, (x, y, z) => 5 + 7.4 * spike(x, z) - y], [1, (x, y, z) => max(hypot(x, z) - 3, 8 - y)], [0, (_x, y) => y + 6.2], [2, (_x, y) => band(y, -5.6, 0.5)]]],
  // a chequered band under a plain crown
  ['Check', [[0, (_x, y) => 5.6 - y], [2, (_x, y) => band(y, 5.1, 0.45)], [2, (_x, y) => band(y, -7.2, 2.5)], [1, (x, y, z) => { const u = (atan2(x, z) / PI) * 16, v = (y + 9.7) / 1.25; return max(band(y, -7.2, 2.5), (Math.floor(u) + Math.floor(v)) & 1 ? 1 : -min(abs(u - Math.round(u)) * 2.6, abs(v - Math.round(v)) * 1.25)); }], [2, (x, y) => max(abs(x) - 1.6, 6.4 - y)]]],
  // shards that sweep back from the visor
  ['Blade', [[0, (_x, y, z) => max(z - 6 + 4.8 * tooth(y + 0.5 * z, 5.4), -y - 9)], [2, (_x, y, z) => max(z - 1 + 4.1 * tooth(y + 0.5 * z + 2.7, 5.4), -y - 9)], [0, (_x, y, z) => 10.4 - y + 0.2 * z], [2, (_x, y, z) => band(y - 0.2 * z, 9.9, 0.4)]]],
];
export const helmetNames = designs.map(([name]) => name);


// ---------------------------------------------------------------- the 2026 Formula 1 field
/** Degrees from the nose. The same down a whole column of the art, so it is worked out once for each. */
let nose = 0;
/** Everything above `h`, tipped forward by `s` and dropping to the sides by `t`. */
const over = (h: number, s = 0, t = 0): Shape => (x, y, z) => h + s * z - t * abs(x) - y;
const under = (h: number, s = 0, t = 0): Shape => (x, y, z) => y - h - s * z + t * abs(x);
const belt = (h: number, half: number, s = 0, t = 0): Shape => (x, y, z) => band(y - s * z + t * abs(x), h, half);
/** Behind or ahead of an angle from the nose. */
const aft = (d: number, lean = 0): Shape => (_x, y) => (d + lean * y - nose) * 0.21;
const fore = (d: number, lean = 0): Shape => (_x, y) => (nose - d - lean * y) * 0.21;
/** A stripe over the crown. */
const crest = (half: number, from = 4.7, grow = 0): Shape => (x, y, z) => max(abs(x) - half - grow * (6 - z), from - y);
const all = (...f: Shape[]): Shape => (x, y, z) => { let v = -1e9; for (const g of f) { v = max(v, g(x, y, z)); if (v > 1.2) break; } return v; };
const line = (f: Shape, half: number, at = 0): Shape => (x, y, z) => abs(f(x, y, z) - at) - half;
const spot = (d: number, h: number, r: number): Shape => (_x, y) => hypot((nose - d) * 0.21, y - h) - r;
const facet = (step: number, keep: number): Shape => (x, y, z) => { const a = Math.floor((x + z * 0.5) / step), b = Math.floor((z - x * 0.5) / step), k = abs(sin(a * 12.9 + b * 78.2 + ((x + z * 0.5) / step - a > (z - x * 0.5) / step - b ? 5 : 0)) * 43758.5) % 1; return y > 9 ? k - keep : 1; };
const swirl = (size: number, width: number): Shape => (x, y, z) => { const a = x / size, b = y / size, c = z / size; return (abs(sin(a * 1.3 + 1.7 * sin(b * 1.1 + c * 0.6) + 1.2 * sin(c * 0.9 - b * 0.7)) + 0.35 * sin(b * 2.1 + a)) - width) * size * 0.5; };
const JAW = -4.4;
type Real = { ink: string[]; layers: [number, Shape][]; /** racing number colour, none leaves the side to a partner */ number?: string; at?: [number, number] };
const real: Record<string, Real> = {
  'Max Verstappen': { ink: ['#f6f7f9', '#1c2f86', '#d61f2c', '#0f1a45', '#f7c51e'], layers: [[1, all(aft(48), belt(1.5, 8.4))], [3, all(aft(62), belt(0.4, 5.6))], [2, over(13)], [2, crest(1.1, 11)], [2, all(under(-3.6), aft(14, -1.6), fore(40, -1.6))], [0, under(-7.6, 0, -0.02)], [1, belt(-9.6, 0.5)], [4, spot(112, 2.6, 4)]] },
  'Isack Hadjar': { ink: ['#ffd21a', '#4c2a86', '#12152e', '#1d2f7c', '#f7c51e'], layers: [[2, all(over(4.4), crest(5, 4.4, 0.1))], [1, all(belt(8.6, 0.7, -0.16), aft(28))], [2, all(belt(6, 1.4, -0.16), aft(40))], [2, all(aft(52), belt(0.6, 5.6, -0.1))], [3, line(all(aft(52), belt(0.6, 5.6, -0.1)), 0.25)], [1, all(belt(-7.4, 0.6, -0.16), aft(20))], [2, under(-9.4)], [4, spot(112, 2.4, 4)]] },
  'Lando Norris': { ink: ['#c9f31d', '#13161a'], layers: [[1, swirl(2.6, 0.42)], [0, all(crest(3.4, 4.7), fore(60))], [1, under(-9.8)]], number: '#13161a', at: [180, 3] },
  'Oscar Piastri': { ink: ['#1d2a52', '#f04b2a', '#dcef2a', '#3aa0e0', '#101a38'], layers: [[4, over(9)], [2, crest(3.4)], [1, all(belt(8.2, 1, -0.1), aft(20))], [1, all(aft(60), belt(3.4, 1.1, -0.3))], [2, all(aft(70), belt(0.6, 0.7, -0.3))], [1, all(under(JAW), fore(62))], [2, all(belt(-5.2, 0.8), fore(48))], [3, all(belt(-8, 0.4, -0.12), aft(50))], [1, belt(-9.6, 0.5)]], number: '#f4f5f7' },
  'George Russell': { ink: ['#55bdf2', '#121a2c', '#2458c9', '#7a3fc4'], layers: [[1, all(over(4.9), aft(22), belt(8.8, 3.4))], [2, all(over(13.4))], [3, crest(0.8, 13)], [1, all(belt(-7.6, 1.4, 0.06), aft(36))], [2, line(all(over(4.9), aft(22), belt(8.8, 3.4)), 0.2)], [1, under(-9.9)]], number: '#121a2c' },
  'Kimi Antonelli': { ink: ['#f4f5f6', '#e1392f', '#0b9a55', '#2f7fd6', '#6b46c8'], layers: [[3, crest(4.2)], [4, all(over(12.6), crest(4.2))], [1, line(crest(4.2), 0.25, 0.7)], [1, all(aft(74), belt(3.4, 2.6))], [2, all(aft(70), belt(-1.6, 1.4, -0.08))], [2, all(belt(-6.2, 0.8, 0.1), aft(30))], [1, all(belt(-9, 0.6, 0.1), aft(30))], [3, all(belt(-7.7, 0.4, 0.1), aft(44))]], number: '#14204a' },
  'Lewis Hamilton': { ink: ['#ffd91a', '#d8202c', '#f4b400'], layers: [[1, line(all(over(5.6), fore(38)), 0.18)], [1, line(belt(7.2, 1.7, -0.16), 0.15)], [1, all(belt(1.4, 0.18, -0.2), aft(84))], [1, all(belt(-1.2, 0.18, -0.2), aft(84))], [2, over(13.8)], [1, all(belt(-6, 0.22, 0.16), aft(24))], [1, belt(-9.8, 0.45)]], number: '#d8202c' },
  'Charles Leclerc': { ink: ['#f5f6f7', '#dd1f2b', '#8fd0ee', '#22242b'], layers: [[1, over(3.4, -0.06)], [0, crest(1.1, 9.4)], [2, line(over(3.4, -0.06), 0.22, 0.5)], [1, line(over(3.4, -0.06), 0.25, 1.4)], [1, all(under(-6.2, 0.16), aft(66))], [2, line(all(under(-6.2, 0.16), aft(66)), 0.18, 0.5)], [1, belt(-9.9, 0.4)]], number: '#22242b', at: [116, 0.2] },
  'Alexander Albon': { ink: ['#d6dbe2', '#f3f5f8', '#1a2f7c', '#14171e', '#9aa3b0'], layers: [[1, all(over(5), fore(70))], [2, all(over(12.2), aft(0))], [3, all(crest(1.2, 9))], [4, all(aft(56), belt(5.6, 1.2, -0.2))], [3, line(all(aft(56), belt(5.6, 1.2, -0.2)), 0.2)], [4, all(belt(-6.6, 1.6, 0.14), aft(46))], [3, line(all(belt(-6.6, 1.6, 0.14), aft(46)), 0.2)], [3, belt(-9.8, 0.5)]], number: '#14171e' },
  'Carlos Sainz': { ink: ['#1b3fa6', '#e2231f', '#ffc91c', '#142a6e'], layers: [[1, all(belt(0, 6.2, -0.08), aft(46))], [2, all(belt(3.2, 1.6, -0.34), aft(70))], [2, all(belt(-4.6, 1.3, -0.3), aft(70))], [1, all(under(JAW), fore(20, -1))], [3, all(belt(-7.4, 1.8), fore(48))], [1, belt(-9.6, 0.7)], [2, crest(0.7, 12)]], number: '#f6f7f9' },
  'Liam Lawson': { ink: ['#f5f4f5', '#ef6fb2', '#f8b9d8', '#141b38', '#f7c51e'], layers: [[2, all(over(5.4), swirl(2.2, 0.34))], [1, all(belt(9.4, 0.8, -0.1), aft(18))], [3, crest(3)], [3, all(aft(60), belt(1.4, 5))], [1, all(under(JAW), swirl(2, 0.32))], [1, belt(-9.7, 0.4)], [4, spot(112, 2.6, 4)]] },
  'Arvid Lindblad': { ink: ['#eef2f5', '#b8f02a', '#2f9fe0', '#e8323c', '#141b38', '#f7c51e'], layers: [[2, all(over(8.6), aft(16))], [1, all(belt(8, 0.9, -0.16), aft(16))], [4, crest(3)], [4, all(aft(60), belt(1.4, 5))], [2, all(under(JAW), aft(12, -1))], [1, all(belt(-7, 0.6, 0.2), aft(16))], [3, under(-8.6)], [5, spot(112, 2.6, 4)]] },
  'Fernando Alonso': { ink: ['#1c74cf', '#ffe11e', '#3fb1ea', '#e5402b'], layers: [[2, all(belt(8, 1.8, -0.1), aft(28))], [1, line(all(belt(8, 1.8, -0.1), aft(28)), 0.28)], [1, all(belt(3.2, 1.6, -0.2), aft(66))], [3, all(belt(0.4, 1.2, -0.2), aft(66))], [1, all(under(JAW), fore(40, 1))], [2, all(under(JAW), aft(40, 1))], [1, belt(-9.7, 0.6)], [1, crest(0.6, 11)]], number: '#ffffff' },
  'Lance Stroll': { ink: ['#101214', '#33383c', '#0b5a50', '#c8f528'], layers: [[1, all(aft(82), (_x, y, z) => tooth(y + 0.25 * z, 2.4) - 0.75, belt(3.4, 4.6, -0.12))], [2, all(over(13.2))], [2, belt(-9.6, 0.5)], [3, belt(-8.8, 0.12)]], number: '#e9ecee' },
  'Oliver Bearman': { ink: ['#1f3fae', '#d8f21c', '#f4f6f8', '#142a78'], layers: [[3, over(12.4)], [1, all(belt(8.4, 1.5, -0.1), aft(34))], [2, all(aft(74), belt(1.4, 3.9))], [0, all(aft(82), belt(1.4, 2.9))], [1, all(belt(-4.6, 0.6, 0.06), aft(40))], [1, all(under(JAW), fore(16))], [2, line(belt(-7.6, 1.2, 0.1), 0.16)], [1, belt(-9.8, 0.4)], [1, crest(0.6, 11.4)]], number: '#f4f6f8' },
  'Esteban Ocon': { ink: ['#e32a2c', '#f6f4f2', '#b3161c'], layers: [[2, over(13)], ...[[9.6, -0.1], [7.6, -0.14], [2.6, -0.2], [-0.2, -0.2]].map(([h, s]): [number, Shape] => [1, all(belt(h, 0.12, s), aft(h > 5 ? 24 : 82))]), [1, line(all(over(5.6), fore(30)), 0.12)], [1, all(belt(-6.8, 0.12, 0.2), aft(26))], [2, under(-9.7)]], number: '#f6f4f2' },
  'Gabriel Bortoleto': { ink: ['#f4f5f3', '#0b8f4c', '#ffd91c', '#14213f', '#d6a92e'], layers: [[4, all(over(11.8), (x, _y, z) => tooth(atan2(x, z), PI / 8) * 5 - 0.6)], [3, all(belt(6.6, 1.9, -0.06), aft(52))], [1, all(belt(5.8, 0.9), fore(46))], [2, all(belt(2, 1.2, -0.3), aft(72))], [1, all(belt(-0.8, 1.2, -0.3), aft(72))], [2, belt(-8.9, 0.3)], [1, belt(-9.8, 0.6)]], number: '#14213f' },
  'Nico Hülkenberg': { ink: ['#f2f2ef', '#b9bdc2', '#ff5a26', '#1a1c20'], layers: [[1, crest(4.6)], [2, line(crest(4.6), 0.16, 0.5)], [3, all((_x, y) => { const u = (nose - 150) * 0.21, v = y - 1.4, a = atan2(u, v), r = hypot(u, v); return r - 2.2 - 2.6 * cos(a * 2.5) ** 8; })], [0, (_x, y) => { const u = (nose - 150) * 0.21, v = y - 1.4, a = atan2(u, v), r = hypot(u, v); return r - 1.9 - 2.4 * cos(a * 2.5) ** 8; }], [2, all(belt(-5, 0.6), fore(26))], [2, all(belt(-8, 0.14, 0.1), aft(40))], [3, belt(-9.9, 0.4)]], number: '#1a1c20' },
  'Pierre Gasly': { ink: ['#54c3ea', '#8adcf4', '#f6f8fa', '#e5343a', '#1c45b4'], layers: [[1, (x, y, z) => tooth(y + 0.5 * z + 1.6 * sin(x * 0.4), 2.7) - 0.28], [4, crest(1.5, 8)], [2, crest(0.9, 8)], [3, crest(0.35, 8)], [1, under(-9.4)]], number: '#ffffff' },
  'Franco Colapinto': { ink: ['#f5f6f7', '#7cc8f0', '#ef5564', '#15181f'], layers: [[1, facet(3.2, 0.42)], [2, all(facet(3.2, 0.72), (x, y, z) => -facet(3.2, 0.42)(x, y, z))], [3, all(belt(5.6, 0.5), aft(46))], [2, all(belt(3.4, 1.1, -0.1), aft(74))], [1, all(belt(0.6, 1.1, -0.1), aft(74))], [1, all(belt(-3, 1, -0.1), aft(74))], [3, all(under(-5.2), fore(34, 1))], [2, all(under(-5.2), aft(34, 1), fore(52, 1))], [1, all(under(-5.2), aft(60, 1), fore(80, 1))], [2, belt(-9.8, 0.4)]], number: '#15181f' },
  'Valtteri Bottas': { ink: ['#15171b', '#2b7fd0', '#5a6068', '#8f969e'], layers: [[2, all(swirl(3.4, 0.2), over(-20))], [1, all(swirl(3.4, 0.09))], [0, all(crest(3.6, 4.7), fore(66))], [3, line(belt(1.4, 4.4, -0.1), 0.12)], [0, all(aft(84), belt(1.4, 3.4))], [1, belt(-9.8, 0.4)]], number: '#f1f3f5' },
  'Sergio Pérez': { ink: ['#14171b', '#b9f227', '#f4f5f4', '#6d7378'], layers: [[1, over(12)], [0, all(over(12), (x, _y, z) => tooth(x + 0.4 * z, 2) - 0.35)], [1, all(belt(5, 1.2, -0.12), aft(50))], [3, all(belt(2.2, 0.14, -0.2), aft(80))], [3, all(belt(0.6, 0.14, -0.2), aft(80))], [1, all(under(JAW), fore(38, -1))], [1, all(belt(-8.2, 0.5, 0.12), aft(30))], [2, belt(-9.9, 0.35)]], number: '#f4f5f4' },
};
const sign = (paint: readonly string[], number: number) => paint.join() + (number % 100);
let field: Map<string, Real> | undefined;
/** The drawn helmet of a real driver, found by the colours in the data. The editor cannot make the same three. */
const realOf = (look: Look) => (field ??= new Map(entries[4].flatMap((t) => t.drivers.flatMap((d): [string, Real][] => { const r = real[d.name.normalize('NFC')]; return r ? [[sign(d.helmet, d.number), r]] : []; })))).get(sign(look.paint, look.number));

const rgb = (hex: string) => hex.slice(1).match(/../g)!.map((v) => parseInt(v, 16));
const light = (hex: string) => { const [r, g, b] = rgb(hex); return r * 0.3 + g * 0.59 + b * 0.11 > 140; };
/** The three colours in use. Empty ones follow the team. */
export const helmetPaint = (look: Look, tier: number, team: number) => look.paint.map((x, i) => (/^#[0-9a-f]{6}$/i.test(x) ? x : [teamPaint(tier, team), '#f3f3ed', '#101421'][i]));

/** Paint the shell of a helmet. Shared by the race car, the menus and the editor. `fine` draws more dots for close views. */
export function paintHelmet(p: CanvasRenderingContext2D, look: Look, tier: number, seat: number, fine = 1) {
  const paint = helmetPaint(look, tier, seat), w = W * fine, h = H * fine, art = document.createElement('canvas');
  art.width = w; art.height = h;
  const q = art.getContext('2d')!, img = q.createImageData(w, h), px = img.data, soft = 0.09 / fine;
  const mine = realOf(look), layers = mine?.layers ?? (designs[look.helmet] ?? designs[0])[1], colours = (mine?.ink ?? paint).map(rgb), ground = mine ? 0 : 1;
  const turn = Array.from({ length: w }, (_, i) => { const a = ((i + 0.5) / w - 0.5) * 2 * PI; return [sin(a), cos(a), atan2(abs(12.3 * sin(a)), 14.8 * cos(a)) * 57.3]; });
  for (let j = 0, o = 0; j < h; j++) {
    const y = 15.8 - ((j + 0.5) / h) * 27, k = (y - 2.4) / 13.4, ring = y > 2.4 ? Math.sqrt(max(0, 1 - k * k)) : 1;
    for (let i = 0; i < w; i++, o += 4) {
      nose = turn[i][2];
      const x = 12.3 * ring * turn[i][0], z = 14.8 * ring * turn[i][1];
      let [r, g, b] = colours[ground];
      for (const [c, shape] of layers) {
        const t = min(1, max(0, 0.5 - shape(x, y, z) / soft / 2));
        if (!t) continue;
        const n = colours[c];
        r += (n[0] - r) * t; g += (n[1] - g) * t; b += (n[2] - b) * t;
      }
      px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255;
    }
  }
  q.putImageData(img, 0, 0);
  const at = (d: number, y: number) => [W / 2 + (d / 360) * W, ((15.8 - y) / 27) * H] as const;
  const under = (x: number, y: number) => { const o = (Math.round(y * fine) * w + Math.round(x * fine)) * 4; return px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11 > 140 ? '#11141a' : '#fafafa'; };
  p.drawImage(art, 0, 0, W, H);
  p.save();
  p.textAlign = 'center'; p.textBaseline = 'middle'; p.lineJoin = 'round';
  // racing number on both sides, behind the visor
  const text = String(look.number);
  if (!mine || mine.number) for (const s of [-1, 1]) {
    const [d, y] = mine?.at ?? [112, 2.5], [x, v] = at(s * d, y), face = mine?.number ?? (light(paint[0]) ? '#101318' : '#ffffff');
    p.font = `italic 900 ${mine ? 62 : 78}px "Saira Variable", Arial`;
    if (!mine) { p.strokeStyle = light(paint[0]) ? '#ffffff' : '#101318'; p.lineWidth = 13; p.strokeText(text, x, v); }
    p.fillStyle = face; p.fillText(text, x, v);
    if (d === 180) break;
  }
  // partners: over the visor, on the cheeks and above the number
  const team = teamOf(tier, seat), names = team.sponsors.filter((n) => n !== 'Shell'), bull = names.includes('Red Bull');
  const mark = (name: string, d: number, y: number, mw: number, mh: number, wide = 1, ink?: string) => { const [x, v] = at(d, y); p.save(); p.translate(x, v); p.scale(wide, 1); drawBrand(p, name, 0, 0, mw, mh, ink ?? under(x, v)); p.restore(); };
  mark(bull ? 'Red Bull' : tier === 4 && team.mark === 'MERCEDES' ? 'Mercedes star' : names[0], 0, 7.4, 74, 34, 1.15, bull ? '' : undefined);
  for (const s of [-1, 1]) {
    if (mine && bull) mark('Red Bull', s * 112, 1.2, 120, 74, 1, '');
    mark(names[1 % names.length], s * 62, 7.6, 78, 22, 1.2);
    mark(names[2 % names.length], s * 46, -7.4, 62, 18);
    if (mine) mark(names[3 % names.length], s * 92, -6.6, 66, 20);
  }
  p.restore();
}
/** Colour and partner of the sticker along the top of the visor. */
const strips: Record<string, [back: string, name: string]> = {
  WILLIAMS: ['#18a0dc', 'Barclays'], ALPINE: ['#14161c', 'MSC Cruises'], McLAREN: ['#f4f4f2', 'Mastercard'], AUDI: ['#f2f2f0', 'Audi'], 'RACING BULLS': ['#f4f4f2', 'Cash App'], 'RED BULL': ['#141c3c', 'Oracle'], 'ASTON MARTIN': ['#04594e', 'aramco'], HAAS: ['#f4f4f2', 'Haas Automation'], FERRARI: ['#f4f4f2', 'Richard Mille'], MERCEDES: ['#101216', 'Petronas'], CADILLAC: ['#111216', 'Cadillac'],
};
/** The visor sticker, on a clear sheet as wide as the shell art: 5 cm below the eyes to 7 above, bottom row first. */
export function paintVisor(p: CanvasRenderingContext2D, tier: number, team: number, w: number, h: number) {
  const t = teamOf(tier, team), side = t.sponsors.filter((n) => n !== 'Shell')[1], [back, name] = (tier === 4 && strips[t.mark]) || [t.trim === t.paint ? '#14161c' : light(t.paint) ? '#14161c' : '#f4f4f2', t.sponsors[0]], y = (cm: number) => ((cm + 5) / 12) * h, x = (d: number) => w / 2 + (d / 360) * w;
  p.clearRect(0, 0, w, h); p.fillStyle = back; p.beginPath();
  for (let d = -82; d <= 82; d += 4) p.lineTo(x(d), y(6));
  for (let d = 82; d >= -82; d -= 4) p.lineTo(x(d), y(3.1 - 0.000168 * d * d));
  p.fill();
  const ink = light(back) ? '#11141a' : '#fafafa';
  for (const [d, n] of [[0, t.sponsors.includes(name) || strips[t.mark] ? name : t.mark], [-50, side ?? name], [50, side ?? name]] as const) { p.save(); p.translate(x(d), y(3.75 - 0.00016 * d * d)); p.scale(1, -1); drawBrand(p, n, 0, 0, (d ? 0.055 : 0.11) * w, (0.95 / 12) * h, ink); p.restore(); }
}
