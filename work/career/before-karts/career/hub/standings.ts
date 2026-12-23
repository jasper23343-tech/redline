import * as S from '../state';
import { esc, flagOf, panel, team, teams } from './util';
export function standings(c: S.Career) {
  function table(group: boolean) {
    const total = (i: number, a: number[]) => (group ? a[i * 2] + a[i * 2 + 1] : a[i]);
    const list = group
      ? teams(c).sort(
          (a, b) =>
            total(b, c.stats) - total(a, c.stats) ||
            total(b, c.wins) - total(a, c.wins) ||
            total(b, c.podiums) - total(a, c.podiums),
        )
      : S.order(c);
    return panel(group ? 'Teams' : 'Drivers', `<table class="${group ? 'h-short' : ''}"><thead><tr><th>Pos</th>${group ? '' : '<th>Driver</th>'}<th>Team</th><th>Wins</th><th>Podiums</th><th>Gap</th><th>Pts</th></tr></thead><tbody>${list.map((i, j) => `<tr class="${i === (group ? c.team : S.me(c)) ? 'h-you' : ''}"><td>${j + 1}</td>${group ? '' : `<td>${flagOf(c, i)}${esc(S.nameOf(c, i))}</td>`}<td>${team(group ? i : i >> 1)}</td><td>${total(i, c.wins)}</td><td>${total(i, c.podiums)}</td><td>${j ? total(i, c.stats) - total(list[0], c.stats) : '—'}</td><td>${total(i, c.stats)}</td></tr>`).join('')}</tbody></table>`, `<b>Round ${c.round} of ${S.calendars[c.tier].length}</b>`, 'h-scroll');
  }
  return `<div class="h-split h-tables">${table(false)}${table(true)}</div>`;
}
