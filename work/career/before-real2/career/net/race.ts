import type { Net } from '../drive';
import { Heat, Road } from '../sim';
import type { Routes } from '../session';
import { calendars, start, type Career, type Guest } from '../state';
import type { Client, Room } from './client';
import { RATE, Remotes, pack, packSlow } from './remote';

const idle = { gas: 0, stop: 0, steer: 0 };
/** The player always sits in the first car of a team, so for a second seat the two cars swap numbers on this computer. */
export const seatMap = (mine: number) => (car: number) => (mine % 2 && car >> 1 === mine >> 1 ? car ^ 1 : car);

/** What changed in the room since the last message, in words. */
export function news(old: Room | null, now: Room, id: number) {
  if (!old || old.code !== now.code) return '';
  const out: string[] = [];
  for (const p of old.people) {
    const q = now.people.find((x) => x.id === p.id);
    if (p.id === id) continue;
    if (!q) out.push(p.name + (p.here ? ' left' : ' did not come back'));
    else if (p.here && !q.here) out.push(p.name + ' lost the connection');
    else if (!p.here && q.here) out.push(p.name + ' is back');
  }
  if (old.phase === 'lobby') for (const p of now.people) if (!old.people.some((x) => x.id === p.id)) out.push(p.name + ' joined');
  if (old.host !== now.host) out.push(now.host === id ? 'You are now the host' : (now.people.find((p) => p.id === now.host)?.name ?? 'Another player') + ' is now the host');
  return out.join('. ');
}

/** A career that exists only for this race. The player's own career stays as it is. */
function borrowed(own: Career, room: Room, id: number, tyre: number) {
  const race = room.race!, set = room.set, me = race.entries.find((e) => e.id === id)!, seat = seatMap(me.car);
  const c = start(me.name, me.nation, me.car >> 1, 1);
  const seats = c.seats.map((_, i) => (i + set.tier * 3) % 22), guests: Record<number, Guest> = {};
  for (const e of race.entries) if (e !== me) guests[seat(e.car)] = { name: e.name, nation: e.nation, look: e.look };
  Object.assign(c, {
    tier: set.tier, round: calendars[set.tier].indexOf(set.track), seed: race.seed, ai: set.ai, look: me.look, guests, tyre, grid: 1, active: true,
    seats: seats.map((_, i) => seats[seat(i)]), assists: { ...own.assists, flashbacks: 0 },
  });
  c.rival.id = -1;
  return c;
}

/** One race: the simulation on this computer, and the traffic that ties it to the others. */
export class Link implements Net {
  h: Heat;
  wake?: () => void;
  over = false;
  /** what the player sees over the race */
  message = '';
  private until = 0;
  private n: number;
  private begun = false;
  private last = -1;
  private count = 0;
  private told = 0;
  private mine: number;
  private seat: (car: number) => number;
  private hidden = new Set<number>();
  private solid = new Map<number, number>();
  private room = new Map<number, { s: number; t: number }>();

  constructor(private client: Client, own: Career, routes: Routes, tyre: number, private remotes: Remotes) {
    const room = client.room!, race = room.race!;
    this.n = race.n;
    this.mine = race.entries.find((e) => e.id === client.id)!.car;
    this.seat = seatMap(this.mine);
    const c = borrowed(own, room, client.id, tyre);
    const remote = new Set(race.grid.map(this.seat).filter((id) => id !== c.team * 2));
    this.h = new Heat(c, new Road(room.set.track, routes), 'race', { grid: race.grid.map(this.seat), laps: room.set.laps, wet: room.set.wet, remote });
    this.h.feed = (clock) => this.feed(clock);
    this.roles();
  }
  get race() { return this.client.room?.race; }
  get host() { return this.client.room?.host === this.client.id; }
  get entry() { return this.race?.entries.find((e) => e.id === this.client.id); }
  /** Seconds since the lights went out, or undefined while cars are still loading. */
  get clock() { const at = this.race?.start; return at ? (this.client.now() - at) / 1000 : undefined; }

  /** The room changed: opponents belong to the host, and the race may be over. */
  roles() {
    const room = this.client.room, race = room?.race;
    if (!room || race?.n !== this.n || !['load', 'race'].includes(room.phase)) { this.over = true; return; }
    const people = new Set(race.entries.map((e) => this.seat(e.car)));
    for (const r of this.h.field) {
      if (people.has(r.id)) continue;
      if (this.host && this.h.remote.has(r.id)) {
        if (this.hidden.delete(r.id)) r.done = false;
        this.h.adopt(r.id);
      } else if (!this.host) this.h.remote.add(r.id);
    }
  }
  say(text: string) { if (text) { this.message = text; this.until = Date.now() + 5000; } }
  note() {
    if (this.client.away) return 'Connection lost. Reconnecting';
    const room = this.client.room;
    if (room?.phase === 'load') {
      const names = room.people.filter((p) => !p.loaded && p.id !== this.client.id).map((p) => p.name);
      return names.length ? 'Waiting for ' + names.join(', ') : 'Get ready';
    }
    return Date.now() < this.until ? this.message : '';
  }
  ready() { this.client.send({ k: 'loaded', n: this.n }); }

  step(h: Heat) {
    // the seat has to be reported again after a reconnect while the scenery was loading
    const me = this.client.room?.people.find((p) => p.id === this.client.id), now = Date.now();
    if (me && !me.loaded && now - this.told > 1500) { this.told = now; this.ready(); }
    const clock = this.clock;
    if (clock === undefined) return 0;
    if (!this.begun) { this.begun = true; this.arrive(clock); }
    return Math.max(0, Math.min(2, clock - h.clock - h.lead));
  }
  /** Take the car back where it was, after a reload or a long loading screen. */
  private arrive(clock: number) {
    const h = this.h, a = h.you, seen = this.remotes.tracks.get(this.mine), at = seen?.latest?.f, g = seen?.slow;
    if (at) {
      a.s = at[1]; a.v = 0; a.t = h.road.sample(h.road.line, a.s); a.cool = 2;
      if (g) { a.tyre = g[1]; a.life = g[2]; a.stops = g[3]; a.penalty = g[4]; a.best = g[5]; a.last = g[6]; h.damage = g[8]; if (g[7]) { a.done = true; a.time = g[7]; } }
    } else if (clock < 3 || this.host) return;
    // opponents this computer drives go on from their last known place too
    for (const r of h.field) if (r !== a && !h.remote.has(r.id)) { const p = this.remotes.tracks.get(this.seat(r.id)); if (p?.latest) { h.follow(r, strip(p.at(clock, 1, 0)!)); r.bend = -1; } }
    h.enter(clock);
  }
  private feed(clock: number) {
    const h = this.h, race = this.race, room = this.client.room;
    if (!race || !room) return;
    for (const r of h.field) {
      if (!h.remote.has(r.id) || (r.done && !this.hidden.has(r.id))) continue;
      const car = this.seat(r.id), e = race.entries.find((x) => x.car === car), p = this.remotes.tracks.get(car)?.at(clock, 1 / 120, this.remotes.delay);
      if (e?.dnf) { h.follow(r, { dnf: true, done: true }); this.hidden.delete(r.id); continue; }
      const away = !!e && !room.people.find((x) => x.id === e.id)?.here;
      if ((p ? p.late > 2.5 : clock > 5) && (away || clock > 5)) { r.done = true; this.hidden.add(r.id); continue; }
      if (!p) continue;
      if (this.hidden.delete(r.id)) this.solid.set(r.id, clock + 1);
      const next = strip(p);
      if (next.done && !next.dnf && next.time) next.s = h.finishedAt(next.time);
      if (!next.done && !next.parked) this.part(r.id, next, clock);
      h.follow(r, next);
      // a car whose position is a guess, or that just came back, cannot be hit
      const free = clock > (this.solid.get(r.id) ?? 0) && p.late < 0.5;
      if (!free) r.ghost = 0.2;
      else if (r.ghost > 0 && !this.touching(r.s, r.t)) r.ghost = Math.max(0, r.ghost - 1 / 120);
    }
  }
  /** A remote car is partly a guess: where it would sink into the player's car, it makes room, faster the deeper it is, and by 1.5 m at most. */
  private part(id: number, p: { s?: number; t?: number; lane?: number }, clock: number) {
    const a = this.h.you, L = this.h.road.L, { length, width } = this.h.car, at = this.room.get(id) ?? { s: 0, t: 0 }, dt = 1 / 120;
    const ds = ((p.s! - a.s + L * 1.5) % L) - L / 2, dw = p.t! - a.t, deepS = length - Math.abs(ds) - 0.05, deepT = width - Math.abs(dw) - 0.05;
    const hit = deepS > 0 && deepT > 0 && !a.done && !a.lane && !p.lane && clock > (this.solid.get(id) ?? 0), side = deepT < deepS * 0.55;
    const s = hit && !side ? Math.sign(ds || 1) * Math.min(1.5, deepS) : 0, t = hit && side ? Math.sign(dw || 1) * Math.min(1.5, deepT) : 0;
    const go = (x: number, want: number, fast: number) => x + Math.max(-fast * dt, Math.min(fast * dt, want - x));
    at.s = go(at.s, s, s ? 8 + 25 * deepS : 1.5); at.t = go(at.t, t, t ? 5 + 25 * deepT : 1);
    this.room.set(id, at);
    p.s! += at.s; p.t! += at.t;
  }
  private touching(s: number, t: number) {
    const a = this.h.you, L = this.h.road.L, d = Math.abs(((s - a.s + L * 1.5) % L) - L / 2);
    return d < this.h.car.length + 0.5 && Math.abs(t - a.t) < this.h.car.width + 0.3;
  }

  sent(h: Heat) {
    const a = h.you, others = this.host ? h.field.filter((r) => r !== a && !h.remote.has(r.id)) : [];
    if (h.clock > 0 && h.clock - this.last >= 1 / RATE - 0.004) {
      this.last = h.clock - this.last > 0.2 ? h.clock : this.last + 1 / RATE;
      this.post(a.done ? others : [a, ...others], this.count++ % 7 === 0);
    }
    if (a.done) this.report();
  }
  private post(cars: Heat['field'], slow: boolean) {
    const h = this.h, a = h.you, name = <T extends [number, ...unknown[]]>(x: T) => { x[0] = this.seat(x[0]); return x; };
    if (cars.length) this.client.send({
      k: 'p', c: Math.round(h.clock * 1000) / 1000, f: cars.map((r) => name(pack(r, h.target, r === a ? h.steer : 0))),
      g: slow ? cars.map((r) => name(packSlow(r, r === a ? h.damage : 0))) : undefined,
    }, true);
  }
  private reported = 0;
  /** Tell the server the result, again and again until it shows up in the room. */
  private report() {
    const a = this.h.you, e = this.entry, now = Date.now();
    if (!e || e.time || e.dnf || now - this.reported < 1000) return;
    this.reported = now;
    this.post([a], true);
    this.client.send(a.dnf ? { k: 'finish', n: this.n, dnf: true } : { k: 'finish', n: this.n, time: Math.round(a.time * 1000) / 1000, penalty: a.penalty, best: Math.round(a.best * 1000) / 1000 });
  }

  /** After the driving screen closed: opponents and results still need this computer. */
  linger(each: () => void) {
    const run = () => {
      if (this.over) return;
      this.h.step(this.step(this.h), idle);
      this.sent(this.h);
      each();
    };
    const timer = setInterval(run, 33);
    this.wake = () => { if (document.hidden) run(); };
    return () => { clearInterval(timer); this.wake = undefined; };
  }
  /** Everyone in their current order, by server car number. */
  standing() {
    const h = this.h, race = this.race!, time = (r: Heat['you']) => race.entries.find((e) => e.car === this.seat(r.id))?.time || r.time;
    return h.field.slice().sort((p, q) => Number(p.dnf) - Number(q.dnf) || Number(!time(p)) - Number(!time(q)) || (time(p) ? time(p) + p.penalty - time(q) - q.penalty : q.s - p.s))
      .map((r) => ({ car: this.seat(r.id), time: time(r) ? time(r) + r.penalty : 0, penalty: r.penalty, best: r.best, dnf: r.dnf, laps: Math.max(0, Math.floor(Math.min(r.s, h.target) / h.road.L)) }));
  }
}
function strip<T extends { late?: number }>(p: T) { const { late: _, ...rest } = p; return rest; }
