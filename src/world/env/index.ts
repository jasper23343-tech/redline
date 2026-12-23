import * as THREE from 'three';
import type { Updatable, WorldContext } from '../../core/types';
import { aaMode, budget, type Settings } from '../../core/settings';
import { installAtmosphere } from '../../gfx/Atmosphere';
import { SunLighting } from '../../gfx/Lighting';
import { lightState, RIG_LIGHTS, weatherUniforms } from '../../gfx/state';
import { Lightning, RainFx, Thunder, WEATHER } from '../../gfx/Weather';
import { RoadMirror, tagReflective } from '../../gfx/Mirror';
import { analyzeHdri } from '../../gfx/Hdri';
import { getNoiseTexture } from '../../gfx/noise';
import { loadHDR, loadManifest } from './assets';
import { Buildings } from './Buildings';
import { Crowd } from './Crowd';
import { loadEnvData } from './data';
import { Dressing, loadDressingModels } from './Dressing';
import { buildForest, yieldFrame } from './Forest';
import { loadBuildingPhoto, loadImpostors, loadTerrainPhoto } from './photo';
import { Roads } from './Roads';
import { buildApron, computeCanopy, makeTerrainTextures, Terrain } from './Terrain';
import { buildTreeAtlas } from './TreeAtlas';

export interface Environment extends Updatable {
  /** bilinear ground height (m) of the terrain grid; cheap, valid anywhere (clamped at the edges) */
  shelter(world:THREE.Matrix4):void;
  heightAt(x: number, z: number): number;
  sun: THREE.DirectionalLight;
  applySettings(s: Settings): void;
  /** hour of day (4..21) for the sun, sky and exposure; a mode's clock, apart from the time-of-day setting */
  setTime(hour: number): void;
  /** frees what lives outside the scene graph (IBL, puddle mirror, thunder audio); the scene's objects are the caller's */
  dispose(): void;
}

/** a failed optional asset load resolves to the fallback instead of failing the world */
function safe<T>(what: string, p: Promise<T>, fallback: T): Promise<T> {
  return p.catch((e) => { console.warn(`[env] ${what} failed, procedural fallback:`, e); return fallback; });
}

/** Builds terrain, forest, buildings, roads, sky, sun, fog and IBL into ctx.scene. Progress 0.05 .. 0.70. */
export async function buildEnvironment(ctx: WorldContext, light = false): Promise<Environment> {
  const t0 = performance.now();
  const timings: Record<string, number> = {};
  let tl = t0;
  const lap = (k: string) => { const t = performance.now(); timings[k] = Math.round(t - tl); tl = t; };

  installAtmosphere();
  const aniso = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());

  ctx.progress('Surveying the circuit', 0.05);
  // photo assets (CC0, public/assets) stream in while the survey data decodes; any that fail to load
  // leave that part of the world on its procedural look
  const low = ctx.settings.quality === 'low';
  const man = await loadManifest();
  const photoP = man ? safe('ground photo', loadTerrainPhoto(man, low ? 512 : 1024, aniso), null) : Promise.resolve(null);
  const impScale = low ? 0.5 : ctx.settings.quality === 'medium' ? 0.75 : 1; // ~280 MB of atlases at full size
  const impP = man && !light ? safe('impostors', loadImpostors(man, aniso, impScale), null) : Promise.resolve(null);
  const hdriName = 'kloppenheim_06_puresky';
  const hdrP = !light && man?.hdris[hdriName] ? safe('hdri', loadHDR(man.hdris[hdriName]), null) : Promise.resolve(null);
  const bldP = man ? safe('building photo', loadBuildingPhoto(man, low ? 256 : 512, aniso), null) : Promise.resolve(null);
  const dressP = man && !light ? safe('dressing', loadDressingModels(man), []) : Promise.resolve([]);
  const data = await loadEnvData(ctx.dataBase);
  const { hf, lc } = data;
  lap('fetch+decode');

  ctx.progress('Building terrain', 0.14);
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
  const inClub = ctx.track.clubFootprint();
  const forest = await buildForest(
    { hf, lc, inClub, trees: data.trees, atlas, impostors, sunDirW: lighting.sunDirW, sunLight: lighting.sunLight },
    (f) => ctx.progress(treeLabel, 0.3 + 0.28 * f),
  );
  ctx.scene.add(forest.group);
  lap('forest');

  ctx.progress('Scattering ferns, moss and boulders', 0.59);
  await yieldFrame();
  const dressModels = await dressP;
  let dressing: Dressing | null = null;
  try { if (dressModels.length) dressing = new Dressing(dressModels, hf, lc, inClub); } catch (e) { console.warn('[env] dressing failed', e); }
  if (dressing) ctx.scene.add(dressing.group);
  lap('dressing');

  ctx.progress('Placing trackside buildings', 0.62);
  await yieldFrame();
  const buildings = new Buildings(data.buildings, hf, await bldP);
  ctx.scene.add(buildings.group);
  lap('buildings');
  let crowd: Crowd | null = null;
  try { if (buildings.stands.length) { crowd = new Crowd(buildings.stands, hf); ctx.scene.add(crowd.group); } } catch (e) { console.warn('[env] crowd failed', e); }
  lap('crowd');

  ctx.progress('Laying the country roads', 0.66);
  await yieldFrame();
  const roads = new Roads(data.roads, hf, lc, noise);
  ctx.scene.add(roads.group);
  lap('roads');

  const rain = new RainFx();
  ctx.scene.add(rain.mesh);
  let rainAmount = 0;
  /** after any change of light: drops take the haze's brightness so they are not lit in a dark sky */
  let weather = WEATHER[ctx.settings.weather] ?? WEATHER.clear;
  const relightRain = () => rain.set(rainAmount, lighting.fog.color, weather.wind);

  // ---- storm: lightning flashes the deck, the fill and the exposure; thunder rolls in after
  const lightning = new Lightning();
  ctx.scene.add(lightning.light, lightning.light.target);
  const thunder = new Thunder();
  lightning.onStrike = (d) => thunder.strike(d);
  let flashing = false;

  // ---- puddle reflections: one planar capture of the scenery (not the road, the car or the rain)
  const mirror = new RoadMirror();
  for (const o of [lighting.sky.mesh, lighting.sun, lighting.hemi, lightning.light, forest.group, buildings.group, terrain.group]) tagReflective(o);
  const TRACK_PROPS = new Set(['track-structure', 'track-concrete', 'track-armco', 'track-armco-post', 'track-catch-fence', 'track-metal', 'track-signs', 'track-verge', 'track-vegetation', 'track-lamps', 'dressing']);
  let tagClock = 0;
  const retag = () => ctx.scene.traverse((o) => { if (TRACK_PROPS.has(o.name)) tagReflective(o); });
  const track = ctx.track;
  let hint = -1;
  const mPoint = new THREE.Vector3(), mFrame = track.frameAt(0);

  // headlights: auto turns them on from dusk, in the rain and in thick fog
  let headMode: Settings['headlights'] = ctx.settings.headlights;
  const relight = () => {
    relightRain();
    const auto = lighting.darkness > 0.04 || weather.rain > 0 || weather.fog >= 4 ? 1 : 0;
    lightState.head = headMode === 'on' ? 1 : headMode === 'off' ? 0 : auto;
    // beams by day light little next to the sky
    lightState.beam = lightState.head * (0.06 + 0.94 * lighting.darkness);
    lightState.rig = lightState.head > 0 || lighting.darkness > 0;
  };

  // compile every material for the other night-rig state in the background, so the lights coming on at dusk
  // (or going off) mid-session never stall a frame on shader compiles
  let prewarm: 'todo' | 'busy' | 'done' = 'todo';
  const prewarmRig = (camera: THREE.Camera) => {
    prewarm = 'busy';
    const rig: THREE.Object3D[] = [];
    ctx.scene.traverse((o) => { if ((o as THREE.Light).isLight && RIG_LIGHTS.has(o.name)) rig.push(o); });
    const was = rig.map((o) => o.visible);
    for (const o of rig) o.visible = !lightState.rig;
    // empty instanced batches (dressing, verge plants) hide themselves; they still need the other state's program
    const empty: THREE.Object3D[] = [];
    ctx.scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && !o.visible && (o as THREE.InstancedMesh).count === 0) empty.push(o); });
    for (const o of empty) o.visible = true;
    crowd?.showAll(true);   // the crowd's meshes sit hidden by distance; its program compiles here, not mid-drive
    const done = ctx.renderer.compileAsync(ctx.scene, camera); // gathers lights and programs synchronously
    rig.forEach((o, i) => { o.visible = was[i]; });
    for (const o of empty) o.visible = false;
    done.catch(() => undefined).finally(() => { prewarm = 'done'; });
  };

  const applyWeather = (s: Settings) => {
    headMode = s.headlights;
    weather = WEATHER[s.weather] ?? WEATHER.clear;
    lighting.setWeather(weather);
    weatherUniforms.uWet.value = weather.wet;
    weatherUniforms.uPuddle.value = weather.puddle;
    rainAmount = weather.rain * (0.24 + 0.76 * s.particles) * (s.quality === 'low' ? 0.5 : 1);
    lightning.rate = weather.lightning;
    thunder.volume = s.volume * 0.9;
    const refl = s.quality === 'low' && s.reflections === 'high' ? 'low' : s.reflections;
    mirror.enabled = refl !== 'off' && weather.puddle > 0;
    mirror.every = refl === 'low' ? 2 : 1;
    if (refl === 'low') mirror.setSize(480, 270); else mirror.setSize(640, 360);
    mirror.invalidate();
    if (mirror.enabled) { retag(); tagClock = 0; }
  };
  applyWeather(ctx.settings);
  lighting.setTime(ctx.settings.timeOfDay);
  relight();

  const env: Environment & { stats: Record<string, unknown>; mirror: RoadMirror; lightning: Lightning; lighting: SunLighting } = {
    sun: lighting.sun,
    shelter: world=>rain.shelter(world),
    heightAt: (x, z) => hf.heightAt(x, z),
    applySettings(s: Settings) {
      const b = budget(s.quality);
      terrain.setBudget(b.terrainLodNear, b.treeDistance);
      forest.setDistance(b.treeDistance);
      forest.setMSAA(aaMode() === 'msaa', aaMode() === 'fxaa');
      const [range, lod0] = s.quality === 'high' ? [130, 32] : s.quality === 'medium' ? [100, 24] : [65, 14];
      dressing?.setRange(range, lod0, s.shadows && s.quality !== 'low');
      dressing?.setMSAA(aaMode() === 'msaa');
      crowd?.setDetail(s.quality === 'high' ? 1 : s.quality === 'medium' ? 0.8 : 0.6);
      lighting.setShadows(s.shadows, b.shadowMap, b.shadowRange);
      applyWeather(s);
      lighting.setTime(s.timeOfDay);
      relight();
    },
    setTime(hour: number) {
      lighting.setTime(hour);
      relight();
    },
    update(dt, camera, focus) {
      terrain.update(camera);
      forest.update(dt, camera);
      dressing?.update(dt, camera);
      crowd?.update(dt, camera, focus);
      lighting.update(dt, camera, focus);
      rain.update(dt, camera);
      lightning.update(dt, focus);
      if (prewarm === 'todo') { prewarm = 'busy'; setTimeout(() => prewarmRig(camera), 1500); } // after the first frames, with the car loaded
      if (lightning.level > 0 || flashing) { lighting.setFlash(lightning.level); flashing = lightning.level > 0; }
      if (mirror.enabled) {
        // the road plane under the focus (the car): surface point and normal from the track, not the body
        if ((tagClock -= dt) <= 0) { retag(); tagClock = 4; }
        const p = track.project(focus.x, focus.z, hint);
        hint = p.i;
        track.frameAt(p.s, mFrame);
        track.worldPoint(p.s, p.t, mPoint);
        // road within the reflection's fade distance (52 m from the camera): the capture draws only its rows
        let n = 0;
        for (let ds = -48; ds <= 56; ds += 4) {
          const s = track.wrap(p.s + ds), hw = track.halfWidth(s) + 2;
          for (const t of [-hw, 0, hw]) track.worldPoint(s, t, mirror.road[n++] ??= new THREE.Vector3());
        }
        mirror.road.length = n;
        mirror.capture(ctx.renderer, ctx.scene, camera, mPoint, mFrame.up);
      } else weatherUniforms.uMirrorOn.value = 0;
    },
    mirror, lightning, lighting,
    dispose() { lighting.dispose(); mirror.dispose(); thunder.dispose(); },
    stats: {
      assets: { manifest: !!man, groundPhoto: !!photo, hdri: !!hdr, forest: forest.mode, dressingModels: dressModels.length },
      trees: forest.instanceCount,
      dressing: dressing?.placements ?? 0,
      treeChunks: forest.chunks.length,
      terrainChunks: terrain.drawCalls,
      buildingTriangles: buildings.triangles,
      buildingMeshes: buildings.group.children.length,
      crowd: crowd?.triangleStats ?? null,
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
