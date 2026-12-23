import * as S from '../src/career/state.ts';
import { Heat, Road } from '../src/career/sim.ts';
import { snapshot } from '../src/career/drive.ts';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const routes = JSON.parse(fs.readFileSync('public/career/routes.json'));
let c = S.start('Ace', 'India', 0, 0);
c.seed = 420;
let secs = 0,
  rounds = 0;
while (!c.champion && c.season <= 6) {
  if (S.seasonEnd(c)) {
    console.log(
      'season',
      c.season,
      c.tier,
      'place',
      S.place(c),
      'points',
      c.stats[S.me(c)],
      'rep',
      c.rep,
      'trust',
      c.trust,
      'licence',
      c.licence,
      'offers',
      S.offers(c),
    );
    S.contract(c, S.offers(c).at(-1)!);
    continue;
  }
  const rd = new Road(S.venue(c), routes);
  S.decide(c, c.cash >= 350 ? 0 : 1);
  c.tyre = S.rain(c) ? 2 : c.tier === 2 ? 1 : 0;
  if (c.cash > S.repairCost(c)) {
    c.cash -= S.repairCost(c);
    c.wear = 0;
  }
  for (const q of [true, false]) {
    let h = new Heat(c, rd, q);
    c.active = !q;
    let ticks = 0;
    while (!h.finished && ticks++ < 105000) {
      const v = h.you.v,
        t = h.you.t,
        k = h.k;
      const advance = v * (k ? 0.14 : 0.15);
      const curvature = rd.curve[rd.index(h.you.s + advance)];
      const cap = [12.8, 16, 20, 24, 31][k] * (h.wet ? 0.79 : 1) * h.grip ** 2;
      const steer = S.clamp(
        (curvature * v * v - h.heading * v * 4 - t * 3) /
          Math.min(Math.max(1, (v * v * 0.49) / [1, 2.62, 2.86, 3.1, 3.38][k]), cap * 1.14),
        -1,
        1,
      );
      const ref = h.recommended(h.you.s + v * 0.29);
      if (!q && c.tier >= 3 && !h.wet && h.you.s > (Math.floor(S.laps(c) / 2) - 0.5) * rd.L && !h.you.stops)
        h.requested = 1;
      h.step(1 / 35, { gas: v < ref, stop: v > ref + 0.3, steer });
      if (!q && ticks === 500) {
        const before = h;
        h = Object.assign(new Heat(c, rd), JSON.parse(JSON.stringify(snapshot(h))));
        h.you = h.field.find((r) => r.id === S.me(c))!;
        assert.equal(h.you.s, before.you.s);
      }
    }
    assert.ok(h.finished);
    secs += h.clock;
    if (q) c.grid = h.qualifyingGrid();
    else {
      const rows = h.results();
      assert.ok(rows.every((r) => Number.isFinite(r.time)));
      S.classify(c, rows, h.hits, h.damage);
      S.classify(c, rows, h.hits, h.damage);
      assert.equal(c.history.length, ++rounds);
      c = JSON.parse(JSON.stringify(c));
    }
  }
}
console.log('title', c.champion, rounds, secs / 3600, c.champions, c.history.filter((r) => r.dnf).length);
assert.ok(c.champion);
const d = S.start('New', 'Japan', 2, 3);
for (let i = 0; i < 4; i++) {
  d.active = true;
  d.grid = 8;
  S.classify(
    d,
    S.gridList(d).map((id) => ({ id, penalty: 10, dnf: true, best: 0, time: 100 })),
    3,
    86,
  );
}
assert.ok(d.wear > 0 && d.drop > 0 && !S.promoted(d));
S.contract(d, 0);
assert.equal(d.tier, 0);
assert.equal(d.season, 2);
assert.ok(d.wear > 0 && d.drop > 0);
console.log('repeat season and penalties passed');

const pilot = S.start('Safety', 'Poland', 0, 1);
pilot.tier = 4;
pilot.grid = 1;
pilot.round = 20;
const road = new Road(S.venue(pilot), routes);
const timed = new Heat(pilot, road, true);
timed.clock = 1;
timed.reset();
assert.ok(timed.invalid);
assert.equal(timed.qualifyingGrid(), 20);
const safety = new Heat(pilot, road);
safety.clock = 10;
safety.reset();
assert.equal(safety.you.penalty, 5);
safety.contact(30);
assert.equal(safety.damage, 0); // recovery protects the car for two seconds
safety.you.cool = 0;
safety.contact(30);
assert.ok(safety.damage > 0);
const rookie = safety.field[1].skill;
pilot.level = 3;
assert.ok(new Heat(pilot, road).field[1].skill > rookie);
pilot.parts[0] = 3;
const motor = safety.motor;
pilot.parts[0] = 0;
assert.ok(safety.motor < motor);
const miss = new Heat(pilot, road);
miss.clock = 600;
miss.you.s = miss.target - 0.1;
miss.you.v = 40;
miss.step(1 / 60, { gas: true, stop: false, steer: 0 });
assert.ok(miss.finished && miss.you.penalty === 25);
console.log('qualifying, penalties, impact, pace, upgrades and required stop passed');

const pc = S.start('Pace test', 'Canada', 0, 0);
pc.seed = 420;
pc.grid = 1;
const pine = new Road('k1', routes);
const gasOnly = new Heat(pc, pine, true);
while (gasOnly.clock < 45 && !gasOnly.finished) gasOnly.step(1 / 90, { gas: true, stop: false, steer: 0 });
assert.ok(gasOnly.invalid && gasOnly.hits > 0 && gasOnly.you.s < pine.L);
for (const steer of [-1, 1]) {
  const h = new Heat(pc, pine, true);
  h.clock = 0;
  h.you.v = 20;
  for (let i = 0; i < 45; i++) h.step(1 / 90, { gas: false, stop: false, steer });
  assert.ok(steer * h.heading > 0.03 && steer * h.you.t > 0.12);
}
const times = [];
for (let level = 0; level < 4; level++) {
  const h = new Heat({ ...pc, level }, pine);
  h.you.t = pine.w + 1;
  for (let i = 0; i < 9000 && !h.field.some((r) => r.best); i++)
    h.step(1 / 90, { gas: false, stop: false, steer: 0 });
  const best = Math.min(...h.field.filter((r) => r.best).map((r) => r.best));
  assert.ok(Number.isFinite(best));
  times.push(best);
  console.log(S.levels[level], best.toFixed(2));
  if (level) assert.ok(best < times[level - 1]);
}
console.log('steering direction, throttle only and opponent pace checks passed');

// Exercise the same Heat and checkpoint format used by the browser.
const coast = { gas: false, stop: false, steer: 0 };
function sprint(hz: number, steer: number) {
  const h = new Heat(pc, pine, true);
  h.clock = 0;
  h.you.v = 20;
  for (let i = 0; i < hz / 2; i++) h.step(1 / hz, { ...coast, steer });
  return h;
}
const corner = sprint(90, 1);
assert.ok(corner.you.v < sprint(90, 0).you.v - 0.2);
assert.ok(Math.abs(sprint(180, 1).you.t - corner.you.t) < 0.08);
corner.step(1 / 90, { ...coast, stop: true });
assert.ok(corner.you.pedal! < 0 && corner.you.pedal! > -1);
corner.reset();
assert.equal(corner.you.pedal, 0);

function duel(seed: number) {
  const h = new Heat({ ...pc, seed }, pine);
  h.clock = 5;
  h.field.length = 2;
  for (const r of h.field) {
    r.t = 0;
    r.v = 24;
  }
  return h;
}
const pass = duel(420);
pass.you.s = 24;
pass.you.v = 14;
pass.field[1].s = 12;
for (let i = 0; i < 180; i++) pass.step(1 / 90, coast);
assert.ok(pass.field[1].s > pass.you.s && pass.hits === 0);
const approach = pine.curve.findIndex((turn, i) =>
  i > 10 && Math.abs(turn) < 0.008 && Math.abs(pine.curve[pine.index(i * pine.step + 22.8)]) * 24 ** 2 > 6,
);
assert.ok(approach > 0);
let errors = 0, defenses = 0;
for (let seed = 0; seed < 120; seed++) {
  const h = duel(seed);
  const ai = h.field[1];
  ai.s = approach * pine.step + 0.01;
  h.you.s = ai.s - 10;
  h.step(1 / 90, coast);
  if (ai.defendUntil) defenses++;
  if (ai.wideUntil) {
    errors++;
    const saved = Object.assign(new Heat(h.c, pine), JSON.parse(JSON.stringify(snapshot(h))));
    saved.you = saved.field[0];
    for (let i = 0; i < 120; i++) {
      h.step(1 / 90, coast);
      saved.step(1 / 90, coast);
    }
    assert.deepEqual(saved.field, h.field);
  }
}
assert.ok(errors > 0 && defenses > 0 && errors + defenses < 120);
console.log('Kart scrub, pedal, update rates, clean pass, defense and recovery passed', { errors, defenses });
