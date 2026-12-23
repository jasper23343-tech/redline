import * as S from '../src/career/state.ts';
import { Heat, Road } from '../src/career/sim.ts';
import { snapshot } from '../src/career/drive.ts';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const routes = JSON.parse(fs.readFileSync('public/career/routes.json'));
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
