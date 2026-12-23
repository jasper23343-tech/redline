import * as S from '../../src/career/state.ts';
import { Heat, Road } from '../../src/career/sim.ts';
import { snapshot } from '../../src/career/drive.ts';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const routes = JSON.parse(fs.readFileSync('public/career/routes.json'));
let c = S.start('Ace', 'India', 0, 0);
c.seed = 420;
c.tier=4;c.team=9;c.trust=70;c.season=5;
let secs = 0,
  rounds = 0;
while (c.round===0) {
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
      const v=h.you.v, t=h.you.t, k=h.k;
      const advance=v*(k?.14:.15);
      const curvature=rd.curve[rd.index(h.you.s+advance)]
      const cap=[12.8,16,20,24,31][k]*(h.wet?.79:1)*h.grip**2;
      const steer=S.clamp((curvature*v*v-h.heading*v*4-t*3)/Math.min(Math.max(1,v*v*.49/[1,2.62,2.86,3.1,3.38][k]),cap*1.14),-1,1)
      const ref=h.recommended(h.you.s+v*.29)
      if (!q && c.tier >= 3 && !h.wet && h.you.s > (Math.floor(S.laps(c) / 2) - 0.5) * rd.L && !h.you.stops)
        h.requested = 1;
      const hits=h.hits;
      h.step(1 / 35, { gas: v < ref, stop: v > ref + 0.3, steer });
      if(h.hits>hits){console.log('hit',Math.round(h.clock),Math.round(h.you.s),Math.round(h.you.v),h.you.t.toFixed(1),h.field.filter(r=>r!==h.you&&Math.abs(((r.s-h.you.s+rd.L*10.5)%rd.L)-rd.L*.5)<7).map(r=>[r.id,r.s|0,r.v|0,r.t.toFixed(2)]))}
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
      const rows=h.results(); console.log(S.venue(c),c.grid,h.warn,h.hits,h.you.penalty,h.you.dnf,rows.findIndex(x=>x.id===S.me(c))+1);
      assert.ok(rows.every((r) => Number.isFinite(r.time)));
      S.classify(c, rows, h.hits, h.damage);
      S.classify(c, rows, h.hits, h.damage);
      assert.equal(c.history.length, ++rounds);
      c = JSON.parse(JSON.stringify(c));
    }
  }
}
