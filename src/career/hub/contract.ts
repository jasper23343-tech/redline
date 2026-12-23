import * as S from '../state';
import * as R from '../record';
import { placeOf } from './flags';
import { btn, esc, fmt, meter, pick, progress, roundFlag, row, slot, team, teams } from './util';

const box = (value: number, name: string, cls: string) => `<div class="h-mark ${cls}"><b>${value}</b><span>${name}</span></div>`;
export const sheet = (title: string, note: string, body: string, cls = '') =>
  `<section class="h-sheet ${cls}"><header><h2>${title}</h2><p>${note}</p></header><div class="h-body" tabindex="0">${body}</div></section>`;

/** Rating by race weekend between the target and the lowest rating that keeps the seat. */
function chart(c: S.Career) {
  const p = R.performance(c), runs = p.points.slice(-10), values = [p.target, p.retain, p.current, ...runs.map((r) => r.rating)];
  let lo = Math.floor((Math.min(...values) - 1) / 5) * 5, hi = Math.ceil((Math.max(...values) + 1) / 5) * 5;
  if (hi - lo < 10) hi = lo + 10;
  if (hi > 100) { hi = 100; lo = Math.min(lo, 90); }
  const y = (v: number) => (((hi - v) / (hi - lo)) * 100).toFixed(2), step = hi - lo > 25 ? 10 : 5;
  const ticks = Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
  const n = runs.length, x = (i: number) => ((i + 1) / n) * 100;
  const next = S.calendars[c.tier].slice(c.round, c.round + 10);
  const marks = n ? runs.map((r, i) => ({ at: x(i), code: r.code, nation: r.nation, off: false })) : next.map((id, i) => ({ at: ((i + 1) / next.length) * 100, code: R.roundCode(id), nation: placeOf(id), off: true }));
  const line = n ? `0,${y(runs[0].rating)} ` + runs.map((r, i) => `${x(i)},${y(r.rating)}`).join(' ') : `0,${y(p.current)} 100,${y(p.current)}`;
  return `<div class="h-chart"><b class="h-axis-y">Driver rating</b><div class="h-plot">${ticks.map((t) => `<span class="h-tick" style="top:${y(t)}%">${t}</span>`).join('')}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Driver rating ${n ? 'from ' + runs[0].rating + ' to ' + runs[n - 1].rating : p.current}, target ${p.target}, retain seat ${p.retain}"><polyline class="${n ? '' : 'h-flat'}" points="${line}"/></svg>
    <i class="h-limit h-target" style="top:${y(p.target)}%"><span>Target</span></i><i class="h-limit h-retain" style="top:${y(p.retain)}%"><span>Retain seat</span></i>
    ${n ? '' : `<p class="h-chart-note" style="top:${y(p.current)}%">You start on ${p.current}. Your first race adds a point to this line.</p>`}
    ${marks.map((m) => `<span class="h-stop ${m.off ? 'h-off' : ''}" style="left:${m.at}%">${roundFlag(m.nation)}${m.code}</span>`).join('')}</div><b class="h-axis-x">Race weekend</b></div>`;
}
function terms(c: S.Career) {
  const d = c.deal;
  return `<div class="h-pair"><div><h4>Terms with ${S.teamName(c.tier, c.team)}</h4>${row('Team principal', esc(S.teamOf(c.tier, c.team).boss)) + row('Engine', esc(S.teamOf(c.tier, c.team).engine)) + row('Pay per race', fmt(d.pay) + ' cr') + row('Win bonus', fmt(d.win) + ' cr') + row('Race target', 'P' + d.target) + row('Role', S.roles[d.role]) + row('Contract ends', 'This season')}
    <p>${S.roleNotes[d.role]}.${d.say ? ' Development say: 15% more RP.' : ''}</p>
    <h4>Your standing</h4>${row('Team trust', c.trust + '%') + meter(c.trust, c.trust < 35 ? 'h-red' : 'h-ok') + row('Teammate bond', c.bond + '%') + meter(c.bond) + row('Reputation', c.rep + '%') + meter(c.rep) + row('Licence points', c.licence + ' / 12')}</div>
    <div><h4>Objectives</h4>${progress(c)}<h4>Mid-season review</h4><p class="${['', 'h-good', '', 'h-warn'][d.review]}">${['Held halfway through the season. Two objectives on schedule keep the team happy.', 'Passed. The team is happy.', 'Passed, but more is expected.', 'Failed. The team will not renew your contract.'][d.review]}</p>
    <h4>${c.tier === 4 ? 'Championship' : 'Promotion to ' + S.classes[c.tier + 1]}</h4><p>${c.tier === 4 ? 'Win the drivers’ title.' : `Top ${S.goals[c.tier]} in the standings, 30% trust and fewer than 10 licence points. You are P${S.place(c)}.`}</p>
    <p>Below 35% trust at the end of the season, there is no new offer. ${c.bond > 70 ? 'Your teammate helps defend your place.' : 'Above 70% bond, your teammate helps defend your place.'}</p></div></div>`;
}
/** Every team's interest, with a secret meeting where one is possible. */
export const suitors = (c: S.Career) =>
  teams(c)
    .sort((a, b) => S.interest(c, b) - S.interest(c, a))
    .map((i) => {
      const v = S.interest(c, i), mine = i === c.team;
      return `<div class="h-suitor ${mine ? 'h-mine' : ''}">${team(i, c.tier)}${meter(v, v >= S.OFFER ? 'h-ok' : '')}<b>${v}%</b>${mine ? '<small>Your team</small>' : c.met.includes(i) ? '<small>Met</small>' : btn('meet:' + i, 'Meet', '', !S.canMeet(c, i))}</div>`;
    })
    .join('');
export function contract(c: S.Career, part: number, message: string) {
  const p = R.performance(c), short = p.target - p.current;
  const pages = [
    () => sheet('Contract performance', 'Driver rating (RTG) progress over recent race weekends', chart(c), 'h-sheet-chart'),
    () => '',
    () => sheet('Review contract', 'What you signed, and how you are doing against it', terms(c)),
    () => sheet('Seat interest', 'Teams above 50% make an offer at the end of the season', `${message ? `<p role="status">${esc(message)}</p>` : ''}${suitors(c)}`),
  ];
  return `<div class="h-trio"><section class="h-panel h-column"><div><b class="h-label">Contract goals</b><h3>${short > 0 ? 'Increase rating by ' + short : short < 0 ? 'Target beaten by ' + -short : 'Target rating reached'}</h3>
    <p>${short > 0 ? 'The team expects you to reach your target by the end of this season.' : 'The team expects you to hold this rating until the end of the season.'}</p>
    ${box(p.target, 'Target', 'h-target') + box(p.current, 'Current', 'h-now') + box(p.retain, 'Retain seat', 'h-retain')}</div>
    <div class="h-menu"><b class="h-label">Contract information</b>${pick('part:0', 'Contract performance', part === 0) + btn('sub:1', 'Recognition', 'h-item') + pick('part:2', 'Review contract', part === 2) + pick('part:3', 'Seat interest', part === 3)}</div></section>
    ${pages[part]()}${slot()}</div>`;
}
