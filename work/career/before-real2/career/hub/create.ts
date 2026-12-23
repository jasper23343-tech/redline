import * as S from '../state';
import { btn, esc, fmt, options, slot, team, teams } from './util';
import { countries } from './flags';
import { controls } from './settings';
export function identity(root: HTMLElement, c: S.Career) {
  const input = root.querySelector<HTMLInputElement>('[name=driver]')!;
  const name = input.value.replace(/[^\p{L}\p{M}\d ._’-]/gu, '').replace(/\s+/g, ' ').trim();
  if ((name.match(/[\p{L}\d]/gu) ?? []).length < 2) {
    input.setCustomValidity('Enter at least two letters or numbers.');
    input.reportValidity();
    return false;
  }
  c.name = name;
  c.nation = countries[Number(root.querySelector<HTMLSelectElement>('[name=nation]')!.value)];
  return true;
}
export function create(c: S.Career, step: number) {
  const intro = ['', 'Who is driving?', 'Choose a team', 'Set the difficulty'][step];
  return `<div class="h-create"><section class="h-panel"><h2>${intro}</h2><div class="h-body">
  ${
    step === 1
      ? `<label>Driver name<input name="driver" required maxlength="22" placeholder="Your name" autocomplete="off" value="${esc(c.name)}"></label>${btn('suggest', 'Suggest a name', 'h-item')}<label>Nationality<select name="nation">${options(countries, countries.indexOf(c.nation))}</select></label><p>You start in karts. Four promotions take you to F1.</p>`
      : step === 2
        ? teams(c).map((i) => { const t = S.terms({ ...c, team: i }, i, 0); return btn('team:' + i, `${team(i, c.tier)}<span>Target P${t.target}</span><b>${fmt(t.pay)} cr</b>`, 'h-item h-offer ' + (c.team === i ? 'h-selected' : '')); }).join('')
        : `<div class="h-presets">${['Easy', 'Standard', 'Hard'].map((n, i) => btn('preset:' + i, n, 'h-item ' + (c.ai === [25, 60, 90][i] ? 'h-selected' : ''))).join('')}</div>${controls(c)}`
  }
  </div><div class="h-actions">${step > 1 ? btn('back', 'Back', 'h-item') : ''}${btn('next', step === 3 ? 'Sign with ' + S.teamName(c.tier, c.team) : 'Continue', 'h-primary h-red-key')}</div></section>${slot()}</div>`;
}
