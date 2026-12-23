import shutil
exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
shutil.copy('work/career/index.ts.txt','src/career/data/index.ts')
S='src/career/state.ts'
t=open(S,encoding='utf8').read()
kt=t[t.index("/** Unofficial kart entries (fan"):t.index("/** How a driver looks.")]
cal=t[t.index("  ['it-1914', 'de-1932', 'it-1953', 'at-1969', 'it-1922'],"):t.index("  [\n    'au-1953', 'cn-2004'")]
sub(S,[
("export * from './season';\n","export * from './season';\nimport { entries, people, personAt, type RealTeam } from './data';\nexport type { RealTeam } from './data';\n"),
("export const series = ['Kart Club Cup', 'F4 European Series', 'F3 International', 'F2 Grand Prix Series', 'F1 World Championship'];","export const series = ['European Kart Championship', 'Italian F4 Championship', 'FIA Formula 3', 'FIA Formula 2', 'F1 World Championship'];"),
(cal,"""  ['it-1914', 'de-1932', 'it-1953', 'at-1969', 'it-1922'],
  ['au-1953', 'bh-2002', 'mc-1929', 'es-1991', 'at-1969', 'gb-1948', 'be-1925', 'hu-1986', 'it-1922', 'es-2026'],
  ['au-1953', 'bh-2002', 'sa-2021', 'mc-1929', 'es-1991', 'at-1969', 'gb-1948', 'be-1925', 'hu-1986', 'it-1922', 'es-2026', 'az-2016', 'qa-2004', 'ae-2009'],
"""),
("  'it-1914': 'Mugello',","  'it-1972': 'Misano',\n  'it-1951': 'Vallelunga',\n  'it-1914': 'Mugello',"),
(kt,"""export const power = (i: number) => [0, 0.014, 0.023, 0.006, 0.015, 0.025, -0.008, 0.009, 0.032, 0.036, -0.012][i];
/** The real entry behind a team slot. The data files follow the strength of the slots. */
export const teamOf = (tier: number, i: number): RealTeam => entries[tier][i];
/** Kart entries (fan liveries). The index matches the contract team. */
export const kartTeams = entries[0].map((t) => ({ name: t.name, mark: t.mark, sponsor: t.sponsors[0], partner: t.sponsors[1], paint: t.paint, trim: t.trim }));
export const teamName = (tier: number, i: number) => teamOf(tier, i)?.name ?? teams[i];
export const teamPaint = (tier: number, i: number) => teamOf(tier, i)?.paint ?? colors[i];

"""),
("export const drivers = [\n","/** The first ones are made up: races driven before the real field arrived still show them. */\nexport const drivers = [\n"),
("  'E. Ndiaye',\n];","  'E. Ndiaye',\n];\nexport const invented = drivers.length;\ndrivers.push(...people.map((p) => p.driver.name));"),
(".split(' ');\nexport const levels",".split(' ').concat(people.map((p) => p.driver.nation));\n/** The real person behind a driver index, with the series they come from. */\nexport const realDriver = (k: number) => people[k - invented];\n/** Who sits where at the start. The quicker of the two is your team-mate if you take the other seat. */\nexport function lineup(tier: number): number[] {\n  const seats = zeros().map((_, i) => i);\n  entries[tier].forEach((_, i) => {\n    const pair = teamOf(tier, i).drivers.slice(0, 2).sort((a, b) => a.skill - b.skill);\n    pair.forEach((d, j) => (seats[i * 2 + j] = invented + personAt(d.name)));\n  });\n  return seats;\n}\nexport const levels"),
("const seated = (tier: number) => zeros().map((_, i) => (i + tier * 3) % 22);\n",""),
("  v: 4, look: defaultLook(), seats: seated(tier),","  v: 5, look: defaultLook(), seats: lineup(tier),"),
("""  if (c.v === 4) return false;
  if (c.v === 3) { c.v = 4; c.look = defaultLook(); return false; }
""","""  if (c.v === 5) return false;
  if (c.v < 3 || !c.v) older(c);
  if (c.v === 3) c.look = defaultLook();
  // the real field and the real calendars (v5): a race that is already running stops here
  const lost = c.active, ended = c.round >= [4, 5, 8, 10, 24][c.tier];
  c.v = 5;
  c.seats = lineup(c.tier);
  c.round = ended ? calendars[c.tier].length : c.round;
  c.active = false;
  c.grid = 0;
  c.moves = [];
  return lost;
}
function older(c: Career) {
"""),
("  const lost = c.v === 2 ? false : modernise(c);\n","  if (c.v !== 2) modernise(c);\n"),
("  award(c);\n  c.inbox = [];\n  return lost;\n}\nfunction modernise(c: Career): boolean {","  award(c);\n  c.inbox = [];\n}\nfunction modernise(c: Career) {"),
("  c.active = false;\n  pickRival(c);\n  return true;\n}","  pickRival(c);\n}"),
("[10, 12, 16, 20, 22][c.tier]","[10, 12, 20, 22, 22][c.tier]"),
("  return { face: pick(1, 6),","  const real = realDriver(k), l = real?.driver.look;\n  // the youngest series only ever show people with the helmet on\n  if (real) return {\n    face: pick(1, 6), skin: l?.skin ?? pick(2, 8), eyes: l?.eyes ?? pick(3, 5), hair: l?.hair ?? pick(4, 8), hairColour: l?.hairColour ?? pick(5, 7), brows: 1, beard: l?.beard ?? 0,\n    headwear: real.tier < 3 ? 2 : pick(9, 3) === 0 ? 1 : 0, helmet: pick(10, 8), paint: [...real.driver.helmet], visor: pick(11, 5), gloves: 0, number: real.driver.number % 100 || 100 - (k % 60),\n  };\n  return { face: pick(1, 6),"),
("""  const own = driverLook(c.seats[i]).number, taken = [c.look.number, ...Object.values(c.guests ?? {}).map((g) => g.look.number)];
  return taken.includes(own) ? own + 40 : own;
""","""  const taken = new Set([c.look.number, ...Object.values(c.guests ?? {}).map((g) => g.look.number)]);
  // drivers of this series keep theirs, newcomers from below take a free one
  const guest = (j: number) => Number(realDriver(c.seats[j])?.tier !== c.tier);
  for (const j of gridList(c).filter((j) => j !== me(c) && !c.guests?.[j]).sort((a, b) => guest(a) - guest(b) || a - b)) {
    let n = driverLook(c.seats[j]).number;
    while (taken.has(n)) n = n > 97 ? 2 : n + 1;
    if (j === i) return n;
    taken.add(n);
  }
  return 2;
"""),
("export const power = (i: number) => [0, 0.014, 0.023, 0.006, 0.015, 0.025, -0.008, 0.009, 0.032, 0.036, -0.012][i];\nexport const pay","export const pay"),
("const size = [5, 6, 8, 10, 11][nextTier(c)];","const size = [5, 6, 10, 11, 11][nextTier(c)];"),
("moved = !own(c, team), karting = !c.tier && tier > 0;","moved = !own(c, team);"),
("    if (!karting) c.fame[c.team]","    if (tier === c.tier) c.fame[c.team]"),
("    const talent = 68 + tierLift + fixedNoise(k * 3.7) * 18 + power(id >> 1) * 110 + year;","    // someone up from a lower series starts further back than their results there suggest\n    const real = realDriver(k), skill = real ? clamp(real.driver.skill - 0.2 * (c.tier - real.tier), 0, 1) : fixedNoise(k * 3.7);\n    const talent = 68 + tierLift + skill * 18 + power(id >> 1) * 110 + year;"),
])
sub('src/career/season.ts',[
("team === c.team && !(!c.tier && nextTier(c) > 0);","\n  nextTier(c) === c.tier ? team === c.team : teamName(c.tier, c.team) === teamName(nextTier(c), team);"),
("Whether this is the team you already drive for. Leaving karts, every formula team is a new one. */","Whether this is the team you already drive for. Some of them race in more than one series. */"),
("export const specialists = ['Ines Falk', 'Tomas Rehn', 'Hana Okada', 'Owen Pryce'];","""/** The person behind each department, where the team makes that public. */
export const specialist = (c: Career, dept: number) =>
  teamOf(c.tier, c.team).staff.find((s) => [/aero/i, /chassis|vehicle|technical|car design/i, /power|engine|motor/i, /operation|sporting|manager|engineer/i][dept].test(s.role))?.name
  ?? 'Head of ' + departments[dept].toLowerCase();"""),
("ok ? specialists[v.dept] +","ok ? specialist(c, v.dept) +"),
("    seats = c.seats.map((_, i) => (i + tier * 3) % 22);\n","    seats = lineup(tier);\n"),
("const pool = drivers.map((_, d) => d).filter((d) => !seats.includes(d));","const pool = drivers.map((_, d) => d).filter((d) => {\n      const p = realDriver(d);\n      return p && !seats.includes(d) && (p.tier === c.tier || (p.tier === c.tier - 1 && p.driver.skill > 0.6));\n    });"),
("  nextTier, programmesFor,","  departments, lineup, realDriver, teamOf, nextTier, programmesFor,"),
])
import re
p='src/career/season.ts'; s=open(p,encoding='utf8',newline='').read()
s=re.sub(r"export const age = .*?\r?\n","",s); open(p,'w',encoding='utf8',newline='').write(s)
sub('src/career/hub/market.ts',[("', age ' + S.age(c, at)","', number ' + S.numberOf(c, at)")])
sub('src/career/hub/rnd.ts',[("${S.specialists[i]}</h4>","${esc(S.specialist(c, i))}</h4>"),("${S.specialists[t.dept]}:","${esc(S.specialist(c, t.dept))}:")])
sub('src/career/hub/weekend.ts',[("S.specialists[v.dept]","S.specialist(c, v.dept)")])
sub('src/career/index.ts',[("S.drivers[Math.floor(Math.random() * S.drivers.length)]","S.drivers[Math.floor(Math.random() * S.invented)]")])
n=open('src/career/net/index.ts',encoding='utf8',newline='').read()
assert n.count("(car + set.tier * 3) % 22")==1
n=n.replace("drivers[(car + set.tier * 3) % 22]","drivers[lineup(set.tier)[car]]").replace("nations[(r.car + set.tier * 3) % 22]","nations[lineup(set.tier)[r.car]]").replace("drivers, me as seatOf","drivers, lineup, me as seatOf")
open('src/career/net/index.ts','w',encoding='utf8',newline='').write(n)
sub('tools/check-career.ts',[
("S.upgrade(old) && old.v === 4","S.upgrade(old) && old.v === 5"),
("assert(!S.upgrade(two) && two.v === 4 && two.active);","assert(S.upgrade(two) && two.v === 5 && !two.active, 'a paused race on the old calendar ends');"),
("assert.equal(S.nameOf(two, 1), S.drivers[13]);","assert.equal(S.nameOf(two, 1), S.drivers[S.lineup(4)[1]]);\n  for (let t = 0; t < 5; t++) { const f = S.start('A', 'India', 0, 1); f.tier = t; f.seats = S.lineup(t); const n = S.gridList(f).map((i) => S.numberOf(f, i)); assert.equal(new Set(n).size, S.count(f), 'numbers are unique'); assert.equal(new Set(f.seats).size, 22); assert.equal(S.count(f) / 2, new Set(S.gridList(f).map((i) => S.teamName(t, i >> 1))).size, 'every entry has a team'); }"),
])
