p='src/career/sim.ts';s=open(p,newline='',encoding='utf8').read()
crlf='\r\n' in s; s=s.replace('\r\n','\n')
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a)
    s=s.replace(a,b)
r("""type Plan = {""","""/** A race between several computers. `remote` cars are driven elsewhere: tick() leaves them to feed(). */
export type Online = { grid: number[]; laps: number; wet: boolean; remote: Set<number> };
type Plan = {""")
r("""  private you2: { grip: number; power: number };

  constructor(public c: Career, public road: Road, public kind: SessionKind = 'race') {""","""  private you2: { grip: number; power: number };
  private rounds: number;
  remote: Set<number>;
  /** called at the start of every step, to place the remote cars */
  feed?: (clock: number) => void;
  private shoved = 0;

  constructor(public c: Career, public road: Road, public kind: SessionKind = 'race', public online?: Online) {""")
r("this.wet = rain(c);","this.wet = online ? online.wet : rain(c);\n    this.rounds = online?.laps ?? laps(c);\n    this.remote = online?.remote ?? new Set();")
r("const mine = power(c.team);","const mine = online ? 0.02 : power(c.team);")
r("(kind === 'race' ? laps(c) :","(kind === 'race' ? this.rounds :")
r("""    order.splice((c.grid || count_) - 1, 0, me(c));
""","""    order.splice((c.grid || count_) - 1, 0, me(c));
    if (online) order.splice(0, order.length, ...online.grid);
""")
r("if (this.racing && this.clock >= this.nextTape) {","this.shoved = Math.max(0, this.shoved - dt * 2);\n    this.feed?.(this.clock);\n    if (this.racing && !this.online && this.clock >= this.nextTape) {")
r("""      if (r.done || r.parked) continue;
      r.cool""","""      if (r.done || r.parked || this.remote.has(r.id)) continue;
      r.cool""")
r("this.racing ? laps(this.c) * (this.k","this.racing ? this.rounds * (this.k")
r("""    this.finished = this.you.done;
  }
""","""    this.finished = this.you.done && !this.online;
  }

  /** Online: move a remote car to where its own computer has it. */
  follow(r: Runner, at: Partial<Runner>) {
    const from = r.s, stopped = at.parked && !r.parked, spun = !!at.spin && !r.spin;
    Object.assign(r, at);
    if (stopped) {
      this.vsc = 13;
      this.vscOver = 0;
      this.notice(nameOf(this.c, r.id) + ' has stopped. Virtual safety car', 5);
    }
    if (spun) this.yellow = 5;
    if (!r.done && r.s > from && r.s - from < 20) this.laps(r, from);
  }
  /** Online: this computer now drives an opponent that another one drove before. */
  adopt(id: number) {
    const r = this.field.find((b) => b.id === id);
    if (!r || !this.remote.delete(id)) return;
    r.rel = r.vt = r.yaw = r.slip = r.planUntil = r.guardUntil = r.stuck = 0;
    r.bend = -1;
    if (r.spin) r.spin = 1;
    if (r.failAt < r.s) r.failAt = Infinity;
    if ((r.lane === 1 || r.lane === 2) && r.box < 0) { r.box = r.tyre ? 0 : this.k >= 3 ? 3 : 1; r.hold = 1.5; }
  }
  /** Online: enter a race that is already running. */
  enter(clock: number) {
    this.clock = clock;
    this.rest = 0;
  }
""")
r("const window = 0.42 + 0.3 * noise(this.c, 700 + r.id);","const plan = 0.42 + 0.3 * noise(this.c, 700 + r.id), window = this.online ? Math.min(plan, 1 - 1.15 / this.rounds) : plan;")
r("""    if (r.s < this.target) return;
    r.done = true;
    r.time = this.clock;
""","""    if (r.s < this.target || this.remote.has(r.id)) return;
    r.done = true;
    r.time = this.clock;
    if (this.online) r.s = this.finishedAt(r.time);
""")
r("""  private collisions() {""","""  /** Online: finished cars keep their order in the timing tower. */
  finishedAt(time: number) {
    return this.target + 600 - Math.min(5000, time) * 0.1;
  }

  /**
   * Contact with a car driven elsewhere. Only the local car reacts, and gently: the remote one is
   * shown a moment late, so it may never push anybody off the road or into a spin.
   */
  private brush(r: Runner, o: Runner, ds: number, dt: number, deepS: number, deepT: number) {
    if (o.ghost > 0) return;
    const mine = r === this.you;
    if (deepT < deepS * 0.55) {
      const away = dt >= 0 ? -1 : 1, into = Math.max(0, (o.vt - r.vt) * away);
      if (r.t * away < this.road.w - this.car.width / 2) {
        r.t += away * Math.min(deepT * 0.5, 0.012);
        const give = Math.min(into * 0.58, Math.max(0, 1.5 - (mine ? this.shoved : 0)));
        if (mine) this.shoved += give;
        this.nudge(r, away * give);
      }
      if (mine) this.contact(into * 0.3, 6);
      return;
    }
    if (ds > 0) {
      const hit = r.v - o.v;
      r.s -= Math.min(deepS * 0.5, 0.03);
      if (hit <= 0) return;
      r.v = Math.max(0, (r.v + o.v) / 2 - hit * 0.12);
      if (!mine || this.you.cool > 0) return;
      if (hit > 6) this.penalty(5, 'Causing a collision');
      this.contact(hit * 0.45, 12);
    } else {
      const push = Math.min(Math.max(0, (o.v - r.v) * 0.4), Math.max(0, 1.5 - (mine ? this.shoved : 0)));
      if (mine) this.shoved += push;
      r.s += Math.min(deepS * 0.5, 0.03);
      r.v += push;
      if (mine && push > 0.4 && this.you.cool <= 0) { this.you.cool = 0.7; this.notice('Contact'); }
    }
  }

  private collisions() {""")
r("""        const mine = b === a || d === a;
        if (deepT < deepS * 0.55) {""","""        const mine = b === a || d === a, far = this.remote.has(b.id), other = this.remote.has(d.id);
        if (far || other) {
          if (!other) this.brush(d, b, -ds, -dt, deepS, deepT);
          else if (!far) this.brush(b, d, ds, dt, deepS, deepT);
          continue;
        }
        if (deepT < deepS * 0.55) {""")
s=s.replace('\n','\r\n') if crlf else s
open(p,'w',newline='',encoding='utf8').write(s)
