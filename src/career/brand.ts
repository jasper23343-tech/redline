/** Real partner logos for cars, suits and boards. Unknown names fall back to plain lettering. */
export type Brand = { file?: string; colour: string; back: string; aspect: number };
type Fill = string | { l?: number[]; r?: number[]; s: [number, string][] };
type Shape = [fill: Fill, d: string, flags: number, stroke?: number];
type Entry = { n: string; w: number; h: number; c: string; b: string; s: Shape[]; a?: string[] };
type Art = { w: number; h: number; shapes: { fill: Fill; path: Path2D; rule: CanvasFillRule; cut: boolean; skip: boolean; stroke: number; round: boolean }[]; cuts: boolean; paint?: (string | CanvasGradient)[] };

const key = (name: string) => name.normalize('NFD').toLowerCase().replace(/&/g, 'and').replace(/\+/g, 'plus').replace(/[^a-z0-9]/g, '');
const known = new Map<string, Brand>(), arts = new Map<string, Art>(), entries = new Map<string, Entry>();
/** Look up by any spelling: case, accents, spaces and dots do not matter. */
export const brands: Record<string, Brand> = new Proxy(Object.create(null) as Record<string, Brand>, {
  get: (_, name) => (typeof name === 'string' ? known.get(key(name)) : undefined),
  has: (_, name) => typeof name === 'string' && known.has(key(name)),
  ownKeys: () => [...known.keys()],
  getOwnPropertyDescriptor: (_, name) => { const value = typeof name === 'string' ? known.get(key(name)) : undefined; return value && { value, enumerable: true, configurable: true }; },
});

const FONT = '"Saira Variable", Arial, sans-serif';
let scratch: HTMLCanvasElement | undefined, file: Promise<void> | undefined;
const board = () => { if (!scratch) { scratch = document.createElement('canvas'); scratch.width = 1024; scratch.height = 512; } return scratch; };
async function read() {
  const reply = await fetch((import.meta.env?.BASE_URL ?? '/') + 'career/logos/brands.json');
  if (!reply.ok) throw new Error(String(reply.status));
  for (const entry of (await reply.json()) as Entry[]) {
    const brand = { file: entry.n, colour: entry.c, back: entry.b, aspect: entry.w / entry.h };
    for (const name of [entry.n, ...(entry.a ?? [])]) { known.set(key(name), brand); entries.set(key(name), entry); }
  }
}
function art(id: string) {
  const ready = arts.get(id); if (ready) return ready;
  const entry = entries.get(id); if (!entry) return;
  const own = key(entry.n); let made = arts.get(own);
  if (!made) {
    const shapes = entry.s.map(([fill, d, flags, stroke = 0]) => ({ fill, path: new Path2D(d), rule: (flags & 1 ? 'evenodd' : 'nonzero') as CanvasFillRule, cut: !!(flags & 2), skip: !!(flags & 4), round: !!(flags & 8), stroke }));
    made = { w: entry.w, h: entry.h, shapes, cuts: shapes.some((s) => s.cut) }; arts.set(own, made);
  }
  arts.set(id, made); return made;
}
/** Call once before drawing. */
export async function loadBrands(names: string[]): Promise<void> {
  try { await (file ??= read()); } catch { file = undefined; }
  for (const name of names) try {
    const id = key(name); if (art(id) || known.has(id)) continue;
    const pen = board().getContext('2d', { willReadFrequently: true })!; pen.font = `800 100px ${FONT}`;
    known.set(id, { colour: '#ffffff', back: '#16181d', aspect: Math.max(0.5, pen.measureText(name.toUpperCase()).width / 74) });
  } catch { /* lettering at draw time */ }
}
function trace(pen: CanvasRenderingContext2D, a: Art, tint?: string) {
  const paints = tint ? undefined : (a.paint ??= a.shapes.map(({ fill }) => {
    if (typeof fill === 'string') return fill;
    const [x0, y0, x1, y1, r] = fill.l ?? fill.r!, ramp = fill.l ? pen.createLinearGradient(x0, y0, x1, y1) : pen.createRadialGradient(x0, y0, 0, x1, y1, r);
    for (const [at, colour] of fill.s) ramp.addColorStop(at, colour); return ramp;
  }));
  a.shapes.forEach((s, i) => {
    if (tint && s.skip) return;
    if (tint && a.cuts) pen.globalCompositeOperation = s.cut ? 'destination-out' : 'source-over';
    if (s.stroke) { pen.strokeStyle = tint ?? paints![i]; pen.lineWidth = s.stroke; pen.lineCap = s.round ? 'round' : 'butt'; pen.lineJoin = s.round ? 'round' : 'miter'; pen.stroke(s.path); }
    else { pen.fillStyle = tint ?? paints![i]; pen.fill(s.path, s.rule); }
  });
}
/** Draw a logo centred on x, y inside maxW by maxH. `tint` paints it in one colour. */
export function drawBrand(pen: CanvasRenderingContext2D, name: string, x: number, y: number, maxW: number, maxH: number, tint?: string) {
  if (!(maxW > 0 && maxH > 0)) return;
  const a = art(key(name));
  pen.save();
  if (!a) {
    const text = name.toUpperCase(); pen.font = `800 100px ${FONT}`;
    const m = pen.measureText(text), rise = m.actualBoundingBoxAscent, drop = m.actualBoundingBoxDescent, scale = Math.min(maxW / m.width, maxH / (rise + drop));
    pen.textAlign = 'center'; pen.textBaseline = 'alphabetic'; pen.fillStyle = tint ?? known.get(key(name))?.colour ?? '#ffffff';
    pen.translate(x, y); pen.scale(scale, scale); pen.fillText(text, 0, (rise - drop) / 2); pen.restore(); return;
  }
  const scale = Math.min(maxW / a.w, maxH / a.h), w = a.w * scale, h = a.h * scale;
  if (tint && a.cuts) {
    // Knocked-out parts must show what is below, so the mark is cut on its own canvas first.
    const m = pen.getTransform(), W = Math.min(2048, Math.max(1, Math.ceil(w * Math.hypot(m.a, m.b)))), H = Math.min(2048, Math.max(1, Math.ceil(h * Math.hypot(m.c, m.d)))), c = board();
    if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); }
    const p = c.getContext('2d', { willReadFrequently: true })!; p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'source-over'; p.clearRect(0, 0, W + 1, H + 1); p.setTransform(W / a.w, 0, 0, H / a.h, 0, 0);
    trace(p, a, tint); pen.drawImage(c, 0, 0, W, H, x - w / 2, y - h / 2, w, h);
  } else {
    pen.translate(x - w / 2, y - h / 2); pen.scale(scale, scale); trace(pen, a, tint);
  }
  pen.restore();
}
