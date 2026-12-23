import * as S from '../state';
import { btn, esc, fmt, options, tag, team, teams } from './util';
import { countries } from './flags';
import { controls } from './settings';
export function identity(root: HTMLElement, c: S.Career) {
  const input = root.querySelector<HTMLInputElement>('[name=driver]')!;
  const name = input.value.replace(/[^\p{L}\p{M}\d ._’-]/gu, '').trim();
  if (name.length < 2) {
    input.setCustomValidity('Enter at least two letters or numbers.');
    input.reportValidity();
    return false;
  }
  c.name = name;
  c.nation = countries[Number(root.querySelector<HTMLSelectElement>('[name=nation]')!.value)];
  return true;
}
const steps = ['Driver licence', 'Team', 'Race settings'];
export function create(c: S.Career, step: number) {
  const intro = ['', 'Who is driving?', 'Choose a team', 'Set the difficulty'][step];
  return `<div class="h-create"><section>${tag('New career')}<h1>${intro}</h1>
  ${
    step === 1
      ? `<label>Driver name<input name="driver" required maxlength="22" placeholder="Your name" autocomplete="off" value="${esc(c.name)}"></label><label>Nationality<select name="nation">${options(countries, countries.indexOf(c.nation))}</select></label><p>You start in karts. Four promotions take you to F1.</p>`
      : step === 2
        ? teams(c).map((i) => { const t = S.terms(c, i, 0); return btn('team:' + i, `${team(i)}<span>Target P${t.target}</span><b>${fmt(t.pay)} cr</b>`, 'h-offer ' + (c.team === i ? 'h-selected' : '')); }).join('')
        : `<div class="h-presets">${['Easy', 'Standard', 'Hard'].map((n, i) => btn('preset:' + i, n, c.ai === [25, 60, 90][i] ? 'h-selected' : '')).join('')}</div>${controls(c)}`
  }
  <div class="h-actions">${step > 1 ? btn('back', 'Back') : ''}${btn('next', step === 3 ? 'Sign with ' + S.teams[c.team] : 'Continue', 'h-primary')}</div></section>
  <ol class="h-steps">${steps.map((n, i) => `<li class="${i < step ? 'h-lit' : ''}">${n}${i === 0 && step > 1 ? ' &nbsp;<b>' + esc(c.name) + '</b>' : i === 1 && step > 2 ? ' &nbsp;<b>' + S.teams[c.team] + '</b>' : ''}</li>`).join('')}</ol></div>`;
}
