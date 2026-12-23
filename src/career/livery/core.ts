import * as T from 'three';
import { drawBrand, loadBrands } from '../brand';
import { teamOf, teamPaint } from '../state';
import { paint as f1 } from './f1';
import { paint as junior } from './junior';

export type Pen = CanvasRenderingContext2D;
export type Fill = string | CanvasGradient | CanvasPattern;
export type Point = [number, number];
type Chart = { rect: [number, number, number, number]; ppm: number; across: string; down: string; min: Point; nx?: number; ny?: number; depth?: Int16Array };
type View = 'top' | 'left' | 'right' | 'front' | 'rear';
export type Lettering = {
  tint?: string;
  /** Radians. On the sides a positive tilt climbs towards the tail, on both sides. Elsewhere it turns the print clockwise. */
  tilt?: number;
  /** Top charts only: which way the print is read. 'side' from the right of the car, 'left' from its left, 'rear' from behind, 'front' from ahead. */
  read?: 'side' | 'left' | 'rear' | 'front';
};
export type Type = Lettering & { font?: string; weight?: number; stretch?: string; slant?: number; line?: string; lineWidth?: number; space?: number };

/** A cut through the car at a named place: z, half width, then heights from low to high. */
type Station = number[];
/** Where the places a design was drawn on sit on this body. Same places, same order, front to back. */
export type Fit = { ref: Station[]; real: Station[] };

const S = 2048, VIEWS: View[] = ['top', 'left', 'right', 'front', 'rear'];
const sign = (s: string) => (s[0] === '-' ? -1 : 1);

/** Move v from one rising row of marks to another, straight between marks and with the end slope beyond them. */
function slide(v: number, from: number[], to: number[]) {
  let i = 1; while (i < from.length - 1 && v > from[i]) i++;
  return to[i - 1] + ((v - from[i - 1]) * (to[i] - to[i - 1])) / (from[i] - from[i - 1]);
}
/** The cut at z, blended from the two nearest stations. */
function cut(z: number, list: Station[]) {
  let i = 1; while (i < list.length - 1 && z > list[i][0]) i++;
  const a = list[i - 1], b = list[i], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * t);
}
function carry(x: number, y: number, z: number, from: Station[], to: Station[]): [number, number, number] {
  const w = slide(z, from.map((q) => q[0]), to.map((q) => q[0])), a = cut(z, from), b = cut(w, to);
  return [(x * b[1]) / a[1], slide(y, a.slice(2), b.slice(2)), w];
}

/** Distance from the edge of a loop, positive inside. */
function depthIn(loop: Point[], a: number, b: number) {
  let best = 1e9, inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [x, y] = loop[i], [u, v] = loop[j], dx = u - x, dy = v - y, t = Math.max(0, Math.min(1, ((a - x) * dx + (b - y) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, (a - x - dx * t) ** 2 + (b - y - dy * t) ** 2);
    if (y > b !== v > b && a < ((u - x) * (b - y)) / (v - y) + x) inside = !inside;
  }
  return (inside ? 1 : -1) * Math.sqrt(best);
}
/** A closed curve through the points. */
export function round(p: Point[], steps = 6): Point[] {
  const out: Point[] = [], n = p.length;
  for (let i = 0; i < n; i++) for (let k = 0; k < steps; k++) {
    const t = k / steps, q = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
    out.push([0, 1].map((c) => 0.5 * (2 * q[1][c] + (q[2][c] - q[0][c]) * t + (2 * q[0][c] - 5 * q[1][c] + 4 * q[2][c] - q[3][c]) * t * t + (3 * q[1][c] - q[0][c] - 3 * q[2][c] + q[3][c]) * t ** 3)) as Point);
  }
  return out;
}

/**
 * The flat charts of one car. Metres are the car's own: x right, y up, z towards the tail, front axle near z = -1.7.
 * Points are [z, y] on left and right charts, [z, x] on top charts and [x, y] on front and rear charts.
 * With a fit, designs are given in the metres of the body they were drawn on and land on the same feature of this one.
 * Names are '<group> <view>': body, halo, frontwing, rearwing by top, left, right, front, rear. '<group> sides' is left and right.
 */
export class Charts {
  /** Carbon parts that show the picture in place of bare carbon. Reset before each paint. */
  cover = { halo: false, frontwing: false, rearwing: false };
  /** Paint surface. Reset before each paint. */
  finish = { rough: 0.22, metal: 0.3 };
  private paths = new Map<string, Path2D>();
  private loops = new Map<string, Point[]>();
  constructor(readonly tier: number, private step: number, private list: Record<string, Chart>, private fits: Record<string, Fit> = {}) {}
  /** A design point on this body. Ends of the car are taken at the first or last station. */
  fit(name: string, a: number, b: number): Point {
    const [group, view] = name.split(' '), f = this.fits[group]; if (!f) return [a, b];
    if (view === 'front' || view === 'rear') { const z = f.ref[view === 'front' ? 0 : f.ref.length - 1][0], q = carry(a, b, z, f.ref, f.real); return [q[0], q[1]]; }
    if (view === 'top') { const q = carry(b, f.ref[0][2], a, f.ref, f.real); return [q[2], q[0]]; }
    const q = carry(0, b, a, f.ref, f.real); return [q[2], q[1]];
  }
  /** Scale and shift of the fit close to a design point: [sa, sb, ta, tb]. */
  private near(name: string, [a, b]: Point) {
    const e = 0.02, [u, v] = this.fit(name, a, b), l = this.fit(name, a - e, b), r = this.fit(name, a + e, b), d = this.fit(name, a, b - e), t = this.fit(name, a, b + e), sa = (r[0] - l[0]) / e / 2, sb = (t[1] - d[1]) / e / 2;
    return [sa, sb, u - a * sa, v - b * sb];
  }
  /** Outline on this body, cut fine enough to bend with it. */
  private bend(name: string, points: Point[], closed = true) {
    if (!this.fits[name.split(' ')[0]]) return points;
    const out: Point[] = [];
    const add = (p: Point, q: Point, a: Point, b: Point, deep: number) => {
      const m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], c = this.fit(name, ...m);
      if (deep > 4 || (deep && Math.hypot(c[0] - (a[0] + b[0]) / 2, c[1] - (a[1] + b[1]) / 2) < 0.003)) { out.push(a); return; }
      add(p, m, a, c, deep + 1); add(m, q, c, b, deep + 1);
    };
    points.forEach((p, i) => { const q = points[(i + 1) % points.length], a = this.fit(name, ...p); if (!closed && i === points.length - 1) out.push(a); else add(p, q, a, this.fit(name, ...q), Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.3 ? 0 : 1); });
    return out;
  }
  has(name: string) { return name in this.list; }
  names() { return Object.keys(this.list); }
  /** The chart that holds a template pixel. */
  under(x: number, y: number) { for (const n in this.list) { const [l, t, w, h] = this.list[n].rect; if (x >= l && y >= t && x <= l + w && y <= t + h) return n; } return ''; }
  /** Chart name and metres to template pixels (2048 wide, whatever the canvas size). */
  at(name: string, a: number, b: number): Point {
    const c = this.list[name], view = name.split(' ')[1], side = view === 'left' || view === 'right';
    const [u, v] = view === 'front' || view === 'rear' || side ? [a * sign(c.across), -b] : [a * sign(c.across), b * sign(c.down)];
    return [c.rect[0] + 1 + (u - c.min[0]) * c.ppm, c.rect[1] + 1 + (v - c.min[1]) * c.ppm];
  }
  scale(name: string) { return this.list[name].ppm; }
  /** Draw on a chart in car metres, clipped to it. Lettering drawn in here may come out mirrored: use logo and text. With `around` the drawing follows the fit at that point. */
  on(pen: Pen, name: string, draw: (pen: Pen, chart: string) => void, around?: Point) {
    for (const n of this.each(name)) {
      const { rect: [x, y, w, h] } = this.list[n], [ox, oy] = this.at(n, 0, 0), [ax, ay] = this.at(n, 1, 1);
      pen.save(); pen.beginPath(); pen.rect(x - 3, y - 3, w + 6, h + 6); pen.clip();
      pen.transform(ax - ox, 0, 0, ay - oy, ox, oy);
      if (around) { const [sa, sb, ta, tb] = this.near(n, around); pen.transform(sa, 0, 0, sb, ta, tb); }
      draw(pen, n); pen.restore();
    }
  }
  each(name: string) {
    const [group, view] = name.split(' ');
    return (view === 'sides' ? [group + ' left', group + ' right'] : view === 'all' ? VIEWS.map((v) => `${group} ${v}`) : [name]).filter((n) => n in this.list);
  }
  /** Flood whole charts, for example 'halo all'. */
  flood(pen: Pen, name: string, fill: Fill) {
    for (const n of this.each(name)) { const [x, y, w, h] = this.list[n].rect; pen.fillStyle = fill; pen.fillRect(x - 3, y - 3, w + 6, h + 6); }
  }
  /** Polygon in car metres. */
  shape(pen: Pen, name: string, points: Point[], fill: Fill | ((pen: Pen) => Fill)) {
    this.on(pen, name, (_, n) => { pen.beginPath(); this.bend(n, points).forEach(([a, b], i) => (i ? pen.lineTo(a, b) : pen.moveTo(a, b))); pen.closePath(); pen.fillStyle = typeof fill === 'function' ? fill(pen) : fill; pen.fill(); });
  }
  /** Open line in car metres. */
  line(pen: Pen, name: string, path: Point[], width: number, colour: Fill, smooth = false) {
    this.on(pen, name, (_, n) => {
      const points = smooth ? path.map((q) => this.fit(n, ...q)) : this.bend(n, path, false);
      pen.beginPath(); pen.moveTo(...points[0]);
      if (smooth) for (let i = 1; i < points.length - 1; i++) { const [a, b] = points[i], [c, d] = points[i + 1], end = i === points.length - 2; pen.quadraticCurveTo(a, b, end ? c : (a + c) / 2, end ? d : (b + d) / 2); }
      else points.slice(1).forEach((p) => pen.lineTo(...p));
      pen.lineWidth = width; pen.lineJoin = 'round'; pen.strokeStyle = colour; pen.stroke();
    });
  }
  /**
   * Paint the part of the body where inside(x, y, z) is above zero, on every body chart, so the edge meets itself where charts join.
   * `inside` works best as a signed distance in metres. The outline is kept under `key`, which must name the shape and the team. `real` skips the fit.
   */
  region(pen: Pen, key: string, inside: (x: number, y: number, z: number) => number, fill: Fill | ((pen: Pen, chart: string) => Fill), views = VIEWS, real = false) {
    const f = this.fits.body;
    for (const view of views) {
      const name = 'body ' + view; if (!this.has(name)) continue;
      const id = key + '|' + view; let path = this.paths.get(id);
      if (!path) this.paths.set(id, (path = this.outline(name, view, f && !real ? (x, y, z) => inside(...carry(x, y, z, f.real, f.ref)) : inside)));
      this.on(pen, name, () => { pen.fillStyle = typeof fill === 'function' ? fill(pen, name) : fill; pen.fill(path!); });
    }
  }
  /**
   * Paint a shape seen from the side, [z, y] in car metres, cut straight through the car like a stencil.
   * The sides get the exact curve, the top and ends follow the height of the shell. `only` keeps it to one side of the car.
   */
  panel(pen: Pen, key: string, points: Point[], fill: Fill | ((pen: Pen, chart: string) => Fill), o: { smooth?: boolean; only?: 'left' | 'right'; views?: View[] } = {}) {
    const views = o.views ?? VIEWS, id = `${key}|panel`; let loop = this.loops.get(id);
    if (!loop) this.loops.set(id, (loop = this.bend('body left', o.smooth ? round(points) : points)));
    for (const side of ['left', 'right'] as const) if (views.includes(side) && (!o.only || o.only === side)) this.on(pen, 'body ' + side, () => { pen.beginPath(); loop!.forEach((q) => pen.lineTo(...q)); pen.closePath(); pen.fillStyle = typeof fill === 'function' ? fill(pen, 'body ' + side) : fill; pen.fill(); });
    const rest = views.filter((v) => v !== 'left' && v !== 'right'), half = o.only === 'left' ? -1 : o.only ? 1 : 0; if (!rest.length) return;
    const l = Math.min(...loop.map((p) => p[0])) - 0.06, r = Math.max(...loop.map((p) => p[0])) + 0.06, lo = Math.min(...loop.map((p) => p[1])) - 0.06, hi = Math.max(...loop.map((p) => p[1])) + 0.06, q = loop; let lz = 9, ly = 9, ld = 0; // a point well inside or outside keeps its neighbours there too
    this.region(pen, id, (x, y, z) => { if (z < l || z > r || y < lo || y > hi || (half && x * half < -0.06)) return -0.06; const far = Math.abs(ld) - Math.hypot(z - lz, y - ly); if (far > 0.05) return half ? Math.min(Math.sign(ld) * far, x * half) : Math.sign(ld) * far; const d = (ld = depthIn(q, z, y)); lz = z; ly = y; return half ? Math.min(d, x * half) : d; }, fill, rest, true);
  }
  private outline(name: string, view: View, inside: (x: number, y: number, z: number) => number) {
    const c = this.list[name], { nx = 0, ny = 0 } = c, d = c.depth!, s = this.step, out = new Path2D(), v = new Float32Array(nx * ny);
    const A = (i: number) => (c.min[0] + i * s) * sign(c.across), B = (j: number) => (view === 'top' ? (c.min[1] + j * s) * sign(c.down) : -(c.min[1] + j * s));
    for (let j = 0, o = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) {
      const a = A(i), b = B(j), h = d[o] / 1e4;
      v[o] = view === 'top' ? inside(b, h, a) : view === 'left' ? inside(-h, b, a) : view === 'right' ? inside(h, b, a) : view === 'front' ? inside(a, b, -h) : inside(a, b, h);
    }
    const e = 0.04, box = (i0: number, i1: number, j: number) => { out.moveTo(A(i0 - e), B(j - e)); out.lineTo(A(i1 + e), B(j - e)); out.lineTo(A(i1 + e), B(j + 1 + e)); out.lineTo(A(i0 - e), B(j + 1 + e)); out.closePath(); };
    for (let j = 0; j < ny - 1; j++) {
      let from = -1;
      for (let i = 0; i < nx - 1; i++) {
        const o = j * nx + i, q = [v[o], v[o + 1], v[o + nx + 1], v[o + nx]], n = +(q[0] > 0) + +(q[1] > 0) + +(q[2] > 0) + +(q[3] > 0);
        if (n === 4) { if (from < 0) from = i; continue; }
        if (from >= 0) { box(from, i, j); from = -1; }
        if (!n) continue;
        const at: Point[] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; let first = true;
        const add = (x: number, y: number) => { if (first) out.moveTo(A(x), B(y)); else out.lineTo(A(x), B(y)); first = false; };
        for (let k = 0; k < 4; k++) {
          const m = (k + 1) & 3; if (q[k] > 0) add(...at[k]);
          if (q[k] > 0 !== q[m] > 0) { const t = q[k] / (q[k] - q[m]); add(at[k][0] + (at[m][0] - at[k][0]) * t, at[k][1] + (at[m][1] - at[k][1]) * t); }
        }
        out.closePath();
      }
      if (from >= 0) box(from, nx - 1, j);
    }
    return out;
  }
  /** Set the pen at a point in template pixels per metre, upright for the reader, then draw. Handles '<group> sides'. */
  print(pen: Pen, name: string, a: number, b: number, { tilt = 0, read = 'side' }: Lettering, draw: (pen: Pen, ppm: number) => void) {
    for (const n of this.each(name)) {
      const view = n.split(' ')[1], turn = view === 'left' ? -tilt : view === 'top' ? tilt + (read === 'rear' ? Math.PI / 2 : read === 'front' ? -Math.PI / 2 : read === 'left' ? Math.PI : 0) : tilt;
      const { rect: [x, y, w, h], ppm } = this.list[n];
      pen.save(); pen.beginPath(); pen.rect(x - 3, y - 3, w + 6, h + 6); pen.clip(); pen.translate(...this.at(n, ...this.fit(n, a, b))); pen.rotate(turn); const [sa, sb] = this.near(n, [a, b]); draw(pen, ppm * Math.sqrt(Math.abs(sa * sb))); pen.restore();
    }
  }
  /** Partner logo centred on a point, inside w by h metres. Reads correctly on both sides. */
  logo(pen: Pen, brand: string, name: string, a: number, b: number, w: number, h: number, o: Lettering = {}) {
    this.print(pen, name, a, b, o, (_, m) => drawBrand(pen, brand, 0, 0, w * m, h * m, o.tint));
  }
  /** Lettering centred on a point: capitals h metres high, squeezed to w. */
  text(pen: Pen, words: string | number, name: string, a: number, b: number, w: number, h: number, o: Type = {}) {
    this.print(pen, name, a, b, o, (_, m) => {
      pen.transform(1, 0, -(o.slant ?? 0), 1, 0, 0);
      pen.font = `${o.weight ?? 800} 100px ${o.font ?? '"Saira Variable", Arial, sans-serif'}`;
      const p = pen as unknown as { fontStretch: string; letterSpacing: string }; p.fontStretch = o.stretch ?? 'normal'; p.letterSpacing = `${(o.space ?? 0) * 100}px`;
      pen.textAlign = 'center'; pen.textBaseline = 'alphabetic';
      const size = pen.measureText(String(words)), cap = pen.measureText('H').actualBoundingBoxAscent, k = (h * m) / cap;
      pen.scale(Math.min(k, (w * m) / size.width), k);
      if (o.line) { pen.lineJoin = 'round'; pen.lineWidth = (o.lineWidth ?? 0.12) * 200; pen.strokeStyle = o.line; pen.strokeText(String(words), 0, cap / 2); }
      pen.fillStyle = o.tint ?? '#fff'; pen.fillText(String(words), 0, cap / 2);
    });
  }
  /** Straight gradient between two points, for use inside `on`, `shape` and `region` fills (metres of this body). */
  ramp(pen: Pen, from: Point, to: Point, ...stops: [number, string][]) {
    const g = pen.createLinearGradient(...from, ...to); for (const [t, c] of stops) g.addColorStop(t, c); return g;
  }
}

const charts: (Charts | undefined)[] = [], loads: (Promise<void> | undefined)[] = [], shells: { camera?: Point }[] = [];
/** Charts, logos and type for a tier. A race or menu that waits for this never shows plain paint. */
export function liveryReady(tier: number) {
  return (loads[tier] ??= (async () => {
    const names: string[] = []; for (let i = 0; teamOf(tier, i); i++) names.push(teamOf(tier, i).mark, teamOf(tier, i).name, teamOf(tier, i).engine, ...teamOf(tier, i).sponsors);
    const [reply] = await Promise.all([fetch(import.meta.env.BASE_URL + `career/uv/${tier}.json`), loadBrands(names), document.fonts.load('800 100px "Saira Variable"').catch(() => [])]);
    if (!reply.ok) throw new Error('livery charts ' + reply.status);
    const { step, charts: list, fit, camera } = (await reply.json()) as { step: number; fit?: Record<string, Fit>; camera?: Point; charts: Record<string, Omit<Chart, 'depth'> & { depth?: string }> }, out: Record<string, Chart> = {};
    for (const [name, c] of Object.entries(list)) out[name] = { ...c, depth: c.depth ? new Int16Array(Uint8Array.from(atob(c.depth), (x) => x.charCodeAt(0)).buffer) : undefined };
    charts[tier] = new Charts(tier, step, out, fit); shells[tier] = { camera };
  })().catch((e) => { loads[tier] = undefined; throw e; }));
}
/** The onboard camera shares the white corner with the helmet: it is above y or behind z. */
export const cameraAt = (tier: number) => shells[tier]?.camera;
/** 1 halo, 2 front wing, 3 rear wing, 0 anything else, -1 not loaded yet, for a point of the picture (0 to 1). */
export function panelOf(tier: number, u: number, v: number) {
  const c = charts[tier]; if (!c) return -1;
  const n = c.under(u * S, v * S); return n.startsWith('halo') ? 1 : n.startsWith('front') ? 2 : n.startsWith('rear') ? 3 : 0;
}
/**
 * Better charts for some faces of the Formula 1 car. Both faces of the leaning rear flap move to the front and rear charts of the wing,
 * which are empty there, so names stay sharp. The ledge under the shoulder of the sidepod moves from the underside to the flank, so
 * paint runs on across it. Changes the shared geometry in place, once.
 */
export function rewrap(g: T.BufferGeometry, tier: number, from: T.Vector3, flap: boolean) {
  const c = charts[tier]; if (!c || g.userData.wrapped) return !!c;
  g.userData.wrapped = true; if (tier !== 4) return true;
  const index = Array.from(g.getIndex()!.array), uv = g.getAttribute('uv'), pos = g.getAttribute('position'), copy: number[] = [], to: number[] = [], made = new Map<string, number>();
  const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
  for (let i = 0; i < index.length; i += 3) {
    const f = index.slice(i, i + 3);
    a.fromBufferAttribute(pos, f[0]); b.fromBufferAttribute(pos, f[1]).sub(a); d.fromBufferAttribute(pos, f[2]).sub(a); b.cross(d).normalize();
    let chart = b.y > 0 ? 'rearwing front' : 'rearwing rear';
    if (flap) { if (Math.abs(b.x) > 0.7) continue; }
    else {
      const u = (uv.getX(f[0]) + uv.getX(f[1]) + uv.getX(f[2])) / 3, v = (uv.getY(f[0]) + uv.getY(f[1]) + uv.getY(f[2])) / 3;
      if (a.y < 0.2 || Math.abs(a.x) < 0.2 || Math.abs(a.x) > 0.8 || a.z < -0.85 || a.z > 1.6 || c.under(u * S, v * S) !== 'underside') continue;
      chart = a.x < 0 ? 'body left' : 'body right';
    }
    f.forEach((n, k) => {
      let m = made.get(chart + n);
      if (m === undefined) { const at = c.at(chart, flap ? pos.getX(n) + from.x : pos.getZ(n), pos.getY(n) + from.y); m = pos.count + copy.length; copy.push(n); to.push(at[0] / S, at[1] / S); made.set(chart + n, m); }
      index[i + k] = m;
    });
  }
  for (const [name, old] of Object.entries(g.attributes)) {
    const flat = old as T.BufferAttribute, size = old.itemSize, Type = (name === 'uv' ? Float32Array : flat.array.constructor) as new (n: number) => T.TypedArray, out = new Type((pos.count + copy.length) * size);
    for (let i = 0; i < pos.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = name === 'uv' ? flat.getComponent(i, k) : flat.array[i * size + k];
    copy.forEach((n, i) => { for (let k = 0; k < size; k++) out[(pos.count + i) * size + k] = name === 'uv' ? to[i * 2 + k] : flat.array[n * size + k]; });
    g.setAttribute(name, new T.BufferAttribute(out, size, name === 'uv' ? false : old.normalized));
  }
  g.setIndex(index); return true;
}
const wait = (tier: number) => liveryReady(tier).catch(() => {});
wait(4);

/** Shared by every material that shows the texture. */
export type LiveryLook = { cover: { value: T.Vector3 }; users: Set<T.MeshStandardMaterial> };
type Job = { tex: T.CanvasTexture; tier: number; team: number; number: number; size?: number };
const cache = new Map<string, T.CanvasTexture>();
let queue: Job[] = [];

function draw({ tex, tier, team, number, size = 1024 }: Job) {
  const canvas = tex.image as HTMLCanvasElement, c = charts[tier], look = tex.userData as LiveryLook;
  if (canvas.width !== size) { canvas.width = canvas.height = size; }
  const pen = canvas.getContext('2d')!;
  pen.setTransform(size / S, 0, 0, size / S, 0, 0); pen.fillStyle = teamPaint(tier, team); pen.fillRect(0, 0, S, S);
  if (c) {
    c.cover = { halo: false, frontwing: false, rearwing: false }; c.finish = { rough: 0.22, metal: 0.3 };
    try { (tier === 4 ? f1 : junior)(pen, c, tier, team, number); } catch (e) { console.error('livery', tier, team, e); }
    look.cover.value.set(+c.cover.halo, +c.cover.frontwing, +c.cover.rearwing);
    for (const m of look.users) { m.roughness = c.finish.rough; m.metalness = c.finish.metal; }
    pen.setTransform(size / S, 0, 0, size / S, 0, 0); pen.fillStyle = '#fff'; pen.fillRect(S - 8, S - 8, 8, 8);
  }
  tex.needsUpdate = true;
}
function flush() {
  const jobs = queue; queue = [];
  // one or two cars at a time is a menu, more is a grid
  for (const job of jobs) { job.size ??= jobs.length < 4 ? 2048 : 1024; draw(job); if (!charts[job.tier]) wait(job.tier).then(() => { if (charts[job.tier]) draw(job); }); }
}
/** One picture per entrant, shared by all its panels. Painted before the next frame. `size` 2048 for the car up close, 1024 for the field. */
export function liveryTexture(tier: number, team: number, number: number, size?: number): T.Texture {
  const key = [tier, team, number].join(), old = cache.get(key);
  if (old && (!size || size <= (old.image as HTMLCanvasElement).width)) return old;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 4;
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 8;
  tex.userData = { cover: { value: new T.Vector3() }, users: new Set() } satisfies LiveryLook;
  tex.addEventListener('dispose', () => { if (cache.get(key) === tex) cache.delete(key); });
  cache.set(key, tex);
  queue.push({ tex, tier, team, number, size }); if (queue.length === 1) queueMicrotask(flush);
  return tex;
}
