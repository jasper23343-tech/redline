import * as THREE from 'three';
import type { Updatable, WorldContext } from '../../core/types';
import { aaMode, budget, type Settings } from '../../core/settings';
import { installAtmosphere } from '../../gfx/Atmosphere';
import { SunLighting } from '../../gfx/Lighting';
import { analyzeHdri } from '../../gfx/Hdri';
import { getNoiseTexture } from '../../gfx/noise';
import { loadHDR, loadManifest } from './assets';
import { Buildings } from './Buildings';
import { loadEnvData } from './data';
import { Dressing, loadDressingModels } from './Dressing';
import { buildForest, yieldFrame } from './Forest';
import { loadBuildingPhoto, loadImpostors, loadTerrainPhoto } from './photo';
import { Roads } from './Roads';
import { buildApron, computeCanopy, makeTerrainTextures, Terrain } from './Terrain';
import { buildTreeAtlas } from './TreeAtlas';

export interface Environment extends Updatable {
  /** bilinear ground height (m) of the terrain grid; cheap, valid anywhere (clamped at the edges) */
  heightAt(x: number, z: number): number;
  sun: THREE.DirectionalLight;
  applySettings(s: Settings): void;
}

/** a failed optional asset load resolves to the fallback instead of failing the world */
function safe<T>(what: string, p: Promise<T>, fallback: T): Promise<T> {
  return p.catch((e) => { console.warn(`[env] ${what} failed, procedural fallback:`, e); return fallback; });
}

/** Builds terrain, forest, buildings, roads, sky, sun, fog and IBL into ctx.scene. Progress 0.05 .. 0.70. */
export async function buildEnvironment(ctx: WorldContext): Promise<Environment> {
  const t0 = performance.now();
  const timings: Record<string, number> = {};
  let tl = t0;
  const lap = (k: string) => { const t = performance.now(); timings[k] = Math.round(t - tl); tl = t; };

  installAtmosphere();
  const aniso = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());

  ctx.progress('Surveying the Eifel', 0.05);
  // photo assets (CC0, public/assets) stream in while the survey data decodes; any that fail to load
  // leave that part of the world on its procedural look
  const low = ctx.settings.quality === 'low';
  const man = await loadManifest();
  const photoP = man ? safe('ground photo', loadTerrainPhoto(man, low ? 512 : 1024, aniso), null) : Promise.resolve(null);
  const impScale = low ? 0.5 : ctx.settings.quality === 'medium' ? 0.75 : 1; // ~280 MB of atlases at full size
  const impP = man ? safe('impostors', loadImpostors(man, aniso, impScale), null) : Promise.resolve(null);
  const hdriName = 'kloppenheim_06_puresky';
  const hdrP = man?.hdris[hdriName] ? safe('hdri', loadHDR(man.hdris[hdriName]), null) : Promise.resolve(null);
  const bldP = man ? safe('building photo', loadBuildingPhoto(man, aniso), null) : Promise.resolve(null);
  const dressP = man ? safe('dressing', loadDressingModels(man), []) : Promise.resolve([]);
  const data = await loadEnvData(ctx.dataBase);
  const { hf, lc } = data;
  lap('fetch+decode');

  ctx.progress('Raising the Eifel', 0.14);
  await yieldFrame();
  computeCanopy(hf, lc);
  const noise = getNoiseTexture(aniso);
  const tex = makeTerrainTextures(hf, lc, aniso);
  ctx.progress('Laying moss, needles and leaf litter', 0.17);
  const photo = await photoP;
  // upload the big textures now (inside the loading screen) instead of on the first frame
  for (const t of [tex.height, tex.normal, tex.landcover, noise]) ctx.renderer.initTexture(t);
  if (photo) { ctx.renderer.initTexture(photo.albedo); ctx.renderer.initTexture(photo.detail); }
  const terrain = new Terrain({ hf, lc, tex, noise, photo });
  ctx.scene.add(terrain.group);
  const apron = buildApron(hf);
  ctx.scene.add(apron);
  lap('terrain');

  ctx.progress('Hanging the late-afternoon sun', 0.22);
  await yieldFrame();
  const lighting = new SunLighting(ctx.scene, ctx.renderer, noise);
  lighting.setTime(ctx.settings.timeOfDay);
  const hdr = await hdrP;
  if (hdr) {
    ctx.progress('Hanging the evening sky', 0.23);
    await yieldFrame();
    try { lighting.setHdri(analyzeHdri(hdr)); } catch (e) { console.warn('[env] hdri analysis failed', e); }
  }
  lap('sky');

  ctx.progress('Growing spruce and beech', 0.26);
  await yieldFrame();
  const impostors = await impP;
  const atlas = impostors ? null : buildTreeAtlas(aniso);
  for (const t of impostors ? impostors.flatMap((s) => [s.albedo, s.normal]) : atlas ? [atlas.texture] : []) ctx.renderer.initTexture(t);
  lap('tree atlas');

  const nTrees = Math.round(data.trees.length / 4 / 10000) * 10000;
  const treeLabel = `Planting ${nTrees.toLocaleString('en-US')} trees`;
  ctx.progress(treeLabel, 0.3);
  await yieldFrame();
  const forest = await buildForest(
    { hf, lc, trees: data.trees, atlas, impostors, sunDirW: lighting.sunDirW, sunLight: lighting.sunLight },
    (f) => ctx.progress(treeLabel, 0.3 + 0.28 * f),
  );
  ctx.scene.add(forest.group);
  lap('forest');

  ctx.progress('Scattering ferns, moss and boulders', 0.59);
  await yieldFrame();
  const dressModels = await dressP;
  let dressing: Dressing | null = null;
  try { if (dressModels.length) dressing = new Dressing(dressModels, hf, lc); } catch (e) { console.warn('[env] dressing failed', e); }
  if (dressing) ctx.scene.add(dressing.group);
  lap('dressing');

  ctx.progress('Building Nürburg and the villages', 0.62);
  await yieldFrame();
  const buildings = new Buildings(data.buildings, hf, await bldP);
  ctx.scene.add(buildings.group);
  lap('buildings');

  ctx.progress('Laying the country roads', 0.66);
  await yieldFrame();
  const roads = new Roads(data.roads, hf, lc, noise);
  ctx.scene.add(roads.group);
  lap('roads');

  const env: Environment & { stats: Record<string, unknown> } = {
    sun: lighting.sun,
    heightAt: (x, z) => hf.heightAt(x, z),
    applySettings(s: Settings) {
      const b = budget(s.quality);
      terrain.setBudget(b.terrainLodNear, b.treeDistance);
      forest.setDistance(b.treeDistance);
      forest.setMSAA(aaMode() === 'msaa', aaMode() === 'fxaa');
      const [range, lod0] = s.quality === 'high' ? [130, 32] : s.quality === 'medium' ? [100, 24] : [65, 14];
      dressing?.setRange(range, lod0, s.shadows && s.quality !== 'low');
      dressing?.setMSAA(aaMode() === 'msaa');
      lighting.setShadows(s.shadows, b.shadowMap, b.shadowRange);
      lighting.setTime(s.timeOfDay);
    },
    update(dt, camera, focus) {
      terrain.update(camera);
      forest.update(dt, camera);
      dressing?.update(dt, camera);
      lighting.update(dt, camera, focus);
    },
    stats: {
      assets: { manifest: !!man, groundPhoto: !!photo, hdri: !!hdr, forest: forest.mode, dressingModels: dressModels.length },
      trees: forest.instanceCount,
      dressing: dressing?.placements ?? 0,
      treeChunks: forest.chunks.length,
      terrainChunks: terrain.drawCalls,
      buildingTriangles: buildings.triangles,
      buildingMeshes: buildings.group.children.length,
      roadTriangles: roads.triangles,
      roadMeshes: roads.group.children.length,
      buildMs: timings,
    },
  };
  env.applySettings(ctx.settings);
  // place LODs and shadows for wherever the camera starts
  env.update(0, ctx.camera, ctx.camera.position);
  ctx.progress('Settling the haze', 0.7);
  lap('finish');
  console.info(`[env] built in ${Math.round(performance.now() - t0)} ms`, env.stats);
  return env;
}
