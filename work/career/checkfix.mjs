import { G, race, rng, routes } from './bugs-menu/logic.mjs';
const S = G.S, R = G.R; let bad = 0, n = 0;
const no = (t) => { bad++; if (bad < 12) console.log('FAIL', t); };
for (let k = 1; k < 13; k++) {
  const rnd = rng(k * 77), c = S.start('Test Driver', 'United States', k % 5, 1); c.seed = k * 991;
  for (let y = 0; y < 8; y++) {
    while (!S.seasonEnd(c)) { race(c, rnd, { win: k % 3 ? 0.5 : 0, mateSecond: k % 2 === 0 }); c.inbox = []; n++;
      if (!(c.rival.id >= 0 && c.rival.id < S.count(c) && c.rival.id !== S.me(c))) no('rival ' + c.rival.id); }
    const rs = c.history.filter((r) => r.season === c.season), sum = rs.reduce((a, r) => a + R.scored(r), 0);
    if (sum !== c.stats[S.me(c)]) no(`points ${sum} ${c.stats[S.me(c)]}`);
    if (c.jobs.length && S.research(c, 'a1')) no('research at end');
    const cash = c.cash; S.build(c, 0); if (c.cash !== cash) no('build at end');
    const list = S.offers(c), to = list[Math.floor(rnd() * list.length)], had = S.own(c, to), fac = c.fac.join(), from = c.tier;
    S.negotiate(c, to, 0); if (!S.offers(c).includes(to)) no('talks dropped');
    const page = G.RS.season(c, to); if (from === 0 && S.nextTier(c) === 1 && page.includes('Your team')) no('stranger is Your team');
    c.fac = [1, 2, 0, 1]; S.contract(c, to);
    if (c.trust !== Math.round(c.trust)) no('trust ' + c.trust);
    if (had !== (c.fac.join() === '1,2,0,1')) no('factory ' + had + ' ' + c.fac);
    if (!G.P.news(c, routes).includes('<article')) no('news');
  }
}
console.log(bad ? 'failed ' + bad : 'ok', n, 'races');
