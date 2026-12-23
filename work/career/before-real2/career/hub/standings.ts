import * as S from '../state';
import { scored } from '../record';
import { flag, placeOf } from './flags';
import { btn, flagOf, fullName, meter, panel, result, slot, team, teams } from './util';

const gap = (own: number, top: number) => (own === top ? '–' : '−' + (top - own));
export function drivers(c: S.Career) {
  const list = S.order(c), top = c.stats[list[0]], me = S.me(c), up = c.tier < 4 ? S.goals[c.tier] : 0;
  return `<div class="h-board">${panel(
    S.series[c.tier],
    `<table><thead><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Wins</th><th>Podiums</th><th>Gap</th><th>Points</th></tr></thead><tbody>${list
      .map((i, j) => `<tr class="${i === me ? 'h-you' : ''} ${j + 1 === up ? 'h-cutoff' : ''}"><td>${j + 1}</td><td>${flagOf(c, i)}${fullName(S.nameOf(c, i))}</td><td>${team(i >> 1, c.tier)}</td><td>${c.wins[i]}</td><td>${c.podiums[i]}</td><td>${gap(c.stats[i], top)}</td><td>${c.stats[i]}</td></tr>`)
      .join('')}</tbody></table>`,
    `<b>${c.round ? `Round ${c.round} of ${S.calendars[c.tier].length}` : 'Before round 1'}${up ? ` &nbsp;<i class="h-dash"></i> Promotion, top ${up}` : ''}</b>`, 'h-scroll h-table',
  )}${slot()}</div>`;
}
export function constructors(c: S.Career) {
  const sum = (i: number, a: number[]) => a[i * 2] + a[i * 2 + 1];
  const list = teams(c).sort((a, b) => sum(b, c.stats) - sum(a, c.stats) || sum(b, c.wins) - sum(a, c.wins) || sum(b, c.podiums) - sum(a, c.podiums));
  const top = sum(list[0], c.stats), most = Math.max(1, top);
  return `<div class="h-board h-board-wide">${panel(
    S.series[c.tier],
    `<table class="h-tall"><thead><tr><th>Pos</th><th>Team</th><th>Drivers</th><th>Wins</th><th>Podiums</th><th>Gap</th><th>Points</th><th></th></tr></thead><tbody>${list
      .map((i, j) => `<tr class="${i === c.team ? 'h-you' : ''}"><td>${j + 1}</td><td>${team(i, c.tier)}</td><td>${[i * 2, i * 2 + 1].map((d) => `<span class="h-driver">${flagOf(c, d)}${fullName(S.nameOf(c, d))}</span>`).join('')}</td><td>${sum(i, c.wins)}</td><td>${sum(i, c.podiums)}</td><td>${gap(sum(i, c.stats), top)}</td><td>${sum(i, c.stats)}</td><td>${meter((sum(i, c.stats) / most) * 100)}</td></tr>`)
      .join('')}</tbody></table>`,
    `<b>${c.round ? `Round ${c.round} of ${S.calendars[c.tier].length}` : 'Before round 1'}</b>`, 'h-scroll h-table',
  )}</div>`;
}
/** This season round by round. A finished round opens its report. */
export function seasonResults(c: S.Career) {
  const me = S.me(c);
  return `<div class="h-board">${panel(
    `Season ${c.season}`,
    `<table><thead><tr><th>Rd</th><th>Circuit</th><th>Grid</th><th>Finish</th><th>Teammate</th><th>Winner</th><th>Points</th></tr></thead><tbody>${S.calendars[c.tier]
      .map((id, i) => {
        const at = c.history.findIndex((r) => r.season === c.season && r.tier === c.tier && r.track === id), r = c.history[at], place = `<td>${i + 1}</td><td>${flag(placeOf(id))}${S.tracks[id]}</td>`;
        if (!r) return `<tr class="${i === c.round ? 'h-next' : 'h-ahead'}">${place}<td>–</td><td>${i === c.round ? 'Next' : '–'}</td><td>–</td><td>–</td><td>–</td></tr>`;
        const mate = r.results.findIndex((x) => x.id === r.team * 2 + 1);
        return `<tr data-do="report:${at}" tabindex="0" class="${!r.dnf && r.place <= 3 ? 'h-top' : ''}">${place}<td>P${r.grid}</td><td>${result(r)}${r.fast ? '<i class="h-purple" title="Fastest lap"></i>' : ''}</td><td>${r.results[mate]?.dnf ? 'DNF' : 'P' + (mate + 1)}</td><td>${fullName(S.nameIn(c, r, r.results[0].id))}</td><td>${scored(r)}</td></tr>`;
      })
      .join('')}</tbody></table>`,
    `<b>P${S.place(c)}, ${c.stats[me]} points</b>`, 'h-table h-scroll',
  )}${slot()}</div>`;
}
export const allRaces = (c: S.Career) =>
  panel(
    'Every race',
    c.history
      .map((r, i) => btn('report:' + i, `<b>${result(r)}</b>${flag(placeOf(r.track))}<span>${S.tracks[r.track]}</span><small>${S.classes[r.tier]}, season ${r.season}</small><b>${scored(r)} pts</b>`, 'h-item h-report ' + (!r.dnf && r.place <= 3 ? 'h-top' : '')))
      .reverse()
      .join('') || '<p>Your first race report will appear here.</p>',
    `<b>${c.history.length} ${c.history.length === 1 ? 'race' : 'races'}</b>`, 'h-scroll',
  );
