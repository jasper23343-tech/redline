import * as THREE from 'three';
import { bitmapPixels, bitmapTexture, loadBitmap, loadJSON, pool, type Manifest } from './assets';
import type { ImpostorMeta, ImpostorSet, ImpostorSpecies } from './Forest';

/*
 * Photo material sets built from the manifest: terrain layers packed into two texture arrays,
 * plaster/slate for the buildings, and the baked tree impostor atlases. Each loader returns null when
 * anything it needs is missing, and the consumer keeps its procedural look.
 */

/** terrain layers, in the order the terrain shader indexes them */
export const TERRAIN_LAYERS = [
  'leafy_grass',        // 0 lush meadow, verge
  'sparse_grass',       // 1 dry meadow, crop fields
  'aerial_grass_rock',  // 2 scrub, rough pasture
  'forest_ground_04',   // 3 spruce needles and moss
  'forest_leaves_02',   // 4 beech leaf litter
  'dirt',               // 5 tracks, bare fields
  'rock_face',          // 6 cuttings
  'mossy_rock',         // 7 mossy cuttings in the forest
  'gravel_road',        // 8 car parks, village yards
] as const;
/** meters covered by one repeat of each layer */
const TERRAIN_TILE_M = [2.6, 2.8, 6.0, 3.4, 2.6, 3.4, 5.0, 4.6, 2.6];

export interface TerrainPhoto {
  /** sRGB albedo, one layer per entry of TERRAIN_LAYERS */
  albedo: THREE.DataArrayTexture;
  /** R,G = OpenGL normal xy, B = roughness, A = ambient occlusion */
  detail: THREE.DataArrayTexture;
  /** linear mean albedo of each layer (the shader uses texel / mean as detail over the palette tone) */
  means: THREE.Vector3[];
  tiles: number[];
}

export interface BuildingPhoto {
  plaster: THREE.Texture; plasterN: THREE.Texture; plasterMean: THREE.Vector3;
  slate: THREE.Texture; slateN: THREE.Texture; slateMean: THREE.Vector3;
}

const SRGB_TO_LINEAR = new Float32Array(256).map((_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
});

function meanLinear(px: Uint8ClampedArray): THREE.Vector3 {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < px.length; i += 4 * 7) { r += SRGB_TO_LINEAR[px[i]]; g += SRGB_TO_LINEAR[px[i + 1]]; b += SRGB_TO_LINEAR[px[i + 2]]; n++; }
  return new THREE.Vector3(r / n, g / n, b / n).max(new THREE.Vector3(0.004, 0.004, 0.004));
}

export async function loadTerrainPhoto(man: Manifest, size: number, aniso: number): Promise<TerrainPhoto | null> {
  const sets = TERRAIN_LAYERS.map((k) => man.textures[k]);
  if (sets.some((s) => !s)) { console.warn('[env] terrain photo layers missing from the manifest'); return null; }
  const L = sets.length, plane = size * size * 4;
  const albedo = new Uint8Array(plane * L), detail = new Uint8Array(plane * L);
  const means: THREE.Vector3[] = [];
  const ok = await pool(sets, 3, async (set, i) => {
    const [d, n, a] = await Promise.all([set.diff, set.nor_gl, set.arm].map((p) => loadBitmap(p, [size, size])));
    if (!d || !n || !a) return false;
    const dp = bitmapPixels(d);
    albedo.set(dp, plane * i);
    means[i] = meanLinear(dp);
    const np = bitmapPixels(n), off = plane * i;
    for (let k = 0; k < plane; k += 4) { detail[off + k] = np[k]; detail[off + k + 1] = np[k + 1]; }
    const ap = bitmapPixels(a);
    for (let k = 0; k < plane; k += 4) { detail[off + k + 2] = ap[k + 1]; detail[off + k + 3] = ap[k]; }
    d.close(); n.close(); a.close();
    return true;
  });
  if (ok.some((v) => !v)) return null;
  const mk = (data: Uint8Array, srgb: boolean) => {
    const t = new THREE.DataArrayTexture(data, size, size, L);
    t.format = THREE.RGBAFormat;
    t.type = THREE.UnsignedByteType;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    return t;
  };
  return { albedo: mk(albedo, true), detail: mk(detail, false), means, tiles: TERRAIN_TILE_M.slice() };
}

export async function loadBuildingPhoto(man: Manifest, aniso: number): Promise<BuildingPhoto | null> {
  const w = man.textures.white_plaster_rough_01, r = man.textures.roof_slates_02;
  if (!w || !r) return null;
  const bmps = await Promise.all([w.diff, w.nor_gl, r.diff, r.nor_gl].map((p) => loadBitmap(p)));
  if (bmps.some((b) => !b)) return null;
  const [pa, pn, sa, sn] = bmps as ImageBitmap[];
  const plasterMean = meanLinear(bitmapPixels(pa)), slateMean = meanLinear(bitmapPixels(sa));
  return {
    plaster: bitmapTexture(pa, true, aniso, true), plasterN: bitmapTexture(pn, false, aniso, true), plasterMean,
    slate: bitmapTexture(sa, true, aniso, true), slateN: bitmapTexture(sn, false, aniso, true), slateMean,
  };
}

/** fir, broadleaf and sapling atlases; `scale` < 1 decodes them smaller (low quality) */
export async function loadImpostors(man: Manifest, aniso: number, scale: number): Promise<ImpostorSet | null> {
  const names = ['fir', 'broadleaf', 'sapling'];
  const out = await Promise.all(names.map(async (name): Promise<ImpostorSpecies | null> => {
    const f = man.impostors[name];
    if (!f) return null;
    const meta = await loadJSON<ImpostorMeta>(f.meta);
    if (!meta || !meta.variants?.length || meta.atlasW !== meta.tileW * meta.views) return null;
    const size: [number, number] | undefined = scale < 1
      ? [Math.round(meta.atlasW * scale), Math.round(meta.atlasH * scale)] : undefined;
    const [a, n] = await Promise.all([loadBitmap(f.albedo, size), loadBitmap(f.normal, size)]);
    if (!a || !n) return null;
    return { meta, albedo: bitmapTexture(a, true, aniso), normal: bitmapTexture(n, false, aniso) };
  }));
  if (out.some((s) => !s)) return null;
  return out as ImpostorSet;
}
