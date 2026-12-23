import { brands } from '../brand';
import type { Charts, Pen, Point, Type } from './core';

// Painted after photographs of the 2026 cars. Side shapes are [z, y] in design metres: nose tip -2.43, front axle -1.7,
// sidepod inlet -0.55, airbox 0.3, rear axle 1.7, tail 2.15. The fit in the chart file moves them to the same places on the body. Betting, alcohol and tobacco partners of the real cars are left off.
const CARBON = '#15171b', WHITE = '#f4f5f6';
type Art = (p: Pen, c: Charts, n: string) => void;

/** The real logo when there is one, or set type in the partner's manner. */
function mark(p: Pen, c: Charts, brand: string, where: string, a: number, b: number, w: number, h: number, o: Type & { words?: string } = {}) {
  if (brands[brand]?.file) c.logo(p, brand, where, a, b, w, h, o);
  else c.text(p, o.words ?? brand, where, a, b, w, h * 0.72, { weight: 700, ...o });
}
/** Wings: main plane, flaps, endplates. The planes are carbon on the model, so they are painted here for every team. */
function wings(p: Pen, c: Charts, o: { front?: string; flap?: string; plate?: string; rear?: string; rearFlap?: string; rearPlate?: string; rearFront?: string }) {
  c.cover.frontwing = c.cover.rearwing = true;
  for (const v of ['top', 'front', 'rear']) c.flood(p, 'frontwing ' + v, o.front ?? CARBON);
  if (o.flap) { c.on(p, 'frontwing top', () => { p.fillStyle = o.flap!; p.fillRect(-2.245, -0.9, 0.2, 1.8); }, [-2.15, 0.5]); c.flood(p, 'frontwing rear', o.flap); }
  c.flood(p, 'frontwing sides', o.plate ?? CARBON);
  for (const v of ['top', 'front', 'rear']) c.flood(p, 'rearwing ' + v, o.rear ?? CARBON);
  // the flap stands above the main plane
  c.on(p, 'rearwing rear', () => { p.fillStyle = o.rearFlap ?? CARBON; p.fillRect(-0.6, 0.93, 1.2, 0.3); }, [0, 1.0]);
  c.on(p, 'rearwing front', () => { p.fillStyle = o.rearFront ?? o.rearFlap ?? CARBON; p.fillRect(-0.6, 0.93, 1.2, 0.3); }, [0, 1.0]);
  c.flood(p, 'rearwing sides', o.rearPlate ?? CARBON);
}
function halo(p: Pen, c: Charts, colour: string) { c.cover.halo = true; c.flood(p, 'halo all', colour); }
/** Partner names down the nose, read from ahead. */
function nose(p: Pen, c: Charts, tint: string, names: string[], from = -2.2, step = 0.085, w = 0.13, h = 0.045) {
  names.forEach((n, i) => mark(p, c, n, 'body top', from + i * step, 0, w + i * 0.012, h, { read: 'front', tint }));
}
const number = (p: Pen, c: Charts, n: string, at: string, a: number, b: number, h: number, o: Type) => c.text(p, n, at, a, b, h * 2.2, h, { weight: 900, ...o });
/** Three-pointed star. */
function star(p: Pen, x: number, y: number, r: number, turn = 0) {
  p.beginPath();
  for (let i = 0; i < 6; i++) { const a = turn + (i * Math.PI) / 3, k = i % 2 ? r * 0.17 : r; p.lineTo(x + Math.sin(a) * k, y + Math.cos(a) * k); }
  p.closePath(); p.fill();
}
/** The charging bull, head towards the nose, in a box len by len * 0.5 with its lower front corner at z, y. */
function bull(p: Pen, c: Charts, z: number, y: number, len: number, colour: string, tilt = 0, line?: string) {
  c.on(p, 'body sides', () => {
    p.translate(z, y); p.rotate(tilt); p.scale(len, len * 1.12); p.beginPath();
    p.moveTo(0.02, 0.2);
    p.bezierCurveTo(0.05, 0.26, 0.09, 0.3, 0.13, 0.31); // forehead
    p.bezierCurveTo(0.09, 0.35, 0.04, 0.35, 0.02, 0.4); // horn
    p.bezierCurveTo(0.09, 0.4, 0.15, 0.38, 0.19, 0.345);
    p.bezierCurveTo(0.27, 0.45, 0.37, 0.49, 0.46, 0.44); // hump
    p.bezierCurveTo(0.56, 0.38, 0.66, 0.4, 0.76, 0.375); // back
    p.bezierCurveTo(0.83, 0.36, 0.87, 0.4, 0.86, 0.47); // tail
    p.bezierCurveTo(0.92, 0.42, 0.93, 0.33, 0.86, 0.29);
    p.bezierCurveTo(0.9, 0.22, 0.95, 0.18, 1.0, 0.16); // hind leg
    p.lineTo(0.985, 0.06); p.lineTo(0.93, 0.03); p.lineTo(0.94, 0.12);
    p.bezierCurveTo(0.87, 0.13, 0.8, 0.15, 0.75, 0.19);
    p.bezierCurveTo(0.77, 0.11, 0.83, 0.07, 0.86, 0.04); p.lineTo(0.79, -0.03); p.lineTo(0.76, 0.0);
    p.bezierCurveTo(0.7, 0.06, 0.67, 0.12, 0.62, 0.18);
    p.bezierCurveTo(0.53, 0.14, 0.45, 0.13, 0.39, 0.15); // belly
    p.bezierCurveTo(0.35, 0.09, 0.27, 0.07, 0.21, 0.085); p.lineTo(0.17, 0.02); p.lineTo(0.12, 0.03); p.lineTo(0.15, 0.13);
    p.bezierCurveTo(0.2, 0.14, 0.25, 0.15, 0.28, 0.19);
    p.bezierCurveTo(0.21, 0.17, 0.15, 0.17, 0.11, 0.2);
    p.bezierCurveTo(0.08, 0.17, 0.04, 0.16, 0.02, 0.2);
    p.closePath(); if (line) { p.strokeStyle = line; p.lineWidth = 0.02; p.stroke(); } p.fillStyle = colour; p.fill();
  }, [z + len / 2, y + len * 0.28]);
}

const williams: Art = (p, c, n) => {
  const blue = '#1a7cc2', navy = '#1d1f8c';
  c.flood(p, 'body all', blue); c.finish = { rough: 0.2, metal: 0.3 };
  wings(p, c, { rearPlate: navy }); halo(p, c, CARBON);
  c.panel(p, 'wil-low', [[-2.6, -0.1], [-2.6, 0.135], [-2.1, 0.255], [-1.6, 0.36], [-1.1, 0.425], [-0.75, 0.47], [-0.6, 0.66], [-0.34, 0.62], [-0.44, 0.5], [-0.42, 0.3], [-0.15, 0.17], [0.6, 0.06], [1.05, 0.1], [1.3, 0.36], [1.6, 0.5], [2.4, 0.52], [2.4, -0.1]], CARBON);
  for (const s of ['body sides']) c.line(p, s, [[-2.45, 0.14], [-2.1, 0.26], [-1.6, 0.365], [-1.1, 0.43], [-0.76, 0.475]], 0.01, WHITE);
  c.panel(p, 'wil-swoosh', [[0.06, 0.26], [0.36, 0.345], [0.8, 0.36], [1.32, 0.44], [1.24, 0.2], [0.95, 0.08], [0.55, 0.06], [0.2, 0.1]], WHITE, { smooth: true });
  c.panel(p, 'wil-air', [[0.2, 0.8], [0.2, 1.2], [0.84, 1.2], [0.84, 0.94], [0.7, 0.81]], CARBON);
  c.panel(p, 'wil-cap', [[0.2, 0.8], [0.2, 1.2], [0.43, 1.2], [0.43, 0.8]], (q, s) => (s.endsWith('top') || s.endsWith('front') ? '#b9742c' : c.ramp(q, c.fit(s, 0, 0.8), c.fit(s, 0, 1.05), [0, '#8a4f18'], [0.5, '#e0a050'], [1, '#a4621f'])));
  c.panel(p, 'wil-tail', [[1.36, 0.62], [1.72, 0.85], [2.4, 0.9], [2.4, 0.4], [1.3, 0.4]], CARBON);
  mark(p, c, 'Duracell', 'body sides', 0.635, 0.875, 0.32, 0.055, { tint: WHITE });
  mark(p, c, 'Atlassian', 'body sides', 1.02, 0.675, 0.7, 0.1, { tint: WHITE, tilt: -0.1 });
  mark(p, c, 'Barclays', 'body sides', -0.0587, 0.49, 0.325, 0.0619, { tint: WHITE, tilt: -0.24 });
  mark(p, c, 'Komatsu', 'body sides', 0.579, 0.277, 0.42, 0.084, { tint: navy, tilt: -0.24 });
  mark(p, c, 'Claude', 'body sides', 0.484, 0.574, 0.169, 0.0423, { tint: WHITE, tilt: -0.08 }); mark(p, c, 'Kraken', 'body sides', 0.6, 0.6, 0.2, 0.04, { tint: WHITE });
  mark(p, c, 'Gulf', 'body sides', 1.17, 0.52, 0.12, 0.1); c.text(p, 'Stephens', 'body sides', -0.92, 0.36, 0.36, 0.05, { font: 'Georgia, serif', weight: 700 });
  mark(p, c, 'Komatsu', 'rearwing sides', 2.22, 0.99, 0.4, 0.08, { tint: WHITE }); mark(p, c, 'Atlassian', 'rearwing front', 0, 1.015, 0.86, 0.09, { tint: WHITE }); mark(p, c, 'Barclays', 'rearwing rear', 0, 1.015, 0.8, 0.085, { tint: WHITE });
  c.shape(p, 'rearwing sides', [[1.9, 0.7], [1.9, 0.88], [2.6, 0.93], [2.6, 0.7]], CARBON);
  for (const x of [-0.5, 0.5]) mark(p, c, 'Atlassian', 'frontwing top', -2.42, x, 0.55, 0.075, { read: 'front', tint: WHITE });
  c.line(p, 'frontwing sides', [[-2.6, 0.06], [-2.0, 0.06]], 0.03, WHITE);
  c.panel(p, 'wil-tip', [[-2.6, 0], [-2.6, 0.4], [-2.38, 0.4], [-2.38, 0]], WHITE);
  number(p, c, n, 'body top', -1.12, 0, 0.13, { read: 'front', slant: 0.12 }); nose(p, c, WHITE, ['Komatsu', 'Barclays', 'Kraken', 'Duracell', 'Keeper', 'Atlassian', 'Claude'], -2.26, 0.13);
  number(p, c, n, 'body sides', 1.5, 0.71, 0.075, { slant: 0.12 });
};

const alpine: Art = (p, c, n) => {
  const pink = '#f08fc6', blue = '#0c57a6', deep = '#10215f';
  c.flood(p, 'body all', blue); c.finish = { rough: 0.2, metal: 0.35 };
  c.panel(p, 'alp-deep', [[-2.6, -0.1], [-2.6, 0.2], [-1.7, 0.36], [-0.7, 0.5], [0, 0.55], [1, 0.62], [1.4, 0.5], [2.4, 0.4], [2.4, -0.1]], (q, s) => (/left|right/.test(s) ? c.ramp(q, c.fit(s, 0, 0.25), c.fit(s, 0, 0.62), [0, deep], [1, blue]) : deep));
  // pink runs down the spine of the nose and over the halo
  c.region(p, 'alp-nose', (x, y, z) => (z > -0.1 ? -1 : Math.min(0.05 + (z + 2.45) * 0.085 - Math.abs(x), y - (0.42 + (z + 1.7) * 0.13), -0.32 - z + (0.3 - Math.abs(x)) * 0.5)), pink);
  c.panel(p, 'alp-pod', [[-0.56, 0.6], [-0.2, 0.56], [0.3, 0.47], [0.9, 0.36], [1.32, 0.24], [1.24, 0.1], [0.8, 0.1], [0.2, 0.13], [-0.2, 0.2], [-0.45, 0.38]], pink);
  c.panel(p, 'alp-low', [[-2.6, -0.1], [-2.6, 0.12], [-1.9, 0.2], [-1.2, 0.28], [-0.7, 0.32], [-0.5, 0.3], [-0.2, 0.12], [0.9, 0.05], [1.5, 0.12], [2.4, 0.3], [2.4, -0.1]], CARBON);
  c.panel(p, 'alp-tail', [[1.18, 1.1], [1.2, 0.74], [1.5, 0.66], [2.4, 0.6], [2.4, 1.1]], CARBON);
  c.panel(p, 'alp-a', [[0.93, 0.5], [1.2, 0.8], [1.42, 0.76], [1.42, 0.45], [1.2, 0.42]], pink);
  wings(p, c, { rearPlate: pink, plate: pink, flap: deep }); halo(p, c, pink);
  c.shape(p, 'rearwing sides', [[1.9, 0.7], [1.9, 0.86], [2.6, 0.9], [2.6, 0.7]], CARBON); c.shape(p, 'rearwing sides', [[1.9, 0.7], [1.9, 1.2], [2.06, 1.2], [2.1, 0.7]], CARBON);
  c.shape(p, 'frontwing sides', [[-2.6, 0], [-2.6, 0.12], [-2.0, 0.09], [-2.0, 0]], CARBON);
  mark(p, c, 'BWT', 'body sides', 0.432, 0.326, 0.471, 0.151, { tint: deep, tilt: -0.24 });
  mark(p, c, 'MSC', 'body sides', -0.125, 0.496, 0.187, 0.0646, { tint: deep, tilt: -0.24 }); mark(p, c, 'Eni', 'body sides', 0.78, 0.8, 0.3, 0.13, { tint: WHITE, tilt: -0.12 });
  // the arrowed A
  c.on(p, 'body sides', () => { p.fillStyle = WHITE; p.beginPath(); for (const q of [[1.02, 0.49], [1.22, 0.7], [1.3, 0.7], [1.34, 0.48], [1.27, 0.48], [1.255, 0.62], [1.12, 0.49]] as Point[]) p.lineTo(...q); p.fill(); }, [1.18, 0.6]);
  number(p, c, n, 'body sides', 1.42, 0.715, 0.09, { weight: 750 }); mark(p, c, 'Avature', 'body sides', 0.62, 0.62, 0.2, 0.04, { tint: WHITE }); mark(p, c, 'Mercado Libre', 'body sides', 0.484, 0.574, 0.135, 0.0423, { tint: WHITE });
  mark(p, c, 'Delphi', 'body sides', -0.15, 0.225, 0.18, 0.035, { tint: WHITE }); mark(p, c, 'H. Moser & Cie.', 'body sides', -0.95, 0.46, 0.3, 0.04, { tint: WHITE });
  mark(p, c, 'Eni', 'rearwing sides', 2.27, 0.985, 0.28, 0.1, { tint: deep }); mark(p, c, 'Alpine', 'rearwing rear', 0, 1.015, 0.75, 0.075, { tint: WHITE, words: 'ALPINE', space: 0.15 }); mark(p, c, 'BWT', 'rearwing front', 0, 1.015, 0.5, 0.085, { tint: pink });
  for (const x of [-0.5, 0.5]) mark(p, c, 'BWT', 'frontwing top', -2.42, x, 0.4, 0.13, { read: 'front', tint: pink });
  number(p, c, n, 'body top', -1.15, 0, 0.12, { read: 'front', tint: deep, weight: 750 }); nose(p, c, deep, ['BWT', 'MSC', 'Mercado Libre', 'Eni', 'Castore'], -2.1, 0.13);
};

const mclaren: Art = (p, c, n) => {
  const papaya = '#ff7a00', black = '#17181b', teal = '#123f43';
  c.flood(p, 'body all', papaya); c.finish = { rough: 0.24, metal: 0.12 };
  c.panel(p, 'mcl-low', [[-2.6, -0.1], [-2.6, 0.1], [-2.05, 0.2], [-1.5, 0.31], [-1.0, 0.36], [-0.62, 0.36], [-0.55, 0.59], [-0.1, 0.57], [0.02, 0.5], [0.42, 0.36], [0.6, 0.62], [0.35, 0.98], [0.72, 1.1], [1.12, 0.86], [1.0, 0.66], [0.86, 0.47], [1.32, 0.33], [1.42, 0.22], [2.4, 0.25], [2.4, -0.1]], black);
  c.panel(p, 'mcl-shard', [[0.3, 0.12], [0.62, 0.22], [0.78, 0.36], [0.9, 0.46], [1.0, 0.3], [1.42, 0.24], [1.3, 0.05], [0.5, 0.05]], papaya);
  c.panel(p, 'mcl-shoulder', [[-0.1, 0.57], [0.5, 0.6], [0.42, 0.36], [0.02, 0.49]], papaya);
  c.panel(p, 'mcl-air', [[0.2, 0.84], [0.2, 1.2], [0.72, 1.2], [0.62, 0.84]], teal);
  c.panel(p, 'mcl-tail', [[1.62, 0.9], [1.5, 0.55], [1.7, 0.44], [2.4, 0.4], [2.4, 0.9]], black);
  c.panel(p, 'mcl-tip', [[-2.6, 0.14], [-2.36, 0.2], [-2.3, 0.4], [-2.6, 0.4]], black);
  wings(p, c, { rearPlate: papaya, plate: papaya }); halo(p, c, black);
  c.shape(p, 'rearwing sides', [[1.9, 0.7], [1.9, 0.8], [2.6, 0.87], [2.6, 0.7]], black); c.shape(p, 'frontwing sides', [[-2.6, 0], [-2.6, 0.2], [-2.36, 0.1], [-2.0, 0.08], [-2.0, 0]], black);
  mark(p, c, 'Gemini', 'body sides', 0.82, 0.765, 0.42, 0.1, { tint: WHITE, tilt: -0.1 });
  c.on(p, 'body sides', () => { for (const [z, col] of [[0.5, '#e8492b'], [0.575, '#f7a13c']] as const) { p.fillStyle = col; p.beginPath(); p.arc(z, 0.3, 0.062, 0, 7); p.fill(); } }, [0.54, 0.3]);
  mark(p, c, 'OKX', 'body sides', 0.0833, 0.426, 0.412, 0.129, { tint: WHITE, tilt: -0.24 }); mark(p, c, 'Cisco', 'body sides', 0.484, 0.574, 0.11, 0.055, { tint: black }); mark(p, c, 'Dell Technologies', 'body sides', 1.33, 0.6, 0.2, 0.04, { tint: black });
  mark(p, c, 'Richard Mille', 'body sides', -0.98, 0.5, 0.36, 0.035, { tint: black }); mark(p, c, 'DP World', 'body sides', -0.86, 0.38, 0.2, 0.06, { tint: WHITE });
  // the speedmark on the lower front of the floor
  c.on(p, 'body sides', () => { p.fillStyle = papaya; p.beginPath(); p.moveTo(-0.42, 0.4); p.bezierCurveTo(-0.3, 0.4, -0.24, 0.42, -0.22, 0.48); p.bezierCurveTo(-0.26, 0.46, -0.32, 0.45, -0.42, 0.4); p.fill(); }, [-0.32, 0.44]);
  mark(p, c, 'Dropbox', 'rearwing sides', 2.25, 0.985, 0.3, 0.05, { tint: black, words: 'Dropbox' }); mark(p, c, 'OKX', 'rearwing rear', 0, 1.015, 0.5, 0.075, { tint: WHITE }); mark(p, c, 'McLaren', 'rearwing front', 0, 1.015, 0.8, 0.075, { tint: papaya });
  mark(p, c, 'Workday', 'frontwing sides', -2.24, 0.2, 0.2, 0.05, { tint: black }); for (const x of [-0.5, 0.5]) mark(p, c, 'Google Chrome', 'frontwing top', -2.42, x, 0.5, 0.075, { read: 'front', tint: WHITE });
  number(p, c, n, 'body top', -1.15, 0, 0.13, { read: 'front', tint: black, slant: 0.1 }); nose(p, c, black, ['Mastercard', 'Dell', 'Cisco', 'Workday', 'Android', 'DP World'], -2.16, 0.13);
  number(p, c, n, 'body sides', 1.4, 0.72, 0.07, { tint: black, slant: 0.1 });
};

const audi: Art = (p, c, n) => {
  const silver = '#8f908f', red = '#ff2a12', black = '#1a1b1d';
  c.flood(p, 'body all', silver); c.finish = { rough: 0.33, metal: 0.62 };
  c.panel(p, 'aud-black', [[0.5, 1.2], [0.5, 0.53], [2.4, 0.53], [2.4, 1.2]], black);
  c.panel(p, 'aud-rear', [[1.15, 0.6], [1.15, -0.1], [2.4, -0.1], [2.4, 0.6]], black);
  c.panel(p, 'aud-low', [[-2.6, -0.1], [-2.6, 0.08], [-1.7, 0.27], [-0.9, 0.28], [-0.5, 0.2], [-0.3, 0.1], [2.4, 0.08], [2.4, -0.1]], black);
  c.panel(p, 'aud-red', [[0.5, 0.57], [0.9, 0.56], [1.18, 0.43], [1.16, 0.05], [0.5, 0.05]], red);
  wings(p, c, {}); halo(p, c, silver);
  c.text(p, 'Revolut', 'body sides', 0.1, 0.421, 0.737, 0.14, { tint: '#101113', weight: 700, stretch: 'normal', tilt: -0.24 });
  mark(p, c, 'Audi', 'body sides', 0.72, 0.84, 0.3, 0.1, { tint: red }); mark(p, c, 'bp', 'body sides', 1.32, 0.735, 0.2, 0.1); mark(p, c, 'Castrol', 'body sides', 0.2, 0.555, 0.24, 0.045, { tint: '#101113', words: 'Castrol' });
  mark(p, c, 'Nexo', 'body sides', -0.95, 0.44, 0.3, 0.06, { tint: '#101113' }); mark(p, c, 'NinjaOne', 'body sides', -0.85, 0.34, 0.24, 0.035, { tint: '#101113', words: 'ninjaOne' });
  mark(p, c, 'Visit Qatar', 'frontwing sides', -2.28, 0.18, 0.24, 0.1, { tint: WHITE }); mark(p, c, 'Audi', 'rearwing rear', 0, 1.015, 0.4, 0.09, { tint: red }); mark(p, c, 'Audi', 'rearwing front', 0, 1.015, 0.4, 0.09, { tint: red });
  c.text(p, 'Revolut', 'rearwing sides', 2.25, 0.96, 0.3, 0.05); for (const x of [-0.5, 0.5]) c.text(p, 'Revolut', 'frontwing top', -2.42, x, 0.5, 0.08, { read: 'front' });
  mark(p, c, 'Audi', 'body top', -2.22, 0, 0.12, 0.05, { read: 'front', tint: '#101113' }); number(p, c, n, 'body top', -1.2, 0, 0.13, { read: 'front', tint: red, weight: 600, stretch: 'expanded' }); number(p, c, n, 'body sides', 1.52, 0.7, 0.07, { tint: red, weight: 600, stretch: 'expanded' });
};

/** The Red Bull cover both of its teams run: yellow airbox, red bull, red lettering. */
function redbull(p: Pen, c: Charts, key: string, colour: string, line?: string) {
  c.panel(p, key + '-sun', [[0.18, 0.75], [0.18, 1.25], [0.46, 1.2], [0.6, 1.0], [0.74, 0.88], [0.72, 0.78], [0.52, 0.7], [0.3, 0.7]], '#ffba00', { smooth: true });
  bull(p, c, 0.5, 0.685, 0.72, colour, -0.17, line);
}
const racingBulls: Art = (p, c, n) => {
  const white = '#f3f4f7', blue = '#16329a', red = '#e8202a';
  c.flood(p, 'body all', white); c.finish = { rough: 0.24, metal: 0.05 };
  c.panel(p, 'rb-low', [[-2.6, -0.1], [-2.6, 0.08], [-1.9, 0.21], [-1.2, 0.27], [-0.75, 0.3], [-0.6, 0.5], [-0.5, 0.5], [-0.4, 0.3], [-0.2, 0.15], [0.7, 0.04], [2.4, 0.04], [2.4, -0.1]], CARBON);
  c.panel(p, 'rb-tail', [[1.62, 0.95], [1.3, 0.62], [1.32, 0.42], [1.22, 0.2], [1.1, 0.1], [2.4, 0.1], [2.4, 0.95]], CARBON);
  // blue blade under the cover, white leaf with a blue edge on the sidepod
  c.panel(p, 'rb-blade', [[-0.45, 0.6], [0.2, 0.5], [0.8, 0.48], [1.25, 0.6], [1.6, 0.8], [1.5, 0.6], [1.35, 0.42], [0.95, 0.4], [0.3, 0.45]], blue, { smooth: true });
  c.panel(p, 'rb-edge', [[0.2, 0.52], [0.8, 0.42], [1.3, 0.3], [1.15, 0.08], [0.55, 0.05], [0.7, 0.2]], blue, { smooth: true });
  c.panel(p, 'rb-leaf', [[-0.5, 0.52], [0.0, 0.52], [0.5, 0.42], [0.98, 0.25], [0.72, 0.12], [0.3, 0.1], [-0.15, 0.14], [-0.4, 0.3]], white, { smooth: true });
  c.line(p, 'body sides', [[-2.3, 0.19], [-1.7, 0.31], [-1.1, 0.4], [-0.6, 0.53]], 0.03, blue, true);
  redbull(p, c, 'rb', red);
  c.panel(p, 'rb-nose', [[-2.6, 0.1], [-2.6, 0.5], [-1.98, 0.5], [-2.12, 0.3], [-2.1, 0.22]], '#ffb700');
  bull(p, c, -2.32, 0.2, 0.32, red, 0.24);
  wings(p, c, { plate: white, front: CARBON, rearPlate: '#141a2c' }); halo(p, c, CARBON);
  mark(p, c, 'Visa', 'body sides', 0.345, 0.347, 0.437, 0.122, { tint: blue, slant: 0.2, words: 'VISA', tilt: -0.24 });
  mark(p, c, 'Red Bull', 'body sides', 0.9, 0.527, 0.315, 0.0745, { tint: red, words: 'Red Bull', tilt: -0.08 }); c.on(p, 'body sides', () => { p.fillStyle = '#12c948'; p.fillRect(0.2, 0.62, 0.055, 0.055); }, [0.22, 0.64]); c.text(p, 'Cash App', 'body sides', 0.467, 0.582, 0.176, 0.0352, { tint: '#111', weight: 650 });
  c.text(p, 'HUGO', 'body sides', -0.86, 0.475, 0.3, 0.055, { tint: red, weight: 900 }); mark(p, c, 'Mobil 1', 'body sides', -0.78, 0.375, 0.22, 0.045, { words: 'Mobil 1' }); ford(p, c, 1.27, 0.49, 0.085);
  number(p, c, n, 'body sides', 1.43, 0.765, 0.1, { tint: red, slant: 0.18, stretch: 'expanded' });
  c.text(p, 'Cash App', 'frontwing sides', -2.24, 0.19, 0.24, 0.04, { tint: '#111', weight: 650 }); c.text(p, 'VISA RB', 'rearwing sides', 2.24, 0.96, 0.24, 0.07, { slant: 0.15 });
  c.text(p, 'Cash App', 'rearwing rear', 0, 1.015, 0.7, 0.06, { weight: 650 }); c.text(p, 'TUDOR', 'rearwing front', 0, 1.015, 0.6, 0.07, { font: 'Georgia, serif', space: 0.1 });
  for (const x of [-0.5, 0.5]) c.text(p, 'Cash App', 'frontwing top', -2.42, x, 0.45, 0.07, { read: 'front', weight: 650 });
  number(p, c, n, 'body top', -1.08, 0, 0.13, { read: 'front', tint: blue, slant: 0.18, stretch: 'expanded' }); nose(p, c, blue, ['Visa', 'Cash App', 'TUDOR', 'Mobil 1', 'HUGO'], -1.85, 0.12, 0.15);
};
function ford(p: Pen, c: Charts, z: number, y: number, r: number) {
  c.on(p, 'body sides', () => { p.beginPath(); p.ellipse(z, y, r, r * 0.42, 0, 0, 7); p.fillStyle = '#1b4fb4'; p.fill(); p.lineWidth = r * 0.07; p.strokeStyle = WHITE; p.stroke(); }, [z, y]);
  c.text(p, 'Ford', 'body sides', z, y, r * 1.35, r * 0.36, { font: 'Georgia, serif', slant: 0.25, weight: 700 });
}
const redBull: Art = (p, c, n) => {
  const navy = '#121a4d', red = '#f0202c', night = '#0b0f26';
  c.flood(p, 'body all', navy); c.finish = { rough: 0.16, metal: 0.35 };
  c.panel(p, 'rbr-low', [[-2.6, -0.1], [-2.6, 0.12], [-1.7, 0.33], [-0.8, 0.4], [-0.4, 0.3], [0.3, 0.14], [1.1, 0.14], [1.5, 0.4], [2.4, 0.5], [2.4, -0.1]], (q, s) => (/left|right/.test(s) ? c.ramp(q, c.fit(s, 0, 0.12), c.fit(s, 0, 0.44), [0, night], [1, navy]) : night));
  redbull(p, c, 'rbr', red, WHITE);
  c.panel(p, 'rbr-nose', [[-2.6, 0.05], [-2.6, 0.5], [-1.86, 0.5], [-2.0, 0.3], [-2.12, 0.14]], '#ffba00');
  bull(p, c, -2.24, 0.2, 0.34, red, 0.24);
  wings(p, c, { plate: navy, rearPlate: night, front: night }); halo(p, c, night);
  mark(p, c, 'Oracle', 'body sides', 0.293, 0.359, 0.69, 0.109, { tint: WHITE, tilt: -0.24 }); mark(p, c, 'Red Bull', 'body sides', 0.9, 0.519, 0.403, 0.101, { tint: red, words: 'Red Bull', line: WHITE, tilt: -0.08 });
  mark(p, c, 'Rokt', 'body sides', 0.484, 0.582, 0.176, 0.0485, { tint: WHITE }); ford(p, c, 1.36, 0.5, 0.08); c.text(p, 'CARLYLE', 'body sides', -0.84, 0.5, 0.3, 0.035, { font: 'Georgia, serif', space: 0.08 }); mark(p, c, '1Password', 'body sides', -0.8, 0.42, 0.24, 0.035, { words: '1Password' });
  number(p, c, n, 'body sides', 1.5, 0.735, 0.09, { tint: red, line: WHITE, lineWidth: 0.1, slant: 0.12 });
  c.text(p, 'Mobil 1', 'rearwing sides', 2.24, 0.98, 0.32, 0.06); c.text(p, 'Mobil 1', 'frontwing sides', -2.25, 0.2, 0.24, 0.045);
  mark(p, c, 'Oracle', 'rearwing rear', 0, 1.015, 0.86, 0.075, { tint: WHITE }); mark(p, c, 'Red Bull', 'rearwing front', 0, 1.015, 0.7, 0.085, { tint: red, words: 'Red Bull' });
  c.on(p, 'frontwing top', () => { p.fillStyle = WHITE; p.fillRect(-2.52, -0.8, 0.17, 0.55); p.fillRect(-2.52, 0.25, 0.17, 0.55); }, [-2.42, 0.5]);
  // from ahead the car's right is on the reader's left
  c.text(p, 'Red', 'frontwing top', -2.435, 0.52, 0.5, 0.13, { read: 'front', tint: red, weight: 900 }); c.text(p, 'Bull', 'frontwing top', -2.435, -0.52, 0.5, 0.13, { read: 'front', tint: red, weight: 900 });
  number(p, c, n, 'body top', -0.95, 0, 0.13, { read: 'front', tint: red, line: WHITE, lineWidth: 0.1 }); nose(p, c, WHITE, ['Visa', 'AT&T', 'TAG Heuer', 'Rokt', 'Siemens', 'Oracle'], -1.8, 0.11, 0.16);
};

const aston: Art = (p, c, n) => {
  const green = '#005c50', lime = '#c8ef1c', dark = '#0b2523';
  c.flood(p, 'body all', green); c.finish = { rough: 0.27, metal: 0.45 };
  c.panel(p, 'ast-low', [[-2.6, -0.1], [-2.6, 0.12], [-1.9, 0.23], [-1.3, 0.3], [-0.8, 0.32], [-0.5, 0.27], [-0.2, 0.17], [0.7, 0.05], [1.2, 0.14], [1.5, 0.42], [2.4, 0.5], [2.4, -0.1]], dark);
  for (const side of ['body sides']) {
    c.line(p, side, [[-1.75, 0.38], [-1.3, 0.435], [-0.8, 0.425], [-0.3, 0.36], [0.1, 0.32]], 0.014, lime, true);
    c.on(p, side, () => { p.fillStyle = lime; for (let i = 0; i < 16; i++) { const z = 0.18 + i * 0.045; p.beginPath(); const w = 0.032 * (1 - i / 18), y = 0.5 - i * 0.006; p.moveTo(z, y); p.lineTo(z + w, y); p.lineTo(z + 0.05 + w, y + 0.036); p.lineTo(z + 0.05, y + 0.036); p.fill(); } }, [0.5, 0.45]);
  }
  c.panel(p, 'ast-air', [[0.4, 1.2], [0.42, 0.9], [0.7, 0.86], [1.1, 0.93], [1.1, 1.2]], '#101c1c');
  c.panel(p, 'ast-lime', [[0.2, 0.84], [0.2, 1.2], [0.33, 1.2], [0.36, 0.84]], lime);
  wings(p, c, { plate: green, rearPlate: green, rearFront: '#3f8fd0' }); halo(p, c, green);
  c.shape(p, 'rearwing sides', [[1.9, 0.7], [1.9, 0.76], [2.6, 0.84], [2.6, 0.7]], CARBON);
  mark(p, c, 'Aramco', 'body sides', 0.259, 0.371, 0.579, 0.136, { tint: WHITE, words: 'aramco', tilt: -0.24 }); mark(p, c, 'BOSS', 'body sides', -0.22, 0.517, 0.119, 0.0334, { tint: WHITE, weight: 900, tilt: -0.2 });
  c.text(p, 'MAADEN', 'body sides', 0.77, 0.75, 0.36, 0.055, { weight: 500, space: 0.05 }); mark(p, c, 'Cognizant', 'body sides', 1.22, 0.76, 0.28, 0.05, { tint: WHITE }); c.text(p, 'HONDA', 'body sides', 1.13, 0.523, 0.218, 0.05, { weight: 650, stretch: 'expanded' });
  mark(p, c, 'Valvoline', 'body sides', 1.24, 0.47, 0.26, 0.045, { words: 'Valvoline' }); mark(p, c, 'ServiceNow', 'body sides', 0.42, 0.59, 0.24, 0.045, { tint: WHITE, words: 'servicenow' }); mark(p, c, 'Aston Martin', 'body sides', -0.98, 0.47, 0.34, 0.04, { tint: WHITE });
  mark(p, c, 'Cognizant', 'body sides', -0.9, 0.25, 0.26, 0.045, { tint: WHITE });
  mark(p, c, 'Coinbase', 'rearwing sides', 2.23, 0.98, 0.36, 0.065, { tint: WHITE }); mark(p, c, 'Aramco', 'rearwing rear', 0, 1.015, 0.6, 0.09, { tint: WHITE }); mark(p, c, 'Aramco', 'rearwing front', 0, 1.015, 0.6, 0.09, { tint: WHITE });
  for (const x of [-0.5, 0.5]) mark(p, c, 'Aramco', 'frontwing top', -2.42, x, 0.45, 0.1, { read: 'front', tint: WHITE });
  c.panel(p, 'ast-tip', [[-2.6, 0], [-2.6, 0.4], [-2.4, 0.4], [-2.4, 0]], dark);
  number(p, c, n, 'body top', -1.2, 0, 0.13, { read: 'front', tint: lime }); nose(p, c, WHITE, ['Aston Martin', 'Pirelli', 'Arm', 'Coinbase', 'JCB', 'Honda'], -2.2, 0.13);
  number(p, c, n, 'body sides', 1.5, 0.68, 0.075, { tint: lime });
};

const haas: Art = (p, c, n) => {
  const white = '#f1f2f3', red = '#e01020', black = '#17181b';
  c.flood(p, 'body all', white); c.finish = { rough: 0.27, metal: 0.05 };
  c.panel(p, 'haa-low', [[-2.6, -0.1], [-2.6, 0.13], [-2.0, 0.265], [-1.45, 0.36], [-0.95, 0.42], [-0.6, 0.5], [-0.5, 0.48], [-0.42, 0.3], [-0.2, 0.13], [0.4, 0.04], [1.05, 0.04], [1.3, 0.2], [1.5, 0.45], [2.4, 0.42], [2.4, -0.1]], black);
  c.panel(p, 'haa-nose', [[-2.6, 0.05], [-2.6, 0.24], [-2.18, 0.35], [-1.7, 0.385], [-1.3, 0.42], [-1.7, 0.325], [-2.1, 0.235], [-2.45, 0.13]], red);
  // red on the crown of the nose, black either side of the cockpit
  c.region(p, 'haa-crown', (x, y, z) => (z > -0.9 || z < -1.95 ? -1 : Math.min(Math.abs(x) - 0.045, 0.13 + (z + 1.7) * 0.03 - Math.abs(x), y - 0.4, z + 1.9)), red);
  c.panel(p, 'haa-cock', [[-1.35, 0.565], [-0.62, 0.7], [-0.62, 0.57], [-0.9, 0.55]], black);
  c.panel(p, 'haa-air', [[0.18, 0.8], [0.18, 1.2], [0.62, 1.2], [0.68, 0.97], [0.55, 0.83]], red); c.panel(p, 'haa-mouth', [[0.18, 0.8], [0.18, 1.2], [0.33, 1.2], [0.33, 0.8]], black);
  c.line(p, 'body sides', [[0.2, 0.575], [0.7, 0.57], [1.2, 0.535], [1.5, 0.52]], 0.03, red, true);
  wings(p, c, { plate: white, rearPlate: white, flap: red, rearFlap: CARBON }); halo(p, c, white);
  c.shape(p, 'frontwing sides', [[-2.6, 0], [-2.6, 0.13], [-2.0, 0.1], [-2.0, 0]], red); c.shape(p, 'rearwing sides', [[1.9, 0.7], [1.9, 1.2], [2.05, 1.2], [2.12, 0.7]], black);
  // GR across the cover, Haas with its long crossbar on the pod
  c.print(p, 'body sides', 0.96, 0.765, { tilt: -0.17 }, (_, m) => {
    p.transform(1, 0, -0.12, 1, 0, 0); p.font = '900 100px "Saira Variable", Arial'; (p as unknown as { fontStretch: string }).fontStretch = 'expanded'; p.textAlign = 'center'; p.textBaseline = 'middle';
    p.scale((0.205 * m) / 72 * 1.25, (0.205 * m) / 72); p.fillStyle = black; p.fillText('G', -37, 4); p.fillStyle = red; p.fillText('R', 37, 4);
  });
  c.print(p, 'body sides', 0.311, 0.355, { tilt: -0.24 }, (_, m) => { p.fillStyle = black; p.fillRect(-0.42 * m, 0.0, 0.34 * m, 0.03 * m); });
  c.text(p, 'HAAS', 'body sides', 0.311, 0.355, 0.589, 0.126, { tint: black, weight: 900, slant: 0.28, stretch: 'expanded', tilt: -0.24 });
  mark(p, c, 'Orion180', 'body sides', -0.92, 0.475, 0.34, 0.045, { tint: black }); c.text(p, 'FIX', 'body sides', -0.242, 0.524, 0.0899, 0.0337, { tint: black, weight: 900, tilt: -0.2 }); mark(p, c, 'Zoomex', 'body sides', -0.88, 0.34, 0.25, 0.04, { tint: WHITE });
  c.text(p, 'HAAS', 'rearwing rear', 0, 1.015, 0.8, 0.08, { tint: red, weight: 900, slant: 0.28, stretch: 'expanded', line: WHITE, lineWidth: 0.05 }); c.text(p, 'HAAS', 'rearwing front', 0, 1.015, 0.8, 0.08, { tint: red, weight: 900, slant: 0.28, stretch: 'expanded' });
  c.text(p, 'GR', 'rearwing sides', 2.28, 0.96, 0.24, 0.09, { tint: black, weight: 900, slant: 0.1 }); mark(p, c, 'Haas Automation', 'frontwing sides', -2.26, 0.2, 0.26, 0.04, { tint: black });
  for (const x of [-0.5, 0.5]) c.text(p, 'HAAS', 'frontwing top', -2.42, x, 0.5, 0.09, { read: 'front', weight: 900, slant: 0.28 });
  number(p, c, n, 'body top', -1.15, 0, 0.12, { read: 'front', tint: black, stretch: 'expanded' }); nose(p, c, black, ['Haas Automation', 'Zoomex', 'Castore'], -2.0, 0.15);
  number(p, c, n, 'body sides', 1.44, 0.655, 0.075, { tint: black, stretch: 'expanded' });
};

const ferrari: Art = (p, c, n) => {
  const red = '#d8101c', white = '#f3f4f5', black = '#16171a';
  c.flood(p, 'body all', red); c.finish = { rough: 0.17, metal: 0.15 };
  c.panel(p, 'fer-low', [[-2.6, -0.1], [-2.6, 0.11], [-2.0, 0.23], [-1.3, 0.33], [-0.75, 0.38], [-0.5, 0.32], [-0.35, 0.16], [0.3, 0.05], [1.0, 0.05], [1.35, 0.22], [1.55, 0.42], [2.4, 0.42], [2.4, -0.1]], black);
  c.panel(p, 'fer-white', [[-0.1, 0.72], [-0.12, 0.6], [0.3, 0.585], [0.85, 0.565], [1.02, 0.63], [1.2, 0.98], [1.2, 1.25], [0.15, 1.25], [0.15, 0.72]], white);
  c.panel(p, 'fer-mouth', [[0.15, 0.83], [0.15, 1.2], [0.3, 1.2], [0.3, 0.83]], black);
  c.line(p, 'body sides', [[0.89, 0.55], [1.05, 0.62], [1.24, 0.98]], 0.008, white);
  wings(p, c, { flap: CARBON }); halo(p, c, black);
  c.on(p, 'body sides', () => { p.fillStyle = '#1457c8'; p.beginPath(); p.arc(0.84, 0.79, 0.118, 0, 7); p.fill(); }, [0.84, 0.79]); c.text(p, 'hp', 'body sides', 0.84, 0.785, 0.15, 0.1, { weight: 500, slant: 0.22 });
  mark(p, c, 'Shell', 'body sides', -0.08, 0.375, 0.26, 0.21); mark(p, c, 'CEVA Logistics', 'body sides', 0.42, 0.29, 0.38, 0.1, { words: 'CEVA', tint: WHITE, weight: 800, tilt: -0.16 }); mark(p, c, 'UniCredit', 'body sides', 1.24, 0.525, 0.36, 0.055, { words: 'UniCredit', tint: WHITE });
  mark(p, c, 'IBM', 'body sides', 0.467, 0.582, 0.15, 0.0572, { tint: '#8a93a0' }); mark(p, c, 'Puma', 'body sides', -0.22, 0.517, 0.089, 0.0371, { tint: WHITE, tilt: -0.2 }); mark(p, c, 'Richard Mille', 'body sides', -0.98, 0.5, 0.36, 0.034, { tint: WHITE });
  // shield
  for (const [z, y, k] of [[-0.68, 0.51, 0.055]] as const) c.on(p, 'body sides', () => { p.fillStyle = '#ffdd00'; p.beginPath(); p.moveTo(z - k, y + k * 1.2); p.lineTo(z + k, y + k * 1.2); p.bezierCurveTo(z + k, y, z + k * 0.6, y - k * 0.9, z, y - k * 1.4); p.bezierCurveTo(z - k * 0.6, y - k * 0.9, z - k, y, z - k, y + k * 1.2); p.fill(); }, [z, y]);
  mark(p, c, 'Scuderia Ferrari', 'body sides', -0.68, 0.512, 0.08, 0.09, { tint: '#111', words: ' ' });
  number(p, c, n, 'body sides', 1.32, 0.685, 0.125, { slant: 0.16 });
  mark(p, c, 'Shell', 'rearwing sides', 2.12, 0.99, 0.07, 0.06); c.text(p, 'V-Power', 'rearwing sides', 2.3, 0.99, 0.22, 0.04); c.on(p, 'rearwing sides', () => { ['#0a8f4a', WHITE, '#d8101c'].forEach((q, i) => { p.fillStyle = q; p.fillRect(2.1 + i * 0.12, 1.055, 0.12, 0.012); }); }, [2.28, 1.0]);
  mark(p, c, 'UniCredit', 'frontwing sides', -2.25, 0.2, 0.24, 0.045, { words: 'UniCredit', tint: WHITE }); c.on(p, 'frontwing sides', () => { ['#0a8f4a', WHITE, '#d8101c'].forEach((q, i) => { p.fillStyle = q; p.fillRect(-2.42 + i * 0.1, 0.1, 0.1, 0.016); }); }, [-2.27, 0.1]);
  mark(p, c, 'IBM', 'rearwing rear', 0, 1.015, 0.34, 0.08, { tint: WHITE }); mark(p, c, 'Ferrari', 'rearwing front', 0, 1.015, 0.6, 0.08, { tint: WHITE });
  for (const x of [-0.5, 0.5]) mark(p, c, 'HP', 'frontwing top', -2.42, x, 0.3, 0.12, { read: 'front', tint: WHITE });
  number(p, c, n, 'body top', -1.18, 0, 0.13, { read: 'front', slant: 0.16 }); nose(p, c, WHITE, ['UniCredit', 'IBM', 'CEVA', 'Bitdefender'], -2.26, 0.13); mark(p, c, 'Shell', 'body top', -1.6, 0, 0.12, 0.1, { read: 'front' });
};

const mercedes: Art = (p, c, n) => {
  const black = '#101215', silver = '#b9c1c6', teal = '#00c2b0';
  c.flood(p, 'body all', black); c.finish = { rough: 0.2, metal: 0.35 };
  // silver nose that dies into the cockpit, edged in teal
  c.panel(p, 'mer-edge', [[-2.6, 0.13], [-2.1, 0.27], [-1.6, 0.375], [-1.0, 0.45], [-0.45, 0.545], [-0.45, 0.8], [-2.6, 0.8]], teal);
  c.panel(p, 'mer-nose', [[-2.6, 0.155], [-2.1, 0.297], [-1.6, 0.4], [-1.0, 0.485], [-0.55, 0.57], [-0.55, 0.8], [-2.6, 0.8]], (q, s) => (/left|right|top/.test(s) ? c.ramp(q, c.fit(s, -2.4, 0), c.fit(s, -0.55, 0), [0, silver], [0.45, silver], [1, '#2a2f33']) : silver));
  c.panel(p, 'mer-sweep', [[-0.62, 0.54], [-0.3, 0.6], [0.2, 0.56], [0.8, 0.46], [1.35, 0.36], [1.0, 0.18], [0.5, 0.2], [0.05, 0.25], [-0.3, 0.38]], teal, { smooth: true });
  c.panel(p, 'mer-silver', [[-0.2, 0.55], [0.2, 0.53], [0.75, 0.43], [1.2, 0.35], [0.95, 0.215], [0.5, 0.235], [0.08, 0.29], [-0.18, 0.42]], silver, { smooth: true });
  // black slats through the silver
  for (let i = 0; i < 5; i++) { const z = -0.12 + i * 0.22, y = 0.31 - i * 0.022; c.panel(p, 'mer-slat' + i, [[z, 0.66], [z + 0.1, 0.66], [z + 0.23, y + 0.03], [z + 0.19, y], [z + 0.12, y + 0.03]], black); }
  const dots: [number, number, number][] = [[0.98, 0.86, 0.03], [1.1, 0.83, 0.036], [1.22, 0.8, 0.04], [1.34, 0.77, 0.044], [1.46, 0.74, 0.046], [1.04, 0.77, 0.03], [1.16, 0.74, 0.036], [1.28, 0.7, 0.042], [1.4, 0.67, 0.046], [1.52, 0.65, 0.05], [1.0, 0.69, 0.026], [1.1, 0.66, 0.032], [1.22, 0.62, 0.038], [1.35, 0.59, 0.044], [1.48, 0.565, 0.05], [1.13, 0.575, 0.026], [1.25, 0.535, 0.032]];
  for (const [z, y, r] of dots) c.on(p, 'body sides', () => { p.fillStyle = silver; star(p, z, y, r); }, [z, y]);
  wings(p, c, {}); halo(p, c, black);
  mark(p, c, 'Petronas wordmark', 'body sides', 0.2, 0.185, 0.62, 0.085, { words: 'PETRONAS', weight: 800, slant: 0.1, tilt: -0.08 });
  mark(p, c, 'Microsoft', 'body sides', 0.62, 0.87, 0.34, 0.07); mark(p, c, 'TeamViewer', 'body sides', 0.52, 0.65, 0.34, 0.045, { tint: WHITE, words: 'TeamViewer' }); mark(p, c, 'Solera', 'body sides', 0.78, 0.76, 0.24, 0.04, { tint: WHITE });
  c.text(p, 'AMG', 'body sides', -0.92, 0.42, 0.24, 0.035, { tint: silver, slant: 0.2, stretch: 'expanded' });
  mark(p, c, 'Snapdragon', 'rearwing sides', 2.24, 1.0, 0.3, 0.04, { tint: WHITE, words: 'Snapdragon' }); mark(p, c, 'CrowdStrike', 'rearwing sides', 2.24, 0.93, 0.3, 0.038, { tint: WHITE, words: 'CROWDSTRIKE' }); mark(p, c, 'CrowdStrike', 'rearwing rear', 0, 1.015, 0.86, 0.075, { tint: WHITE, words: 'CROWDSTRIKE' });
  c.text(p, 'PETRONAS', 'rearwing front', 0, 1.015, 0.8, 0.07, { tint: teal }); mark(p, c, 'Microsoft', 'frontwing sides', -2.25, 0.14, 0.24, 0.045); c.text(p, 'IWC', 'frontwing sides', -2.22, 0.225, 0.14, 0.045, { font: 'Georgia, serif' });
  for (const x of [-0.5, 0.5]) c.text(p, 'INEOS', 'frontwing top', -2.42, x, 0.4, 0.075, { read: 'front', stretch: 'expanded' });
  mark(p, c, 'Mercedes', 'body top', -2.22, 0, 0.11, 0.09, { read: 'front', tint: black }); number(p, c, n, 'body top', -1.25, 0, 0.13, { read: 'front', tint: black, slant: 0.12 }); nose(p, c, black, ['UBS', 'Snapdragon', 'adidas', 'TeamViewer'], -2.05, 0.13);
  number(p, c, n, 'body sides', 1.55, 0.7, 0.06, { tint: teal, slant: 0.12 });
};

const cadillac: Art = (p, c, n) => {
  const white = '#eef0f1', black = '#0e0f11', grey = '#8b8e92';
  c.finish = { rough: 0.26, metal: 0.15 };
  // the left of the car is white over black, the right is black over white
  for (const side of ['left', 'right'] as const) {
    const [a, b] = side === 'left' ? [white, black] : [black, white], s = 'body ' + side, k = 'cad-' + side, o = { only: side };
    c.panel(p, k, [[-3, -0.5], [-3, 1.5], [3, 1.5], [3, -0.5]], a, o);
    c.panel(p, k + 'low', [[-2.6, -0.1], [-2.6, 0.13], [-2.0, 0.28], [-1.4, 0.39], [-0.95, 0.55], [-0.62, 0.6], [-0.5, 0.54], [-0.45, 0.3], [-0.2, 0.12], [0.4, 0.03], [2.4, 0.03], [2.4, -0.1]], black, o);
    c.panel(p, k + 'sweep', [[-0.6, 0.62], [-0.1, 0.6], [0.6, 0.5], [1.2, 0.52], [1.5, 0.6], [2.4, 0.56], [2.4, 0.05], [1.1, 0.05], [0.95, 0.33], [0.5, 0.47], [0, 0.54], [-0.5, 0.54]], (q, t) => (/left|right/.test(t) ? c.ramp(q, c.fit(t, 0.4, 0), c.fit(t, 1.3, 0), [0, b], [0.3, b], [1, grey]) : b), { ...o });
    c.panel(p, k + 'tail', [[1.25, 1.2], [1.35, 0.72], [1.55, 0.6], [2.4, 0.5], [2.4, 1.2]], b, o);
    c.on(p, s, () => { for (let i = 0; i < 5; i++) { p.fillStyle = i % 2 ? b : grey; p.fillRect(1.12 + i * 0.035, 0.58 + i * 0.028, 0.2, 0.012); } }, [1.3, 0.64]);
    mark(p, c, 'TWG AI', s, 0.311, 0.355, 0.521, 0.118, { tint: side === 'left' ? black : white, words: 'TWG AI', tilt: -0.24 });
    c.text(p, 'CORE SCIENTIFIC', s, 0.501, 0.582, 0.265, 0.0265, { tint: b, weight: 650 }); c.text(p, 'Cadillac', s, -0.87, 0.475, 0.4, 0.07, { font: '"Brush Script MT", "Segoe Script", cursive', weight: 500, tint: white }); c.text(p, 'Claro', s, -0.72, 0.385, 0.18, 0.045, { weight: 700, tint: white });
    // crest
    c.on(p, s, () => { p.save(); p.translate(0.78, 0.85); p.strokeStyle = b; p.lineWidth = 0.007; p.beginPath(); for (const q of [[-0.07, 0.035], [0.07, 0.035], [0.055, -0.02], [0, -0.05], [-0.055, -0.02]] as Point[]) p.lineTo(...q); p.closePath(); p.stroke(); p.fillStyle = b; p.fillRect(-0.055, 0.006, 0.05, 0.02); p.fillRect(0.0, -0.022, 0.045, 0.018); p.restore(); }, [0.78, 0.85]);
    number(p, c, n, s, 1.5, 0.66, 0.075, { tint: a, weight: 650 });
  }
  wings(p, c, { plate: white, rearPlate: white }); halo(p, c, white);
  c.flood(p, 'halo right', black); c.flood(p, 'frontwing right', black); c.flood(p, 'rearwing right', black); c.on(p, 'halo top', () => { p.fillStyle = black; p.fillRect(-1, 0, 2, 1); });
  c.shape(p, 'rearwing left', [[1.9, 0.7], [1.9, 0.84], [2.6, 0.88], [2.6, 0.7]], black);
  for (const [side, tint] of [['left', black], ['right', white]] as const) mark(p, c, 'IFS', 'rearwing ' + side, 2.26, 0.98, 0.26, 0.075, { tint });
  mark(p, c, 'Cadillac', 'rearwing rear', 0, 1.015, 0.8, 0.075, { tint: WHITE }); mark(p, c, 'Cadillac', 'rearwing front', 0, 1.015, 0.8, 0.075, { tint: WHITE });
  for (const x of [-0.5, 0.5]) mark(p, c, 'Cadillac', 'frontwing top', -2.42, x, 0.5, 0.08, { read: 'front', tint: WHITE });
  number(p, c, n, 'body top', -1.2, 0, 0.12, { read: 'front', tint: grey, weight: 650 });
};

const grid = [williams, alpine, mclaren, audi, racingBulls, redBull, aston, haas, ferrari, mercedes, cadillac];
export function paint(pen: CanvasRenderingContext2D, charts: Charts, _tier: number, team: number, number: number): void {
  charts.flood(pen, 'underside', CARBON);
  grid[team]?.(pen, charts, String(number));
}
