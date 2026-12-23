exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
open('src/career/record.ts','w').write('''import { placeOf } from './hub/flags';
import { calendars, clamp, count, gridList, laps, lookOf, me, order, points, rating, tracks, type Career, type Report } from './state';

/** Career totals for the driver statistics page. */
export type Statistics = {
  championships: number; teamTitles: number; poles: number; points: number; wins: number; podiums: number;
  averageFinish: number; averageGrid: number; kilometres: number; fastestLaps: number; laps: number; teams: number;
};
/** One point per race of the current season: overall rating after that round. */
export type Performance = { target: number; retain: number; current: number; points: { round: number; track: string; code: string; nation: string; rating: number }[] };
export type MarketRow = { id: number; acclaim: number; value: number; rating: number };
export type Recognition = {
  you: number; mate: number; bonus: number;
  parts: { name: string; value: number }[];
  perks: { name: string; at: number; open: boolean }[];
};

const one = (x: number) => Math.round(x * 10) / 10;
const mean = (list: number[]) => (list.length ? one(list.reduce((a, b) => a + b, 0) / list.length) : 0);

/** Older reports have no distance: assume the usual length for the category, half of it after a retirement. */
const usualKm = [1.2, 4.6, 5, 5, 5.2];
const driven = (c: Career, r: Report) => r.laps ?? Math.round(laps({ ...c, tier: r.tier }) * (r.dnf ? 0.5 : 1));

export function statistics(c: Career): Statistics {
  const h = c.history, done = h.filter((r) => !r.dnf);
  // team titles: add up what both cars scored in each finished season
  const teamTitles = c.archive.filter((a) => {
    const sums = new Map<number, number>();
    for (const r of h) if (r.season === a.year && r.tier === a.tier) r.results.forEach((x, i) => { if (!x.dnf) sums.set(x.id >> 1, (sums.get(x.id >> 1) ?? 0) + (points[i] ?? 0)); });
    const own = sums.get(a.team) ?? 0;
    return own > 0 && [...sums.values()].every((v) => v <= own);
  }).length;
  return {
    championships: c.champions.length,
    teamTitles,
    poles: h.filter((r) => r.grid === 1).length,
    points: h.reduce((a, r) => a + r.points, 0),
    wins: done.filter((r) => r.place === 1).length,
    podiums: done.filter((r) => r.place <= 3).length,
    averageFinish: mean(done.map((r) => r.place)),
    averageGrid: mean(h.filter((r) => r.grid > 0).map((r) => r.grid)),
    kilometres: Math.round(h.reduce((a, r) => a + (r.km ?? driven(c, r) * usualKm[r.tier]), 0)),
    fastestLaps: h.filter((r) => r.fast).length,
    laps: h.reduce((a, r) => a + driven(c, r), 0),
    teams: new Set([...h, c].map((r) => r.tier + ':' + r.team)).size,
  };
}

const three: Record<string, string> = {
  GB: 'GBR', AE: 'UAE', IT: 'ITA', CH: 'SUI', DE: 'GER', AT: 'AUT', BH: 'BHR', ES: 'ESP', HU: 'HUN', BE: 'BEL', AU: 'AUS', NL: 'NED', CN: 'CHN', US: 'USA', MC: 'MCO',
  CA: 'CAN', AZ: 'AZE', SG: 'SGP', MX: 'MEX', BR: 'BRA', QA: 'QAT', JP: 'JPN', SA: 'KSA',
};
/** Country code of a round, or the city when the country hosts more than one race that season. */
export function roundCode(tier: number, track: string) {
  const at = placeOf(track), shared = calendars[tier].filter((t) => placeOf(t) === at).length > 1;
  return shared ? tracks[track].normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() : three[at] ?? at;
}

export function performance(c: Career): Performance {
  const mine = me(c), current = rating(c, mine).overall;
  const field = gridList(c).filter((i) => i !== mine).map((i) => rating(c, i).overall).sort((a, b) => b - a);
  const target = clamp(field[clamp(c.deal.target, 1, field.length) - 1], 60, 99);
  const season: Performance['points'] = [];
  c.history.forEach((r, i) => {
    if (r.season !== c.season || r.tier !== c.tier) return;
    const round = calendars[c.tier].indexOf(r.track);
    season.push({ round: round + 1, track: r.track, code: roundCode(c.tier, r.track), nation: placeOf(r.track), rating: rating({ ...c, history: c.history.slice(0, i + 1) }, mine).overall });
  });
  return { target, retain: Math.max(50, target - 7), current, points: season };
}

export function market(c: Career): MarketRow[] {
  const table = order(c), n = count(c);
  return gridList(c).map((id) => {
    const r = rating(c, id);
    const acclaim = Math.round(clamp((r.experience - 60) * 0.35 + (r.overall - 62) * 0.35 + c.wins[id] * 1.5 + c.podiums[id] * 0.4 + (c.round ? (1 - table.indexOf(id) / n) * 5 : 0), 1, 30));
    const value = Math.round((9000 * (1 + 0.6 * c.tier) * Math.pow(1.09, r.overall - 70)) / 10) * 10;
    return { id, acclaim, value, rating: r.overall };
  }).sort((a, b) => b.acclaim - a.acclaim || b.rating - a.rating || a.id - b.id);
}

/** What the team does for whoever it backs. Each line is a rule the game applies, see share() in state.ts. */
export const perks = [
  { name: '2 upgrades at once', at: 35 },
  { name: 'Rushed parts 15% cheaper', at: 40 },
  { name: '5% more resource points', at: 45 },
  { name: '3 upgrades at once', at: 50 },
  { name: 'New parts fail a third less often', at: 55 },
  { name: 'Upgrades 10% cheaper', at: 60 },
  { name: '10% more resource points', at: 65 },
];
/** How the team divides its attention between its two drivers, in percent. */
export function recognition(c: Career): Recognition {
  const mine = me(c), runs = c.history.filter((r) => r.season === c.season && r.tier === c.tier && r.team === c.team);
  const ahead = runs.reduce((a, r) => a + Math.sign(r.results.findIndex((x) => x.id === mine + 1) - r.place + 1), 0);
  const years = c.archive.filter((a) => a.team === c.team && a.tier === c.tier).length;
  const parts = [
    { name: 'Contract role', value: [4, 0, -4][c.deal.role] },
    { name: 'Results against your teammate', value: one(runs.length ? (ahead / runs.length) * 6 : 0) },
    { name: 'Team trust', value: one((c.trust - 50) * 0.12) },
    { name: 'Seasons with the team', value: Math.min(4.5, years * 1.5) },
  ];
  const bonus = one(parts.reduce((a, p) => a + p.value, 0));
  const you = Math.round(clamp(50 + clamp(rating(c, mine).overall - rating(c, mine + 1).overall, -14, 14) + bonus, 15, 85));
  return { you, mate: 100 - you, bonus, parts, perks: perks.map((p) => ({ ...p, open: you >= p.at })) };
}
'''.replace("laps, lookOf, me,","laps, me,"))
sub('src/career/state.ts',[
("  golds?: number;\n};\nexport type Assists","  golds?: number;\n  laps?: number;\n  km?: number;\n};\nexport type Assists"),
("export * from './season';","export * from './season';\nimport { recognition } from './record';"),
("/** Resource points for a race:","/** The player's part of the team's attention, 15 to 85. It opens the perks listed in record.ts. */\nexport const share = (c: Career) => recognition(c).you;\nexport const slots = (c: Career) => { const s = share(c); return s >= 50 ? 3 : s >= 35 ? 2 : 1; };\n/** Resource points for a race:"),
("7 * (teamPlace(c) - 1)) * rpShare(c));","7 * (teamPlace(c) - 1)) * rpShare(c) * (share(c) >= 65 ? 1.1 : share(c) >= 45 ? 1.05 : 1));"),
("[1, 0.7, 0.5][c.perk[t.dept]]) / 5) * 5;","[1, 0.7, 0.5][c.perk[t.dept]] * (share(c) >= 60 ? 0.9 : 1)) / 5) * 5;"),
("c.jobs.length < 3 ?","c.jobs.length < slots(c) ?"),
("=> 350 * (1 + 0.35 * c.tier) * Math.max(1, job.ready - c.round);","=> 350 * (1 + 0.35 * c.tier) * Math.max(1, job.ready - c.round) * (share(c) >= 40 ? 0.85 : 1);"),
("(c.tech.includes('d4') ? 0.05 : 0.14) - 0.035 * c.fac[dept]);","((c.tech.includes('d4') ? 0.05 : 0.14) - 0.035 * c.fac[dept]) * (share(c) >= 55 ? 0.67 : 1));"),
])
sub('src/career/settle.ts',[("  return { text: '', report: c.history.length > before ? c.history.length - 1 : undefined };","  if (c.history.length === before) return { text: '' };\n  const r = c.history[c.history.length - 1];\n  r.km = Math.round(Math.max(0, Math.min(h.you.s, h.target)) / 100) / 10;\n  r.laps = Math.round(Math.max(0, Math.min(h.you.s, h.target)) / h.road.L);\n  return { text: '', report: c.history.length - 1 };")])
open('tools/check-record.ts','w').write('''// node tools/run-ts.mjs tools/check-record.ts   The numbers behind the statistics, contract, market and recognition pages.
import assert from 'node:assert/strict';
import * as S from '../src/career/state.ts';
import { market, performance, perks, recognition, statistics } from '../src/career/record.ts';

const finite = (x: unknown): boolean => (typeof x === 'number' ? Number.isFinite(x) : x && typeof x === 'object' ? Object.values(x).every(finite) : true);
function check(c: S.Career, name: string) {
  const before = JSON.stringify(c), all = [statistics(c), performance(c), market(c), recognition(c)] as const;
  assert(finite(all), name + ': every number is finite');
  assert.equal(JSON.stringify(c), before, name + ': the career is not changed');
  const [s, p, m, r] = all;
  assert(s.wins <= s.podiums && s.podiums <= c.history.length, name);
  assert(p.retain >= 50 && p.target <= 99 && p.target >= p.retain + 3, name + ' target ' + p.target + ' ' + p.retain);
  assert(p.points.every((x) => /^[A-Z]{3}$/.test(x.code)), name + ': codes');
  assert.equal(new Set(p.points.map((x) => x.code)).size, p.points.length, name + ': codes differ');
  assert.equal(m.length, S.count(c));
  assert(m.every((x) => x.acclaim >= 1 && x.acclaim <= 30 && x.value > 0));
  assert.equal(r.you + r.mate, 100);
  assert.equal(r.perks.length, perks.length);
  assert(Math.abs(r.parts.reduce((a, x) => a + x.value, 0) - r.bonus) < 0.06);
  return all;
}
function race(c: S.Career, skill: number) {
  const mine = S.me(c), rest = S.gridList(c).filter((i) => i !== mine).sort((a, b) => S.noise(c, a * 3 + 1) - S.noise(c, b * 3 + 1));
  const at = Math.min(rest.length, Math.floor((1 - skill) * rest.length));
  rest.splice(at, 0, mine);
  c.active = true; c.grid = at + 1; c.decision = c.decision < 0 ? 0 : c.decision;
  S.classify(c, rest.map((id, i) => ({ id, time: 600 + i, penalty: 0, dnf: false, best: 80 + i })), 0, 0);
}
for (let tier = 0; tier < 5; tier++) {
  const c = S.start('Bot', 'India', 0, 1);
  if (tier) Object.assign(c, { tier, seats: Array.from({ length: 22 }, (_, i) => (i + tier * 3) % 22) });
  check(c, 'new ' + tier);
  const shares: number[] = [];
  for (let year = 0; year < 3; year++) {
    while (!S.seasonEnd(c)) { race(c, tier % 2 ? 0.95 : 0.35); check(c, `tier ${tier} round ${c.round}`); shares.push(recognition(c).you); }
    const list = S.offers(c), stay = c.tier;
    if (!list.length) break;
    S.contract(c, list[year % list.length]);
    c.season > 1 && check(c, `tier ${stay} next season`);
  }
  const s = statistics(c);
  assert(s.laps > 0 && s.kilometres > 0);
  console.log(tier, 'recognition', Math.min(...shares), 'to', Math.max(...shares), JSON.stringify(s), 'market', JSON.stringify(market(c)[0]));
}
console.log('record ok');
''')
sub('tools/test-career.mjs',[("const jobs = [['rules'],","const jobs = [['record'], ['rules'],"),("'tools/check-career.ts', ...j.map(String)","j[0] === 'record' ? 'tools/check-record.ts' : 'tools/check-career.ts', ...j.map(String)")])
