import type { TrackData } from '../world/TrackData';
import type { CarTelemetry } from '../core/types';
import type { Settings } from '../core/settings';
import type { LapState } from '../game/LapTimer';
import type { Session } from '../game/Session';
import { wordmark } from './front';
import { icon } from './icons';
import { circuitOf, sectorSplits, selectedCircuit, type Circuit, type CircuitId } from '../world/circuits';

export function fmtTime(t: number | null, digits = 3): string {
  if (t === null || !isFinite(t)) return '--:--.' + '-'.repeat(digits);
  const ms = Math.round(t * 1000);
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  const frac = String(r).padStart(3, '0').slice(0, digits);
  return `${m}:${String(s).padStart(2, '0')}.${frac}`;
}
const fmtDelta = (d: number) => (d < 0 ? '−' : '+') + Math.abs(d).toFixed(2);
const hint = (k: string, l: string) => `<span><kbd>${k}</kbd>${l}</span>`;

/** a timing tower row as Race.board() gives it; the team fields come with race teams (game/Teams.ts) */
interface TowerRow {
  name: string; you: boolean; compound: string; penalty: number; color: string; gap: string;
  /** team code, the player's team-mate, retired */
  logo?: string; teamName?: string; short?: string; mate?: boolean; dnf?: boolean;
}

const ARC = { cx: 85, cy: 88, r: 70, a0: 135, a1: 405 };
function arcPt(a: number, r = ARC.r): [number, number] {
  const rad = (a * Math.PI) / 180;
  return [ARC.cx + r * Math.cos(rad), ARC.cy + r * Math.sin(rad)];
}
function arcPath(r = ARC.r): string {
  const [x0, y0] = arcPt(ARC.a0, r), [x1, y1] = arcPt(ARC.a1, r);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

const VENUE_TITLE: Record<CircuitId, [string, string]> = {
  nordschleife: ['Nürburgring', 'Nordschleife'],
  spa: ['Circuit de Spa', 'Francorchamps'],
  monza: ['Autodromo Nazionale', 'Monza'],
};

export class UI {
  private root: HTMLElement;
  private settings: Settings;
  private track: TrackData | null = null;

  private el: HTMLElement;
  private loading: HTMLElement; private hud: HTMLElement; private toasts: HTMLElement;

  private loadFrac = 0; private oDraw: SVGPathElement | null = null; private oDot: SVGGElement | null = null;

  private h: Record<string, HTMLElement> = {};
  private hudVisible = false;
  private acc = 0; private mapAcc = 0;
  private lastSection = ''; private lastArc = -1; private lastLit = -1; private lastFlash = false; private lastHot = false;
  private arcMax = 0;
  private txt = new Map<string, string>();
  private cls = new Map<string, string>();
  private sp: [number, number] = [6500, 11900];
  private pitLine: number[] = [];
  private pitBox = [0,0];
  private mapPts: Float32Array = new Float32Array(0);
  private mapCtx: CanvasRenderingContext2D | null = null; private mapSize = 0; private mapDpr = 1;
  private lights: HTMLElement[] = [];

  constructor(o: { root: HTMLElement; settings: Settings }) {
    this.root = o.root; this.settings = { ...o.settings };
    const venue = selectedCircuit();
    const [course, title] = VENUE_TITLE[venue.id];
    this.el = document.createElement('div');
    this.el.className = 'rl';
    this.el.innerHTML = `
      <div class="rl-hud" aria-hidden="true">
        <div class="foot-hints plate rl-hints">${hint('WASD', 'Walk')}${hint('Shift', 'Jog')}${hint('Click', 'Mouse look')}${hint('Esc', 'Release')}${hint('C', 'Camera')}${hint('F', 'Get in')}</div>
        <div class="hud-race plate" data-k="race" hidden>
          <div><strong data-k="pos"></strong><span data-k="rlap"></span></div>
          <div class="num"><span data-k="rclock"></span><span data-k="interval"></span></div>
          <div class="tyres"><span data-k="tyreText">Tyres</span><b data-k="tyres"><i></i><i></i><i></i><i></i></b></div>
        </div>
        <aside class="race-tower plate" data-k="tower" hidden></aside>
        <aside class="race-radio plate" data-k="radio" hidden><b data-k="flag"></b><span data-k="advice"></span></aside>
        <div class="start-lights plate" data-k="startLights" hidden><i></i><i></i><i></i><i></i><i></i><b>GO</b></div>
        <div class="hud-loc plate"><div class="reg" data-k="reg">Nordschleife</div>
          <div class="row">${icon('pin')}<div class="name" data-k="sec">&nbsp;</div><div class="km num" data-k="km">km 0.0</div></div></div>
        <div class="hud-time plate" data-k="time">
          <div class="top"><span data-k="lap">Lap 1</span><span class="inv" data-k="inv"></span></div>
          <div class="cur num" data-k="cur">0:00.000</div>
          <div class="dl"><div class="delta num" data-k="delta">--</div>
            <div class="lb num"><b>LAST</b><span data-k="last">--:--.---</span><b>BEST</b><span class="pb" data-k="best">--:--.---</span></div></div>
          <div class="sec" data-k="secs">${[1, 2, 3].map((n) => `<div><i></i><span class="num">S${n}<em></em></span></div>`).join('')}</div>
        </div>
        <div class="pit-hint plate" data-k="pitHint" hidden></div><div class="hud-map plate"><canvas data-k="map"></canvas></div>
        <div class="hud-speed">
          <svg class="arc" viewBox="0 0 170 152"><path class="a-bg" d="${arcPath()}" pathLength="1000"/><path class="a-red" data-k="red" d="${arcPath()}" pathLength="1000"/>
            <path class="a-val" data-k="arc" d="${arcPath()}" pathLength="1000" stroke-dasharray="0 1000"/><g data-k="ticks"></g></svg>
          <div class="lights" data-k="lights">${'<i></i>'.repeat(11)}</div>
          <div class="ctr"><div class="spd num" data-k="spd">0</div><div class="unit" data-k="unit">km/h</div></div>
          <div class="gear"><b class="num" data-k="gear">N</b><span>GEAR</span></div>
          <div class="aids"><span data-k="abs">ABS</span><span data-k="tc">TC</span><span data-k="pit" class="pitl">PIT 60</span></div>
        </div>
        <div class="hud-mode plate" data-k="mode" hidden>
          <div class="mtop"><span data-k="mname"></span><span class="num" data-k="mclock"></span></div>
          <div class="drift" data-k="drift" hidden>
            <div class="score num" data-k="dscore">0</div>
            <div class="chain"><b class="num" data-k="dchain"></b><em class="num" data-k="dcombo"></em></div>
            <div class="ang"><i data-k="dang"></i></div>
          </div>
          <div class="endu" data-k="endu" hidden>
            <div class="r"><span>Lap</span><b class="num" data-k="elap"></b></div>
            <div class="r"><span>Fuel</span><b class="num" data-k="efuel"></b></div><div class="bar"><i data-k="efuelbar"></i></div>
            <div class="r"><span>Tyres</span><b class="num" data-k="ewear"></b></div><div class="bar"><i data-k="ewearbar"></i></div>
            <div class="pit" data-k="epit"></div>
          </div>
        </div>
      </div>
      <div class="hud-toasts" data-k="toasts"></div>
      <div class="rl-loading" data-k="loading">
        <div class="wm">${wordmark()}</div>
        <div class="location"><i class="${venue.id}"></i>${venue.place}</div>
        <div class="brief">
          <div class="series" data-k="stage">GT3 &nbsp; / &nbsp; Circuit guide</div>
          <div class="course">${course}</div><strong>${title}</strong>
          <div class="metrics"><span><b>${venue.km.toFixed(1)}</b> km</span><span><b>${venue.corners}</b> corners</span></div>
          <div data-k="gridInfo" class="grid-info"></div>
        </div>
        <div class="outline"><svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" data-k="outline"></svg></div>
        <div class="hints rl-hints">${hint('W', 'Drive')}${hint('A D', 'Steer')}${hint('S', 'Brake')}${hint('C', 'Camera')}${hint('L', 'Lights')}${hint('F', 'Get out / in')}${hint('Esc', 'Menu')}</div>
        <div class="prog"><div class="row"><span class="lbl" data-k="lbl">Preparing the road</span><span class="pct num" data-k="pct">0%</span></div><div class="bar"><i data-k="bar"></i></div></div>
      </div>`;
    this.root.appendChild(this.el);
    this.el.querySelectorAll<HTMLElement>('[data-k]').forEach((n) => { this.h[n.dataset.k!] = n; });
    this.loading = this.h.loading; this.toasts = this.h.toasts;
    this.hud = this.el.querySelector('.rl-hud') as HTMLElement;
    this.lights = Array.from(this.h.lights.children) as HTMLElement[];
    this.h.unit.textContent = this.settings.units === 'mph' ? 'mph' : 'km/h';

    window.addEventListener('resize', () => { this.mapSize = 0; });
  }

  // ------------------------------------------------------------ public
  setSettings(s: Settings): void {
    this.settings = { ...s };
    this.h.unit.textContent = s.units === 'mph' ? 'mph' : 'km/h';
  }

  /** the loading screen's venue card, for a circuit switched to without a reload */
  setVenue(c: Circuit): void {
    const l = this.loading, [course, title] = VENUE_TITLE[c.id];
    l.querySelector('.location')!.innerHTML = `<i class="${c.id}"></i>${c.place}`;
    l.querySelector('.course')!.textContent = course;
    l.querySelector('.brief > strong')!.textContent = title;
    l.querySelector('.metrics')!.innerHTML = `<span><b>${c.km.toFixed(1)}</b> km</span><span><b>${c.corners}</b> corners</span>`;
  }

  setTrack(track: TrackData): void {
    this.track = track;
    this.sp = sectorSplits(track);
    this.h.reg.textContent = circuitOf(track.name).short;
    const stride = Math.max(1, Math.round(12 / track.step));
    const pts: number[] = [];
    for (let i = 0; i < track.n; i += stride) pts.push(track.x[i], track.z[i]);
    this.mapPts = new Float32Array(pts);
    this.pitLine = [];
    const pit = track.pit;
    if (pit) {
      for (let s=pit.s0; s<=pit.s3; s+=3) {
        const p=track.worldPoint(s,pit.side*(track.halfWidth(s)+.62*track.apron(s,pit.side)));
        this.pitLine.push(p.x,p.z);
      }
      const box = track.worldPoint(pit.box,pit.side*(track.halfWidth(pit.box)+pit.width-2.2));
      this.pitBox=[box.x,box.z];
    }
    const st = Math.max(1, Math.round(40 / track.step));
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < track.n; i++) {
      minX = Math.min(minX, track.x[i]); maxX = Math.max(maxX, track.x[i]);
      minZ = Math.min(minZ, track.z[i]); maxZ = Math.max(maxZ, track.z[i]);
    }
    const k = Math.min(540 / (maxX - minX), 340 / (maxZ - minZ));
    const ox = 300 - ((minX + maxX) / 2) * k, oz = 200 - ((minZ + maxZ) / 2) * k;
    let d = '';
    for (let i = 0; i < track.n; i += st) {
      const px = track.x[i] * k + ox, pz = track.z[i] * k + oz;
      d += (d ? 'L' : 'M') + px.toFixed(1) + ' ' + pz.toFixed(1);
    }
    d += 'Z';
    const svg = this.h.outline;
    svg.innerHTML = `<path class="o-base" d="${d}"/><path class="o-draw" d="${d}" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="1000" style="transition:stroke-dashoffset .4s linear"/>
      <g class="o-dotg" style="offset-path:path('${d}');offset-anchor:0px 0px;transition:offset-distance .4s linear"><circle class="o-halo"  r="9"/><circle class="o-dot" r="3.5"/></g>`;
    this.oDraw = svg.querySelector('.o-draw'); this.oDot = svg.querySelector('.o-dotg');
    this.applyOutline();
  }

  private applyOutline(): void {
    if (!this.oDraw || !this.oDot) return;
    this.oDraw.setAttribute('stroke-dashoffset', String(1000 * (1 - this.loadFrac)));
    this.oDot.style.offsetDistance = (this.loadFrac * 100) + '%';
  }

  private fadeTimer = 0;
  gridBrief(car: string, details: string) {
    this.h.stage.textContent = car;
    this.h.gridInfo.textContent = details;
  }

  setLoading(label: string, frac: number): void {
    this.loadFrac = Math.max(0, Math.min(1, frac));
    clearTimeout(this.fadeTimer);
    this.loading.classList.remove('out');
    this.h.lbl.textContent = label;
    this.h.pct.textContent = Math.round(this.loadFrac * 100) + '%';
    this.h.bar.style.transform = `scaleX(${this.loadFrac})`;
    this.applyOutline();
  }
  hideLoading(): void {
    this.setLoading(this.h.lbl.textContent || '', 1);
    this.fadeTimer = window.setTimeout(() => this.loading.classList.add('out'), 250);
  }

  /** shows the panels a mode needs: lap plate for timed modes, drift or endurance panel */
  setSession(s: Session | null): void {
    const r = s?.mode.rules;
    this.h.time.hidden = !!r && !r.lapTimer;
    this.h.mode.hidden = !s || (!s.drift && !s.endurance);
    this.h.drift.hidden = !s?.drift;
    this.h.endu.hidden = !s?.endurance;
    this.txt.clear();
    if (s) this.setText('mname', s.mode.title + (s.drift ? (s.variant === 'attack' ? ' · Score attack' : ' · Freerun') : ''));
  }

  private race: import('../game/Race').Race | null = null;
  /** the player's car in the race (tyre widget) */
  private raceCar: import('../car/Vehicle').Vehicle | null = null;
  setRace(race: import('../game/Race').Race | null) {
    this.race = race;
    this.raceCar = race?.racers.find(r => !r.ai)?.vehicle ?? null;
    this.h.race.hidden = !race;
    this.h.tower.hidden = !race;
    this.h.radio.hidden = true;
    this.h.tower.replaceChildren();
    if (race) {
      const head = document.createElement('header');
      head.innerHTML = '<b>LIVE</b> Race order <span>Gap</span>';
      this.h.tower.append(head);
      for (const row of race.board()) {
        const item = document.createElement('div');
        item.innerHTML = '<b></b><u></u><span></span><small></small><i></i><em></em>';
        this.h.tower.append(item);
      }
      this.h.tower.append(document.createElement('footer'));
    }
    this.h.startLights.hidden = !race;
    this.updateRace();
  }

  /** the player's four tyres (Vehicle.tyreHealth: FL, FR, RL, RR; 0 = blown) */
  private updateTyres() {
    const hp = this.raceCar?.tyreHealth;
    if (!hp) return;
    const cells = this.h.tyres.children;
    let blown = 0;
    for (let k = 0; k < 4; k++) {
      const h = hp[k];
      if (h <= 0) blown++;
      const state = h <= 0 ? 'blown' : h < 0.35 ? 'bad' : h < 0.7 ? 'worn' : 'ok';
      const c = cells[k] as HTMLElement;
      if (c.dataset.state !== state) c.dataset.state = state;
    }
    this.setText('tyreText', blown ? (blown > 1 ? blown + ' punctures' : 'Puncture') : 'Tyres');
    this.h.tyreText.classList.toggle('alert', blown > 0);
  }

  updateRace() {
    if (!this.race) return;
    const v = this.race.view;
    const d = this.race.director, tower = this.h.tower;
    const write = (el: Element, s: string) => { if (el.textContent !== s) el.textContent = s; };
    const rows: TowerRow[] = this.race.board();
    rows.forEach((r, i) => {
      const el = tower.children[i+1] as HTMLElement;
      if (el.dataset.driver !== r.name) {
        el.dataset.driver = r.name;
        el.style.setProperty('--team', r.color);
        const mark = el.children[1] as HTMLElement;
        mark.style.backgroundImage = r.logo ? 'url("'+r.logo+'")' : '';
        mark.style.backgroundColor = r.logo && /\/(bentley|ferrari)\.png$/.test(r.logo) ? '#153832' : '';
        mark.title = r.teamName ?? 'Privateer';
        mark.classList.toggle('team-logo',!!r.logo);
      }
      el.classList.toggle('player', r.you);
      el.classList.toggle('mate', !!r.mate);
      el.classList.toggle('dnf', !!r.dnf);
      write(el.children[0], String(i + 1));
      write(el.children[1], r.logo ? '' : r.short ?? '');
      write(el.children[2], r.name);
      write(el.children[3], r.dnf ? '' : r.penalty ? '+' + r.penalty + 's' : '');
      write(el.children[4], r.compound[0].toUpperCase());
      el.children[4].className = r.compound;
      write(el.children[5], r.gap);
    });
    this.updateTyres();
    write(tower.lastElementChild!, d.compound + ' · ' + Math.round((1 - d.wear) * 100) + '% left' + (d.penalty ? '  +' + d.penalty + 's' : ''));
    tower.lastElementChild!.setAttribute('data-status', this.race.tow > .15 ? 'TOW ' + Math.round(this.race.tow*100)+'%' : d.due ? 'STOP DUE' : d.stops + ' STOP' + (d.stops===1 ? '' : 'S'));
    const pending = this.race.classifiedIn;
    const flag = pending ? 'Finish' : d.flag;
    const msg = pending ? (d.due ? 'Missed stop · ' : 'Time penalty · ') + pending.toFixed(1) + 's remaining' : d.message;
    this.h.radio.hidden = !flag && !msg;
    this.h.radio.dataset.flag = flag;
    this.setText('flag', flag || (d.service ? 'Pit crew' : 'Engineer'));
    this.setText('advice', msg);
    this.setText('pos', 'P' + v.position + ' / ' + v.total);
    this.setText('rlap', 'Lap ' + v.lap + ' / ' + v.laps);
    this.setText('rclock', fmtTime(v.clock, 1));
    const gap = v.position === 1 ? v.behind : v.ahead;
    this.setText('interval', !this.race.green ? 'Grid' : gap === null ? '' : (v.position === 1 ? 'Lead ' : 'Ahead ') + gap.toFixed(1) + 's');
    const lights = this.h.startLights;
    lights.hidden = v.clock > 1;
    if (!lights.hidden) {
      lights.classList.toggle('go', this.race.green);
      for (let i = 0; i < 5; i++) lights.children[i].classList.toggle('lit', i < v.lights);
    }
  }

  updateSession(s: Session): void {
    const d = s.drift, e = s.endurance;
    if (d) {
      this.setText('dscore', Math.round(d.score).toLocaleString('en-US'));
      this.setText('mclock', d.timeLeft === null ? '' : fmtTime(d.timeLeft, 0).replace(/\.$/, ''));
      if (d.lost > 0) { this.setText('dchain', 'Chain lost'); this.setText('dcombo', ''); }
      else if (d.chain > 0) { this.setText('dchain', '+' + Math.round(d.chain).toLocaleString('en-US')); this.setText('dcombo', '×' + d.combo.toFixed(2).replace(/0$/, '')); }
      else { this.setText('dchain', d.drifting ? '+0' : ''); this.setText('dcombo', ''); }
      this.setCls('drift', 'drift' + (d.drifting ? ' on' : '') + (d.lost > 0 ? ' lost' : ''));
      this.h.dang.style.transform = `scaleX(${Math.min(1, d.angle / 60).toFixed(3)})`;
    }
    if (e) {
      const hh = Math.floor(e.hour), mm = Math.floor((e.hour - hh) * 60);
      this.setText('mclock', String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'));
      this.setText('elap', `${Math.min(e.lap, e.laps)} / ${e.laps}`);
      this.setText('efuel', e.fuel.toFixed(1) + ' L' + (e.fuelLaps !== null ? ` · ${e.fuelLaps.toFixed(1)} laps` : ''));
      this.h.efuelbar.style.transform = `scaleX(${Math.min(1, e.fuel / 120).toFixed(3)})`;
      this.setText('ewear', Math.round((1 - e.wear) * 100) + '%');
      this.h.ewearbar.style.transform = `scaleX(${(1 - e.wear).toFixed(3)})`;
      const low = e.fuelLaps !== null ? e.fuelLaps < 1 : e.fuel < 6;
      this.setCls('endu', 'endu' + (low ? ' low' : '') + (e.wear > 0.7 ? ' worn' : ''));
      this.setText('epit', e.pit !== null ? `Pit stop · ${e.pit.toFixed(1)} s` : e.inBox ? 'Pit box · stop to refuel' : '');
    }
  }

  setHudVisible(v: boolean): void { this.hudVisible = v; this.hud.classList.toggle('on', v); }
  toggleHud(): void { this.setHudVisible(!this.hudVisible); }
  setOnFoot(v: boolean): void { this.hud.classList.toggle('on-foot', v); }

  toast(msg: string): void {
    const t = document.createElement('div');
    t.className = 'rl-toast'; t.textContent = msg;
    this.toasts.appendChild(t);
    while (this.toasts.children.length > 3) this.toasts.firstElementChild?.remove();
    window.setTimeout(() => t.classList.add('out'), 1800);
    window.setTimeout(() => t.remove(), 2250);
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
    this.setCls('abs', t.absActive ? 'on' : ''); this.setCls('tc', t.tcActive ? 'on' : ''); this.setCls('pit', t.pitLimiter ? 'pitl on' : 'pitl');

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
    const pit = this.track?.pit;
    if (pit && this.track) {
      const tr = this.track, entry = tr.wrap(pit.s0-t.s);
      const inLane = tr.pitU(t.s)>=0 && t.t*pit.side > tr.halfWidth(t.s);
      const box = tr.wrap(pit.box-t.s+tr.length*.5)-tr.length*.5;
      this.h.pitHint.hidden = !inLane && (entry>500 || t.s>tr.length-130 && t.speed<2 && !this.race?.view.clock);
      const aligned = t.t * pit.side - tr.halfWidth(t.s) > pit.width - 4.3;
      const park = aligned ? 'BOX · STOP' : pit.side > 0 ? 'BOX →' : '← BOX';
      if (!this.h.pitHint.hidden) this.setText('pitHint', inLane
        ? (box <= -3.6 ? 'PIT EXIT' : box < 3.6 ? park : 'BOX  '+Math.round(box)+' m')
        : (pit.side>0?'PIT RIGHT':'PIT LEFT')+'  ·  '+Math.round(entry)+' m');
      ctx.beginPath();
      for (let i=0;i<this.pitLine.length;i+=2) ctx.lineTo(this.pitLine[i],this.pitLine[i+1]);
      ctx.strokeStyle='#ffcb45';ctx.lineWidth=2/k;ctx.stroke();
      ctx.save(); ctx.translate(this.pitBox[0],this.pitBox[1]);ctx.rotate(-th);ctx.scale(1/k,1/k);
      ctx.fillStyle='#c6f135';ctx.fillRect(-6,-7,12,14);
      ctx.fillStyle='#10151a';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText('P',0,4);
      ctx.restore();
    }
    if (this.race) for (const d of this.race.drivers) {
      const pos = d.vehicle.telemetry.position;
      ctx.beginPath(); ctx.arc(pos.x, pos.z, 3.5 / k, 0, Math.PI * 2);
      ctx.fillStyle = '#b6fb49'; ctx.strokeStyle = '#12161c'; ctx.lineWidth = 1.4 / k;
      ctx.fill(); ctx.stroke();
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
