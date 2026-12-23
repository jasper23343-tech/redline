import * as S from '../state';
import type { Routes } from '../session';
import { course, esc, map, meter, panel, team } from './util';
import { suitors } from './contract';
export function news(c: S.Career, routes: Routes) {
  const [first, ...rest] = S.news(c), last = c.history.at(-1), story = (tag: string, title: string, body: string) => `<article><small>${tag}</small><h3>${esc(title)}</h3><p>${esc(body)}</p></article>`;
  const told = new Set(rest.map((n) => n.title)), moves = c.moves.filter(([t]) => !told.has(t));
  return `<div class="h-news">${first ? `<article class="h-lead">${map(course(last && last.season === c.season && last.tier === c.tier ? last.track : S.venue(c), routes), true)}<small>${first.tag}</small><h2>${esc(first.title)}</h2><p>${esc(first.body)}</p></article>` : ''}<div class="h-stories" tabindex="0">${rest.map((n) => story(n.tag, n.title, n.body)).join('')}${moves.map(([t, b]) => story('Transfer', t, b)).join('')}${rest.length + moves.length < 3 ? story('Paddock', 'More after the next race', 'Race reports, rumours and driver moves appear here through the season.') : ''}</div></div>`;
}
export function interest(c: S.Career, message = '') {
  const mean = (i: number) => Math.round(S.teamRating(c, i).reduce((a, b) => a + b, 0) / 4);
  const cars = Array.from({ length: S.count(c) / 2 }, (_, i) => ({ i, v: mean(i) })).sort((a, b) => b.v - a.v);
  return `<div class="h-interest">${panel('Interest in you', `${message ? `<p role="status">${esc(message)}</p>` : ''}${suitors(c)}`, '<b>50% earns an offer</b>', 'h-scroll')}
  <div class="h-stack">${panel(
    'Secret meetings',
    `<p>Between races you can meet one other team per round. It adds 10% interest and raises what they offer at the end of the season.</p><p>One meeting in four leaks, and costs you 10% trust with ${S.teamName(c.tier, c.team)}. Teams below 25% interest will not talk. Meetings stop once the grid is set.</p><h4>How teams judge you</h4><p>Each team compares your finish with its own target, and with its best driver. Contact, penalties and retirements count against you.</p>`,
  )}${panel('Car performance', cars.map(({ i, v }) => `<div class="h-gauge ${i === c.team ? 'h-mine' : ''}">${team(i, c.tier)}${meter(v)}<b>${v}</b></div>`).join(''), '<b>All departments</b>')}</div></div>`;
}
