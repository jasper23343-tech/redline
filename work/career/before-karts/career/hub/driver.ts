import * as S from '../state';
import { btn, card, fmt, meter, panel, progress, result, row, subs, tag, team } from './util';
export const driverTabs = ['Profile', 'Contract', 'Accolades', 'Record'];
export function reports(c: S.Career) {
  return (
    c.history
      .map((r, i) => btn('report:' + i, `<b>${result(r)}</b><span>${S.tracks[r.track]}</span><small>${S.classes[r.tier]}, season ${r.season}</small><b>${r.points} pts</b>`, 'h-report ' + (!r.dnf && r.place <= 3 ? 'h-top' : '')))
      .reverse()
      .join('') || '<p>Your first race report will appear here.</p>'
  );
}
export function driver(c: S.Career, sub: number) {
  const me = S.me(c), h = c.history, d = c.deal;
  const body = [
    () => `<div class="h-profile"><div>${tag('Driver')}${card(c, me)}<div class="h-frame h-notes">${row('Level', S.levelOf(c)) + row('Reputation', c.rep + '%') + row('Licence points', c.licence + ' / 12')}</div></div>
      <div>${tag('Teammate', 'h-alt')}${card(c, me + 1)}${tag('Rival', 'h-alt')}${card(c, c.rival.id, `<em>${c.rival.you} – ${c.rival.them}</em>`)}</div></div>`,
    () => `<div class="h-split">${panel(
      S.teams[c.team],
      `${row('Pay per race', fmt(d.pay) + ' cr') + row('Win bonus', fmt(d.win) + ' cr') + row('Race target', 'P' + d.target) + row(S.roles[d.role], S.roleNotes[d.role]) + (d.say ? row('Development say', '15% more RP') : '')}
      <h4>Team trust</h4>${meter(c.trust)}<p>Below 35% at the end of the season, there is no new offer.</p><h4>Teammate bond</h4>${meter(c.bond)}<p>${c.bond > 70 ? 'Your teammate helps defend your place.' : 'Above 70%, your teammate helps defend your place.'}</p>`,
      '<b>Ends this season</b>',
    )}${panel(
      'Objectives',
      `${progress(c)}<h4>Mid-season review</h4><p class="${['', 'h-good', '', 'h-warn'][d.review]}">${['Held halfway through the season. Two objectives on schedule keep the team happy.', 'Passed. The team is happy.', 'Passed, but more is expected.', 'Failed. The team will not renew your contract.'][d.review]}</p><h4>${c.tier === 4 ? 'Championship' : 'Promotion to ' + S.classes[c.tier + 1]}</h4><p>${c.tier === 4 ? 'Win the drivers’ title.' : `Top ${S.goals[c.tier]} in the standings, 30% trust and fewer than 10 licence points. You are P${S.place(c)}.`}</p>`,
    )}</div>`,
    () => `<div class="h-badges">${S.accolades
      .map((a) => {
        const done = c.badges.includes(a.id), have = Math.min(a.need, a.have(c));
        return `<article class="${done ? 'h-won' : ''}"><i class="h-medal"></i><h3>${a.name}</h3><p>${a.text}</p>${done ? `<b>+${a.up} ${a.stat}</b>` : `${meter((have / a.need) * 100)}<small>${have} / ${a.need}, gives +${a.up} ${a.stat}</small>`}</article>`;
      })
      .join('')}</div>`,
    () => `<div class="h-split">${panel(
      'Career',
      `<dl class="h-facts">${[
        [h.length, 'starts'], [h.filter((r) => !r.dnf && r.place === 1).length, 'wins'], [h.filter((r) => !r.dnf && r.place <= 3).length, 'podiums'], [h.filter((r) => r.grid === 1).length, 'poles'],
      ].map(([v, t]) => `<div><dd>${v}</dd><dt>${t}</dt></div>`).join('')}</dl>${row('Fastest laps', h.filter((r) => r.fast).length) + row('Retirements', h.filter((r) => r.dnf).length) + row('Rivalries won', c.rivalsBeaten) + row('Titles', c.champions.length)}<h4>Seasons</h4>${
        c.archive.map((a) => `<div class="h-row"><span>${S.classes[a.tier]} &nbsp; ${team(a.team)}</span><b>P${a.place} &nbsp; ${a.points} pts</b></div>`).reverse().join('') || '<p>No completed seasons.</p>'
      }`, '', 'h-scroll',
    )}${panel('Races', reports(c), `<b>${h.length}</b>`, 'h-scroll')}</div>`,
  ][sub];
  return subs(driverTabs, sub) + body();
}
