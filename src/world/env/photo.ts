import * as THREE from 'three';
import { bitmapPixels, bitmapTexture, loadBitmap, loadJSON, pool, type Manifest } from './assets';
import type { ImpostorMeta, ImpostorSet, ImpostorSpecies } from './Forest';

/*
 * Photo material sets built from the manifest: terrain layers packed into two texture arrays,
 * the building wall / roof layers (another pair of arrays), and the baked tree impostor atlases. Each loader returns null when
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

/** building materials, in the order the building shader indexes them (BLD_LAYER in Buildings.ts) */
export const BUILDING_LAYERS = [
  'white_plaster_rough_01',  // 0 render
  'painted_plaster_wall',    // 1 render, painted
  'beige_wall_001',          // 2 render, smooth
  'red_brick_03',            // 3 brick
  'brick_wall_001',          // 4 brick, darker
  'stone_wall',              // 5 rubble stone
  'castle_brick_07',         // 6 dressed stone
  'corrugated_iron_02',      // 7 metal cladding / sheet roofs
  'blue_metal_plate',        // 8 painted metal panels
  'concrete_wall_006',       // 9 concrete
  'weathered_planks',        // 10 boards
  'wood_planks_grey',        // 11 boards, grey
  'clay_roof_tiles_02',      // 12 clay tiles
  'roof_slates_02',          // 13 slate
  'roof_slates_03',          // 14 slate, second
] as const;
/** meters covered by one repeat of each layer */
const BUILDING_TILE_M = [2.2, 2.0, 2.0, 1.0, 1.2, 2.0, 2.0, 2.0, 2.0, 3.0, 2.0, 2.0, 2.4, 2.4, 2.4];

/** same packing as TerrainPhoto: albedo (sRGB) + detail (normal xy, roughness, AO) texture arrays */
export type BuildingPhoto = TerrainPhoto;

const SRGB_TO_LINEAR = new Float32Array(256).map((_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
});

function meanLinear(px: Uint8ClampedArray): THREE.Vector3 {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < px.length; i += 4 * 7) { r += SRGB_TO_LINEAR[px[i]]; g += SRGB_TO_LINEAR[px[i + 1]]; b += SRGB_TO_LINEAR[px[i + 2]]; n++; }
  return new THREE.Vector3(r / n, g / n, b / n).max(new THREE.Vector3(0.004, 0.004, 0.004));
}

export function loadTerrainPhoto(man: Manifest, size: number, aniso: number): Promise<TerrainPhoto | null> {
  return loadLayers(man, TERRAIN_LAYERS, TERRAIN_TILE_M, size, aniso, 'terrain');
}

/** building walls and roofs: 512 px layers (256 on Low), ~40 MB of VRAM at 512 */
export function loadBuildingPhoto(man: Manifest, size: number, aniso: number): Promise<BuildingPhoto | null> {
  return loadLayers(man, BUILDING_LAYERS, BUILDING_TILE_M, size, aniso, 'building');
}

async function loadLayers(man: Manifest, names: readonly string[], tiles: number[], size: number, aniso: number, what: string): Promise<TerrainPhoto | null> {
  const sets = names.map((k) => man.textures[k]);
  if (sets.some((s) => !s)) { console.warn(`[env] ${what} photo layers missing from the manifest`); return null; }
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
  return { albedo: mk(albedo, true), detail: mk(detail, false), means, tiles: tiles.slice() };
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
