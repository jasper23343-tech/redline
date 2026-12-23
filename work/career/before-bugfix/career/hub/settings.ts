import * as S from '../state';
import { btn, options, panel } from './util';

export const difficulty = (v: number) =>
  v < 30 ? 'Beginner' : v <= 60 ? 'Club' : v <= 85 ? 'Pro' : v <= 100 ? 'Elite' : 'Legend';
export function preset(c: S.Career, i: number) {
  c.ai = [25, 60, 90][i];
  c.level = i;
  c.assists =
    i === 1
      ? S.defaultAssists()
      : { steer: !i, brake: !i, traction: !i, line: i ? 0 : 2, aero: !i, energy: !i, flashbacks: i ? 0 : 5 };
  c.assist = c.assists.steer;
}
const labels = {
  steer: 'Steering',
  brake: 'Automatic braking',
  traction: 'Traction control',
  line: 'Racing line',
  aero: 'Automatic straight mode',
  energy: 'Automatic energy',
  flashbacks: 'Flashbacks',
};
export function controls(c: S.Career) {
  const select = (key: string, label: string, names: string[], index: number) =>
    `<label>${label}<select name="${key}">${options(names, index)}</select></label>`;
  return `<fieldset ${c.active ? 'disabled' : ''}><label>AI difficulty <output>${difficulty(c.ai)}</output><input type="number" aria-label="AI difficulty value" min="0" max="110" name="ai" value="${c.ai}"></label>
  <input type="range" aria-label="AI difficulty" min="0" max="110" name="slider" value="${c.ai}">
  ${select('distance', 'Race distance', S.distances, c.distance)}
  ${(Object.keys(labels) as (keyof S.Assists)[]).map((k) => select(k, labels[k], k === 'line' ? ['Off', 'Corners', 'Full'] : k === 'flashbacks' ? ['0', '1', '2', '3', '4', '5'] : ['Off', 'On'], Number(c.assists[k]))).join('')}</fieldset>`;
}
export function configure(c: S.Career, el: HTMLInputElement | HTMLSelectElement) {
  const k = el.name,
    n = Number(el.value);
  if (k === 'slider' || k === 'ai') {
    c.ai = S.clamp(Math.round(n), 0, 110);
    const parent = el.closest('fieldset')!;
    parent.querySelector('output')!.value = difficulty(c.ai);
    parent.querySelector<HTMLInputElement>(k === 'ai' ? '[name=slider]' : '[name=ai]')!.value = String(c.ai);
  } else if (k === 'distance') c.distance = n;
  else if (k in labels) {
    Object.assign(c.assists, { [k]: k === 'line' || k === 'flashbacks' ? n : !!n });
    c.assist = c.assists.steer;
  }
}
const keys = { Throttle: 'W', Brake: 'S', Steer: 'A D', 'Deploy battery': 'Space', 'Straight mode': 'E', Flashback: 'F', Camera: 'C', 'Pit request': 'B', Recover: 'R', Pause: 'Esc' };
const pad = { Throttle: 'RT', Brake: 'LT', Steer: 'Left stick', 'Deploy battery': 'A', 'Straight mode': 'B', Flashback: 'X', Camera: 'LB', 'Pit request': 'Y', Recover: 'View', Pause: 'Menu' };
export const settings = (c: S.Career) => `<div class="h-split h-settings">${panel('Race settings', controls(c), '', 'h-scroll')}
<div class="h-stack">${panel('Controls', `<div class="h-keys"><span></span><b>Keyboard</b><b>Gamepad</b>${Object.entries(keys).map(([k, v]) => `<span>${k}</span><span>${v.split(' ').map((x) => (v === 'Left stick' ? v : `<kbd>${x}</kbd>`)).join(' ')}</span><span><kbd>${pad[k as keyof typeof pad]}</kbd></span>`).join('')}</div>`)}
${panel('Save', `<p>Career progress is saved in this browser.</p>${btn('erase', 'Erase career', 'h-item')}<small><a href="https://sketchfab.com/3d-models/f48f8e66bba6492eadc000d2585b6a32" target="_blank" rel="noopener">Kart by scailman (CC BY)</a> &nbsp; <a href="./career/Kenney.txt" target="_blank">Kenney Car Kit</a> &nbsp; <a href="./career/Circuits.txt" target="_blank">Circuits by T. Bacinger</a></small>`)}</div></div>`;
