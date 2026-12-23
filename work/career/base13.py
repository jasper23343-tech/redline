exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
sub('src/career/sim.ts',[
("'ax', 'ay', 'slide', 'surface', 'wantWing', 'wingReady',\n","'ax', 'ay', 'slide', 'surface', 'wantWing', 'wingReady', 'bondLost',\n"),
("  vscOver = 0;\n","  /** seconds given away (negative) or gained over the safety car speed; -99 once punished */\n  vscOver = 0;\n  /** teammate bond lost to contact, taken off when the race is settled */\n  bondLost = 0;\n  /** seconds since the car was wrecked: time to decide on a flashback */\n  wrecked = 0;\n"),
("    if (!this.racing) {\n      this.invalid = true;","    if (!this.racing) {\n      if (this.you.s < 0) return this.notice(msg + ', the lap has not started yet');\n      this.invalid = true;"),
("      a.dnf = a.done = true;\n      this.notice('Car damaged beyond repair', 9);","      a.dnf = a.done = true;\n      this.wrecked = 0;\n      this.notice('Car damaged beyond repair' + (this.canRewind && !this.online ? ', flashback available' : ''), 9);"),
("    this.finished = false;\n    this.rest = 0;\n  }\n  get canRewind","    this.finished = false;\n    this.wrecked = 0;\n    this.rest = 0;\n  }\n  get canRewind"),
("!this.online && this.clock >= this.nextTape) {","!this.online && !this.you.done && this.clock >= this.nextTape) {"),
("      if (r.done || r.parked || this.remote.has(r.id)) continue;\n","      // a finished rival rolls on past the line instead of vanishing on it\n      if (r.done && !r.dnf && !this.online && r !== this.you) { r.v = Math.max(18, r.v - 5 * dt); r.s += r.v * dt; r.yaw = 0; r.pedal = 0; continue; }\n      if (r.done || r.parked || this.remote.has(r.id)) continue;\n"),
("    this.finished = this.you.done && !this.online;","    this.finished = this.you.done && !this.online && !(this.you.dnf && this.canRewind && (this.wrecked += dt) < 6);"),
("""      this.vscOver += dt;
      if (this.vscOver > 3) { this.vscOver = -99; this.penalty(5, 'Speeding under the virtual safety car'); }
    }""","""      if (this.vscOver > -50) this.vscOver += (v / (this.plan.ideal[i] * 0.63) - 1) * dt;
      if (this.vscOver > 2) { this.vscOver = -99; this.penalty(5, 'Speeding under the virtual safety car'); }
    } else if (this.vsc > 0 && this.vscOver > -50) this.vscOver = Math.max(-3, this.vscOver - (1 - Math.min(1, v / (this.plan.ideal[i] * 0.63))) * dt);"""),
("mustStop(this.c, this.wet)) {\n      const plan","this.kind === 'race' && mustStop(this.c, this.wet)) {\n      const plan"),
("    if (!r.lane && r.box >= 0 && !lastLap) {","    if (r === this.you && lastLap && r.box >= 0 && !r.lane) { r.box = -1; this.notice('Last lap, the pit lane is closed'); }\n    if (!r.lane && r.box >= 0 && !lastLap) {"),
("      if (r.s > 0 && d > entry && d < L - 20) {","      // too close to its own box to stop there: the call stands for the next lap\n      const stopping = Math.max(0, r.v ** 2 - 22.2 ** 2) / (2 * limit(this.car.brake, r.v) * 0.7) + 36;\n      if (r.s > 0 && d > entry && d < L - 20 && wrap(this.boxAt(r.id) - d, L) > stopping) {"),
("{ r.lane = 0; r.cool = 2; r.vt = r.rel = 0; }","{\n      r.lane = 0; r.cool = 2; r.vt = r.rel = 0;\n      // the exit is outside the white line: time to rejoin before track limits count\n      if (r === this.you) this.off = -4;\n    }"),
("    const lap = Math.floor(r.s / L) > Math.floor(from / L) && from >= 0;","    const lap = Math.floor(r.s / L) > Math.floor(from / L) && from >= 0;\n    // pushed back over the line and across it again\n    if (lap && this.clock - r.last < 5) return;"),
("this.c.bond = clamp(this.c.bond - 5);","this.bondLost += 5;"),
])
sub('src/career/settle.ts',[
("  if (h.kind === 'sprint') {","  c.bond = clamp(c.bond - h.bondLost);\n  if (h.kind === 'sprint') {"),
("import { classify,","import { clamp, classify,"),
])
sub('src/career/scene/cars.ts',[("(!r.done || r.parked || mine)","(!r.done || r.parked || mine || (!h.online && !r.dnf && r.s < h.target + 420))")])
sub('src/career/drive.ts',[
("      paused = true;\n      keys.clear();\n","      paused = true;\n"),
("    window.addEventListener('blur', () => { if (net) keys.clear(); else if (!bot) pause(); }, { signal });","    window.addEventListener('blur', () => { keys.clear(); if (!net && !bot) pause(); }, { signal });\n    // the world has already resized its canvas, which empties the picture\n    window.addEventListener('resize', () => { if (paused && !net) view.draw(0, camera); }, { signal });"),
("      if (e.code === 'Escape')","      if (e.ctrlKey || e.metaKey || e.altKey) return;\n      if (e.code === 'Escape')"),
("      if (paused) {\n        const list = [...panel","      if (paused) {\n        keys.add(e.code);\n        const list = [...panel"),
])
sub('src/career/race/hud.ts',[
("s.split('. ')[0]]","s.replace(/\\. Virtual safety car$/, '')]"),
("Number(p.dnf) - Number(q.dnf) || q.s - p.s)","Number(p.dnf) - Number(q.dnf) || Number(q.done) - Number(p.done) || (p.done ? p.time - q.time : q.s - p.s))"),
(": i === 0 ? 'LEADER' :",": i === 0 ? 'LEADER' : r.done && r.time && order[0].time ? '+' + (r.time - order[0].time).toFixed(3) :"),
("  const said = new Set<string>();","  const said = new Set<string>(h.clock > 20 ? ['start'] : []);"),
("previous = 0, margin = 0;","previous = 0;\n  /** the lap times on show at the start of each lap, for a flashback over the line */\n  const marks: [number, Float32Array | null][] = [];"),
("      now = new Float32Array(SLOTS).fill(NaN); lapAt = lap; slot = -1;","      if (lap < lapAt) [previous, best] = marks[lap] ?? [0, null];\n      else marks[Math.max(0, lap)] = [previous, best];\n      now = new Float32Array(SLOTS).fill(NaN); lapAt = lap; slot = -1;"),
("        margin = Math.max(-3, Math.min(3, margin + (1 - a.v / (h.plan.ideal[rd.index(a.s)] * 0.63)) * passed));","        const margin = h.vscOver < -50 ? 0 : -h.vscOver;"),
("        margin = 0;\n",""),
("      const passed = Math.max(0, Math.min(0.2, h.clock - last));\n",""),
])
