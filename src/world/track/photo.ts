import * as THREE from 'three';
import { maxAniso, S_PERIOD, yieldFrame } from './util';

/**
 * Photo-scanned surface textures (CC0 Poly Haven scans in public/assets/ph/<id>/, listed with the verge models
 * in public/assets/manifest.json; paths there are relative to the site root, BASE_URL).
 *
 * Every family of surfaces gets ONE sampler2DArray per map type (albedo / normal / ARM), so a shader that
 * needs the whole asphalt + patch + concrete + steel family binds three samplers instead of fifteen.
 * Anything missing (no manifest, a 404, an undecodable file) leaves the procedural textures in charge:
 * a whole set is dropped when its first slot is missing, other missing slots reuse the first slot's pixels.
 */

export type PhotoMap = 'diff' | 'nor' | 'arm' | 'rough' | 'ao';

export interface PhotoAsset {
  id: string;
  maps: Partial<Record<PhotoMap, string[]>>;   // URLs, smallest resolution first
  models: string[];                             // glTF / glb URLs
  tile: number | null;                          // real-world size of one texture tile (m), if the manifest says
}

/** candidate asset ids for one array layer, first present wins */
export type PhotoSlot = string[];

/** real-world tile sizes (m) from Poly Haven's asset info, used when the manifest carries no dimensions */
const KNOWN_TILE: Record<string, number> = {
  asphalt_track: 2, worn_asphalt: 2, road_damaged: 2.2, brushed_concrete: 2.5, gravel_road: 2,
  leafy_grass: 2, sparse_grass: 2, dirt: 2, metal_plate: 0.5,
};

export interface PhotoLayerSet {
  alb: THREE.DataArrayTexture;
  nrm: THREE.DataArrayTexture;
  arm: THREE.DataArrayTexture;
  /** per layer: linear mean albedo (xyz) and texture frequency in 1/m, snapped so S_PERIOD holds whole tiles (w) */
  info: THREE.Vector4[];
  ids: string[];      // asset actually used per layer
}

/** which photo sets loaded; a null set keeps the procedural shaders for its materials */
export interface TrackPhotos {
  hard: PhotoLayerSet | null;   // asphalt, worn asphalt, damaged road, concrete, steel
  soft: PhotoLayerSet | null;   // leafy grass, sparse grass, gravel, soil
  hardFreqB: number;            // frequency of the second (rotated) asphalt projection
  softFreqB: number;            // same for the leafy grass
  assets: Map<string, PhotoAsset>;
}

const HARD_SLOTS: PhotoSlot[] = [
  ['asphalt_track'], ['worn_asphalt', 'road_damaged'], ['road_damaged', 'worn_asphalt'],
  ['brushed_concrete', 'concrete_wall_008'], ['metal_plate'],
];
const SOFT_SLOTS: PhotoSlot[] = [
  ['leafy_grass', 'sparse_grass'], ['sparse_grass', 'leafy_grass'], ['gravel_road', 'dirt'], ['dirt', 'gravel_road'],
];

const MAP_RE: [PhotoMap, RegExp][] = [
  ['diff', /_(diff|diffuse|col|color|albedo|basecolor)[_.]/i],
  ['nor', /_nor_gl[_.]/i],
  ['arm', /_arm[_.]/i],
  ['rough', /_rough(ness)?[_.]/i],
  ['ao', /_ao[_.]/i],
];

function resolution(url: string) {
  const m = /_(\d+)k\.[a-z]+$/i.exec(url);
  return m ? +m[1] : 2;
}

/** collect every string in a JSON value (manifest entries may be nested any way) plus a tile size hint */
function walk(v: unknown, out: string[], hint: { tile: number | null }, key = '') {
  if (typeof v === 'string') { out.push(v); return; }
  if (typeof v === 'number') {
    if (/^(tile|tile_m|size_m|scale_m|meters|metres|real_size)$/i.test(key) && v > 0) hint.tile = v;
    return;
  }
  if (Array.isArray(v)) {
    if (/^dimensions$/i.test(key) && v.length >= 2 && v.every((x) => typeof x === 'number')) {
      const m = Math.max(...(v as number[]));
      hint.tile = m > 50 ? m / 1000 : m;   // Poly Haven gives millimetres
      return;
    }
    for (const x of v) walk(x, out, hint, key);
    return;
  }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, out, hint, k);
}

function entriesOf(json: unknown): [string, unknown][] {
  // { textures: { id: {diff, nor_gl, ...} }, models: { id: url }, hdris: {...} }
  if (json && typeof json === 'object' && !Array.isArray(json)) {
    const o = json as Record<string, unknown>;
    if (o.textures || o.models) {
      return ['textures', 'models'].flatMap((k) => o[k] && typeof o[k] === 'object' ? Object.entries(o[k] as object) : []);
    }
  }
  if (Array.isArray(json)) {
    return json.flatMap((e) => {
      const o = e as Record<string, unknown>;
      const id = (o && (o.id ?? o.asset ?? o.name ?? o.slug)) as string | undefined;
      return typeof id === 'string' ? [[id, e] as [string, unknown]] : [];
    });
  }
  if (json && typeof json === 'object') {
    const o = json as Record<string, unknown>;
    if (o.assets) return entriesOf(o.assets);
    return Object.entries(o).filter(([, v]) => v && typeof v === 'object');
  }
  return [];
}

async function fetchJson(url: string): Promise<unknown> {
  try {
    const r = await fetch(url);
    return r.ok ? await r.json() : null;   // a dev-server SPA fallback (index.html) fails to parse: null
  } catch {
    return null;
  }
}

/**
 * Reads public/assets/manifest.json (or the older public/assets/ph/manifest.json) given the site root.
 * Never throws: an empty map means "all procedural".
 */
export async function loadPhotoManifest(site: string): Promise<Map<string, PhotoAsset>> {
  const out = new Map<string, PhotoAsset>();
  let json = await fetchJson(site + 'assets/manifest.json');
  let dir = site + 'assets/';
  if (!json) { json = await fetchJson(site + 'assets/ph/manifest.json'); dir = site + 'assets/ph/'; }
  if (!json) return out;
  for (const [id, entry] of entriesOf(json)) {
    const strings: string[] = [], hint = { tile: null as number | null };
    walk(entry, strings, hint);
    const a: PhotoAsset = out.get(id) ?? { id, maps: {}, models: [], tile: null };
    a.tile ??= hint.tile;
    for (let s of strings) {
      if (/^[a-z]+:\/\//i.test(s)) continue;                        // local files only
      if (!/\.(jpe?g|png|webp|gltf|glb)$/i.test(s)) continue;
      s = s.replace(/\\/g, '/').replace(/^\.?\/?(public\/)?/, '');
      const at = s.indexOf('assets/');
      const url = at >= 0 ? site + s.slice(at) : s.includes('/') ? dir + s : dir + id + '/' + s;
      if (/\.(gltf|glb)$/i.test(s)) { a.models.push(url); continue; }
      const kind = MAP_RE.find(([, re]) => re.test(s));
      if (kind) (a.maps[kind[0]] ??= []).push(url);
    }
    for (const k of Object.keys(a.maps) as PhotoMap[]) a.maps[k]!.sort((x, y) => resolution(x) - resolution(y));
    out.set(id, a);
  }
  return out;
}

/** smallest file that still covers `res` pixels */
function pick(urls: string[] | undefined, res: number) {
  if (!urls?.length) return null;
  return urls.find((u) => resolution(u) * 1024 >= res) ?? urls[urls.length - 1];
}

async function decode(url: string | null): Promise<ImageBitmap | null> {
  if (!url) return null;
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const blob = await r.blob();
    if (!blob.type.startsWith('image/') && blob.type !== '') return null;   // SPA fallback served index.html
    try {
      return await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    } catch {
      return await createImageBitmap(blob);
    }
  } catch {
    return null;
  }
}

const scratch = new Map<number, CanvasRenderingContext2D>();
/** RGBA pixels of a bitmap resampled to res x res, rows flipped so v = 0 is the image bottom (GL convention) */
function pixels(bmp: ImageBitmap, res: number): Uint8ClampedArray {
  let g = scratch.get(res);
  if (!g) {
    const c = document.createElement('canvas');
    c.width = c.height = res;
    g = c.getContext('2d', { willReadFrequently: true })!;
    scratch.set(res, g);
  }
  g.setTransform(1, 0, 0, -1, 0, res);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.clearRect(0, 0, res, res);
  g.drawImage(bmp, 0, 0, res, res);
  return g.getImageData(0, 0, res, res).data;
}

const SRGB_LUT = new Float32Array(256).map((_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
});

function linearMean(px: Uint8ClampedArray, res: number) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = 0; y < res; y += 8) for (let x = (y >> 3) & 7; x < res; x += 8) {
    const o = (y * res + x) * 4;
    r += SRGB_LUT[px[o]]; g += SRGB_LUT[px[o + 1]]; b += SRGB_LUT[px[o + 2]]; n++;
  }
  return new THREE.Vector3(r / n, g / n, b / n);
}

function arrayTexture(data: Uint8Array, res: number, layers: number, srgb: boolean, renderer: THREE.WebGLRenderer) {
  const t = new THREE.DataArrayTexture(data, res, res, layers);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.unpackAlignment = 4;
  t.anisotropy = maxAniso(renderer);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  // the GPU keeps its copy (with mips); drop the CPU one once it has been uploaded
  t.onUpdate = () => { (t.image as { data: Uint8Array | null }).data = null; };
  return t;
}

function tileOf(a: PhotoAsset) {
  return a.tile ?? KNOWN_TILE[a.id] ?? 2;
}

/** frequency (1/m) with a whole number of tiles in S_PERIOD, so chunk-local s coordinates stay seamless */
export function snapFreq(tileMetres: number) {
  return Math.max(1, Math.round(S_PERIOD / tileMetres)) / S_PERIOD;
}

/** a 1x1x1 placeholder bound to unused array samplers */
export function dummyArray() {
  const t = new THREE.DataArrayTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, 1);
  t.needsUpdate = true;
  return t;
}

/**
 * Builds albedo / normal / ARM arrays for the given slots. res = albedo & normal size, armRes = ARM size.
 * Returns null when slot 0 has no albedo (the set then stays procedural).
 */
export async function buildPhotoLayerSet(renderer: THREE.WebGLRenderer, assets: Map<string, PhotoAsset>,
  slots: PhotoSlot[], res: number, armRes: number): Promise<PhotoLayerSet | null> {
  const chosen = slots.map((s) => s.map((id) => assets.get(id)).find((a) => a?.maps.diff?.length) ?? null);
  if (!chosen[0]) return null;
  // decode everything in parallel (decoding runs off the main thread)
  const bitmaps = await Promise.all(chosen.map((a) => a ? Promise.all([
    decode(pick(a.maps.diff, res)), decode(pick(a.maps.nor, res)),
    decode(pick(a.maps.arm, armRes)), a.maps.arm ? null : decode(pick(a.maps.rough, armRes)),
  ]) : Promise.resolve(null)));
  if (!bitmaps[0]?.[0]) return null;

  const L = slots.length, layer = res * res * 4, armLayer = armRes * armRes * 4;
  const alb = new Uint8Array(layer * L), nrm = new Uint8Array(layer * L), arm = new Uint8Array(armLayer * L);
  const info: THREE.Vector4[] = [], ids: string[] = [];
  for (let i = 0; i < L; i++) {
    let src = i, b = bitmaps[i];
    if (!b?.[0]) { src = 0; b = bitmaps[0]; }                 // missing slot: reuse slot 0
    const [dImg, nImg, aImg, rImg] = b!;
    if (i > 0) await yieldFrame();                          // keep the loading screen responsive
    const d = pixels(dImg!, res);
    alb.set(d, i * layer);
    const mean = linearMean(d, res);
    if (nImg) nrm.set(pixels(nImg, res), i * layer);
    else for (let o = i * layer; o < (i + 1) * layer; o += 4) { nrm[o] = 128; nrm[o + 1] = 128; nrm[o + 2] = 255; nrm[o + 3] = 255; }
    if (aImg) arm.set(pixels(aImg, armRes), i * armLayer);
    else {
      const r = rImg ? pixels(rImg, armRes) : null;
      for (let o = 0; o < armLayer; o += 4) {
        const q = i * armLayer + o;
        arm[q] = 255; arm[q + 1] = r ? r[o] : 200; arm[q + 2] = 0; arm[q + 3] = 255;
      }
    }
    const a = chosen[src]!;
    info.push(new THREE.Vector4(mean.x, mean.y, mean.z, snapFreq(tileOf(a))));
    ids.push(a.id);
  }
  for (const b of bitmaps) for (const bm of b ?? []) bm?.close();
  return {
    alb: arrayTexture(alb, res, L, true, renderer),
    nrm: arrayTexture(nrm, res, L, false, renderer),
    arm: arrayTexture(arm, armRes, L, false, renderer),
    info, ids,
  };
}

/**
 * Loads the hard-surface and verge photo sets. res = albedo / normal resolution (ARM gets half).
 * Never throws: whatever fails to load stays procedural.
 */
export async function loadTrackPhotos(renderer: THREE.WebGLRenderer, site: string, res: number): Promise<TrackPhotos> {
  const assets = await loadPhotoManifest(site);
  const safe = (p: Promise<PhotoLayerSet | null>) => p.catch((e) => { console.warn('[track] photo set failed', e); return null; });
  const [hard, soft] = await Promise.all([
    safe(buildPhotoLayerSet(renderer, assets, HARD_SLOTS, res, res >> 1)),
    safe(buildPhotoLayerSet(renderer, assets, SOFT_SLOTS, res, res >> 1)),
  ]);
  const freqB = (set: PhotoLayerSet | null) => set ? snapFreq(1.37 / set.info[0].w) : 0.4;
  return { hard, soft, hardFreqB: freqB(hard), softFreqB: freqB(soft), assets };
}
