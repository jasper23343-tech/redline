import * as S from '../state';
import * as R from '../record';
import { btn, flagOf, fmt, focus, focusNote, fullName, slot, stats, team, words } from './util';

export type Sort = { key: 'name' | 'team' | 'acclaim' | 'value' | 'rating'; down: boolean };
export const firstSort = (): Sort => ({ key: 'acclaim', down: true });
export const resort = (old: Sort, key: Sort['key']): Sort => ({ key, down: old.key === key ? !old.down : !['name', 'team'].includes(key) });
const surname = (c: S.Career, id: number) => words(S.nameOf(c, id)).pop()!;
const rows = (c: S.Career, sort: Sort) => {
  const value = (r: R.MarketRow) => ({ name: surname(c, r.id), team: S.teamName(c.tier, r.id >> 1), acclaim: r.acclaim, value: r.value, rating: r.rating })[sort.key];
  return R.market(c).sort((a, b) => {
    const x = value(a), y = value(b);
    return (typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number)) * (sort.down ? -1 : 1);
  });
};
/** The driver on show: the one picked, or the first in the list who is not the player. */
export const shown = (c: S.Career, picked: number, sort: Sort) => (picked >= 0 && picked < S.count(c) ? picked : rows(c, sort).find((r) => r.id !== S.me(c))!.id);
export const wage = (c: S.Career, id: number) => (id === S.me(c) ? c.deal.pay : S.pay(id >> 1));
const slant = (v: number) => `<i class="h-slant" style="--w:${Math.min(100, (v / 30) * 100)}%"></i>`;
export function market(c: S.Career, picked: number, sort: Sort) {
  const me = S.me(c), list = rows(c, sort), at = shown(c, picked, sort), it = list.find((r) => r.id === at)!, r = S.rating(c, at), place = S.order(c).indexOf(at) + 1;
  const line = (m: R.MarketRow) =>
    `<tr class="h-live ${m.id === at ? 'h-selected' : ''} ${m.id === me ? 'h-own' : ''}" data-do="driver:${m.id}" tabindex="0" aria-selected="${m.id === at}"><td>${flagOf(c, m.id)}${fullName(S.nameOf(c, m.id))}</td><td>${team(m.id >> 1, c.tier)}</td><td><span class="h-acclaim">${m.acclaim}${slant(m.acclaim)}</span></td><td>${fmt(m.value)} cr</td><td>${m.rating}</td></tr>`;
  const head = ([['name', 'Driver'], ['team', 'Team'], ['acclaim', 'Acclaim'], ['value', 'Mkt. value'], ['rating', 'Rating']] as const)
    .map(([k, n]) => `<th aria-sort="${sort.key === k ? (sort.down ? 'descending' : 'ascending') : 'none'}">${btn('order:' + k, n + (sort.key === k ? `<i class="h-sort ${sort.down ? '' : 'h-asc'}"></i>` : ''))}</th>`)
    .join('');
  return `<div class="h-market"><section class="h-panel"><div class="h-body h-table"><table><thead><tr>${head}</tr></thead><tbody>${list.filter((m) => m.id !== me).map(line).join('')}</tbody><tfoot>${line(list.find((m) => m.id === me)!)}</tfoot></table></div></section>
  <aside class="h-id" style="--paint:${S.teamTint(c.tier, at >> 1)}"><h3>${flagOf(c, at)}<span>${fullName(S.nameOf(c, at))}</span></h3><p>${team(at >> 1, c.tier)}</p>
    <div class="h-id-acclaim"><b>${it.acclaim}</b><span>Acclaim</span>${slant(it.acclaim)}</div>
    <div class="h-id-rating"><b>${r.overall}</b> Rating</div><dl>${stats.map(([name, short, k]) => `<div title="${name}"><dd>${r[k]}</dd><dt>${short}</dt></div>`).join('')}</dl>
    <div class="h-id-focus" title="${focusNote}"><b>${focus(c, at)}</b> Foc</div>
    <p class="h-id-now">P${place}, ${c.stats[at]} pts${at === me ? '' : ', number ' + S.numberOf(c, at)}</p>
    <div class="h-id-value"><b>${fmt(it.value)} cr</b><span>Market value</span></div><div class="h-id-pay"><b>${fmt(wage(c, at))} cr</b><span>Pay per race</span></div></aside>${slot()}</div>`;
}
