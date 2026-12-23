import type { Look } from '../state';

/** Must match VERSION in tools/career-room.mjs. */
export const VERSION = 1;
export type Fast = [id: number, s: number, t: number, v: number, yaw: number, steer: number, pedal: number, flags: number];
export type Slow = [id: number, tyre: number, life: number, stops: number, penalty: number, best: number, last: number, time: number, damage: number];
export type Pose = { c: number; f: Fast[]; g?: Slow[]; old?: boolean };
export type Player = { id: number; name: string; nation: string; look: Look; car: number; ready: boolean; here: boolean; loaded: boolean; ping: number };
export type Settings = { tier: number; track: string; laps: number; wet: boolean; ai: number; fill: boolean };
export type Entry = { id: number; car: number; name: string; nation: string; look: Look; time: number; penalty: number; best: number; dnf: boolean };
export type Row = { car: number; time: number; penalty: number; best: number; dnf: boolean; laps: number };
export type Race = { n: number; start: number; grid: number[]; seed: number; rows: Row[] | null; closes: number; entries: Entry[] };
export type Room = { rev: number; code: string; host: number; phase: 'lobby' | 'load' | 'race' | 'results'; set: Settings; people: Player[]; race: Race | null };
export type Me = { name: string; nation: string; look: Look };
type Ticket = { code: string; token: string; left: number; seen: number };

const HOLD = 20000, ticketKey = 'apex.career.online';
/** The room this browser dropped out of less than 20 seconds ago. */
export function ticket(): Ticket | null {
  try {
    const t = JSON.parse(localStorage.getItem(ticketKey) ?? 'null') as Ticket | null, now = Date.now();
    // a ticket still being renewed belongs to another window
    return t && typeof t.token === 'string' && now - t.seen < HOLD && (t.left || now - t.seen > 2500) ? t : null;
  } catch { return null; }
}
const wording: Record<string, string> = {
  code: 'No room with that code. Check the four letters with your friend.',
  full: 'That room is full. Eight players can race together.',
  racing: 'That room is in a race. Try again when it is over.',
  version: 'You and the server have different versions of the game. Reload this page. If that does not help, restart the server.',
  gone: 'Your place in the room is gone. Join again with the code.',
  idle: 'The room was closed after 30 minutes without activity.',
  busy: 'The server has no space for another room. Try again later.',
  server: 'The game server cannot be reached. Check that it is running and that you are on the same network.',
  lost: 'The connection was lost and could not be restored.',
  replaced: 'This room is now open in another window.',
};
export const explain = (why: string) => wording[why] ?? 'Something went wrong. Try again.';

/** The connection to the room server. It reconnects by itself for as long as the server keeps the seat. */
export class Client {
  room: Room | null = null;
  id = 0;
  addresses: string[] = [];
  /** ms since the connection dropped, 0 while it is fine */
  get away() { return this.down ? Date.now() - this.down : 0; }
  onRoom = () => {};
  onPose = (_: Pose) => {};
  onEnd = (_why: string) => {};
  onData = () => {};
  sent = 0;
  got = 0;
  private ws?: WebSocket;
  private down = 0;
  private token = '';
  private code = '';
  private samples: { rtt: number; offset: number }[] = [];
  private offset = 0;
  private aim = 0;
  private slewed = 0;
  private heard = 0;
  private timer = 0;
  private again = 0;
  private closed = false;
  private stop = new AbortController();

  constructor(private me: Me) {
    this.timer = window.setInterval(() => this.beat(), 1000);
    window.addEventListener('pagehide', () => this.keep(Date.now()), { signal: this.stop.signal });
    window.addEventListener('online', () => { if (this.down) this.retry(0); }, { signal: this.stop.signal });
  }

  /** Server time in ms. It glides to a new estimate, so a race clock never jumps. */
  now() {
    const t = performance.now(), dt = Math.min(1000, t - this.slewed);
    this.slewed = t;
    const gap = this.aim - this.offset;
    this.offset = Math.abs(gap) > 400 ? this.aim : this.offset + Math.sign(gap) * Math.min(Math.abs(gap), dt * 0.02);
    return t + this.offset;
  }
  get ping() { return this.samples.length ? Math.round(median(this.samples.map((x) => x.rtt))) : 0; }

  /** Create a room, join one by code, or take back a seat with a ticket. Resolves with '' or the reason it failed. */
  open(how: { make: true } | { code: string } | Ticket): Promise<string> {
    if ('token' in how) { this.token = how.token; this.code = how.code; }
    return new Promise((done) => this.connect(how, done));
  }
  private connect(how: object, done?: (why: string) => void) {
    const url = new URL('/career-room', location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws: WebSocket, over = false;
    try { ws = new WebSocket(url); } catch { done?.('server'); return; }
    this.ws?.close();
    this.ws = ws;
    const settle = (why: string) => { if (over) return; over = true; clearTimeout(limit); if (why && done) { this.close(false); } done?.(why); };
    const limit = window.setTimeout(() => { if (!over) { ws.close(); if (done) settle('server'); else this.dropped(ws); } }, 6000);
    ws.onopen = () => { this.heard = Date.now(); this.write({ k: 'hello', v: VERSION, ...this.me, ...how }, ws); };
    ws.onclose = (e) => {
      if (this.ws !== ws || this.closed) return;
      if (e.code === 4001) return this.end('replaced');
      if (done && !over) return settle('server');
      this.dropped(ws);
    };
    ws.onmessage = (e) => {
      if (this.ws !== ws || this.closed || typeof e.data !== 'string') return;
      this.heard = Date.now();
      this.got += e.data.length;
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.k === 'p') { this.onPose(m); this.onData(); return; }
      if (m.k === 'pong') { this.pong(m); this.onData(); return; }
      if (m.k === 'no') {
        if (m.why === 'finish') return;
        if (done && !over) return settle(m.why);
        return this.end(m.why);
      }
      if (m.k === 'hi') {
        this.id = m.id; this.token = m.token; this.code = m.code; this.addresses = m.addresses ?? [];
        if (!this.samples.length) { this.aim = this.offset = m.now - performance.now(); this.slewed = performance.now(); }
        this.down = this.again = 0;
        this.keep();
        // several quick pings give a clock good enough to start on
        for (let i = 0; i < 6; i++) window.setTimeout(() => this.pinged(), 40 + i * 130);
        clearTimeout(limit);
        return;
      }
      if (m.k === 'room') {
        if (this.room && m.rev < this.room.rev && m.code === this.room.code) return;
        const { k: _, ...room } = m;
        this.room = room as Room;
        settle('');
        this.onRoom();
        this.onData();
      }
    };
  }
  private dropped(ws: WebSocket) {
    if (this.ws !== ws || this.closed || !this.token) return;
    this.down ||= Date.now();
    this.onRoom();
    this.retry(Math.min(2500, 300 * 2 ** this.again++));
  }
  private retryAt = 0;
  private retry(wait: number) {
    clearTimeout(this.retryAt);
    if (Date.now() - this.down > HOLD) return this.end('lost');
    this.retryAt = window.setTimeout(() => this.connect({ token: this.token, code: this.code }), wait);
  }
  private beat() {
    if (this.closed || !this.token) return;
    if (this.down) { if (Date.now() - this.down > HOLD + 4000) this.end('lost'); else this.onRoom(); return; }
    this.keep();
    this.pinged();
    if (Date.now() - this.heard > 5000 && this.ws) { const ws = this.ws; ws.onclose = null; ws.close(); this.dropped(ws); }
  }
  private pinged() { if (!this.down) this.send({ k: 'ping', t: performance.now(), rev: this.room?.rev ?? 0, ms: this.ping }); }
  private pong(m: { t: number; now: number; pings: [number, number][] }) {
    const t = performance.now(), rtt = t - m.t;
    if (!(rtt >= 0 && rtt < 10000)) return;
    this.samples.push({ rtt, offset: m.now - (m.t + t) / 2 });
    if (this.samples.length > 15) this.samples.shift();
    // the quickest answers had the least queueing on the way
    const best = this.samples.slice().sort((a, b) => a.rtt - b.rtt).slice(0, 7);
    this.aim = median(best.map((x) => x.offset));
    for (const p of this.room?.people ?? []) p.ping = m.pings.find((x) => x[0] === p.id)?.[1] ?? p.ping;
  }
  private keep(left = 0) {
    if (!this.token || this.closed || this.down) return;
    try { localStorage.setItem(ticketKey, JSON.stringify({ code: this.code, token: this.token, left, seen: Date.now() })); } catch { /* storage is full: no rejoin after a reload */ }
  }
  private write(data: object, ws = this.ws, spare = false) {
    if (ws?.readyState !== 1 || (spare && ws.bufferedAmount > 16384)) return;
    const text = JSON.stringify(data);
    this.sent += text.length;
    ws.send(text);
  }
  send(data: object, spare = false) { if (!this.down) this.write(data, this.ws, spare); }
  private end(why: string) { if (this.closed) return; this.close(false); this.onEnd(why); }
  /** `leave` gives the seat up at once. */
  close(leave = true) {
    if (this.closed) return;
    if (leave) this.send({ k: 'leave' });
    this.closed = true;
    clearInterval(this.timer);
    clearTimeout(this.retryAt);
    this.stop.abort();
    this.ws?.close();
    if (this.token) try { localStorage.removeItem(ticketKey); } catch { /* nothing to clear */ }
  }
}
export function median(list: number[]) {
  const a = list.slice().sort((x, y) => x - y), m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
