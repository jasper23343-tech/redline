// Many seasons in a row by script: the rules between races have to hold in every category.
import * as S from '../src/career/state';
import { scored } from '../src/career/record';

const fail = (text: string) => { throw new Error(text); };
let races = 0;
for (let k = 1; k < 9; k++) {
  let z = k * 77;
  const rnd = () => ((z = (z * 48271) % 2147483647) % 100000) / 100000;
  const c = S.start('Test Driver', 'United States', k % 5, 1);
  c.seed = k * 991;
  const rows = (): S.Result[] => S.gridList(c)
    .map((id) => ({ id, time: id === S.me(c) ? (k % 3 ? -9 : rnd() * 20) : id === S.me(c) + 1 && k % 2 ? -8 : S.power(id >> 1) * -220 + rnd() * 14, penalty: 0, dnf: id !== S.me(c) && rnd() < 0.04, best: 90 + rnd() }))
    .sort((a, b) => Number(a.dnf) - Number(b.dnf) || a.time - b.time)
    .map((r, i) => ({ ...r, time: 5400 + i * 1.7 }));
  for (let y = 0; y < 7; y++) {
    while (!S.seasonEnd(c)) {
      S.decide(c, 1);
      c.grid = 1 + Math.floor(rnd() * 5);
      if (S.isSprint(c)) { c.active = true; S.classifySprint(c, rows(), 0, 0); }
      c.active = true;
      S.classify(c, rows(), 0, 3);
      c.inbox = [];
      races++;
      if (!(c.rival.id >= 0 && c.rival.id < S.count(c)) || c.rival.id === S.me(c)) fail('no valid rival: ' + c.rival.id);
      const next = S.techFor(c).find((t) => S.techState(c, t) === 'ready');
      if (next) S.research(c, next.id);
    }
    const sum = c.history.filter((r) => r.season === c.season).reduce((a, r) => a + scored(r), 0);
    if (sum !== c.stats[S.me(c)]) fail(`reports add up to ${sum}, standings say ${c.stats[S.me(c)]}`);
    const before = c.cash;
    c.fac = [1, 2, 0, 1];
    S.build(c, 0);
    if (c.cash !== before) fail('the factory was sold after the season');
    const list = S.offers(c), to = list[Math.floor(rnd() * list.length)], own = S.own(c, to);
    if (list.length < 2) fail('fewer than two offers');
    S.negotiate(c, to, 0);
    if (!S.offers(c).includes(to)) fail('a refused request ended the offer');
    S.contract(c, to);
    if (!Number.isInteger(c.trust)) fail('trust is ' + c.trust);
    if (own !== (c.fac.join() === '1,2,0,1')) fail('the factory should stay only with the same team');
  }
}
console.log(`seasons: ${races} races, rivals, points, offers and factories hold`);
