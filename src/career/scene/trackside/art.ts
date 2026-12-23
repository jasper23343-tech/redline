import * as T from 'three';
import { brands, drawBrand, loadBrands } from '../../brand';
import { flag, placeOf } from '../../hub/flags';
import { teamOf } from '../../state';
import { partners, titleOf } from './partners';

/** A rectangle of one of the two atlases: u0, v0, u1, v1 and 0 for boards or 1 for signs. */
export type Cell = [number, number, number, number, number];
const SIZE = 2048, FONT = '"Saira Variable", Arial, sans-serif';
type Pen = CanvasRenderingContext2D;
export const hex = (c: string) => Number(c.replace('#', '0x'));
export const bright = (c: string) => { const v = hex(c); return ((v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255; };
export const inkOn = (c: string) => (bright(c) > 0.56 ? '#14161a' : '#ffffff');

function sheet(name: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const map = new T.CanvasTexture(canvas);
  map.name = name; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 12;
  return { map, pen: canvas.getContext('2d')! };
}
function text(c: Pen, words: string, x: number, y: number, w: number, h: number, ink: string, weight = 800, stretch: CanvasFontStretch = 'semi-expanded') {
  c.save();
  c.font = `${weight} ${h}px ${FONT}`; c.fontStretch = stretch;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink; c.fillText(words, x, y + h * 0.04, w); c.restore();
}

/** The team's word mark, or its name in letters where the logo is only an emblem. */
function mark(c: Pen, name: string, x: number, y: number, w: number, h: number, ink: string) {
  if (name !== 'ALPINE' && (brands[name]?.aspect ?? 0) > 3.5) drawBrand(c, name, x, y, w, h, ink);
  else text(c, name, x, y, w, h * 1.15, ink);
}
/** Two lines of about the same length, or one when it is short. */
function halves(words: string) {
  const w = words.split(' ');
  if (words.length < 15 || w.length < 2) return [words];
  let best = 1;
  for (let i = 1; i < w.length; i++) { const d = (k: number) => Math.abs(w.slice(0, k).join(' ').length - w.slice(k).join(' ').length); if (d(i) < d(best)) best = i; }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}

export function art(tier: number, id: string, entries: number, corners: number) {
  const list = partners(tier, id), title = titleOf(tier, id), boards = sheet('boards'), signs = sheet('signs');
  const jobs: (() => void)[] = [], cells = new Map<string, Cell>();
  // --- boards: 32 cells of 1024 x 128
  const count = Math.min(30, list.length);
  jobs.push(() => {
    const c = boards.pen;
    const strip = (i: number, back: string, draw: () => void) => {
      const x = (i & 1) * 1024, y = (i >> 1) * 128;
      c.save(); c.beginPath(); c.rect(x, y, 1024, 128); c.clip(); c.fillStyle = back; c.fillRect(x, y, 1024, 128); c.translate(x, y); draw(); c.restore();
    };
    for (let i = 0; i < 30; i++) {
      const [name, back, ink] = list[i % count];
      strip(i, back, () => { for (const x of [256, 768]) drawBrand(c, name, x, 64, 400, 82, ink); });
    }
    strip(30, '#15171b', () => text(c, title[0].toUpperCase(), 512, 66, 960, 84, '#ffffff'));
    strip(31, '#e2231a', () => text(c, title[1].toUpperCase(), 512, 66, 960, 84, '#ffffff'));
  });
  const board = (i: number): Cell => { const k = ((i % 32) + 32) % 32, u = (k & 1) / 2, v = 1 - (k >> 1) / 16; return [u + 0.002, v - 1 / 16 + 0.003, u + 0.498, v - 0.003, 0]; };

  // --- signs: shelves
  let sx = 0, sy = 0, shelf = 0;
  const add = (name: string, w: number, h: number, draw: (c: Pen) => void) => {
    if (sx + w > SIZE) { sx = 0; sy += shelf + 4; shelf = 0; }
    const x = sx, y = sy; sx += w + 4; shelf = Math.max(shelf, h);
    if (y + h > SIZE) return;
    cells.set(name, [(x + 1) / SIZE, 1 - (y + h - 1) / SIZE, (x + w - 1) / SIZE, 1 - (y + 1) / SIZE, 1]);
    jobs.push(() => { const c = signs.pen; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.clearRect(x, y, w, h); c.translate(x, y); draw(c); c.restore(); });
  };
  const fill = (c: Pen, colour: string, w: number, h: number) => { c.fillStyle = colour; c.fillRect(0, 0, w, h); };
  const slashes = (c: Pen, x: number, h: number) => { c.fillStyle = '#e2231a'; for (let i = 0; i < 3; i++) { const o = x + i * 26; c.beginPath(); c.moveTo(o, h); c.lineTo(o + 30, 0); c.lineTo(o + 46, 0); c.lineTo(o + 16, h); c.fill(); } };
  add('title', 2044, 132, (c) => { fill(c, '#101217', 2044, 132); slashes(c, 30, 132); slashes(c, 1900, 132); text(c, title.join(' ').toUpperCase(), 1022, 68, 1640, 82, '#ffffff'); });
  for (const [k, words] of title.entries()) add('half' + k, 1020, 230, (c) => { fill(c, '#101217', 1020, 230); c.fillStyle = '#e2231a'; c.fillRect(0, 214, 1020, 16); for (const [i, line] of halves(words.toUpperCase()).entries()) text(c, line, 510, halves(words).length > 1 ? 58 + i * 102 : 108, 950, halves(words).length > 1 ? 92 : 124, '#ffffff'); });
  for (let i = 0; i < entries; i++) {
    const t = teamOf(tier, i);
    add('team' + i, 508, 72, (c) => { fill(c, t.paint, 508, 72); mark(c, t.mark, 254, 36, 440, 46, inkOn(t.paint)); });
  }
  for (const [i, words] of ['Race control', 'FIA', 'Pirelli', 'Scrutineering', 'Medical'].entries()) add('spare' + i, 508, 72, (c) => { fill(c, '#e9ebec', 508, 72); text(c, words.toUpperCase(), 254, 37, 440, 44, '#1b1e23'); });
  // paint on grass and asphalt: logo only, no ground
  for (let i = 0; i < 6; i++) add('paint' + i, 676, 190, (c) => { const [name, back, ink] = list[i % count]; drawBrand(c, name, 338, 95, 640, 160, ink && bright(ink) > 0.75 ? '#ffffff' : bright(back) > 0.5 && ink ? ink : '#ffffff'); });
  add('screen', 640, 360, (c) => {
    fill(c, '#0c1018', 640, 360); c.fillStyle = '#e2231a'; c.fillRect(0, 0, 640, 56); text(c, title[1].toUpperCase(), 320, 29, 600, 32, '#ffffff');
    for (let i = 0; i < 6; i++) { const t = teamOf(tier, i % entries); c.fillStyle = i % 2 ? '#1a202b' : '#232a37'; c.fillRect(16, 70 + i * 47, 608, 43); c.fillStyle = t.paint; c.fillRect(70, 76 + i * 47, 8, 31); text(c, String(i + 1), 42, 92 + i * 47, 40, 28, '#ffffff'); c.textAlign = 'left'; c.fillStyle = '#e8eaee'; c.font = `600 25px ${FONT}`; c.fillText(t.drivers[0].name.split(' ').pop()!.toUpperCase(), 96, 101 + i * 47, 330); }
  });
  add('venue', 250, 620, (c) => { fill(c, '#14161b', 250, 620); c.fillStyle = '#e2231a'; c.fillRect(0, 0, 250, 14); c.save(); c.translate(125, 310); c.rotate(-Math.PI / 2); text(c, title[1].replace(/ 20\d\d$/, '').toUpperCase(), 0, 0, 570, 92, '#ffffff'); c.restore(); });
  add('flag', 236, 156, () => {});
  add('chequer', 236, 156, (c) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#f2f2f0'; c.fillRect(i * 39.4, j * 39, 40, 40); } });
  add('series', 236, 156, (c) => { fill(c, '#e2231a', 236, 156); text(c, ['KART', 'F4', 'F3', 'F2', 'F1'][tier], 118, 80, 200, 96, '#ffffff', 900); });
  for (let i = 0; i < entries; i++) { const t = teamOf(tier, i); add('fan' + i, 236, 156, (c) => { fill(c, t.paint, 236, 156); c.fillStyle = t.trim; c.fillRect(0, 122, 236, 34); mark(c, t.mark, 118, 62, 190, 60, inkOn(t.paint)); }); }
  for (const d of [150, 100, 50]) add('d' + d, 126, 164, (c) => { fill(c, '#f4f4f0', 126, 164); text(c, String(d), 63, 44, 112, 62, '#101216', 800, 'semi-condensed'); c.fillStyle = '#101216'; for (let i = 0; i < d / 50; i++) c.fillRect(16, 138 - i * 22, 94, 13); });
  for (let i = 1; i <= Math.min(27, corners); i++) add('turn' + i, 100, 100, (c) => { fill(c, '#f4f4f0', 100, 100); c.lineWidth = 7; c.strokeStyle = '#101216'; c.strokeRect(5, 5, 90, 90); text(c, String(i), 50, 52, 76, 64, '#101216', 800, 'semi-condensed'); });

  let nation: HTMLImageElement | null = null, gone = false;
  const paint = () => {
    if (gone) return;
    for (const j of jobs) j();
    const at = cells.get('flag');
    if (at && nation) signs.pen.drawImage(nation, at[0] * SIZE, (1 - at[3]) * SIZE, (at[2] - at[0]) * SIZE, (at[3] - at[1]) * SIZE);
    boards.map.needsUpdate = signs.map.needsUpdate = true;
  };
  paint();
  // the real logos and the typeface arrive a moment later
  const names = [...list.map((p) => p[0]), ...Array.from({ length: entries }, (_, i) => teamOf(tier, i).mark)];
  const picture = new Promise<void>((done) => {
    const svg = flag(placeOf(id)), src = svg.match(/<svg[\s\S]*<\/svg>/)?.[0];
    if (!src) return done();
    const image = new Image(236, 156);
    image.onload = () => { nation = image; done(); }; image.onerror = () => done();
    image.src = 'data:image/svg+xml,' + encodeURIComponent(src.includes('xmlns') ? src : src.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="236" height="156"'));
  });
  void Promise.all([loadBrands(names), document.fonts?.load(`800 40px "Saira Variable"`), picture]).catch(() => {}).then(paint);
  return { boards: boards.map, signs: signs.map, board, count, cell: (name: string) => cells.get(name), close: () => { gone = true; } };
}
export type Art = ReturnType<typeof art>;

/** Flat boards of the whole circuit, one mesh per 300 m tile. Each reads the right way round from its front and has no back. */
export class Signs {
  private tiles = new Map<string, { pos: number[]; nor: number[]; cell: number[]; index: number[] }>();
  readonly material: T.MeshStandardMaterial;
  constructor(art: Art, night: boolean) {
    const mat = (this.material = new T.MeshStandardMaterial({ roughness: 0.62 }));
    mat.name = 'signs';
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tBoards: { value: art.boards }, tSigns: { value: art.signs } });
      sh.vertexShader = 'attribute vec4 cell; varying vec4 vCell;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell=cell;');
      sh.fragmentShader = 'varying vec4 vCell; uniform sampler2D tBoards,tSigns; vec3 face0;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          face0=mix(texture2D(tBoards,vCell.xy).rgb,texture2D(tSigns,vCell.xy).rgb,step(.5,vCell.z)); diffuseColor.rgb=face0*.86;`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=face0*(vCell.w+${night ? '.55' : '.0'});`);
    };
  }
  /** Centre, the direction somebody reading it looks in, size, cell and light of its own. */
  put(p: T.Vector3, yaw: number, w: number, h: number, cell: Cell | undefined, glow = 0, lean = 0) {
    if (!cell) return;
    const key = Math.floor(p.x / 300) + ',' + Math.floor(p.z / 300);
    let t = this.tiles.get(key);
    if (!t) this.tiles.set(key, (t = { pos: [], nor: [], cell: [], index: [] }));
    const rx = -Math.sin(yaw), rz = Math.cos(yaw), k = t.pos.length / 3, [u0, v0, u1, v1, layer] = cell;
    for (const [x, y, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) {
      const back = (y * h * lean) / 2;
      t.pos.push(p.x + (rx * x * w) / 2 + Math.cos(yaw) * back, p.y + (y * h) / 2, p.z + (rz * x * w) / 2 + Math.sin(yaw) * back);
      t.nor.push(-Math.cos(yaw), 0, -Math.sin(yaw)); t.cell.push(u, v, layer, glow);
    }
    t.index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** Same, placed in the frame of a point beside the road: x along it, y up, z to the right. `look` is relative to the road. */
  on(p: T.Vector3, a: number, x: number, y: number, z: number, look: number, w: number, h: number, cell: Cell | undefined, glow = 0) {
    const c = Math.cos(a), s = Math.sin(a);
    this.put(new T.Vector3(p.x + c * x - s * z, p.y + y, p.z + s * x + c * z), a + look, w, h, cell, glow);
  }
  build() {
    const group = new T.Group();
    for (const t of this.tiles.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(t.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(t.nor, 3));
      g.setAttribute('cell', new T.Float32BufferAttribute(t.cell, 4)); g.setIndex(t.index);
      const m = new T.Mesh(g, this.material); m.name = 'signs'; m.receiveShadow = true; group.add(m);
    }
    return group;
  }
}
