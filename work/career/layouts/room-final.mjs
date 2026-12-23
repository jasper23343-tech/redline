// Career room server: node tools/check-room.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { WebSocket } from 'ws';
import { VERSION, careerRoom, classes, cleanName } from '../../../tools/career-room.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function serve(options) {
  const http = createServer((_, res) => res.end());
  const { rooms } = careerRoom({ httpServer: http }, options);
  await new Promise((r) => http.listen(0, '127.0.0.1', r));
  const port = http.address().port;
  const join = async (hello, origin = `http://127.0.0.1:${port}`) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/career-room`, { origin }), box = [];
    const p = { ws, box, room: null, closed: 0, send: (m) => ws.send(typeof m === 'string' || Buffer.isBuffer(m) ? m : JSON.stringify(m)) };
    ws.on('message', (raw) => { const m = JSON.parse(raw); box.push(m); if (m.k === 'room') p.room = m; if (m.k === 'hi') p.hi = m; if (m.k === 'no') p.no = m.why; });
    ws.on('close', (code) => { p.closed = code || 1; });
    ws.on('error', () => { p.closed ||= 1; });
    p.until = async (test, what = String(test), ms = 3000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(8)) if (test(p)) return p; assert.fail('waited for ' + what + ', phase ' + p.room?.phase); };
    await p.until(() => ws.readyState === 1 || p.closed, 'a connection');
    if (hello && !p.closed) { p.send({ k: 'hello', v: VERSION, name: 'Ana', nation: 'Brazil', look: {}, ...hello }); await p.until(() => p.room || p.no || p.closed, 'an answer'); }
    return p;
  };
  return { rooms, join, port, end: () => http.close() };
}
const test = async (name, run) => { const t = Date.now(); await run(); console.log('ok   ' + name + ' (' + (Date.now() - t) + ' ms)'); };
const s = await serve({ hold: 700, tick: 50, lead: 100, load: 60000, cap: 60000 });
const { join, rooms } = s;
const car = (p) => p.room.people.find((x) => x.id === p.hi.id).car;
const pose = (p, c, dist, extra = {}) => p.send({ k: 'p', c, f: [[extra.car ?? car(p), dist, 0, 20, 0, 0, 1, extra.flags ?? 0]], g: extra.g });
/** Room with two or more players in a running race. The clock can be moved, so a race takes no time. */
async function race(n = 2, set = {}) {
  const host = await join({ make: true, name: 'Host' }), all = [host];
  while (all.length < n) all.push(await join({ code: host.hi.code, name: 'P' + (all.length + 1) }));
  if (Object.keys(set).length) { host.send({ k: 'set', ...set }); await wait(30); }
  for (const p of all.slice(1)) p.send({ k: 'ready', on: true });
  await host.until((p) => p.room.people.filter((x) => x.ready).length === n - 1);
  host.send({ k: 'start' });
  for (const p of all) { await p.until((q) => q.room.phase === 'load'); p.send({ k: 'loaded', n: p.room.race.n }); }
  for (const p of all) await p.until((q) => q.room.phase === 'race');
  const room = rooms.get(host.hi.code), jump = (sec) => { room.race.start = Date.now() - sec * 1000; };
  return { host, all, room, jump };
}
const quit = async (all) => { for (const p of all) if (!p.closed) p.send({ k: 'leave' }); await wait(20); for (const p of all) p.ws.close(); };

const game = await (async () => {
  const { rolldown } = await import('rolldown');
  await mkdir('work/career/run', { recursive: true });
  const out = path.resolve('work/career/run/check-room-' + process.pid + '.mjs'), entry = 'virtual:room';
  const bundle = await rolldown({
    input: entry, platform: 'node', external: ['three'], logLevel: 'silent',
    plugins: [{ name: 'room', resolveId: (id) => (id === entry ? id : null), load: (id) => (id === entry ? `export * as S from ${JSON.stringify(path.resolve('src/career/state.ts'))}; export { Road } from ${JSON.stringify(path.resolve('src/career/road.ts'))}; export { VERSION } from ${JSON.stringify(path.resolve('src/career/net/client.ts'))}; export { Heat } from ${JSON.stringify(path.resolve('src/career/sim.ts'))}; export { Track } from ${JSON.stringify(path.resolve('src/career/net/remote.ts'))};` : null) }],
  });
  await bundle.write({ file: out, format: 'es', codeSplitting: false });
  await bundle.close();
  return import(pathToFileURL(out).href).finally(() => rm(out, { force: true }));
})();
const routes = JSON.parse(readFileSync('public/career/routes.json', 'utf8'));
await test('tables match the game', async () => {
  const { S, Road, VERSION: client } = game;
  assert.equal(client, VERSION, 'client and server version');
  classes.forEach((k, tier) => {
    assert.deepEqual(Object.keys(k.tracks), (tier === 1 ? ['it-1972', 'it-1951', 'it-1922', 'it-1953', 'it-1914'] : S.calendars[tier]));
    assert.equal(k.cars, S.count({ tier }));
    for (const [id, [length]] of Object.entries(k.tracks)) if (tier < 2) assert(Math.abs(new Road(id, routes).L / length - 1) < 0.02, id + ' length');
      else assert(Math.abs(routes[id].length / length - 1) < 0.02, id + ' length');
  });
});
await test('create and join', async () => {
  const a = await join({ make: true, name: '  Ana\u202e <b>Lopez</b> de la Cruz ' }), b = await join({ code: a.hi.code.toLowerCase(), name: '' });
  assert.match(a.hi.code, /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/);
  assert.equal(b.room.people.length, 2);
  assert.equal([...b.room.people[0].name].length <= 18 && b.room.people[0].name.startsWith('Ana <b>Lopez'), true, 'name is cut and cleaned');
  assert.equal(b.room.people[1].name, 'Driver');
  assert.notEqual(car(a), car(b));
  assert(!JSON.stringify(b.box).includes(a.hi.token), 'nobody sees another token');
  b.send({ k: 'car', car: car(a) }); b.send({ k: 'car', car: 99 }); b.send({ k: 'set', laps: 10 }); b.send({ k: 'start' });
  await wait(60);
  assert(car(b) !== car(a) && car(b) < 10 && b.room.set.laps === 3 && b.room.phase === 'lobby', 'guests cannot take a car, change settings or start');
  b.send({ k: 'car', car: 9 }); await b.until((p) => car(p) === 9);
  a.send({ k: 'set', tier: 4, laps: 5, wet: true, ai: 999, track: 'k1' }); await b.until((p) => p.room.set.tier === 4);
  assert(b.room.set.laps === 5 && b.room.set.wet && b.room.set.ai === 60 && b.room.set.track === 'au-1953');
  a.send({ k: 'start' }); await wait(40);
  assert.equal(a.room.phase, 'lobby', 'no start before everyone is ready');
  a.send({ k: 'ping', t: 5, rev: a.room.rev }); await a.until((p) => p.box.some((m) => m.k === 'pong' && m.t === 5));
  await quit([a, b]);
  assert.equal(rooms.size, 0, 'an empty room is deleted');
});
await test('full room, wrong code, other version, other origin', async () => {
  const a = await join({ make: true }), all = [a];
  while (all.length < 8) all.push(await join({ code: a.hi.code }));
  assert.equal(new Set(a.room.people.map((p) => p.car)).size, 8);
  assert.equal((await join({ code: a.hi.code })).no, 'full');
  const lost = await join({ code: 'AAAA' });
  assert.equal(lost.no, 'code');
  for (let i = 0; i < 12; i++) lost.send({ k: 'hello', v: VERSION, code: 'AAAA' });
  await lost.until((p) => p.closed, 'guessing to be stopped');
  assert.equal((await join({ make: true, v: 0 })).no, 'version');
  assert((await join({ make: true }, 'http://evil.example')).closed);
  await quit(all);
});
await test('bad, oversize and too many messages', async () => {
  const a = await join({ make: true }), b = await join({ code: a.hi.code });
  for (const m of ['', 'x', '[]', 'null', '7', '{"k":{}}', '{"k":"__proto__"}', '{"k":"set","tier":"4"}', '{"k":"set","track":"constructor"}', '{"k":"car","car":1.5}', '{"k":"p","c":1,"f":[[0,1,2]]}', '{"k":"finish"}', '{"k":"ready","on":"yes"}', Buffer.from([0, 1, 255])]) a.send(m);
  await wait(60);
  assert(!a.closed && a.room.phase === 'lobby' && a.room.set.tier === 0 && a.room.set.track === 'k1');
  const odd = await join({ code: a.hi.code, name: { a: 1 }, nation: '<img src=x>', look: { face: 1e9, number: -4, paint: ['red', '#12ab34', 7] } });
  const p = odd.room.people.at(-1);
  assert.deepEqual([p.name, p.nation, p.look.face, p.look.number, p.look.paint], ['Driver', 'United States', 0, 27, ['', '#12ab34', '']]);
  odd.send('"' + 'x'.repeat(5000) + '"'); await odd.until((q) => q.closed, 'the oversize message to close the connection');
  assert.equal(odd.closed, 1009);
  const before = b.box.length;
  for (let i = 0; i < 300; i++) a.send({ k: 'ready', on: i % 2 === 0 });
  await wait(120);
  assert(b.box.length - before < 90, 'rate limit, got ' + (b.box.length - before));
  for (let i = 0; i < 400; i++) a.send({ k: 'ping', t: 1 });
  await a.until((q) => q.closed, 'the flood to be cut off');
  await quit([b]);
});
await test('race: positions, plausibility and results order', async () => {
  const { host, all, room, jump } = await race(3), [, b, c] = all, L = classes[0].tracks.k1[0];
  assert.equal(host.room.race.grid.length, 10);
  assert.equal(new Set(host.room.race.grid).size, 10);
  const late = await join({ code: host.hi.code }); assert.equal(late.no, 'racing');
  const ai = host.room.race.grid.find((x) => !all.some((p) => car(p) === x)), heard = (p) => p.box.filter((m) => m.k === 'p');
  jump(10); pose(b, 9.9, 180); await host.until((p) => heard(p).length === 1);
  pose(b, 9.95, 900); pose(b, 30, 200); pose(b, 9.96, 190, { car: car(c) }); pose(b, 9.97, 190, { car: ai }); await wait(50);
  assert.equal(heard(host).length, 1, 'no teleport, no future, no other cars');
  pose(host, 9.98, 100, { car: ai, g: [[ai, 0, 90, 0, 5, 0, 0, 0, 0]] }); await b.until((p) => heard(p).length === 1);
  assert.equal(heard(b)[0].g[0][4], 5);
  const finish = (p, time, more = {}) => p.send({ k: 'finish', n: p.room.race.n, time, penalty: 0, best: 40, ...more });
  finish(b, 9.9); await b.until((p) => p.no === 'finish'); b.no = '';
  jump(130); finish(b, 129); await b.until((p) => p.no === 'finish', 'a finish without the distance to be refused'); b.no = '';
  for (const p of all) pose(p, 129, 3 * L - 1);
  pose(host, 129.1, 3 * L - 60, { car: ai, g: [[ai, 0, 50, 0, 0, 41, 80, 0, 0]] });
  await wait(30);
  finish(b, 60); await b.until((p) => p.no === 'finish', 'an early time to be refused'); b.no = '';
  finish(b, 129.2, { penalty: 5 }); finish(c, 129.5); finish(c, 129.1);
  await host.until((p) => p.room.race.entries.filter((e) => e.time).length === 2);
  assert.equal(host.room.phase, 'race');
  finish(host, 129.9, { best: 3 });
  await b.until((p) => p.room.phase === 'results');
  const rows = b.room.race.rows, order = rows.map((r) => r.car);
  assert.equal(rows.length, 10);
  assert.deepEqual(order.filter((x) => all.some((p) => car(p) === x)), [car(c), car(host), car(b)], 'a penalty counts');
  assert.equal(rows.find((r) => r.car === car(host)).best, 0, 'an impossible best lap is dropped');
  assert(rows.find((r) => r.car === ai).time > 129 && rows.find((r) => r.car === ai).time < 140, 'opponents are placed by pace');
  assert.deepEqual(rows.map((r) => r.time), rows.map((r) => r.time).sort((x, y) => x - y));
  for (const p of all) { await p.until((q) => q.room.phase === 'results'); assert.deepEqual(p.room.race.rows, rows); }
  host.send({ k: 'again' }); await c.until((p) => p.room.phase === 'lobby' && p.room.people.every((x) => !x.ready));
  assert.equal(room.phase, 'lobby');
  await quit(all);
});
await test('mandatory stop, closing time, retirement', async () => {
  const { host, all, jump, room } = await race(2, { tier: 4, laps: 3 }), [, b] = all, L = classes[4].tracks['au-1953'][0];
  jump(300); pose(host, 299, 3 * L - 1); pose(b, 299, 2 * L); await wait(30);
  host.send({ k: 'finish', n: 1, time: 299.1, penalty: 0, best: 88 });
  await b.until((p) => p.room.race.closes);
  assert.equal(b.room.race.entries.find((e) => e.id === host.hi.id).penalty, 25, 'no stop, 25 seconds');
  room.race.closes = Date.now() - 1; await b.until((p) => p.room.phase === 'results');
  assert.equal(b.room.race.rows.find((r) => r.car === car(b)).laps, 2);
  assert.equal(b.room.race.rows.at(-1).car, car(b), 'a car still running is behind those that finished');
  await quit(all);
  const two = await race(2);
  two.all[1].send({ k: 'finish', n: 1, dnf: true }); await two.host.until((p) => p.room.race.entries.some((e) => e.dnf));
  two.host.send({ k: 'finish', n: 1, dnf: true }); await two.host.until((p) => p.room.phase === 'results');
  await quit(two.all);
});
await test('host leaves, player drops and rejoins', async () => {
  const { host, all, jump } = await race(3), [, b, c] = all;
  const ai = host.room.race.grid.find((x) => !all.some((p) => car(p) === x));
  jump(20); pose(c, 19, 300, { g: [[car(c), 1, 77, 1, 5, 0, 0, 0, 12]] }); await b.until((p) => p.box.some((m) => m.k === 'p'));
  host.send({ k: 'leave' }); await b.until((p) => p.room.people.length === 2);
  assert.equal(b.room.host, b.hi.id);
  assert.equal(b.room.race.entries.find((e) => e.id === host.hi.id).dnf, true);
  pose(b, 19.5, 200, { car: ai }); await c.until((p) => p.box.some((m) => m.k === 'p' && m.f[0][0] === ai), 'the new host to move the opponents');
  c.ws.terminate(); await b.until((p) => p.room.people.some((x) => !x.here));
  assert.equal((await join({ code: c.hi.code, token: 'nonsense' })).no, 'gone');
  const back = await join({ code: c.hi.code, token: c.hi.token });
  assert.equal(back.hi.id, c.hi.id);
  const mine = back.box.find((m) => m.k === 'p' && m.f[0][0] === car(back));
  assert(mine.old && mine.f[0][1] === 300 && mine.g[0][2] === 77 && mine.g[0][8] === 12, 'the car is where it was');
  await wait(900); assert.equal(back.room.race.entries.find((e) => e.id === back.hi.id).dnf, false, 'the seat is kept');
  back.ws.terminate(); await b.until((p) => p.room.race.entries.find((e) => e.id === back.hi.id).dnf, 'a player who stays away to retire');
  assert.equal((await join({ code: c.hi.code, token: c.hi.token })).no, 'gone');
  await quit([b]);
  assert.equal(rooms.size, 0);
});
await test('contact with a remote car is soft and never pushes off the road', async () => {
  const { S, Road, Heat } = game, notes = [];
  for (const tier of [0, 4]) {
    const c = S.start('Test', 'India', 0, 1); Object.assign(c, { tier, seed: 5 }); c.assists.steer = false;
    const road = new Road(S.venue(c), routes);
    const runs = tier ? 120 : 400;
    let felt = 0, most = 0, slowed = 0;
    for (let i = 0; i < runs; i++) {
      const rnd = (k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
      const h = new Heat(c, road, 'race', { grid: [0, 1], laps: 3, wet: false, remote: new Set([1]) }), solo = new Heat(c, road, 'race', { grid: [0, 1], laps: 3, wet: false, remote: new Set([1]) });
      const v = 8 + rnd(1) * (tier ? 60 : 20), edge = road.w - h.car.width / 2;
      for (const x of [h, solo]) { x.clock = 10; Object.assign(x.you, { s: 60, t: (rnd(2) * 2 - 1) * edge, v }); x.field[1].s = -300; }
      const a = h.you, b = h.field[1], away = { s: a.s + (rnd(3) * 2 - 1) * h.car.length, t: a.t + (rnd(4) * 2 - 1) * h.car.width, v: Math.max(0, v + (rnd(5) * 2 - 1) * 40), vt: (rnd(6) * 2 - 1) * 12 };
      h.feed = () => { away.s += away.v / 120; Object.assign(b, away); };
      const hits = h.hits + h.you.cool, was = Math.abs(a.t);
      for (let j = 0; j < 60; j++) { h.step(1 / 120, { gas: 0.5, stop: 0, steer: 0 }); solo.step(1 / 120, { gas: 0.5, stop: 0, steer: 0 }); }
      const y = solo.you;
      if (h.hits + a.cool > hits) felt++;
      most = Math.max(most, Math.abs(a.t - y.t));
      if (a.v < y.v - 1) slowed++;
      assert(a.v <= y.v + 2.5, 'pushed forward by ' + (a.v - y.v));
      assert(Math.abs(h.heading - solo.heading) < 0.12, 'turned by ' + (h.heading - solo.heading));
      assert(Math.abs(a.t) <= Math.max(edge, Math.abs(y.t), was) + 0.75, `pushed off the road: ${a.t} from ${was}, alone ${y.t}`);
      assert(!a.dnf && h.damage <= 13);
    }
    assert(felt > runs / 4 && slowed > runs / 20, 'contact is felt');
    notes.push(`${tier ? 'F1' : 'kart'}: ${felt} of ${runs} felt, moved ${most.toFixed(2)} m sideways at most in half a second`);
  }
  console.log('     ' + notes.join('; '));
});
s.end();
await test('silent and idle rooms', async () => {
  const q = await serve({ hold: 100, tick: 30, idle: 400, quiet: { lobby: 150 } });
  const a = await q.join({ make: true }); await a.until((p) => p.closed, 'the silent player to be dropped');
  await wait(200); assert.equal(q.rooms.size, 0);
  const b = await q.join({ make: true }), alive = setInterval(() => b.ws.readyState === 1 && b.send({ k: 'ping', t: 1 }), 40);
  await b.until((p) => p.no === 'idle'); clearInterval(alive); assert.equal(q.rooms.size, 0);
  q.end();
});
assert.equal([...cleanName('😀'.repeat(30))].length, 18);
console.log('room server checks passed');
process.exit(0);
