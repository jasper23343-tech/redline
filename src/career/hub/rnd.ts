import * as S from '../state';
import { btn, fmt, row, team, teams, esc, panel } from './util';

const status = { done: 'Fitted', building: 'Building', ready: 'Ready', short: 'Pending', locked: 'Locked' };
const effects = {
  aero: 'Downforce',
  drag: 'Drag reduction',
  power: 'Power',
  grip: 'Grip',
  brake: 'Braking',
  tyre: 'Tyre life',
  tough: 'Durability',
  energy: 'Energy',
};
export function factory(c: S.Career) {
  return `<div class="h-factory">${S.departments
    .map((d, i) => {
      const level = c.fac[i], perk = c.perk[i], full = level >= S.facilityMax;
      return panel(
        d,
        `<div class="h-big"><strong>${level}</strong><span>of ${S.facilityMax}</span></div><i class="h-pips">${[1, 2, 3].map((k) => `<i class="${level >= k ? 'h-lit' : ''}"></i>`).join('')}</i>
        ${row('Research cost', level ? '−' + level * 7 + '%' : 'Standard') + row('Failure risk', Math.round(S.failRisk(c, i) * 100) + '%')}
        <h4>${esc(S.specialist(c, i))}</h4><p class="${perk ? 'h-good' : ''}">${perk ? S.perkText[perk] + '.' : c.visit?.dept === i ? 'Visiting this weekend.' : 'No favour owed.'}</p>
        ${btn('build:' + i, full ? 'Fully expanded' : 'Expand for ' + fmt(S.facilityCost(c, i)) + ' cr', full ? '' : 'h-red-key', full || c.active || S.seasonEnd(c) || c.cash < S.facilityCost(c, i))}`,
        `<b>${c.tech.filter((id) => S.techById.get(id)!.dept === i).length} fitted</b>`,
      );
    })
    .join('')}<p>The factory belongs to ${S.teamName(c.tier, c.team)}. Changing teams means starting again at your new one.${S.seasonEnd(c) ? ' Building opens again once you have signed for next season.' : ''}</p></div>`;
}
/** How many upgrades the factory builds at once, and what opens the next place. */
const slotNote = (c: S.Career) => [`Recognition of 35% opens a second place, 50% a third. You have ${S.share(c)}%.`, `Recognition of 50% opens a third place. You have ${S.share(c)}%.`, ''][S.slots(c) - 1];
export function upgrades(c: S.Career, selected: string, message: string) {
  const all = S.techFor(c),
    t = all.find((n) => n.id === selected) ?? all[0],
    state = S.techState(c, t);
  const branches = S.departments
    .map((d, i) => {
      const nodes = all.filter((n) => n.dept === i);
      const lines = nodes
        .map((n) =>
          n.needs
            .map((id) => {
              const parent = nodes.find((p) => p.id === id);
              if (!parent) return '';
              const x = parent.col * 100 + 50,
                y = parent.row * 50 + 25;
              return `<path d="M${x} ${y}H${x + 50}V${n.row * 50 + 25}H${n.col * 100 + 50}" vector-effect="non-scaling-stroke"/>`;
            })
            .join(''),
        )
        .join('');
      return `<div><h3>${d}</h3><div class="h-tree"><svg viewBox="0 0 400 100" preserveAspectRatio="none">${lines}</svg>${nodes
        .map((n) => {
          const s = S.techState(c, n);
          return `<button style="grid-area:${n.row + 1}/${n.col + 1}" data-do="node:${n.id}" class="h-node h-${s} ${n === t ? 'h-selected' : ''}"><b>${n.name}</b><small>${s === 'short' ? S.techCost(c, n) + ' RP' : status[s]}</small></button>`;
        })
        .join('')}</div></div>`;
    })
    .join('');
  const chart = teams(c)
    .map((i) => ({ i, v: S.teamRating(c, i)[t.dept] }))
    .sort((a, b) => b.v - a.v);
  const missing = t.needs
    .filter((id) => all.some((n) => n.id === id) && !c.tech.includes(id))
    .map((id) => S.techById.get(id)!.name);
  const over = S.seasonEnd(c);
  const reason = over && state !== 'done' ? 'The season is over. Sign a contract to carry on developing.' : c.grid ? 'Grid set. Development is locked until the next round.' : missing.length ? 'Needs ' + missing.join(' and ') + '.' : state === 'short' ? (c.jobs.length >= S.slots(c) ? ('The factory is full. ' + slotNote(c)).trim() : `You need ${fmt(S.techCost(c, t) - c.rp)} more RP.`) : { done: 'Fitted to the car.', building: 'In production.', ready: '', locked: '' }[state];
  return `<div class="h-rnd"><section class="h-branches">${branches}</section>
    <div class="h-stack">${panel(
      t.name,
      `<p>${t.note}</p>${Object.entries(t.fx).map(([k, v]) => row(effects[k as keyof S.Effects], '+' + v + '%')).join('')}
      ${row('Build time', t.rounds + (t.rounds === 1 ? ' round' : ' rounds')) + row('Failure risk', Math.round(S.failRisk(c, t.dept) * 100) + '%')}
      ${c.perk[t.dept] && state !== 'done' ? `<p class="h-good">${esc(S.specialist(c, t.dept))}: ${S.perkText[c.perk[t.dept]].toLowerCase()}.</p>` : ''}${reason ? `<p>${reason}</p>` : ''}
      ${state === 'done' || state === 'building' ? '' : btn('research:' + t.id, 'Research for ' + fmt(S.techCost(c, t)) + ' RP', 'h-red-key', !!c.grid || over || state !== 'ready')}`,
    )}${panel(
      'Production',
      `${message ? `<p role="status">${esc(message)}</p>` : ''}${c.jobs.map((j) => { const n = Math.max(1, j.ready - c.round); return `<div class="h-job"><span>${S.techById.get(j.id)!.name}<small>${n} ${n === 1 ? 'round' : 'rounds'}</small></span>${btn('rush:' + j.id, 'Rush ' + fmt(Math.round(S.rushCost(c, j))) + ' cr', '', !!c.grid || over || c.cash < S.rushCost(c, j))}</div>`; }).join('') || '<p>Nothing in production.</p>'}${slotNote(c) ? `<p>${slotNote(c)}</p>` : ''}`,
      `<b>${c.jobs.length} / ${S.slots(c)}</b>`,
    )}${panel('Car wear', `<i class="h-meter ${c.wear > 50 ? 'h-red' : ''}"><i style="width:${c.wear}%"></i></i>${btn('repair', c.wear ? 'Repair for ' + fmt(S.repairCost(c)) + ' cr' : 'No repairs needed', '', !!c.grid || !c.wear || c.cash < S.repairCost(c))}`, `<b>${c.wear}%</b>`)}</div>
    ${panel(S.departments[t.dept], chart.map(({ i, v }) => `<div class="h-gauge ${i === c.team ? 'h-mine' : ''}">${team(i, c.tier)}<i class="h-meter"><i style="width:${v}%"></i></i><b>${v}</b></div>`).join(''), '<b>Rating</b>', 'h-scroll')}</div>`;
}
