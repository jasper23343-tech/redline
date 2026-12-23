import * as S from '../state';
import * as R from '../record';
import { arrows, chevrons } from './icons';
import { focus, focusNote, fullName, slot } from './util';

const chip = (value: number, name: string, way: 'l' | 'r', end: boolean, note = '') => {
  const d = way === 'l' ? (end ? 'M12 1H99L88 20 99 39H12L1 20Z' : 'M12 1H99V39H12L1 20Z') : end ? 'M88 1H1L12 20 1 39H88L99 20Z' : 'M88 1H1V39H88L99 20Z';
  return `<span class="h-chip" title="${note}"><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg><b>${value}</b>${name}</span>`;
};
export function recognition(c: S.Career) {
  const r = R.recognition(c), me = S.me(c), rating = (id: number) => S.rating(c, id).overall;
  const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%';
  // the part of your share that comes from the bonus, not from your rating
  const extra = r.bonus > 0 ? Math.min(60, (r.bonus / r.you) * 100) : 0;
  const focusOf = (id: number) => chip(focus(c, id), 'FOC', id === me ? 'l' : 'r', false, focusNote), ratingOf = (id: number) => chip(rating(id), 'RTG', id === me ? 'l' : 'r', true, 'Driver rating');
  return `<div class="h-recognition">${slot()}<header>${arrows}<h1 class="h-outline">Recognition</h1></header>
  <div class="h-share"><div class="h-names"><span>${fullName(c.name)}</span><span>${fullName(S.nameOf(c, me + 1))}</span></div>
    <div class="h-tug" style="--you:${r.you}%"><div style="--extra:${extra}%"><b>${r.you}<small>%</small></b></div><div><b>${r.mate}<small>%</small></b></div></div>
    <div class="h-chips"><span>${ratingOf(me) + focusOf(me)}</span><span>${focusOf(me + 1) + ratingOf(me + 1)}</span></div></div>
  <div class="h-perks"><div class="h-bonus-chip"><svg viewBox="0 0 224 40" preserveAspectRatio="none" aria-hidden="true"><path d="M14 1H210L223 20 210 39H14L1 20Z"/></svg><span>Inc. ${signed(r.bonus)} bonus</span></div>
    <div class="h-perk-head"><span>Perk</span><span>Recognition</span></div>
    <ol>${r.perks.map((p, i) => `<li class="${p.open ? 'h-open' : ''}"><span>${p.name}</span><b>${chevrons(1 + Math.min(2, Math.floor(i / 2)))}${p.at}%</b></li>`).join('')}</ol>
    <dl class="h-breakdown">${r.parts.map((p) => `<div><dt>${p.name}</dt><dd>${signed(p.value)}</dd></div>`).join('')}</dl></div></div>`;
}
