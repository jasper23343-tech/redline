import * as THREE from 'three';
import type { Updatable, WorldContext } from '../../core/types';
import { budget, type Settings } from '../../core/settings';
import { TrackModel } from './model';
import { createTrackTextures } from './textures';
import { createMaterials, kerbColours, roadLook } from './materials';
import { buildPitDressing, buildPitLaneGeometry } from './pit';
import { TrackLamps } from './lamps';
import { buildRoadGeometry } from './road';
import { buildKerbGeometry, buildVergeGeometry, computeVergeNormals } from './verge';
import { buildBarrierFences, buildPosts, buildRailGeometry, buildWallFences, buildWallGeometry } from './barriers';
import { buildRunoffGeometry, createRunoffMaterials } from './runoff';
import { buildPaintGeometry, createPaintTexture, paintUniforms } from './paint';
import { circuitOf } from '../circuits';
import { buildOverBridges, buildTrackBridges } from './bridges';
import { buildCatchFences, buildFurniture, GRAFFITI, placeGraffiti } from './furniture';
import { PartsRegistry } from './parts';
import { GrassField } from './grass';
import { VegetationField } from './veg';
import { makeMesh, yieldFrame } from './util';
import { loadTrackPhotos } from './photo';

export interface TrackWorld extends Updatable {
  groundHeight(s: number, t: number): number;
  object: THREE.Object3D;
  applySettings?(s: Settings): void;
}

/** distance (m, from the focus point to a chunk's bounding sphere) beyond which detail layers are hidden */
const DIST = { kerb: 1500, rail: 2400, posts: 380, props: 950 };

interface ChunkView {
  center: THREE.Vector3;
  radius: number;
  kerb: THREE.Object3D | null;
  rail: THREE.Object3D | null;
  wall: THREE.Object3D | null;
  posts: THREE.Object3D | null;
  props: THREE.Object3D[];
}

/**
 * Builds the Nordschleife surface and everything trackside, adds it to ctx.scene and returns the per-frame
 * updater. Every height comes from TrackData (surfaceHeight / worldPoint) so the physics surface is the
 * one on screen; the verge's outer ring sits on ctx.terrainHeight.
 */
/** the site root the data folder lives under (BASE_URL), e.g. './data/nordschleife/' -> './' */
function assetRoot(dataBase: string) {
  const m = /^(.*?)data\/[^/]+\/?$/.exec(dataBase);
  return m ? m[1] : import.meta.env.BASE_URL;
}

export async function buildTrack(ctx: WorldContext): Promise<TrackWorld> {
  const { track, renderer, scene } = ctx;
  const progress = (label: string, f: number) => ctx.progress(label, 0.7 + 0.18 * Math.min(1, Math.max(0, f)));
  progress('Mixing the asphalt', 0);
  // photo scans load (and decode off-thread) while the procedural fallbacks and the model are built
  const photosP = loadTrackPhotos(renderer, assetRoot(ctx.dataBase), ctx.settings.quality === 'low' ? 512 : 1024);
  await yieldFrame();

  const terrain = ctx.terrainHeight ?? null;
  const model = new TrackModel(track, terrain);
  model.paintedWalls = !!circuitOf(track.name).paintedWalls;
  const tex = createTrackTextures(renderer, GRAFFITI);
  progress('Loading surface scans', 0.08);
  const photos = await photosP;
  const mats = createMaterials(tex, track.length, photos);
  const circuit = circuitOf(track.name);
  [roadLook.uAsphaltGain.value, roadLook.uAsphaltSat.value] = circuit.asphalt ?? [1, 1];
  roadLook.uGrassTint.value.setRGB(...(circuit.grassTint ?? [1, 1, 1]), THREE.LinearSRGBColorSpace);
  mats.grass.color.copy(roadLook.uGrassTint.value);
  const [kA, kB] = circuit.kerb ?? [null, null];
  if (kA && kB) { kerbColours.uKerbA.value.set(kA); kerbColours.uKerbB.value.set(kB); }
  else {
    kerbColours.uKerbA.value.setRGB(0.48, 0.028, 0.032, THREE.LinearSRGBColorSpace);
    kerbColours.uKerbB.value.setRGB(0.73, 0.72, 0.68, THREE.LinearSRGBColorSpace);
  }
  // per-side cross-section (paved run-off, gravel traps, concrete walls); tracks without one build none of these.
  // With a paint map one overlay draws the whole run-off from the photo instead of the paved / gravel overlays
  const paintTex = track.paint ? createPaintTexture(track.paint) : null;
  const runMats = createRunoffMaterials(mats.uniforms, photos, paintTex ? paintUniforms(track.paint!, paintTex) : null,
    circuit.runoffColours);
  // verge plants / rocks (photo-scanned models) load while the ribbons are built; skipped while grass is off
  const vegMax = budget('high').grassDistance;
  const loadVeg = () => VegetationField.load(model, photos.assets, mats.uniforms, vegMax)
    .catch((e) => { console.warn('[track] verge models unavailable', e); return null; });
  let vegP = budget(ctx.settings.quality).grassDistance > 0 ? loadVeg() : null;
  placeGraffiti(model).forEach((d, i) => {
    mats.uniforms.uDecalRect.value[i].copy(d.rect);
    mats.uniforms.uDecalUv.value[i].copy(d.uv);
  });
  progress('Laying the circuit', 0.12);
  await yieldFrame();

  const root = new THREE.Group();
  root.name = 'track';
  const views: ChunkView[] = [];
  const chunkGroups: THREE.Group[] = [];
  const vergeNormals = computeVergeNormals(model);

  for (const c of model.chunks) {
    const g = new THREE.Group();
    g.name = 'track-chunk-' + c.index;
    root.add(g);
    chunkGroups.push(g);
    const view: ChunkView = { center: c.center, radius: c.radius, kerb: null, rail: null, wall: null, posts: null, props: [] };
    views.push(view);

    g.add(makeMesh(buildRoadGeometry(model, c), mats.road, { name: 'asphalt' }));
    const vg = buildVergeGeometry(model, c, vergeNormals);
    if (vg) g.add(makeMesh(vg, mats.verge, { name: 'verge' }));
    if (runMats.paint) {
      const pm = buildPaintGeometry(model, c, vergeNormals);
      if (pm) g.add(makeMesh(pm, runMats.paint, { name: 'runoff-paint' }));
    } else {
      const pg = buildRunoffGeometry(model, c, vergeNormals, 'paved');
      if (pg) g.add(makeMesh(pg, runMats.paved, { name: 'runoff-paved' }));
      const gg = buildRunoffGeometry(model, c, vergeNormals, 'gravel');
      if (gg) g.add(makeMesh(gg, runMats.gravel, { name: 'runoff-gravel' }));
    }
    const kg = buildKerbGeometry(model, c);
    if (kg) { view.kerb = makeMesh(kg, mats.kerb, { name: 'kerbs' }); g.add(view.kerb); }
    const rg = buildRailGeometry(model, c);
    if (rg) { view.rail = makeMesh(rg, mats.rail, { cast: true, name: 'armco' }); g.add(view.rail); }
    const wg = buildWallGeometry(model, c, 1), wp = buildWallGeometry(model, c, 2);
    if (wg && !wp) { view.wall = makeMesh(wg, runMats.wall, { cast: true, name: 'concrete-wall' }); g.add(view.wall); }
    else if (wp) {
      view.wall = new THREE.Group();
      view.wall.name = 'concrete-walls';
      if (wg) view.wall.add(makeMesh(wg, runMats.wall, { cast: true, name: 'concrete-wall' }));
      if (wp) view.wall.add(makeMesh(wp, runMats.wallPaint, { cast: true, name: 'painted-wall' }));
      g.add(view.wall);
    }
    const posts = buildPosts(model, c, mats.post);
    if (posts) { posts.name = 'armco-posts'; view.posts = posts; g.add(posts); }

    if (c.index % 6 === 5) {
      progress('Laying the circuit', 0.12 + 0.55 * (c.index / model.chunks.length));
      await yieldFrame();
    }
  }

  progress('Bridges, signs and marshal posts', 0.7);
  await yieldFrame();
  const parts = new PartsRegistry();
  buildTrackBridges(model, parts, terrain);
  buildOverBridges(model, parts, terrain);
  mats.signs.map = buildFurniture(renderer, model, parts);
  mats.signs.needsUpdate = true;
  buildCatchFences(model, parts);
  if (circuit.catchFence) buildBarrierFences(model, parts, circuit.catchFence);
  else buildWallFences(model, parts);
  buildPitDressing(model, parts);
  const pitGeo = buildPitLaneGeometry(model);
  if (pitGeo) chunkGroups[model.chunkIndexOf(0)].add(makeMesh(pitGeo, mats.road, { name: 'pit-lane' }));
  for (const [ci, p] of parts.entries()) {
    const g = chunkGroups[ci], view = views[ci];
    // bridges stay visible at any range (frustum-culled); small props only nearby
    if (!p.concrete.empty) g.add(makeMesh(p.concrete.toGeometry(), mats.concrete, { cast: true, name: 'concrete' }));
    const add = (b: { empty: boolean; toGeometry(): THREE.BufferGeometry }, m: THREE.Material, cast: boolean, name: string) => {
      if (b.empty) return;
      const mesh = makeMesh(b.toGeometry(), m, { cast, name });
      g.add(mesh); view.props.push(mesh);
    };
    add(p.structure, mats.structure, true, 'structures');
    add(p.metal, mats.metal, true, 'poles');
    add(p.signs, mats.signs, false, 'sign-faces');
    add(p.fence, mats.fence, false, 'catch-fence');
  }

  progress('Growing the verges', 0.9);
  await yieldFrame();
  const grass = new GrassField(model, mats.grass);
  root.add(grass.group);
  let veg = vegP ? await vegP : null;
  if (veg) root.add(veg.group);
  const applyGrass = (s: Settings) => {
    const d = budget(s.quality).grassDistance;
    mats.uniforms.uGrassDist.value = Math.max(1, d);
    grass.setDistance(d);
    veg?.setDistance(d);
    if (d > 0 && !veg && !vegP) {
      vegP = loadVeg();
      void vegP.then((v) => { if (!v) return; veg = v; root.add(v.group); v.setDistance(budget(currentQuality).grassDistance); });
    }
    currentQuality = s.quality;
  };
  let currentQuality = ctx.settings.quality;
  applyGrass(ctx.settings);

  const lamps = new TrackLamps(model);
  root.add(lamps.group);

  scene.add(root);
  progress('Track ready', 1);

  let time = 0;
  return {
    groundHeight: (s, t) => model.groundHeight(s, t),
    object: root,
    update(dt: number, camera: THREE.PerspectiveCamera, focus: THREE.Vector3) {
      time += dt;
      mats.uniforms.uTime.value = time;
      for (const v of views) {
        const d = focus.distanceTo(v.center) - v.radius;
        if (v.kerb) v.kerb.visible = d < DIST.kerb;
        if (v.rail) v.rail.visible = d < DIST.rail;
        if (v.wall) v.wall.visible = d < DIST.rail;
        if (v.posts) v.posts.visible = d < DIST.posts;
        for (const p of v.props) p.visible = d < DIST.props;
      }
      grass.update(focus);
      veg?.update(focus, camera);
      lamps.update(camera, focus);
    },
    applySettings(s: Settings) {
      applyGrass(s);
    },
  };
}
