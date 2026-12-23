import * as S from '../state';
import type { Routes } from '../session';
import { flag, placeOf } from './flags';
import { btn, course, map, result } from './util';
export function calendar(c: S.Career, routes: Routes) {
  return `<div class="h-calendar" style="--n:${S.calendars[c.tier].length}">${S.calendars[c.tier]
    .map((id, i) => {
      const index = c.history.findIndex((r) => r.season === c.season && r.tier === c.tier && r.track === id), r = c.history[index];
      const current = c.round === i;
      const inside = `<span>${flag(placeOf(id))}${String(i + 1).padStart(2, '0')}${S.sprintRounds[c.tier]?.includes(id) ? '<b>Sprint</b>' : ''}</span>${map(course(id, routes), true)}<strong>${S.tracks[id]}</strong><small>${r ? `<b>${result(r)}</b>${r.points} pts` : current ? 'This weekend' : S.laps(c) + ' laps'}</small>`;
      return current ? btn('tab:0', inside, 'h-primary') : r ? btn('report:' + index, inside, r.dnf ? '' : r.place === 1 ? 'h-first' : r.place <= 3 ? 'h-top' : '') : `<article>${inside}</article>`;
    })
    .join('')}</div>`;
}
