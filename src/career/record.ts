import { placeOf } from './hub/flags';
import { calendars, clamp, count, gridList, laps, me, order, points, rating, type Career, type Report } from './state';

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

/** Everything a weekend added to the championship. */
export const scored = (r: Report) => r.points + (r.sprintScore ?? 0);

export function statistics(c: Career): Statistics {
  const h = c.history, done = h.filter((r) => !r.dnf);
  // team titles: add up what both cars scored in each finished season
  const teamTitles = c.archive.filter((a) => {
    if (a.teamTitle !== undefined) return a.teamTitle;
    const sums = new Map<number, number>();
    for (const r of h) if (r.season === a.year && r.tier === a.tier) r.results.forEach((x, i) => { if (!x.dnf) sums.set(x.id >> 1, (sums.get(x.id >> 1) ?? 0) + (points[i] ?? 0)); });
    const own = sums.get(a.team) ?? 0;
    return own > 0 && [...sums.values()].every((v) => v <= own);
  }).length;
  return {
    championships: c.champions.length,
    teamTitles,
    poles: h.filter((r) => r.grid === 1).length,
    points: h.reduce((a, r) => a + scored(r), 0),
    wins: done.filter((r) => r.place === 1).length,
    podiums: done.filter((r) => r.place <= 3).length,
    averageFinish: mean(done.map((r) => r.place)),
    averageGrid: mean(h.filter((r) => r.grid > 0).map((r) => r.grid)),
    kilometres: Math.round(h.reduce((a, r) => a + (r.km ?? driven(c, r) * usualKm[r.tier]), 0)),
    fastestLaps: h.filter((r) => r.fast).length,
    laps: h.reduce((a, r) => a + driven(c, r), 0),
    teams: new Set([...h, c].map((r) => (r.tier ? 'formula' : 'kart') + r.team)).size,
  };
}

const three: Record<string, string> = {
  GB: 'GBR', AE: 'UAE', IT: 'ITA', CH: 'SUI', DE: 'GER', AT: 'AUT', BH: 'BHR', ES: 'ESP', HU: 'HUN', BE: 'BEL', AU: 'AUS', NL: 'NED', CN: 'CHN', US: 'USA', MC: 'MCO',
  CA: 'CAN', AZ: 'AZE', SG: 'SGP', MX: 'MEX', BR: 'BRA', QA: 'QAT', JP: 'JPN', SA: 'KSA', SE: 'SWE',
};
/** Countries with several circuits keep the national code for the main one. */
const local: Record<string, string> = { k1: 'LON', k4: 'FCA', 'it-1972': 'MIS', 'it-1951': 'VAL', 'it-1914': 'MUG', 'it-1953': 'IMO', 'us-2022': 'MIA', 'us-2023': 'LVG', 'es-2026': 'MAD' };
export const roundCode = (track: string) => local[track] ?? three[placeOf(track)] ?? placeOf(track);

export function performance(c: Career): Performance {
  const mine = me(c), current = rating(c, mine).overall;
  const field = gridList(c).filter((i) => i !== mine).map((i) => rating(c, i).overall).sort((a, b) => b - a);
  // the contract asks for a step up from where the season began, so the seat is never lost before the first race
  const first = c.history.findIndex((r) => r.season === c.season && r.tier === c.tier);
  const base = first < 0 ? current : rating({ ...c, history: c.history.slice(0, first) }, mine).overall;
  const target = clamp(clamp(field[clamp(c.deal.target, 1, field.length) - 1], base + 1, base + 5), 60, 99);
  const season: Performance['points'] = [];
  c.history.forEach((r, i) => {
    if (r.season !== c.season || r.tier !== c.tier) return;
    const round = calendars[c.tier].indexOf(r.track);
    season.push({ round: round + 1, track: r.track, code: roundCode(r.track), nation: placeOf(r.track), rating: rating({ ...c, history: c.history.slice(0, i + 1) }, mine).overall });
  });
  return { target, retain: Math.max(50, target - 7), current, points: season };
}

export const holdsSeat = (c: Career) => {
  const p = performance(c);
  return p.current >= p.retain;
};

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
  const years = c.archive.filter((a) => a.team === c.team && !a.tier === !c.tier).length;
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
