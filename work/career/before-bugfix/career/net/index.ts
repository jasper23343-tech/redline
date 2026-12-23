import '@fontsource-variable/saira/wdth.css';
import './online.css';
import { drive } from '../drive';
import { compounds, time } from '../race/hud';
import { codeOf, flag, placeOf } from '../hub/flags';
import { stage, type Person, type Spec } from '../hub/stage';
import { esc } from '../hub/util';
import type { Routes } from '../session';
import { calendars, classes, count, defaultLook, drivers, me as seatOf, nations, series, teamName, teamPaint, tracks, type Career } from '../state';
import { Client, explain, ticket, type Room, type Row } from './client';
import { controls } from './controls';
import { Link, news } from './race';
import { Remotes } from './remote';

const paint = ['#ff4d3f', '#f2f3f3', '#3d8bf0', '#f5c733', '#43b863'];
const tyresFor = (tier: number) => (tier < 3 ? [0, 1, 2] : [0, 3, 1, 4, 2]);
const bestTyre = (tier: number, wet: boolean) => (wet ? 2 : tier === 2 ? 1 : 0);
const lapChoices = [3, 5, 10];

/**
 * Online racing: lobby, race and results, full screen inside `root`. Resolves when the player goes
 * back to the career. The career itself is only read (name, nation, look), never changed.
 */
export async function online(root: HTMLElement, c: Career, routes: Routes): Promise<void> {
  const who = { name: c.name || 'Driver', nation: c.nation, look: c.look ?? defaultLook() };
  let client: Client | null = null, link: Link | null = null, remotes = new Remotes(), seen: Room | null = null;
  let message = '', toast = '', toastEnd = 0, busy = '', tyre = 0, shape = '', html = '', code = '', studio: ReturnType<typeof stage> | null = null, screen = new AbortController(), leaving = false, stopLinger = () => {}, raced = 0, fresh = true, driving = false;
  let leave = () => {};
  const finished = new Promise<void>((resolve) => { leave = resolve; });

  // ---------------------------------------------------------------- screen
  function mount() {
    root.innerHTML = '<div class="o-hub"><div class="o-stage"></div><div class="o-page"></div><div class="o-toast" role="status"></div></div>';
    html = '';
    screen = new AbortController();
    try { studio = stage(root.querySelector('.o-stage')!); } catch (error) { console.error(error); studio = null; }
    controls(root, act, back, screen.signal);
    root.addEventListener('submit', (e) => { e.preventDefault(); act('join'); }, { signal: screen.signal });
    paintPage(true);
  }
  function unmount() {
    screen.abort();
    studio?.dispose();
    studio = null;
    root.replaceChildren();
  }
  function paintPage(first = false) {
    const page = root.querySelector<HTMLElement>('.o-page');
    if (!page || driving) return;
    const room = client?.room, next = !room ? startPage() : room.phase === 'lobby' ? lobby(room) : results(room);
    const line = root.querySelector<HTMLElement>('.o-toast')!, text = client?.away ? 'Connection lost. Reconnecting' : Date.now() < toastEnd ? toast : '';
    if (line.textContent !== text) line.textContent = text;
    if (next !== html) {
      const active = document.activeElement as HTMLElement | null, board = next.includes('o-board') && (first || !html.includes('o-board')), again = next.includes('data-o="again"') && !html.includes('data-o="again"'), focus = again ? 'again' : active?.dataset.o, cell = active?.dataset.cell, top = page.querySelector('.o-scroll')?.scrollTop ?? 0;
      html = next;
      page.innerHTML = next;
      const list = page.querySelector('.o-scroll');
      if (list) list.scrollTop = top;
      // a long table opens at the player's own row
      if (list && (board || again)) { const row = list.querySelector<HTMLElement>('.o-me'); if (row) list.scrollTop = row.offsetTop - list.clientHeight * 0.6; }
      const target = (cell && page.querySelector<HTMLElement>(`[data-cell="${cell}"]`)) || (focus && page.querySelector<HTMLElement>(`[data-o="${focus}"]:enabled`)) || page.querySelector<HTMLElement>('.o-primary:enabled') || page.querySelector<HTMLElement>('button:enabled');
      if (first || focus || cell || document.activeElement === document.body) target?.focus({ preventScroll: true });
    }
    for (const el of page.querySelectorAll<HTMLElement>('[data-ping]')) {
      const p = room?.people.find((x) => x.id === Number(el.dataset.ping)), ms = p?.here ? (p.id === client!.id ? client!.ping : p.ping) + ' ms' : 'Offline';
      if (el.textContent !== ms) el.textContent = ms;
    }
    root.querySelector<HTMLElement>('.o-hub')!.dataset.page = !room ? 'start' : room.phase === 'lobby' ? 'lobby' : 'results';
    void studio?.show(backdrop(room ?? null));
  }
  const person = (p: { name: string; look: Person['look']; car: number }, tier: number): Person => ({ look: p.look, tier, team: p.car >> 1, name: p.name, number: p.look.number });
  function backdrop(room: Room | null): Spec {
    if (!room) return { kind: 'driver', people: [{ look: who.look, tier: c.tier, team: c.team, name: who.name, number: who.look.number, pose: 'Arms' }], shift: 0.27 };
    if (room.phase !== 'lobby') return { kind: 'none' };
    const p = room.people.find((x) => x.id === client!.id);
    return p ? { kind: 'car', tier: room.set.tier, team: p.car >> 1, shift: 0 } : { kind: 'none' };
  }

  // ---------------------------------------------------------------- pages
  const button = (id: string, label: string, cls = '', off = false) => `<button type="button" data-o="${id}" class="${cls}" ${off ? 'disabled' : ''}>${label}</button>`;
  const head = (tab: string, right = '') => `<header class="o-head"><div class="o-tabs"><span>Online racing</span><b>${tab}</b></div>${right}</header>`;
  const foot = (hints: string) => `<footer class="o-foot">${hints}</footer>`;
  const hint = (key: string, text: string) => `<span><kbd>${key}</kbd>${text}</span>`;
  const swatch = (tier: number, car: number) => `<i class="o-paint" style="--paint:${teamPaint(tier, car >> 1)}"></i>`;

  function startPage() {
    const cells = [0, 1, 2, 3].map((i) => `<input data-cell="${i}" name="code${i}" value="${esc(code[i] ?? '')}" maxlength="1" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Letter ${i + 1} of the room code" ${busy ? 'disabled' : ''}>`).join('');
    return `${head('Join')}<main class="o-start">
      <section class="o-panel o-side"><h3>Race with friends</h3><h2>Create a room</h2><p>You choose the class, the circuit and the laps. Up to eight players.</p>${button('create', busy === 'create' ? 'Creating the room' : 'Create a room', 'o-item o-primary', !!busy)}
        <hr><h2>Join a room</h2><p>Type the four letters your friend sees in the lobby.</p>
        <form><div class="o-cells">${cells}</div><button type="submit" data-o="join" class="o-item" ${busy ? 'disabled' : ''}>${busy === 'join' ? 'Joining' : busy === 'rejoin' ? 'Rejoining your race' : 'Join the room'}</button></form>
        <p class="o-error" role="alert">${esc(message)}</p></section>
    </main>${foot(hint('Enter', 'Select') + hint('Esc', 'Back to career'))}`;
  }

  function lobby(room: Room) {
    const set = room.set, id = client!.id, host = room.host === id, mine = room.people.find((p) => p.id === id);
    if (!mine) return '';
    const waiting = room.people.filter((p) => p.id !== room.host && !p.ready), start = room.people.length > 1 && !waiting.length && room.people.every((p) => p.here);
    const rows = room.people.map((p) => `<div class="o-player ${p.id === id ? 'o-me' : ''} ${p.here ? '' : 'o-off'}">${flag(codeOf(p.nation))}<b>${esc(p.name)}</b><span>${swatch(set.tier, p.car)}${teamName(set.tier, p.car >> 1)}</span><em>${p.look.number}</em><small data-ping="${p.id}"></small>
      <strong class="${p.id === room.host ? 'o-host' : p.ready ? 'o-yes' : ''}">${p.id === room.host ? 'Host' : p.ready ? 'Ready' : 'Not ready'}</strong></div>`).join('') + Array.from({ length: 8 - room.people.length }, () => '<div class="o-player o-empty"><span>Open seat</span></div>').join('');
    const pick = (key: string, name: string, value: string, off = false) => (host ? `<button type="button" data-o="set:${key}" data-step class="o-item o-pick" ${off ? 'disabled' : ''} aria-label="${name}, ${value}"><span>${name}</span><b><i data-by="-1">&#8249;</i>${value}<i data-by="1">&#8250;</i></b></button>` : `<div class="o-item o-pick ${off ? 'o-dim' : ''}"><span>${name}</span><b>${value}</b></div>`);
    const cars = Array.from({ length: count({ tier: set.tier } as Career) / 2 }, (_, t) => `<div class="o-team"><i class="o-paint" style="--paint:${teamPaint(set.tier, t)}"></i><span>${teamName(set.tier, t)}</span>${[0, 1].map((s) => {
      const car = t * 2 + s, by = room.people.find((p) => p.car === car);
      return button('car:' + car, by ? esc([...by.name][0].toUpperCase()) : String(s + 1), by?.id === id ? 'o-on' : by ? 'o-taken' : '', (!!by && by.id !== id) || mine.ready).replace('<button', `<button aria-label="${teamName(set.tier, t)}, car ${s + 1}${by ? ', ' + esc(by.name) : ''}" title="${by ? esc(by.name) : 'Free'}"`);
    }).join('')}</div>`).join('');
    const tyres = tyresFor(set.tier).map((t) => button('tyre:' + t, `<i style="--paint:${paint[t]}"></i>${compounds[t] === 'Intermediate' ? 'Inter' : compounds[t]}`, t === tyre ? 'o-on' : '')).join('');
    const where = client!.addresses;
    const how = where.length ? `<p>On the same Wi-Fi, open this address, choose Online racing and type the code.</p>${where.map((a) => `<code>${esc(a)}</code>`).join('')}`
      : `<p>This address only works on this computer. To race with friends, run <code>npm run club</code> in the game folder and open <code>http://localhost:5193/?career=1</code> here.</p>`;
    return `${head('Lobby', `<div class="o-code"><small>Room code</small><b>${room.code}</b></div>`)}<main class="o-lobby">
      <section class="o-panel"><h3>${room.people.length} of 8</h3><h2>Drivers</h2><div class="o-players">${rows}</div><div class="o-invite"><h3>Invite a friend</h3>${how}</div></section>
      <section class="o-panel"><h3>${host ? 'You are the host' : 'Chosen by the host'}</h3><h2>Race</h2><div class="o-list">
        ${pick('tier', 'Class', classes[set.tier])}${pick('track', 'Circuit', tracks[set.track])}${pick('laps', 'Laps', String(set.laps))}${pick('wet', 'Weather', set.wet ? 'Rain' : 'Dry')}${pick('fill', 'Fill the grid with AI', set.fill ? 'Yes' : 'No')}${pick('ai', 'AI strength', String(set.ai), !set.fill)}</div>
        <p class="o-fine">${series[set.tier]}. Players’ cars perform the same in every team.${set.tier >= 3 && !set.wet ? ' One pit stop is mandatory.' : ''}</p>
        <div class="o-go">${host ? button('start', 'Start race', 'o-item o-primary', !start) : button('ready', mine.ready ? 'Not ready' : 'Ready', 'o-item ' + (mine.ready ? '' : 'o-primary'))}
        <p>${host ? (room.people.length < 2 ? 'You need at least one more player.' : waiting.length ? 'Waiting for ' + esc(waiting.map((p) => p.name).join(', ')) + '.' : 'Everyone is ready.') : mine.ready ? 'Waiting for the host to start.' : 'Pick a car and tyres, then press ready.'}</p>${button('leave', 'Leave the room', 'o-item o-quiet')}</div></section>
      <section class="o-panel o-garage"><h3>Your car</h3><h2>${teamName(set.tier, mine.car >> 1)}</h2><div class="o-gap"></div><h3>Starting tyres</h3><div class="o-tyres">${tyres}</div><h3>Team and seat</h3><div class="o-cars o-scroll ${set.tier ? 'o-two' : ''}">${cars}</div></section>
    </main>${foot(hint('Enter', 'Select') + (host ? hint('← →', 'Change a setting') : '') + hint('Esc', 'Leave the room'))}`;
  }

  function results(room: Room) {
    const race = room.race!, id = client!.id, host = room.host === id, over = !!race.rows, set = room.set;
    const rows: Row[] = race.rows ?? (link ? link.standing() : []), entry = (car: number) => race.entries.find((e) => e.car === car);
    const lead = rows[0]?.time ?? 0, fastest = Math.min(...rows.filter((r) => r.best).map((r) => r.best));
    const name = (car: number) => entry(car)?.name ?? drivers[(car + set.tier * 3) % 22], place = rows.findIndex((r) => entry(r.car)?.id === id) + 1, mine = rows[place - 1];
    const list = rows.map((r, i) => {
      const e = entry(r.car), gap = r.dnf ? 'DNF' : !r.time ? (over ? '+' + (set.laps - r.laps) + (set.laps - r.laps === 1 ? ' lap' : ' laps') : 'Racing') : i === 0 ? time(r.time) : '+' + (r.time - lead).toFixed(3);
      return `<tr class="${e?.id === id ? 'o-me' : e ? 'o-human' : ''} ${r.dnf ? 'o-off' : ''}"><td>${r.dnf || !over ? '' : i + 1}</td><td>${flag(e ? codeOf(e.nation) : nations[(r.car + set.tier * 3) % 22])}<b>${esc(name(r.car))}</b></td><td>${swatch(set.tier, r.car)}${teamName(set.tier, r.car >> 1)}</td><td>${gap}</td><td class="${r.best && r.best === fastest ? 'o-fast' : ''}">${r.best ? time(r.best) : ''}</td><td>${r.penalty ? '+' + r.penalty + ' s' : ''}</td></tr>`;
    }).join('');
    const left = race.closes && !over ? Math.max(0, Math.ceil((race.closes - client!.now()) / 1000)) : 0, running = race.entries.filter((e) => !e.time && !e.dnf && !(e.id === id && mine?.time)).map((e) => e.name);
    return `${head(over ? 'Result' : 'Race in progress', `<div class="o-code"><small>Room code</small><b>${room.code}</b></div>`)}<main class="o-results">
      <section class="o-panel o-side"><h3>${esc(tracks[set.track])}, ${set.laps} laps</h3><h2>${!mine ? '' : mine.dnf ? 'Did not finish' : over ? 'P' + place : mine.time ? 'Finished' : 'Racing'}</h2>
        ${over ? '' : `<p>${running.length ? 'Still racing: ' + esc(running.join(', ')) + '.' : 'Working out the result.'}${left ? ' The race closes in ' + left + ' s.' : ''}</p>`}
        ${over ? (host ? button('again', 'Race again', 'o-item o-primary') : '<p>The host can start another race. You stay in the room.</p>') : ''}${button('leave', 'Back to career', 'o-item')}</section>
      <section class="o-panel o-board"><h3>${series[set.tier]}</h3><h2>Classification</h2><div class="o-scroll" tabindex="0"><table><thead><tr><th></th><th>Driver</th><th>Team</th><th>Time</th><th>Best lap</th><th>Penalty</th></tr></thead><tbody>${list}</tbody></table></div></section>
    </main>${foot(hint('Enter', 'Select') + hint('Esc', 'Back to career'))}`;
  }

  // ---------------------------------------------------------------- actions
  async function open(how: Parameters<Client['open']>[0], name: string) {
    if (busy) return;
    busy = name;
    message = '';
    paintPage();
    const next = new Client(who);
    next.onRoom = () => { if (client === next) changed(); };
    next.onPose = (p) => remotes.take(p, link?.clock ?? p.c);
    next.onData = () => link?.wake?.();
    next.onEnd = (why) => { if (client === next) quit(explain(why)); };
    remotes = new Remotes();
    fresh = true;
    const why = await next.open(how);
    busy = '';
    if (leaving) return next.close();
    if (why) { message = explain(why); paintPage(); root.querySelector<HTMLElement>(name === 'join' ? '[data-cell="0"]' : '[data-o="create"]')?.focus(); return; }
    client = next;
    seen = null;
    raced = 0;
    changed();
  }
  function quit(why = '') {
    message = why;
    toast = '';
    client?.close();
    client = null;
    seen = null;
    stopLinger();
    if (link) link.over = true;
    if (!driving) { link = null; paintPage(true); }
  }
  /** Something in the room changed: follow it to the right screen. */
  function changed() {
    const room = client?.room;
    if (!room) return;
    const text = news(seen, room, client!.id);
    if (text) { toast = text; toastEnd = Date.now() + 5000; link?.say(text); }
    seen = structuredClone(room);
    link?.roles();
    const kind = room.set.tier + ',' + room.set.wet;
    if (kind !== shape) { shape = kind; tyre = bestTyre(room.set.tier, room.set.wet); }
    const mine = room.race?.entries.find((e) => e.id === client!.id);
    if (!driving && room.race && raced !== room.race.n && ['load', 'race'].includes(room.phase) && mine && !mine.dnf && !mine.time) { raced = room.race.n; void race(); return; }
    if (room.phase === 'results' || room.phase === 'lobby') { stopLinger(); if (room.phase === 'lobby' && !driving) link = null; }
    paintPage();
  }
  async function race() {
    const own = client!;
    driving = true;
    stopLinger();
    unmount();
    // the race may have started long before this window came back to it
    if (!fresh) remotes = new Remotes();
    fresh = false;
    try {
      const now = (link = new Link(own, c, routes, tyre, remotes)), how = await drive(root, now.h, () => {}, false, now);
      if (how === 'exit') own.close();
      if (how === 'exit' && client === own) { client = null; seen = null; link = null; }
      else if (client && !now.over) { now.sent(now.h); let tick = 0; stopLinger = now.linger(() => { if (++tick % 15 === 0) paintPage(); }); }
    } catch (error) {
      console.error(error);
      own.close();
      client = null; link = null; seen = null;
      message = 'The race could not be loaded. Reload the page and try again.';
    }
    if (!client) link = null;
    driving = false;
    mount();
    changed();
  }
  function step(key: string, by: number) {
    const set = client!.room!.set, turn = <T,>(list: T[], now: T) => list[(list.indexOf(now) + by + list.length) % list.length];
    if (key === 'tier') client!.send({ k: 'set', tier: turn([0, 1, 2, 3, 4], set.tier) });
    if (key === 'track') client!.send({ k: 'set', track: turn(calendars[set.tier], set.track) });
    if (key === 'laps') client!.send({ k: 'set', laps: turn(lapChoices, set.laps) });
    if (key === 'wet') client!.send({ k: 'set', wet: !set.wet });
    if (key === 'fill') client!.send({ k: 'set', fill: !set.fill });
    if (key === 'ai') client!.send({ k: 'set', ai: Math.max(10, Math.min(110, set.ai + by * 10)) });
  }
  function act(id: string, by = 1) {
    const [op, arg] = id.split(':');
    if (op === 'create') void open({ make: true }, 'create');
    if (op === 'join') {
      code = [...root.querySelectorAll<HTMLInputElement>('[data-cell]')].map((x) => x.value || ' ').join('').toUpperCase();
      if (/^[A-Z]{4}$/.test(code)) void open({ code }, 'join');
      else { message = 'Type all four letters of the room code.'; paintPage(); root.querySelectorAll<HTMLElement>('[data-cell]')[Math.max(0, code.search(/[^A-Z]/))]?.focus(); }
    }
    if (!client?.room) return;
    if (op === 'set') step(arg, by);
    if (op === 'car') client.send({ k: 'car', car: Number(arg) });
    if (op === 'tyre') { tyre = Number(arg); paintPage(); }
    if (op === 'ready') client.send({ k: 'ready', on: !client.room.people.find((p) => p.id === client!.id)?.ready });
    if (op === 'start') client.send({ k: 'start' });
    if (op === 'again') client.send({ k: 'again' });
    if (op === 'leave') { const back = client.room.phase !== 'lobby'; quit(); if (back) leave(); }
  }
  function back() {
    if (!client) return leave();
    // the first press only points at the button, so nobody drops out by accident
    const el = root.querySelector<HTMLElement>('[data-o="leave"]');
    if (document.activeElement === el) act('leave'); else el?.focus();
  }

  mount();
  const pulse = setInterval(() => { if (toastEnd && Date.now() > toastEnd) { toastEnd = 0; paintPage(); } }, 500);
  const old = ticket();
  if (old) void open(old, 'rejoin');
  await finished;
  leaving = true;
  clearInterval(pulse);
  stopLinger();
  (client as Client | null)?.close();
  unmount();
}
