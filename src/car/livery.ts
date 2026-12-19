import * as THREE from 'three';

/**
 * Race liveries, painted in car space (x right, y up, -z forward, origin on the ground).
 *
 * The colour blocks are a 3D field evaluated in the paint shader, so they run seamlessly over
 * every panel whatever the model's UVs: a slanted "sweep" splits the car into a front and a rear
 * colour with a band and pinstripes between them, halftone dots dissolve out of the band, and the
 * sills, roof and mirror caps take their own colours. Numbers and wordmarks are decals drawn on a
 * canvas atlas and projected flat from the sides (one region per side, so text reads correctly on
 * both), the top, the front and the rear; each projection only shows on surfaces facing it.
 */

export interface Livery {
  name: string;
  /** colours, sRGB hex */
  colors: {
    /** rear / upper body */
    base: number;
    /** front of the sweep */
    primary: number;
    /** band between primary and base, halftone dots */
    band: number;
    /** pinstripe on the base side of the band */
    accent: number;
    /** pinstripe on the primary side of the band */
    pin: number;
    /** sills, lower bumpers, roof panel, mirror caps */
    lower: number;
  };
  /** sweep line: s = z + slope * (y - 1) + offset; primary where s < 0 */
  sweep: { slope: number; offset: number; band: number; pin: number; dots: boolean };
  /** tail panel in the primary colour behind t = z + slope * (y - 0.5) = line (edged in accent, band, pin) */
  tail?: { line: number; slope: number };
  /** height of the lower (sill) colour, metres */
  lowerLine: number;
  /** paint the roof panel and mirror caps in the lower colour */
  roof: boolean;
  mirrorCaps: boolean;
  /** base layer metalness under the clearcoat */
  metalness: number;
  race: { number: string; board: number; ink: number; font: string };
  /** fictional wordmarks */
  text: { bonnet: string; door: string; sill: string; quarter: string; fender: string; rear: string; banner: string; bannerSub: string; classTag: string };
}

export const LIVERIES: Record<string, Livery> = {
  redline: {
    name: 'Redline Apex',
    colors: { base: 0xf0f0ec, primary: 0xc90a14, band: 0x0e0f12, accent: 0xffc21f, pin: 0xf0f0ec, lower: 0x0e0f12 },
    sweep: { slope: 2.3, offset: 0.92, band: 0.42, pin: 0.05, dots: true },
    tail: { line: 2.05, slope: 0.55 },
    lowerLine: 0.33,
    roof: true,
    mirrorCaps: true,
    metalness: 0.18,
    race: { number: '27', board: 0xf4f4f1, ink: 0x0e0f12, font: 'italic 700 {px}px "Barlow Semi Condensed", "Arial Narrow", sans-serif' },
    text: {
      bonnet: 'REDLINE', door: 'VANTA LUBRICANTS', sill: 'REDLINE RACING', quarter: 'NORDWERK', fender: 'KESTREL',
      rear: 'REDLINE', banner: 'REDLINE', bannerSub: 'RACING', classTag: 'PRO',
    },
  },
  nightfall: {
    name: 'Nightfall',
    colors: { base: 0x15171b, primary: 0x1d4fd6, band: 0xf2f2ee, accent: 0x39e6ff, pin: 0x15171b, lower: 0x0a0b0d },
    sweep: { slope: 1.6, offset: 0.55, band: 0.3, pin: 0.04, dots: true },
    tail: { line: 2.1, slope: 0.4 },
    lowerLine: 0.3,
    roof: false,
    mirrorCaps: true,
    metalness: 0.4,
    race: { number: '9', board: 0x15171b, ink: 0xf2f2ee, font: 'italic 700 {px}px "Barlow Semi Condensed", "Arial Narrow", sans-serif' },
    text: {
      bonnet: 'NIGHTFALL', door: 'HALCYON', sill: 'NIGHTFALL MOTORSPORT', quarter: 'MERIDIAN', fender: 'KESTREL',
      rear: 'NIGHTFALL', banner: 'NIGHTFALL', bannerSub: '', classTag: 'PRO-AM',
    },
  },
};

/** a team livery on the redline layout: colours, number and wordmarks differ (all names fictional) */
function team(name: string, colors: Livery['colors'], number: string, words: { brand: string; door: string; quarter: string },
  o: Partial<Pick<Livery, 'sweep' | 'roof' | 'metalness' | 'lowerLine'>> = {}): Livery {
  const base = LIVERIES_BASE;
  return {
    ...base, ...o, name, colors,
    race: { ...base.race, number },
    text: {
      bonnet: words.brand, door: words.door, sill: words.brand + ' RACING', quarter: words.quarter, fender: words.brand,
      rear: words.brand, banner: words.brand, bannerSub: 'RACING', classTag: 'PRO',
    },
  };
}
const LIVERIES_BASE = LIVERIES.redline;

// one per car in cars.ts (the redline car keeps 'redline')
Object.assign(LIVERIES, {
  kestrel: team('Kestrel Works', { base: 0xd8dce0, primary: 0x14171c, band: 0xe0301e, accent: 0xe0301e, pin: 0xd8dce0, lower: 0x14171c },
    '91', { brand: 'KESTREL', door: 'HALCYON OIL', quarter: 'MERIDIAN' }, { metalness: 0.55 }),
  granite: team('Granite Motorsport', { base: 0x2b2f33, primary: 0x00a19b, band: 0xe8e8e4, accent: 0x00a19b, pin: 0xe8e8e4, lower: 0x111315 },
    '4', { brand: 'GRANITE', door: 'VANTA LUBRICANTS', quarter: 'NORDWERK' }, { metalness: 0.5, roof: false }),
  taurox: team('Taurox Squadra', { base: 0x9ac61b, primary: 0x101214, band: 0xf2f2ee, accent: 0xf2c500, pin: 0x101214, lower: 0x101214 },
    '63', { brand: 'TAUROX', door: 'MERIDIAN FUELS', quarter: 'KESTREL' }, { metalness: 0.3 }),
  vortex: team('Vortex Racing', { base: 0xff7a00, primary: 0x1a2a4a, band: 0xf2f2ee, accent: 0x34c0ff, pin: 0x1a2a4a, lower: 0x1a2a4a },
    '59', { brand: 'VORTEX', door: 'HALCYON', quarter: 'VANTA' }, { metalness: 0.2 }),
  sidewinder: team('Sidewinder Racing', { base: 0xf2c500, primary: 0x15171b, band: 0xf2f2ee, accent: 0xc90a14, pin: 0x15171b, lower: 0x15171b },
    '3', { brand: 'SIDEWINDER', door: 'MERIDIAN FUELS', quarter: 'NORDWERK' }, { metalness: 0.25 }),
  nordwerk: team('Nordwerk Team', { base: 0x1f4fa8, primary: 0xf2f2ee, band: 0x0e0f12, accent: 0xd6232f, pin: 0x5bb2ea, lower: 0x0e0f12 },
    '98', { brand: 'NORDWERK', door: 'VANTA LUBRICANTS', quarter: 'KESTREL' }, { metalness: 0.45 }),
  fiamma: team('Fiamma Corse', { base: 0xc8102e, primary: 0x15171b, band: 0xf2c500, accent: 0xf2f2ee, pin: 0x15171b, lower: 0x15171b },
    '51', { brand: 'FIAMMA', door: 'HALCYON OIL', quarter: 'MERIDIAN' }, { metalness: 0.3 }),
} satisfies Record<string, Livery>);

export const DEFAULT_LIVERY = 'redline';

// ------------------------------------------------------------------ atlas layout (shared with the shader)

/** half length, height and half width of the projected volume, metres */
const L = 2.3, HY = 1.3, HX = 1.15;
const A = 2048;
// rows: right side [0, 512), left side [512, 1024), top [1024, 1792), front | rear [1792, 2048)
type Region = 'right' | 'left' | 'top' | 'front' | 'rear';
const REGION: Record<Region, { x0: number; y0: number; w: number; h: number }> = {
  right: { x0: 0, y0: 0, w: A, h: 512 },
  left: { x0: 0, y0: 512, w: A, h: 512 },
  top: { x0: 0, y0: 1024, w: A, h: 768 },
  front: { x0: 0, y0: 1792, w: A / 2, h: 256 },
  rear: { x0: A / 2, y0: 1792, w: A / 2, h: 256 },
};

/**
 * Car point -> atlas pixel and the pixels per metre along the image axes for each region.
 * Image axes are chosen so text drawn upright reads correctly to someone looking at that face:
 * right side: image right = front; left side: image right = rear; top (seen from the right-hand
 * side): image right = front, image down = +x; front view: image right = -x; rear view: image right = +x.
 */
function toAtlas(r: Region, a: number, b: number): [number, number] {
  const R = REGION[r];
  switch (r) {
    case 'right': return [R.x0 + (L - a) / (2 * L) * R.w, R.y0 + (1 - b / HY) * R.h];          // a = z, b = y
    case 'left': return [R.x0 + (L + a) / (2 * L) * R.w, R.y0 + (1 - b / HY) * R.h];           // a = z, b = y
    case 'top': return [R.x0 + (L - a) / (2 * L) * R.w, R.y0 + (b + HX) / (2 * HX) * R.h];      // a = z, b = x
    case 'front': return [R.x0 + (HX - a) / (2 * HX) * R.w, R.y0 + (1 - b / HY) * R.h];        // a = x, b = y
    case 'rear': return [R.x0 + (a + HX) / (2 * HX) * R.w, R.y0 + (1 - b / HY) * R.h];         // a = x, b = y
  }
}
function pxPerM(r: Region): [number, number] {
  const R = REGION[r];
  if (r === 'right' || r === 'left') return [R.w / (2 * L), R.h / HY];
  if (r === 'top') return [R.w / (2 * L), R.h / (2 * HX)];
  return [R.w / (2 * HX), R.h / HY];
}

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

/** draws into a decal frame: origin at the decal centre, units = centimetres, +x image right, +y image down */
function decal(g: CanvasRenderingContext2D, r: Region, a: number, b: number, rot: number, fn: (g: CanvasRenderingContext2D) => void) {
  const [px, py] = toAtlas(r, a, b);
  const [sx, sy] = pxPerM(r);
  g.save();
  g.beginPath();
  const R = REGION[r];
  g.rect(R.x0 + 2, R.y0 + 2, R.w - 4, R.h - 4);
  g.clip();
  g.translate(px, py);
  g.scale(sx / 100, sy / 100);
  g.rotate(rot);
  fn(g);
  g.restore();
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

/** text fitted to a box (cm), centred */
function fitText(g: CanvasRenderingContext2D, text: string, font: string, h: number, maxW: number, fill: string, skew = 0) {
  if (!text) return;
  g.save();
  g.font = font.replace('{px}', String(h));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(text).width;
  if (w > maxW) g.scale(maxW / w, 1);
  if (skew) g.transform(1, 0, skew, 1, 0, 0);
  g.fillStyle = fill;
  g.fillText(text, 0, h * 0.04);
  g.restore();
}

const WORD = 'normal 800 {px}px "Inter Variable", "Inter", "Arial Black", sans-serif';
const WORD_IT = 'italic 700 {px}px "Barlow Semi Condensed", "Arial Narrow", sans-serif';

function paintAtlas(g: CanvasRenderingContext2D, l: Livery) {
  const c = l.colors;
  const ink = hex(l.race.ink), board = hex(l.race.board);
  g.clearRect(0, 0, A, A);

  const numberBoard = (w: number, h: number, size: number) => (gg: CanvasRenderingContext2D) => {
    roundRect(gg, -w / 2, -h / 2, w, h, 4);
    gg.fillStyle = board; gg.fill();
    gg.lineWidth = 1.2; gg.strokeStyle = ink; gg.stroke();
    fitText(gg, l.race.number, l.race.font, size, w * 0.86, ink);
  };

  for (const side of ['right', 'left'] as Region[]) {
    // door number board, class tag and a wordmark under it
    decal(g, side, -0.32, 0.64, 0, numberBoard(40, 27, 29));
    decal(g, side, -0.32, 0.47, 0, (gg) => fitText(gg, l.text.door, WORD, 5.2, 46, hex(c.band)));
    decal(g, side, side === 'right' ? -0.07 : -0.57, 0.8, 0, (gg) => {
      roundRect(gg, -6, -3, 12, 6, 1); gg.fillStyle = hex(c.accent); gg.fill();
      fitText(gg, l.text.classTag, WORD, 3.8, 10.5, hex(c.band));
    });
    // sill: white on the lower colour
    decal(g, side, -0.1, 0.255, 0, (gg) => fitText(gg, l.text.sill, WORD_IT, 7.5, 110, hex(c.base)));
    // front fender, between the wheel arch and the door
    decal(g, side, -0.68, 0.52, 0, (gg) => fitText(gg, l.text.fender, WORD, 4.6, 18, hex(c.base)));
    // rear quarter, on the haunch over the rear wheel
    decal(g, side, 1.6, 0.8, 0, (gg) => fitText(gg, l.text.quarter, WORD, 6, 34, hex(c.band)));
    // small number on the nose corner
    decal(g, side, -1.9, 0.6, 0, (gg) => fitText(gg, l.race.number, l.race.font, 11, 20, hex(c.base)));
  }

  // roof: number board readable from the car's right-hand side
  decal(g, 'top', 0.22, 0, 0, numberBoard(70, 52, 50));
  // bonnet wordmark, readable from the driver's seat and the bonnet camera
  decal(g, 'top', -1.72, 0, Math.PI / 2, (gg) => fitText(gg, l.text.bonnet, WORD_IT, 22, 110, hex(c.base)));
  // engine cover: small number readable from behind
  decal(g, 'top', 1.55, 0, Math.PI / 2, (gg) => fitText(gg, l.race.number, l.race.font, 20, 30, hex(c.band)));
  // front: number under the bonnet line; rear: wordmark over the diffuser
  decal(g, 'front', 0.0, 0.5, 0, (gg) => fitText(gg, l.race.number, l.race.font, 12, 20, hex(c.base)));
  decal(g, 'rear', 0.0, 0.6, 0, (gg) => fitText(gg, l.text.rear, WORD_IT, 6.5, 50, hex(l.tail ? c.base : c.band)));
}

export interface LiveryAtlas { texture: THREE.CanvasTexture; banner: THREE.CanvasTexture }

/** draws the decal atlas and the windscreen banner; redraws once the web fonts are in */
export function liveryAtlas(l: Livery): LiveryAtlas | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = A;
  const g = cv.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = 1024; bc.height = 128;
  const bg = bc.getContext('2d');
  if (!g || !bg) return null;
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  const btex = new THREE.CanvasTexture(bc);
  btex.flipY = false;
  btex.colorSpace = THREE.SRGBColorSpace;
  btex.anisotropy = 8;
  const draw = () => {
    paintAtlas(g, l);
    paintBanner(bg, l);
    tex.needsUpdate = true;
    btex.needsUpdate = true;
  };
  draw();
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (fonts) {
    Promise.all([
      fonts.load('italic 700 64px "Barlow Semi Condensed"'),
      fonts.load('normal 800 64px "Inter Variable"'),
    ]).then(draw, () => {});
  }
  return { texture: tex, banner: btex };
}

/** windscreen banner: u across the car (front view, image right = -x), v down from the glass top edge */
function paintBanner(g: CanvasRenderingContext2D, l: Livery) {
  const W = 1024, H = 128;
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#0b0c0e';
  g.fillRect(0, 0, W, H);
  // thin accent line along the lower edge
  g.fillStyle = hex(l.colors.primary);
  g.fillRect(0, H - 9, W, 5);
  g.save();
  g.translate(W / 2, H * 0.47);
  g.font = WORD_IT.replace('{px}', '76');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f4f4f2';
  const main = l.text.banner, sub = l.text.bannerSub;
  const mw = g.measureText(main).width;
  g.fillText(main, sub ? -40 : 0, 0);
  if (sub) {
    g.font = WORD.replace('{px}', '26');
    g.fillStyle = hex(l.colors.accent);
    g.textAlign = 'left';
    g.fillText(sub, mw / 2 - 26, 10);
  }
  g.restore();
}

// ------------------------------------------------------------------ shader

export interface LiveryUniforms { [k: string]: THREE.IUniform }

export function liveryUniforms(l: Livery, atlas: LiveryAtlas | null): LiveryUniforms {
  const col = (h: number) => ({ value: new THREE.Color(h) });
  const c = l.colors;
  return {
    lvBase: col(c.base), lvPrimary: col(c.primary), lvBand: col(c.band), lvAccent: col(c.accent), lvPin: col(c.pin), lvLower: col(c.lower),
    lvSweep: { value: new THREE.Vector4(l.sweep.slope, l.sweep.offset, l.sweep.band, l.sweep.pin) },
    lvZones: { value: new THREE.Vector4(l.lowerLine, l.roof ? 1 : 0, l.mirrorCaps ? 1 : 0, l.sweep.dots ? 1 : 0) },
    lvTail: { value: new THREE.Vector4(l.tail?.line ?? 0, l.tail?.slope ?? 0, l.tail ? 1 : 0, 0) },
    lvAtlas: { value: atlas?.texture ?? null },
    lvUseAtlas: { value: atlas ? 1 : 0 },
  };
}

/** declarations for the fragment shader (vLvPos / vLvNrm are car-space position and normal) */
export const LIVERY_FRAG_DECL = /* glsl */ `
uniform vec3 lvBase; uniform vec3 lvPrimary; uniform vec3 lvBand; uniform vec3 lvAccent; uniform vec3 lvPin; uniform vec3 lvLower;
uniform vec4 lvSweep; uniform vec4 lvZones; uniform vec4 lvTail;
uniform sampler2D lvAtlas; uniform float lvUseAtlas;
varying vec3 vLvPos; varying vec3 vLvNrm;
float lvStep(float e, float x) { float w = max(fwidth(x), 1e-4) * 0.75; return smoothstep(e - w, e + w, x); }
vec3 lvField(vec3 p, vec3 n) {
  float ax = abs(p.x);
  float s = p.z + lvSweep.x * (p.y - 1.0) + lvSweep.y;
  float pin = lvSweep.w, band = lvSweep.z;
  vec3 c = lvPrimary;
  c = mix(c, lvPin, lvStep(0.0, s));
  c = mix(c, lvBand, lvStep(pin, s));
  c = mix(c, lvAccent, lvStep(pin + band, s));
  float e = pin * 2.0 + band;
  c = mix(c, lvBase, lvStep(e, s));
  if (lvZones.w > 0.5) {
    // halftone dots dissolving out of the band (projected on the dominant axis)
    float d = s - e - 0.03;
    float amt = clamp(1.0 - d / 1.15, 0.0, 1.0) * step(0.0, d);
    vec2 q = (abs(n.x) > 0.55 ? p.zy : p.zx) * 32.0;
    q.x += 0.5 * mod(floor(q.y), 2.0);
    float f = length(fract(q) - 0.5);
    float r = 0.5 * pow(amt, 0.7);
    float dotm = (1.0 - lvStep(r, f)) * step(0.015, amt);
    c = mix(c, lvBand, dotm);
  }
  // tail panel: accent, band and pin edging, then the primary colour to the back
  if (lvTail.z > 0.5) {
    float t = p.z + lvTail.y * (p.y - 0.5) - lvTail.x;
    c = mix(c, lvAccent, lvStep(-0.066, t));
    c = mix(c, lvBand, lvStep(-0.052, t));
    c = mix(c, lvPin, lvStep(-0.014, t));
    c = mix(c, lvPrimary, lvStep(0.0, t));
  }
  // sills and lower bumpers
  c = mix(lvLower, c, lvStep(lvZones.x, p.y));
  // roof panel (header to the rear screen)
  if (lvZones.y > 0.5) {
    float roof = lvStep(1.125, p.y) * lvStep(-0.37, p.z) * (1.0 - lvStep(0.66, p.z)) * (1.0 - lvStep(0.7, ax));
    c = mix(c, lvLower, roof);
  }
  // mirror caps
  if (lvZones.z > 0.5) {
    float cap = lvStep(0.93, ax) * lvStep(0.74, p.y) * (1.0 - lvStep(1.02, p.y)) * lvStep(-0.98, p.z) * (1.0 - lvStep(-0.45, p.z));
    c = mix(c, lvLower, cap);
  }
  return c;
}
vec3 lvDecals(vec3 c, vec3 p, vec3 n) {
  const float L = ${L.toFixed(3)}, HY = ${HY.toFixed(3)}, HX = ${HX.toFixed(3)};
  float side = p.x > 0.0 ? 0.0 : 0.25;
  float zs = p.x > 0.0 ? (L - p.z) : (L + p.z);
  vec4 ds = texture2D(lvAtlas, vec2(zs / (2.0 * L), side + (1.0 - p.y / HY) * 0.25));
  vec4 dt = texture2D(lvAtlas, vec2((L - p.z) / (2.0 * L), 0.5 + (p.x + HX) / (2.0 * HX) * 0.375));
  vec4 df = texture2D(lvAtlas, vec2((HX - p.x) / (2.0 * HX) * 0.5, 0.875 + (1.0 - p.y / HY) * 0.125));
  vec4 dr = texture2D(lvAtlas, vec2(0.5 + (p.x + HX) / (2.0 * HX) * 0.5, 0.875 + (1.0 - p.y / HY) * 0.125));
  c = mix(c, ds.rgb, ds.a * smoothstep(0.42, 0.62, abs(n.x)));
  c = mix(c, dt.rgb, dt.a * smoothstep(0.5, 0.7, n.y));
  c = mix(c, df.rgb, df.a * smoothstep(0.5, 0.7, -n.z));
  c = mix(c, dr.rgb, dr.a * smoothstep(0.5, 0.7, n.z));
  return c;
}
`;

/** replaces the base colour (after <color_fragment>) */
export const LIVERY_FRAG_COLOR = /* glsl */ `
{
  vec3 lvN = normalize(vLvNrm);
  vec3 lvC = lvField(vLvPos, lvN);
  if (lvUseAtlas > 0.5) lvC = lvDecals(lvC, vLvPos, lvN);
  diffuseColor.rgb = lvC;
}
`;

// ------------------------------------------------------------------ windscreen banner

export interface BannerShape {
  /** glass top edge: y = top - curve * x^2 */
  top: number;
  curve: number;
  /** banner depth below the top edge, in y */
  height: number;
  /** half width covered by the banner art */
  halfWidth: number;
  /** windscreen region in z */
  z0: number;
  z1: number;
}

export const BANNER_FRAG_DECL = /* glsl */ `
uniform sampler2D bnTex; uniform vec4 bnShape; uniform vec2 bnZ; uniform float bnInside;
varying vec3 vLvPos; varying vec3 vLvNrm;
`;

/** after <color_fragment>: opaque banner band along the windscreen's top edge */
export const BANNER_FRAG_COLOR = /* glsl */ `
{
  vec3 p = vLvPos;
  float inWs = step(bnZ.x, p.z) * step(p.z, bnZ.y) * step(abs(p.x), bnShape.w + 0.1) * step(0.8, p.y) * step(abs(normalize(vLvNrm).x), 0.6);
  float v = (bnShape.x - bnShape.y * p.x * p.x - p.y) / bnShape.z;
  float edge = fwidth(v) * 0.75;
  float a = inWs * (1.0 - smoothstep(1.0 - edge, 1.0 + edge, v)) * step(-0.5, v);
  vec4 b = texture2D(bnTex, vec2((bnShape.w - p.x) / (2.0 * bnShape.w), clamp(v, 0.0, 1.0)));
  // from inside the cabin the strip shows its dark vinyl backing, not mirrored letters
  b.rgb = mix(b.rgb, vec3(0.012), bnInside);
  diffuseColor.rgb = mix(diffuseColor.rgb, b.rgb, a);
  diffuseColor.a = mix(diffuseColor.a, 1.0, a);
}
`;
