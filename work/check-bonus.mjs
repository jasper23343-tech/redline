import assert from 'node:assert/strict';
import * as S from '../src/career/state.ts';
for (let tier = 0; tier < 5; tier++) {
  const c = S.start('QA','US',0,1); c.tier = tier;
  const rows = S.gridList(c).map(id => ({id, time:100+id, penalty:0, dnf:false, best:20+id}));
  const first = S.challenge(c).bonus;
  for(let j=0;j<3;j++) {
    c.active=true; c.grid=2;
    S.classify(c, rows, 0, 0);
    assert.equal(c.history.at(-1).bonus, first+j*50);
    const money = c.cash;
    S.classify(c, rows, 0, 0);
    assert.equal(c.cash, money);
  }
  assert.equal(S.challenge(c).bonus,first+150);
  c.active=true; rows[0].dnf=true;
  S.classify(c,rows,0,0);
  assert.equal(c.history.at(-1).bonus,0);
  assert.equal(S.challenge(c).streak,0);
  delete c.history.at(-1).bonus;
  assert.equal(S.challenge(c).streak,0);
}
console.log('5 series bonus tests passed, incl. streak, DNF reset, old saves and duplicate processing.');
