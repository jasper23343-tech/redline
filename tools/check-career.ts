// Career checks: node tools/run-ts.mjs tools/check-career.ts <race tier | practice tier | season tier | rules>
// `npm run test:career` runs every part side by side.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from '../src/career/state.ts';
import { Heat, Road, type SessionKind } from '../src/career/sim.ts';
import { pilot } from '../src/career/pilot.ts';
import { settle } from '../src/career/settle.ts';
import { trackFacts } from '../src/career/facts.ts';
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
const [part, arg = '0'] = process.argv.slice(3), tier = Number(arg), DT = 1 / 60;
function career(over: Partial<S.Career> = {}) {
  const c = S.start('Bot', 'India', 0, 1);
  Object.assign(c, { tier, ai: 55, seed: 420, decision: 1 }, over);
  c.tyre = S.rain(c) ? 2 : 0;
  return c;
}
function run(h: Heat, nerve = 0.97, until = 900, each?: () => void) {
  while (!h.finished && h.clock < until) {
    const u = pilot(h, nerve);
    if (h.wingReady && !u.stop) h.wantWing = true;
    h.step(DT, u);
    each?.();
    for (const r of h.field) assert(Number.isFinite(r.s + r.t + r.v + r.life + r.soc), 'numbers stay finite');
  }
}
const road = (c: S.Career) => new Road(S.venue(c), routes);

if (part === 'race') {
  const c = career(), rd = road(c), q = new Heat(c, rd, 'quali');
  run(q, 0.93, 300);
  assert(q.finished, 'qualifying ends');
  settle(c, q);
  assert(c.grid >= 1 && c.grid <= S.count(c), 'a grid place');
  const h = new Heat(c, rd, 'race');
  c.active = true;
  assert(h.field.length === S.count(c));
  run(h, 0.95, 25);
  // flashback goes back in time and leaves the race drivable
  const at = h.you.s, clock = h.clock;
  assert(h.canRewind && h.flashback(), 'flashback works');
  assert(h.you.s < at && h.clock < clock - 3 && h.clock > clock - 9, `flashback from ${clock} to ${h.clock}`);
  run(h, 0.95, 30);
  // a checkpoint through JSON continues exactly like the race it was taken from
  const saved = JSON.parse(JSON.stringify(h.snapshot())), other = new Heat(structuredClone(c), rd, 'race');
  other.restore(saved);
  const trail = (x: Heat) => { for (let i = 0; i < 300; i++) x.step(DT, pilot(x, 0.95)); return x.field.map((r) => [r.id, +r.s.toFixed(3), +r.t.toFixed(3), +r.v.toFixed(3)]); };
  assert.deepEqual(trail(other), trail(h), 'resumed race matches the original');
  // pit stop: tyres change, time is lost, the car rejoins
  let lanes = new Set<number>(), asked = false;
  run(h, 0.95, 900, () => { if (!asked && h.you.s > rd.L * 0.9 && h.you.s < h.target - rd.L * 1.2) { h.you.box = tier >= 3 ? 1 : 0; asked = true; } lanes.add(h.you.lane); });
  assert(h.finished, 'race ends');
  if (!h.you.dnf) { assert(asked && h.you.stops === 1, 'one stop'); assert(lanes.has(1) && lanes.has(2) && lanes.has(3), 'drove through the pit lane'); }
  const rows = h.results(), out = settle(c, h);
  assert(rows.length === S.count(c) && new Set(rows.map((r) => r.id)).size === rows.length);
  assert(out.report === 0 && c.round === 1 && !c.active && c.history[0].results.length === rows.length, 'race recorded');
  assert.equal(c.stats.reduce((a, b) => a + b, 0), S.points.slice(0, Math.min(10, rows.filter((r) => !r.dnf).length)).reduce((a, b) => a + b, 0), 'points add up');
  console.log(`race ${S.classes[tier]}: grid P${c.history[0].grid} to P${c.history[0].place}, hits ${h.hits}, damage ${Math.round(h.damage)}%, retired ${rows.filter((r) => r.dnf).length}, stops ${h.field.map((r) => r.stops).join('')}, tyres left ${Math.round(h.you.life)}%`);
} else if (part === 'practice') {
  const c = career(), rd = road(c), notes: string[] = [];
  for (const p of S.programmesFor(c)) {
    const best = { grade: -1, text: '' }, poor = { grade: 9, text: '' };
    for (const [nerve, slot] of [[0.97, best], [0.6, poor]] as const) {
      const h = new Heat(c, rd, `practice:${p.id}` as SessionKind);
      run(h, nerve, 600);
      assert(h.finished, p.id + ' ends');
      Object.assign(slot, h.grade());
      if (slot === best) { const before = c.rp, r = settle(c, h); assert.equal(c.rp - before, r.rp); assert.equal(settle(c, h).rp, 0, 'no research points twice'); }
    }
    notes.push(`${p.id}: quick ${S.grades[best.grade]} (${best.text}), slow ${S.grades[poor.grade]}`);
  }
  const f = trackFacts(rd);
  assert(f.corners > 2 && f.topSpeed > 60 && f.km > 0.5);
  console.log(`practice ${S.classes[tier]}\n  ` + notes.join('\n  '));
} else if (part === 'season') {
  // championships on made-up results, until the F1 title or ten seasons
  const c = career({ tier: 0 });
  let i = 0, seasons = 0, transfers = 0;
  const seen: string[] = [];
  const rnd = () => ((i = (i * 16807 + 12345) % 2147483647) % 1000) / 1000;
  while (!c.champion && seasons < 10) {
    while (!S.seasonEnd(c)) {
      const list = (n: number): S.Result[] => S.gridList(c).map((id) => ({ id, time: 1000 + (id === S.me(c) ? 8 : 30) * rnd() + id * 0.1, penalty: 0, dnf: id !== S.me(c) && rnd() < 0.05, best: 60 + rnd() })).sort((a, b) => Number(a.dnf) - Number(b.dnf) || a.time - b.time).slice(0, n);
      if (S.isSprint(c) && !c.sprinted) { c.active = true; const before = c.stats.reduce((a, b) => a + b); S.classifySprint(c, list(99), 0, 0); assert.equal(c.stats.reduce((a, b) => a + b) - before, 36); assert(c.sprinted); }
      if (c.visit) c.visit.pick = i % 2;
      const keen = S.teams.findIndex((_, t) => S.canMeet(c, t));
      if (keen >= 0 && rnd() < 0.3) { assert(S.meet(c, keen)); assert.equal(S.meet(c, keen), '', 'one meeting per round'); }
      if (rnd() < 0.3) S.build(c, i % 4);
      for (const p of S.programmesFor(c).slice(0, S.sessionsLeft(c))) S.finishPractice(c, p.id, 1 + Math.floor(rnd() * 3));
      assert.equal(S.sessionsLeft(c), 0);
      assert(S.confidence(c) <= 1);
      const t = S.techFor(c).find((x) => S.techState(c, x) === 'ready');
      if (t) S.research(c, t.id);
      const round = c.round; c.grid = 3; c.active = true;
      S.classify(c, list(99), 0, 0);
      assert.equal(c.round, round + 1);
      seen.push(...c.inbox.splice(0).map((m) => m.tag));
      assert(c.cash >= 0 && c.fame.every((f) => f >= 0 && f <= 100));
      assert.equal(new Set(c.seats).size, 22, 'nobody drives two cars');
      assert(c.trust >= 0 && c.trust <= 100 && c.rep >= 0 && c.rep <= 100 && c.wear <= 100);
      JSON.parse(JSON.stringify(c));
    }
    seasons++;
    if (!c.champion) { const o = S.offers(c); assert(o.length > 1, 'offers'); const s = c.season, pick = o.at(-1)!, before = S.terms(c, pick, S.nextTier(c)); S.negotiate(c, pick, s % 3); const said = c.talks[pick]; S.negotiate(c, pick, 0); assert.deepEqual(c.talks[pick], said, 'one ask per team'); const after = S.terms(c, pick, S.nextTier(c)); if (said.ok) assert(after.pay > before.pay || after.target > before.target || after.say); S.contract(c, pick); assert.equal(c.deal.pay, after.pay, 'signed what was agreed'); assert(c.deal.team === c.team && c.deal.goals.length === 3); transfers += c.moves.length; assert.equal(c.season, s + 1); assert.equal(c.round, 0); }
  }
  assert(c.champion, 'the title can be won');
  { const s = c.season; S.contract(c, S.offers(c)[0]); assert.equal(c.season, s + 1, 'the career goes on after the title'); assert.equal(c.tier, 4); }
  assert(c.built > 12, 'research completes');
  for (const tag of ['Contract objective', 'Mid-season review', 'Contract settled', 'Specialist goal', 'Accolade', 'Rivalry']) assert(seen.includes(tag), tag + ' happens');
  assert(transfers > 0, 'drivers move');
  console.log(`season: F1 champion after ${seasons} seasons, titles ${c.champions.join(', ')}, ${c.built} upgrades, ${c.rp} RP left, ${c.badges.length} accolades, ${transfers} driver moves`);
} else {
  // an old save upgrades, and every venue on the calendar has a course
  const old = JSON.parse(JSON.stringify(career({ tier: 1 })));
  for (const k of ['v', 'rp', 'tech', 'jobs', 'practice', 'assists', 'ai', 'rival', 'sprinted']) delete old[k];
  Object.assign(old, { parts: [1, 2, 0, 0], active: true, stats: Array(10).fill(0) });
  assert(S.upgrade(old) && old.v === 5 && old.rp === 1200 && !old.active && old.stats.length === 22);
  assert(!S.upgrade(old), 'upgrades once');
  // a save from the version before contracts keeps its names, its weekend decision and its paused race
  const two = JSON.parse(JSON.stringify(career({ tier: 4, round: 5, grid: 4, active: true, decision: 0 })));
  for (const k of ['seats', 'deal', 'fame', 'met', 'talks', 'perk', 'fac', 'badges', 'inbox', 'wire', 'moves', 'shift', 'sessions', 'built', 'metRound']) delete two[k];
  two.v = 2;
  assert(S.upgrade(two) && two.v === 5 && !two.active, 'a paused race on the old calendar ends');
  assert.equal(S.eventId(two), 0, 'same question as before');
  assert.equal(S.nameOf(two, 1), S.drivers[S.lineup(4)[1]]);
  for (let t = 0; t < 5; t++) { const f = S.start('A', 'India', 0, 1); f.tier = t; f.seats = S.lineup(t); const n = S.gridList(f).map((i) => S.numberOf(f, i)); assert.equal(new Set(n).size, S.count(f), 'numbers are unique'); assert.equal(new Set(f.seats).size, 22); assert.equal(S.count(f) / 2, new Set(S.gridList(f).map((i) => S.teamName(t, i >> 1))).size, 'every entry has a team'); }
  assert(S.contractGoals(two).length === 3 && S.offers({ ...two, round: 24 }).length > 1);
  assert(S.drivers.length === S.nations.length && new Set(S.drivers).size === S.drivers.length);
  assert.equal(S.calendars[4].length, 24);
  for (const id of new Set(S.calendars.flat())) { assert(S.tracks[id], id); const f = trackFacts(new Road(id, routes)); assert(f.corners >= 3, id + ' corners'); }
  console.log(`rules: old save upgraded, ${new Set(S.calendars.flat()).size} venues load`);
}
