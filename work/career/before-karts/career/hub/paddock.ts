import * as S from '../state';
import type { Routes } from '../session';
import { btn, course, esc, flagOf, map, meter, panel, subs, team, teams } from './util';
export const paddockTabs = ['News', 'Teams', 'Drivers'];
export function paddock(c: S.Career, sub: number, routes: Routes, message = '') {
  const body = [
    () => {
      const [first, ...rest] = S.news(c), last = c.history.at(-1);
      return `<div class="h-news">${first ? `<article class="h-lead">${map(course(last?.track ?? S.venue(c), routes), true)}<small>${first.tag}</small><h2>${esc(first.title)}</h2><p>${esc(first.body)}</p></article>` : ''}<div>${rest.map((n) => `<article><small>${n.tag}</small><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p></article>`).join('')}</div></div>`;
    },
    () => `<div class="h-split h-interest">${panel(
      'Interest in you',
      `${message ? `<p role="status">${esc(message)}</p>` : ''}${teams(c)
        .sort((a, b) => S.interest(c, b) - S.interest(c, a))
        .map((i) => {
          const v = S.interest(c, i), mine = i === c.team;
          return `<div class="h-suitor ${mine ? 'h-mine' : ''}">${team(i)}${meter(v, v >= S.OFFER ? 'h-ok' : '')}<b>${v}%</b>${mine ? '<small>Your team</small>' : c.met.includes(i) ? '<small>Met</small>' : btn('meet:' + i, 'Meet', '', !S.canMeet(c, i))}</div>`;
        })
        .join('')}`,
      '<b>50% earns an offer</b>', 'h-scroll',
    )}${panel(
      'Secret meetings',
      `<p>Between races you can meet one other team per round. It adds 10% interest and raises what they offer at the end of the season.</p><p>One meeting in four leaks, and costs you 10% trust with ${S.teams[c.team]}.</p><p>Teams below 25% interest will not talk. Meetings stop once the grid is set.</p><h4>How teams judge you</h4><p>Each team compares your finish with its own target, and with its best driver. Contact, penalties and retirements count against you.</p>`,
    )}</div>`,
    () => `<div class="h-split h-market">${panel(
      'Driver market',
      `<table><thead><tr><th>Rtg</th><th>Driver</th><th>Team</th><th>Age</th><th>Pace</th><th>Pts</th></tr></thead><tbody>${S.gridList(c)
        .map((i) => ({ i, r: S.rating(c, i) }))
        .sort((a, b) => b.r.overall - a.r.overall)
        .map(({ i, r }) => `<tr class="${i === S.me(c) ? 'h-you' : ''}"><td>${r.overall}</td><td>${flagOf(c, i)}${esc(S.nameOf(c, i))}</td><td>${team(i >> 1)}</td><td>${i === S.me(c) ? '—' : S.age(c, i)}</td><td>${r.pace}</td><td>${c.stats[i]}</td></tr>`)
        .join('')}</tbody></table>`, '', 'h-scroll',
    )}${panel('Moves this season', c.moves.map(([t, b]) => `<article><h3>${esc(t)}</h3><p>${esc(b)}</p></article>`).join('') || '<p>Drivers change teams between seasons.</p>', `<b>${c.moves.length}</b>`, 'h-scroll')}</div>`,
  ][sub];
  return subs(paddockTabs, sub) + body();
}
