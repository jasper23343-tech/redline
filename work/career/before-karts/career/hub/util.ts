import * as S from '../state';
import { Road } from '../sim';
import type { Routes } from '../session';
import { codeOf, flag } from './flags';
export const esc = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
export const fmt = (n: number) => n.toLocaleString('en-US');
export const plus = (n: number) => (n > 0 ? '+' : '') + fmt(n);
export const btn = (action: string, label: string, cls = '', disabled = false) =>
  `<button type="button" data-do="${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`;
export const team = (i: number) => `<span class="h-team" style="--paint:${S.colors[i]}">${S.teams[i]}</span>`;
export const row = (text: string, value: string | number) =>
  `<div class="h-row"><span>${text}</span><b>${value}</b></div>`;
export const result = (r: S.Report) => (r.dnf ? 'DNF' : 'P' + r.place);
/** A smoked-glass panel with a title strip. */
export const panel = (title: string, body: string, extra = '', cls = '') =>
  `<section class="h-panel ${cls}"><header><h3>${title}</h3>${extra}</header><div class="h-body" ${cls.includes('h-scroll') && !/<(button|input|select)/.test(body) ? 'tabindex="0"' : ''}>${body}</div></section>`;
export const tag = (text: string, cls = '') => `<span class="h-tag ${cls}">${text}</span>`;
export const meter = (value: number, cls = '') => `<i class="h-meter ${cls}"><i style="width:${S.clamp(value)}%"></i></i>`;
export const subs = (names: string[], at: number) =>
  `<div class="h-subs">${names.map((n, i) => btn('sub:' + i, n, i === at ? 'h-current' : '')).join('')}</div>`;
export const flagOf = (c: S.Career, id: number) => flag(id === S.me(c) ? codeOf(c.nation) : S.nations[c.seats[id]]);
/** First name small, surname large, the way timing screens write it. */
export function person(c: S.Career, id: number) {
  const parts = S.nameOf(c, id).trim().split(' '), last = parts.pop()!;
  return `<span class="h-name">${flagOf(c, id)}<span><small>${esc(parts.join(' ')) || '&nbsp;'}</small><strong>${esc(last)}</strong></span></span>`;
}
/** Rating card: the overall figure feeds the four numbers below it. */
export function card(c: S.Career, id: number, extra = '') {
  const r = S.rating(c, id);
  return `<div class="h-card">${person(c, id)}${extra}<div class="h-rating"><b>${r.overall}</b><span>RTG</span></div><dl>${[
    ['EXP', r.experience, 'Experience'], ['RAC', r.racecraft, 'Racecraft'], ['AWA', r.awareness, 'Awareness'], ['PAC', r.pace, 'Pace'],
  ].map(([k, v, t]) => `<div title="${t}"><dt>${k}</dt><dd class="${Number(v) >= 85 ? 'h-good' : ''}">${v}</dd></div>`).join('')}</dl></div>`;
}
/** Contract objectives with a segment for every race still needed. */
export const progress = (c: S.Career) =>
  S.contractGoals(c)
    .map((g) => `<div class="h-goal ${g.done ? 'h-met' : ''}"><span>${g.text}</span><b>${g.done ? 'Met' : g.have + ' / ' + g.need}</b><i>${Array.from({ length: g.need }, (_, i) => `<i class="${i < g.have || g.done ? 'h-lit' : ''}"></i>`).join('')}</i><small>${g.reward}</small></div>`)
    .join('');
export const options = (names: string[], value: number) =>
  names.map((n, i) => `<option value="${i}" ${value === i ? 'selected' : ''}>${esc(n)}</option>`).join('');
export const teams = (c: S.Career) => S.teams.slice(0, S.count(c) / 2).map((_, i) => i);
export function ink(hex: string) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((s) => parseInt(s, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? 'black' : 'white';
}
const roads = new Map<string, Road>();
export function course(id: string, routes: Routes) {
  if (!roads.has(id)) roads.set(id, new Road(id, routes));
  return roads.get(id)!;
}
export function map(road: Road, mini = false) {
  const path = road.path,
    xs = path.map((p) => p.x),
    zs = path.map((p) => p.z);
  const x = Math.min(...xs),
    z = Math.min(...zs),
    w = Math.max(...xs) - x,
    h = Math.max(...zs) - z,
    u = Math.max(w, h) / 100;
  const points = path.filter((_, i) => !(i % Math.max(1, Math.floor(path.length / (mini ? 110 : 400)))));
  const n = points.length;
  points.push(points[0]);
  const mark = (i: number, d: string) => {
    const a = points[i],
      b = points[i + 1];
    return `<path fill="white" stroke="#101114" stroke-width=".55" transform="translate(${a.x} ${a.z}) rotate(${(Math.atan2(b.z - a.z, b.x - a.x) * 180) / Math.PI}) scale(${u})" d="${d}"/>`;
  };
  return `<svg role="img" aria-label="Track layout" viewBox="${x - 6 * u} ${z - 6 * u} ${w + 12 * u} ${h + 12 * u}">${(mini
    ? ['currentColor']
    : ['#fa6371', '#68bbff', '#ffcd56']
  )
    .map(
      (color, i, list) =>
        `<polyline fill="none" stroke="${color}" stroke-width="${mini ? 2 : 4}" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${points
          .slice(Math.floor((n * i) / list.length), Math.floor((n * (i + 1)) / list.length) + 1)
          .map((p) => p.x + ',' + p.z)
          .join(' ')}"/>`,
    )
    .join('')}${mini ? '' : mark(0, 'M-1 -5H1V5H-1Z') + mark(Math.floor(n * 0.12), 'M4 0L-3 -4V4Z')}</svg>`;
}
