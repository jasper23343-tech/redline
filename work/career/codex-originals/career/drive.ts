import { Heat, type Runner } from './sim';
import { world } from './world';
import { nameOf, classes, venue, tracks, laps, clamp, colors, target, type Career } from './state';
export const compounds = ['Soft', 'Hard', 'Wet'];
export const time = (s: number) => {
  const ms = Math.round(s * 1000);
  return Math.floor(ms / 60000) + ':' + ((ms % 60000) / 1000).toFixed(3).padStart(6, '0');
};
export type Checkpoint = {
  field: Runner[];
  clock: number;
  yellow?: number;
  damage: number;
  hits: number;
  warn: number;
  compound: number;
  requested: number;
  off: number;
  lat: number;
  heading: number;
  steer: number;
  yawRate: number;
};
export const snapshot = (h: Heat): Checkpoint => ({
  field: h.field,
  clock: h.clock,
  yellow: h.yellow,
  damage: h.damage,
  hits: h.hits,
  warn: h.warn,
  compound: h.compound,
  requested: h.requested,
  off: h.off,
  lat: h.lat,
  heading: h.heading,
  steer: h.steer,
  yawRate: h.yawRate,
});

function engine(c: Career) {
  let ctx: AudioContext | undefined,
    osc: OscillatorNode | undefined,
    gain: GainNode | undefined,
    filter: BiquadFilterNode | undefined;
  try {
    ctx = new AudioContext();
    gain = ctx.createGain();
    gain.gain.value = 0;
    osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    filter = ctx.createBiquadFilter();
    filter.frequency.value = 420;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
  } catch {}
  return {
    update(v: number, gas: boolean, mute: boolean, gear: number) {
      if (!ctx || !osc || !gain || !filter) return;
      if (ctx.state === 'suspended' && gas) void ctx.resume();
      const t = ctx.currentTime;
      gain.gain.setTargetAtTime(mute ? 0 : gas ? 0.035 : 0.015, t, 0.06);
      osc.frequency.setTargetAtTime(60 + (v * (c.tier ? 14 : 6)) / (1 + 0.34 * (gear - 1)), t, 0.045);
      filter.frequency.setTargetAtTime((gas ? 640 : 240) + v * 6, t, 0.12);
    },
    stop() {
      void ctx?.close();
    },
  };
}
export async function drive(
  root: HTMLElement,
  h: Heat,
  checkpoint: () => void,
  finish: () => void,
  exit: () => void,
  resumed = false,
) {
  const c = h.c,
    a = h.you,
    rd = h.road;
  root.innerHTML = `<canvas id="drive"></canvas><div id="dash">
 <div class="hud tl"><small>${classes[h.k]} / ${tracks[venue(c)]}</small><b id="pos"></b><div id="field"></div></div>
 <div class="hud tr"><small>${h.quali ? 'Qualifying' : 'Race'} · ${h.wet ? 'Wet' : 'Dry'}</small><b id="lap"></b><div id="timing"></div></div>
 <div class="hud br"><b id="speed"></b><div id="tyres"></div><div id="damage"></div></div>
 <canvas id="map" width="320" height="230"></canvas><div id="flag"></div>
 <div class="keys">W / S · Gas / brake &nbsp; A / D · Steer &nbsp; C · Camera &nbsp; R · Recover &nbsp; ${!h.quali ? 'B · Box &nbsp;' : ''} Esc · Pause</div>
 </div><div id="hold">Preparing grid…</div>`;
  const get = (s: string) => root.querySelector<HTMLElement>('#' + s)!;
  const view = await world(get('drive') as HTMLCanvasElement, h);
  const hold = get('hold'),
    audio = engine(c),
    keys = new Set<string>();
  let paused = false,
    closed = false,
    camera = 0,
    mute = false,
    last = performance.now(),
    saved = h.clock,
    prev = -10;
  const map = (get('map') as HTMLCanvasElement).getContext('2d')!;
  const xs = rd.path.map((p) => p.x),
    zs = rd.path.map((p) => p.z),
    xm = Math.min(...xs),
    zm = Math.min(...zs),
    dx = Math.max(...xs) - xm,
    dz = Math.max(...zs) - zm,
    scale = Math.min(286 / dx, 198 / dz);
  const xy = (s: number) => {
    const p = rd.path[rd.index(s)];
    return [160 + (p.x - xm - dx / 2) * scale, 115 + (p.z - zm - dz / 2) * scale] as const;
  };
  const help = root.querySelector<HTMLElement>('.keys')!;
  function hud() {
    help.hidden = camera !== 0 || h.clock > 6;
    const ranking = h.field.slice().sort((p, q) => q.s - p.s);
    const pos = h.position();
    get('pos').textContent = h.quali ? 'Flying lap' : 'P' + pos + ' / ' + ranking.length;
    get('field').innerHTML = ranking
      .filter((r, i) => !h.quali && (i === 0 || Math.abs(i + 1 - pos) < 3))
      .map(
        (r) =>
          `<div class="${r === a ? 'you' : ''}"><i style="background:${colors[r.id >> 1]}"></i>${ranking.indexOf(r) + 1} &nbsp; ${nameOf(c, r.id)} ${r.pit ? '· PIT' : r.penalty ? '+' + r.penalty + 's' : ''}</div>`,
      )
      .join('');
    get('lap').textContent = h.quali
      ? time(Math.max(0, h.clock))
      : 'Lap ' + clamp(1 + Math.floor(a.s / rd.L), 1, laps(c)) + ' / ' + laps(c);
    get('timing').innerHTML =
      (h.invalid ? 'INVALID LAP' : h.quali ? 'Single run' : time(Math.max(0, h.clock - a.last))) +
      '<br>' +
      (a.penalty ? '+' + a.penalty + 's · ' : '') +
      (a.best ? 'Best ' + time(a.best) : '');
    const speed = Math.round(a.v * 3.6);
    get('speed').innerHTML = speed + ' <small>KM/H</small>';
    get('tyres').textContent =
      compounds[h.compound] + ' · ' + Math.round(a.life) + '%' + (a.stops ? ' · ' + a.stops + ' stop' : '');
    get('damage').textContent =
      (h.drs ? 'DRS OPEN · ' : '') +
      'Damage ' +
      Math.floor(h.damage) +
      '%' +
      (h.requested >= 0
        ? ' · BOX ' + compounds[h.requested]
        : !h.quali && h.k >= 3 && !h.wet && !a.stops
          ? ' · STOP DUE'
          : '');
    const ref = h.recommended(a.s + a.v * 0.43);
    const flag = get('flag');
    flag.className = h.clock >= 0 && a.v > ref + 1 ? 'red' : '';
    flag.textContent =
      h.clock < 0
        ? '● '.repeat(Math.ceil(5 + h.clock * 1.01)).trim()
        : h.clock < 1
          ? 'GO'
          : a.pit
            ? 'Service · ' + a.pit.toFixed(1) + 's'
            : h.until > h.clock
              ? h.flag
              : h.yellow
                ? 'Yellow flag · caution'
                : a.v > ref + 1
                  ? 'BRAKE · ' + Math.round(ref * 3.6) + ' KM/H'
                  : Math.abs(a.t) > rd.w
                    ? 'Return to track'
                    : h.k >= 3 && !h.wet && !a.stops && !h.quali && h.requested < 0 && a.s > (laps(c) - 2) * rd.L
                      ? 'Box this lap · B'
                      : !h.quali && h.clock < 4
                        ? 'Target P' + target(c.team) + ' · ' + (h.wet ? 'Wet track' : 'Dry track')
                        : !h.quali && h.clock - a.last < 3 && a.s >= rd.L
                          ? 'Lap ' +
                            time(a.best) +
                            ' best · ' +
                            (pos <= target(c.team) ? 'On target' : 'Push for P' + target(c.team))
                          : !h.quali && a.life < 32 && a.s < h.target - rd.L && h.requested < 0
                            ? 'Tyre wear · box for ' + (h.wet ? 'wets' : 'softs')
                            : '';
    map.clearRect(0, 0, 320, 230);
    map.beginPath();
    for (let i = 0; i < rd.n; i += 2) map.lineTo(...xy(i * rd.step));
    map.closePath();
    map.strokeStyle = '#131720';
    map.lineWidth = 11;
    map.stroke();
    map.strokeStyle = '#eee';
    map.lineWidth = 5;
    map.stroke();
    for (const r of [...h.field, a]) {
      map.fillStyle = r === a ? '#cffa37' : colors[r.id >> 1];
      map.beginPath();
      map.arc(...xy(r.s), r === a ? 9 : 5, 0, Math.PI * 2);
      map.fill();
      map.strokeStyle = '#121417';
      map.lineWidth = 2;
      map.stroke();
    }
  }
  function pause() {
    paused = true;
    keys.clear();
    checkpoint();
    audio.update(0, false, true, 1);
    hold.hidden = false;
    hold.innerHTML = `<section><small>${tracks[venue(c)]}</small><h2>Paused</h2><button class="go" id="resume">Resume</button>
   <button id="sound">${mute ? 'Enable' : 'Mute'} engine</button>
   <button id="back">${h.quali ? 'Abandon lap · start last' : 'Save & return to paddock'}</button>
   ${h.quali ? '' : '<button id="retire">Retire · DNF</button>'}</section>`;
    get('resume').onclick = resume;
    get('sound').onclick = () => {
      mute = !mute;
      pause();
    };
    get('back').onclick = () => {
      if (h.quali) {
        h.invalid = true;
        close();
        finish();
      } else {
        close();
        exit();
      }
    };
    if (!h.quali)
      get('retire').onclick = () => {
        if (confirm('Retire from this round and score zero points?')) {
          a.dnf = true;
          close();
          finish();
        }
      };
  }
  function resume() {
    paused = false;
    hold.hidden = true;
    last = performance.now();
  }
  function down(e: KeyboardEvent) {
    if (e.repeat) return;
    if (e.code === 'Escape') {
      paused ? resume() : pause();
      return;
    }
    if (paused) return;
    keys.add(e.code);
    if (e.code === 'KeyC') camera = (camera + 1) % (h.k ? 2 : 3);
    if (e.code === 'KeyR') h.reset();
    if (e.code === 'KeyB' && !h.quali && !a.pit) {
      if (a.s >= h.target - rd.L) h.notice('Final lap · pit closed');
      else {
        h.requested = ((h.requested + 2) % 4) - 1;
        h.notice(
          h.requested < 0 ? 'Stop cancelled' : 'Box at line · ' + compounds[h.requested] + ' · B to change',
        );
      }
    }
  }
  function up(e: KeyboardEvent) {
    keys.delete(e.code);
  }
  function blur() {
    if (!paused && !closed) pause();
  }
  function close() {
    closed = true;
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
    window.removeEventListener('pagehide', checkpoint);
    view.dispose();
    audio.stop();
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  window.addEventListener('pagehide', checkpoint);
  const pressed = (key: string, arrow: string) => keys.has('Key' + key) || keys.has('Arrow' + arrow);
  function frame(now: number) {
    if (closed) return;
    if (now - last < 15) return void requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = now;
    if (!paused) {
      const pad = navigator.getGamepads?.()[0];
      const axis = pad?.axes[0] || 0;
      const input = {
        gas: pressed('W', 'Up') || !!pad?.buttons[7]?.pressed,
        stop: pressed('S', 'Down') || !!pad?.buttons[6]?.pressed,
        steer: Number(pressed('D', 'Right')) - Number(pressed('A', 'Left')) || (Math.abs(axis) > 0.09 ? axis : 0),
      };
      const n = Math.max(1, Math.ceil(dt * 90));
      for (let i = 0; i < n; i++) h.step(dt / n, input);
      if (h.finished) {
        close();
        finish();
        return;
      }
      view.draw(dt, camera);
      if (h.clock - prev > 0.065) {
        prev = h.clock;
        hud();
        audio.update(a.v, input.gas, mute, h.k ? clamp(1 + Math.floor(a.v / 12), 1, 8) : 1);
      }
      if (h.clock - saved > 5) {
        checkpoint();
        saved = h.clock;
      }
    }
    requestAnimationFrame(frame);
  }
  hold.hidden = true;
  hud();
  view.draw(0, camera);
  if (resumed) pause();
  requestAnimationFrame(frame);
}
