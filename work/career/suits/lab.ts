import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { figure, dropFigure } from '../../../src/career/hub/figure';
import { teamOf } from '../../../src/career/state';
import { entries } from '../../../src/career/data';
import { paintSuit, paintCap, suitBrands } from '../../../src/career/suitArt';
import { paintHelmet } from '../../../src/career/helmet';
import { loadBrands } from '../../../src/career/brand';
const base = { face: 0, skin: 2, eyes: 0, hair: 1, hairColour: 1, brows: 1, beard: 0, headwear: 0, helmet: 0, paint: ['', '', ''], visor: 2, gloves: 0, number: 27 };
let r: T.WebGLRenderer, scene: T.Scene;
function setup(w: number, h: number) {
  r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  scene = new T.Scene(); scene.background = new T.Color(0x5a5a5f); scene.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5;
  const k = new T.DirectionalLight(0xffffff, 2.2); k.position.set(1.5, 3, 4); scene.add(k, new T.HemisphereLight(0xffffff, 0x666666, 0.7)); document.body.replaceChildren(r.domElement); document.body.style.margin = '0';
}
type Cell = { tier: number; team: number; name?: string; look?: object; number?: number; turn: number; pose?: 'Stand' | 'Arms' };
export async function people(cells: Cell[], cols: number, cw: number, ch: number, view = { y: 0.93, span: 1.95 }) {
  await document.fonts.load('italic 800 40px "Saira Variable"');
  const rows = Math.ceil(cells.length / cols); setup(cols * cw, rows * ch); r.setScissorTest(true); r.autoClear = true;
  const cam = new T.OrthographicCamera(-view.span * cw / ch / 2, view.span * cw / ch / 2, view.span / 2, -view.span / 2, 0.1, 10); cam.position.set(0, view.y, 5);
  const times = [];
  for (const [i, c] of cells.entries()) {
    const t = teamOf(c.tier, c.team), d = t.drivers.find((q) => q.name === c.name) ?? t.drivers[0], t0 = performance.now();
    const f = await figure({ tier: c.tier, team: c.team, name: d.name, number: d.number, look: { ...base, paint: d.helmet, number: d.number % 100, ...c.look } as never }, c.pose ?? 'Stand'); times.push(Math.round(performance.now() - t0));
    f.rotation.y = c.turn; scene.add(f); const x = i % cols * cw, y = (rows - 1 - Math.floor(i / cols)) * ch; r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.render(scene, cam); scene.remove(f); dropFigure(f);
  }
  return times;
}
export const ids = entries.map((e) => e.map((t) => t.drivers.slice(0, 2).map((d) => d.name)));
export async function flat(tier: number, team: number, what: 'suit' | 'cap' | 'helmet', name?: string) {
  await document.fonts.load('italic 800 40px "Saira Variable"'); await loadBrands(suitBrands(tier, team));
  const c = document.createElement('canvas'), p = c.getContext('2d')!, t = teamOf(tier, team), d = t.drivers.find((q) => q.name === name) ?? t.drivers[0]; c.width = what === 'suit' ? 2048 : 1024; c.height = what === 'suit' ? 2048 : what === 'cap' ? 512 : 320;
  const t0 = performance.now(); if (what === 'suit') paintSuit(p, { tier, team, name: d.name, number: d.number }); else if (what === 'cap') paintCap(p, tier, team); else paintHelmet(p, { ...base, paint: d.helmet, number: d.number } as never, tier, team);
  p.getImageData(0, 0, 1, 1); c.style.width = '1024px'; document.body.replaceChildren(c); document.body.style.margin = '0'; return performance.now() - t0;
}
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { dressKart, shells } from '../../../src/career/kartKit';
export async function karts(cw: number, ch: number, only?: number) {
  await document.fonts.load('italic 800 40px "Saira Variable"');
  const views = only == null ? [[2.2, 1.1, -2.4], [-2.6, 1, 1.4]] : [[1.6, 0.8, -1.8], [-1.9, 0.7, 0.2]], ids = only == null ? [0, 1, 2, 3, 4] : [only]; setup(cw * ids.length, ch * 2); r.setScissorTest(true);
  const cam = new T.PerspectiveCamera(only == null ? 34 : 40, cw / ch, 0.1, 50), bodies = await shells(ids), out = [];
  for (const [n, i] of ids.entries()) {
    const { scene: m } = await new GLTFLoader().loadAsync('/career/class0.glb'); m.traverse((o) => { if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) o.material = o.material.clone(); });
    const t0 = performance.now(); dressKart(m, bodies.get(i)!, i * 2, { number: teamOf(0, i).drivers[0].number, fine: true }); out.push(Math.round(performance.now() - t0)); scene.add(m);
    for (const [j, v] of views.entries()) { cam.position.set(v[0], v[1], v[2]); cam.lookAt(0, 0.35, 0); const x = n * cw, y = (1 - j) * ch; r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.render(scene, cam); }
    scene.remove(m);
  }
  return out;
}
// the ten-kart grid, one dress after another, for the kit at `base` (old copy or the live one)
export async function grid(base: string) {
  const K = await import(/* @vite-ignore */ base + 'kartKit.ts'), t = performance.now(), bodies = await K.shells([0, 1, 2, 3, 4]), load = performance.now() - t;
  const { scene: m } = await new GLTFLoader().loadAsync('/career/class0.glb'), out: number[] = [];
  for (let id = 0; id < 10; id++) { const c = m.clone(); c.traverse((o) => { if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) o.material = o.material.clone(); }); const t0 = performance.now(); K.dressKart(c, bodies.get(id >> 1), id, { number: 20 + id, fine: id === 0 }); c.traverse((o) => { const map = o instanceof T.Mesh && (o.material as T.MeshStandardMaterial).map; if (map && map.image instanceof HTMLCanvasElement) map.image.getContext('2d')!.getImageData(0, 0, 1, 1); }); out.push(Math.round(performance.now() - t0)); }
  return { base, shells: Math.round(load), total: out.reduce((a, b) => a + b), out };
}
// numbers printed over the small-parts corner, to see which spot lands where
export async function probe() {
  setup(1800, 700); r.setScissorTest(true); const cam = new T.OrthographicCamera(-0.2, 0.2, 0.155, -0.155, 0.1, 10); cam.position.set(0, 1.5, 5);
  const f = await figure({ tier: 4, team: 6, name: 'X', number: 1, look: { ...base } as never }, 'Stand');
  f.traverse((o) => { const map = o instanceof T.Mesh && (o.material as T.MeshStandardMaterial).map; if (!map || map.image?.width !== 2048 || map.image.height !== 2048) return; const p = (map.image as HTMLCanvasElement).getContext('2d')!; p.setTransform(1, 0, 0, 1, 0, 0);
    for (let x = 1460; x < 2040; x += 24) for (let y = 66; y < 260; y += 12) { p.fillStyle = `hsl(${(x - 1460) / 2},80%,${y < 146 ? 35 : 65}%)`; p.fillRect(x, y, 24, 12); p.fillStyle = '#000'; p.font = '9px Arial'; p.fillText(((x - 1460) / 4 | 0) + '/' + y, x, y + 10); }
    map.needsUpdate = true; });
  scene.add(f); for (const [i, t] of [0, 0.9, Math.PI].entries()) { f.rotation.y = t; r.setViewport(i * 600, 0, 600, 700); r.setScissor(i * 600, 0, 600, 700); r.render(scene, cam); }
}
// first person on a cold page, then three more teams, uploads included
export async function open(base2: string) {
  setup(600, 900); const cam = new T.PerspectiveCamera(30, 0.66, 0.1, 20); cam.position.set(0, 1, 4); r.render(scene, cam); r.getContext().finish();
  const F = await import(/* @vite-ignore */ base2 + 'hub/figure.ts'), out: number[] = [], px = new Uint8Array(4), gl = r.getContext();
  for (const team of [6, 8, 9, 2]) { const t0 = performance.now(), f = await F.figure({ tier: 4, team, name: 'A B', number: 7, look: { ...base } }, 'Stand'); scene.add(f); r.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out.push(Math.round(performance.now() - t0)); scene.remove(f); }
  return { base2, out };
}
