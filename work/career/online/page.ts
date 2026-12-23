import '../../../src/career/drive.css';
import '../../../src/career/career.css';
import { online } from '../../../src/career/net';
import * as S from '../../../src/career/state';
const q = new URLSearchParams(location.search);
const c = S.start(q.get('name') ?? 'Test', q.get('nation') ?? 'Brazil', 2, 1);
c.look = { ...c.look, number: Number(q.get('number') ?? 27) };
c.assists.aero = c.assists.energy = true;
const before = JSON.stringify(c), w = window as any;
w.logs = [];
let seen: any;
setInterval(() => { // drives the mandatory stop, and records what is shown
  const g = w.__career; if (!g || g === seen) return; seen = g;
  const { h, net } = g, sent = net.sent.bind(net);
  const log: any = { own: [], far: {}, traffic: [], frames: 0 }; w.logs.push(log);
  const stage = q.get('stage');
  if (stage) { // both cars side by side on the start straight; 'lean' then steers into the other one, by the ordinary controls
    const step = h.step.bind(h), rd = h.road; let straight = 0, placed = false;
    while (straight < 900 && Math.abs(rd.sample(rd.curve, straight)) < 0.002) straight++;
    const T0 = 1.5, V = h.k ? 30 : 14, W = h.car.width, side = stage === 'lean' ? -1 : 1;
    w.stage = { best: straight };
    h.step = (dt: number, input: any) => {
      const a = h.you, c = h.clock;
      if (!placed && c > 0.3) placed = true;
      if (placed && c < T0) { a.s = V * (c - 0.3); a.t = side * (W / 2 + 0.6); a.v = V; a.vt = 0; h.heading = 0; h.lat = 0; h.yawRate = 0; }
      if (placed) { const other = h.field.find((b: any) => h.remote.has(b.id) && !b.done), goal = stage === 'lean' && c > T0 + 1 && c < T0 + 4 ? (other ? other.t : 0) : side * (W / 2 + 0.6);
        const want = Math.max(-2, Math.min(2, (goal - a.t) * 1.5)); const hold = stage === 'lean' && c > T0 + 1 && c < T0 + 4;
        input = { ...input, gas: a.v < V ? 0.8 : 0, stop: a.v > V + 1 ? 0.2 : 0, steer: Math.max(-1, Math.min(1, (want / V - h.heading) * (hold ? 5 : 7) - h.yawRate * 0.4)) }; }
      return step(dt, input);
    };
  }
  net.sent = (x: any) => {
    sent(x); log.frames++;
    if (h.k >= 3 && !h.wet && !h.you.stops && h.you.box < 0 && h.you.s > h.road.L * 0.6) h.you.box = 1;
    if (h.clock < 0 || h.you.done) return;
    const r = (n: number) => Math.round(n * 1000) / 1000, a = h.you;
    log.own.push([r(h.clock), r(a.s), r(a.t), r(a.v), r(h.heading), h.steer ?? 0]); log.L = h.road.L; log.w = h.road.w;
    log.hits = h.hits; log.damage = h.damage; log.penalty = a.penalty; log.delay = net.remotes.delay; log.sent = net.client.sent; log.got = net.client.got; log.ping = net.client.ping; log.car = net.mine; log.host = net.host;
    for (const b of h.field) if (h.remote.has(b.id)) (log.far[net.seat(b.id)] ??= []).push([r(h.clock), r(b.s), r(b.t), r(b.v), r(net.remotes.delay), b.done ? 1 : 0, b.ghost > 0 ? 1 : 0]);
    else if (b !== a && log.frames % 3 === 0) ((log.ai ??= {})[net.seat(b.id)] ??= []).push([r(h.clock), r(b.s), r(b.t), r(b.v)]);
  };
}, 50);
const routes = await (await fetch('./career/routes.json')).json();
w.ready = true;
for (;;) { await online(document.getElementById('app')!, c, routes); w.returned = (w.returned ?? 0) + 1; w.untouched = JSON.stringify(c) === before; document.getElementById('app')!.innerHTML = '<button id="go">Online</button>'; await new Promise((r) => document.getElementById('go')!.addEventListener('click', r)); }
