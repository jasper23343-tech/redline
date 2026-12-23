import './look.css';
import { helmetNames, helmetPaint } from '../helmet';
import { clamp, teamPaint, type Career, type Look } from '../state';
import type { Person } from './stage';
import { slot } from './util';

export type Choice = { name: string; colour: string };
export const faceNames = ['Even', 'Slim', 'Broad', 'Long', 'Round', 'Square'];
export const skinTones: Choice[] = [
  { name: 'Porcelain', colour: '#eac4ab' }, { name: 'Fair', colour: '#e6b799' }, { name: 'Light', colour: '#d9a27e' }, { name: 'Olive', colour: '#c48c64' },
  { name: 'Tan', colour: '#a9724c' }, { name: 'Brown', colour: '#875638' }, { name: 'Deep', colour: '#623d29' }, { name: 'Dark', colour: '#4e3224' },
];
export const eyeColours: Choice[] = [{ name: 'Brown', colour: '#5a3519' }, { name: 'Dark', colour: '#2c1a10' }, { name: 'Hazel', colour: '#7a6230' }, { name: 'Green', colour: '#55704e' }, { name: 'Blue', colour: '#64839c' }];
export const hairNames = ['Shaved', 'Short crop', 'Quiff', 'Side part', 'Curly', 'Tight coils', 'Tied back', 'Shoulder length'];
export const hairColours: Choice[] = [
  { name: 'Black', colour: '#17120f' }, { name: 'Dark brown', colour: '#2f1e14' }, { name: 'Brown', colour: '#553722' }, { name: 'Light brown', colour: '#80593a' },
  { name: 'Blond', colour: '#c39a5e' }, { name: 'Red', colour: '#7d3a20' }, { name: 'Grey', colour: '#9a9793' },
];
export const browNames = ['Thin', 'Medium', 'Heavy'];
export const beardNames = ['None', 'Stubble', 'Goatee', 'Short beard', 'Full beard'];
export const headwearNames = ['Nothing', 'Team cap', 'Helmet'];
export const visors: Choice[] = [{ name: 'Teal', colour: '#30bbc0' }, { name: 'Gold', colour: '#f3a348' }, { name: 'Blue', colour: '#34adfc' }, { name: 'Orange', colour: '#ff6b27' }, { name: 'Violet', colour: '#b289fa' }];
/** An empty colour is the team's own. The order is the one kartKit.ts paints. */
export const gloveColours: Choice[] = [{ name: 'Black', colour: '#14171d' }, { name: 'White', colour: '#eceae2' }, { name: 'Team', colour: '' }, { name: 'Red', colour: '#c3161f' }];

const paints = ['', '#f5222d', '#ff7a1a', '#ffd23c', '#35b34a', '#1fc2b0', '#2f7df0', '#1b2f7a', '#7a3fd0', '#f05a9c', '#f3f3ed', '#8d9299', '#101421'];
const paintNames = ['Standard', 'Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Navy', 'Purple', 'Pink', 'White', 'Grey', 'Black'];
const sections = ['Head', 'Hair', 'Helmet', 'Suit and number'];
/** How many choices each field has. */
const sizes = {
  face: faceNames.length, skin: skinTones.length, eyes: eyeColours.length, hair: hairNames.length, hairColour: hairColours.length, brows: browNames.length, beard: beardNames.length,
  headwear: headwearNames.length, helmet: helmetNames.length, visor: visors.length, gloves: gloveColours.length,
};
let section = 0;

const button = (code: string, label: string, body: string, on: boolean, cls: string) =>
  `<button type="button" data-do="look:${code}" class="h-item ${cls} ${on ? 'h-selected' : ''}" aria-pressed="${on}" aria-label="${label}" title="${label}">${body}</button>`;
const step = (by: string, label: string) => `<button type="button" data-do="look:number:${by}" class="h-item l-step" aria-label="${label}">${by}</button>`;
const group = (title: string, value: string, body: string, cls = '') => `<div class="l-group ${cls}" role="group" aria-label="${title}"><h4>${title}<span>${value}</span></h4><div>${body}</div></div>`;
const words = (title: string, field: keyof typeof sizes, names: string[], now: number) =>
  group(title, '', names.map((n, i) => button(`${field}:${i}`, n, n, i === now, 'l-word')).join(''), names.length % 3 ? (names.length === 5 ? 'l-five' : '') : 'l-three');
const swatches = (title: string, field: string, list: Choice[], now: number) =>
  group(title, list[now]?.name ?? '', list.map((x, i) => button(`${field}:${i}`, `${title}: ${x.name}`, `<i style="background:${x.colour}"></i>`, i === now, 'l-swatch')).join(''), list.length > 8 ? 'l-colours l-wide' : 'l-colours');
/** The driver editor page (Driver > Customisation). Buttons use data-do="look:<field>:<value>". */
export function look(c: Career): string {
  const l = c.look, team = teamPaint(c.tier, c.team), standard = helmetPaint({ ...l, paint: ['', '', ''] }, c.tier, c.team);
  const body = [
    () => words('Face', 'face', faceNames, l.face) + swatches('Skin', 'skin', skinTones, l.skin) + swatches('Eyes', 'eyes', eyeColours, l.eyes) + words('Eyebrows', 'brows', browNames, l.brows),
    () => words('Hairstyle', 'hair', hairNames, l.hair) + swatches('Hair colour', 'hairColour', hairColours, l.hairColour) + words('Beard', 'beard', beardNames, l.beard),
    () => words('Design', 'helmet', helmetNames, l.helmet)
      + ['Main colour', 'Base colour', 'Accent colour'].map((t, k) => swatches(t, 'paint' + k, paints.map((x, i) => ({ name: paintNames[i], colour: x || standard[k] })), Math.max(0, paints.indexOf(l.paint[k])))).join('')
      + '<div class="l-pair">' + swatches('Visor', 'visor', visors, l.visor) + swatches('Gloves', 'gloves', gloveColours.map((x) => ({ ...x, colour: x.colour || team })), l.gloves) + '</div>',
    () => words('In the menus', 'headwear', headwearNames, l.headwear)
      + group('Racing number', '', step('-10', 'Ten lower') + step('-1', 'One lower') + `<b class="l-number" aria-live="polite">${l.number}</b>` + step('+1', 'One higher') + step('+10', 'Ten higher'), 'l-count')
      + '<p>The suit carries your team colours, sponsors, surname and number.</p>',
  ][section]();
  return `<div class="l-page"><section class="h-panel"><header><h3>Customisation</h3></header>
  <div class="l-sections" role="group" aria-label="Section">${sections.map((n, i) => button('section:' + i, n, n, i === section, 'l-section')).join('')}</div>
  <div class="h-body">${body}</div>
  <div class="l-foot"><button type="button" data-do="look:random:1" class="h-item">Randomise</button></div></section>${slot()}</div>`;
}
/** How close the camera is for the open section. */
export const lookFrame = (): 'face' | 'waist' => (section < 2 ? 'face' : 'waist');
/** The driver as the open section shows them: bare head for the face and hair, helmet and gloves on for the helmet. */
export const lookPerson = (who: Person): Person => ({ ...who, pose: section === 2 ? 'Hips' : 'Stand', look: section === 3 ? who.look : { ...who.look, headwear: section === 2 ? 2 : 0 } });

const any = (n: number) => Math.floor(Math.random() * n);
/** Apply one editor action. `code` is everything after "look:". Returns false when it is not valid. */
export function changeLook(c: Career, code: string): boolean {
  const parts = code.split(':'), [field, text] = parts, n = Number(text), l = c.look;
  if (parts.length !== 2 || !/^[+-]?\d{1,2}$/.test(text)) return false;
  if (field === 'section') {
    if (!sections[n] || n === section) return false;
    section = n;
    return true;
  }
  if (field === 'random') {
    const face = any(sizes.face), smooth = face === 1 || face === 4, three = (): Look['paint'] => [paints[any(paints.length)], paints[any(paints.length)], paints[any(paints.length)]];
    const next: Look = { ...l, face, skin: any(sizes.skin), eyes: any(sizes.eyes), hair: any(sizes.hair), hairColour: any(sizes.hairColour), brows: any(sizes.brows), beard: smooth ? 0 : any(sizes.beard), helmet: any(sizes.helmet), visor: any(sizes.visor), gloves: any(sizes.gloves), paint: three() };
    // three different helmet colours
    while (new Set(helmetPaint(next, c.tier, c.team)).size < 3) next.paint = three();
    c.look = next;
    return true;
  }
  if (field === 'number') {
    const to = clamp(l.number + n, 2, 99);
    if (to === l.number) return false;
    l.number = to;
    return true;
  }
  const part = /^paint([0-2])$/.exec(field);
  if (part) {
    const k = Number(part[1]);
    if (paints[n] === undefined || l.paint[k] === paints[n]) return false;
    l.paint[k] = paints[n];
    return true;
  }
  if (!Object.hasOwn(sizes, field)) return false;
  const key = field as keyof typeof sizes;
  if (n < 0 || n >= sizes[key] || l[key] === n) return false;
  l[key] = n;
  return true;
}
