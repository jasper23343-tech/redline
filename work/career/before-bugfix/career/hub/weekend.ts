import * as S from '../state';
import type { Routes } from '../session';
import { trackFacts } from '../facts';
import { flag, placeOf } from './flags';
import { globe } from './icons';
import { btn, course, esc, map, panel, person, progress, slot, tag, team } from './util';

export const recommended = (c: S.Career) => (S.rain(c) ? 2 : c.tier === 2 ? 1 : 0);
export function weekend(c: S.Career, routes: Routes, message: string, complete: string) {
  const id = S.venue(c), road = course(id, routes), f = trackFacts(road);
  const sprint = S.isSprint(c), practice = Object.keys(c.practice).length, grid = !!c.grid, left = S.sessionsLeft(c);
  const next = !grid ? (left && !practice ? 'practice' : 'quali') : sprint && !c.sprinted ? 'sprint' : 'race';
  const goal = S.challenge(c), v = c.visit, r = c.rival, lead = Math.max(S.rivalTarget, r.you, r.them);
  function step(action: string, name: string, detail: string, done: boolean, locked: boolean) {
    const primary = next === action;
    const status = locked ? 'Locked' : done ? 'Done' : primary ? (c.active ? 'Resume' : 'Up next') : 'Available';
    return btn(
      'open:' + action,
      `<small>${status}</small><strong>${name}</strong><span>${detail}</span>`,
      'h-item h-session ' + (primary ? 'h-primary h-red-key ' : '') + (done ? 'h-over ' : '') + (complete === action ? 'h-finish' : ''),
      locked || (done && action !== 'practice') || (action === 'practice' && (grid || (!left && !!practice))),
    );
  }
  const pips = `<i class="h-pips">${Array.from({ length: S.sessionsFor(c) }, (_, i) => `<i class="${i < c.sessions ? 'h-lit' : ''}"></i>`).join('')}</i>`;
  return `<div class="h-home">
  <section class="h-panel h-event">
    <div>${tag('Round ' + (c.round + 1) + ' of ' + S.calendars[c.tier].length)}${sprint ? tag('Sprint', 'h-alt') : ''}${S.rain(c) ? tag('Rain expected', 'h-wet') : ''}</div>
    <h1>${flag(placeOf(id))}${S.tracks[id]}</h1>
    <div class="h-map">${map(road)}</div>
    <dl class="h-facts"><div><dd>${f.km.toFixed(2)}</dd><dt>km</dt></div><div><dd>${f.corners}</dd><dt>corners</dt></div><div><dd>${S.laps(c)}</dd><dt>laps</dt></div><div><dd>${S.count(c)}</dd><dt>drivers</dt></div></dl>
    <p class="h-bonus"><b>+${goal.bonus} cr</b> ${goal.goal}</p>
  </section>
  <div class="h-center">${slot()}${message ? `<div role="status">${esc(message)}</div>` : ''}</div>
  <aside>
    ${panel('Contract', progress(c), `<b>Target P${S.aim(c)}</b>`)}
    ${
      v
        ? panel(
            S.specialists[v.dept],
            `${v.tasks
              .map((k, i) =>
                v.pick < 0
                  ? btn('pick:' + i, `<b>${S.taskText(c, k)}</b><small>${S.perkText[i + 1]}</small>`, 'h-item h-choice', grid)
                  : v.pick === i ? `<div class="h-choice h-taken"><b>${S.taskText(c, k)}</b><small>${S.perkText[i + 1]}</small></div>` : '')
              .join('')}`,
            `<b>${S.departments[v.dept]}${v.pick < 0 ? ', pick one' : ''}</b>`,
          )
        : panel('Development', c.jobs.length ? c.jobs.map((j) => `<div class="h-row"><span>${S.techById.get(j.id)!.name}</span><b>${Math.max(1, j.ready - c.round)} rd</b></div>`).join('') : '<p>Nothing in production.</p>', `<b>${c.jobs.length} / ${S.slots(c)}</b>`)
    }
    ${panel(
      'Rivalry',
      `<div class="h-duel">${person(c, S.me(c))}<b>${r.you}</b><b>${r.them}</b>${person(c, r.id)}</div><i class="h-versus"><i style="width:${(r.you / lead) * 100}%"></i><i style="width:${(r.them / lead) * 100}%"></i></i>`,
      `<b>First to ${S.rivalTarget}</b>`,
    )}
    ${btn('tab:4', `<small>${S.news(c)[0]?.tag ?? ''}</small><b>${esc(S.news(c)[0]?.title ?? '')}</b>`, 'h-item h-headline')}
  </aside>
  <div class="h-flow">
    ${step('practice', 'Practice', grid ? (practice ? 'Finished' : 'Skipped') : pips + (left ? left + (left === 1 ? ' session left' : ' sessions left') : 'Sessions used'), !!practice || grid, false)}
    ${step('quali', 'Qualifying', grid ? 'Grid P' + c.grid : c.drop ? c.drop + '-place grid penalty' : 'Set a lap time', grid, false)}
    ${sprint ? step('sprint', 'Sprint', c.sprintNote ? esc(c.sprintNote.replace(/^Sprint: /, '')) : S.laps(c, true) + ' laps', c.sprinted, !grid) : ''}
    ${step('race', 'Race', grid ? 'Start P' + c.grid : S.laps(c) + ' laps', false, !grid || (sprint && !c.sprinted))}
    ${btn('online', `<small>Other drivers</small><strong>Online racing</strong><span>${globe}Open a lobby</span>`, 'h-item h-session h-online')}
  </div></div>`;
}

export function dialog(c: S.Career, open: string) {
  if (c.decision < 0) {
    const id = S.eventId(c), [question, ...choices] = S.incidents[id];
    return `${tag('Incoming call')}<h2>${question}</h2><p>${team(id === 8 ? S.suitor(c) : c.team, c.tier)}</p>${choices
      .map((s, i) => {
        const [label, detail] = s.split(' · ');
        return btn('decide:' + i, `<b>${label}</b><small>${detail}</small>`, 'h-item h-choice', !i && c.cash < S.incidentCost(id));
      })
      .join('')}`;
  }
  if (open === 'practice') {
    const left = S.sessionsLeft(c);
    return `${tag('Practice')}<h2>${left ? 'Choose a programme' : 'No sessions left'}</h2><p>${left} of ${S.sessionsFor(c)} sessions left. Each one helps the car this weekend.</p>${S.programmesFor(c)
      .map((p) => {
        const grade = c.practice[p.id] ?? 0;
        return btn(
          'run:practice:' + p.id,
          `<span><b>${p.name}</b><small>${p.how}</small></span><span class="h-side"><b>${S.weekendNotes[p.id]}</b><small>${grade ? S.grades[grade] : 'Up to ' + S.programmeRp(c, 3) + ' RP'}</small><i class="h-pips">${[1, 2, 3].map((i) => `<i class="${grade >= i ? 'h-lit' : ''}"></i>`).join('')}</i></span>`,
          'h-item h-choice h-wide', !left || grade === 3,
        );
      })
      .join('')}`;
  }
  if (open === 'quali')
    return `${tag('Qualifying')}<h2>One lap for the grid</h2><p>Research and factory work lock once the grid is set.</p>${btn('run:quali', 'Start qualifying', 'h-primary h-red-key') + btn('skip', 'Skip and start last', 'h-item')}`;
  const tyres = c.tier < 3 ? [0, 1, 2] : [0, 3, 1, 4, 2];
  const paint = ['#f0433a', '#f4f4f4', '#3a8dff', '#ffd23c', '#43c463'];
  return `${tag(open === 'sprint' ? 'Sprint' : 'Race')}<h2>Starting tyres</h2><p>${S.rain(c) ? 'Rain expected' : 'Dry'}. You start P${c.grid}.</p><div class="h-tyres">${tyres.map((i) => btn('tyre:' + i, `<i style="--paint:${paint[i]}"></i><b>${['Soft', 'Hard', 'Wet', 'Medium', 'Inter'][i]}</b>${recommended(c) === i ? '<small>Recommended</small>' : ''}`, 'h-item ' + (i === c.tyre ? 'h-selected' : ''))).join('')}</div>${btn('run:' + open, open === 'sprint' ? 'Start sprint' : 'Start race', 'h-primary h-red-key')}`;
}
