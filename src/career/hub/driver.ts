import * as S from '../state';
import { fmt, fullName, meter, person, pick, slot, stats, team } from './util';
import { sheet } from './contract';

/** Head to head with the rival, or with the teammate. */
export function rivals(c: S.Career, part: number) {
  const me = S.me(c), mate = me + 1, other = part ? mate : c.rival.id, a = S.rating(c, me), b = S.rating(c, other), r = c.rival;
  const runs = c.history.filter((x) => x.season === c.season && x.tier === c.tier), at = (id: number) => S.order(c).indexOf(id) + 1;
  const ahead = runs.reduce((n, x) => n + Number(x.results.findIndex((y) => y.id === me) < x.results.findIndex((y) => y.id === other)), 0);
  const versus = (name: string, you: number, them: number, top = Math.max(1, you, them), low = false, mark = '') =>
    `<div class="h-vs ${you === them ? '' : you > them !== low ? 'h-up' : 'h-down'}"><b>${mark}${fmt(you)}</b><span>${name}</span><b>${mark}${fmt(them)}</b><i style="--w:${low ? (1 - (you - 1) / top) * 100 : (you / top) * 100}%"></i><i style="--w:${low ? (1 - (them - 1) / top) * 100 : (them / top) * 100}%"></i></div>`;
  return `<div class="h-trio"><section class="h-panel h-column"><div><b class="h-label">Rivalry</b><h3>First to ${S.rivalTarget}</h3><p>Two points for finishing ahead, one for the faster lap. Winning brings reputation and XP.</p>
    <div class="h-score"><b>${r.you}</b><span>–</span><b>${r.them}</b></div><i class="h-versus"><i style="width:${Math.min(100, r.you * 10)}%"></i><i style="width:${Math.min(100, r.them * 10)}%"></i></i><p>${r.rounds ? `After ${r.rounds} ${r.rounds === 1 ? 'round' : 'rounds'}.` : 'Starts with the next race.'} Rivalries won: ${c.rivalsBeaten}.</p></div>
    <div class="h-menu"><b class="h-label">Compare with</b>${pick('part:0', `<small>Rival</small>${person(c, r.id)}`, !part) + pick('part:1', `<small>Teammate</small>${person(c, mate)}`, !!part)}</div></section>
    ${sheet('Driver comparison', `${fullName(c.name)} &nbsp;against&nbsp; ${fullName(S.nameOf(c, other))}`, `${versus('Driver rating', a.overall, b.overall, 99)}${stats.map(([n, , k]) => versus(n, a[k], b[k], 99)).join('')}
      <h4>This season</h4>${versus('Position', at(me), at(other), S.count(c), true, 'P') + versus('Points', c.stats[me], c.stats[other]) + versus('Wins', c.wins[me], c.wins[other]) + versus('Podiums', c.podiums[me], c.podiums[other]) + versus('Races ahead', ahead, runs.length - ahead)}`, 'h-compare')}${slot()}</div>`;
}
export function accolades(c: S.Career) {
  const won = c.badges.length, up = (k: S.Stat) => S.boost(c, k);
  return `<div class="h-duo"><section class="h-panel h-column"><div><b class="h-label">Accolades</b><h3>${won} of ${S.accolades.length} earned</h3><p>Each accolade adds to your driver rating for good.</p>${meter((won / S.accolades.length) * 100, 'h-ok')}</div>
    <div class="h-menu"><b class="h-label">Added to your rating</b>${stats.map(([n, , k]) => `<div class="h-row"><span>${n}</span><b class="${up(k) ? 'h-good' : ''}">+${up(k)}</b></div>`).join('')}</div></section>
    <div class="h-badges" tabindex="0">${[...S.accolades]
      .sort((a, b) => Number(c.badges.includes(b.id)) - Number(c.badges.includes(a.id)))
      .map((a) => {
        const done = c.badges.includes(a.id), have = Math.min(a.need, a.have(c));
        return `<article class="${done ? 'h-won' : ''}"><h3>${a.name}</h3><p>${a.text}</p>${done ? `<b>+${a.up} ${a.stat}</b>` : `${meter((have / a.need) * 100)}<small>${have} / ${a.need} &nbsp; +${a.up} ${a.stat}</small>`}</article>`;
      })
      .join('')}</div></div>`;
}
/** Everything before this season: totals, championships and the seasons one by one. */
export function career(c: S.Career, reports: string) {
  const h = c.history, d = (n: number, t: string) => `<div><dd>${n}</dd><dt>${t}</dt></div>`;
  return `<div class="h-duo"><section class="h-panel h-column"><div><b class="h-label">Career</b><h3>${c.champions.length ? c.champions.length + (c.champions.length === 1 ? ' title' : ' titles') : 'Season ' + c.season}</h3>
    <dl class="h-facts">${d(h.length, 'starts') + d(h.filter((r) => !r.dnf && r.place === 1).length, 'wins') + d(h.filter((r) => !r.dnf && r.place <= 3).length, 'podiums')}</dl>
    <div class="h-row"><span>Poles</span><b>${h.filter((r) => r.grid === 1).length}</b></div><div class="h-row"><span>Fastest laps</span><b>${h.filter((r) => r.fast).length}</b></div><div class="h-row"><span>Retirements</span><b>${h.filter((r) => r.dnf).length}</b></div><div class="h-row"><span>Rivalries won</span><b>${c.rivalsBeaten}</b></div></div>
    <div class="h-menu"><b class="h-label">Seasons</b>${c.archive.map((a) => `<div class="h-row"><span>${S.classes[a.tier]} &nbsp;${team(a.team, a.tier)}</span><b>P${a.place} &nbsp;${a.points} pts</b></div>`).reverse().join('') || '<p>Your first season is under way.</p>'}</div></section>${reports}</div>`;
}
