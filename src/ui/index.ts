import type { TrackData } from '../world/TrackData';
import type { CarTelemetry, CameraMode } from '../core/types';
import type { Settings } from '../core/settings';
import type { LapState } from '../game/LapTimer';
import { loadBestLap } from '../game/LapTimer';
import { icon } from './icons';

export type UIEvent =
  | { type: 'start'; mode: 'hotlap' | 'free' }
  | { type: 'resume' }
  | { type: 'restart' }
  | { type: 'quit' }
  | { type: 'settings'; settings: Settings }
  | { type: 'camera'; mode: CameraMode };

type View = 'list' | 'settings' | 'controls';
type Mode = 'menu' | 'pause' | null;

interface Item { id: string; icon: string; label: string; value?: string; disabled?: boolean }
interface Row {
  key: keyof Settings | 'back'; label: string; t: 'seg' | 'range' | 'toggle' | 'back';
  opts?: [string, string][]; min?: number; max?: number; step?: number; fmt?: (v: number) => string;
  el?: HTMLElement;
}

const CAMS: CameraMode[] = ['cockpit', 'bonnet', 'chase'];
const CAM_NAME: Record<CameraMode, string> = { cockpit: 'Cockpit', bonnet: 'Bonnet', chase: 'Chase' };

const hhmm = (h: number) => { const m = Math.round(h * 4) * 15; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const SETTING_ROWS = (): Row[] => [
  { key: 'quality', label: 'Quality', t: 'seg', opts: [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']] },
  { key: 'renderScale', label: 'Render scale', t: 'range', min: 0.5, max: 1, step: 0.05, fmt: (v) => Math.round(v * 100) + '%' },
  { key: 'fov', label: 'Field of view', t: 'range', min: 45, max: 75, step: 1, fmt: (v) => Math.round(v) + '°' },
  { key: 'shadows', label: 'Shadows', t: 'toggle' },
  { key: 'bloom', label: 'Bloom', t: 'toggle' },
  { key: 'units', label: 'Units', t: 'seg', opts: [['kmh', 'km/h'], ['mph', 'mph']] },
  { key: 'volume', label: 'Volume', t: 'range', min: 0, max: 1, step: 0.05, fmt: (v) => Math.round(v * 100) + '%' },
  { key: 'transmission', label: 'Transmission', t: 'seg', opts: [['auto', 'Auto'], ['manual', 'Manual']] },
  { key: 'abs', label: 'ABS', t: 'toggle' },
  { key: 'tc', label: 'Traction control', t: 'toggle' },
  { key: 'steeringAssist', label: 'Steering assist', t: 'toggle' },
  { key: 'racingLine', label: 'Racing line', t: 'toggle' },
  { key: 'timeOfDay', label: 'Time of day', t: 'range', min: 8, max: 20, step: 0.25, fmt: hhmm },
  { key: 'back', label: 'Back', t: 'back' },
];

const CONTROLS: [string[], string][] = [
  [['W', '↑'], 'Throttle'], [['S', '↓'], 'Brake'], [['A', 'D', '←', '→'], 'Steer'],
  [['E'], 'Shift up'], [['Q'], 'Shift down'], [['C'], 'Camera'], [['R'], 'Reset to track'],
  [['H'], 'Hide HUD'], [['B'], 'Look back'], [['Z', 'X'], 'Look left / right'], [['Esc'], 'Pause'],
];

export function fmtTime(t: number | null, digits = 3): string {
  if (t === null || !isFinite(t)) return '--:--.' + '-'.repeat(digits);
  const ms = Math.round(t * 1000);
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  const frac = String(r).padStart(3, '0').slice(0, digits);
  return `${m}:${String(s).padStart(2, '0')}.${frac}`;
}
const fmtDelta = (d: number) => (d < 0 ? '−' : '+') + Math.abs(d).toFixed(2);
const hint = (k: string, l: string) => `<span><kbd>${k}</kbd>${l}</span>`;
const wordmark = (cls = '') => `<div class="rl-wm ${cls}"><b>Redline</b><i></i></div>`;

const ARC = { cx: 85, cy: 88, r: 70, a0: 135, a1: 405 };
function arcPt(a: number, r = ARC.r): [number, number] {
  const rad = (a * Math.PI) / 180;
  return [ARC.cx + r * Math.cos(rad), ARC.cy + r * Math.sin(rad)];
}
function arcPath(r = ARC.r): string {
  const [x0, y0] = arcPt(ARC.a0, r), [x1, y1] = arcPt(ARC.a1, r);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export class UI {
  private root: HTMLElement;
  private settings: Settings;
  private track: TrackData | null = null;
  private cb: ((e: UIEvent) => void) | null = null;

  private el: HTMLElement;
  private loading: HTMLElement; private screen: HTMLElement; private hud: HTMLElement; private toasts: HTMLElement;
  private mode: Mode = null; private view: View = 'list'; private sel = 0;
  private items: Item[] = []; private rows: Row[] = [];
  private emitTimer = 0;

  private loadFrac = 0; private oDraw: SVGPathElement | null = null; private oDot: SVGGElement | null = null;
  private oPts: [number, number][] = [];

  private h: Record<string, HTMLElement> = {};
  private hudVisible = false;
  private acc = 0; private mapAcc = 0;
  private lastSection = ''; private lastArc = -1; private lastLit = -1; private lastFlash = false; private lastHot = false;
  private arcMax = 0;
  private txt = new Map<string, string>();
  private cls = new Map<string, string>();
  private sp: [number, number] = [6500, 11900];
  private mapPts: Float32Array = new Float32Array(0);
  private mapCtx: CanvasRenderingContext2D | null = null; private mapSize = 0; private mapDpr = 1;
  private lights: HTMLElement[] = [];

  constructor(o: { root: HTMLElement; settings: Settings }) {
    this.root = o.root; this.settings = { ...o.settings };
    this.el = document.createElement('div');
    this.el.className = 'rl';
    this.el.innerHTML = `
      <div class="rl-hud" aria-hidden="true">
        <div class="hud-loc plate"><div class="reg" data-k="reg">Nordschleife</div>
          <div class="row">${icon('pin')}<div class="name" data-k="sec">&nbsp;</div><div class="km num" data-k="km">km 0.0</div></div></div>
        <div class="hud-time plate" data-k="time">
          <div class="top"><span data-k="lap">Lap 1</span><span class="inv" data-k="inv"></span></div>
          <div class="cur num" data-k="cur">0:00.000</div>
          <div class="dl"><div class="delta num" data-k="delta">--</div>
            <div class="lb num"><b>LAST</b><span data-k="last">--:--.---</span><b>BEST</b><span class="pb" data-k="best">--:--.---</span></div></div>
          <div class="sec" data-k="secs">${[1, 2, 3].map((n) => `<div><i></i><span class="num">S${n}<em></em></span></div>`).join('')}</div>
        </div>
        <div class="hud-map plate"><canvas data-k="map"></canvas></div>
        <div class="hud-speed">
          <svg class="arc" viewBox="0 0 170 152"><path class="a-bg" d="${arcPath()}" pathLength="1000"/><path class="a-red" data-k="red" d="${arcPath()}" pathLength="1000"/>
            <path class="a-val" data-k="arc" d="${arcPath()}" pathLength="1000" stroke-dasharray="0 1000"/><g data-k="ticks"></g></svg>
          <div class="lights" data-k="lights">${'<i></i>'.repeat(11)}</div>
          <div class="ctr"><div class="spd num" data-k="spd">0</div><div class="unit" data-k="unit">km/h</div></div>
          <div class="gear"><b class="num" data-k="gear">N</b><span>GEAR</span></div>
          <div class="aids"><span data-k="abs">ABS</span><span data-k="tc">TC</span></div>
        </div>
      </div>
      <div class="rl-screen" data-k="screen"></div>
      <div class="hud-toasts" data-k="toasts"></div>
      <div class="rl-loading" data-k="loading">
        <div class="wm">${wordmark()}</div>
        <div class="chip">Nürburgring Nordschleife<em>·</em>20.8 km<em>·</em>73 corners</div>
        <div class="outline"><svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" data-k="outline"></svg></div>
        <div class="hints rl-hints">${hint('W', 'Drive')}${hint('A D', 'Steer')}${hint('S', 'Brake')}${hint('C', 'Camera')}${hint('Esc', 'Menu')}</div>
        <div class="prog"><div class="row"><span class="lbl" data-k="lbl">Preparing the road</span><span class="pct num" data-k="pct">0%</span></div><div class="bar"><i data-k="bar"></i></div></div>
      </div>`;
    this.root.appendChild(this.el);
    this.el.querySelectorAll<HTMLElement>('[data-k]').forEach((n) => { this.h[n.dataset.k!] = n; });
    this.loading = this.h.loading; this.screen = this.h.screen; this.toasts = this.h.toasts;
    this.hud = this.el.querySelector('.rl-hud') as HTMLElement;
    this.lights = Array.from(this.h.lights.children) as HTMLElement[];
    this.h.unit.textContent = this.settings.units === 'mph' ? 'mph' : 'km/h';

    this.screen.addEventListener('click', (e) => this.onClick(e));
    this.screen.addEventListener('pointermove', (e) => this.onHover(e));
    window.addEventListener('keydown', (e) => this.onKey(e), true);
    window.addEventListener('resize', () => { this.mapSize = 0; });
  }

  // ------------------------------------------------------------ public
  onEvent(cb: (e: UIEvent) => void): void { this.cb = cb; }

  setTrack(track: TrackData): void {
    this.track = track;
    const find = (re: RegExp, fb: number) => track.sections.find((x) => re.test(x.name))?.s0 ?? fb;
    const a = find(/adenauer/i, 6500), b = find(/karussell/i, 11900);
    this.sp = a < b ? [a, b] : [6500, 11900];
    this.h.reg.textContent = track.name.replace(/^N\S*rburgring\s*/i, '') || track.name;
    const stride = Math.max(1, Math.round(12 / track.step));
    const pts: number[] = [];
    for (let i = 0; i < track.n; i += stride) pts.push(track.x[i], track.z[i]);
    this.mapPts = new Float32Array(pts);
    const st = Math.max(1, Math.round(40 / track.step));
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < track.n; i++) {
      minX = Math.min(minX, track.x[i]); maxX = Math.max(maxX, track.x[i]);
      minZ = Math.min(minZ, track.z[i]); maxZ = Math.max(maxZ, track.z[i]);
    }
    const k = Math.min(540 / (maxX - minX), 340 / (maxZ - minZ));
    const ox = 300 - ((minX + maxX) / 2) * k, oz = 200 - ((minZ + maxZ) / 2) * k;
    this.oPts = [];
    let d = '';
    for (let i = 0; i < track.n; i += st) {
      const px = track.x[i] * k + ox, pz = track.z[i] * k + oz;
      this.oPts.push([px, pz]);
      d += (d ? 'L' : 'M') + px.toFixed(1) + ' ' + pz.toFixed(1);
    }
    d += 'Z';
    const svg = this.h.outline;
    svg.innerHTML = `<path class="o-base" d="${d}"/><path class="o-draw" d="${d}" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="1000" style="transition:stroke-dashoffset .4s linear"/>
      <g class="o-dotg" style="transition:transform .4s linear"><circle class="o-halo" r="9"/><circle class="o-dot" r="3.5"/></g>`;
    this.oDraw = svg.querySelector('.o-draw'); this.oDot = svg.querySelector('.o-dotg');
    this.applyOutline();
  }

  private applyOutline(): void {
    if (!this.oDraw || !this.oDot || !this.oPts.length) return;
    this.oDraw.setAttribute('stroke-dashoffset', String(1000 * (1 - this.loadFrac)));
    const p = this.oPts[Math.min(this.oPts.length - 1, Math.floor(this.loadFrac * (this.oPts.length - 1)))];
    this.oDot.style.transform = `translate(${p[0]}px,${p[1]}px)`;
  }

  setLoading(label: string, frac: number): void {
    this.loadFrac = Math.max(0, Math.min(1, frac));
    this.loading.classList.remove('out');
    this.h.lbl.textContent = label;
    this.h.pct.textContent = Math.round(this.loadFrac * 100) + '%';
    this.h.bar.style.transform = `scaleX(${this.loadFrac})`;
    this.applyOutline();
  }
  hideLoading(): void {
    this.setLoading(this.h.lbl.textContent || '', 1);
    window.setTimeout(() => this.loading.classList.add('out'), 250);
  }

  showMenu(): void { this.mode = 'menu'; this.view = 'list'; this.sel = 0; this.render(); this.screen.classList.add('on'); }
  hideMenu(): void { if (this.mode === 'menu') this.close(); }
  showPause(): void { this.mode = 'pause'; this.view = 'list'; this.sel = 0; this.render(); this.screen.classList.add('on'); }
  hidePause(): void { if (this.mode === 'pause') this.close(); }
  private close(): void {
    this.mode = null; this.screen.classList.remove('on');
    if (this.emitTimer) this.flush();
  }

  setHudVisible(v: boolean): void { this.hudVisible = v; this.hud.classList.toggle('on', v); }
  toggleHud(): void { this.setHudVisible(!this.hudVisible); }

  toast(msg: string): void {
    const t = document.createElement('div');
    t.className = 'rl-toast'; t.textContent = msg;
    this.toasts.appendChild(t);
    while (this.toasts.children.length > 3) this.toasts.firstElementChild?.remove();
    window.setTimeout(() => t.classList.add('out'), 1800);
    window.setTimeout(() => t.remove(), 2250);
  }

  // ------------------------------------------------------------ screens
  private emit(e: UIEvent): void { this.cb?.(e); }

  private menuItems(): Item[] {
    if (this.mode === 'menu') {
      return [
        { id: 'hotlap', icon: 'lap', label: 'Hot lap' },
        { id: 'free', icon: 'wheel', label: 'Free drive' },
        { id: 'car', icon: 'car', label: 'Car', value: 'GT3 R — more cars soon', disabled: true },
        { id: 'settings', icon: 'settings', label: 'Settings' },
        { id: 'controls', icon: 'controls', label: 'Controls' },
      ];
    }
    return [
      { id: 'resume', icon: 'resume', label: 'Resume' },
      { id: 'restart', icon: 'restart', label: 'Restart lap' },
      { id: 'camera', icon: 'camera', label: 'Camera', value: CAM_NAME[this.settings.camera] },
      { id: 'settings', icon: 'settings', label: 'Settings' },
      { id: 'controls', icon: 'controls', label: 'Controls' },
      { id: 'quit', icon: 'quit', label: 'Quit to menu' },
    ];
  }

  private render(): void {
    const v = this.view, m = this.mode;
    if (!m) return;
    let body = '';
    if (v === 'list') {
      this.items = this.menuItems();
      const list = this.items.map((it, i) => `<li class="rl-item${it.disabled ? ' dis' : ''}" data-i="${i}" style="--i:${i}">${icon(it.icon)}<span class="lab">${it.label}</span>${it.value ? `<span class="val">${it.value}</span>` : ''}</li>`).join('');
      const best = m === 'menu' && this.track ? loadBestLap(this.track.name) : null;
      body = `<div class="rl-col">
        ${m === 'menu' ? `<div>${wordmark()}<div class="rl-tag">Nürburgring Nordschleife · GT3</div></div>` : wordmark('sm')}
        <div class="rl-main">${m === 'pause' ? '<h1 class="rl-title"><small>Redline</small>Pause</h1>' : ''}<ul class="rl-list" role="menu">${list}</ul></div>
        <div class="rl-foot">${best !== null ? `<div class="rl-best">Best lap <b>${fmtTime(best)}</b></div>` : ''}</div>
        <div class="rl-hints rl-hintbar">${m === 'menu' ? hint('↑↓', 'Navigate') + hint('Enter', 'Select') : hint('Enter', 'Select') + hint('Esc', 'Resume')}</div></div>`;
    } else if (v === 'settings') {
      this.rows = SETTING_ROWS();
      const rows = this.rows.map((r, i) => {
        if (r.t === 'back') return `<li class="rl-item rl-set rl-back" data-i="${i}" style="--i:${i}">${icon('back')}<span class="lab">Back</span></li>`;
        return `<li class="rl-item rl-set" data-i="${i}" style="--i:${i}"><span class="lab">${r.label}</span><span class="ctl"></span></li>`;
      }).join('');
      body = `<div class="rl-col wide">${wordmark('sm')}<div class="rl-main"><h1 class="rl-title"><small>Redline</small>Settings</h1><ul class="rl-list" role="menu">${rows}</ul></div>
        <div class="rl-hints rl-hintbar">${hint('↑↓', 'Select') + hint('←→', 'Adjust') + hint('Esc', 'Back')}</div></div>`;
    } else {
      const li = CONTROLS.map(([ks, l], i) => `<li style="--i:${i}"><span>${l}</span><span class="caps">${ks.map((k) => `<kbd>${k}</kbd>`).join('')}</span></li>`).join('');
      body = `<div class="rl-col wide">${wordmark('sm')}<div class="rl-main"><h1 class="rl-title"><small>Redline</small>Controls</h1><ul class="rl-keys">${li}</ul></div>
        <div class="rl-hints rl-hintbar">${hint('Esc', 'Back')}</div></div>`;
    }
    this.screen.innerHTML = body;
    if (v === 'settings') {
      const lis = this.screen.querySelectorAll<HTMLElement>('.rl-set');
      this.rows.forEach((r, i) => { r.el = lis[i]; if (r.t !== 'back') this.buildControl(r); });
    }
    this.updateSel();
  }

  private buildControl(r: Row): void {
    const ctl = r.el!.querySelector('.ctl') as HTMLElement;
    const key = r.key as keyof Settings;
    if (r.t === 'seg') {
      ctl.innerHTML = `<span class="seg">${r.opts!.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</span>`;
      ctl.querySelectorAll<HTMLElement>('button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); this.setVal(key, b.dataset.v!); }));
    } else if (r.t === 'range') {
      ctl.innerHTML = `<input type="range" tabindex="-1" min="${r.min}" max="${r.max}" step="${r.step}"><span class="rv num"></span>`;
      const inp = ctl.querySelector('input') as HTMLInputElement;
      inp.addEventListener('input', () => this.setVal(key, parseFloat(inp.value), true));
      inp.addEventListener('pointerup', () => inp.blur());
    } else {
      ctl.innerHTML = '<span class="sw"></span>';
    }
    this.refreshRow(r);
  }

  private refreshRow(r: Row): void {
    if (!r.el || r.t === 'back') return;
    const val = (this.settings as unknown as Record<string, unknown>)[r.key as string];
    const ctl = r.el.querySelector('.ctl') as HTMLElement;
    if (r.t === 'seg') ctl.querySelectorAll<HTMLElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === val));
    else if (r.t === 'toggle') (ctl.querySelector('.sw') as HTMLElement).classList.toggle('on', !!val);
    else {
      const inp = ctl.querySelector('input') as HTMLInputElement;
      const n = val as number;
      inp.value = String(n);
      inp.style.setProperty('--p', ((n - r.min!) / (r.max! - r.min!)) * 100 + '%');
      (ctl.querySelector('.rv') as HTMLElement).textContent = r.fmt!(n);
    }
  }

  private setVal(key: keyof Settings, v: unknown, debounce = false): void {
    (this.settings as unknown as Record<string, unknown>)[key as string] = v;
    const r = this.rows.find((x) => x.key === key);
    if (r) this.refreshRow(r);
    if (key === 'units') this.h.unit.textContent = v === 'mph' ? 'mph' : 'km/h';
    window.clearTimeout(this.emitTimer); this.emitTimer = 0;
    if (debounce) this.emitTimer = window.setTimeout(() => this.flush(), 150); else this.flush();
  }
  private flush(): void {
    window.clearTimeout(this.emitTimer); this.emitTimer = 0;
    this.emit({ type: 'settings', settings: { ...this.settings } });
  }

  private adjust(r: Row, dir: number): void {
    const key = r.key as keyof Settings;
    const cur = (this.settings as unknown as Record<string, unknown>)[key as string];
    if (r.t === 'seg') {
      const i = r.opts!.findIndex(([v]) => v === cur);
      const n = Math.max(0, Math.min(r.opts!.length - 1, i + dir));
      if (n !== i) this.setVal(key, r.opts![n][0]);
    } else if (r.t === 'toggle') this.setVal(key, !cur);
    else if (r.t === 'range') {
      const step = r.step!;
      let n = (cur as number) + dir * step;
      n = Math.max(r.min!, Math.min(r.max!, Math.round(n / step) * step));
      this.setVal(key, +n.toFixed(4), true);
    }
  }

  private updateSel(): void {
    const els = this.screen.querySelectorAll<HTMLElement>('[data-i]');
    els.forEach((e) => e.classList.toggle('sel', Number(e.dataset.i) === this.sel));
    els[this.sel]?.scrollIntoView({ block: 'nearest' });
  }

  private count(): number { return this.view === 'settings' ? this.rows.length : this.view === 'list' ? this.items.length : 0; }
  private move(d: number): void {
    const n = this.count(); if (!n) return;
    let i = this.sel;
    for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!(this.view === 'list' && this.items[i].disabled)) break; }
    this.sel = i; this.updateSel();
  }

  private activate(i: number): void {
    if (this.view === 'settings') {
      const r = this.rows[i];
      if (!r) return;
      if (r.t === 'back') this.go('list', 3);
      else if (r.t === 'toggle') this.adjust(r, 1);
      else if (r.t === 'seg') {
        const cur = (this.settings as unknown as Record<string, unknown>)[r.key as string];
        const idx = r.opts!.findIndex(([v]) => v === cur);
        this.setVal(r.key as keyof Settings, r.opts![(idx + 1) % r.opts!.length][0]);
      }
      return;
    }
    const it = this.items[i]; if (!it) return;
    if (it.disabled) { this.toast('More cars soon'); return; }
    switch (it.id) {
      case 'hotlap': this.emit({ type: 'start', mode: 'hotlap' }); break;
      case 'free': this.emit({ type: 'start', mode: 'free' }); break;
      case 'resume': this.emit({ type: 'resume' }); break;
      case 'restart': this.emit({ type: 'restart' }); break;
      case 'quit': this.emit({ type: 'quit' }); break;
      case 'settings': this.go('settings', 0); break;
      case 'controls': this.go('controls', 0); break;
      case 'camera': {
        const next = CAMS[(CAMS.indexOf(this.settings.camera) + 1) % CAMS.length];
        this.settings.camera = next;
        const v = this.screen.querySelector<HTMLElement>(`[data-i="${i}"] .val`);
        if (v) v.textContent = CAM_NAME[next];
        this.emit({ type: 'camera', mode: next });
        break;
      }
    }
  }

  private go(v: View, sel: number): void { this.view = v; this.sel = sel; this.render(); }

  private onClick(e: MouseEvent): void {
    const li = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (!li) return;
    const i = Number(li.dataset.i); this.sel = i; this.updateSel();
    if ((e.target as HTMLElement).closest('input,button')) return;
    this.activate(i);
  }
  private onHover(e: PointerEvent): void {
    const li = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (!li) return;
    const i = Number(li.dataset.i);
    if (i !== this.sel && !(this.view === 'list' && this.items[i]?.disabled && false)) { this.sel = i; this.updateSel(); }
  }

  private onKey(e: KeyboardEvent): void {
    if (!this.mode || !this.screen.classList.contains('on')) return;
    const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    switch (e.key) {
      case 'Escape':
        // sub-panels: consume so main's Escape toggle does not also fire. Pause/menu list: leave to main.
        if (this.view !== 'list') { eat(); if (!e.repeat) this.go('list', this.view === 'settings' ? 3 : 4); }
        return;
      case 'ArrowUp': eat(); this.move(-1); return;
      case 'ArrowDown': eat(); this.move(1); return;
      case 'ArrowLeft': case 'ArrowRight':
        eat();
        if (this.view === 'settings') { const r = this.rows[this.sel]; if (r && r.t !== 'back') this.adjust(r, e.key === 'ArrowLeft' ? -1 : 1); }
        return;
      case 'Enter': case ' ':
        eat(); if (!e.repeat) this.activate(this.sel); return;
    }
  }

  // ------------------------------------------------------------ HUD
  private setText(k: string, v: string): void {
    if (this.txt.get(k) === v) return; this.txt.set(k, v); this.h[k].textContent = v;
  }
  private setCls(k: string, v: string): void {
    if (this.cls.get(k) === v) return; this.cls.set(k, v); this.h[k].className = v;
  }

  private buildTicks(t: CarTelemetry): void {
    this.arcMax = t.maxRpm;
    let s = '';
    const f0 = t.shiftRpm / t.maxRpm;
    this.h.red.setAttribute('stroke-dasharray', `0 ${(f0 * 1000).toFixed(1)} ${((1 - f0) * 1000).toFixed(1)} 0`);
    for (let r = 0; r <= t.maxRpm + 1; r += 1000) {
      const f = r / t.maxRpm; if (f > 1.001) break;
      const a = ARC.a0 + (ARC.a1 - ARC.a0) * f;
      const [x1, y1] = arcPt(a, ARC.r - 4), [x2, y2] = arcPt(a, ARC.r - 9), [lx, ly] = arcPt(a, ARC.r - 16);
      s += `<line class="a-tick" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/><text class="a-lbl" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${r / 1000}</text>`;
    }
    this.h.ticks.innerHTML = s;
  }

  updateHUD(t: CarTelemetry, lap: LapState, dt: number): void {
    if (!this.hudVisible) return;
    if (t.maxRpm !== this.arcMax) this.buildTicks(t);

    // per frame, written only when the quantised value changes
    const f = Math.max(0, Math.min(1, t.rpm / t.maxRpm));
    const fq = Math.round(f * 500);
    if (fq !== this.lastArc) { this.lastArc = fq; this.h.arc.setAttribute('stroke-dasharray', `${fq * 2} 1000`); }
    const hot = t.rpm >= t.shiftRpm;
    if (hot !== this.lastHot) { this.lastHot = hot; this.h.arc.classList.toggle('hot', hot); }
    const lo = t.shiftRpm * 0.78;
    const lit = Math.max(0, Math.min(this.lights.length, Math.floor(((t.rpm - lo) / (t.shiftRpm - lo)) * this.lights.length)));
    if (lit !== this.lastLit) { this.lastLit = lit; this.lights.forEach((l, i) => l.classList.toggle('on', i < lit)); }
    const flash = t.rpm >= t.maxRpm - Math.max(80, t.maxRpm * 0.012);
    if (flash !== this.lastFlash) { this.lastFlash = flash; this.h.lights.classList.toggle('flash', flash); }

    this.mapAcc += dt;
    if (this.mapAcc >= 1 / 30) { this.mapAcc = 0; this.drawMap(t); }

    this.acc += dt;
    if (this.acc < 0.05) return;
    this.acc = 0;

    const mph = this.settings.units === 'mph';
    this.setText('spd', String(Math.round(t.speed * (mph ? 2.236936 : 3.6))));
    this.setText('unit', mph ? 'mph' : 'km/h');
    this.setText('gear', t.gear < 0 ? 'R' : t.gear === 0 ? 'N' : String(t.gear));
    this.setCls('abs', t.absActive ? 'on' : ''); this.setCls('tc', t.tcActive ? 'on' : '');

    if (this.track) {
      const sec = this.track.sectionAt(t.s);
      this.setText('km', 'km ' + (t.s / 1000).toFixed(1));
      if (sec !== this.lastSection) {
        this.lastSection = sec;
        this.h.sec.textContent = sec || 'Open road';
        this.h.sec.classList.remove('sw'); void this.h.sec.offsetWidth; this.h.sec.classList.add('sw');
      }
    }

    this.setText('lap', 'Lap ' + lap.lap);
    this.setText('cur', fmtTime(lap.current));
    this.h.time.classList.toggle('invalid', lap.invalid);
    this.setText('inv', lap.invalid ? 'Invalid' + (lap.invalidReason ? ' · ' + lap.invalidReason : '') : '');
    this.setText('last', fmtTime(lap.last)); this.setText('best', fmtTime(lap.best));
    if (lap.delta === null) { this.setText('delta', '--'); this.setCls('delta', 'delta num'); }
    else { this.setText('delta', fmtDelta(lap.delta)); this.setCls('delta', 'delta num ' + (lap.delta <= 0 ? 'good' : 'bad')); }

    const bnd = [0, this.sp[0], this.sp[1], this.track?.length ?? 20752];
    const kids = this.h.secs.children;
    for (let i = 0; i < 3; i++) {
      const d = kids[i] as HTMLElement, bar = d.firstElementChild as HTMLElement, em = d.querySelector('em') as HTMLElement;
      const tm = lap.sectorTimes[i];
      let c = '', fr = 0, label = '';
      if (tm !== null) {
        const b = lap.bestSectors[i], l = lap.lastSectors[i];
        c = b === null || tm < b ? 's-pb' : l === null || tm < l ? 's-good' : 's-bad';
        fr = 1; label = ' ' + fmtTime(tm, 1);
      } else if (i === lap.sector) {
        c = 's-cur'; fr = Math.max(0, Math.min(1, (lap.distance - bnd[i]) / (bnd[i + 1] - bnd[i])));
      }
      if (d.dataset.c !== c) { d.dataset.c = c; d.className = c; }
      const fs = fr.toFixed(3);
      if (bar.dataset.f !== fs) { bar.dataset.f = fs; bar.style.setProperty('--f', fs); }
      if (em.textContent !== label) em.textContent = label;
    }
  }

  private drawMap(t: CarTelemetry): void {
    const cv = this.h.map as HTMLCanvasElement;
    if (!this.mapSize) {
      const r = cv.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (r.width < 2) return;
      this.mapSize = Math.round(r.width); this.mapDpr = dpr;
      cv.width = cv.height = Math.round(this.mapSize * dpr);
      this.mapCtx = cv.getContext('2d');
    }
    const ctx = this.mapCtx; if (!ctx || !this.mapPts.length) return;
    const S = this.mapSize, R = S / 2, RANGE = 280, k = R / RANGE;
    const px = t.position.x, pz = t.position.z, th = -Math.PI / 2 - t.heading;
    ctx.setTransform(this.mapDpr, 0, 0, this.mapDpr, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.translate(R, R); ctx.rotate(th); ctx.scale(k, k); ctx.translate(-px, -pz);
    const p = this.mapPts;
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 2) { if (i === 0) ctx.moveTo(p[i], p[i + 1]); else ctx.lineTo(p[i], p[i + 1]); }
    ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 7 / k; ctx.stroke();
    ctx.strokeStyle = '#f2f1ec'; ctx.lineWidth = 2.6 / k; ctx.stroke();
    if (this.track) {
      const tr = this.track, sx = tr.x[0], sz = tr.z[0], nx = -tr.tz[0], nz = tr.tx[0], hh = 9 / k;
      ctx.beginPath(); ctx.moveTo(sx - nx * hh, sz - nz * hh); ctx.lineTo(sx + nx * hh, sz + nz * hh);
      ctx.strokeStyle = '#ff4a1c'; ctx.lineWidth = 3 / k; ctx.lineCap = 'butt'; ctx.stroke();
    }
    ctx.restore();
    ctx.save(); ctx.translate(R, R);
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6); ctx.closePath();
    ctx.fillStyle = '#ff4a1c'; ctx.strokeStyle = '#0a0c0f'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fill();
    ctx.restore();
    const a = -Math.PI / 2 + th, nr = R - 11;
    ctx.save(); ctx.translate(R + Math.cos(a) * nr, R + Math.sin(a) * nr);
    ctx.fillStyle = 'rgba(10,12,15,0.8)'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2f1ec'; ctx.font = '600 10px "Barlow Semi Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, 0.5);
    ctx.restore();
  }
}
