import type { CameraMode } from '../core/types';
import type { Settings } from '../core/settings';
import { MODES, modeById, type ModeDef, type ModeId } from '../game/modes';
import { COMPOUNDS, FUEL, type CarSetup } from '../game/Setup';
import { levelOf, recordsFor, type Profile } from '../game/Profile';
import { CIRCUITS, type Circuit, type CircuitId } from '../world/circuits';
import { CARS, carStats, recordKey, type Car, type CarId, type CarStats } from '../car/cars';
import type { SessionResult } from '../game/Session';
import { icon } from './icons';
import './front.css';
import { WEATHER, WEATHER_IDS } from '../gfx/Weather';

export type Screen = 'play' | 'garage' | 'records' | 'settings';

export type FrontEvent =
  | { type: 'start'; mode: ModeId; variant: string }
  | { type: 'resume' }
  | { type: 'restart' }
  | { type: 'quit' }
  | { type: 'settings'; settings: Settings }
  | { type: 'setup'; setup: CarSetup }
  | { type: 'camera'; mode: CameraMode }
  | { type: 'screen'; screen: Screen }
  | { type: 'orbit'; dx: number }
  | { type: 'circuit'; id: CircuitId }
  | { type: 'car'; id: CarId };

type Layer = 'menu' | 'pause' | 'results' | null;

/** one adjustable row, on the settings or on the car setup */
interface Row {
  key: string; label: string; t: 'seg' | 'range' | 'toggle' | 'step';
  opts?: [string, string][]; min?: number; max?: number; step?: number; fmt?: (v: number) => string;
}

const hhmm = (h: number) => { const m = Math.round(h * 4) * 15; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const pct = (v: number) => Math.round(v * 100) + '%';
const level = (v: number) => (v === 0 ? 'Off' : String(v));

const WEATHER_ROW: Row = { key: 'weather', label: 'Weather', t: 'step', opts: WEATHER_IDS.map((w) => [w, WEATHER[w].label]) };
/** the garage's track-conditions line: weather, and whether the road is wet */
const condText = (s: Settings) => {
  const w = WEATHER[s.weather] ?? WEATHER.clear;
  return `${w.label} · ${w.wet >= 0.5 ? 'Wet' : w.wet > 0 ? 'Damp' : 'Dry'}`;
};

const SETTING_GROUPS: { title: string; rows: Row[] }[] = [
  { title: 'Graphics', rows: [
    { key: 'quality', label: 'Quality', t: 'seg', opts: [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']] },
    { key: 'renderScale', label: 'Render scale', t: 'range', min: 0.5, max: 1, step: 0.05, fmt: pct },
    { key: 'fov', label: 'Field of view', t: 'range', min: 45, max: 75, step: 1, fmt: (v) => Math.round(v) + '°' },
    { key: 'shadows', label: 'Shadows', t: 'toggle' },
    { key: 'bloom', label: 'Bloom', t: 'toggle' },
    { key: 'reflections', label: 'Puddle reflections', t: 'seg', opts: [['off', 'Off'], ['low', 'Low'], ['high', 'High']] },
    { key: 'particles', label: 'Particles', t: 'range', min: 0, max: 1, step: 0.05, fmt: (v) => (v > 0 ? pct(v) : 'Off') },
  ] },
  { title: 'Driving', rows: [
    { key: 'transmission', label: 'Transmission', t: 'seg', opts: [['auto', 'Auto'], ['manual', 'Manual']] },
    { key: 'steeringAssist', label: 'Steering assist', t: 'toggle' },
    { key: 'racingLine', label: 'Racing line', t: 'toggle' },
    { key: 'units', label: 'Units', t: 'seg', opts: [['kmh', 'km/h'], ['mph', 'mph']] },
  ] },
  { title: 'World & sound', rows: [
    { key: 'timeOfDay', label: 'Time of day', t: 'range', min: 8, max: 23, step: 0.25, fmt: hhmm },
    WEATHER_ROW,
    { key: 'headlights', label: 'Headlights', t: 'seg', opts: [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']] },
    { key: 'volume', label: 'Volume', t: 'range', min: 0, max: 1, step: 0.05, fmt: pct },
  ] },
];

const SETUP_ROWS: Row[] = [
  { key: 'fuel', label: 'Fuel', t: 'range', min: FUEL.min, max: FUEL.max, step: 1, fmt: (v) => Math.round(v) + ' L' },
  { key: 'compound', label: 'Tyre compound', t: 'step', opts: COMPOUNDS.map((c) => [c, c[0].toUpperCase() + c.slice(1)]) },
  { key: 'brakeBias', label: 'Brake bias', t: 'range', min: 0.55, max: 0.75, step: 0.01, fmt: pct },
  { key: 'tc', label: 'Traction control', t: 'range', min: 0, max: 5, step: 1, fmt: level },
  { key: 'abs', label: 'ABS', t: 'range', min: 0, max: 5, step: 1, fmt: level },
];

const CONTROLS: [string[], string][] = [
  [['W', '↑'], 'Throttle'], [['S', '↓'], 'Brake'], [['A', 'D', '←', '→'], 'Steer'],
  [['E'], 'Shift up'], [['Q'], 'Shift down'], [['C'], 'Camera'], [['R'], 'Reset to track'],
  [['L'], 'Headlights'], [['H'], 'Hide HUD'], [['B'], 'Look back'], [['Z', 'X'], 'Look left / right'], [['Esc'], 'Pause'],
];

const CAMS: CameraMode[] = ['cockpit', 'bonnet', 'chase'];
const CAM_NAME: Record<CameraMode, string> = { cockpit: 'Cockpit', bonnet: 'Bonnet', chase: 'Chase' };

/** the play grid: row by row, playable modes first, locked ones in the bottom row */
const GRID: { id: ModeId; size: 'l' | 'm' | 's' }[] = [
  { id: 'gt3', size: 'l' }, { id: 'endurance', size: 'l' },
  { id: 'timetrial', size: 'm' }, { id: 'drift', size: 'm' }, { id: 'open', size: 'm' },
  { id: 'formula', size: 's' }, { id: 'career', size: 's' }, { id: 'karting', size: 's' }, { id: 'rally', size: 's' },
];

/** car picker stats, worked out from each spec once; bars fill across a fixed GT3 range, not min..max of the
 * field, so near-equal BoP cars show near-equal bars */
const STATS = new Map(CARS.map((c) => [c.id, carStats(c.spec)]));
const STAT_BARS: [label: string, get: (s: CarStats) => number, lo: number, hi: number, fmt: (v: number) => string][] = [
  ['Power', (s) => s.kw, 250, 450, (v) => `${Math.round(v)} kW`],
  ['Weight', (s) => s.kg, 1100, 1400, (v) => `${Math.round(v).toLocaleString('en-US')} kg`],
  ['Downforce', (s) => s.downforce, 2500, 5000, (v) => `${(v / 1000).toFixed(1)} kN`],
  ['Top speed', (s) => s.topKmh, 220, 300, (v) => `${Math.round(v)} km/h`],
];

const fmtTime = (t: number | null) => {
  if (t === null || !isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
};

// absolute, because a url() inside a custom property resolves against the stylesheet that uses it, not the page
/** a car's picture for the pickers, rendered in the game (work/cars/capture.js) */
const CAR_ART = (id: CarId) => new URL(`${import.meta.env.BASE_URL}assets/ui/cars/${id}.webp`, document.baseURI).href;
const ART = (name: string) => new URL(`${import.meta.env.BASE_URL}assets/ui/cards/${name}.webp`, document.baseURI).href;

export const wordmark = (cls = '') => `<div class="ax-wm ${cls}"><b>Apex</b><i></i><b>Circuit</b></div>`;

/**
 * The menus: Play (mode select), Garage (car setup), Records and Settings under one top bar, plus the pause
 * panel and the results card. Everything is reachable by arrow keys + Enter as well as the mouse.
 */
export class FrontEnd {
  private readonly el: HTMLElement;
  private cb: ((e: FrontEvent) => void) | null = null;
  private layer: Layer = null;
  private screen: Screen = 'play';
  private pauseView: 'list' | 'settings' = 'list';
  private focus: HTMLElement | null = null;
  private settings: Settings;
  private setup: CarSetup;
  private profile: Profile;
  private bestLap: () => number | null;
  private readonly circuit: Circuit;
  private car: Car;
  private emitTimer = 0;
  private pending: FrontEvent | null = null;
  private pauseTitle = '';
  private result: SessionResult | null = null;
  private resultXpFrom = 0;
  private drag: { x: number } | null = null;

  constructor(o: { root: HTMLElement; settings: Settings; setup: CarSetup; profile: Profile; bestLap: () => number | null; circuit: Circuit; car: Car }) {
    this.circuit = o.circuit;
    this.car = o.car;
    this.settings = { ...o.settings };
    this.setup = { ...o.setup };
    this.profile = o.profile;
    this.bestLap = o.bestLap;
    this.el = document.createElement('div');
    this.el.className = 'ax';
    o.root.appendChild(this.el);
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.el.addEventListener('pointermove', (e) => this.onPointerMove(e));
    this.el.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointerup', () => { this.drag = null; });
    window.addEventListener('keydown', (e) => this.onKey(e), true);
  }

  onEvent(cb: (e: FrontEvent) => void) { this.cb = cb; }
  get isOpen() { return this.layer !== null; }
  /** the car now in the game (after a swap, or when one failed) */
  setCar(car: Car) {
    this.car = car;
    if (this.layer === 'menu') this.render();
  }

  /** a picked car is loading: its card and the garage's car box pulse until setCar */
  setCarLoading(id: CarId) {
    this.el.querySelector(`.ax-cars [data-car="${id}"]`)?.classList.add('busy');
    this.el.querySelector('.ax-panel .carsel')?.classList.add('busy');
  }

  get currentScreen() { return this.layer === 'menu' ? this.screen : null; }

  showMenu(screen: Screen = 'play') {
    this.layer = 'menu';
    this.go(screen);
    this.el.classList.add('on');
  }

  showPause(title: string) {
    this.layer = 'pause'; this.pauseView = 'list'; this.pauseTitle = title;
    this.render();
    this.el.classList.add('on');
  }

  showResults(r: SessionResult, xpBefore: number) {
    this.layer = 'results'; this.result = r; this.resultXpFrom = xpBefore;
    this.render();
    this.el.classList.add('on');
  }

  hide() {
    this.flush();
    this.layer = null;
    this.el.classList.remove('on');
    this.el.innerHTML = '';
    this.focus = null;
  }

  // ------------------------------------------------------------------ rendering

  private emit(e: FrontEvent) { this.cb?.(e); }

  private go(screen: Screen) {
    this.screen = screen;
    this.render();
    this.emit({ type: 'screen', screen });
  }

  private render() {
    const keep = this.focus?.dataset.id;
    let html = '';
    if (this.layer === 'menu') html = this.shell();
    else if (this.layer === 'pause') html = this.pause();
    else if (this.layer === 'results') html = this.results();
    this.el.innerHTML = html;
    this.el.dataset.layer = this.layer ?? '';
    this.el.dataset.view = this.layer === 'menu' ? this.screen : ''; // not data-screen: clicks find tabs by that
    this.bindRows();
    const again = keep ? this.el.querySelector<HTMLElement>(`[data-nav][data-id="${keep}"]`) : null;
    this.setFocus(again ?? this.firstFocus());
    if (this.layer === 'results') requestAnimationFrame(() => this.el.querySelector('.ax-res')?.classList.add('in'));
  }

  private firstFocus(): HTMLElement | null {
    const pick = this.layer === 'menu'
      ? { play: '[data-id="card:gt3"]', garage: '[data-id="go:practice"]', records: '[data-id="tab:records"]', settings: '[data-id="settings:quality"]' }[this.screen]
      : this.layer === 'pause' ? (this.pauseView === 'list' ? '[data-id="p:resume"]' : '[data-id="settings:quality"]') : '[data-id="r:again"]';
    return this.el.querySelector<HTMLElement>(pick) ?? this.el.querySelector<HTMLElement>('[data-nav]');
  }

  private shell(): string {
    const tabs: [Screen, string][] = [['play', 'Play'], ['garage', 'Garage'], ['records', 'Records'], ['settings', 'Settings']];
    const nav = tabs.map(([s, l]) => `<button class="ax-tab${s === this.screen ? ' on' : ''}" data-nav data-id="tab:${s}" data-screen="${s}">${l}</button>`).join('');
    const body = this.screen === 'play' ? this.play() : this.screen === 'garage' ? this.garage() : this.screen === 'records' ? this.records() : this.settingsScreen();
    return `<div class="ax-menu">
      <header class="ax-top">${wordmark()}<nav class="ax-nav">${nav}</nav>${this.profileChip()}</header>
      <main class="ax-body">${body}</main>
    </div>`;
  }

  private profileChip(): string {
    const p = this.profile, l = levelOf(p.xp);
    return `<div class="ax-me"><div class="av">${p.name.slice(0, 1).toUpperCase()}</div>
      <div class="who"><b>${p.name}</b><span class="lv">Lv. ${l.level}</span><i class="xp"><em style="width:${(100 * l.into) / l.need}%"></em></i></div></div>`;
  }

  private play(): string {
    const cards = GRID.map(({ id, size }) => this.card(modeById(id), size)).join('');
    const p = this.profile, l = levelOf(p.xp);
    const last = p.lastMode ? modeById(p.lastMode) : null;
    const lastVar = last?.variants.find((v) => v.id === p.lastVariant)?.label;
    const best = this.bestLap();
    return `<section class="ax-play">
      <div class="ax-head"><h1><i>/</i>Select mode</h1>${this.circuitPicker()}</div>
      ${this.carPicker()}
      <div class="ax-grid">${cards}</div>
      <footer class="ax-foot">
        <div class="lvl"><span class="badge">Lv.<b>${l.level}</b></span><div><b>${p.name}</b><span class="num">${Math.round(l.into).toLocaleString('en-US')} / ${l.need.toLocaleString('en-US')} XP</span><i class="xp"><em style="width:${(100 * l.into) / l.need}%"></em></i></div></div>
        <div class="stat">${icon('lap')}<div><span>Best lap · ${this.circuit.short}</span><b class="num">${fmtTime(best)}</b></div></div>
        <div class="stat">${icon('road')}<div><span>Last session</span><b>${last ? `${last.title}${lastVar ? ' · ' + lastVar : ''}` : '—'}</b></div></div>
        <button class="ax-cta" data-nav data-id="go:continue">${last ? 'Continue' : 'Start'}${icon('arrow')}</button>
      </footer>
    </section>`;
  }

  /** the circuit every mode runs on; picking another one saves it and reloads into it */
  private circuitPicker(): string {
    const b = (c: Circuit) => `<button class="${c.id === this.circuit.id ? 'on' : ''}" data-nav data-id="circ:${c.id}" data-circuit="${c.id}">
        <b>${c.title}</b><span class="num">${c.km.toFixed(1)} km · ${c.corners} corners</span></button>`;
    return `<div class="ax-circ"><span class="lbl">Circuit</span>${CIRCUITS.map(b).join('')}</div>`;
  }

  /** the car every mode runs with; picking another one saves it and swaps it in (no reload) */
  private carPicker(): string {
    const card = (c: Car) => {
      const s = STATS.get(c.id)!;
      const bars = STAT_BARS.map(([label, get, lo, hi, fmt]) => {
        const v = get(s), w = Math.max(4, Math.min(100, (100 * (v - lo)) / (hi - lo)));
        return `<span class="st"><em>${label}</em><i><u style="width:${w.toFixed(0)}%"></u></i><b class="num">${fmt(v)}</b></span>`;
      }).join('');
      return `<button class="${c.id === this.car.id ? 'on' : ''}" data-nav data-id="car:${c.id}" data-car="${c.id}">
        <span class="sw" style="--paint:#${c.model.paint.toString(16).padStart(6, '0')};--shot:url('${CAR_ART(c.id)}')"></span>
        <b>${c.name}</b><span class="tg">${c.tagline}</span><span class="ly">${c.layout}</span>
        <span class="bars">${bars}</span></button>`;
    };
    return `<div class="ax-cars"><span class="lbl">Car</span><div class="row">${CARS.map(card).join('')}</div></div>`;
  }

  private card(m: ModeDef, size: string): string {
    const art = `style="--art:url('${ART(m.art)}')"`;
    if (!m.playable) {
      return `<article class="ax-card s-${size} locked" ${art} data-nav data-id="card:${m.id}" data-locked="${m.id}"><div class="in">
        <div class="art"></div><div class="txt"><h3>${m.title}</h3><p>${this.tag(m)}</p></div>
        <span class="soon">${icon('lock')}Coming soon</span></div></article>`;
    }
    const multi = m.variants.length > 1;
    const vars = m.variants.map((v) => `<button class="var" ${multi ? 'data-nav' : ''} data-id="var:${m.id}:${v.id}" data-start="${m.id}:${v.id}">${v.label}</button>`).join('<i>/</i>');
    return `<article class="ax-card s-${size}" ${art} ${multi ? '' : 'data-nav'} data-id="card:${m.id}" data-start="${m.id}:${m.variants[0].id}"><div class="in">
      <div class="art"></div>
      <div class="txt"><h3>${m.title}<i class="sl">///</i></h3><p>${this.tag(m)}</p></div>
      <div class="vars">${vars}</div>
      <span class="go">${icon('arrow')}</span></div></article>`;
  }

  private tag(m: ModeDef) { return m.tag.replace('{track}', this.circuit.short); }

  private garage(): string {
    const rows = SETUP_ROWS.map((r) => this.row('setup', r)).join('') + this.row('settings', WEATHER_ROW);
    const mass = Math.round(this.car.spec.mass + (this.setup.fuel - 45) * FUEL.density);
    return `<section class="ax-garage">
      <div class="stage" data-orbit>
        <div class="cap"><h1>${this.car.name}<i class="sl">///</i></h1><p>${this.car.layout} · 6-speed sequential · <span class="num" data-k="mass">${mass.toLocaleString('en-US')} kg</span></p></div>
        <div class="hint">Drag to rotate</div>
      </div>
      <aside class="ax-panel">
        <div class="lbl">Car</div>
        <div class="carsel">
          <button class="arr" data-nav data-id="garage:prev" data-car="${this.carStep(-1)}" aria-label="Previous car">‹</button>
          <button class="sel" data-nav data-id="garage:car" data-screen="play"><i class="shot" style="--shot:url('${CAR_ART(this.car.id)}')"></i><b>${this.car.name}</b><span>All cars on Play</span></button>
          <button class="arr" data-nav data-id="garage:next" data-car="${this.carStep(1)}" aria-label="Next car">›</button>
        </div>
        <div class="rows">${rows}</div>
        <div class="cond"><div class="lbl">Track conditions</div>
          <div class="grid"><span>${icon('sun')}${hhmm(this.settings.timeOfDay)}</span><span data-k="cond">${icon('drop')}${condText(this.settings)}</span><span>${icon('road')}${this.circuit.short} · ${this.circuit.km.toFixed(1)} km</span></div></div>
        <button class="ax-cta wide" data-nav data-id="go:practice" data-start="gt3:hotlap">Enter practice${icon('arrow')}</button>
      </aside>
    </section>`;
  }

  /** the car `d` places along the list from the current one, wrapping */
  private carStep(d: number): CarId {
    const i = CARS.findIndex((c) => c.id === this.car.id);
    return CARS[(i + d + CARS.length) % CARS.length].id;
  }

  private records(): string {
    const p = this.profile, l = levelOf(p.xp), c = this.circuit, r = recordsFor(p, recordKey(c.trackName, this.car.id));
    const e = (k: string) => (r.endurance[k] !== undefined ? fmtTime(r.endurance[k]) : '—');
    const tiles: [string, string, string][] = [
      ['Level', String(l.level), `${Math.round(p.xp).toLocaleString('en-US')} XP total`],
      ['Best lap', fmtTime(this.bestLap()), `${c.short} · ${this.car.name}`],
      ['Distance', `${p.km.toFixed(1)} km`, `${p.laps} laps completed`],
      ['Drift score', r.driftBest ? Math.round(r.driftBest).toLocaleString('en-US') : '—', `Score attack, 3 minutes · ${c.short}`],
      ['Best drift chain', r.driftChain ? Math.round(r.driftChain).toLocaleString('en-US') : '—', 'One unbroken slide'],
      ['Endurance', e('3'), `${c.short} · 6 laps ${e('6')} · 12 laps ${e('12')}`],
    ];
    return `<section class="ax-records"><div class="ax-head"><h1><i>/</i>Records</h1><p>${c.title} · saved on this device</p></div>
      <div class="tiles">${tiles.map(([k, v, s]) => `<div class="tile"><span>${k}</span><b class="num">${v}</b><em>${s}</em></div>`).join('')}</div></section>`;
  }

  private settingsBody(): string {
    const groups = SETTING_GROUPS.map((g) => `<div class="grp"><div class="lbl">${g.title}</div>${g.rows.map((r) => this.row('settings', r)).join('')}</div>`).join('');
    const keys = CONTROLS.map(([ks, l]) => `<li><span>${l}</span><span class="caps">${ks.map((k) => `<kbd>${k}</kbd>`).join('')}</span></li>`).join('');
    return `<div class="ax-settings"><div class="cols">${groups}</div><div class="grp keys"><div class="lbl">Controls</div><ul>${keys}</ul></div></div>`;
  }

  private settingsScreen(): string {
    return `<section class="ax-set"><div class="ax-head"><h1><i>/</i>Settings</h1><p>Saved on this device</p></div>${this.settingsBody()}</section>`;
  }

  private row(kind: 'settings' | 'setup', r: Row): string {
    const id = `${kind}:${r.key}`;
    let ctl = '';
    if (r.t === 'seg') ctl = `<span class="seg">${r.opts!.map(([v, l]) => `<button tabindex="-1" data-v="${v}">${l}</button>`).join('')}</span>`;
    else if (r.t === 'toggle') ctl = '<span class="sw"></span>';
    else if (r.t === 'step') ctl = `<span class="stp"><button tabindex="-1" data-d="-1">${icon('chevL')}</button><b></b><button tabindex="-1" data-d="1">${icon('chevR')}</button></span>`;
    else ctl = `<input type="range" tabindex="-1" min="${r.min}" max="${r.max}" step="${r.step}">`;
    const val = r.t === 'range' ? '<b class="rv num"></b>' : '';
    return `<div class="ax-row t-${r.t}" data-nav data-id="${id}" data-row="${id}"><span class="lab">${r.label}</span>${val}<span class="ctl">${ctl}</span></div>`;
  }

  private pause(): string {
    const cam = CAM_NAME[this.settings.camera];
    const items: [string, string, string, string?][] = [
      ['resume', 'resume', 'Resume'], ['restart', 'restart', 'Restart'], ['camera', 'camera', 'Camera', cam],
      ['settings', 'settings', 'Settings'], ['quit', 'quit', 'Quit to menu'],
    ];
    const list = items.map(([id, ic, l, v]) => `<button class="ax-item" data-nav data-id="p:${id}" data-p="${id}">${icon(ic)}<span>${l}</span>${v ? `<em>${v}</em>` : ''}</button>`).join('');
    const body = this.pauseView === 'list'
      ? `<div class="ax-list">${list}</div>`
      : `<button class="ax-back" data-nav data-id="p:back" data-p="back">${icon('back')}Back</button>${this.settingsBody()}`;
    return `<div class="ax-pause ${this.pauseView}">${wordmark('sm')}<h1>Paused<small>${this.pauseTitle}</small></h1>${body}
      <div class="ax-hints"><span><kbd>↑↓</kbd>Select</span><span><kbd>Enter</kbd>Confirm</span><span><kbd>Esc</kbd>${this.pauseView === 'list' ? 'Resume' : 'Back'}</span></div></div>`;
  }

  private results(): string {
    const r = this.result!;
    const before = levelOf(this.resultXpFrom), after = levelOf(this.resultXpFrom + r.xp);
    const lines = r.lines.map(([k, v]) => `<li><span>${k}</span><b class="num">${v}</b></li>`).join('');
    return `<div class="ax-res">
      <div class="top"><span class="mode">${r.title}</span>${r.record ? '<span class="rec">New record</span>' : ''}</div>
      <div class="hl"><span>${r.headline[0]}</span><b class="num">${r.headline[1]}</b></div>
      <ul>${lines}</ul>
      <div class="xpline"><b class="num">+${r.xp.toLocaleString('en-US')} XP</b><span>${after.level > before.level ? `Level up · Lv. ${after.level}` : `Lv. ${after.level}`}</span>
        <i class="xp"><em style="width:${(100 * after.into) / after.need}%"></em></i></div>
      <div class="btns"><button class="ax-cta" data-nav data-id="r:again" data-r="again">Go again${icon('restart')}</button>
        <button class="ax-ghost" data-nav data-id="r:menu" data-r="menu">Menu</button></div>
    </div>`;
  }

  // ------------------------------------------------------------------ rows (settings + setup)

  private rowDef(id: string): { kind: 'settings' | 'setup'; r: Row } | null {
    const [kind, key] = id.split(':') as ['settings' | 'setup', string];
    const r = kind === 'setup' ? SETUP_ROWS.find((x) => x.key === key) : SETTING_GROUPS.flatMap((g) => g.rows).find((x) => x.key === key);
    return r ? { kind, r } : null;
  }

  private target(kind: 'settings' | 'setup') {
    return (kind === 'settings' ? this.settings : this.setup) as unknown as Record<string, unknown>;
  }

  private bindRows() {
    this.el.querySelectorAll<HTMLElement>('[data-row]').forEach((el) => {
      const d = this.rowDef(el.dataset.row!); if (!d) return;
      const { kind, r } = d;
      if (r.t === 'range') {
        const inp = el.querySelector('input') as HTMLInputElement;
        inp.addEventListener('input', () => this.set(kind, r.key, parseFloat(inp.value), true));
        inp.addEventListener('pointerup', () => inp.blur());
      }
      el.querySelectorAll<HTMLElement>('.seg button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); this.set(kind, r.key, b.dataset.v); }));
      el.querySelectorAll<HTMLElement>('.stp button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); this.adjust(el, Number(b.dataset.d)); }));
      this.refreshRow(el);
    });
  }

  private refreshRow(el: HTMLElement) {
    const d = this.rowDef(el.dataset.row!); if (!d) return;
    const { kind, r } = d;
    const v = this.target(kind)[r.key];
    if (r.t === 'seg') el.querySelectorAll<HTMLElement>('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
    else if (r.t === 'toggle') el.querySelector('.sw')!.classList.toggle('on', !!v);
    else if (r.t === 'step') el.querySelector('.stp b')!.textContent = r.opts!.find(([k]) => k === v)?.[1] ?? String(v);
    else {
      const n = v as number;
      const inp = el.querySelector('input') as HTMLInputElement;
      inp.value = String(n);
      inp.style.setProperty('--p', ((n - r.min!) / (r.max! - r.min!)) * 100 + '%');
      el.querySelector('.rv')!.textContent = r.fmt!(n);
    }
  }

  private set(kind: 'settings' | 'setup', key: string, v: unknown, debounce = false) {
    this.target(kind)[key] = v;
    const el = this.el.querySelector<HTMLElement>(`[data-row="${kind}:${key}"]`);
    if (el) this.refreshRow(el);
    if (kind === 'settings' && key === 'weather') {
      const c = this.el.querySelector('[data-k="cond"]');
      if (c) c.innerHTML = icon('drop') + condText(this.settings);
    }
    if (kind === 'setup' && key === 'fuel') {
      const m = this.el.querySelector('[data-k="mass"]');
      if (m) m.textContent = Math.round(1300 + ((v as number) - 45) * FUEL.density).toLocaleString('en-US') + ' kg';
    }
    this.pending = kind === 'settings' ? { type: 'settings', settings: { ...this.settings } } : { type: 'setup', setup: { ...this.setup } };
    window.clearTimeout(this.emitTimer);
    if (debounce) this.emitTimer = window.setTimeout(() => this.flush(), 150); else this.flush();
  }

  private flush() {
    window.clearTimeout(this.emitTimer); this.emitTimer = 0;
    if (this.pending) { const e = this.pending; this.pending = null; this.emit(e); }
  }

  /** left/right on a focused row */
  private adjust(el: HTMLElement, dir: number) {
    const d = this.rowDef(el.dataset.row!); if (!d) return;
    const { kind, r } = d;
    const cur = this.target(kind)[r.key];
    if (r.t === 'seg' || r.t === 'step') {
      const i = r.opts!.findIndex(([v]) => v === cur);
      const n = Math.max(0, Math.min(r.opts!.length - 1, i + dir));
      if (n !== i) this.set(kind, r.key, r.opts![n][0]);
    } else if (r.t === 'toggle') this.set(kind, r.key, !cur);
    else {
      const step = r.step!;
      const n = Math.max(r.min!, Math.min(r.max!, Math.round(((cur as number) + dir * step) / step) * step));
      this.set(kind, r.key, +n.toFixed(4), true);
    }
  }

  // ------------------------------------------------------------------ input

  private setFocus(el: HTMLElement | null) {
    if (this.focus === el) return;
    this.focus?.classList.remove('foc');
    this.focus = el;
    if (el) { el.classList.add('foc'); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  }

  /** nearest focusable in the arrow's direction, favouring ones in line with the current one */
  private moveFocus(dx: number, dy: number) {
    const all = Array.from(this.el.querySelectorAll<HTMLElement>('[data-nav]'));
    if (!this.focus) { this.setFocus(all[0] ?? null); return; }
    // up/down from a variant moves between cards, so measure from the card that holds it
    const a = (dy ? this.focus.closest<HTMLElement>('.ax-card') ?? this.focus : this.focus).getBoundingClientRect();
    let best: HTMLElement | null = null, bestScore = Infinity;
    for (const el of all) {
      if (el === this.focus) continue;
      const b = el.getBoundingClientRect();
      if (!b.width) continue;
      // edge to edge: the target has to lie past the current box's far edge, not just past its centre
      // (a tab above and to the right of a wide card is not "right of" it)
      const along = dx > 0 ? b.left - a.right : dx < 0 ? a.left - b.right : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
      if (along < -8) continue;
      // gap between the two boxes across the direction of travel (0 when they overlap)
      const across = dx ? Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)) : Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
      if (dx && across > a.height) continue; // left/right stays in its row
      const score = Math.max(0, along) + across * 3;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) this.setFocus(best);
  }

  private activate(el: HTMLElement) {
    if (el.dataset.row) { const d = this.rowDef(el.dataset.row); if (d && (d.r.t === 'toggle' || d.r.t === 'seg' || d.r.t === 'step')) this.cycle(el, d.r); return; }
    el.click();
  }

  private cycle(el: HTMLElement, r: Row) {
    if (r.t === 'toggle') { this.adjust(el, 1); return; }
    const d = this.rowDef(el.dataset.row!)!;
    const cur = this.target(d.kind)[r.key];
    const i = r.opts!.findIndex(([v]) => v === cur);
    this.set(d.kind, r.key, r.opts![(i + 1) % r.opts!.length][0]);
  }

  private onClick(e: MouseEvent) {
    const t = e.target as HTMLElement;
    if (t.closest('input,.seg button,.stp button')) return;
    const nav = t.closest<HTMLElement>('[data-nav]');
    if (nav) this.setFocus(nav);
    const start = t.closest<HTMLElement>('[data-start]');
    if (start) { const [mode, variant] = start.dataset.start!.split(':'); this.emit({ type: 'start', mode: mode as ModeId, variant }); return; }
    const circ = t.closest<HTMLElement>('[data-circuit]')?.dataset.circuit as CircuitId | undefined;
    if (circ) { if (circ !== this.circuit.id) this.emit({ type: 'circuit', id: circ }); return; }
    const car = t.closest<HTMLElement>('[data-car]')?.dataset.car as CarId | undefined;
    if (car) { if (car !== this.car.id) this.emit({ type: 'car', id: car }); return; }
    const locked = t.closest<HTMLElement>('[data-locked]');
    if (locked) { locked.classList.remove('nope'); void locked.offsetWidth; locked.classList.add('nope'); return; }
    const scr = t.closest<HTMLElement>('[data-screen]');
    if (scr) { this.go(scr.dataset.screen as Screen); return; }
    const row = t.closest<HTMLElement>('[data-row]');
    if (row) { this.activate(row); return; }
    if (t.closest('[data-id="go:continue"]')) {
      const p = this.profile;
      const m = p.lastMode ? modeById(p.lastMode) : MODES[0];
      const v = m.variants.find((x) => x.id === p.lastVariant) ?? m.variants[0];
      this.emit({ type: 'start', mode: m.id, variant: v.id });
      return;
    }
    const p = t.closest<HTMLElement>('[data-p]')?.dataset.p;
    if (p) {
      if (p === 'resume') this.emit({ type: 'resume' });
      else if (p === 'restart') this.emit({ type: 'restart' });
      else if (p === 'quit') this.emit({ type: 'quit' });
      else if (p === 'settings') { this.pauseView = 'settings'; this.render(); }
      else if (p === 'back') { this.flush(); this.pauseView = 'list'; this.render(); this.setFocus(this.el.querySelector('[data-id="p:settings"]')); }
      else if (p === 'camera') {
        const next = CAMS[(CAMS.indexOf(this.settings.camera) + 1) % CAMS.length];
        this.settings.camera = next;
        const em = this.el.querySelector('[data-p="camera"] em'); if (em) em.textContent = CAM_NAME[next];
        this.emit({ type: 'camera', mode: next });
      }
      return;
    }
    const r = t.closest<HTMLElement>('[data-r]')?.dataset.r;
    if (r === 'again') this.emit({ type: 'restart' });
    else if (r === 'menu') this.emit({ type: 'quit' });
  }

  private onPointerMove(e: PointerEvent) {
    if (this.drag) {
      this.emit({ type: 'orbit', dx: e.clientX - this.drag.x });
      this.drag.x = e.clientX;
      return;
    }
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const nav = (e.target as HTMLElement).closest<HTMLElement>('[data-nav]');
    if (nav) this.setFocus(nav);
  }

  private onPointerDown(e: PointerEvent) {
    if ((e.target as HTMLElement).closest('[data-orbit]') && !(e.target as HTMLElement).closest('[data-nav]')) this.drag = { x: e.clientX };
  }

  private onKey(e: KeyboardEvent) {
    if (!this.layer) return;
    const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    const f = this.focus;
    switch (e.key) {
      case 'Escape':
        if (this.layer === 'menu' && this.screen !== 'play') { eat(); if (!e.repeat) { this.flush(); this.go('play'); } }
        else if (this.layer === 'pause' && this.pauseView !== 'list') { eat(); if (!e.repeat) this.el.querySelector<HTMLElement>('[data-p="back"]')?.click(); }
        else if (this.layer === 'results') { eat(); if (!e.repeat) this.emit({ type: 'quit' }); }
        return;
      case 'ArrowLeft': case 'ArrowRight': {
        eat();
        const d = e.key === 'ArrowLeft' ? -1 : 1;
        if (f?.dataset.row) this.adjust(f, d); else this.moveFocus(d, 0);
        return;
      }
      case 'ArrowUp': eat(); this.moveFocus(0, -1); return;
      case 'ArrowDown': eat(); this.moveFocus(0, 1); return;
      case 'Enter': case ' ':
        eat(); if (!e.repeat && f) this.activate(f); return;
    }
  }
}
