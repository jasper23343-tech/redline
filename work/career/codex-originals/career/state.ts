export const classes = ['Karting', 'F4', 'F3', 'F2', 'F1'];
export const series = ['Kart Club Cup', 'F4 European Series', 'F3 International', 'F2 Grand Prix Series', 'F1 World Championship'];
export const objectives = [
  'Finish without contact or penalties',
  'Outfinish your teammate without a penalty',
  'Gain two places or finish on the podium',
  'Finish in the top five without a penalty',
  'Win and set the fastest race lap',
];
// Old reports predate these challenges. Start the streak with the first new result.
export function challenge(c: Career) {
  let streak = 0;
  for (let i = c.history.length - 1; i >= 0; i--) {
    const race = c.history[i];
    if (race.season !== c.season || !race.bonus) break;
    streak++;
  }
  return {
    goal: objectives[c.tier],
    streak,
    bonus: [120, 200, 300, 400, 750][c.tier] + 50 * Math.min(3, streak),
  };
}
export const calendars = [
  ['k1', 'k2', 'k3', 'k4'],
  ['it-1914', 'de-1932', 'it-1953', 'at-1969', 'it-1922'],
  ['bh-2002', 'it-1953', 'es-1991', 'at-1969', 'gb-1948', 'hu-1986', 'be-1925', 'it-1922'],
  ['au-1953', 'bh-2002', 'es-1991', 'at-1969', 'gb-1948', 'hu-1986', 'be-1925', 'nl-1948', 'it-1922', 'ae-2009'],
  [
    'au-1953',
    'cn-2004',
    'bh-2002',
    'us-2022',
    'it-1953',
    'mc-1929',
    'es-1991',
    'ca-1978',
    'at-1969',
    'gb-1948',
    'be-1925',
    'hu-1986',
    'nl-1948',
    'it-1922',
    'az-2016',
    'sg-2008',
    'us-2012',
    'mx-1962',
    'br-1940',
    'qa-2004',
    'ae-2009',
  ],
];
export const tracks: Record<string, string> = {
  k1: 'Pine Grove',
  k2: 'Dune Park',
  k3: 'Riva Kart Club',
  k4: 'Lake Arden',
  'it-1914': 'Mugello',
  'de-1932': 'Hockenheim',
  'it-1953': 'Imola',
  'at-1969': 'Spielberg',
  'it-1922': 'Monza',
  'bh-2002': 'Sakhir',
  'es-1991': 'Barcelona',
  'gb-1948': 'Silverstone',
  'hu-1986': 'Hungaroring',
  'be-1925': 'Spa',
  'au-1953': 'Melbourne',
  'nl-1948': 'Zandvoort',
  'ae-2009': 'Yas Marina',
  'cn-2004': 'Shanghai',
  'us-2022': 'Miami',
  'mc-1929': 'Monaco',
  'ca-1978': 'Montréal',
  'az-2016': 'Baku',
  'sg-2008': 'Singapore',
  'us-2012': 'Austin',
  'mx-1962': 'Mexico City',
  'br-1940': 'Interlagos',
  'qa-2004': 'Lusail',
};
export const colors = [
  '#19c9ac',
  '#e44641',
  '#427ffa',
  '#fd9a22',
  '#ad85fa',
  '#bed435',
  '#e65898',
  '#b5d9ee',
  '#21705c',
  '#f8dc4d',
];
export const teams = [
  'Harbour',
  'Veloce',
  'Nordwerk',
  'Ember',
  'Lynx',
  'Vertex',
  'Orchid',
  'Glacier',
  'Emerald',
  'Solstice',
];
export const drivers = [
  'I. Park',
  'R. Costa',
  'M. Tanaka',
  'A. Torres',
  'L. Müller',
  'Y. Haddad',
  'P. Vidal',
  'N. Singh',
  'C. Rossi',
  'T. Evans',
  'J. Santos',
  'A. Rahman',
  'S. Martin',
  'J. de Vries',
  'B. Chan',
  'R. Laurent',
  'K. Smith',
  'E. Díaz',
  'L. Jensen',
  'O. Mensah',
];
export const levels = ['Rookie', 'Club', 'Pro', 'Elite'];
export const goals = [5, 4, 3, 2, 1];
export const parts = ['Power unit', 'Chassis', 'Brakes', 'Durability'];
export const clamp = (x: number, a = 0, b = 100) => Math.min(b, Math.max(a, x));
export const points = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export type Result = { id: number; time: number; penalty: number; dnf: boolean; best: number };
export type Report = {
  tier: number;
  season: number;
  track: string;
  place: number;
  grid: number;
  points: number;
  hits: number;
  penalty: number;
  dnf: boolean;
  trust: number;
  cash: number;
  team: number;
  results: Result[];
  note: string;
  bonus?: number;
};
export type Career = {
  name: string;
  nation: string;
  team: number;
  tier: number;
  season: number;
  round: number;
  level: number;
  assist: boolean;
  xp: number;
  cash: number;
  rep: number;
  trust: number;
  bond: number;
  wear: number;
  licence: number;
  drop: number;
  stats: number[];
  wins: number[];
  podiums: number[];
  best: number[];
  parts: number[];
  history: Report[];
  champions: string[];
  decision: number;
  grid: number;
  active: boolean;
  champion: boolean;
  seed: number;
  tyre: number;
  brief: string;
  archive: { year: number; tier: number; team: number; place: number; points: number }[];
};
const zeros = () => Array(20).fill(0) as number[];
export function start(name: string, nation: string, team: number, level: number): Career {
  return {
    name,
    nation,
    team,
    tier: 0,
    season: 1,
    round: 0,
    level,
    assist: true,
    xp: 0,
    cash: 1200,
    rep: 30,
    trust: 60,
    bond: 50,
    wear: 0,
    licence: 0,
    drop: 0,
    stats: zeros(),
    wins: zeros(),
    podiums: zeros(),
    best: zeros(),
    parts: [0, 0, 0, 0],
    history: [],
    champions: [],
    decision: -1,
    grid: 0,
    active: false,
    champion: false,
    seed: Math.floor(Math.random() * 1e6),
    tyre: 0,
    brief: '',
    archive: [],
  };
}
export const count = (c: Career) => [8, 10, 14, 18, 20][c.tier];
export const me = (c: Career) => c.team * 2;
export const nameOf = (c: Career, i: number) => (i === me(c) ? c.name : drivers[(i + c.tier * 3) % 20]);
export const venue = (c: Career) => calendars[c.tier][c.round];
export const laps = (c: Career) => [4, 3, 4, 5, 7][c.tier];
export const levelOf = (c: Career) => 1 + Math.floor(Math.sqrt(c.xp / 125));
export const gridList = (c: Career) => Array.from({ length: count(c) }, (_, i) => i);
export const order = (c: Career) =>
  gridList(c).sort(
    (a, b) =>
      c.stats[b] - c.stats[a] ||
      c.wins[b] - c.wins[a] ||
      c.podiums[b] - c.podiums[a] ||
      (c.best[a] || 99) - (c.best[b] || 99) ||
      a - b,
  );
export const place = (c: Career) => order(c).indexOf(me(c)) + 1;
export const seasonEnd = (c: Career) => c.round === calendars[c.tier].length;
export const promoted = (c: Career) =>
  seasonEnd(c) && place(c) <= goals[c.tier] && c.trust >= 30 && c.licence < 10 && c.stats[me(c)] > 0;
export const nextTier = (c: Career) => Math.min(4, c.tier + Number(promoted(c)));
export const target = (i: number) => [6, 4, 3, 5, 4, 3, 7, 5, 2, 2][i];
export const power = (i: number) => [0, 0.014, 0.023, 0.006, 0.015, 0.025, -0.008, 0.009, 0.032, 0.036][i];
export const pay = (i: number) => [850, 650, 480, 760, 580, 440, 1100, 700, 420, 380][i];
export const cost = (c: Career, i: number) => 600 * (1 + c.parts[i]) * (1 + 0.35 * c.tier);
export const repairCost = (c: Career) => Math.ceil(c.wear * (10 + c.tier * 4));
export function noise(c: Career, i: number) {
  const n = Math.sin(c.seed * 0.815 + c.season * 151 + c.round * 51 + i * 72.14) * 41993;
  return n - Math.floor(n);
}
export const rain = (c: Career) =>
  !['bh-2002', 'qa-2004', 'ae-2009', 'k1'].includes(venue(c)) && noise(c, 71) < 0.21;
export const incidents = [
  [
    'Your engineer wants a long run instead of a sponsor shoot.',
    'Run the test · +8 trust, −250 cr',
    'Meet sponsors · +450 cr, −4 trust',
  ],
  [
    'Your teammate wants your telemetry before qualifying.',
    'Share data · +10 bond, faster teammate',
    'Keep it private · −6 bond, faster setup',
  ],
  [
    'A reporter asks whose fault the last setup issue was.',
    'Back the crew · +7 trust',
    'Demand changes · +5 reputation, −6 trust',
  ],
  [
    'The team wants a clean finish. A sponsor wants a podium.',
    'Promise a clean race · trust at stake',
    'Chase a podium · 900 cr bonus or −3 reputation',
  ],
  ['Your teammate has a new wing to try.', 'Give them first use · +9 bond', 'Take it · quicker car, −8 bond'],
  [
    'A partner offers to pay for a simulator day.',
    'Train with the team · +110 XP, +3 trust',
    'Bank the appearance fee · +500 cr',
  ],
  [
    'The mechanics found a wear issue overnight.',
    'Pay for a service · −350 cr, −25 wear',
    'Manage it · +3 trust, less power',
  ],
  ['The press wants a prediction.', 'Promise to beat your teammate · ±6 reputation', 'Stay quiet · +4 bond'],
];
export const eventId = (c: Career) => (c.history.length + 2 * c.tier) % incidents.length;
export function decide(c: Career, pick: number) {
  if (c.decision !== -1 || seasonEnd(c)) return;
  const id = eventId(c);
  if (!pick && ((id === 0 && c.cash < 250) || (id === 6 && c.cash < 350))) return;
  c.decision = pick;
  c.brief = incidents[id][pick + 1];
  switch (id) {
    case 0:
      c.trust += pick ? -4 : 8;
      c.cash += pick ? 450 : -250;
      break;
    case 1:
      c.bond += pick ? -6 : 10;
      break;
    case 2:
      c.trust += pick ? -6 : 7;
      if (pick) c.rep += 5;
      break;
    case 4:
      c.bond += pick ? -8 : 9;
      break;
    case 5:
      if (pick) c.cash += 500;
      else {
        c.xp += 110;
        c.trust += 3;
      }
      break;
    case 6:
      if (!pick) {
        c.wear = Math.max(0, c.wear - 25);
        c.cash -= 350;
      } else c.trust += 3;
      break;
    case 7:
      if (pick) c.bond += 4;
      break;
  }
  c.trust = clamp(c.trust);
  c.bond = clamp(c.bond);
  c.rep = clamp(c.rep);
}
export function offers(c: Career) {
  const teamCount = [4, 5, 7, 9, 10][nextTier(c)];
  return teams
    .slice(0, teamCount)
    .map((_, i) => i)
    .filter(
      (i) =>
        i === 0 ||
        i === 3 ||
        i === 6 ||
        c.rep + 0.28 * c.trust + 0.14 * c.bond + (i === c.team ? 10 : 0) - 2 * c.licence >=
          [0, 47, 64, 0, 57, 76, 0, 50, 86, 98][i],
    );
}
export function contract(c: Career, team: number) {
  if (!seasonEnd(c) || c.champion || !offers(c).includes(team)) return;
  const tier = nextTier(c);
  if (tier !== c.tier) {
    c.parts = [0, 0, 0, 0];
    c.wear = 0;
    c.cash += 1800;
  }
  if (team !== c.team || tier !== c.tier) {
    c.trust = clamp(44 + c.rep * 0.22);
    c.bond = 48;
  } else c.trust = clamp(c.trust + 12);
  c.team = team;
  c.tier = tier;
  c.season++;
  c.round = 0;
  c.stats = zeros();
  c.wins = zeros();
  c.podiums = zeros();
  c.best = zeros();
  c.tyre = rain(c) ? 2 : 0;
}
export function classify(c: Career, rows: Result[], hits: number, damage: number) {
  if (!c.active || seasonEnd(c) || c.champion) return;
  const player = me(c),
    r = rows.find((a) => a.id === player)!;
  const p = rows.indexOf(r) + 1,
    mate = rows.findIndex((a) => a.id === player + 1) + 1;
  const good = !r.dnf && p <= target(c.team),
    clean = !hits && !r.penalty && !r.dnf;
  const score = r.dnf ? 0 : points[p - 1] || 0;
  const oldTrust = c.trust,
    oldCash = c.cash;
  const notes: string[] = [];
  const objective = challenge(c);
  const achieved = !r.dnf && [
    clean,
    p < mate && !r.penalty,
    c.grid - p >= 2 || p <= 3,
    p <= 5 && !r.penalty,
    p === 1 && r.best > 0 && rows.every((a) => !a.best || a.best >= r.best),
  ][c.tier];
  const bonus = achieved ? objective.bonus : 0;
  c.cash += bonus;
  rows.forEach((row, j) => {
    if (row.dnf) return;
    c.stats[row.id] += points[j] || 0;
    if (!j) c.wins[row.id]++;
    if (j < 3) c.podiums[row.id]++;
    c.best[row.id] = Math.min(c.best[row.id] || 99, j + 1);
  });
  c.wear = clamp(c.wear + Math.ceil((damage * 0.6 + 3) * (1 - c.parts[3] * 0.12)));
  c.trust +=
    (good ? 6 : -3) + (clean ? 3 : 0) - Math.min(9, hits * 2) - (r.dnf ? 7 : 0) - Math.floor(r.penalty / 5);
  c.bond += clean ? 3 : -2;
  c.rep += r.dnf ? -5 : (p <= 3 ? 6 : p <= mate ? 3 : -1) - Math.floor(r.penalty / 5);
  c.cash += Math.max(
    0,
    Math.round((pay(c.team) * (r.dnf ? 0.25 : 1) + score * 27 - hits * 80 - r.penalty * 15) * (1 + c.tier * 0.22)),
  );
  c.xp += r.dnf ? 25 : 110 + score * 6 + (clean ? 65 : 0);
  if (eventId(c) === 3) {
    if (!c.decision) c.trust += clean ? 8 : -6;
    else if (p <= 3 && !r.dnf) c.cash += 900;
    else c.rep -= 3;
  }
  if (eventId(c) === 7 && !c.decision) c.rep += p < mate && !r.dnf ? 6 : -6;
  c.licence = clamp(c.licence + (clean ? -2 : Math.ceil(r.penalty / 5)), 0, 12);
  c.drop = c.licence >= 6 ? 3 : 0;
  if (c.licence >= 12) {
    c.drop = count(c) - 1;
    c.licence = 6;
    notes.push('Licence review · start next race at the back');
  } else if (c.drop) notes.push('Three-place grid penalty next round');
  c.trust = clamp(c.trust);
  c.bond = clamp(c.bond);
  c.rep = clamp(c.rep);
  notes.push(good ? 'Team target met' : 'Team target missed', clean ? 'Clean race' : hits + ' contacts');
  c.history.push({
    season: c.season,
    tier: c.tier,
    team: c.team,
    track: venue(c),
    grid: c.grid,
    place: p,
    points: score,
    hits,
    penalty: r.penalty,
    dnf: r.dnf,
    trust: c.trust - oldTrust,
    cash: c.cash - oldCash,
    results: rows,
    note: notes.join(' · '),
    bonus,
  });
  c.round++;
  c.active = false;
  c.grid = 0;
  c.decision = -1;
  c.brief = '';
  c.tyre = rain(c) ? 2 : 0;
  if (seasonEnd(c)) {
    c.archive.push({ year: c.season, tier: c.tier, team: c.team, place: place(c), points: c.stats[player] });
    if (place(c) === 1 && c.stats[player] > 0) {
      c.champions.push(classes[c.tier]);
      c.champion = c.tier === 4;
    }
  }
}
