import {
  afterRace, aim, award, boost, firstFame, interest, OFFER, own, post, renown, review, rpShare, golds, rumour, roles, sessionsFor, shuffle, sign, terms, visit, wire,
  type Deal, type Post, type Visit, type Wire,
} from './season';
export * from './season';
import { entries, people, personAt, type RealTeam } from './data';
export type { RealTeam } from './data';
import { holdsSeat, recognition } from './record';
export const classes = ['Karting', 'F4', 'F3', 'F2', 'F1'];
export const series = ['European Kart Championship', 'Italian F4 Championship', 'FIA Formula 3', 'FIA Formula 2', 'F1 World Championship'];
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
  ['it-1972', 'it-1951', 'it-1922', 'it-1953', 'it-1914'],
  ['au-1953', 'bh-2002', 'mc-1929', 'es-1991', 'at-1969', 'gb-1948', 'be-1925', 'hu-1986', 'it-1922', 'es-2026'],
  ['au-1953', 'bh-2002', 'sa-2021', 'mc-1929', 'es-1991', 'at-1969', 'gb-1948', 'be-1925', 'hu-1986', 'it-1922', 'es-2026', 'az-2016', 'qa-2004', 'ae-2009'],
  [
    'au-1953', 'cn-2004', 'jp-1962', 'bh-2002', 'sa-2021', 'us-2022', 'ca-1978', 'mc-1929',
    'es-1991', 'at-1969', 'gb-1948', 'be-1925', 'hu-1986', 'nl-1948', 'it-1922', 'es-2026',
    'az-2016', 'sg-2008', 'us-2012', 'mx-1962', 'br-1940', 'us-2023', 'qa-2004', 'ae-2009',
  ],
];
export const tracks: Record<string, string> = {
  k1: 'Lonato',
  k2: 'Genk',
  k3: 'Kristianstad',
  k4: 'Franciacorta',
  'it-1972': 'Misano',
  'it-1951': 'Vallelunga',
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
  'jp-1962': 'Suzuka',
  'sa-2021': 'Jeddah',
  'es-2026': 'Madrid',
  'us-2023': 'Las Vegas',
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
  '#c9ced6',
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
  'Meridian',
];
export const power = (i: number) => [0, 0.014, 0.023, 0.006, 0.015, 0.025, -0.008, 0.009, 0.032, 0.036, -0.012][i];
/** The real entry behind a team slot. The data files follow the strength of the slots. */
export const teamOf = (tier: number, i: number): RealTeam => entries[tier][i];
/** Kart entries (fan liveries). The index matches the contract team. */
export const kartTeams = entries[0].map((t) => ({ name: t.name, mark: t.mark, sponsor: t.sponsors[0], partner: t.sponsors[1], paint: t.paint, trim: t.trim }));
export const teamName = (tier: number, i: number) => teamOf(tier, i)?.name ?? teams[i];
export const teamPaint = (tier: number, i: number) => teamOf(tier, i)?.paint ?? colors[i];

/** The team colour for bars, dots and flags on the dark menus: near-black paint gives way to the second colour, dark paint is lifted. */
const tints = new Map<string, string>();
export function teamTint(tier: number, i: number) {
  const paint = teamPaint(tier, i), old = tints.get(paint);
  if (old) return old;
  const rgb = (hex: string) => hex.slice(1).match(/../g)!.map((s) => parseInt(s, 16));
  const light = (c: number[]) => c.reduce((a, x, k) => a + (x / 255) ** 2.2 * [0.2126, 0.7152, 0.0722][k], 0);
  let c = rgb(paint);
  if (light(c) < 0.04) c = rgb(teamOf(tier, i)?.trim ?? paint);
  while (light(c) < 0.11) c = c.map((x) => Math.min(255, Math.round(x * 1.08 + 5)));
  const tint = '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
  tints.set(paint, tint);
  return tint;
}

/** How a driver looks. Every number is an index into the lists in look.ts. */
export type Look = {
  face: number; skin: number; eyes: number; hair: number; hairColour: number; brows: number; beard: number;
  /** 0 bare head, 1 team cap, 2 helmet on */
  headwear: number;
  /** helmet design and its three colours; empty colours follow the team */
  helmet: number; paint: [string, string, string];
  visor: number; gloves: number;
  /** racing number, 2 to 99 */
  number: number;
};
export const defaultLook = (): Look => ({
  face: 0, skin: 2, eyes: 0, hair: 1, hairColour: 1, brows: 1, beard: 0, headwear: 0, helmet: 0, paint: ['', '', ''], visor: 0, gloves: 0, number: 27,
});
/** Another person in a seat: online races put real players in the field. Never saved. */
export type Guest = { name: string; nation: string; look: Look };

/** The first ones are made up: races driven before the real field arrived still show them. */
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
  'D. Novak',
  'H. Berg',
  // the rest wait for a seat
  'F. Moreau',
  'K. Hayashi',
  'V. Sokolov',
  'G. Almeida',
  'B. Okafor',
  'W. Lindqvist',
  'S. Kowalski',
  'D. O’Brien',
  'M. Rinaldi',
  'C. Herrera',
  'Z. Kaya',
  'J. Whitlock',
  'T. Vermeer',
  'E. Ndiaye',
];
export const invented = drivers.length;
drivers.push(...people.map((p) => p.driver.name));
/** Country of each driver above. */
export const nations =
  'KR CR JP AR DE LB PT IN IT GB BR BD AT NL HK FR GB CO DK GH CZ NO FR JP UA BR NG SE PL IE IT MX TR US NL SN'.split(' ').concat(people.map((p) => p.driver.nation));
/** The real person behind a driver index, with the series they come from. */
export const realDriver = (k: number) => people[k - invented];
/** Who sits where at the start. The quicker of the two is your team-mate if you take the other seat. */
export function lineup(tier: number): number[] {
  const seats = zeros().map((_, i) => i);
  entries[tier].forEach((_, i) => {
    const pair = teamOf(tier, i).drivers.slice(0, 2).sort((a, b) => a.skill - b.skill);
    pair.forEach((d, j) => (seats[i * 2 + j] = invented + personAt(d.name)));
  });
  return seats;
}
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
  rp?: number;
  xp?: number;
  rival?: { id: number; you: number; them: number };
  sprint?: Result[];
  /** points from the sprint of that weekend */
  sprintScore?: number;
  seats?: number[]; // who sat in which car
  wet?: boolean;
  fast?: boolean;
  golds?: number;
  laps?: number;
  km?: number;
};
export type Assists = {
  steer: boolean; // yaw damping and counter-steer help
  brake: boolean; // automatic braking for corners
  traction: boolean;
  line: number; // 0 off, 1 corners only, 2 full
  aero: boolean; // straight mode opens by itself
  energy: boolean; // battery deployment by itself
  flashbacks: number; // rewinds per race
};
export type Job = { id: string; ready: number; safe?: boolean };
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
  // Added with the 2026 rules. upgrade() fills them in on older saves.
  v: number;
  ai: number;
  distance: number;
  assists: Assists;
  rp: number;
  tech: string[];
  jobs: Job[];
  practice: Partial<Record<ProgrammeId, number>>;
  sprinted: boolean;
  rival: { id: number; you: number; them: number; rounds: number };
  rivalsBeaten: number;
  sprintNote: string;
  /** points from this weekend's sprint, added to the race report */
  sprintGot?: number;
  brief: string;
  archive: { year: number; tier: number; team: number; place: number; points: number; teamTitle?: boolean }[];
  // Added with contracts and the driver market (v3).
  seats: number[]; // driver index in each car
  deal: Deal;
  fame: number[]; // interest of each team, 0 to 100
  met: number[];
  metRound: number;
  talks: Record<number, { ask: number; ok: boolean }>;
  visit?: Visit;
  perk: number[]; // earned from specialists, by department
  fac: number[]; // factory level by department
  sessions: number;
  badges: string[];
  built: number;
  inbox: Post[];
  wire: Wire[];
  moves: [string, string][];
  shift: number;
  rules: number; // upgrades lost to this season's regulations
  // Added with driver customisation and online racing (v4).
  look: Look;
  guests?: Record<number, Guest>;
};
const zeros = () => Array(22).fill(0) as number[];
export const defaultAssists = (): Assists => ({
  steer: true, brake: false, traction: true, line: 1, aero: false, energy: false, flashbacks: 3,
});
const modern = (level: number) => ({
  v: 2,
  ai: [25, 55, 80, 100][level] ?? 55,
  distance: 0,
  assists: defaultAssists(),
  rp: 0,
  tech: [] as string[],
  jobs: [] as Job[],
  practice: {},
  sprinted: false,
  rival: { id: -1, you: 0, them: 0, rounds: 0 },
  rivalsBeaten: 0,
  sprintNote: '',
});
const latest = (tier: number) => ({
  v: 5, look: defaultLook(), seats: lineup(tier), met: [] as number[], metRound: -1, talks: {}, visit: undefined, perk: [0, 0, 0, 0], fac: [0, 0, 0, 0],
  sessions: 0, badges: [] as string[], built: 0, inbox: [] as Post[], wire: [] as Wire[], moves: [] as [string, string][], shift: 0, rules: 0,
});
/** Bring a save from before the 2026 rules up to date. Returns true when a paused race can no longer resume. */
export function upgrade(c: Career): boolean {
  if (c.v === 5) return false;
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
  if (c.v !== 2) modernise(c);
  // keep the weekend's decision pointing at the same question
  const base = c.history.length + 2 * c.tier, event = base % 8;
  Object.assign(c, latest(c.tier));
  c.shift = c.decision >= 0 ? (event - (base % incidents.length) + incidents.length) % incidents.length : 0;
  c.sessions = Math.min(2, Object.keys(c.practice).length);
  c.built = c.tech.length;
  c.fame = firstFame(c);
  sign(c);
  award(c);
  c.inbox = [];
}
function modernise(c: Career) {
  const old = c.parts?.reduce((a, b) => a + b, 0) ?? 0;
  const assist = c.assist;
  Object.assign(c, modern(c.level));
  c.assists.steer = assist;
  c.rp = old * 400;
  for (const list of [c.stats, c.wins, c.podiums, c.best]) while (list.length < 22) list.push(0);
  c.round = Math.min(c.round, calendars[c.tier].length);
  if (c.grid > count(c)) c.grid = count(c);
  pickRival(c);
}
export function start(name: string, nation: string, team: number, level: number): Career {
  const c = {
    ...modern(level),
    ...latest(0),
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
  } as unknown as Career;
  c.fame = firstFame(c);
  sign(c);
  c.rival.id = me(c) + 1;
  return c;
}
export const count = (c: Career) => [10, 12, 20, 22, 22][c.tier];
export const me = (c: Career) => c.team * 2;
export const driverAt = (c: Career, i: number) => c.seats[i];
export const nameOf = (c: Career, i: number) => (i === me(c) ? c.name : c.guests?.[i]?.name ?? drivers[c.seats[i]]);
/** The look of whoever sits in car i. AI drivers get a fixed one from their driver index. */
export function lookOf(c: Career, i: number): Look {
  if (i === me(c)) return c.look;
  if (c.guests?.[i]) return c.guests[i].look;
  return driverLook(c.seats[i]);
}
export function driverLook(k: number): Look {
  const pick = (salt: number, n: number) => Math.floor(fixedNoise(k * 3.31 + salt) * n) % n;
  const real = realDriver(k), l = real?.driver.look;
  // the youngest series only ever show people with the helmet on
  if (real) return {
    face: pick(1, 6), skin: l?.skin ?? pick(2, 8), eyes: l?.eyes ?? pick(3, 5), hair: l?.hair ?? pick(4, 8), hairColour: l?.hairColour ?? pick(5, 7), brows: 1, beard: l?.beard ?? 0,
    headwear: real.tier < 3 ? 2 : pick(9, 3) === 0 ? 1 : 0, helmet: pick(10, 8), paint: [...real.driver.helmet], visor: pick(11, 5), gloves: 0, number: real.driver.number % 100 || 100 - (k % 60),
  };
  return { face: pick(1, 6), skin: pick(2, 8), eyes: pick(3, 5), hair: pick(4, 8), hairColour: pick(5, 7), brows: pick(6, 3), beard: pick(7, 9) < 5 ? 0 : pick(8, 5), headwear: pick(9, 3) === 0 ? 1 : 0, helmet: pick(10, 8), paint: ['', '', ''], visor: pick(11, 5), gloves: 0, number: 11 + k };
}
/** Racing number on car i. The player and guests choose theirs; nobody else may share it. */
export function numberOf(c: Career, i: number): number {
  if (i === me(c) || c.guests?.[i]) return lookOf(c, i).number;
  const taken = new Set([c.look.number, ...Object.values(c.guests ?? {}).map((g) => g.look.number)]);
  // drivers of this series keep theirs, newcomers from below take a free one
  const guest = (j: number) => Number(realDriver(c.seats[j])?.tier !== c.tier);
  for (const j of gridList(c).filter((j) => j !== me(c) && !c.guests?.[j]).sort((a, b) => guest(a) - guest(b) || a - b)) {
    let n = driverLook(c.seats[j]).number;
    while (taken.has(n)) n = n > 97 ? 2 : n + 1;
    if (j === i) return n;
    taken.add(n);
  }
  return 2;
}
/** Names as they were on the day, since drivers change teams. */
export const nameIn = (c: Career, r: Report, i: number) =>
  i === r.team * 2 ? c.name : drivers[r.seats?.[i] ?? (i + r.tier * 3) % 22];
export const venue = (c: Career) => calendars[c.tier][c.round];
export const distances = ['Short', 'Medium', 'Long'];
export const laps = (c: Career, sprint = false) => {
  const base = [5, 3, 4, 5, 5][c.tier] * [1, 1.6, 2.6][c.distance ?? 0];
  return Math.max(2, Math.round(sprint ? base * 0.5 : base));
};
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
  seasonEnd(c) && place(c) <= goals[c.tier] && c.trust >= 30 && c.licence < 10 && c.drop < count(c) - 1 && c.stats[me(c)] > 0;
export const nextTier = (c: Career) => Math.min(4, c.tier + Number(promoted(c)));
export const target = (i: number) => [6, 4, 3, 5, 4, 3, 7, 5, 2, 2, 8][i];
export const pay = (i: number) => [850, 650, 480, 760, 580, 440, 1100, 700, 420, 380, 1200][i];
export const cost = (c: Career, i: number) => 600 * (1 + c.parts[i]) * (1 + 0.35 * c.tier);
export const repairCost = (c: Career) => Math.ceil(c.wear * (10 + c.tier * 4));
export function noise(c: Career, i: number) {
  const n = Math.sin(c.seed * 0.815 + c.season * 151 + c.round * 51 + i * 72.14) * 41993;
  return n - Math.floor(n);
}
export const rain = (c: Career) =>
  !['bh-2002', 'qa-2004', 'ae-2009'].includes(venue(c)) && noise(c, 71) < 0.21;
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
  ['Another team’s manager is on your flight.', 'Change seats and talk · +8 interest from them, −3 trust', 'Keep your headphones on · +5 trust'],
  ['The factory offers to work through the weekend.', 'Pay the overtime · −400 cr, +90 RP', 'Send everyone home · +4 trust'],
  ['Your rival tells the press you got lucky.', 'Answer back · rivalry points count double', 'Let it go · +3 reputation'],
  ['A karting school asks for a morning of your time.', 'Go along · +6 reputation, one less practice session', 'Stay in the simulator · +80 XP'],
];
/** What the first answer costs, by question. */
export const incidentCost = (id: number) => ({ 0: 250, 6: 350, 9: 400 })[id] ?? 0;
export const eventId = (c: Career) => (c.history.length + 2 * c.tier + c.shift) % incidents.length;
/** The team behind the seat on the plane: the keenest one that is not yours. */
export const suitor = (c: Career) =>
  teams.slice(0, count(c) / 2).map((_, i) => i).filter((i) => i !== c.team).sort((a, b) => c.fame[b] - c.fame[a])[0];
export function decide(c: Career, pick: number) {
  if (c.decision !== -1 || seasonEnd(c)) return;
  const id = eventId(c);
  if (!pick && c.cash < incidentCost(id)) return;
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
      if (pick) renown(c, 5);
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
    case 8:
      if (pick) c.trust += 5;
      else {
        c.fame[suitor(c)] = clamp(c.fame[suitor(c)] + 8);
        c.trust -= 3;
      }
      break;
    case 9:
      if (pick) c.trust += 4;
      else {
        c.cash -= 400;
        c.rp += 90;
      }
      break;
    case 10:
      if (pick) renown(c, 3);
      break;
    case 11:
      if (pick) c.xp += 80;
      else {
        renown(c, 6);
        c.sessions++;
      }
      break;
  }
  c.trust = clamp(c.trust);
  c.bond = clamp(c.bond);
  c.rep = clamp(c.rep);
}
/** Teams ready to sign you for next season, keenest first. There are always at least two. */
export function offers(c: Career) {
  const size = [5, 6, 10, 11, 11][nextTier(c)];
  const list = teams.slice(0, size).map((_, i) => i).sort((a, b) => interest(c, b) - interest(c, a));
  // a team you are talking to stays at the table; your own lets you go below the rating it asks for
  const keen = list.filter((i) => !!c.talks[i] || (own(c, i) ? c.trust >= 35 && c.deal.review !== 3 && holdsSeat(c) : interest(c, i) >= OFFER));
  for (const i of [0, 3, 6, 4, 1]) if (keen.length < 2 && i < size && !own(c, i) && !keen.includes(i)) keen.push(i);
  return keen;
}
export function contract(c: Career, team: number) {
  if (!seasonEnd(c) || !offers(c).includes(team)) return;
  const tier = nextTier(c), moved = !own(c, team);
  // unfinished upgrades are paid back
  for (const j of c.jobs) c.rp += techCost(c, techById.get(j.id)!);
  const seats = shuffle(c, team, tier);
  if (tier !== c.tier) {
    c.parts = [0, 0, 0, 0];
    c.tech = [];
    c.jobs = [];
    c.wear = 0;
    c.cash += 1800;
    c.perk = [0, 0, 0, 0];
  }
  // terms look at the team you are leaving, so agree them before moving
  const talks = c.talks, met = c.met, deal = terms(c, team, tier);
  if (moved) {
    // the factory belongs to the team you leave
    c.fac = [0, 0, 0, 0];
    if (tier === c.tier) c.fame[c.team] = clamp(c.trust - 8);
    c.trust = Math.round(clamp(44 + c.rep * 0.22));
    c.bond = 48;
  } else c.trust = clamp(c.trust + 12);
  if (tier === c.tier) {
    // new rules every season: advanced parts start again, and a new team only keeps the basics
    const kept = c.tech.length;
    c.tech = c.tech.filter((id) => techById.get(id)!.col <= (moved ? 0 : 1));
    c.jobs = [];
    c.rp = Math.min(c.rp, 1500);
    c.rules = kept - c.tech.length;
  } else c.rules = 0;
  c.team = team;
  c.tier = tier;
  c.seats = seats;
  c.season++;
  c.round = 0;
  c.stats = zeros();
  c.wins = zeros();
  c.podiums = zeros();
  c.best = zeros();
  c.practice = {};
  c.sessions = 0;
  c.sprinted = false;
  c.metRound = -1;
  c.talks = talks;
  c.met = met;
  sign(c);
  Object.assign(c.deal, deal);
  c.tyre = rain(c) ? 2 : 0;
  pickRival(c);
  visit(c);
  wire(c, 'Contract', c.name + (moved ? ' joins ' : ' stays with ') + teamName(c.tier, team), roles[c.deal.role] + ', target P' + c.deal.target + '.');
  if (c.rules) wire(c, 'Regulations', 'New rules reset ' + c.rules + ' upgrades', 'Every team redevelops its advanced parts. Up to 1,500 RP carries over.');
  for (const [title, body] of c.moves) wire(c, 'Transfer', title, body);
  award(c);
}
export function classify(c: Career, rows: Result[], hits: number, damage: number) {
  if (!c.active || seasonEnd(c)) return;
  const player = me(c),
    r = rows.find((a) => a.id === player)!;
  const p = rows.indexOf(r) + 1,
    mate = rows.findIndex((a) => a.id === player + 1) + 1;
  const good = !r.dnf && p <= aim(c),
    clean = !hits && !r.penalty && !r.dnf;
  const score = r.dnf ? 0 : points[p - 1] || 0;
  const oldXp = c.xp;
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
  c.wear = clamp(c.wear + Math.ceil((damage * 0.6 + 3) * (1 - perf(c).tough * 0.12)));
  // one race weighs less in a long season
  c.trust += Math.round(
    ((good ? 6 : -3) + (clean ? 3 : 0) - Math.min(6, hits * 2) - (r.dnf ? 5 : 0) - Math.floor(r.penalty / 5)) *
      clamp(10 / calendars[c.tier].length, 0.5, 1),
  );
  c.bond += clean ? 3 : -2;
  c.rep += r.dnf ? -5 : (p <= 3 ? 6 : p <= mate ? 3 : -1) - Math.floor(r.penalty / 5);
  c.cash += Math.max(
    0,
    Math.round((c.deal.pay * (r.dnf ? 0.25 : 1) + score * 27 - hits * 80 - r.penalty * 15) * (1 + c.tier * 0.22)),
  );
  c.xp += r.dnf ? 25 : 110 + score * 6 + (clean ? 65 : 0);
  if (eventId(c) === 3) {
    if (!c.decision) c.trust += clean ? 8 : -6;
    else if (p <= 3 && !r.dnf) c.cash += 900;
    else c.rep -= 3;
  }
  if (eventId(c) === 7 && !c.decision) c.rep += p < mate && !r.dnf ? 6 : -6;
  const rpWon = raceRp(c, score, clean);
  c.rp += rpWon;
  const duel = scoreRival(c, rows, notes);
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
  notes.push(good ? 'Team target met' : 'Team target missed', clean ? 'Clean race' : hits + (hits === 1 ? ' contact' : ' contacts'));
  c.history.push({
    season: c.season,
    tier: c.tier,
    team: c.team,
    track: venue(c),
    grid: c.grid,
    place: p,
    points: score,
    sprintScore: c.sprintGot ?? 0,
    hits,
    penalty: r.penalty,
    dnf: r.dnf,
    trust: c.trust - oldTrust,
    cash: c.cash - oldCash,
    results: rows,
    note: notes.join(' · '),
    bonus,
    rp: rpWon,
    xp: c.xp - oldXp,
    rival: duel,
    seats: c.seats.slice(),
    wet: rain(c),
    fast: !r.dnf && r.best > 0 && rows.every((a) => !a.best || a.best >= r.best),
    golds: golds(c),
  });
  c.practice = {};
  afterRace(c, c.history[c.history.length - 1]);
  c.round++;
  c.shift = 0;
  c.sessions = 0;
  finishJobs(c, notes);
  c.history[c.history.length - 1].note = notes.join(' · ');
  c.sprinted = false;
  c.sprintNote = '';
  c.sprintGot = 0;
  c.active = false;
  c.grid = 0;
  c.decision = -1;
  c.brief = '';
  c.tyre = rain(c) ? 2 : 0;
  if (seasonEnd(c)) {
    const sums = teams.map((_, i) => (c.stats[i * 2] ?? 0) + (c.stats[i * 2 + 1] ?? 0));
    c.archive.push({ year: c.season, tier: c.tier, team: c.team, place: place(c), points: c.stats[player], teamTitle: sums[c.team] > 0 && sums[c.team] === Math.max(...sums) });
    if (place(c) === 1 && c.stats[player] > 0) {
      c.champions.push(classes[c.tier]);
      c.champion ||= c.tier === 4;
    }
  }
  review(c);
  award(c);
  visit(c);
}
/** The player's part of the team's attention, 15 to 85. It opens the perks listed in record.ts. */
export const share = (c: Career) => recognition(c).you;
export const slots = (c: Career) => { const s = share(c); return s >= 50 ? 3 : s >= 35 ? 2 : 1; };
/** Resource points for a race: the result, a clean run, and more for teams further down the standings. */
export function raceRp(c: Career, score: number, clean: boolean) {
  return Math.round((90 + score * 11 + (clean ? 45 : 0) + 7 * (teamPlace(c) - 1)) * rpShare(c) * (share(c) >= 65 ? 1.1 : share(c) >= 45 ? 1.05 : 1));
}
export function teamPlace(c: Career, team = c.team) {
  const sum = (i: number) => c.stats[i * 2] + c.stats[i * 2 + 1];
  return 1 + teams.slice(0, count(c) / 2).filter((_, i) => sum(i) > sum(team)).length;
}

// ---------------------------------------------------------------- 2026 rules
/** Sprint weekends: a half-distance race before the Grand Prix, points for the top eight. */
export const sprintRounds: Record<number, string[]> = {
  3: ['bh-2002', 'at-1969', 'be-1925', 'it-1922'],
  4: ['cn-2004', 'us-2022', 'ca-1978', 'gb-1948', 'nl-1948', 'sg-2008'],
};
export const isSprint = (c: Career) => !seasonEnd(c) && !!sprintRounds[c.tier]?.includes(venue(c));
export const sprintPoints = [8, 7, 6, 5, 4, 3, 2, 1];

export type ProgrammeId = 'track' | 'tyre' | 'energy' | 'quali' | 'race';
export type Programme = { id: ProgrammeId; name: string; brief: string; how: string; from: number };
export const programmes: Programme[] = [
  { id: 'track', name: 'Track acclimatisation', brief: 'Learn the racing line', how: 'Drive through the gates at each apex, at a good pace', from: 0 },
  { id: 'tyre', name: 'Tyre management', brief: 'Keep the tyres alive at race pace', how: 'Stay under the wear target for two laps', from: 0 },
  { id: 'quali', name: 'Qualifying pace', brief: 'Set a time worthy of the front rows', how: 'Beat the target lap time', from: 0 },
  { id: 'energy', name: 'Energy management', brief: 'Harvest and deploy the battery', how: 'Finish the lap fast with charge to spare', from: 3 },
  { id: 'race', name: 'Race strategy', brief: 'Prove a consistent long run', how: 'Hold the average pace over three laps', from: 1 },
];
export const programmesFor = (c: Career) => programmes.filter((p) => c.tier >= p.from);
export const grades = ['Not run', 'Bronze', 'Silver', 'Gold'];
/** Resource points for a grade. Repeating a programme only pays the improvement. */
export const programmeRp = (c: Career, grade: number) => Math.round([0, 20, 40, 65][grade] * (1 + c.tier * 0.12));
export function finishPractice(c: Career, id: ProgrammeId, grade: number) {
  c.sessions++;
  const before = c.practice[id] ?? 0;
  if (grade <= before) return 0;
  const won = programmeRp(c, grade) - programmeRp(c, before);
  c.practice[id] = grade;
  c.rp += won;
  c.xp += 12 * (grade - before);
  return won;
}
/** Set-up confidence from practice: up to 1.2% more grip for the weekend. */
export const confidence = (c: Career) =>
  clamp(Object.values(c.practice).reduce((a, g) => a + (g ?? 0), 0) / (3 * sessionsFor(c)), 0, 1);

export type Effects = { power: number; drag: number; grip: number; aero: number; brake: number; energy: number; tyre: number; tough: number };
export type Tech = {
  id: string; dept: number; row: number; col: number; name: string; note: string;
  needs: string[]; rp: number; rounds: number; from: number; fx: Partial<Effects>;
};
export const departments = ['Aerodynamics', 'Chassis', 'Power unit', 'Durability'];
const T = (id: string, dept: number, col: number, row: number, name: string, note: string, needs: string[], rp: number, rounds: number, fx: Partial<Effects>, from = 0): Tech =>
  ({ id, dept, col, row, name, note, needs, rp, rounds, fx, from });
/** Four departments, six upgrades each. col is the depth in the tree, row the branch. */
export const techTree: Tech[] = [
  T('a1', 0, 0, 0, 'Bodywork seals', 'Cleaner airflow round the nose', [], 180, 1, { aero: 0.8 }),
  T('a2', 0, 1, 0, 'Front wing profile', 'More front downforce', ['a1'], 320, 1, { aero: 1.2 }, 1),
  T('a3', 0, 1, 1, 'Low-drag bodywork', 'Higher top speed', ['a1'], 300, 1, { drag: 1.1 }),
  T('a4', 0, 2, 0, 'Floor edge', 'Large downforce gain', ['a2'], 560, 2, { aero: 1.9 }, 1),
  T('a5', 0, 2, 1, 'Active aero actuators', 'Less drag in straight mode', ['a3'], 540, 2, { drag: 1.7 }, 1),
  T('a6', 0, 3, 0, 'Diffuser concept', 'The full aerodynamic package', ['a4', 'a5'], 980, 3, { aero: 2.4, drag: 0.8 }, 1),
  T('c1', 1, 0, 0, 'Axle and geometry', 'Sharper turn-in', [], 180, 1, { grip: 0.8 }),
  T('c2', 1, 1, 0, 'Suspension kinematics', 'More mechanical grip', ['c1'], 320, 1, { grip: 1.1 }),
  T('c3', 1, 1, 1, 'Brake ducts', 'Shorter braking distance', ['c1'], 300, 1, { brake: 2.2 }),
  T('c4', 1, 2, 0, 'Weight saving', 'Quicker everywhere', ['c2'], 560, 2, { grip: 1, power: 0.7 }),
  T('c5', 1, 2, 1, 'Carbon brakes', 'Later braking', ['c3'], 520, 2, { brake: 3 }),
  T('c6', 1, 3, 0, 'Second-spec chassis', 'The full mechanical package', ['c4', 'c5'], 980, 3, { grip: 1.9, brake: 1.6 }),
  T('p1', 2, 0, 0, 'Engine mapping', 'Better acceleration', [], 180, 1, { power: 0.8 }),
  T('p2', 2, 1, 0, 'Combustion upgrade', 'More power', ['p1'], 340, 1, { power: 1.2 }),
  T('p3', 2, 1, 1, 'Intake and exhaust', 'Better top end', ['p1'], 300, 1, { power: 0.6, drag: 0.6 }),
  T('p4', 2, 2, 0, 'Turbo efficiency', 'Large power gain', ['p2'], 580, 2, { power: 1.8 }),
  T('p5', 2, 2, 1, 'Battery cells', 'Store and recover more energy', ['p3'], 540, 2, { energy: 16 }, 3),
  T('p6', 2, 3, 0, 'Second-spec power unit', 'The full power unit package', ['p4'], 980, 3, { power: 2.2, energy: 8 }),
  T('d1', 3, 0, 0, 'Reinforced mounts', 'Less damage in contact', [], 160, 1, { tough: 0.8 }),
  T('d2', 3, 1, 0, 'Cooling', 'Less wear between rounds', ['d1'], 280, 1, { tough: 1 }),
  T('d3', 3, 1, 1, 'Tyre temperature control', 'Tyres last longer', ['d1'], 300, 1, { tyre: 7 }),
  T('d4', 3, 2, 0, 'Quality control', 'Upgrades fail less often', ['d2'], 460, 2, { tough: 0.8 }),
  T('d5', 3, 2, 1, 'Camber control', 'Much longer tyre life', ['d3'], 520, 2, { tyre: 10 }),
  T('d6', 3, 3, 0, 'Endurance package', 'The full durability package', ['d4', 'd5'], 860, 3, { tough: 1.4, tyre: 6 }),
];
export const techById = new Map(techTree.map((t) => [t.id, t]));
export const techFor = (c: Career) => techTree.filter((t) => c.tier >= t.from);
export const techCost = (c: Career, t: Tech) =>
  Math.round((t.rp * (0.75 + 0.2 * c.tier) * (1 - 0.07 * c.fac[t.dept]) * [1, 0.7, 0.5][c.perk[t.dept]] * (share(c) >= 60 ? 0.9 : 1)) / 5) * 5;
export type TechState = 'done' | 'building' | 'ready' | 'short' | 'locked';
export function techState(c: Career, t: Tech): TechState {
  if (c.tech.includes(t.id)) return 'done';
  if (c.jobs.some((j) => j.id === t.id)) return 'building';
  // A requirement that this category does not use never blocks the branch.
  if (t.needs.some((id) => c.tier >= techById.get(id)!.from && !c.tech.includes(id))) return 'locked';
  return c.rp >= techCost(c, t) && c.jobs.length < slots(c) ? 'ready' : 'short';
}
export function research(c: Career, id: string) {
  const t = techById.get(id);
  if (!t || c.grid || seasonEnd(c) || techState(c, t) !== 'ready') return false;
  c.rp -= techCost(c, t);
  c.jobs.push({ id, ready: c.round + t.rounds, safe: c.perk[t.dept] === 2 });
  c.perk[t.dept] = 0;
  return true;
}
export const rushCost = (c: Career, job: Job) => 350 * (1 + 0.35 * c.tier) * Math.max(1, job.ready - c.round) * (share(c) >= 40 ? 0.85 : 1);
/** Pay the factory overtime: the part is tested and, if it passes, fitted for this round. Returns what happened. */
export function rush(c: Career, id: string): string {
  const job = c.jobs.find((j) => j.id === id);
  if (!job || c.grid || seasonEnd(c) || c.cash < rushCost(c, job)) return '';
  c.cash -= Math.round(rushCost(c, job));
  const notes: string[] = [];
  deliver(c, job, notes);
  return notes[0];
}
export const failRisk = (c: Career, dept: number) =>
  c.perk[dept] === 2 ? 0 : Math.max(0.01, ((c.tech.includes('d4') ? 0.05 : 0.14) - 0.035 * c.fac[dept]) * (share(c) >= 55 ? 0.67 : 1));
function finishJobs(c: Career, notes: string[]) {
  for (const job of c.jobs.filter((j) => j.ready <= c.round)) deliver(c, job, notes);
}
function deliver(c: Career, job: Job, notes: string[]) {
  c.jobs = c.jobs.filter((j) => j !== job);
  const t = techById.get(job.id)!;
  if (!job.safe && noise(c, 300 + job.id.charCodeAt(0) * 7 + job.id.charCodeAt(1)) < failRisk(c, t.dept)) {
    c.rp += Math.round(techCost(c, t) * 0.6);
    notes.push(t.name + ' failed testing, most RP refunded');
  } else {
    c.tech.push(job.id);
    c.built++;
    notes.push(t.name + ' fitted');
  }
}
/** Everything the driver's car gains from development. Values are percentages. */
export function perf(c: Career): Effects {
  const sum: Effects = { power: 0, drag: 0, grip: 0, aero: 0, brake: 0, energy: 0, tyre: 0, tough: 0 };
  for (const id of c.tech) {
    const fx = techById.get(id)?.fx ?? {};
    for (const k of Object.keys(fx) as (keyof Effects)[]) sum[k] += fx[k]!;
  }
  return sum;
}
/** Car performance by department for every team, 0 to 100, for the comparison charts. */
export function teamRating(c: Career, team: number) {
  const mine = team === c.team,
    fx = perf(c);
  const base = 62 + power(team) * 620;
  const grow = mine ? 0 : rivalGrowth(c, team) * 520;
  const vary = (k: number) => (fixedNoise(team * 9 + k) - 0.5) * 11;
  const extra = [fx.aero * 2 + fx.drag * 1.4, fx.grip * 3 + fx.brake * 0.6, fx.power * 2.4 + fx.energy * 0.12, fx.tough * 2.4 + fx.tyre * 0.4];
  return departments.map((_, k) => Math.round(clamp(base + vary(k) + (mine ? extra[k] : grow), 20, 99)));
}
/** Rival teams bring upgrades through the season too, some faster than others. */
export const rivalGrowth = (c: Career, team: number) =>
  0.028 * (c.round / calendars[c.tier].length) * (0.45 + 0.75 * fixedNoise(team * 31 + c.season * 17));
export function fixedNoise(i: number) {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export type Rating = { pace: number; racecraft: number; awareness: number; experience: number; overall: number };
/** Driver ratings, 60 to 99. Yours moves with your last ten results. */
export function rating(c: Career, id: number): Rating {
  const tierLift = c.tier * 2.2;
  let pace: number, racecraft: number, awareness: number, experience: number;
  if (id === me(c)) {
    const runs = c.history.filter((r) => r.tier === c.tier).slice(-10);
    const n = Math.max(1, runs.length), field = count(c);
    const avg = (f: (r: Report) => number) => runs.reduce((a, r) => a + f(r), 0) / n;
    // accolades add to the rating for good
    pace = runs.length ? 94 - 26 * (avg((r) => r.grid) / field) : 70;
    racecraft = runs.length ? 78 + clamp(avg((r) => (r.dnf ? -4 : r.grid - r.place)) * 3, -14, 18) + (runs.some((r) => r.place === 1) ? 3 : 0) : 70;
    awareness = runs.length ? 95 - Math.min(28, avg((r) => r.hits * 5 + r.penalty * 0.9)) : 70;
    experience = 60 + Math.min(36, c.history.length * 1.1);
    pace += boost(c, 'pace'); racecraft += boost(c, 'racecraft'); awareness += boost(c, 'awareness'); experience += boost(c, 'experience');
  } else {
    const k = c.seats[id];
    // some years are better than others
    const year = c.season > 1 ? (fixedNoise(k * 5.1 + c.season * 9.7) - 0.5) * 4 : 0;
    // someone up from a lower series starts further back than their results there suggest
    const real = realDriver(k), skill = real ? clamp(real.driver.skill - 0.2 * (c.tier - real.tier), 0, 1) : fixedNoise(k * 3.7);
    const talent = 68 + tierLift + skill * 18 + power(id >> 1) * 110 + year;
    pace = talent + fixedNoise(k + 0.1) * 6;
    racecraft = talent + (fixedNoise(k + 7.3) - 0.4) * 12;
    awareness = talent + (fixedNoise(k + 13.9) - 0.4) * 12;
    experience = 62 + fixedNoise(k + 21.3) * 34;
  }
  const c99 = (x: number) => Math.round(clamp(x, 50, 99));
  pace = c99(pace); racecraft = c99(racecraft); awareness = c99(awareness); experience = c99(experience);
  return { pace, racecraft, awareness, experience, overall: Math.round(pace * 0.45 + racecraft * 0.25 + awareness * 0.15 + experience * 0.15) };
}

/** Rivalry: your teammate first, then whoever is closest in the standings. First to 10. */
export function pickRival(c: Career) {
  const list = order(c), at = list.indexOf(me(c));
  const others = [...list].sort((a, b) => Math.abs(list.indexOf(a) - at) - Math.abs(list.indexOf(b) - at));
  const near = [list[at - 1], list[at + 1], me(c) + 1, ...others].filter((id) => id !== undefined && id !== c.rival?.id && id !== me(c));
  c.rival = { id: c.round ? near[0] : me(c) + 1, you: 0, them: 0, rounds: 0 };
}
export const rivalTarget = 10;
function scoreRival(c: Career, rows: Result[], notes: string[]) {
  const r = c.rival;
  const mine = rows.findIndex((x) => x.id === me(c)), theirs = rows.findIndex((x) => x.id === r.id);
  if (theirs < 0) { pickRival(c); return undefined; }
  let you = 0, them = 0;
  if (mine < theirs) you += 2; else them += 2;
  const a = rows[mine].best || 1e9, b = rows[theirs].best || 1e9;
  if (a < b) you += 1; else them += 1;
  if (eventId(c) === 10 && !c.decision) { you *= 2; them *= 2; }
  r.you += you; r.them += them; r.rounds++;
  const result = { id: r.id, you, them };
  if (r.you >= rivalTarget || r.them >= rivalTarget) {
    if (r.you > r.them) {
      c.rivalsBeaten++; renown(c, 6); c.xp += 150;
      notes.push('Rivalry won against ' + nameOf(c, r.id));
      post(c, 'Rivalry', 'You beat ' + nameOf(c, r.id), r.you + ' to ' + r.them, '+6 reputation, +150 XP');
    } else {
      renown(c, -3);
      notes.push('Rivalry lost to ' + nameOf(c, r.id));
      post(c, 'Rivalry', nameOf(c, r.id) + ' beat you', r.them + ' to ' + r.you, '−3 reputation', true);
    }
    pickRival(c);
  }
  return result;
}

/** Paddock feed, newest first, written from what actually happened. */
export function news(c: Career): { tag: string; title: string; body: string }[] {
  const out: { tag: string; title: string; body: string }[] = [];
  const last = c.history[c.history.length - 1];
  const name = c.name;
  if (last && last.season === c.season && last.tier === c.tier) {
    const win = last.results[0], where = tracks[last.track];
    const winner = win.id === last.team * 2 ? name : nameIn(c, last, win.id);
    out.push({
      tag: 'Race report',
      title: win.id === last.team * 2 ? name + ' wins at ' + where : winner + ' takes victory at ' + where,
      body: last.dnf ? name + ' retired from the race.' : name + ' finished P' + last.place + ' from P' + last.grid + ' on the grid.',
    });
    if (last.rival) {
      const them = nameIn(c, last, last.rival.id);
      out.push({
        tag: 'Rivalry',
        title: last.rival.you > last.rival.them ? 'Round to you against ' + them : them + ' gets the upper hand',
        body: 'Points this round: ' + last.rival.you + ' to ' + last.rival.them + '.',
      });
    }
  }
  if (!seasonEnd(c)) {
    if (c.jobs.length) {
      const job = c.jobs[0], t = techById.get(job.id)!;
      const wait = Math.max(1, job.ready - c.round);
      out.push({ tag: 'Factory', title: t.name + ' in production', body: 'Due in ' + wait + (wait === 1 ? ' round.' : ' rounds.') });
    }
    const lead = order(c)[0];
    out.push({
      tag: 'Championship',
      title: c.round ? nameOf(c, lead) + ' leads the ' + classes[c.tier] + ' standings' : 'The ' + classes[c.tier] + ' season starts at ' + tracks[venue(c)],
      body: c.round ? c.stats[lead] + ' points after ' + c.round + (c.round === 1 ? ' round.' : ' rounds.') : calendars[c.tier].length + ' rounds, ' + count(c) + ' drivers.',
    });
    if (rain(c)) out.push({ tag: 'Forecast', title: 'Rain expected at ' + tracks[venue(c)], body: 'Wet tyres recommended.' });
    const talk = rumour(c);
    if (talk) out.push(talk);
  }
  for (const w of c.wire.filter((x) => x.season === c.season).reverse()) out.push({ tag: w.tag, title: w.title, body: w.body });
  return out;
}

export function classifySprint(c: Career, rows: Result[], hits: number, damage: number) {
  if (c.sprinted) return;
  c.sprinted = true;
  c.active = false;
  rows.forEach((row, i) => { if (!row.dnf) c.stats[row.id] += sprintPoints[i] ?? 0; });
  const at = rows.findIndex((r) => r.id === me(c)), r = rows[at];
  c.wear = clamp(c.wear + Math.ceil((damage * 0.6 + 2) * (1 - perf(c).tough * 0.12)));
  const won = r.dnf ? 0 : (sprintPoints[at] ?? 0);
  c.sprintGot = won;
  c.rp += 20 + won * 6;
  c.xp += r.dnf ? 5 : 40 + won * 6;
  c.sprintNote = r.dnf ? 'Sprint: retired' : 'Sprint: P' + (at + 1) + ', ' + won + (won === 1 ? ' point' : ' points');
  if (hits) c.trust = clamp(c.trust - Math.min(4, hits));
}
