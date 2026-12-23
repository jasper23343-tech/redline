import * as S from '../state';
import * as R from '../record';
import { codeOf, flag } from './flags';
import { icon, type Icon } from './icons';
import { esc, fmt, slot } from './util';

export const shortName = (name: string) => name.normalize('NFD').replace(/[^\p{L} ]/gu, '').trim().split(' ').pop()!.slice(0, 3).toUpperCase();
export function statistics(c: S.Career) {
  const s = R.statistics(c), raced = c.history.length > 0, mean = (n: number) => (raced && n ? String(n) : '–');
  const tiles: [Icon, string, string, string | number][] = [
    ['driverTitle', 'Drivers’', 'championships', s.championships], ['teamTitle', 'Constructors’', 'championships', s.teamTitles], ['pole', 'Pole', 'positions', s.poles],
    ['star', 'Total', 'points', fmt(s.points)], ['wins', 'Race', 'wins', s.wins], ['podium', 'Podium', 'finishes', s.podiums],
    ['finish', 'Average', 'finish', mean(s.averageFinish)], ['grid', 'Average', 'grid', mean(s.averageGrid)], ['road', 'Kilometres', 'driven', fmt(s.kilometres)],
    ['watch', 'Fastest', 'laps', s.fastestLaps], ['loop', 'Laps', 'driven', fmt(s.laps)], ['pen', 'Teams', 'joined', s.teams],
  ];
  const line = (name: string, value: string) => `<dt>${name}</dt><dd>${value}</dd>`;
  return `<div class="h-stats"><section class="h-portrait">${slot()}<dl>${line('Driver name', esc(c.name)) + line('Short name', esc(shortName(c.name))) + line('Driver number', String(S.numberOf(c, S.me(c)))) + line('Team', S.teamName(c.tier, c.team)) + line('Country / region', flag(codeOf(c.nation)) + esc(c.nation))}</dl></section>
  <section class="h-tiles">${tiles.map(([name, a, b, v]) => `<div>${icon(name)}<span>${a}<br>${b}</span><b>${v}</b></div>`).join('')}</section></div>`;
}
