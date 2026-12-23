import type { Heat, Runner } from '/src/career/sim.ts';
import { wrap } from '/src/career/road.ts';
import { classes, colors, aim, laps, nameOf, teamName, teamPaint, tracks, venue } from '/src/career/state.ts';
import type { Gearbox } from '/src/career/race/gears.ts';
import { shortTime, time } from '/src/career/race/time.ts';
export { time };

export const compounds = ['Soft', 'Hard', 'Wet', 'Medium', 'Intermediate'];
const letters = ['S', 'H', 'W', 'M', 'I'], paint = ['#ff4d3f', '#f2f3f3', '#3d8bf0', '#f5c733', '#43b863'];
export function hud(root: HTMLElement, h: Heat, key: (id: string) => string) {
  // a flashback replaces the runners, so `a` is read again on every update
  let a = h.you;
  const c = h.c, rd = h.road, kart = !h.k, f1 = h.k === 4, wings = h.k >= 2 && h.zones.length > 0;
  const total = h.kind === 'sprint' ? laps(c, true) : Math.round(h.target / rd.L);
  const title = h.kind === 'race' ? 'Race' : h.kind === 'sprint' ? 'Sprint' : h.kind === 'quali' ? 'Qualifying' : h.programmeName();
  root.innerHTML = `
  <div class="r-tower" ${h.racing ? '' : 'hidden'}><header><b>${title}</b><span data-lap></span></header><div data-rows></div></div>
  <div class="r-solo" ${h.racing ? 'hidden' : ''}><header><b>${title}</b><span data-solo></span></header><div data-goal></div></div>
  <div class="r-top"><div class="r-place"><b data-pos></b><small data-of></small></div>
    <div class="r-lap"><span data-now></span><div class="r-sectors"><i></i><i></i><i></i></div><small data-best></small></div></div>
  <div class="r-calls"><div data-lights class="r-lights"><i></i><i></i><i></i><i></i><i></i></div><div data-flag class="r-flag"></div><div data-radio class="r-radio" role="status"></div></div>
  <canvas class="r-map" width="440" height="330"></canvas>
  <div class="r-dash">
    <div class="r-rev"><i data-rev></i></div>
    <div class="r-dial"><b data-gear></b><div><strong data-speed></strong><small>km/h</small></div></div>
    <div class="r-pedals"><span><i data-gas></i></span><span><i data-stop></i></span></div>
    ${f1 ? '<div class="r-battery"><small>Battery</small><span><i data-soc></i></span><b data-charge></b></div>' : ''}
    ${wings ? `<div class="r-wing" data-wing>${f1 ? 'Straight mode' : 'DRS'} <kbd>${key('wing')}</kbd></div>` : ''}
    ${f1 ? `<div class="r-wing" data-over>Overtake <kbd>${key('boost')}</kbd></div>` : ''}
    <div class="r-tyre"><em data-comp></em><span><i data-life></i></span><b data-wear></b></div>
    <div class="r-car"><span>Damage <b data-damage></b></span>${h.racing ? `<span>Flashback <kbd>${key('flash')}</kbd> <b data-back></b></span>` : ''}</div>
  </div>
  <div class="r-help" data-help></div>`;
  const get = <E extends HTMLElement = HTMLElement>(s: string) => root.querySelector<E>('[data-' + s + ']')!;
  const text = (el: HTMLElement | null, s: string) => { if (el && el.textContent !== s) el.textContent = s; };
  const bar = (el: HTMLElement | null, f: number) => { if (el) el.style.transform = `scaleX(${Math.max(0, Math.min(1, f)).toFixed(3)})`; };
  const e = { rows: get('rows'), lap: get('lap'), solo: get('solo'), goal: get('goal'), pos: get('pos'), of: get('of'), now: get('now'), best: get('best'), lights: get('lights'), flag: get('flag'), radio: get('radio'), rev: get('rev'), gear: get('gear'), speed: get('speed'), gas: get('gas'), stop: get('stop'), soc: get('soc'), charge: get('charge'), wing: get('wing'), over: get('over'), comp: get('comp'), life: get('life'), wear: get('wear'), damage: get('damage'), back: get('back'), help: get('help') };
  const sectors = [...root.querySelectorAll<HTMLElement>('.r-sectors i')];
  const rows = h.field.map(() => { const d = document.createElement('div'); d.innerHTML = '<b></b><i></i><span></span><em></em><small></small>'; e.rows.append(d); return [d, ...d.children] as HTMLElement[]; });

  // ---------------------------------------------------------------- minimap, drawn once and copied
  const map = root.querySelector<HTMLCanvasElement>('.r-map')!, ink = map.getContext('2d')!, still = document.createElement('canvas');
  still.width = 440; still.height = 330;
  const xs = rd.path.map((p) => p.x), zs = rd.path.map((p) => p.z), x0 = Math.min(...xs), z0 = Math.min(...zs), dx = Math.max(...xs) - x0, dz = Math.max(...zs) - z0;
  const scale = Math.min(400 / dx, 290 / dz), spot = (s: number) => { const p = rd.path[rd.index(s)]; return [220 + (p.x - x0 - dx / 2) * scale, 165 + (p.z - z0 - dz / 2) * scale] as const; };
  {
    const q = still.getContext('2d')!;
    q.lineJoin = 'round';
    for (const [width, color] of [[15, '#0a0d11d9'], [6, '#eceeed']] as const) { q.beginPath(); for (let i = 0; i < rd.n; i++) q.lineTo(...spot(i * rd.step)); q.closePath(); q.lineWidth = width; q.strokeStyle = color; q.stroke(); }
    for (const z of h.zones) { q.beginPath(); for (let s = 0; s < z.length; s += rd.step) q.lineTo(...spot(z.from + s)); q.lineWidth = 6; q.strokeStyle = '#53d08a'; q.stroke(); }
    const [x, y] = spot(0), t = rd.yaw[0]; q.save(); q.translate(x, y); q.rotate(t); q.fillStyle = '#ff4d3f'; q.fillRect(-2.5, -11, 5, 22); q.restore();
  }

  // ---------------------------------------------------------------- messages
  let line = '', since = -99, next = 0, lapSeen = -1, posSeen = 0;
  const said = new Set<string>();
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
      if (h.clock > 9) radio(pos <= aim(c) ? `Good start. P${pos}, on target.` : `P${pos} for now. The team wants P${aim(c)}.`, 'start');
      if (lap !== lapSeen && lap > 0 && a.s > 0) {
        lapSeen = lap;
        if (left === 0) radio('Last lap. Bring it home.');
        else if (a.last && a.best && front) radio(`Gap ahead ${gap((front.s - a.s) / Math.max(20, a.v))} to ${nameOf(c, front.id)}. ${left} to go.`);
        else if (back) radio(`You lead by ${gap((a.s - back.s) / Math.max(20, back.v))}. ${left} to go.`);
      }
      if (a.life < 34 && a.box < 0 && left > 0) radio(`Tyres are fading, ${Math.round(a.life)} percent left.` + (h.k >= 3 ? ` Press ${key('pit')} to box.` : ''), 'wear' + a.stops);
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

  let last = -1;
  const api = {
    radio,
    help(html: string) { e.help.innerHTML = html; },
    /** every frame */
    fast(box: Gearbox, gas: number, stop: number) {
      a = h.you;
      text(e.speed, String(Math.round(a.v * 3.6)));
      text(e.gear, kart ? '' : a.lane === 2 || a.v < 0.6 ? 'N' : String(box.gear));
      bar(e.rev, (box.rpm - 0.2) / 0.8);
      e.rev.parentElement!.classList.toggle('r-hot', box.rpm > 0.965);
      bar(e.gas, gas); bar(e.stop, stop);
      if (f1) { bar(e.soc, a.soc); text(e.charge, Math.round(a.soc * 100) + '%'); e.soc.parentElement!.classList.toggle('r-on', a.boost); }
    },
    slow() {
      if (Math.abs(h.clock - last) < 0.09) return;
      last = h.clock;
      a = h.you;
      const order = h.field.slice().sort((p, q) => Number(p.dnf) - Number(q.dnf) || q.s - p.s), pos = order.indexOf(a) + 1, lap = Math.max(1, Math.min(total, 1 + Math.floor(a.s / rd.L)));
      engineer(order, pos);
      if (h.racing) {
        text(e.lap, `Lap ${lap}/${total}`);
        // leave room for the map: the leader and the cars around the player always show
        const most = Math.max(6, Math.min(order.length, Math.floor((map.offsetTop - 78) / rows[0][0].clientHeight || 22)));
        const first = Math.max(0, Math.min(order.length - most, pos - 1 - (most >> 1)));
        order.forEach((r, i) => {
          const [d, n, bandEl, name, tyre, g] = rows[i], mine = r === a;
          d.hidden = i > 0 && (i < first + Number(first > 0) || i >= first + most);
          if (d.hidden) return;
          d.className = mine ? 'r-you' : r.dnf ? 'r-out' : r.id === c.rival.id ? 'r-rival' : '';
          text(n, String(i + 1)); bandEl.style.background = teamPaint(c.tier, r.id >> 1); text(name, nameOf(c, r.id).replace(/^.*?([^ ]+)$/, '$1').slice(0, 11));
          text(tyre, letters[r.tyre]); tyre.style.color = paint[r.tyre];
          text(g, r.dnf ? 'Out' : r.lane ? 'Pit' : r.penalty ? `+${r.penalty}s` : i === 0 ? 'Leader' : r.gap < 60 && h.clock > 0 ? '+' + r.gap.toFixed(1) : '');
        });
        text(e.pos, 'P' + pos); text(e.of, `of ${order.length}, target P${aim(c)}`);
      } else {
        text(e.solo, a.s < 0 ? 'Out lap' : `Lap ${lap}/${total}`);
        text(e.pos, tracks[venue(c)]); text(e.of, `${classes[h.k]}, ${teamName(c.tier, c.team)}`);
        const p = h.programme, rowsOf = p === 'track' ? [['Gates', `${h.gateHits} / ${h.gates.length * total}`], ['Missed', String(h.gateSeen - h.gateHits)]]
          : p === 'tyre' ? [['Wear per lap', a.s > rd.L * 0.2 ? ((100 - a.life) / (a.s / rd.L)).toFixed(1) + '%' : '--'], ['Tyre life', Math.round(a.life) + '%']]
          : p === 'energy' ? [['Charge at the line', Math.round(a.soc * 100) + '%'], ['Lap limit', time(h.reference * 1.03)]]
          : [['Benchmark', time(h.reference)], ['Your best', time(a.best)]];
        const html = rowsOf.map(([q, v]) => `<div><span>${q}</span><b>${v}</b></div>`).join('') + (h.invalid ? '<div class="r-bad"><span>Lap invalid</span><b>Track limits</b></div>' : '');
        if (e.goal.innerHTML !== html) e.goal.innerHTML = html;
      }
      const on = a.s >= 0 ? h.clock - a.last : 0;
      text(e.now, h.clock < 0 || a.s < 0 || on < 0 ? '0:00.000' : on < 3.5 && a.s > rd.L && a.best ? time(on < 3.5 ? lastLap() : on) : Math.floor(on / 60) + ':' + (on % 60).toFixed(1).padStart(4, '0'));
      const third = Math.floor((wrap(a.s, rd.L) / rd.L) * 3);
      sectors.forEach((q, i) => {
        const mine = a.splits[i], done = i < third || (third === 0 && on < 3.5 && a.s > rd.L);
        const cls = !done || !mine ? '' : mine <= h.sectorBest[i] + 1e-6 ? 'r-purple' : mine <= a.bestSplits[i] + 1e-6 ? 'r-green' : 'r-yellow';
        if (q.className !== cls) q.className = cls;
        text(q, done && mine ? shortTime(mine) : '');
      });
      text(e.best, a.best ? 'Best ' + time(a.best) : h.racing ? '' : 'Target ' + time(h.reference));
      if (e.wing) { e.wing.className = 'r-wing' + (a.flap > 0.5 ? ' r-open' : h.wingReady ? ' r-ready' : ''); }
      if (e.over) e.over.className = 'r-wing' + (a.boost ? ' r-open' : a.overtake && a.soc > 0.05 ? ' r-ready' : '');
      text(e.comp, letters[a.tyre]); e.comp.style.color = paint[a.tyre]; bar(e.life, a.life / 100); e.life.style.background = a.life > 55 ? '#53d08a' : a.life > 30 ? '#f5c733' : '#ff4d3f';
      text(e.wear, Math.round(a.life) + '%'); text(e.damage, Math.floor(h.damage) + '%'); e.damage.className = h.damage > 40 ? 'r-red' : ''; text(e.back, String(h.rewinds));
      // calls in the middle of the screen
      const lit = h.racing && h.clock < 0 ? Math.min(5, Math.ceil(5 + h.clock * 1.01)) : 0;
      e.lights.hidden = !(h.racing && h.clock < 0);
      [...e.lights.children].forEach((q, i) => q.classList.toggle('r-lit', i < lit));
      const flag = h.vsc > 0 ? 'Virtual safety car' : h.yellow > 0 ? 'Yellow flag' : '';
      const note = h.clock >= 0 && h.until > h.clock ? h.flag : a.lane === 2 ? `Tyre change ${a.hold.toFixed(1)}` : a.box >= 0 && !a.lane ? `Box this lap for ${compounds[a.box].toLowerCase()}s` : '';
      text(e.flag, note || flag); e.flag.className = 'r-flag' + (flag ? ' r-caution' : '');
      const talk = h.clock - since < 4.2 ? line : '';
      if (talk) text(e.radio, talk); e.radio.classList.toggle('r-show', !!talk);
      e.help.hidden = h.clock > 7;
      ink.clearRect(0, 0, 440, 330); ink.drawImage(still, 0, 0);
      for (const r of [...order.filter((q) => q !== a && !q.done), a]) {
        const [x, y] = spot(r.s); ink.beginPath(); ink.arc(x, y, r === a ? 10 : 6.5, 0, 7); ink.fillStyle = r === a ? '#fff' : teamPaint(c.tier, r.id >> 1); ink.fill(); ink.lineWidth = r === a ? 4 : 2; ink.strokeStyle = r === a ? colors[c.team] : '#0a0d11'; ink.stroke();
      }
    },
  };
  function lastLap() { return a.splits[0] + a.splits[1] + a.splits[2]; }
  return api;
}
