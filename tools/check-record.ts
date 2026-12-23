// node tools/run-ts.mjs tools/check-record.ts   The numbers behind the statistics, contract, market and recognition pages.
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
