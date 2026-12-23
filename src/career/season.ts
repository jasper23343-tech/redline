// Life around the races: contracts, team interest, specialists, the factory, accolades and the driver market.
import {
  calendars, classes, clamp, count, driverAt, drivers, fixedNoise, isSprint, me, nameOf, noise, order, pay, power, teamName,
  departments, lineup, realDriver, teamOf, nextTier, programmesFor, rating, seasonEnd, target, teams,
  type Career, type Effects, type Report,
} from './state';
import { streets } from './layouts';

// ---------------------------------------------------------------- contracts
export type GoalKind = 'top' | 'mate' | 'clean' | 'podium' | 'grid' | 'gain' | 'points' | 'gold';
export type DealGoal = { kind: GoalKind; need: number; done: boolean };
export type Deal = {
  team: number;
  pay: number;
  win: number;
  target: number;
  role: 0 | 1 | 2;
  say: boolean;
  goals: DealGoal[];
  review: number; // 0 not held yet, 1 good, 2 mixed, 3 warning
};
export const roles = ['Lead driver', 'Equal status', 'Support driver'];
export const roleNotes = ['10% more resource points', 'No team orders', '10% fewer resource points, softer target'];
export const asks = ['More pay', 'Softer target', 'Development say'];
export const askNotes = ['25% more per race', 'Two places easier', '15% more resource points'];
const wants: GoalKind[][] = [
  ['top', 'clean', 'gain'], ['top', 'mate', 'grid'], ['top', 'podium', 'mate'], ['top', 'gain', 'points'],
  ['top', 'grid', 'clean'], ['top', 'podium', 'clean'], ['top', 'points', 'gold'], ['top', 'gold', 'mate'],
  ['top', 'podium', 'grid'], ['top', 'podium', 'mate'], ['top', 'clean', 'gain'],
];
const share: Record<GoalKind, number> = { top: 0.5, mate: 0.55, clean: 0.4, podium: 0.3, grid: 0.5, gain: 0.35, points: 0.7, gold: 1 };
const text = (k: GoalKind, aim: number) =>
  ({
    top: 'Finish in the top ' + aim, mate: 'Beat your teammate', clean: 'Race without contact', podium: 'Finish on the podium',
    grid: 'Qualify in the top ' + aim, gain: 'Gain two places in a race', points: 'Score points', gold: 'Earn practice golds',
  })[k];
const beatMate = (r: Report) =>
  !r.dnf && r.place - 1 < r.results.findIndex((x) => x.id === r.team * 2 + 1);
const test: Record<GoalKind, (r: Report, aim: number) => number> = {
  top: (r, aim) => Number(!r.dnf && r.place <= aim),
  mate: (r) => Number(beatMate(r)),
  clean: (r) => Number(!r.hits && !r.dnf),
  podium: (r) => Number(!r.dnf && r.place <= 3),
  grid: (r, aim) => Number(r.grid <= aim),
  gain: (r) => Number(!r.dnf && r.grid - r.place >= 2),
  points: (r) => Number(r.points > 0),
  gold: (r) => r.golds ?? 0,
};
export type Terms = Omit<Deal, 'goals' | 'review'>;
/** What a team would offer for the coming season, including anything already won in talks. */
export function terms(c: Career, team: number, tier: number): Terms {
  const keen = interest(c, team), talk = c.talks[team];
  // your rating against the driver already in the other seat
  const gap = rating(c, me(c)).overall - rating({ ...c, tier }, team * 2 + 1).overall;
  const role = c.season === 1 && !c.history.length ? 1 : gap > 2 ? 0 : gap < -8 ? 2 : 1;
  const lift = clamp((0.8 + keen / 200 + (c.met.includes(team) ? 0.12 : 0)) * (talk?.ok && talk.ask === 0 ? 1.25 : 1), 0.8, 1.8);
  const wage = Math.round((pay(team) * lift) / 10) * 10;
  return {
    team, pay: wage, win: Math.round((wage * 0.6) / 10) * 10, role,
    target: Math.min(count({ ...c, tier }) - 2, target(team) + (role === 2 ? 1 : 0) + (talk?.ok && talk.ask === 1 ? 2 : 0)),
    say: !!talk?.ok && talk.ask === 2,
  };
}
export function sign(c: Career, team = c.team) {
  const t = terms(c, team, c.tier), rounds = calendars[c.tier].length;
  const goals = wants[team].map((kind) => ({ kind, need: Math.max(1, Math.ceil(rounds * share[kind])), done: false }));
  c.deal = { ...t, goals, review: 0 };
  c.talks = {};
  c.met = [];
}
export const aim = (c: Career) => c.deal?.target ?? target(c.team);
export type Goal = { text: string; have: number; need: number; reward: string; done: boolean };
const prizes = (c: Career) => ['+' + (c.deal.pay * 2).toLocaleString('en-US') + ' cr', '+6 reputation', '+' + goalRp(c) + ' RP'];
const goalRp = (c: Career) => 150 + 60 * c.tier;
/** Contract objectives for the season, measured from this season's reports. */
export function contractGoals(c: Career): Goal[] {
  const runs = c.history.filter((r) => r.season === c.season), extra = seasonEnd(c) ? 0 : golds(c), prize = prizes(c);
  return c.deal.goals.map((g, i) => ({
    text: text(g.kind, aim(c)), need: g.need, done: g.done, reward: prize[i],
    have: Math.min(g.need, runs.reduce((a, r) => a + test[g.kind](r, aim(c)), g.kind === 'gold' ? extra : 0)),
  }));
}
/** Ask one thing of a team before signing. A refusal cools their interest, and there is no second try. */
export function negotiate(c: Career, team: number, ask: number) {
  if (!seasonEnd(c) || c.talks[team] || !asks[ask]) return;
  const ok = noise(c, 410 + team * 7 + ask) < clamp((interest(c, team) - 30) / 65, 0.12, 0.92);
  c.talks[team] = { ask, ok };
  if (!ok && !own(c, team)) c.fame[team] = clamp(c.fame[team] - 6);
}
export const askChance = (c: Career, team: number) => {
  const p = clamp((interest(c, team) - 30) / 65, 0.12, 0.92);
  return p > 0.7 ? 'Likely' : p > 0.4 ? 'Even' : 'Unlikely';
};

// ---------------------------------------------------------------- interest from teams
const demand = [20, 47, 64, 25, 57, 76, 15, 50, 86, 98, 10];
export const firstFame = (c: Career) =>
  demand.map((d) => clamp(50 + c.rep + 0.28 * c.trust + 0.14 * c.bond - 2 * c.licence - d));
/** Whether this is the team you already drive for. Some of them race in more than one series. */
export const own = (c: Career, team: number) => 
  nextTier(c) === c.tier ? team === c.team : teamName(c.tier, c.team) === teamName(nextTier(c), team);
export const interest = (c: Career, team: number) => Math.round(own(c, team) ? c.trust : c.fame[team]);
export const OFFER = 50;
/** Reputation moves with you: every team hears about it. */
export function renown(c: Career, by: number) {
  c.rep = clamp(c.rep + by);
  c.fame = c.fame.map((f) => clamp(f + by * 0.5));
}
function watch(c: Career, r: Report) {
  const scale = clamp(10 / calendars[c.tier].length, 0.42, 1.8);
  c.fame = c.fame.map((f, i) => {
    const best = r.results.findIndex((x) => x.id >> 1 === i && x.id !== r.team * 2);
    const step = r.dnf ? -1.5 : clamp((target(i) - r.place) * 0.5, -1.4, 3) + (r.place === 1 ? 2 : 0) + (best < 0 ? 0 : r.place - 1 < best ? 1 : -0.3);
    return clamp(f + (step - Math.min(2, r.hits * 0.4) - r.penalty * 0.1) * scale);
  });
}
/** Whether a quiet word with this team is possible this round. */
export const canMeet = (c: Career, team: number) =>
  team !== c.team && !c.grid && !c.active && !seasonEnd(c) && c.metRound !== c.round && interest(c, team) >= 25 && !c.met.includes(team) && team < count(c) / 2;
export function meet(c: Career, team: number) {
  if (!canMeet(c, team)) return '';
  c.metRound = c.round;
  c.met.push(team);
  c.fame[team] = clamp(c.fame[team] + 10);
  if (noise(c, 455 + team) > 0.25) return teamName(c.tier, team) + ' liked what they heard. Their next offer will pay more.';
  c.trust = clamp(c.trust - 10);
  wire(c, 'Rumour', c.name + ' seen with ' + teamName(c.tier, team), teamName(c.tier, c.team) + ' were not told about the meeting.');
  return 'The meeting leaked. ' + teamName(c.tier, c.team) + ' trust you less.';
}

// ---------------------------------------------------------------- specialists and the factory
/** The person behind each department, where the team makes that public. */
export const specialist = (c: Career, dept: number) =>
  teamOf(c.tier, c.team).staff.find((s) => [/aero/i, /chassis|vehicle|technical|car design/i, /power|engine|motor/i, /operation|sporting|manager|engineer/i][dept].test(s.role))?.name
  ?? 'Head of ' + departments[dept].toLowerCase();
export type TaskKind = 'finish' | 'grid' | 'gain' | 'clean' | 'mate' | 'fast' | 'gold' | 'podium';
export type Visit = { dept: number; tasks: [TaskKind, TaskKind]; pick: number };
const easy: TaskKind[] = ['finish', 'clean', 'mate', 'gold'], hard: TaskKind[] = ['podium', 'fast', 'gain', 'grid'];
export const taskText = (c: Career, k: TaskKind) =>
  ({
    finish: 'Finish in the top ' + aim(c), grid: 'Qualify in the top ' + Math.max(1, aim(c) - 2), gain: 'Gain three places in the race',
    clean: 'Finish without contact', mate: 'Beat your teammate', fast: 'Set the fastest lap of the race', gold: 'Earn a practice gold', podium: 'Finish on the podium',
  })[k];
export const perkText = ['', 'Next upgrade costs 30% less', 'Next upgrade costs half and cannot fail'];
function did(c: Career, k: TaskKind, r: Report) {
  if (k === 'gold') return (r.golds ?? 0) > 0;
  if (k === 'grid') return r.grid <= Math.max(1, aim(c) - 2);
  if (r.dnf) return false;
  return { finish: r.place <= aim(c), gain: r.grid - r.place >= 3, clean: !r.hits, mate: beatMate(r), fast: !!r.fast, podium: r.place <= 3 }[k];
}
/** One of the department heads drops by on every other weekend with two goals to choose from. */
export function visit(c: Career) {
  c.visit = undefined;
  if (seasonEnd(c) || (c.round + c.season) % 2) return;
  const n = (k: number) => Math.floor(noise(c, k) * 4) % 4;
  c.visit = { dept: n(481), tasks: [easy[n(482)], hard[n(483)]], pick: -1 };
}
export const facilityMax = 3;
export const facilityCost = (c: Career, dept: number) => Math.round((2200 * (1 + c.fac[dept]) * (1 + 0.35 * c.tier)) / 50) * 50;
export function build(c: Career, dept: number) {
  if (c.fac[dept] >= facilityMax || c.cash < facilityCost(c, dept) || c.active || seasonEnd(c)) return;
  c.cash -= facilityCost(c, dept);
  c.fac[dept]++;
}

// ---------------------------------------------------------------- practice sessions
/** Free practice is short: choose which programmes matter this weekend. */
export const sessionsFor = (c: Career) => (isSprint(c) ? 1 : Math.min(programmesFor(c).length, [2, 2, 3, 3, 3][c.tier]));
export const sessionsLeft = (c: Career) => Math.max(0, sessionsFor(c) - c.sessions);
export const golds = (c: Career) => Object.values(c.practice).filter((g) => g === 3).length;
export const weekendNotes: Record<string, string> = {
  track: 'More grip', tyre: 'Slower tyre wear', quali: 'More downforce', energy: 'Bigger battery', race: 'Stronger brakes',
};
/** What this weekend's practice adds to the car, in percent. */
export function weekendFx(c: Career): Partial<Effects> {
  const g = (k: keyof Career['practice']) => c.practice[k] ?? 0;
  return { grip: g('track') * 0.12, tyre: g('tyre') * 2.5, aero: g('quali') * 0.25, energy: g('energy') * 3, brake: g('race') * 0.6 };
}
/** Share of the race's resource points kept, from your role and what you negotiated. */
export const rpShare = (c: Career) => 1 + [0.1, 0, -0.1][c.deal.role] + (c.deal.say ? 0.15 : 0);

// ---------------------------------------------------------------- accolades
export type Stat = 'pace' | 'racecraft' | 'awareness' | 'experience';
export type Accolade = { id: string; name: string; text: string; need: number; stat: Stat; up: number; have: (c: Career) => number };
const tally = (f: (r: Report) => boolean) => (c: Career) => c.history.filter(f).length;
const streak = (f: (r: Report) => boolean) => (c: Career) => {
  let best = 0, run = 0;
  for (const r of c.history) best = Math.max(best, (run = f(r) ? run + 1 : 0));
  return best;
};
const won = (r: Report) => !r.dnf && r.place === 1;
export const accolades: Accolade[] = [
  { id: 'win1', name: 'First win', text: 'Win a race', need: 1, stat: 'racecraft', up: 1, have: tally(won) },
  { id: 'win10', name: 'Winning habit', text: 'Win 10 races', need: 10, stat: 'racecraft', up: 2, have: tally(won) },
  { id: 'win30', name: 'Dominant', text: 'Win 30 races', need: 30, stat: 'pace', up: 2, have: tally(won) },
  { id: 'pod5', name: 'Champagne', text: 'Finish on the podium 5 times', need: 5, stat: 'racecraft', up: 1, have: tally((r) => !r.dnf && r.place <= 3) },
  { id: 'pod25', name: 'Regular guest', text: 'Finish on the podium 25 times', need: 25, stat: 'racecraft', up: 2, have: tally((r) => !r.dnf && r.place <= 3) },
  { id: 'pole1', name: 'Front of the grid', text: 'Start a race from pole', need: 1, stat: 'pace', up: 1, have: tally((r) => r.grid === 1) },
  { id: 'pole10', name: 'Saturday specialist', text: 'Start 10 races from pole', need: 10, stat: 'pace', up: 2, have: tally((r) => r.grid === 1) },
  { id: 'fast5', name: 'Purple patch', text: 'Set 5 fastest laps', need: 5, stat: 'pace', up: 1, have: tally((r) => !!r.fast) },
  { id: 'climb', name: 'Charge', text: 'Gain 6 places in one race', need: 6, stat: 'racecraft', up: 1, have: (c) => Math.max(0, ...c.history.map((r) => (r.dnf ? 0 : r.grid - r.place))) },
  { id: 'clean5', name: 'Clean hands', text: 'Finish 5 races in a row without contact', need: 5, stat: 'awareness', up: 2, have: streak((r) => !r.hits && !r.dnf) },
  { id: 'fin10', name: 'Bulletproof', text: 'Finish 10 races in a row', need: 10, stat: 'awareness', up: 1, have: streak((r) => !r.dnf) },
  { id: 'rain', name: 'Rain master', text: 'Win in the wet', need: 1, stat: 'awareness', up: 2, have: tally((r) => won(r) && !!r.wet) },
  { id: 'street', name: 'Between the walls', text: 'Win on a street circuit', need: 1, stat: 'awareness', up: 1, have: tally((r) => won(r) && streets.has(r.track)) },
  { id: 'mate15', name: 'Number one', text: 'Beat your teammate 15 times', need: 15, stat: 'racecraft', up: 1, have: tally(beatMate) },
  { id: 'rival3', name: 'Settled scores', text: 'Win 3 rivalries', need: 3, stat: 'racecraft', up: 1, have: (c) => c.rivalsBeaten },
  { id: 'gold15', name: 'Homework done', text: 'Earn 15 practice golds', need: 15, stat: 'experience', up: 1, have: (c) => c.history.reduce((a, r) => a + (r.golds ?? 0), 0) },
  { id: 'built12', name: 'Development driver', text: 'Fit 12 upgrades', need: 12, stat: 'experience', up: 1, have: (c) => c.built },
  { id: 'f1', name: 'Dream seat', text: 'Reach F1', need: 1, stat: 'experience', up: 2, have: (c) => Number(c.tier === 4) },
  { id: 'title', name: 'Champion', text: 'Win any championship', need: 1, stat: 'pace', up: 1, have: (c) => c.champions.length },
  { id: 'world', name: 'World Champion', text: 'Win the F1 title', need: 1, stat: 'pace', up: 3, have: (c) => c.champions.filter((x) => x === classes[4]).length },
];
export const boost = (c: Career, stat: Stat) =>
  accolades.reduce((a, x) => a + (x.stat === stat && c.badges.includes(x.id) ? x.up : 0), 0);
export function award(c: Career) {
  for (const a of accolades) {
    if (c.badges.includes(a.id) || a.have(c) < a.need) continue;
    c.badges.push(a.id);
    post(c, 'Accolade', a.name, a.text, '+' + a.up + ' ' + a.stat);
  }
}

// ---------------------------------------------------------------- messages
/** Shown one at a time after a race. */
export type Post = { tag: string; title: string; text: string; gain: string; bad?: boolean };
export type Wire = { tag: string; title: string; body: string; season: number; round: number };
export const post = (c: Career, tag: string, title: string, body: string, gain = '', bad = false) =>
  void c.inbox.push({ tag, title, text: body, gain, bad });
export function wire(c: Career, tag: string, title: string, body: string) {
  c.wire.push({ tag, title, body, season: c.season, round: c.round });
  c.wire = c.wire.slice(-40);
}

/** Everything around the car that reacts to a race. Call once the report is in the history and before the round moves on. */
export function afterRace(c: Career, r: Report) {
  watch(c, r);
  if (r.place === 1 && !r.dnf) {
    c.cash += c.deal.win;
    r.cash += c.deal.win;
  }
  contractGoals(c).forEach((g, i) => {
    const goal = c.deal.goals[i];
    if (goal.done || g.have < g.need) return;
    goal.done = true;
    if (i === 0) c.cash += c.deal.pay * 2;
    else if (i === 1) renown(c, 6);
    else c.rp += goalRp(c);
    post(c, 'Contract objective', g.text, g.need + ' of ' + g.need + ' this season', g.reward);
  });
  const v = c.visit;
  if (v && v.pick >= 0) {
    const kind = v.tasks[v.pick], ok = did(c, kind, r);
    if (ok) c.perk[v.dept] = Math.max(c.perk[v.dept], v.pick + 1);
    post(c, 'Specialist goal', ok ? taskText(c, kind) : 'Goal missed', ok ? specialist(c, v.dept) + ' kept the promise.' : taskText(c, kind), ok ? perkText[v.pick + 1] : '', !ok);
  }
  c.visit = undefined;
}
/** Half-way talk with the team, and the settling up at the end of the season. Call after the round has moved on. */
export function review(c: Career) {
  const rounds = calendars[c.tier].length, goals = contractGoals(c), d = c.deal;
  if (!d.review && c.round >= Math.floor(rounds / 2) && c.round < rounds) {
    const good = goals.filter((g) => g.have / g.need >= (c.round / rounds) * 0.85).length;
    d.review = good >= 2 ? 1 : good ? 2 : 3;
    c.trust = clamp(c.trust + [0, 6, 0, -10][d.review]);
    if (d.review === 1) c.cash += d.pay;
    post(
      c, 'Mid-season review', ['', 'The team is happy', 'More is expected', 'Your seat is at risk'][d.review], good + ' of 3 objectives on schedule',
      ['', '+' + d.pay + ' cr, +6 trust', '', '−10 trust'][d.review], d.review === 3,
    );
  }
  if (!seasonEnd(c)) return;
  const met = goals.filter((g) => g.done).length;
  if (met === 3) {
    c.cash += d.pay * 3;
    renown(c, 6);
    c.trust = clamp(c.trust + 8);
  } else if (met < 2) {
    renown(c, -4);
    c.trust = clamp(c.trust - (met ? 5 : 14));
  }
  post(
    c, 'Contract settled', met + ' of 3 objectives met', ['The team is weighing up its options.', 'The team wanted more.', 'A solid season.', 'Everything the team asked for.'][met],
    met === 3 ? '+' + d.pay * 3 + ' cr, +6 reputation' : '', met < 2,
  );
}

// ---------------------------------------------------------------- driver market
/** Moves drivers around between seasons. `c` still holds last season; returns the line-up for the next one. */
export function shuffle(c: Career, team: number, tier: number): number[] {
  const mine = team * 2, moves: [string, string][] = [], name = (d: number) => drivers[d];
  const table = order(c).filter((i) => i !== me(c));
  let seats: number[];
  if (tier !== c.tier) {
    // a new series has its own field, joined by the best of the one you leave
    seats = lineup(tier);
    const size = count({ ...c, tier }), up = table.slice(0, 3).map((i) => c.seats[i]).filter((d) => !seats.slice(0, size).includes(d));
    up.forEach((d, k) => {
      let at = Math.floor(noise(c, 520 + k) * size);
      while (at === mine || up.includes(seats[at])) at = (at + 1) % size;
      const other = seats.indexOf(d);
      if (other >= 0) seats[other] = seats[at];
      seats[at] = d;
      moves.push([name(d) + ' moves up to ' + classes[tier], 'Joining ' + teamName(tier, at >> 1) + ' after a strong ' + classes[c.tier] + ' season.']);
    });
  } else {
    seats = c.seats.slice();
    const old = me(c);
    if (old !== mine) {
      moves.push([name(seats[mine]) + ' takes your seat at ' + teamName(c.tier, c.team), 'You replace them at ' + teamName(c.tier, team) + '.']);
      [seats[old], seats[mine]] = [seats[mine], seats[old]];
    }
    // who beat their car, and who did not
    const byCar = [...table].sort((a, b) => power(b >> 1) - power(a >> 1));
    const over = (i: number) => byCar.indexOf(i) - table.indexOf(i);
    const free = table.filter((i) => i !== mine && i !== old);
    const risers = [...free].sort((a, b) => over(b) - over(a)), fallers = [...risers].reverse();
    const used = new Set<number>();
    for (const up of risers) {
      if (used.size >= 4 + 2 * Math.floor(noise(c, 530) * 2)) break;
      const down = fallers.find((i) => !used.has(i) && !used.has(up) && i !== up && over(i) < over(up) && power(i >> 1) > power(up >> 1));
      if (down === undefined || over(up) < 1) continue;
      used.add(up).add(down);
      [seats[up], seats[down]] = [seats[down], seats[up]];
      moves.push([name(seats[down]) + ' signs for ' + teamName(c.tier, down >> 1), name(seats[up]) + ' goes the other way to ' + teamName(c.tier, up >> 1) + '.']);
    }
    // one or two of the slowest make way for rookies
    const pool = drivers.map((_, d) => d).filter((d) => {
      const p = realDriver(d);
      return p && !seats.includes(d) && (p.tier === c.tier || (p.tier === c.tier - 1 && p.driver.skill > 0.6));
    });
    const last = free.filter((i) => !used.has(i)).slice(-2);
    for (const [k, i] of last.entries()) {
      if (!pool.length || (k && noise(c, 540) < 0.5)) break;
      const d = pool.splice(Math.floor(noise(c, 545 + k) * pool.length), 1)[0], gone = seats[i];
      seats[i] = d;
      moves.push([name(d) + ' joins ' + teamName(c.tier, i >> 1), name(gone) + ' leaves the series.']);
    }
  }
  c.moves = moves;
  return seats;
}
/** A line of speculation for the paddock feed, from who is really over- or under-performing. */
export function rumour(c: Career) {
  if (c.round < 2 || seasonEnd(c)) return undefined;
  const table = order(c).filter((i) => i !== me(c)), i = table[Math.floor(fixedNoise(c.season * 13 + c.round) * Math.min(6, table.length))];
  const better = teams.slice(0, count(c) / 2).map((_, t) => t).filter((t) => power(t) > power(i >> 1) && t !== c.team);
  if (!better.length) return undefined;
  const to = better[Math.floor(fixedNoise(c.season * 7 + c.round * 3) * better.length)];
  return { tag: 'Rumour', title: teamName(c.tier, to) + ' are watching ' + nameOf(c, i), body: 'P' + (order(c).indexOf(i) + 1) + ' in the standings with ' + teamName(c.tier, i >> 1) + '.' };
}
