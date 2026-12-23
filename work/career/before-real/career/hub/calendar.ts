import * as S from '../state';
import type { Routes } from '../session';
import { scored } from '../record';
import { flag, placeOf } from './flags';
import { btn, course, map, result } from './util';
export function calendar(c: S.Career, routes: Routes) {
  const list = S.calendars[c.tier];
  return `<div class="h-calendar ${list.length < 7 ? 'h-few' : ''}">${list
    .map((id, i) => {
      const index = c.history.findIndex((r) => r.season === c.season && r.tier === c.tier && r.track === id), r = c.history[index], current = c.round === i;
      const inside = `<span>${flag(placeOf(id))}Round ${i + 1}${S.sprintRounds[c.tier]?.includes(id) ? '<em>Sprint</em>' : ''}</span>${map(course(id, routes), true)}<strong>${S.tracks[id]}</strong><small>${r ? `<b>${result(r)}</b>${scored(r)} pts` : current ? '<b>This weekend</b>' : S.laps(c) + ' laps'}</small>`;
      return current ? btn('tab:0', inside, 'h-selected') : r ? btn('report:' + index, inside, r.dnf ? '' : r.place === 1 ? 'h-first' : r.place <= 3 ? 'h-top' : '') : `<article>${inside}</article>`;
    })
    .join('')}</div>`;
}
