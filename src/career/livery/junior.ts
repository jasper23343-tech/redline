import { brands } from '../brand';
import { teamOf } from '../state';
import type { Charts, Fill, Pen, Point, Type } from './core';

// Painted after photographs of the 2026 cars. Shapes are drawn once, over the Dallara F2 seen from the side, and moved to the
// landmarks of each car: nose tip, front axle, sidepod inlet, airbox, end of the engine cover, end of the sidepod, tail.
const REAL = [-2.63, -1.45, -0.57, 0.18, 1.17, 1.35, 2.2], TALL = [0, 0.65, 0.76, 1.1];
const LONG = [[], [-2.5, -1.4, -0.42, 0.29, 1.45, 1.52, 2.04], [-2.585, -1.44, -0.26, 0.375, 1.1, 1.24, 2.36], [-2.76, -1.45, -0.5, 0.36, 1.28, 1.4, 2.45]];
const HIGH = [[], [0, 0.53, 0.66, 0.95], [0, 0.62, 0.7, 1.02], [0, 0.62, 0.71, 1.02]];
const bend = (v: number, from: number[], to: number[]) => { let i = 0; while (i < from.length - 2 && v > from[i + 1]) i++; return to[i] + ((v - from[i]) * (to[i + 1] - to[i])) / (from[i + 1] - from[i]); };
const CARBON = '#17191d', WHITE = '#f3f4f5', YELLOW = '#ffd400';
/** Middle of the rear endplate and of the front one, [z, y, width, height]. */
const REAR = [[], [1.8, 0.8, 0.3, 0.3], [2.08, 0.78, 0.26, 0.34], [2.12, 0.74, 0.36, 0.3]], FRONT = [[], [-2.37, 0.16, 0.28, 0.13], [-2.28, 0.21, 0.34, 0.12], [-2.3, 0.22, 0.4, 0.14]];

type Car = { p: Pen; c: Charts; k: number; n: string };
type Paint = Fill | ((pen: Pen, chart: string) => Fill);
type Art = (q: Car) => void;
const z = (q: Car, v: number) => bend(v, REAL, LONG[q.k]), y = (q: Car, v: number) => bend(v, TALL, HIGH[q.k]);
const fit = (q: Car, l: Point[]) => l.map(([a, b]): Point => [z(q, a), y(q, b)]);
const side = (q: Car, key: string, l: Point[], fill: Paint, smooth = false) => q.c.panel(q.p, key, fit(q, l), fill, { smooth });
const line = (q: Car, l: Point[], w: number, colour: string, smooth = true) => q.c.line(q.p, 'body sides', fit(q, l), w, colour, smooth);
/** The real logo when there is one, or set type in the partner's manner. Place in the drawing's metres, size in the car's. */
function mark(q: Car, brand: string, a: number, b: number, w: number, h: number, tint: string | undefined = WHITE, o: Type & { words?: string } = {}) { stick(q, brand, 'body sides', z(q, a), y(q, b), w, h, tint, o); }
function stick(q: Car, brand: string, where: string, a: number, b: number, w: number, h: number, tint: string | undefined = WHITE, o: Type & { words?: string } = {}) {
  if (brands[brand]?.file) q.c.logo(q.p, brand, where, a, b, w, h, { ...o, tint: tint || undefined });
  else q.c.text(q.p, o.words ?? brand, where, a, b, w, h * 0.74, { weight: 700, ...o, tint: tint || WHITE });
}
/** Two or three lines of small type. */
const block = (q: Car, words: string[], a: number, b: number, w: number, h: number, tint: string, o: Type = {}) => words.forEach((t, i) => q.c.text(q.p, t, 'body sides', z(q, a), y(q, b) - (i - (words.length - 1) / 2) * h * 1.5, w, h, { weight: 700, tint, ...o }));
const all = (q: Car, colour: string, rough = 0.24, metal = 0.2) => { q.c.flood(q.p, 'body all', colour); q.c.flood(q.p, 'underside', CARBON); q.c.finish = { rough, metal }; };
/** The lip around the sidepod mouths, which the nose hides from the stencils. */
const mouth = (q: Car, colour: string, top = colour) => { for (const s of [-1, 1]) { q.c.shape(q.p, 'body front', [[s * 0.27, 0], [s * 0.27, 0.5], [s, 0.5], [s, 0]], colour); q.c.shape(q.p, 'body front', [[s * 0.27, 0.5], [s * 0.27, 0.66], [s, 0.66], [s, 0.5]], top); } };
const halo = (q: Car, colour: string) => { q.c.cover.halo = true; q.c.flood(q.p, 'halo all', colour); };
function pirelli(q: Car, a: number, b: number, w: number, where: string, plain = false) {
  if (!plain) q.c.on(q.p, where, () => { q.p.fillStyle = YELLOW; q.p.fillRect(a - w / 2, b - w * 0.14, w, w * 0.28); });
  stick(q, 'Pirelli', where, a, b, w * 0.9, w * 0.2, plain ? WHITE : '#d8151c');
}
type Wings = { plate?: string; low?: string; front?: string; flap?: string; board?: string; tint?: string; name?: string; rear?: string; plain?: boolean; partner?: string };
/** Front endplates with the tyre maker, rear endplates with the number, the board across the rear wing. */
function wings(q: Car, o: Wings) {
  const { p, c, k, n } = q; c.cover.frontwing = c.cover.rearwing = true;
  c.flood(p, 'frontwing all', o.front ?? CARBON); c.flood(p, 'frontwing sides', o.low ?? o.front ?? CARBON);
  c.flood(p, 'rearwing all', o.board ?? CARBON); c.flood(p, 'rearwing sides', o.plate ?? CARBON);
  const [a, b, w] = REAR[k], [d, e, f] = FRONT[k];
  if (k === 1) {
    c.on(p, 'rearwing sides', () => { p.fillStyle = WHITE; p.fillRect(a - 0.13, b - 0.055, 0.26, 0.14); });
    c.text(p, n, 'rearwing sides', a, b + 0.015, 0.2, 0.1, { weight: 850, tint: '#111', stretch: 'expanded' });
    pirelli(q, a, b + 0.125, 0.2, 'rearwing sides'); stick(q, 'Tatuus', 'rearwing sides', a, b - 0.1, 0.2, 0.04);
  } else {
    c.text(p, n, 'rearwing sides', a, b, w, k === 2 ? 0.17 : 0.15, { weight: 850, tint: o.tint ?? '#d5d8dc', slant: k === 2 ? 0 : 0.12 });
    if (o.partner) stick(q, o.partner, 'rearwing sides', a, b + (k === 2 ? 0.145 : 0.12), w * 0.8, 0.05, o.tint ?? WHITE);
  }
  pirelli(q, d + 0.03, e, f * 0.62, 'frontwing sides', o.plain);
  if (o.name) { stick(q, o.name, 'rearwing rear', 0, [0, 0.9, 0.93, 0.93][k], 0.62, 0.07, o.rear ?? WHITE); stick(q, o.name, 'rearwing front', 0, [0, 0.9, 0.93, 0.93][k], 0.62, 0.07, o.rear ?? WHITE); }
}
/** Partner names down the nose and the number, read from ahead. The F4 wears the maker's white number panel. */
function nose(q: Car, tint: string, names: string[]) {
  const { p, c, k, n } = q;
  if (k === 1) {
    c.shape(p, 'body top', [[-2.02, -0.1], [-1.66, -0.125], [-1.62, 0], [-1.66, 0.125], [-2.02, 0.1], [-2.05, 0]], '#0f1114');
    c.shape(p, 'body top', [[-1.94, -0.095], [-1.76, -0.105], [-1.76, 0.105], [-1.94, 0.095]], WHITE);
    c.text(p, n, 'body top', -1.85, 0, 0.17, 0.12, { read: 'front', weight: 850, tint: '#111', stretch: 'expanded' });
    stick(q, 'Tatuus', 'body top', -1.705, 0, 0.19, 0.05, WHITE, { read: 'front' }); stick(q, 'Abarth', 'body top', -1.985, 0, 0.12, 0.05, WHITE, { read: 'front' });
    names.forEach((t, i) => stick(q, t, 'body top', -2.2 - i * 0.12, 0, 0.13, 0.05, tint, { read: 'front' }));
    return;
  }
  c.text(p, n, 'body top', z(q, -1.62), 0, 0.2, 0.15, { read: 'front', weight: 850, tint });
  names.forEach((t, i) => stick(q, t, 'body top', z(q, -1.86 - i * 0.14), 0, 0.17 - i * 0.012, 0.055, tint, { read: 'front' }));
  stick(q, k === 3 ? 'Formula 2' : 'Formula 3', 'body top', z(q, -1.3), 0, 0.16, 0.1, tint, { read: 'front' });
}
/** A stripe along the top edge of the nose, from the tip to the cockpit. */
const shoulder = (q: Car, key: string, fill: Paint, from = -2.7, to = -0.62, wide = 0.05) =>
  side(q, key, [[from, 0.02 + ridge(from)], [-1.9, 0.02 + ridge(-1.9)], [-1.45, 0.02 + ridge(-1.45)], [to, 0.02 + ridge(to)], [to, ridge(to) - wide], [-1.45, ridge(-1.45) - wide], [-1.9, ridge(-1.9) - wide], [from, ridge(from) - wide]], fill);
const ridge = (v: number) => bend(v, [-2.7, -2.2, -1.75, -1.45, -1, -0.5], [0.27, 0.385, 0.49, 0.545, 0.6, 0.615]);
/** Everything above or below the line along the nose. */
const upper = (q: Car, key: string, fill: Paint, to: number, drop = 0.05) => side(q, key, [[-2.9, 0.25 - drop], [-2.2, ridge(-2.2) - drop], [-1.75, ridge(-1.75) - drop], [-1.45, ridge(-1.45) - drop], [to, ridge(to) - drop], [to, 0.95], [-2.9, 0.95]], fill);

const aix: Art = (q) => {
  const green = '#45c321', dark = '#15181f', { p, c, k } = q;
  all(q, green, 0.25, 0.1); wings(q, { plate: green, low: green, board: green, tint: k === 2 ? '#101317' : '#e9eee9', name: 'AIX', rear: dark, partner: 'TotalAV' }); halo(q, green);
  side(q, 'aix-tail', [[1.3, 0.92], [1.12, 0.74], [0.93, 0.57], [0.78, 0.36], [0.6, 0.02], [2.6, 0.02], [2.6, 0.92]], dark);
  side(q, 'aix-inlet', [[-0.75, 0.42], [-0.35, 0.4], [-0.1, 0.12], [-0.05, 0], [-0.75, 0]], dark);
  mouth(q, green);
  // the eye on the engine cover
  c.on(p, 'body sides', () => {
    p.translate(z(q, 0.77), y(q, 0.77)); p.scale(k === 3 ? 1.15 : 1, 1); p.rotate(-0.22);
    const blob = (r: number, h: number, turn: number, colour: string) => { p.fillStyle = colour; p.beginPath(); for (let i = 0; i <= 48; i++) { const t = (i / 48) * 6.2832, m = 1 + 0.16 * Math.sin(3 * t + turn) + 0.09 * Math.sin(5 * t - turn * 2); p.lineTo(Math.cos(t) * r * m, Math.sin(t) * h * m); } p.fill(); };
    blob(0.255, 0.155, 0.4, '#7a3fc0'); blob(0.24, 0.142, 0.7, '#f08a2a'); blob(0.215, 0.124, 1.2, '#f9d9a8'); blob(0.198, 0.11, 1.9, '#d6519f'); blob(0.18, 0.096, 2.3, '#f6a94a'); blob(0.166, 0.084, 0.2, '#5b4cc9');
    p.beginPath(); p.moveTo(-0.15, -0.012); p.quadraticCurveTo(-0.01, 0.13, 0.15, 0.012); p.quadraticCurveTo(0.0, -0.12, -0.15, -0.012); p.fillStyle = '#f8f4ec'; p.fill(); p.save(); p.clip();
    for (const [r, t] of [[0.066, '#0d4f86'], [0.056, '#3aa7dc'], [0.03, '#0a0c10']] as const) { p.fillStyle = t; p.beginPath(); p.arc(0, 0.004, r, 0, 7); p.fill(); }
    p.fillStyle = '#fff'; p.beginPath(); p.arc(0.022, 0.03, 0.011, 0, 7); p.fill(); p.restore();
  });
  if (k === 3) block(q, ['ADVANCE', 'CONSTRUCTION SCOTLAND'], 0.3, 0.3, 0.55, 0.05, dark); else { stick(q, 'AIX Investment Group', 'body sides', z(q, -0.1), y(q, 0.42), 0.46, 0.15, dark); }
  block(q, ['METRO', 'SUPPLY CHAIN'], 1.12, 0.3, 0.26, 0.032, WHITE); block(q, ['AFS'], 0.12, 0.69, 0.13, 0.045, dark); block(q, ['JMS'], 0.36, 0.69, 0.13, 0.045, dark); block(q, ['ADIF'], -0.85, 0.5, 0.2, 0.045, dark);
  nose(q, dark, ['AIX', 'TotalAV', 'Virtex']);
};

const art: Art = (q) => {
  const black = '#15171c', red = '#e3141c', { k } = q;
  all(q, black, 0.3, 0.35); wings(q, { tint: k === 2 ? WHITE : '#dfe2e6', name: 'ART', partner: 'Yacco', front: black, plate: black });
  shoulder(q, 'art-nose', red, -2.75, -0.6, 0.085);
  mouth(q, black); side(q, 'art-slash', [[0.6, 0.585], [0.9, 0.55], [1.02, 0.42], [1.24, 0.1], [0.94, 0.08], [0.82, 0.36]], red);
  if (k === 2) {
    side(q, 'art-cover', [[0.28, 1.15], [0.2, 0.92], [0.5, 0.82], [1.3, 0.76], [1.4, 1.15]], red);
    q.c.shape(q.p, 'rearwing sides', [[1.8, 0.4], [1.8, 0.77], [2.5, 0.95], [2.5, 0.4]], red); q.c.text(q.p, q.n, 'rearwing sides', REAR[2][0], REAR[2][1] - 0.02, 0.26, 0.17, { weight: 850 });
    q.c.text(q.p, 'Honda', 'body sides', z(q, -0.1), y(q, 0.42), 0.5, 0.1, { stretch: 'expanded', weight: 750 }); block(q, ['HRS'], 0.74, 0.88, 0.26, 0.07, WHITE, { slant: 0.2 }); mark(q, 'Richard Mille', 0.55, 0.68, 0.36, 0.04);
  } else {
    q.c.on(q.p, 'body sides', () => { q.p.fillStyle = red; q.p.fillRect(z(q, 0.02), y(q, 0.14), 0.6, 0.085); });
    q.c.text(q.p, 'AAS', 'body sides', z(q, 0.02) + 0.3, y(q, 0.37), 0.6, 0.15, { weight: 900, slant: 0.2 }); q.c.text(q.p, 'MOTORSPORT', 'body sides', z(q, 0.02) + 0.3, y(q, 0.14) + 0.043, 0.54, 0.05, { stretch: 'expanded' });
    block(q, ['bangchak'], 0.58, 0.9, 0.42, 0.055, '#56c26a'); mark(q, 'Richard Mille', 0.66, 0.79, 0.44, 0.045); block(q, ['CTI'], -0.85, 0.44, 0.2, 0.075, WHITE);
  }
  nose(q, WHITE, ['ART', 'Richard Mille', 'Pirelli']);
};

const campos: Art = (q) => {
  const black = '#16171a', red = '#e0251b', gold = '#f6a21c', { k } = q;
  all(q, WHITE, 0.2, 0.05); halo(q, WHITE); wings(q, { tint: WHITE, name: 'Campos', partner: k === 2 ? 'Leader' : 'Heraldo', plate: black });
  side(q, 'cam-nose', [[-2.9, 0], [-2.9, 0.9], [-1.7, 0.9], [-1.35, 0.52], [-0.62, 0.56], [-0.46, 0.55], [-0.3, 0.4], [-0.08, 0.16], [0.06, 0.08], [0.1, 0]], black);
  shoulder(q, 'cam-line', red, -2.75, -1.35, 0.04);
  mouth(q, WHITE); side(q, 'cam-flame1', [[0.62, 0], [0.82, 0.12], [1.02, 0.36], [1.24, 0.7], [1.5, 0.72], [1.5, 0]], red); side(q, 'cam-flame2', [[0.7, 0], [0.89, 0.12], [1.08, 0.36], [1.28, 0.66], [1.5, 0.66], [1.5, 0]], gold);
  side(q, 'cam-tail', [[0.8, 0], [0.96, 0.12], [1.13, 0.36], [1.32, 0.62], [2.6, 0.62], [2.6, 0]], black);
  side(q, 'cam-air', [[0.1, 0.9], [0.1, 1.2], [0.5, 1.2], [0.42, 0.98], [0.32, 0.9]], black);
  side(q, 'cam-spine1', [[0.3, 1.2], [0.36, 1.01], [0.8, 0.95], [1.3, 0.86], [1.3, 1.2]], red); side(q, 'cam-spine2', [[0.42, 1.2], [0.5, 1.03], [0.85, 0.98], [1.3, 0.89], [1.3, 1.2]], gold);
  if (k === 3) {
    q.c.on(q.p, 'body sides', () => { const p = q.p; p.translate(z(q, 0.26), y(q, 0.27)); for (const [s, t] of [[-0.1, '#6d7276'], [0.03, red]] as const) { p.fillStyle = t; p.beginPath(); p.moveTo(s - 0.13, 0); p.lineTo(s, 0.24); p.lineTo(s + 0.15, 0); p.lineTo(s + 0.06, 0); p.lineTo(s, 0.11); p.lineTo(s - 0.05, 0); p.fill(); } });
    block(q, ['ALESSANDROS'], 0.28, 0.19, 0.66, 0.065, red, { weight: 850 }); block(q, ['HERALDO', 'MEDIA GROUP'], 0.62, 0.84, 0.3, 0.036, black); block(q, ['Fipresta', 'telcel'], -0.86, 0.44, 0.27, 0.05, WHITE);
  } else { block(q, ['CAMPOS'], -0.05, 0.47, 0.42, 0.085, black, { weight: 900, slant: 0.15 }); block(q, ['BLINKER'], -0.86, 0.34, 0.24, 0.045, WHITE); }
  block(q, ['GRIFFINCORE'], 0.05, 0.69, 0.4, 0.045, '#7d8288', { weight: 500 });
  nose(q, WHITE, ['Campos', 'Heraldo', 'Pirelli']);
};

const dams: Art = (q) => {
  const { p, c, k } = q, navy = k === 2 ? '#122a63' : '#10254f', light = k === 2 ? '#3f86e6' : '#5aa9e6';
  all(q, navy, 0.24, 0.3); wings(q, { plate: k === 2 ? '#2c6fe0' : navy, low: navy, board: navy, name: 'DAMS', tint: WHITE, plain: true }); 
  side(q, 'dam-nose', [[-2.25, 0], [-1.95, 0.9], [-1.62, 0.9], [-1.85, 0]], light); side(q, 'dam-nose2', [[-1.35, 0], [-1.2, 0.9], [-0.8, 0.9], [-1.02, 0]], light);
  side(q, 'dam-pod', [...(k === 2 ? [[-0.5, 0], [-0.42, 0.42], [-0.1, 0.62], [0.24, 0.74]] : [[-0.12, 0], [-0.04, 0.46], [0.18, 0.72]]) as Point[], [0.48, 0.86], [0.62, 1.2], [1.6, 1.2], [1.6, 0.62], [1.18, 0.58], [0.98, 0.12], [0.94, 0]], light);
  // zebra on the spine and the nose
  c.on(p, 'body sides', () => { p.strokeStyle = navy; p.lineWidth = 0.022; for (let i = 0; i < 9; i++) { const a = z(q, 0.62) + i * 0.085, b = y(q, 1.05) - i * 0.028; p.beginPath(); p.moveTo(a, b + 0.03); p.lineTo(a + 0.03, b - 0.04 - (i % 3) * 0.02); p.lineTo(a + 0.075, b - 0.05 - (i % 2) * 0.02); p.stroke(); } });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) c.line(p, 'body top', [[z(q, -2.5) + i * 0.075, s * 0.012], [z(q, -2.44) + i * 0.075, s * (0.05 + i * 0.008)], [z(q, -2.4) + i * 0.075, s * 0.2]], 0.02, light);
  if (k === 3) { c.on(p, 'body sides', () => { p.strokeStyle = WHITE; p.lineWidth = 0.018; p.strokeRect(z(q, 0.04), y(q, 0.36), 0.56, 0.15); }); c.text(p, 'ER-HO', 'body sides', z(q, 0.04) + 0.28, y(q, 0.36) + 0.075, 0.48, 0.105, { weight: 850 }); block(q, ['BYGG'], 0.3, 0.27, 0.3, 0.07, WHITE); block(q, ['VOLITO'], 0.76, 0.8, 0.36, 0.055, WHITE, { weight: 500, space: 0.1 }); block(q, ['dpf', 'T633'], -0.88, 0.42, 0.28, 0.06, WHITE); }
  else { q.c.text(p, 'Cetilar', 'body sides', z(q, -0.1), y(q, 0.45), 0.5, 0.1, { tint: '#0a1838', slant: 0.15, tilt: -0.08 }); q.c.text(p, 'racing', 'body sides', z(q, 0.02), y(q, 0.32), 0.24, 0.05, { tint: '#0a1838', slant: 0.15, tilt: -0.08 }); block(q, ['Apportal'], 0.68, 0.83, 0.34, 0.06, '#0a1838'); block(q, ['CLASANOIRE'], -0.88, 0.45, 0.28, 0.035, WHITE); }
  mark(q, 'Lucas Oil', 0.28, 0.17, 0.26, 0.06); mark(q, 'DAMS', 0.3, 0.95, 0.15, 0.05); nose(q, WHITE, ['DAMS', 'Lucas Oil', 'Pirelli']);
};

function chequer(q: Car, a: number, b: number, nx: number, ny: number, s: number, tilt: number, colour: string) {
  q.c.on(q.p, 'body sides', () => { const p = q.p; p.translate(z(q, a), y(q, b)); p.rotate(tilt); p.fillStyle = colour; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i + j) % 2) p.fillRect(i * s * 1.5, j * s, s * 1.5, s); });
}
const hitech: Art = (q) => {
  const black = '#17181c', red = '#e2161c', { p, c, k } = q, silver = k === 2 ? '#b4b9bf' : '#b7b6cb';
  all(q, silver, 0.26, 0.55); wings(q, { name: 'Hitech', tint: '#c9ccd4', partner: k === 3 ? 'IFS' : undefined });
  if (k === 3) {
    side(q, 'hit-nose', [[-2.9, 0], [-2.9, 0.9], [-2.12, 0.9], [-2.0, 0]], black); side(q, 'hit-low', [[-2.1, 0], [-1.98, 0.3], [-1.2, 0.36], [-0.62, 0.36], [-0.5, 0.28], [-0.1, 0.14], [0.9, 0.12], [1.05, 0]], black);
    side(q, 'hit-air', [[0.1, 0.8], [0.1, 1.2], [0.48, 1.2], [0.34, 0.8]], black); side(q, 'hit-spine', [[0.4, 1.2], [0.42, 1.03], [1.35, 0.84], [1.35, 1.2]], black);
    chequer(q, 0.46, 1.0, 7, 2, 0.045, -0.17, black); chequer(q, 0.95, 0.4, 5, 5, 0.05, -0.08, black); side(q, 'hit-tail', [[1.3, 0.8], [1.28, 0.2], [2.6, 0.2], [2.6, 0.8]], black);
    c.text(p, 'TWG', 'body sides', z(q, 0.14), y(q, 0.4), 0.72, 0.21, { tint: '#0d0e10', weight: 800, font: 'Georgia, serif' });
    c.on(p, 'body sides', () => { p.translate(z(q, 0.62), y(q, 0.4)); p.strokeStyle = '#0d0e10'; p.lineWidth = 0.02; for (const r of [0.1, 0.055]) { p.beginPath(); p.moveTo(-r, 0.03); p.lineTo(-r * 0.6, 0.09); p.lineTo(r * 0.6, 0.09); p.lineTo(r, 0.03); p.lineTo(0, -r); p.closePath(); p.stroke(); } });
    block(q, ['GAINBRIDGE'], -0.88, 0.5, 0.34, 0.05, black); block(q, ['Claro'], 0.37, 0.88, 0.17, 0.05, WHITE);
  } else {
    side(q, 'hit3-low', [[-2.9, 0], [-2.9, 0.22], [-2.2, 0.33], [-1.45, 0.42], [-0.6, 0.43], [-0.35, 0.36], [0.3, 0.3], [0.85, 0.26], [1.35, 0.22], [1.6, 0]], black);
    line(q, [[-2.7, 0.24], [-2.2, 0.34], [-1.45, 0.43], [-0.6, 0.44], [-0.35, 0.37], [0.3, 0.31], [0.85, 0.27], [1.35, 0.23]], 0.022, red);
    side(q, 'hit3-fin', [[0.42, 1.2], [0.52, 1.02], [0.8, 0.93], [1.35, 0.8], [1.35, 1.2]], red); side(q, 'hit3-air', [[0.1, 0.99], [0.1, 1.2], [0.34, 1.2], [0.3, 0.99]], black);
    c.text(p, 'G', 'body sides', z(q, -0.28), y(q, 0.42), 0.36, 0.17, { weight: 900, slant: 0.45, tint: '#0c0d0f', stretch: 'expanded', line: WHITE, lineWidth: 0.05 }); c.text(p, 'R', 'body sides', z(q, -0.28) + 0.25, y(q, 0.42), 0.34, 0.17, { weight: 900, slant: 0.45, tint: red, stretch: 'expanded', line: WHITE, lineWidth: 0.05 });
    block(q, ['TOYOTA', 'GAZOO Racing'], 0.06, 0.69, 0.28, 0.034, black);
  }
  nose(q, k === 3 ? WHITE : black, ['Hitech', 'TWG AI', 'Pirelli']);
};

const invicta: Art = (q) => {
  const yellow = '#f4e614', black = '#1b1c1f';
  all(q, yellow, 0.22, 0.05); wings(q, { plate: black, tint: yellow, name: 'Invicta', low: black, partner: 'ueno bank' });
  side(q, 'inv-low', [[-2.9, 0], [-2.9, 0.18], [-2.2, 0.29], [-1.45, 0.42], [-0.62, 0.44], [-0.5, 0.5], [-0.35, 0.32], [-0.1, 0.13], [0.9, 0.1], [1.3, 0.3], [2.6, 0.3], [2.6, 0]], black);
  for (const d of [0.045, 0.085]) line(q, [[-2.3, 0.3 + d], [-1.45, 0.42 + d], [-0.7, 0.44 + d]], 0.016, black);
  mouth(q, yellow); side(q, 'inv-air', [[0.1, 0.84], [0.1, 1.2], [0.44, 1.2], [0.4, 0.9], [0.3, 0.84]], black);
  // map lines over the back of the cover
  q.c.on(q.p, 'body sides', () => { const p = q.p; p.strokeStyle = '#6d680f'; p.lineWidth = 0.006; for (let i = 0; i < 9; i++) { p.beginPath(); p.moveTo(z(q, 0.85), y(q, 0.95) - i * 0.055); for (let j = 1; j < 7; j++) p.lineTo(z(q, 0.85) + j * 0.1, y(q, 0.95) - i * 0.055 - j * 0.012 + Math.sin(i * 2.1 + j * 1.7) * 0.03); p.stroke(); } });
  q.c.text(q.p, 'INVICTA', 'body sides', z(q, 0.68), y(q, 0.89), 0.58, 0.085, { font: 'Georgia, serif', weight: 700, tint: black, tilt: -0.13 });
  q.c.text(q.p, 'ueno', 'body sides', z(q, 0.12), y(q, 0.42), 0.56, 0.12, { tint: black, weight: 850 }); q.c.text(q.p, 'bank', 'body sides', z(q, 0.26), y(q, 0.28), 0.28, 0.075, { tint: black, weight: 850 });
  block(q, ['KOTINOS'], 0.7, 0.3, 0.26, 0.05, black, { weight: 600 }); block(q, ['PARAGUAY'], -0.9, 0.36, 0.26, 0.045, WHITE); block(q, ['NETLOGIC'], 0.5, 0.77, 0.26, 0.04, black, { slant: 0.2 }); block(q, ['INPASA'], 0.86, 0.75, 0.22, 0.045, black); mark(q, 'Puma', 1.0, 0.18, 0.14, 0.06);
  nose(q, black, ['Invicta', 'ueno bank', 'Pirelli']);
};

const mp: Art = (q) => {
  const orange = '#f87a12', black = '#17181b', { k } = q;
  all(q, orange, 0.24, 0.1); wings(q, { tint: k === 2 ? orange : '#cfd2d6', name: 'MP Motorsport', rear: orange, plate: black });
  side(q, 'mp-nose', [[-2.9, 0], [-2.9, 0.9], [-2.36, 0.9], [-2.2, 0.36], [-1.75, 0.4], [-1.4, 0.44], [-1.05, 0.34], [-1.15, 0]], black);
  side(q, 'mp-inlet', [[-0.95, 0.68], [-0.62, 0.68], [-0.44, 0.52], [-0.4, 0.34], [-0.05, 0.1], [0, 0], [-0.8, 0], [-0.62, 0.42]], black);
  mouth(q, orange); side(q, 'mp-chevron', [[0.42, 0.61], [0.58, 0.6], [0.94, 0.37], [0.5, 0.08], [0.24, 0.02], [0.76, 0.36]], black);
  side(q, 'mp-tail', [[1.0, 0.57], [1.6, 0.6], [2.6, 0.6], [2.6, 0], [0.86, 0], [1.2, 0.34]], black);
  side(q, 'mp-spine', [[0.36, 1.2], [0.44, 1.05], [0.9, 0.9], [1.12, 0.78], [1.6, 0.78], [1.6, 1.2]], black);
  if (k === 3) { q.c.text(q.p, 'ROFGO', 'body sides', z(q, 0.14), y(q, 0.39), 0.66, 0.095, { stretch: 'expanded', slant: 0.25, weight: 750 }); mark(q, 'Panoro Energy', 0.5, 0.9, 0.34, 0.05); mark(q, 'Prop.com', 0.62, 0.79, 0.46, 0.075); }
  else { q.c.text(q.p, 'MP', 'body sides', z(q, -0.1), y(q, 0.42), 0.4, 0.16, { weight: 900, slant: 0.2, tint: black }); block(q, ['MRB', 'Holding'], 0.62, 0.92, 0.28, 0.055, WHITE); mark(q, 'Prop.com', 0.58, 0.67, 0.36, 0.06); }
  block(q, ['itq'], -1.02, 0.52, 0.12, 0.05, WHITE); nose(q, WHITE, ['MP Motorsport', 'Prop.com', 'Panoro Energy']);
};

const prema: Art = (q) => {
  const red = '#e01119', green = '#0c8a3c', { k } = q;
  all(q, red, 0.22, 0.1); halo(q, red); wings(q, { plate: red, low: k === 1 ? CARBON : red, board: k === 1 ? red : CARBON, tint: WHITE, name: 'Prema', partner: k === 2 ? undefined : 'Puma' });
  side(q, 'pre-white', [[-2.35, 0.32], [-1.9, 0.38], [-1.45, 0.47], [-0.62, 0.5], [-0.2, 0.58], [0.4, 0.55], [0.86, 0.47], [0.95, 0], [2.6, 0], [2.6, 0.72], [1.4, 0.74], [0.6, 0.77], [0.1, 0.78], [-0.62, 0.72], [-1.45, 0.62], [-1.75, 0.5], [-2.2, 0.4]], WHITE);
  side(q, 'pre-top', [[-2.9, 0.9], [-2.2, 0.38], [-1.75, 0.475], [-1.45, 0.535], [-0.62, 0.61], [-0.62, 0.9]], red);
  side(q, 'pre-line', [[-2.35, 0.32], [-1.9, 0.38], [-1.45, 0.47], [-0.62, 0.5], [-0.62, 0.475], [-1.45, 0.43], [-1.75, 0.35], [-1.95, 0.12], [-2.12, 0.1]], green);
  side(q, 'pre-pod', [[0.9, 0.44], [1.2, 0.5], [2.6, 0.55], [2.6, 0], [1.02, 0]], green);
  mouth(q, red, k === 1 ? red : WHITE); side(q, 'pre-air', [[0.05, 0.79], [0.05, 1.2], [0.5, 1.2], [0.62, 0.79]], red); side(q, 'pre-edge', [[0.3, 1.2], [0.58, 0.79], [1.6, 0.76], [1.6, 1.2]], WHITE); side(q, 'pre-fin', [[0.36, 1.2], [0.63, 0.82], [1.6, 0.79], [1.6, 1.2]], green);
  if (k === 3) { mark(q, 'Quimicolor', 0.02, 0.68, 0.38, 0.05, '#1f3f9a'); block(q, ['SAGA'], 0.5, 0.735, 0.2, 0.045, '#151515', { weight: 900 }); block(q, ['PONY', 'malta'], 1.06, 0.3, 0.2, 0.055, WHITE, { slant: 0.2 }); mark(q, 'Prema', 0.18, 0.32, 0.6, 0.12); }
  else if (k === 2) { block(q, ['TONY QUINN'], 0.2, 0.69, 0.3, 0.045, '#151515'); block(q, ['CH2NGE'], 0.78, 0.88, 0.34, 0.06, WHITE); mark(q, 'Prema', -0.1, 0.38, 0.5, 0.1); }
  else { block(q, ['KAdermin'], 0.86, 0.86, 0.32, 0.05, WHITE); block(q, ['MIKOMED'], 0.24, 0.72, 0.4, 0.05, '#c0202a'); block(q, ['mikö'], 0.2, 0.3, 0.4, 0.1, WHITE); block(q, ['CETEA'], -0.9, 0.36, 0.3, 0.07, WHITE, { font: 'Georgia, serif' }); }
  mark(q, 'OMP', 0.7, 0.14, 0.12, 0.05); nose(q, WHITE, ['Prema', 'Puma', 'Pirelli']);
};

const rodin: Art = (q) => {
  const black = '#101317', { k, c, p } = q;
  all(q, black, 0.2, 0.35); halo(q, WHITE); wings(q, { tint: '#d9dde1', name: 'Rodin', plain: true });
  side(q, 'rod-cover', [[0.02, 0.775], [0.02, 1.2], [1.6, 1.2], [1.6, 0.8], [1.2, 0.8], [0.9, 0.74], [0.5, 0.74]], WHITE);
  c.region(p, 'rod-nose', (x, h, t) => (t > z(q, -0.62) ? -1 : Math.min(0.055 + (t + 2.6) * 0.03 - Math.abs(x), h - 0.2)), WHITE);
  if (k === 3) { block(q, ['ALL ROAD', 'MANAGEMENT'], -0.88, 0.47, 0.34, 0.042, WHITE); c.text(p, q.n, 'body sides', z(q, 0.86), y(q, 0.46), 0.26, 0.17, { weight: 850 }); block(q, ['RODIN'], 0.2, 0.36, 0.72, 0.11, '#c9ced4', { space: 0.25, weight: 500 }); block(q, ['ptc'], 0.5, 0.88, 0.16, 0.05, '#24282d'); }
  else {
    block(q, ['banco'], -0.24, 0.55, 0.2, 0.045, WHITE); c.text(p, 'BRB', 'body sides', z(q, 0.0), y(q, 0.4), 0.34, 0.13, { weight: 850 });
    c.on(p, 'body sides', () => { p.fillStyle = WHITE; p.fillRect(z(q, -0.32), y(q, 0.4) - 0.065, 0.17, 0.13); p.strokeStyle = black; p.lineWidth = 0.022; for (const s of [-1, 1]) { p.beginPath(); p.moveTo(z(q, -0.32) + 0.02, y(q, 0.4) - 0.05 * s); p.quadraticCurveTo(z(q, -0.32) + 0.085, y(q, 0.4) + 0.01 * s, z(q, -0.32) + 0.15, y(q, 0.4) + 0.05 * s); p.stroke(); } });
    // the bear over the engine cover
    c.on(p, 'body sides', () => { p.translate(z(q, 0.72), y(q, 0.88)); p.fillStyle = '#4a5058'; p.beginPath(); p.ellipse(0, 0, 0.13, 0.085, -0.15, 0, 7); p.fill(); p.fillStyle = WHITE; p.beginPath(); p.ellipse(0.035, -0.03, 0.095, 0.05, -0.15, 0, 7); p.fill(); p.fillStyle = '#4a5058'; p.beginPath(); p.ellipse(-0.06, 0.06, 0.03, 0.03, 0, 0, 7); p.fill(); });
  }
  nose(q, black, ['Rodin']);
};

const trident: Art = (q) => {
  const blue = q.k === 1 ? '#1d1a8e' : '#1a1f9c', red = '#ea1c22', { k } = q;
  all(q, red, 0.22, 0.15); halo(q, blue); wings(q, { plate: k === 2 ? blue : CARBON, low: k === 1 ? CARBON : blue, tint: WHITE, name: 'Trident', board: k === 1 ? red : CARBON, plain: k > 1 });
  if (k === 2) { q.c.shape(q.p, 'rearwing sides', [[1.8, 0.4], [1.8, 0.79], [2.5, 0.73], [2.5, 0.4]], red); q.c.line(q.p, 'rearwing sides', [[1.8, 0.79], [2.5, 0.73]], 0.014, WHITE); q.c.text(q.p, q.n, 'rearwing sides', REAR[2][0], REAR[2][1] + 0.02, 0.26, 0.17, { weight: 850 }); }
  const low: Point[] = [[-2.9, 0], [-2.9, 0.18], [-2.2, 0.31], [-1.45, 0.45], [-0.7, 0.5], [-0.5, 0.53], [0.0, 0.62], [0.6, 0.56], [1.2, 0.47], [2.6, 0.42]];
  side(q, 'tri-low', [...low, [2.6, 0]], blue); line(q, low.map(([a, b]): Point => [a, b + 0.008]), 0.018, WHITE);
  mouth(q, blue, k === 2 ? red : blue); side(q, 'tri-cover', [[0.2, 0.8], [0.2, 1.2], [1.6, 1.2], [1.6, 0.76], [0.9, 0.74]], WHITE); side(q, 'tri-air', [[0.05, 0.99], [0.05, 1.2], [0.42, 1.2], [0.36, 0.99]], red);
  if (k === 3) { mark(q, 'Waterford', 0.36, 0.35, 0.78, 0.13); block(q, ['SAFIN'], -0.88, 0.4, 0.3, 0.085, WHITE); mark(q, 'Zeus', 0.98, 0.6, 0.24, 0.06); block(q, ['ROCKINROMA'], 0.06, 0.69, 0.32, 0.045, WHITE); block(q, ['ECOMVEST'], 0.62, 0.87, 0.36, 0.055, '#1a1c22', { tilt: -0.12, weight: 600 }); }
  else if (k === 2) { q.c.text(q.p, 'BAYLIS &', 'body sides', z(q, -0.1), y(q, 0.48), 0.46, 0.075, { font: 'Georgia, serif', weight: 600 }); q.c.text(q.p, 'HARDING', 'body sides', z(q, -0.1), y(q, 0.36), 0.46, 0.075, { font: 'Georgia, serif', weight: 600 }); mark(q, 'Zeus', 1.05, 0.62, 0.18, 0.05); block(q, ['eplu'], 0.16, 0.7, 0.2, 0.06, WHITE); block(q, ['TRIDENT'], 0.7, 0.88, 0.36, 0.06, blue, { tilt: -0.1 }); }
  else { mark(q, 'Trident', 0.24, 0.34, 0.66, 0.13); block(q, ['TRIDENT'], 0.66, 0.86, 0.34, 0.05, blue, { tilt: -0.15 }); }
  mark(q, 'Sparco', 0.62, 0.16, 0.18, 0.045); nose(q, WHITE, ['Trident', 'Zeus', 'Pirelli']);
};

const amersfoort: Art = (q) => {
  const black = '#16181b', orange = '#f76b16', { p, c, k } = q;
  all(q, black, 0.3, 0.35); wings(q, { tint: k === 1 ? WHITE : '#cfd3d8', name: 'VAR', rear: orange, plate: black, plain: k > 1 });
  if (k === 1) {
    upper(q, 'var4-nose', orange, -0.75, 0.13); side(q, 'var4-dark', [[-2.9, 0], [-2.9, 0.16], [-2.2, 0.22], [-1.45, 0.45], [-0.9, 0.6], [-0.5, 0.62], [-0.5, 0]], black);
    c.region(p, 'var4-top', (x, _h, t) => (t > -0.6 ? -1 : 0.075 + (t + 2.5) * 0.045 - Math.abs(x)), black);
    side(q, 'var4-pod', [[-0.45, 0.63], [0.3, 0.71], [1.6, 0.56], [1.6, 0.49], [0.3, 0.65], [-0.45, 0.6]], orange);
    c.shape(p, 'rearwing sides', [[1.5, 0.9], [1.5, 1.1], [2.1, 1.1], [2.1, 0.88]], orange); pirelli(q, REAR[1][0], REAR[1][1] + 0.115, 0.2, 'rearwing sides');
    for (const [a, b] of [[0.18, 0.31], [-0.1, 0.71]] as const) block(q, ['OpenConsent'], a, b, 0.4, 0.055, WHITE);
    mark(q, 'VAR', 0.66, 0.86, 0.2, 0.06, orange);
  } else {
    upper(q, 'var-nose', orange, -0.75, 0.1); side(q, 'var-tip', [[-2.9, 0], [-2.9, 0.9], [-2.25, 0.9], [-2.1, 0]], black);
    side(q, 'var-pod', k === 2 ? [[-0.56, 0.6], [0.0, 0.62], [0.2, 0.57], [-0.2, 0.55], [-0.33, 0.46], [-0.28, 0.32], [-0.1, 0.04], [-0.3, 0.04], [-0.46, 0.34], [-0.54, 0.5]] : [[-0.42, 0.59], [0.12, 0.6], [0.5, 0.545], [0.08, 0.53], [-0.06, 0.46], [0.02, 0.32], [0.24, 0.04], [0.02, 0.04], [-0.2, 0.34], [-0.36, 0.5]], orange);
    // line work over the engine cover
    for (const l of [[[0.58, 0.98], [0.85, 0.9], [0.78, 0.82], [1.12, 0.77], [1.06, 0.68], [1.35, 0.62]], [[0.7, 0.97], [0.94, 0.85], [0.9, 0.79], [1.22, 0.74], [1.16, 0.6]], [[0.86, 0.94], [1.08, 0.82], [1.02, 0.73]]] as Point[][]) line(q, l, 0.013, orange, false);
    if (k === 3) { block(q, ['CORPORATIVO GTO'], 0.42, 0.24, 0.62, 0.055, '#8fb6cc'); c.on(p, 'body sides', () => { p.translate(z(q, 0.42), y(q, 0.34)); p.fillStyle = '#6fa3bf'; for (let i = 0; i < 3; i++) { p.beginPath(); p.moveTo(-0.08 + i * 0.05, 0.13); p.lineTo(-0.05 + i * 0.05, 0.13); p.lineTo(0.03 + i * 0.02, 0); p.lineTo(0, 0); p.fill(); } }); block(q, ['ACCT'], 0.62, 0.8, 0.24, 0.05, WHITE, { slant: 0.2 }); block(q, ['HEXACORE'], 0.52, 0.93, 0.26, 0.036, WHITE); }
    else { q.c.text(p, 'SYLA', 'body sides', z(q, 0.06), y(q, 0.38), 0.38, 0.115, { weight: 800 }); block(q, ['Holdings'], 0.1, 0.24, 0.24, 0.045, WHITE); block(q, ['Office & Style'], 0.5, 0.67, 0.34, 0.045, WHITE); block(q, ['FUDEAL', 'CREATION'], 1.0, 0.44, 0.26, 0.045, WHITE); }
    mark(q, 'VAR', -0.88, 0.5, 0.18, 0.06); mark(q, 'Milwaukee', 1.16, 0.22, 0.14, 0.05, '');
  }
  nose(q, WHITE, ['VAR', 'Pirelli']);
};

const jenzer: Art = (q) => {
  const black = '#17191d', blue = '#2f9be0', red = '#e4342a';
  all(q, black, 0.28, 0.3); wings(q, { name: 'Jenzer' });
  side(q, 'jen-red', [[-0.98, 0.9], [-0.92, 0.34], [-0.7, 0.32], [-0.56, 0.52], [0.1, 0.6], [0.72, 0.62], [1.02, 0.6], [1.6, 0.86], [1.6, 1.2], [-0.98, 1.2]], red);
  side(q, 'jen-blue', [[-0.9, 0.9], [-0.84, 0.36], [-0.72, 0.36], [-0.58, 0.55], [0.1, 0.63], [0.66, 0.66], [0.9, 0.66], [1.24, 1.2], [-0.9, 1.2]], blue);
  side(q, 'jen-air', [[0.1, 0.96], [0.1, 1.2], [0.42, 1.2], [0.36, 0.96]], black); side(q, 'jen-tip', [[-2.9, 0], [-2.9, 0.6], [-2.44, 0.6], [-2.4, 0]], blue);
  block(q, ['MOTOREX'], -0.32, 0.6, 0.3, 0.05, WHITE); mark(q, 'Jenzer', 0.3, 0.33, 0.64, 0.12); block(q, ['MOTOREX'], 0.66, 0.84, 0.32, 0.05, WHITE); block(q, ['POGONA'], -1.32, 0.42, 0.24, 0.05, WHITE);
  nose(q, WHITE, ['Jenzer', 'Pirelli']);
};

const race: Art = (q) => {
  const black = '#16181b', pink = '#f0457f', { p, c } = q;
  all(q, black, 0.26, 0.25); wings(q, { name: 'R-ace GP' });
  side(q, 'rgp-nose', [[-2.9, 0], [-2.9, 0.95], [-0.98, 0.95], [-0.86, 0.5], [-1.0, 0.36], [-1.35, 0.3], [-1.5, 0]], WHITE); side(q, 'rgp-edge', [[-0.98, 0.95], [-0.86, 0.5], [-0.8, 0.5], [-0.92, 0.95]], pink);
  side(q, 'rgp-tip', [[-2.34, 0], [-2.26, 0.6], [-2.14, 0.6], [-2.2, 0]], pink);
  c.region(p, 'rgp-panel', (x, _h, t) => (t < -2.16 || t > -1.02 ? -1 : Math.min(0.12 + (t + 2.16) * 0.03 - Math.abs(x), t + 2.16 - Math.abs(x) * 0.5)), black);
  side(q, 'rgp-pod', [[-0.5, 0.66], [-0.5, 0.36], [-0.3, 0.3], [0.24, 0.44], [0.1, 0.52], [-0.2, 0.6]], WHITE); side(q, 'rgp-cover', [[0.62, 0.82], [0.92, 0.95], [1.6, 0.78], [1.6, 0.66], [1.0, 0.66]], WHITE); side(q, 'rgp-slip', [[0.55, 0.82], [0.85, 0.97], [0.92, 0.95], [0.62, 0.82]], pink);
  mark(q, 'R-ace GP', 0.42, 0.31, 0.6, 0.12); block(q, ['RSUD'], -0.7, 0.36, 0.2, 0.07, WHITE, { weight: 500 }); mark(q, 'R-ace GP', 1.08, 0.79, 0.26, 0.05, black);
  nose(q, black, ['R-ace GP']);
};

const usracing: Art = (q) => {
  const dark = '#262a33', lime = '#25d060', { c, p } = q;
  all(q, dark, 0.26, 0.4); wings(q, { name: 'US Racing', low: CARBON });
  shoulder(q, 'usr-line', WHITE, -2.75, -0.75, 0.03); side(q, 'usr-tip', [[-2.9, 0], [-2.9, 0.6], [-2.48, 0.6], [-2.52, 0]], lime);
  side(q, 'usr-pod', [[-0.6, 0.72], [-0.6, 0.36], [-0.36, 0.3], [-0.16, 0.36], [0.16, 0.56], [0.3, 0.72]], WHITE); side(q, 'usr-side', [[-1.02, 0.6], [-0.92, 0.28], [-0.74, 0.28], [-0.84, 0.6]], WHITE);
  side(q, 'usr-air', [[0.1, 0.8], [0.1, 1.2], [0.4, 1.2], [0.3, 0.8]], WHITE); side(q, 'usr-air2', [[0.34, 1.2], [0.26, 0.8], [0.34, 0.8], [0.46, 1.2]], lime);
  for (const s of [-1, 1]) c.text(p, 'US', 'body top', 0.35, s * 0.52, 0.3, 0.13, { read: 'side', tint: lime });
  mark(q, 'US Racing', 0.5, 0.33, 0.66, 0.13); block(q, ['JHS'], 0.76, 0.84, 0.2, 0.07, WHITE); mark(q, 'Abarth', 1.12, 0.62, 0.14, 0.07);
  nose(q, WHITE, ['US Racing', 'Pirelli']);
};

const crews: Record<string, Art> = { aix, art, campos, dams, hitech, invicta, mp, prema, rodin, trident, var: amersfoort, vanamersfoort: amersfoort, jenzer, race, usracing };
export function paint(pen: CanvasRenderingContext2D, charts: Charts, tier: number, team: number, number: number): void {
  const { name, full } = teamOf(tier, team), tag = (name + full).toLowerCase().replace(/[^a-z]/g, ''), key = Object.keys(crews).find((n) => tag.startsWith(n));
  if (key) crews[key]({ p: pen, c: charts, k: tier, n: String(number) });
}
