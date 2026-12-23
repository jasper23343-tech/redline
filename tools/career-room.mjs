import { WebSocketServer } from 'ws';
import { randomBytes, randomInt } from 'node:crypto';
import { networkInterfaces } from 'node:os';

// Career races between friends on one network. Rooms live in memory only: no accounts, no history.
export const VERSION = 1;
/** Cars, highest speed along the lap (m/s) and [length, benchmark lap in seconds] of every circuit. check-room.mjs compares it with the game. */
export const classes = [
  { cars: 10, top: 48, tracks: { 'k1': [1196.7, 49.3], 'k2': [1356.6, 56.6], 'k3': [1231.3, 52.1], 'k4': [1298.2, 50.0] } },
  { cars: 12, top: 88, tracks: { 'it-1972': [4222.9, 99.2], 'it-1951': [4081.8, 94.9], 'it-1922': [5790.2, 112.3], 'it-1953': [4906.0, 107.2], 'it-1914': [5243.2, 111.1] } },
  { cars: 20, top: 105, tracks: { 'au-1953': [5275.3, 96.6], 'bh-2002': [5408.0, 105.4], 'mc-1929': [3325.8, 83.8], 'es-1991': [4654.9, 88.5], 'at-1969': [4323.6, 80.4], 'gb-1948': [5888.1, 106.6], 'be-1925': [7000.3, 121.7], 'hu-1986': [4377.8, 91.6], 'it-1922': [5790.2, 94.8], 'es-2026': [5408.3, 112.2] } },
  { cars: 22, top: 115, tracks: { 'au-1953': [5275.3, 90.0], 'bh-2002': [5408.0, 98.5], 'sa-2021': [6171.2, 99.9], 'mc-1929': [3325.8, 79.4], 'es-1991': [4654.9, 82.6], 'at-1969': [4323.6, 74.9], 'gb-1948': [5888.1, 99.0], 'be-1925': [7000.3, 113.0], 'hu-1986': [4377.8, 86.0], 'it-1922': [5790.2, 87.6], 'es-2026': [5408.3, 105.3], 'az-2016': [5994.2, 110.5], 'qa-2004': [5416.9, 93.9], 'ae-2009': [5277.5, 94.6] } },
  { cars: 22, top: 125, tracks: { 'au-1953': [5275.3, 85.3], 'cn-2004': [5446.4, 95.8], 'jp-1962': [5804.1, 92.2], 'bh-2002': [5408.0, 93.2], 'sa-2021': [6171.2, 94.9], 'us-2022': [5407.4, 90.2], 'ca-1978': [4357.6, 75.5], 'mc-1929': [3325.8, 75.0], 'es-1991': [4654.9, 77.6], 'at-1969': [4323.6, 71.0], 'gb-1948': [5888.1, 93.4], 'be-1925': [7000.3, 107.7], 'hu-1986': [4377.8, 80.9], 'nl-1948': [4256.0, 76.9], 'it-1922': [5790.2, 83.7], 'es-2026': [5408.3, 99.0], 'az-2016': [5994.2, 105.0], 'sg-2008': [4920.8, 95.7], 'us-2012': [5507.7, 98.8], 'mx-1962': [4299.1, 78.8], 'br-1940': [4306.4, 73.6], 'us-2023': [6196.1, 96.8], 'qa-2004': [5416.9, 88.2], 'ae-2009': [5277.5, 89.4] } },
];
const strength = [0, 0.014, 0.023, 0.006, 0.015, 0.025, -0.008, 0.009, 0.032, 0.036, -0.012];
const letters = 'BCDFGHJKLMNPQRSTVWXZ', most = 8, lapChoices = [3, 5, 10];
const timing = { hold: 20000, idle: 1800000, load: 60000, lead: 6500, cap: 60000 };
const quiet = { lobby: 15000, load: 45000, race: 6000, results: 15000 };

const allowed = (req) => (req.headers.origin === 'http://localhost:5189' && req.headers.host === '127.0.0.1:5192') || ['http://', 'https://'].some((s) => req.headers.origin === s + req.headers.host);
const num = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const round = (x, n = 1000) => Math.round(x * n) / n;

export function cleanName(x) {
  const text = typeof x === 'string' ? x.slice(0, 200).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim() : '';
  return [...text].slice(0, 18).join('').trim() || 'Driver';
}
function cleanLook(x) {
  const from = x && typeof x === 'object' ? x : {}, out = {};
  for (const [key, value, top] of [['face', 0, 31], ['skin', 2, 31], ['eyes', 0, 31], ['hair', 1, 31], ['hairColour', 1, 31], ['brows', 1, 31], ['beard', 0, 31], ['headwear', 0, 2], ['helmet', 0, 31], ['visor', 0, 31], ['gloves', 0, 31]])
    out[key] = int(from[key], 0, top) ? from[key] : value;
  out.number = int(from.number, 2, 99) ? from.number : 27;
  out.paint = [0, 1, 2].map((i) => (typeof from.paint?.[i] === 'string' && /^#[0-9a-f]{6}$/i.test(from.paint[i]) ? from.paint[i] : ''));
  return out;
}
const cleanNation = (x) => (typeof x === 'string' && x.length <= 48 && /^[\p{L}\p{M} .,’'()&-]+$/u.test(x) ? x : 'United States');

/** Addresses a friend on the same network can open. Empty when the server only listens to this computer. */
function addresses(httpServer) {
  const at = httpServer.address?.();
  if (!at || typeof at !== 'object' || ['127.0.0.1', '::1'].includes(at.address)) return [];
  const found = [];
  for (const [name, list] of Object.entries(networkInterfaces()))
    for (const a of list ?? [])
      if (a.family === 'IPv4' && !a.internal && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address) && !/vethernet|wsl|virtualbox|vmware|hyper-v|docker|tailscale/i.test(name))
        found.push([/wi-?fi|wlan|ethernet|^en/i.test(name) ? 0 : 1, `http://${a.address}:${at.port}/?career=1`]);
  return found.sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, 3);
}

export function careerRoom({ httpServer }, options = {}) {
  if (!httpServer) return;
  const T = { ...timing, ...options }, silence = { ...quiet, ...options.quiet };
  const server = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const rooms = new Map();
  httpServer.on('upgrade', (req, socket, head) => {
    if (req.url !== '/career-room') return;
    if (!allowed(req) || server.clients.size >= 200) return socket.destroy();
    server.handleUpgrade(req, socket, head, (ws) => server.emit('connection', ws));
  });
  const send = (ws, data, spare = false) => { if (ws?.readyState === 1 && ws.bufferedAmount < (spare ? 32768 : 1048576)) ws.send(typeof data === 'string' ? data : JSON.stringify(data)); };

  // ---------------------------------------------------------------- rooms
  const people = (room) => [...room.people.values()];
  function view(room) {
    const r = room.race;
    return {
      k: 'room', rev: room.rev, code: room.code, host: room.host, phase: room.phase, set: room.set,
      people: people(room).map((p) => ({ id: p.id, name: p.name, nation: p.nation, look: p.look, car: p.car, ready: p.ready, here: !!p.ws, loaded: p.loaded, ping: p.ping })),
      race: r && {
        n: r.n, start: r.start, grid: r.grid, seed: r.seed, rows: r.rows, closes: r.closes,
        entries: r.entries.map((e) => ({ id: e.id, car: e.car, name: e.name, nation: e.nation, look: e.look, time: e.time, penalty: e.penalty, best: e.best, dnf: e.dnf })),
      },
    };
  }
  function changed(room) {
    room.rev++;
    const text = JSON.stringify(view(room));
    for (const p of room.people.values()) send(p.ws, text);
  }
  function freeCar(room, near = 0) {
    const n = classes[room.set.tier].cars, taken = new Set(people(room).map((p) => p.car));
    // an empty team first, then a second seat
    for (let i = 0; i < n; i += 2) { const car = (near + i) % n; if (!taken.has(car) && !taken.has(car ^ 1)) return car; }
    for (let i = 0; i < n; i++) if (!taken.has((near + i) % n)) return (near + i) % n;
    return 0;
  }
  function newHost(room) {
    const now = room.people.get(room.host);
    if (now?.ws) return;
    const next = people(room).find((p) => p.ws && (room.phase !== 'race' || p.loaded)) ?? people(room).find((p) => p.ws);
    if (next) room.host = next.id;
  }
  function drop(room, p) {
    if (!room.people.delete(p.id)) return;
    const e = room.race?.entries.find((x) => x.id === p.id);
    if (e && !e.time && ['load', 'race'].includes(room.phase)) e.dnf = true;
    if (!room.people.size) return void rooms.delete(room.code);
    newHost(room);
    settle(room);
    changed(room);
  }
  function close(room, why) {
    for (const p of room.people.values()) { send(p.ws, { k: 'no', why }); p.ws?.close(1000); }
    room.people.clear();
    rooms.delete(room.code);
  }

  // ---------------------------------------------------------------- race
  const lengthOf = (room) => classes[room.set.tier].tracks[room.set.track];
  function start(room) {
    const spec = classes[room.set.tier], racers = people(room), mix = racers.map((p) => p.car);
    for (let i = mix.length - 1; i > 0; i--) { const j = randomInt(i + 1); [mix[i], mix[j]] = [mix[j], mix[i]]; }
    const seed = randomInt(1, 1e6);
    let grid = mix;
    if (room.set.fill) {
      const ai = Array.from({ length: spec.cars }, (_, i) => i).filter((i) => !mix.includes(i)).map((i) => [strength[i >> 1] + (randomInt(1000) / 1000 - 0.5) * 0.02, i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
      const at = ai.length >> 1;
      grid = [...ai.slice(0, at), ...mix, ...ai.slice(at)];
    }
    room.phase = 'load';
    room.race = {
      n: (room.race?.n ?? 0) + 1, seed, grid, start: 0, since: Date.now(), rows: null, closes: 0, cars: new Map(),
      entries: racers.map((p) => ({ id: p.id, car: p.car, name: p.name, nation: p.nation, look: p.look, time: 0, penalty: 0, best: 0, dnf: false })),
    };
    for (const p of racers) p.loaded = false;
  }
  function settle(room, now = Date.now()) {
    const r = room.race;
    if (!r) return false;
    if (room.phase === 'load') {
      const live = people(room).filter((p) => r.entries.some((e) => e.id === p.id && !e.dnf));
      const late = now - r.since > T.load;
      if (!live.length || !(live.every((p) => p.loaded) || (late && live.some((p) => p.loaded)))) return false;
      r.start = now + T.lead;
      room.phase = 'race';
      if (!room.people.get(room.host)?.loaded) room.host = live.find((p) => p.loaded).id;
      return true;
    }
    if (room.phase !== 'race' || (!r.entries.every((e) => e.time || e.dnf) && !(r.closes && now > r.closes))) return false;
    classify(room, now);
    return true;
  }
  function classify(room, now) {
    const r = room.race, [L, bench] = lengthOf(room), target = L * room.set.laps, clock = Math.max(1, (now - r.start) / 1000);
    const must = room.set.tier >= 3 && !room.set.wet;
    r.rows = r.grid.map((car) => {
      const e = r.entries.find((x) => x.car === car), seen = r.cars.get(car), s = seen?.s ?? 0, slow = seen?.slow;
      if (e?.time) return { car, time: round(e.time + e.penalty), penalty: e.penalty, best: e.best, dnf: false, laps: room.set.laps };
      const dnf = e ? e.dnf : !!((seen?.fast?.[7] ?? 0) & 4), best = slow?.[5] ?? 0;
      const laps = Math.max(0, Math.min(room.set.laps - 1, Math.floor(s / L)));
      if (e || dnf) return { car, time: 0, penalty: slow?.[4] ?? 0, best, dnf, laps, s: round(s, 1) };
      // an opponent still on the road is placed by its pace, as in a career race
      const penalty = Math.max(slow?.[4] ?? 0, 0), done = slow?.[7] ?? 0, left = Math.max(0, target - s);
      const pace = Math.max(L / bench * 0.6, s / clock);
      return { car, time: round((done || clock + left / pace + (must && !slow?.[3] ? 9 : 0)) + penalty), penalty, best, dnf: false, laps: room.set.laps };
    });
    const rank = (x) => (x.dnf ? 2 : x.time ? 0 : 1);
    r.rows.sort((a, b) => rank(a) - rank(b) || (rank(a) ? b.s - a.s : a.time - b.time));
    room.phase = 'results';
    for (const p of room.people.values()) p.ready = false;
  }
  /** Relay the cars this player may move: their own, and the opponents when they are the host. */
  function pose(room, p, m) {
    const r = room.race, now = Date.now();
    if (room.phase !== 'race' || !num(m.c, 0, 1e5) || !Array.isArray(m.f) || m.f.length > 22) return;
    const clock = (now - r.start) / 1000, spec = classes[room.set.tier], target = lengthOf(room)[0] * room.set.laps;
    if (m.c > clock + 0.3 || m.c < clock - 10) return;
    const mine = r.entries.find((e) => e.id === p.id), taken = new Set(r.entries.map((e) => e.car));
    const may = (car) => r.grid.includes(car) && (car === mine?.car ? !mine.dnf : p.id === room.host && !taken.has(car));
    const fast = [], slow = [];
    for (const f of m.f) {
      if (!Array.isArray(f) || f.length !== 8 || !int(f[0], 0, 21) || !may(f[0])) continue;
      if (!num(f[1], -400, target + 400) || !num(f[2], -80, 80) || !num(f[3], 0, 140) || !num(f[4], -1e3, 1e3) || !num(f[5], -1, 1) || !num(f[6], -1, 1) || !int(f[7], 0, 511)) continue;
      const seen = r.cars.get(f[0]) ?? { s: 0, clock: 0, fast: null, slow: null };
      const gone = m.c - seen.clock;
      if (gone < 0 || f[1] - seen.s > spec.top * gone + 4 || (seen.fast && f[1] < seen.s - 30)) continue;
      const row = [f[0], ...f.slice(1, 7).map((x) => round(x)), f[7]];
      r.cars.set(f[0], { ...seen, s: f[1], clock: m.c, fast: row });
      fast.push(row);
    }
    if (Array.isArray(m.g)) for (const g of m.g.slice(0, 22)) {
      if (!Array.isArray(g) || g.length !== 9 || !int(g[0], 0, 21) || !may(g[0]) || !r.cars.has(g[0])) continue;
      if (!int(g[1], 0, 4) || !num(g[2], 0, 100) || !int(g[3], 0, 60) || !int(g[4], 0, 600) || !num(g[5], 0, 1e4) || !num(g[6], 0, 1e5) || !num(g[7], 0, m.c + 0.3) || !num(g[8], 0, 100)) continue;
      const seen = r.cars.get(g[0]), row = g.map((x) => round(x));
      if (row[5] < lengthOf(room)[1] * 0.85) row[5] = 0;
      if (row[7] && !believable(room, seen, row[7])) row[7] = 0;
      seen.slow = row;
      slow.push(row);
    }
    if (!fast.length) return;
    const text = JSON.stringify(slow.length ? { k: 'p', c: round(m.c), f: fast, g: slow } : { k: 'p', c: round(m.c), f: fast });
    for (const q of room.people.values()) if (q !== p) send(q.ws, text, true);
  }
  /** Could this car have crossed the finish line at `time`? */
  function believable(room, seen, time) {
    const [L, bench] = lengthOf(room), { laps, tier } = room.set;
    return !!seen && time >= bench * 0.85 * laps && time - seen.clock < 2 && seen.s + classes[tier].top * (Math.max(0, time - seen.clock) + 0.25) >= L * laps;
  }
  function finish(room, p, m) {
    const r = room.race, e = r?.entries.find((x) => x.id === p.id);
    if (room.phase !== 'race' || !e || e.time || e.dnf) return;
    if (m.dnf === true) { e.dnf = true; settle(room); return changed(room); }
    const clock = (Date.now() - r.start) / 1000, seen = r.cars.get(e.car);
    if (!num(m.time, 1, clock + 0.3) || !believable(room, seen, m.time)) return send(p.ws, { k: 'no', why: 'finish' });
    e.time = round(m.time);
    e.penalty = int(m.penalty, 0, 600) ? m.penalty : 0;
    if (room.set.tier >= 3 && !room.set.wet && !seen.slow?.[3]) e.penalty = Math.max(25, e.penalty);
    e.best = num(m.best, lengthOf(room)[1] * 0.85, m.time) ? round(m.best) : 0;
    r.closes ||= Date.now() + Math.max(T.cap, lengthOf(room)[1] * 1300);
    settle(room);
    changed(room);
  }

  // ---------------------------------------------------------------- people
  function enter(ws, m, me) {
    if (m.v !== VERSION) return send(ws, { k: 'no', why: 'version' });
    let room, p;
    if (m.make === true) {
      if (rooms.size >= 50) return send(ws, { k: 'no', why: 'busy' });
      let code;
      do code = Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join(''); while (rooms.has(code));
      room = { code, host: 0, rev: 0, next: 1, phase: 'lobby', people: new Map(), race: null, used: Date.now(), set: { tier: 0, track: 'k1', laps: 3, wet: false, ai: 60, fill: true } };
      rooms.set(code, room);
    } else {
      room = typeof m.code === 'string' && m.code.length === 4 ? rooms.get(m.code.toUpperCase()) : undefined;
      if (typeof m.token === 'string') {
        p = room && people(room).find((x) => x.token === m.token);
        if (!p) return send(ws, { k: 'no', why: 'gone' });
        const old = p.ws;
        p.ws = ws;
        if (old && old !== ws) old.close(4001, 'replaced');
        clearTimeout(p.timer);
        p.loaded = false;
      } else {
        if (!room) { if (++me.wrong > 9) ws.close(1008, 'Too many tries'); return send(ws, { k: 'no', why: 'code' }); }
        if (room.people.size >= most) return send(ws, { k: 'no', why: 'full' });
        if (room.phase !== 'lobby') return send(ws, { k: 'no', why: 'racing' });
      }
    }
    if (!p) {
      p = { id: room.next++, token: randomBytes(12).toString('hex'), ws, name: cleanName(m.name), nation: cleanNation(m.nation), look: cleanLook(m.look), car: freeCar(room), ready: false, loaded: false, ping: 0, timer: 0 };
      room.people.set(p.id, p);
      if (!room.host) room.host = p.id;
    }
    me.room = room; me.p = p;
    newHost(room);
    const r = room.race, live = room.phase === 'race' ? r : null;
    send(ws, { k: 'hi', v: VERSION, id: p.id, token: p.token, code: room.code, addresses: addresses(httpServer), now: Date.now() });
    if (live) for (const [, a] of live.cars) if (a.fast) send(ws, { k: 'p', old: true, c: a.clock, f: [a.fast], g: a.slow ? [a.slow] : undefined });
    changed(room);
  }
  function settings(room, m) {
    const s = room.set, before = JSON.stringify(s);
    if (int(m.tier, 0, 4) && m.tier !== s.tier) {
      s.tier = m.tier;
      s.track = Object.keys(classes[s.tier].tracks)[0];
      const all = people(room), kept = new Set();
      for (const p of all) if (p.car < classes[s.tier].cars) kept.add(p.car); else p.car = -9;
      for (const p of all) if (p.car < 0) p.car = freeCar(room);
    }
    if (typeof m.track === 'string' && Object.hasOwn(classes[s.tier].tracks, m.track)) s.track = m.track;
    if (lapChoices.includes(m.laps)) s.laps = m.laps;
    if (typeof m.wet === 'boolean') s.wet = m.wet;
    if (int(m.ai, 0, 110)) s.ai = m.ai;
    if (typeof m.fill === 'boolean') s.fill = m.fill;
    if (before === JSON.stringify(s)) return;
    for (const p of room.people.values()) p.ready = false;
    changed(room);
  }

  server.on('connection', (ws) => {
    const me = { room: null, p: null, wrong: 0, seen: Date.now() };
    ws.me = me;
    let budget = 60, at = Date.now(), over = 0;
    ws.on('error', () => {});
    ws.on('close', () => {
      const { room, p } = me;
      if (!room || !p || p.ws !== ws) return;
      p.ws = null;
      p.ready = false;
      p.timer = setTimeout(() => drop(room, p), T.hold);
      newHost(room);
      changed(room);
    });
    ws.on('message', (raw, binary) => {
      const now = Date.now();
      budget = Math.min(60, budget + ((now - at) / 1000) * 40);
      at = now;
      if (budget < 1) { if (++over > 400) ws.close(1008, 'Too many messages'); return; }
      budget--;
      if (binary) return;
      let m;
      try { m = JSON.parse(raw.toString()); } catch { return; }
      if (!m || typeof m !== 'object' || Array.isArray(m)) return;
      me.seen = now;
      const { room, p } = me;
      if (!room) { if (m.k === 'hello') enter(ws, m, me); return; }
      if (p.ws !== ws || !rooms.has(room.code)) return;
      const host = room.host === p.id, lobby = room.phase === 'lobby';
      if (m.k !== 'ping') room.used = now;
      switch (m.k) {
        case 'ping':
          if (num(m.ms, 0, 1e4)) p.ping = Math.round(m.ms);
          if (num(m.t, 0, 1e15)) send(ws, { k: 'pong', t: m.t, now, pings: people(room).map((q) => [q.id, q.ping]) });
          if (m.rev !== room.rev) send(ws, view(room));
          break;
        case 'p': pose(room, p, m); break;
        case 'set': if (host && lobby) settings(room, m); break;
        case 'car':
          if (lobby && !p.ready && int(m.car, 0, classes[room.set.tier].cars - 1) && !people(room).some((q) => q.car === m.car)) { p.car = m.car; changed(room); }
          break;
        case 'ready': if (lobby && typeof m.on === 'boolean' && p.ready !== m.on) { p.ready = m.on; changed(room); } break;
        case 'start':
          if (!host || !lobby || room.people.size < 2 || people(room).some((q) => !q.ws || (q !== p && !q.ready))) break;
          start(room);
          changed(room);
          break;
        case 'loaded': if (m.n === room.race?.n && !p.loaded && ['load', 'race'].includes(room.phase)) { p.loaded = true; settle(room); newHost(room); changed(room); } break;
        case 'finish': if (m.n === room.race?.n) finish(room, p, m); break;
        case 'again':
          if (!host || room.phase !== 'results') break;
          room.phase = 'lobby';
          for (const q of room.people.values()) q.ready = q.loaded = false;
          changed(room);
          break;
        case 'leave': clearTimeout(p.timer); me.room = me.p = null; p.ws = null; drop(room, p); break;
      }
    });
  });
  const watch = setInterval(() => {
    const now = Date.now();
    for (const ws of server.clients) if (now - ws.me.seen > (silence[ws.me.room?.phase] ?? 15000)) ws.terminate();
    for (const room of [...rooms.values()]) {
      if (now - room.used > T.idle) close(room, 'idle');
      else if (settle(room, now)) changed(room);
    }
  }, Math.min(1000, T.tick ?? 1000));
  watch.unref();
  httpServer.on('close', () => { clearInterval(watch); for (const room of rooms.values()) for (const p of room.people.values()) clearTimeout(p.timer); for (const ws of server.clients) ws.terminate(); });
  return { rooms };
}
