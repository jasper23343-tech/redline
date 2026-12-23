import type { Heat, Runner } from '../sim';
import { wrap } from '../road';
import { classes, aim, laps, nameOf, teamName, teamPaint, tracks, venue } from '../state';
import { redline, type Gearbox } from './gears';
import { shortTime, time } from './time';
export { time };

export const compounds = ['Soft', 'Hard', 'Wet', 'Medium', 'Intermediate'];
const letters = ['S', 'H', 'W', 'M', 'I'], paint = ['#ff3b30', '#f2f3f3', '#2f8ff5', '#ffd21f', '#3cc653'];
const RED = '#f5222d', GREEN = '#35d04f', AMBER = '#ffcf0a', BLUE = '#2f7de0';

// ------------------------------------------------------------------ drawings
const marks = [
  '<path d="M12 2a3 3 0 0 0-1.3 5.7V10H7v2.6h3.7v6C8 18 6 16.2 5.4 13.8L2.5 15c1.3 4 5 7 9.5 7s8.2-3 9.5-7l-2.9-1.2C18 16.2 16 18 13.3 18.6v-6H17V10h-3.7V7.7A3 3 0 0 0 12 2z"/>',
  '<path d="M1 7h13l8-3-9 9H7zM5 14h9l5-2-7 8H9z"/>',
  '<path d="M12 1l10 5.5v11L12 23 2 17.5v-11zM7.5 7v10h2.7v-5.6l3.8 5.6h2.5V7h-2.7v5.5L10 7z" fill-rule="evenodd"/>',
  '<path d="M13 1c1 5 7 7 7 13.5A8 8 0 0 1 12 23a8 8 0 0 1-8-8.5C4 10 7 8.5 7.5 5c2 1 3 3 3 5C12.5 8 13.5 5 13 1zm-1 12c-1 2-3 3-3 5a3 3 0 0 0 6 0c0-2-2-3-3-5z" fill-rule="evenodd"/>',
  '<path d="M3 1l6 5h6l6-5v13l-5 8H8l-5-8zm3.5 10l1 3.5L11 15zm11 0L13 15l3.5-.5z" fill-rule="evenodd"/>',
  '<path d="M12 2l11 20h-6.5L12 13.5 7.5 22H1z"/><path d="M12 16l3 6H9z"/>',
  '<circle cx="12" cy="6" r="4.5"/><circle cx="6" cy="11" r="4.5"/><circle cx="18" cy="11" r="4.5"/><circle cx="8.5" cy="18" r="4.5"/><circle cx="15.5" cy="18" r="4.5"/>',
  '<path d="M12 1l5 7-5 4-5-4zM6 9.5l5 4V23l-8-8zM18 9.5l-5 4V23l8-8z"/>',
  '<path d="M7 3h10l5 6-10 13L2 9zm1.5 3L6.3 9h11.4l-2.2-3z" fill-rule="evenodd"/>',
  '<circle cx="12" cy="12" r="5.5"/><path d="M11 0h2v4.5h-2zM11 19.5h2V24h-2zM0 11h4.5v2H0zM19.5 11H24v2h-4.5zM3 4.5L4.5 3l3.2 3.2-1.5 1.5zM16.3 17.8l1.5-1.5L21 19.5 19.5 21zM3 19.5l3.2-3.2 1.5 1.5L4.5 21zM16.3 6.2L19.5 3 21 4.5l-3.2 3.2z"/>',
  '<path d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm-1.2 3v16C8 18.5 6.8 15.5 6.8 12S8 5.5 10.8 4zm2.4 0c2.8 1.5 4 4.5 4 8s-1.2 6.5-4 8z" fill-rule="evenodd"/>',
];
const initials = ['TK', 'BA', 'KR', 'CR', 'SO'];
/** Small team mark in the team's colour. */
export const emblem = (tier: number, team: number) =>
  `<svg viewBox="0 0 24 24" fill="${teamPaint(tier, team)}" aria-hidden="true">${tier || !initials[team] ? marks[team % marks.length] : `<path d="M2 3h20v10c0 5-5 8-10 10C7 21 2 18 2 13z"/><text x="12" y="15.5" font-size="11" font-weight="800" text-anchor="middle" fill="#0a0b12">${initials[team]}</text>`}</svg>`;
const svg = (body: string, box = '0 0 24 24') => `<svg viewBox="${box}" fill="currentColor" aria-hidden="true">${body}</svg>`;
const watch = svg('<path d="M9.5 1h5v2h-5z"/><path d="M12 4.5a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2.2a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6z" fill-rule="evenodd"/><path d="M16.3 8.7l-3.5 6a1.3 1.3 0 0 1-2-1.7z"/>');
const icons: Record<string, string> = {
  car: svg('<path d="M1 13.2c.4-2 3-2.8 5.5-3.2C8.5 8 10.5 7 14 7c3 0 4.5 1 6 2.6 1.7.2 2.7 1 2.9 2.6l-.4 2.3h-1.7a2.5 2.5 0 0 0-4.8 0H8.3a2.5 2.5 0 0 0-4.8 0H1.3zM9 10h4.3V8.4C11.5 8.4 10.2 9 9 10zm5.5 0h3.7c-1-1-2-1.5-3.7-1.6z" fill-rule="evenodd"/><circle cx="5.9" cy="15" r="1.7"/><circle cx="18.4" cy="15" r="1.7"/>'),
  flag: svg('<path d="M4 2h2.2v20H4zM7.5 3.5c4-2 7 2 13 0v10c-6 2-9-2-13 0z"/>'),
  chequer: svg('<path d="M4 2h2.2v20H4z"/><path d="M7.5 3.5H21v10H7.5z" fill="none" stroke="currentColor"/><path d="M7.5 3.5h3.4v3.3H7.5zM14.3 3.5h3.4v3.3h-3.4zM10.9 6.8h3.4v3.4h-3.4zM17.7 6.8H21v3.4h-3.3zM7.5 10.2h3.4v3.3H7.5zM14.3 10.2h3.4v3.3h-3.4z"/>'),
  alert: svg('<path d="M12 2l11 20H1zm-1.3 7l.4 7h1.8l.4-7zm1.3 8.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z" fill-rule="evenodd"/>'),
  limits: svg('<path d="M3 22L8 2h2.2l-5 20zM21 22L16 2h-2.2l5 20zM11 3h2v4h-2zM11 10h2v4h-2zM11 17h2v4h-2z"/>'),
  tyre: svg('<path d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zm0 5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z" fill-rule="evenodd"/><circle cx="12" cy="12" r="2"/>'),
  back: svg('<path d="M11 4v5.5c6 0 10 2.5 11 9-2.5-3.2-6-4-11-4V20L1.5 12z"/>'),
};
const headset = svg('<path d="M12 2a9 9 0 0 0-9 9v6a3 3 0 0 0 3 3h1.5v-8H5v-1a7 7 0 0 1 14 0v1h-2.5v8h2.2c-.5 1-1.5 1.5-2.7 1.5h-3V23h3c3 0 5-2 5-5v-7a9 9 0 0 0-9-9z"/>');
const formula = `<g data-part="wing"><path d="M-27 -52c1-7 9-12 20-13h14c11 1 19 6 20 13v7l-5 1-4-6-12-4H-6l-12 4-4 6-5-1z"/><path d="M-24 -53l17-6M24 -53l-17-6M-22 -49l15-5M22 -49l-15-5" class="r-seam"/></g>
  <g class="r-links"><path d="M-17 -39L-6 -33M17 -39L6 -33M-17 -31l11 1M17 -31L6 -30M-17 42l12-6M17 42L5 36M-17 36l12-3M17 36L5 33"/></g>
  <g data-part="nose"><path d="M-3.5 -66h7l1.5 14 2.5 22H-7.5L-5 -52z"/><path d="M0 -64v30" class="r-seam"/></g>
  <g data-part="floor"><path d="M-9 -24l-9 5-4 9 1 30 4 13 8 5h18l8-5 4-13 1-30-4-9-9-5z"/><path d="M-19 -8v26M19 -8v26" class="r-seam"/></g>
  <g data-part="body"><path d="M-6.5 -31h13l3 9 7 6v14l-4 18-7 14-2 18h-7l-2-18-7-14-4-18v-14l7-6z"/><path d="M-15 -14l6 4v12M15 -14l-6 4v12M-9 24l5 10M9 24l-5 10" class="r-seam"/><path d="M0 -20c5 0 6.5 5 6.5 11S3.5 3 0 3s-6.5-6-6.5-12S-5 -20 0 -20z" class="r-hole"/><circle cy="-7" r="3.8"/><path d="M0 -20v7M0 5v30" class="r-seam"/></g>
  <g data-part="rear"><path d="M-19 49h38v14h-4l-1-3h-28l-1 3h-4z"/><path d="M-17 54h34M-17 57.5h34" class="r-seam"/></g>`;
const kartArt = `<g data-part="wing"><path d="M-20 -46c4-7 36-7 40 0l-2 7h-36z"/></g>
  <g class="r-links"><path d="M-9 -38L-10 38M9 -38L10 38M-22 -27H22M-22 31H22"/></g>
  <g data-part="nose"><path d="M-7 -40h14l2 16H-9z"/></g>
  <g data-part="floor"><path d="M-24 -13h8v32h-8zM16 -13h8v32h-8z"/></g>
  <g data-part="body"><path d="M-10 -4h20l3 24-5 6H-8l-5-6z"/><circle cy="4" r="6" class="r-hole"/><circle cy="-13" r="6" fill="none" stroke="currentColor" stroke-width="2"/></g>
  <g data-part="rear"><path d="M-23 42h46v6h-46z"/></g>`;
const wheels = (kart: boolean) => (kart ? [[-22, -27, 9, 14], [22, -27, 9, 14], [-23, 31, 12, 15], [23, 31, 12, 15]] : [[-21, -35, 10, 19], [21, -35, 10, 19], [-21, 40, 12, 20], [21, 40, 12, 20]])
  .map(([x, y, w, h]) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="2" class="r-rubber"/>`).join('');
const ring = (x: number, y: number, r: number, cls: string, attr = '') => `<circle cx="${x}" cy="${y}" r="${r}" pathLength="400" transform="rotate(135 ${x} ${y})" class="${cls}" ${attr}/>`;
const REVS = 15;

export function hud(root: HTMLElement, h: Heat, key: (id: string) => string) {
  // a flashback replaces the runners, so `a` is read again on every update
  let a = h.you;
  const c = h.c, rd = h.road, kart = !h.k, f1 = h.k === 4, wings = h.k >= 2 && h.zones.length > 0;
  const total = h.kind === 'sprint' ? laps(c, true) : Math.round(h.target / rd.L);
  const title = h.kind === 'race' ? 'Race' : h.kind === 'sprint' ? 'Sprint' : h.kind === 'quali' ? 'Qualifying' : h.programmeName();
  const head = `<header><div class="r-title${title.length > 12 ? ' r-long' : ''}"><em>${kart ? 'KART' : classes[h.k]}</em><b>${title}</b></div><div class="r-vsc"><b>Virtual safety car</b></div><div class="r-count" data-lap></div></header>`;
  root.innerHTML = `
  <div class="r-tower" data-tower>${head}<div data-rows></div><div data-goal ${h.racing ? 'hidden' : ''}></div></div>
  <div class="r-calls">
    <div class="r-banner" data-banner role="status" hidden><i data-icon></i><i class="r-mark">${kart ? 'KART' : classes[h.k]}</i><div><b data-title></b><span data-sub></span></div></div>
    <div data-lights class="r-lights"><div><i></i><i></i><i></i><i></i><i></i></div><span>${h.racing ? `Grid P${h.position()}` : ''}</span></div>
  </div>
  <div class="r-top" data-top>
    <div class="r-sectors"><i>S1</i><i>S2</i><i>S3</i></div>
    <div class="r-now"><span><b data-pos></b><small data-of></small></span><span data-now></span></div>
    <div class="r-line"><span data-bestname>Best</span><span data-best></span></div>
    <div class="r-line r-prev"><span>Previous</span><span data-prev></span></div>
    <div class="r-delta" data-delta><span>${watch}Delta</span><b data-diff></b></div>
  </div>
  <canvas class="r-map"></canvas>
  <div class="r-dash">
    <svg class="r-dials" viewBox="0 0 230 100" aria-hidden="true">
      <circle cx="42" cy="47" r="38" class="r-disc"/><circle cx="188" cy="47" r="38" class="r-disc"/>
      <path class="r-body" d="M74 22h14l6-6h42l6 6h14a40 40 0 0 0-3 48l-9 10h-15l-5 5h-18l-5-5H86l-9-10a40 40 0 0 0-3-48z"/>
      <path class="r-edge" d="M74 22h14l6-6h42l6 6h14M77 71l9 9h15l5 5h18l5-5h15l9-9"/>
      ${ring(42, 47, 33, 'r-track')}${ring(42, 47, 33, 'r-main', 'data-main')}
      ${f1 ? '' : ring(42, 47, 28, 'r-track r-thin') + ring(42, 47, 28, 'r-second', 'data-second')}
      ${ring(188, 47, 34, 'r-track r-thin')}${ring(188, 47, 34, 'r-rpm', 'data-rpmarc')}
      ${Array.from({ length: REVS }, (_, i) => `<circle cx="${(94 + i * 3).toFixed(1)}" cy="24" r="1.15" class="r-rev" data-rev/>`).join('')}
      <path class="r-foot" d="M88 80h13l4 4H92z"/><path class="r-foot" d="M142 80h-13l-4 4h13z"/>
      <path class="r-brake" data-brake d="M88 80h13l4 4H92z"/><path class="r-gas" data-gas d="M142 80h-13l-4 4h13z"/>
    </svg>
    <div class="r-left"><small>${f1 ? 'Bat' : 'Thr'}</small><b data-charge></b></div>
    ${kart ? '<b class="r-gear r-kmh" data-speed></b><small class="r-unit">km/h</small>' : '<b class="r-gear" data-gear></b>'}<small class="r-state" data-state></small>
    ${kart ? '<div class="r-right r-alone"><small>rpm</small><b data-rpm></b></div>' : '<div class="r-right"><small>km/h</small><b data-speed></b><small>rpm</small><b class="r-small" data-rpm></b></div>'}
    <div class="r-prompts">${f1 ? `<span data-over><kbd>${key('boost')}</kbd>Overtake</span>` : ''}${wings ? `<span data-wing><kbd>${key('wing')}</kbd>${f1 ? 'Straight mode' : 'DRS'}</span>` : ''}</div>
  </div>
  <div class="r-car">
    <header>${h.racing && !h.online ? `<span class="r-back"><kbd>${key('flash')}</kbd>Flashback <b data-back></b></span>` : ''}<em data-comp></em></header>
    <svg viewBox="0 0 190 136" aria-hidden="true"><path class="r-axle" d="M52 33h28M110 33h28M52 108h28M110 108h28"/>
      <g transform="translate(95 68) scale(1.02)">${wheels(kart)}${kart ? kartArt : formula}</g>
      ${[[32, 33], [158, 33], [32, 108], [158, 108]].map(([x, y]) => `<g data-wheel><circle cx="${x}" cy="${y}" r="19" class="r-well"/><circle cx="${x}" cy="${y}" r="19" pathLength="400" transform="rotate(-90 ${x} ${y})" class="r-wear"/><text x="${x}" y="${y + 3.4}">0%</text></g>`).join('')}
    </svg>
    <footer><span>Tyre wear</span><span>Damage <b data-damage></b></span></footer>
  </div>
  <div class="r-radio" data-radio role="status">${headset}<span data-talk></span></div>
  <div class="r-help" data-help></div>`;
  const get = <E extends Element = HTMLElement>(s: string) => root.querySelector<E>('[data-' + s + ']')!;
  const text = (el: Element | null, s: string) => { if (el && el.textContent !== s) el.textContent = s; };
  const cls = (el: Element | null, s: string) => { if (el && el.getAttribute('class') !== s) el.setAttribute('class', s); };
  const e = {
    tower: get('tower'), rows: get('rows'), lap: get('lap'), goal: get('goal'), pos: get('pos'), of: get('of'), now: get('now'), best: get('best'), bestName: get('bestname'), prev: get('prev'), delta: get('delta'), diff: get('diff'), top: get('top'),
    banner: get('banner'), icon: get('icon'), title: get('title'), sub: get('sub'), lights: get('lights'), radio: get('radio'), talk: get('talk'), help: get('help'),
    gear: get('gear'), speed: get('speed'), rpm: get('rpm'), charge: get('charge'), state: get('state'), wing: get('wing'), over: get('over'), comp: get('comp'), damage: get('damage'), back: get('back'),
  };
  const arcs = { main: get<SVGElement>('main'), second: get<SVGElement>('second'), rpm: get<SVGElement>('rpmarc') }, seen = new Map<SVGElement, number>();
  // arcs run over three quarters of a circle marked off in 400 steps
  const arc = (el: SVGElement, f: number, whole = 300) => { const n = Math.round(Math.max(0, Math.min(1, f)) * whole); if (seen.get(el) !== n) { seen.set(el, n); el.style.strokeDasharray = n + ' 400'; } };
  const press = (el: SVGElement, f: number) => { const n = Math.round(f * 20) / 20; if (seen.get(el) !== n) { seen.set(el, n); el.style.opacity = String(n); } };
  const brakeBar = get<SVGElement>('brake'), gasBar = get<SVGElement>('gas'), revs = [...root.querySelectorAll('[data-rev]')];
  const bulbs = [...e.lights.querySelectorAll('i')], sectors = [...root.querySelectorAll<HTMLElement>('.r-sectors i')];
  const tyres = [...root.querySelectorAll('[data-wheel]')].map((g) => ({ arc: g.querySelector<SVGElement>('.r-wear')!, text: g.querySelector('text')! })), rubber = [...root.querySelectorAll<SVGElement>('.r-rubber')];
  const parts = Object.fromEntries([...root.querySelectorAll<SVGElement>('[data-part]')].map((q) => [q.dataset.part!, q]));
  const rows = h.racing ? h.field.map(() => { const d = document.createElement('div'); d.innerHTML = `<b></b><i></i><u></u><span></span><em></em><small></small><s>${watch}</s>`; e.rows.append(d); return [d, ...d.children] as HTMLElement[]; }) : [];
  const worn = new Map<Element, string>(), tyreMark = (el: HTMLElement, k: number) => { text(el, letters[k]); if (worn.get(el) !== paint[k]) { worn.set(el, paint[k]); el.style.color = paint[k]; } };
  const names = new Map<number, string>(), surname = (id: number) => names.get(id) ?? names.set(id, nameOf(c, id).trim().replace(/^.*?([^ ]+)$/, '$1').slice(0, 12)).get(id)!;

  // ---------------------------------------------------------------- minimap, drawn once and copied
  const map = root.querySelector<HTMLCanvasElement>('.r-map')!, ink = map.getContext('2d')!, still = document.createElement('canvas');
  const flat = rd.path.map((p) => [p.x, p.z]), tall = (Math.max(...flat.map((p) => p[1])) - Math.min(...flat.map((p) => p[1]))) > (Math.max(...flat.map((p) => p[0])) - Math.min(...flat.map((p) => p[0])));
  // a tall circuit lies on its side to fill the space
  const xs = flat.map((p) => (tall ? p[1] : p[0])), zs = flat.map((p) => (tall ? -p[0] : p[1])), quarter = tall ? -Math.PI / 2 : 0, x0 = Math.min(...xs), z0 = Math.min(...zs), dx = Math.max(...xs) - x0, dz = Math.max(...zs) - z0;
  let mw = 0, mh = 0, unit = 1, scale = 1, drawn = '';
  const spot = (s: number) => { const i = rd.index(s); return [mw / 2 + (xs[i] - x0 - dx / 2) * scale, mh / 2 + (zs[i] - z0 - dz / 2) * scale] as const; };
  const tints: Record<string, string> = { '': '#aeb2ba', 'r-green': GREEN, 'r-purple': '#c04be8', 'r-yellow': '#e6c21c' };
  function size() {
    const r = map.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio);
    if (!r.width) return;
    mw = map.width = still.width = Math.round(r.width * dpr); mh = map.height = still.height = Math.round(r.height * dpr);
    unit = mw / 210; scale = Math.min((mw - 34 * unit) / dx, (mh - 34 * unit) / dz); drawn = '';
  }
  new ResizeObserver(size).observe(map);
  function chart(state: string[]) {
    const id = state.join() + mw;
    if (id === drawn) return;
    drawn = id;
    const q = still.getContext('2d')!, slow = h.vsc > 0 || h.yellow > 0;
    q.clearRect(0, 0, mw, mh); q.lineJoin = q.lineCap = 'round';
    const run = (from: number, length: number, width: number, color: string) => { q.beginPath(); for (let s = 0; s <= length; s += rd.step) q.lineTo(...spot(from + s)); q.lineWidth = width * unit; q.strokeStyle = color; q.stroke(); };
    run(0, rd.L, 6.6, '#0a0b12b0'); run(0, rd.L, 5, '#f4f5f6');
    for (let i = 0; i < 3; i++) run((i * rd.L) / 3, rd.L / 3, 3.4, slow ? '#c9a80c' : i === 0 && !state[0] ? '#8d929c' : tints[state[i]] === tints[''] ? ['#8d929c', '#b1b5bd', '#8d929c'][i] : tints[state[i]]);
    if (!slow) for (const z of h.zones) run(z.from, z.length, 3.4, '#39c455');
    q.lineCap = 'butt';
    for (let i = 0; i < 3; i++) {
      const s = (i * rd.L) / 3, [x, y] = spot(s), t = rd.yaw[rd.index(s)] + quarter;
      q.save(); q.translate(x, y); q.rotate(t);
      if (i) { q.fillStyle = '#fff'; q.fillRect(-0.8 * unit, -5.5 * unit, 1.6 * unit, 11 * unit); }
      else for (let n = 0; n < 12; n++) { q.fillStyle = (n + (n >> 1)) % 2 ? '#fff' : '#0a0b12'; q.fillRect(((n % 2) * 2 - 2) * unit, ((n >> 1) * 2 - 6) * unit, 2 * unit, 2 * unit); }
      q.restore();
    }
    // sector numbers stand clear of the road on the side with more room
    q.font = `700 ${11 * unit}px "Saira Variable", sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 2.6 * unit; q.strokeStyle = '#0a0b12b0'; q.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) {
      let best = -1, at = [0, 0];
      for (let f = 0.3; f < 0.75; f += 0.05) for (const e of [-1, 1]) {
        const s = ((i + f) * rd.L) / 3, [x, y] = spot(s), t = rd.yaw[rd.index(s)] + quarter, X = x - Math.sin(t) * e * 12 * unit, Y = y + Math.cos(t) * e * 12 * unit;
        if (X < 6 * unit || Y < 6 * unit || X > mw - 6 * unit || Y > mh - 6 * unit) continue;
        let near = 14 * unit;
        for (let k = 0; k < rd.n; k += 4) { const [u, v] = spot(k * rd.step); near = Math.min(near, Math.hypot(u - X, v - Y)); }
        if (near > best + 0.01) { best = near; at = [X, Y]; }
      }
      q.strokeText(String(i + 1), at[0], at[1]); q.fillText(String(i + 1), at[0], at[1]);
    }
  }

  // ---------------------------------------------------------------- messages
  let line = '', since = -99, next = 0, lapSeen = -1, posSeen = 0;
  const said = new Set<string>(h.clock > 20 ? ['start'] : []);
  function radio(msg: string, once = '') {
    if (h.clock < since) next = since = -99; // a flashback went back past the last message
    if ((once && said.has(once)) || h.clock < next) return;
    if (once) said.add(once);
    line = msg; since = h.clock; next = h.clock + 4.5;
  }
  const gap = (n: number) => n.toFixed(1) + 's';
  function engineer(order: Runner[], pos: number) {
    const lap = Math.floor(a.s / rd.L), left = total - lap - 1, front = order[pos - 2], back = order[pos];
    if (h.clock < 0) { line = ''; return; }
    if (h.racing) {
      if (h.clock > 9) radio(h.online ? `P${pos} after the start.` : pos <= aim(c) ? `Good start. P${pos}, on target.` : `P${pos} for now. The team wants P${aim(c)}.`, 'start');
      if (lap !== lapSeen && lap > 0 && a.s > 0) {
        lapSeen = lap;
        if (left === 0) radio('Last lap. Bring it home.');
        else if (a.last && a.best && front) radio(`Gap ahead ${gap((front.s - a.s) / Math.max(20, a.v))} to ${nameOf(c, front.id)}. ${left} to go.`);
        else if (back) radio(`You lead by ${gap((a.s - back.s) / Math.max(20, back.v))}. ${left} to go.`);
      }
      if (a.life < 34 && a.box < 0 && left > 0) radio(`Tyres are fading, ${Math.round(100 - a.life)} percent worn.` + (h.k >= 3 ? ` Press ${key('pit')} to box.` : ''), 'wear' + a.stops);
      if (h.k >= 3 && !h.wet && !a.stops && h.kind === 'race' && left <= Math.max(1, Math.floor(total / 2)) && a.box < 0) radio(`One stop is mandatory. Press ${key('pit')} to box.`, 'stop');
      if (h.damage > 45) radio('That is real damage. It will cost speed until you stop.', 'damage' + Math.floor(h.damage / 30));
      if (f1 && a.overtake) radio(`Within a second. Overtake mode is ready.`, 'over' + lap);
      if (posSeen && pos !== posSeen && h.clock > 14 && Math.random() < 0.5) radio(pos < posSeen ? `Good move, P${pos}.` : `P${pos}. Stay with ${front ? nameOf(c, front.id) : 'it'}.`);
      posSeen = pos;
    } else if (h.clock > 2) {
      const p = h.programme;
      radio(p === 'track' ? 'Drive between the blue posts at each apex.' : p === 'tyre' ? 'Keep the slides down and hold the pace.' : p === 'energy' ? 'Lift early, harvest under braking, keep charge for the line.' : p === 'race' ? 'Three laps at one pace. Consistency is what counts.' : `The benchmark is ${time(h.reference)}.`, 'brief');
    }
  }
  /** Race control and pit wall: colour, icon, title, second line. */
  type Call = [string, keyof typeof icons, string, string];
  function call(lap: number): Call | null {
    const rubberName = a.box >= 0 ? compounds[a.box].toLowerCase() + 's' : '';
    if (h.racing && h.clock < 0) return null;
    if (h.until > h.clock && h.flag) {
      const s = h.flag, cut = s.indexOf(', '), first = cut < 0 ? s : s.slice(0, cut), rest = cut < 0 ? '' : s[cut + 2].toUpperCase() + s.slice(cut + 3);
      if (s.includes(' has stopped')) return [AMBER, 'car', 'Virtual safety car', s.replace(/\. Virtual safety car$/, '')];
      const pen = /^(.*), (\d+) second penalty$/.exec(s);
      if (pen) return [RED, 'alert', pen[2] + ' second penalty', pen[1]];
      if (s.startsWith('Lap invalid')) return [RED, 'limits', 'Lap invalid', s[13].toUpperCase() + s.slice(14)];
      if (s.startsWith('Track limits')) return [AMBER, 'limits', first, rest];
      if (s === 'Green flag') return [GREEN, 'flag', s, 'Racing resumes'];
      if (s.startsWith('Flashback')) return [BLUE, 'back', first, rest];
      if (s === 'Go') return [GREEN, 'tyre', 'Go', 'Rejoin the track'];
      if (s === 'Pitting this lap') return [BLUE, 'tyre', s, 'Fitting ' + rubberName];
      if (s === 'Pit limiter on') return [BLUE, 'tyre', 'Pit limiter', '80 km/h until the exit'];
      if (s === 'Stop cancelled') return [BLUE, 'tyre', s, 'Stay out'];
      if (s.startsWith('Last lap')) return [AMBER, 'tyre', 'Pit lane closed', 'Last lap'];
      if (/ontact|damaged/.test(s)) return [RED, 'car', first, rest || (h.damage > 0 ? `Damage ${Math.floor(h.damage)}%` : 'No damage')];
      return [BLUE, 'flag', first, rest];
    }
    if (h.vsc > 0) return [AMBER, 'car', 'Virtual safety car', 'Stay above the delta'];
    if (h.yellow > 0) return [AMBER, 'flag', 'Yellow flag', 'Slow car on the track'];
    if (a.lane === 2) return [BLUE, 'tyre', 'Tyre change ' + Math.max(0, a.hold).toFixed(1), rubberName ? 'Fitting ' + rubberName : ''];
    if (a.box >= 0 && !a.lane) return [BLUE, 'tyre', 'Box this lap', `Fitting ${rubberName}. ${key('pit')} to change`];
    if (h.racing && h.clock < 1.6) return [GREEN, 'flag', 'Lights out', `${total} laps`];
    if (h.racing && total > 1 && lap === total && wrap(a.s, rd.L) < Math.max(60, a.v * 4) && a.s > rd.L) return ['#f3f4f6', 'chequer', 'Last lap', `P${posSeen}, target P${aim(c)}`];
    return null;
  }

  // ---------------------------------------------------------------- lap against the best lap
  const SLOTS = 256;
  let now = new Float32Array(SLOTS).fill(NaN), best: Float32Array | null = null, slot = -1, lapAt = -1, previous = 0;
  /** the lap times on show at the start of each lap, for a flashback over the line */
  const marks: [number, Float32Array | null][] = [];
  if (!h.racing) {
    // no lap yet: measure against the benchmark, spread over the lap the way the ideal speeds spread it
    best = new Float32Array(SLOTS);
    let sum = 0;
    for (let i = 0; i < rd.n; i++) { best[Math.floor((i / rd.n) * SLOTS)] = sum; sum += 1 / h.plan.ideal[i]; }
    for (let i = 1; i < SLOTS; i++) best[i] = (best[i] || best[i - 1] * (sum / h.reference)) / (sum / h.reference);
  }
  function compare(on: number) {
    const lap = Math.floor(a.s / rd.L), f = (wrap(a.s, rd.L) / rd.L) * SLOTS, i = Math.min(SLOTS - 1, Math.floor(f));
    if (lap !== lapAt) {
      if (lap === lapAt + 1 && lap > 0) {
        previous = lastLap();
        if (Math.abs(previous - a.best) < 1e-3 && !now.some(Number.isNaN)) best = now;
      }
      if (lap < lapAt) [previous, best] = marks[lap] ?? [0, null];
      else marks[Math.max(0, lap)] = [previous, best];
      now = new Float32Array(SLOTS).fill(NaN); lapAt = lap; slot = -1;
    }
    if (i < slot) slot = i - 1;
    if (slot >= 0 || i < 8) while (slot < i) now[++slot] = on;
    if (!best || a.s < 0) return NaN;
    const u = f - i, to = i + 1 < SLOTS ? best[i + 1] : a.best || h.reference;
    return on - (best[i] + (to - best[i]) * u);
  }

  let last = -1, gaps = -1, frames = 0, lit = -1, shown = '';
  const api = {
    radio,
    help(html: string) { e.help.innerHTML = html; },
    /** every frame */
    fast(box: Gearbox, gas: number, stop: number) {
      a = h.you;
      text(e.speed, String(Math.round(Math.abs(a.v) * 3.6)));
      if (e.gear) text(e.gear, a.lane === 2 || a.v < 0.6 ? 'N' : String(box.gear));
      if (++frames % 3 === 0) text(e.rpm, String(Math.round((box.rpm * redline[h.k]) / 5) * 5));
      arc(arcs.rpm, (box.rpm - 0.2) / 0.8);
      const n = Math.max(0, Math.min(REVS, Math.floor(((box.rpm - 0.62) / 0.35) * REVS)));
      if (n !== lit) { lit = n; revs.forEach((q, i) => cls(q, i < n ? `r-rev r-lit${Math.floor((i * 3) / REVS)}` : 'r-rev')); }
      press(gasBar, gas); press(brakeBar, stop);
      if (f1) { arc(arcs.main, a.soc); text(e.charge, Math.round(a.soc * 100) + '%'); }
      else { arc(arcs.main, gas); arc(arcs.second, stop); if (frames % 3 === 0) text(e.charge, Math.round(gas * 100) + '%'); }
    },
    slow() {
      if (Math.abs(h.clock - last) < 0.09) return;
      last = h.clock;
      a = h.you;
      const order = h.field.slice().sort((p, q) => Number(p.dnf) - Number(q.dnf) || Number(q.done) - Number(p.done) || (p.done ? p.time - q.time : q.s - p.s)), pos = order.indexOf(a) + 1, lap = Math.max(1, Math.min(total, 1 + Math.floor(a.s / rd.L)));
      engineer(order, pos);
      const lapText = !h.racing && a.s < 0 ? 'Out lap' : `Lap <b>${lap}</b> / ${total}`;
      if (shown !== lapText) { shown = lapText; e.lap.innerHTML = lapText; }
      cls(e.tower, 'r-tower' + (h.vsc > 0 ? ' r-caution' : ''));
      if (h.racing) {
        const refresh = Math.abs(h.clock - gaps) > 0.4;
        if (refresh) gaps = h.clock;
        let quick = Infinity, holder = -1;
        for (const r of h.field) if (r.best > 0 && r.best < quick) { quick = r.best; holder = r.id; }
        order.forEach((r, i) => {
          const [d, n, bandEl, badge, name, tyre, g] = rows[i], mine = r === a;
          const hide = i > 4 && Math.abs(i + 1 - pos) > 1;
          if (d.hidden !== hide) d.hidden = hide;
          if (hide) return;
          cls(d, [mine && 'r-you', r.id === holder && 'r-fastest', r.dnf && 'r-out', !mine && r.id === c.rival.id && 'r-rival', i === 5 && pos > 7 && 'r-gap', i > 5 && i + 2 === pos && 'r-gap'].filter(Boolean).join(' '));
          const swap = d.dataset.id !== String(r.id);
          if (swap) { d.dataset.id = String(r.id); badge.innerHTML = emblem(c.tier, r.id >> 1); bandEl.style.background = teamPaint(c.tier, r.id >> 1); text(name, surname(r.id)); }
          text(n, String(i + 1));
          tyreMark(tyre, r.tyre);
          if (refresh || swap) text(g, r.dnf ? 'OUT' : r.lane ? 'PIT' : r.penalty ? `+${r.penalty}s pen` : i === 0 ? 'LEADER' : r.done && r.time && order[0].time ? '+' + (r.time - order[0].time).toFixed(3) : r.gap < 60 && h.clock > 0 ? '+' + r.gap.toFixed(3) : '--.---');
        });
        text(e.pos, String(pos)); text(e.of, ` / ${order.length}`);
      } else {
        text(e.pos, tracks[venue(c)]); text(e.of, '');
        const p = h.programme, rowsOf = p === 'track' ? [['Gates', `${h.gateHits} / ${h.gates.length * total}`], ['Missed', String(h.gateSeen - h.gateHits)]]
          : p === 'tyre' ? [['Wear per lap', a.s > rd.L * 0.2 ? ((100 - a.life) / (a.s / rd.L)).toFixed(1) + '%' : '--'], ['Tyre life', Math.round(a.life) + '%']]
          : p === 'energy' ? [['Charge at the line', Math.round(a.soc * 100) + '%'], ['Lap limit', time(h.reference * 1.03)]]
          : [['Benchmark', time(h.reference)], ['Your best', time(a.best)]];
        const html = `<div><i style="background:${teamPaint(c.tier, c.team)}"></i><u>${emblem(c.tier, c.team)}</u><span class="r-name">${surname(a.id)}</span><b>${teamName(c.tier, c.team)}</b></div>` + rowsOf.map(([q, v]) => `<div><span>${q}</span><b>${v}</b></div>`).join('') + (h.invalid ? '<div class="r-bad"><span>Lap invalid</span><b>Track limits</b></div>' : '');
        if (e.goal.dataset.html !== html) { e.goal.dataset.html = html; e.goal.innerHTML = html; }
      }
      // top right: sectors, lap times and the margin
      const on = a.s >= 0 ? h.clock - a.last : 0, fresh = on < 3.5 && a.s > rd.L && !!a.best;
      const against = compare(on);
      text(e.now, h.clock < 0 || a.s < 0 || on < 0 ? '0:00.000' : fresh ? time(lastLap()) : Math.floor(on / 60) + ':' + (on % 60).toFixed(1).padStart(4, '0'));
      const third = Math.floor((wrap(a.s, rd.L) / rd.L) * 3);
      const state = sectors.map((q, i) => {
        const mine = a.splits[i], done = i < third || (third === 0 && fresh);
        const k = !done || !mine ? '' : mine <= h.sectorBest[i] + 1e-6 ? 'r-purple' : mine <= a.bestSplits[i] + 1e-6 ? 'r-green' : 'r-yellow';
        cls(q, k); text(q, done && mine ? shortTime(mine) : 'S' + (i + 1));
        return k;
      });
      text(e.bestName, a.best || h.racing ? 'Best' : 'Target'); text(e.best, time(a.best || (h.racing ? 0 : h.reference))); text(e.prev, time(previous));
      if (h.vsc > 0) {
        // seconds in hand over the speed the safety car allows: positive is slow enough
        const margin = h.vscOver < -50 ? 0 : -h.vscOver;
        text(e.diff, (margin < 0 ? '-' : '+') + Math.abs(margin).toFixed(3)); cls(e.top, 'r-top ' + (margin < 0 ? 'r-slow' : 'r-quick'));
      } else {
        const d = fresh && previous ? previous - (a.best || previous) : against;
        text(e.diff, Number.isFinite(d) ? (d < 0 ? '-' : '+') + Math.abs(d).toFixed(3) : '--.---'); cls(e.top, 'r-top' + (Number.isFinite(d) ? (d > 0.0005 ? ' r-slow' : ' r-quick') : ''));
      }
      // battery, wing and tyres
      if (e.wing) cls(e.wing, a.flap > 0.5 ? 'r-open' : h.wingReady ? 'r-ready' : '');
      if (e.over) cls(e.over, a.boost ? 'r-open' : a.overtake && a.soc > 0.05 ? 'r-ready' : '');
      if (f1) cls(arcs.main, 'r-main' + (a.boost ? ' r-using' : a.soc < 0.2 ? ' r-low' : ''));
      text(e.state, a.lane ? 'Pit lane' : a.boost ? (a.overtake ? 'Overtake' : 'Deploying') : a.flap > 0.5 ? (f1 ? 'Straight mode' : 'DRS open') : h.surface !== 'road' && h.surface !== 'kerb' ? 'Off track' : f1 && a.soc < 0.1 ? 'Battery low' : f1 && a.pedal < -0.05 && a.v > 12 ? 'Harvesting' : '');
      const wear = 100 - a.life, tone = wear < 45 ? '#f2d21b' : wear < 68 ? '#ff9a1f' : '#ff3b30';
      tyreMark(e.comp, a.tyre);
      for (const t of tyres) { arc(t.arc, wear / 100, 400); if (t.arc.style.stroke !== tone) t.arc.style.stroke = tone; text(t.text, Math.round(wear) + '%'); }
      for (const q of rubber) q.style.fill = tone;
      // one figure covers the whole car; the front wing shows it first
      for (const [name, share] of [['wing', 1], ['nose', 0.7], ['floor', 0.75], ['body', 0.5], ['rear', 0.55]] as const) { const x = h.damage * share, fill = x < 6 ? '#1fae38' : x < 22 ? '#d8c51c' : x < 45 ? '#f08a1c' : '#e8222c'; if (parts[name].style.color !== fill) parts[name].style.color = fill; }
      text(e.damage, Math.floor(h.damage) + '%'); if (e.back) text(e.back, String(h.rewinds));
      // start lights, race control and radio
      const start = h.racing && h.clock < 0, on5 = start ? Math.min(5, Math.ceil(5 + h.clock * 1.01)) : 0;
      if (e.lights.hidden === start) e.lights.hidden = !start;
      bulbs.forEach((q, i) => cls(q, i < on5 ? 'r-lit' : ''));
      const say = call(lap);
      if (e.banner.hidden === !!say) e.banner.hidden = !say;
      if (say) {
        if (e.icon.dataset.now !== say[1]) { e.icon.dataset.now = say[1]; e.icon.innerHTML = icons[say[1]]; }
        if (e.banner.dataset.tone !== say[0]) { e.banner.dataset.tone = say[0]; e.banner.style.setProperty('--tone', say[0]); }
        text(e.title, say[2]); text(e.sub, say[3]);
      }
      const talk = h.clock - since < 4.2 ? line : '';
      if (talk) text(e.talk, talk);
      e.radio.classList.toggle('r-show', !!talk);
      const help = h.clock > 7;
      if (e.help.hidden !== help) e.help.hidden = help;
      if (!mw) return;
      chart([...state, h.vsc > 0 || h.yellow > 0 ? 'slow' : '']);
      ink.clearRect(0, 0, mw, mh); ink.drawImage(still, 0, 0);
      ink.lineWidth = 1.3 * unit; ink.strokeStyle = '#0a0b12';
      for (let i = order.length - 1; i >= 0; i--) {
        const r = order[i];
        if (r === a || r.done) continue;
        const [x, y] = spot(r.s); ink.beginPath(); ink.arc(x, y, 3.3 * unit, 0, 7); ink.fillStyle = teamPaint(c.tier, r.id >> 1); ink.fill(); ink.stroke();
      }
      const [x, y] = spot(a.s);
      ink.save(); ink.translate(x, y); ink.rotate(rd.yaw[rd.index(a.s)] + quarter + h.heading); ink.scale(unit, unit);
      ink.beginPath(); ink.moveTo(7.5, 0); ink.lineTo(-4.5, -5); ink.lineTo(-2.4, 0); ink.lineTo(-4.5, 5); ink.closePath();
      ink.lineJoin = 'round'; ink.lineWidth = 3.4; ink.strokeStyle = '#fff'; ink.stroke(); ink.fillStyle = RED; ink.fill(); ink.restore();
    },
  };
  function lastLap() { return a.splits[0] + a.splits[1] + a.splits[2]; }
  return api;
}
