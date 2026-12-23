import type { Heat, Snapshot } from './sim';
import { pilot } from './pilot';
import { sound } from './race/audio';
import { Gearbox } from './race/gears';
import { compounds, hud, time } from './race/hud';
import { teamTint, venue, tracks } from './state';
import { views, world } from './world';

export { compounds, time };
export type Checkpoint = Snapshot;
export type Ending = 'done' | 'exit' | 'retire';
/** What an online race adds to the driving screen. The race never waits for this window. */
export type Net = {
  /** the scenery is built and the car is on the grid */
  ready(): void;
  /** seconds to simulate now, so that every computer runs on the same race clock */
  step(h: Heat): number;
  sent(h: Heat): void;
  /** a line over the race: who is missing, a lost connection */
  note(): string;
  readonly over: boolean;
  /** called when data arrives, which keeps the race going in a hidden window */
  wake?: () => void;
};

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** The driving screen. Resolves when the session is over or the player leaves it. */
export async function drive(root: HTMLElement, h: Heat, keep: () => void, resumed = false, net?: Net): Promise<Ending> {
  const c = h.c, bot = new URLSearchParams(location.search).get('bot');
  root.innerHTML = `<div class="r-race${net ? ' o-race' : ''}"><canvas class="r-view"></canvas><div class="r-hud" hidden></div><div class="r-fade"></div>${net ? '<div class="o-note" role="status"></div>' : ''}
    <div class="r-load"><small>${net ? 'Online race' : h.racing ? 'Round ' + (c.round + 1) : h.kind === 'quali' ? 'Qualifying' : 'Practice'}</small><h1>${tracks[venue(c)]}</h1><p></p><i></i></div><div class="r-pause" hidden></div></div>`;
  const q = <E extends HTMLElement>(s: string) => root.querySelector<E>(s)!;
  const load = q('.r-load'), panel = q('.r-pause'), stage = q('.r-hud');
  q('.r-race').style.setProperty('--accent', teamTint(c.tier, c.team));
  let step = 0;
  await document.fonts?.load('800 20px "Saira Variable"').catch(() => {});
  const view = await world(q<HTMLCanvasElement>('.r-view'), h, (s) => { q('.r-load p').textContent = s; load.style.setProperty('--at', String(++step / 7)); });
  const names: Record<string, string> = { wing: 'E', boost: 'Space', flash: 'F', pit: 'B' };
  const board = hud(stage, h, (id) => names[id]);
  board.help(['W S', 'Throttle and brake', 'A D', 'Steer', ...(h.k >= 2 && h.zones.length ? ['E', h.k === 4 ? 'Straight mode' : 'DRS'] : []), ...(h.k === 4 ? ['Space', 'Battery'] : []), ...(net ? ['B', 'Pit'] : h.racing ? ['F', 'Flashback', 'B', 'Pit'] : []), 'C', 'Camera', 'V', 'Look back', 'R', 'Recover', 'Esc', net ? 'Menu' : 'Pause'].map((s, i) => (i % 2 ? `<span>${s}</span>` : `<kbd>${s}</kbd>`)).join(''));
  const audio = sound(h), box = new Gearbox(h.k), keys = new Set<string>(), ctl = new AbortController(), { signal } = ctl;
  const modes = views(!h.k);
  let camera = Number(localStorage.getItem('apex.career.camera') ?? 0) % modes.length, paused = false, last = performance.now(), saved = h.clock, lamp = 0, hits = 0, held: boolean[] = [], raf = 0;

  return new Promise<Ending>((resolve) => {
    function close(how: Ending) {
      cancelAnimationFrame(raf);
      ctl.abort();
      if (net) net.wake = undefined;
      audio.stop();
      view.dispose();
      delete (window as unknown as { __career?: unknown }).__career;
      resolve(how);
    }
    const button = (id: string, label: string, note = '') => `<button type="button" data-go="${id}"><b>${label}</b>${note ? `<small>${note}</small>` : ''}</button>`;
    function pause() {
      if (paused) return;
      paused = true;
      keep();
      if (!net) { audio.mute = true; audio.update(0, 0, box); }
      panel.hidden = false;
      panel.innerHTML = net ? `<section><small>${tracks[venue(c)]}</small><h2>Race menu</h2>${button('resume', 'Resume', 'The race is still running')}
        ${button('retire', 'Retire', 'Counts as a did not finish. You stay in the room')}${button('exit', 'Leave the room', 'Counts as a did not finish')}</section>` : `<section><small>${tracks[venue(c)]}</small><h2>Paused</h2>${button('resume', 'Resume')}
        ${h.racing ? button('exit', 'Save and leave', 'Continue later from this point') : button('again', 'Restart session') + button('exit', 'Leave session', 'Nothing is recorded')}
        ${h.racing ? button('retire', 'Retire from the race', 'Counts as a did not finish') : ''}</section>`;
      panel.querySelector('button')!.focus();
    }
    function resume() {
      paused = false;
      panel.hidden = true;
      audio.mute = false;
      last = performance.now();
    }
    panel.addEventListener('click', (e) => {
      const go = (e.target as Element).closest<HTMLElement>('[data-go]')?.dataset.go;
      if (go === 'resume') resume();
      if (go === 'exit') close('exit');
      if (go === 'again') close('done' as Ending), (h.redo = true);
      if (go === 'retire') { h.you.dnf = h.you.done = true; close('retire'); }
    }, { signal });
    function pit() {
      const a = h.you;
      if (!h.racing || a.lane) return;
      if (a.s >= h.target - h.road.L) return h.notice('Last lap, the pit lane is closed');
      const list = h.k < 3 ? [0, 1, 2] : h.wet ? [4, 2, 3, 0] : [3, 1, 0, 4, 2], at = list.indexOf(a.box);
      a.box = at + 1 < list.length ? list[at + 1] : -1;
      if (a.box < 0) h.notice('Stop cancelled');
    }
    function act(id: string) {
      if (id === 'camera') { camera = (camera + 1) % modes.length; localStorage.setItem('apex.career.camera', String(camera)); }
      if (id === 'recover') h.reset();
      if (id === 'pit') pit();
      if (id === 'wing' && h.wingReady) h.wantWing = !h.wantWing;
      if (id === 'flash' && h.flashback()) { const f = q('.r-fade'); f.classList.remove('r-go'); void f.offsetWidth; f.classList.add('r-go'); audio.beep(880, 0.2, 0.08); }
    }
    const map: Record<string, string> = { KeyC: 'camera', KeyR: 'recover', KeyB: 'pit', KeyE: 'wing', KeyF: 'flash' };
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape') { if (!e.repeat) paused ? resume() : pause(); return; }
      if (paused) {
        keys.add(e.code);
        const list = [...panel.querySelectorAll('button')], at = list.indexOf(document.activeElement as HTMLButtonElement), d = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0;
        if (d) { e.preventDefault(); list[(at + d + list.length) % list.length].focus(); }
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      keys.add(e.code);
      if (!e.repeat && map[e.code]) act(map[e.code]);
    }, { signal });
    window.addEventListener('keyup', (e) => keys.delete(e.code), { signal });
    window.addEventListener('blur', () => { keys.clear(); if (!net && !bot) pause(); }, { signal });
    // the world has already resized its canvas, which empties the picture
    window.addEventListener('resize', () => { if (paused && !net) view.draw(0, camera); }, { signal });
    window.addEventListener('pagehide', keep, { signal });
    const on = (...codes: string[]) => (codes.some((k) => keys.has(k)) ? 1 : 0);

    let nudged = 0;
    /** Standard gamepad: triggers, left stick, A battery, B wing, X flashback, Y pit, LB camera, RB look back, start pause. */
    function pad() {
      const p = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.mapping === 'standard');
      if (!p) return { gas: 0, stop: 0, steer: 0, boost: false, back: false };
      const press = (i: number, id: string) => { const now = !!p.buttons[i]?.pressed; if (now && !held[i]) { if (id === 'pause') paused ? resume() : pause(); else if (!paused) act(id); } held[i] = now; };
      press(1, 'wing'); press(2, 'flash'); press(3, 'pit'); press(4, 'camera'); press(8, 'recover'); press(9, 'pause');
      const move = Number(!!p.buttons[13]?.pressed || p.axes[1] > 0.6) - Number(!!p.buttons[12]?.pressed || p.axes[1] < -0.6);
      if (paused && move && move !== nudged) {
        const list = [...panel.querySelectorAll('button')], at = list.indexOf(document.activeElement as HTMLButtonElement);
        list[(at + move + list.length) % list.length]?.focus();
      }
      nudged = move;
      if (paused && p.buttons[0]?.pressed && !held[0]) (document.activeElement as HTMLElement | null)?.click();
      held[0] = !!p.buttons[0]?.pressed;
      const x = p.axes[0] ?? 0, m = clamp((Math.abs(x) - 0.08) / 0.92);
      return { gas: p.buttons[7]?.value ?? 0, stop: p.buttons[6]?.value ?? 0, steer: Math.sign(x) * m ** 1.5, boost: held[0], back: !!p.buttons[5]?.pressed };
    }

    if (net) net.wake = () => {
      if (!document.hidden) return;
      h.step(net.step(h), { gas: 0, stop: 0, steer: 0 });
      net.sent(h);
      if (h.you.done || net.over) close('done');
    };

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (now - last < 6) return;
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      const g = pad();
      if (paused && !net) return;
      let input = {
        gas: Math.max(on('KeyW', 'ArrowUp'), g.gas), stop: Math.max(on('KeyS', 'ArrowDown'), g.stop),
        steer: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') || g.steer, boost: !!on('Space') || g.boost, wing: h.wantWing,
      };
      if (bot) { input = { boost: false, wing: true, ...pilot(h, Number(bot) || 0.97) }; if (h.wingReady && !input.stop) h.wantWing = true; }
      else if (paused) input = { gas: 0, stop: 0, steer: 0, boost: false, wing: h.wantWing };
      h.step(net ? net.step(h) : dt, input);
      net?.sent(h);
      const a = h.you; // read again: a flashback replaces the runners
      if (h.finished || (net && (a.done || net.over))) return close('done');
      const gas = h.clock < 0 ? input.gas * (0.5 + 0.2 * Math.sin(now / 90)) : a.lane ? 0.35 : Math.max(0, a.pedal);
      box.update(h.clock < 0 ? 0 : a.v, gas, dt);
      view.draw(dt, camera, !!on('KeyV') || g.back, box.rpm, input.steer);
      board.fast(box, input.gas, input.stop);
      board.slow();
      if (net) caption();
      audio.camera = camera;
      audio.update(dt, gas, box);
      const lit = h.racing && h.clock < 0 ? Math.min(5, Math.ceil(5 + h.clock * 1.01)) : 0;
      if (lit > lamp) audio.beep(440);
      if (lamp && !lit) audio.beep(880, 0.4);
      lamp = lit;
      if (h.hits > hits) audio.thump(6);
      hits = h.hits;
      if (h.racing && !net && h.clock - saved > 5) { keep(); saved = h.clock; }
    }
    const note = net && q('.o-note'), of = net && q('[data-of]');
    function caption() {
      const line = net!.note(), cars = 'of ' + h.field.length;
      if (note!.textContent !== line) note!.textContent = line;
      if (of!.textContent !== cars) of!.textContent = cars;
    }
    (window as unknown as { __career?: unknown }).__career = { h, net, view, box, set camera(n: number) { camera = n; }, pause, resume, frame, hud: () => { board.fast(box, Math.max(0, h.you.pedal), Math.max(0, -h.you.pedal)); board.slow(); }, stop: () => cancelAnimationFrame(raf), go: () => { last = performance.now(); raf = requestAnimationFrame(frame); } };
    stage.hidden = false;
    view.draw(0, camera);
    board.fast(box, 0, 0);
    board.slow();
    load.classList.add('r-gone');
    setTimeout(() => load.remove(), 500);
    net?.ready();
    if (resumed) pause();
    last = performance.now();
    raf = requestAnimationFrame(frame);
  });
}
