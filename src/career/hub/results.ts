import * as S from '../state';
import { time } from '../race/time';
import { arrows } from './icons';
import { btn, esc, flagIn, fmt, fullName, meter, panel, plus, progress, result, row, slot, tag, team, words } from './util';

/** Podium first, with the three drivers behind the text. */
export function podium(c: S.Career, r: S.Report) {
  const top = r.results.slice(0, 3), place = (i: number) => {
    const a = top[i], parts = words(S.nameIn(c, r, a.id)), last = parts.pop()!;
    return `<div class="${a.id === r.team * 2 ? 'h-mine' : ''}" style="--at:var(--step${i + 1})"><b>${i + 1}</b><span><small>${esc(parts.join(' ')) || '&nbsp;'}</small><strong>${esc(last)}</strong>${team(a.id >> 1, r.tier)}</span></div>`;
  };
  return `<div class="h-stand">${slot()}<div class="h-headline-big">${tag(S.series[r.tier] + ', round ' + (S.calendars[r.tier].indexOf(r.track) + 1))}<h1 class="h-outline">${S.tracks[r.track]}</h1></div>
  <div class="h-places">${[1, 0, 2].map(place).join('')}</div>
  <div class="h-panel h-you-line"><span><small>Your race</small><strong>${result(r)}</strong></span><span><small>Started</small><strong>P${r.grid}</strong></span><span><small>Points</small><strong>${r.points}</strong></span>${btn('page', 'Continue', 'h-primary h-red-key')}</div></div>`;
}
export function results(c: S.Career, r: S.Report) {
  const name = (i: number) => esc(S.nameIn(c, r, i));
  return `<div class="h-split h-results">${panel(
    'Classification',
    `<table><thead><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Gap</th><th>Best lap</th><th>Penalty</th><th>Pts</th></tr></thead><tbody>
  ${r.results.map((a, i) => `<tr class="${a.id === r.team * 2 ? 'h-you' : ''}"><td>${i + 1}</td><td>${flagIn(c, r, a.id)}${fullName(S.nameIn(c, r, a.id))}</td><td>${team(a.id >> 1, r.tier)}</td><td>${a.dnf ? 'DNF' : i ? '+' + (a.time - r.results[0].time).toFixed(3) : time(a.time)}</td><td>${a.best ? time(a.best) : '–'}</td><td>${a.penalty ? '+' + a.penalty + 's' : '–'}</td><td>${a.dnf ? 0 : (S.points[i] ?? 0)}</td></tr>`).join('')}</tbody></table>`,
    `<b>${S.tracks[r.track]}</b>`, 'h-scroll h-table',
  )}
  <div class="h-side-col"><div class="h-stack">${panel(
    'Your race',
    `<div class="h-big"><strong>${result(r)}</strong><span>${r.dnf ? 'Did not finish' : r.grid - r.place > 0 ? 'Up ' + (r.grid - r.place) + ' from P' + r.grid : r.grid === r.place ? 'Held your grid place' : 'Down ' + (r.place - r.grid) + ' from P' + r.grid}</span></div><p>${esc(r.note.replaceAll(' · ', '. '))}</p>`,
  )}${panel(
    'Earned',
    row('Resource points', plus(r.rp ?? 0)) + row('Experience', plus(r.xp ?? 0) + ' XP') + row('Cash', plus(r.cash) + ' cr') + row('Team trust', plus(r.trust)) +
      (r.rival ? row('Rivalry with ' + name(r.rival.id), r.rival.you + ' – ' + r.rival.them) : '') + (r.bonus !== undefined ? row(S.objectives[r.tier], r.bonus ? '+' + r.bonus + ' cr' : 'Missed') : ''),
  )}${r.season === c.season && r.tier === c.tier ? panel('Contract', progress(c), `<b>Target P${S.aim(c)}</b>`) : ''}</div><div class="h-actions">${btn('page', 'Podium', 'h-item') + btn('back', 'Continue', 'h-primary h-red-key')}</div></div></div>`;
}
/** One message at a time: objectives met, rivalries settled, accolades, the mid-season review. */
export function moment(c: S.Career, p: S.Post) {
  return `<div class="h-moment ${p.bad ? 'h-bad' : ''}">${slot()}<header>${arrows}<h1 class="h-outline">${p.tag}</h1></header>
  <div class="h-panel h-result"><h2>${esc(p.title)}</h2><p>${esc(p.text)}</p>${p.gain ? `<strong>${p.gain}</strong>` : ''}</div>${btn('next-post', c.inbox.length > 1 ? 'Next' : 'Continue', 'h-primary h-red-key')}</div>`;
}
const termRows = (c: S.Career, t: S.Terms) =>
  row('Pay per race', fmt(t.pay) + ' cr') + row('Win bonus', fmt(t.win) + ' cr') + row('Race target', 'P' + t.target) + row(S.roles[t.role], S.roleNotes[t.role]) + (t.say ? row('Development say', '15% more RP') : '');
export function season(c: S.Career, chosen: number) {
  const tier = S.nextTier(c), up = tier > c.tier, title = S.place(c) === 1 && c.stats[S.me(c)] > 0, wins = c.wins[S.me(c)], list = S.offers(c), at = list.includes(chosen) ? chosen : list[0], t = S.terms(c, at, tier), talk = c.talks[at];
  return `<div class="h-season">${slot()}<div class="h-panel h-event">${tag('Season ' + c.season + ' complete')}<h1 class="${title ? 'h-gold' : ''}">${title ? (c.tier === 4 ? 'World Champion' : S.classes[c.tier] + ' champion') : up ? 'Promoted to ' + S.classes[tier] : 'P' + S.place(c) + ' in ' + S.classes[c.tier]}</h1>
  <dl class="h-facts"><div><dd>${c.podiums[S.me(c)]}</dd><dt>podiums</dt></div><div><dd>${c.stats[S.me(c)]}</dd><dt>points</dt></div><div><dd>${wins}</dd><dt>${wins === 1 ? 'win' : 'wins'}</dt></div><div><dd>${c.deal.goals.filter((g) => g.done).length}/3</dd><dt>objectives</dt></div></dl>
  <p>${up ? 'A new series means a new car and a new field.' : 'New rules next season reset advanced upgrades.'}</p></div>
  ${panel(S.classes[tier] + ' offers', list.map((i) => btn('offer:' + i, `${team(i, tier)}<span>${fmt(S.terms(c, i, tier).pay)} cr</span>${meter(S.interest(c, i))}`, 'h-item h-offer ' + (i === at ? 'h-selected' : ''))).join(''), `<b>${list.length}</b>`, 'h-scroll')}
  ${panel(
    S.teamName(tier, at),
    `${row('Team principal', esc(S.teamOf(tier, at).boss)) + row('Engine', esc(S.teamOf(tier, at).engine))}${termRows(c, t)}<h4>Negotiate</h4>${
      talk
        ? `<p class="${talk.ok ? 'h-good' : 'h-warn'}">${S.asks[talk.ask]}: ${talk.ok ? 'agreed.' : 'refused. They will not discuss it again.'}</p>`
        : `<p>You can ask for one thing. Chance: ${S.askChance(c, at).toLowerCase()}.</p><div class="h-asks">${S.asks.map((a, k) => btn('ask:' + at + ':' + k, `<b>${a}</b><small>${S.askNotes[k]}</small>`, 'h-item')).join('')}</div>`
    }${btn('sign:' + at, S.own(c, at) ? 'Stay with ' + S.teamName(tier, at) : 'Sign with ' + S.teamName(tier, at), 'h-primary h-red-key')}`,
    S.own(c, at) ? '<b>Your team</b>' : '',
  )}</div>`;
}
