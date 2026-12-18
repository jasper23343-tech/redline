import * as THREE from 'three';
import './ui/styles.css';
import { loadSettings, saveSettings, budget, type Settings } from './core/settings';
import type { WorldContext } from './core/types';
import { TrackData } from './world/TrackData';
import { buildTrack } from './world/track';
import { buildEnvironment } from './world/env';
import { PostFX } from './gfx/Post';
import { PlayerCar, KeyboardInput, CarAudio } from './car';
import { UI } from './ui';
import { LapTimer } from './game/LapTimer';

/*
 * Integration layer (owned by the lead). Module contracts:
 *   buildEnvironment(ctx) -> Environment   (src/world/env)   terrain, forest, buildings, roads, sky, sun, fog
 *   buildTrack(ctx)       -> TrackWorld    (src/world/track) road, kerbs, verge, armco, bridges, signs, grass
 *   new PostFX(...)                        (src/gfx/Post.ts) composer: bloom, tonemap, grade, AA
 *   PlayerCar / KeyboardInput / CarAudio   (src/car)         physics, model, cockpit, camera rig, sound
 *   UI                                     (src/ui)          loading, menus, HUD, minimap, settings
 *   LapTimer                               (src/game)        lap / sector timing
 */

type State = 'loading' | 'menu' | 'driving' | 'paused';

async function main() {
  const settings: Settings = loadSettings();
  const dataBase = import.meta.env.BASE_URL + 'data/nordschleife/';

  const root = document.getElementById('app')!;
  const canvas = document.createElement('canvas');
  canvas.id = 'view';
  root.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in PostFX output pass
  renderer.shadowMap.enabled = settings.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const maxDpr = () => Math.min(window.devicePixelRatio, budget(settings.quality).maxPixelRatio) * settings.renderScale;
  renderer.setPixelRatio(maxDpr());
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(settings.fov, window.innerWidth / window.innerHeight, 0.05, 12000);
  scene.add(camera); // camera children (cockpit overlays) render

  const ui = new UI({ root, settings });
  const progress = (label: string, frac: number) => ui.setLoading(label, frac);
  progress('Reading the Nordschleife', 0.02);

  const track = await TrackData.load(dataBase);
  ui.setTrack(track);
  const ctx: WorldContext = { scene, renderer, camera, track, dataBase, settings, progress };

  const env = await buildEnvironment(ctx);
  ctx.terrainHeight = (x, z) => env.heightAt(x, z);
  const trackWorld = await buildTrack(ctx);
  progress('Preparing the car', 0.9);
  const car = new PlayerCar(ctx);
  await car.load();
  const post = new PostFX(renderer, scene, camera, settings);
  const input = new KeyboardInput();
  const audio = new CarAudio();
  audio.setVolume(settings.volume);
  const timer = new LapTimer(track);

  const START_S = track.length - 60; // grid slot just before the line on the T13 straight
  car.reset(START_S);
  progress('Warming up', 1);

  // compile shaders before the first visible frame
  renderer.compile(scene, camera);

  let state: State = 'menu';
  ui.hideLoading();
  ui.showMenu();

  const applySettings = (s: Settings) => {
    Object.assign(settings, s);
    saveSettings(settings);
    renderer.shadowMap.enabled = settings.shadows;
    dyn.max = maxDpr(); dyn.scale = dyn.max; renderer.setPixelRatio(dyn.scale);
    camera.fov = settings.fov; camera.updateProjectionMatrix();
    env.applySettings(settings);
    trackWorld.applySettings?.(settings);
    car.applySettings(settings);
    audio.setVolume(settings.volume);
    post.applySettings(settings);
    post.setSize(window.innerWidth, window.innerHeight);
  };

  ui.onEvent((e) => {
    switch (e.type) {
      case 'start':
        car.reset(START_S); timer.reset();
        state = 'driving'; input.enabled = true; ui.hideMenu(); ui.setHudVisible(true); audio.resume();
        break;
      case 'resume':
        state = 'driving'; input.enabled = true; ui.hidePause(); audio.setMuted(false);
        break;
      case 'restart':
        car.reset(START_S); timer.reset();
        state = 'driving'; input.enabled = true; ui.hidePause(); audio.setMuted(false);
        break;
      case 'quit':
        state = 'menu'; input.enabled = false; ui.hidePause(); ui.setHudVisible(false); ui.showMenu(); audio.setMuted(true);
        car.reset(START_S); timer.reset();
        break;
      case 'settings':
        applySettings(e.settings);
        break;
      case 'camera':
        settings.camera = e.mode; car.setCameraMode(e.mode); saveSettings(settings);
        break;
    }
  });

  input.onAction((a) => {
    if (a === 'pause') {
      if (state === 'driving') { state = 'paused'; input.enabled = false; ui.showPause(); audio.setMuted(true); }
      else if (state === 'paused') { state = 'driving'; input.enabled = true; ui.hidePause(); audio.setMuted(false); }
      return;
    }
    if (state !== 'driving') return;
    if (a === 'camera') {
      const order = ['cockpit', 'bonnet', 'chase'] as const;
      settings.camera = order[(order.indexOf(settings.camera) + 1) % order.length];
      car.setCameraMode(settings.camera); saveSettings(settings);
      ui.toast(settings.camera === 'cockpit' ? 'Cockpit' : settings.camera === 'bonnet' ? 'Bonnet' : 'Chase');
    } else if (a === 'reset') {
      car.reset(car.telemetry.s); timer.invalidate('Reset');
    } else if (a === 'hud') {
      ui.toggleHud();
    }
  });
  window.addEventListener('blur', () => {
    if (state === 'driving') { state = 'paused'; input.enabled = false; ui.showPause(); audio.setMuted(true); }
  });

  // ---- attract camera for the menu: glides along the racing line
  let attractS = START_S - 400;
  const attract = (dt: number) => {
    attractS = track.wrap(attractS + dt * 22);
    const p = track.worldPoint(attractS, track.racingLine(attractS) * 0.6);
    const q = track.worldPoint(attractS + 30, track.racingLine(attractS + 30) * 0.6);
    camera.position.set(p.x, p.y + 2.2, p.z);
    camera.lookAt(q.x, q.y + 1.2, q.z);
  };

  // ---- dynamic resolution: hold ~60 fps on the integrated GPU by trading pixel ratio
  const dyn = { scale: maxDpr(), max: maxDpr(), min: 0.6, acc: 0, frames: 0 };
  const adaptResolution = (dt: number) => {
    dyn.acc += dt; dyn.frames++;
    if (dyn.acc < 1.0) return;
    const fps = dyn.frames / dyn.acc; dyn.acc = 0; dyn.frames = 0;
    let next = dyn.scale;
    if (fps < 52) next = Math.max(dyn.min, dyn.scale * 0.88);
    else if (fps > 59 && dyn.scale < dyn.max) next = Math.min(dyn.max, dyn.scale * 1.06);
    if (Math.abs(next - dyn.scale) > 0.01) {
      dyn.scale = next; renderer.setPixelRatio(next); post.setSize(window.innerWidth, window.innerHeight);
    }
  };

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    post.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();
  const focus = new THREE.Vector3();
  const debug = { fps: 0 };
  (window as unknown as { __redline: unknown }).__redline = { scene, renderer, camera, car, track, env, timer, settings, debug, post, ui, input, get state() { return state; } };

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    debug.fps = debug.fps * 0.95 + (1 / Math.max(dt, 1e-4)) * 0.05;
    if (state === 'driving') {
      const di = input.poll(dt);
      car.step(dt, di);
      timer.update(car.telemetry.s, dt, car.telemetry);
    }
    if (state === 'menu') {
      car.step(dt, { throttle: 0, brake: 1, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false });
      car.update(dt, false);
      attract(dt);
    } else {
      car.update(dt, true); // visuals + camera rig
    }
    focus.copy(state === 'menu' ? camera.position : car.telemetry.position);
    env.update(dt, camera, focus);
    trackWorld.update(dt, camera, focus);
    if (state === 'driving' || state === 'paused') ui.updateHUD(car.telemetry, timer.state, dt);
    if (state === 'driving') audio.update(car.telemetry, dt);
    post.render(dt);
    adaptResolution(dt);
  });
}

main().catch((err) => {
  console.error(err);
  const el = document.createElement('pre');
  el.className = 'fatal';
  el.textContent = 'Failed to start: ' + (err?.stack || err);
  document.body.appendChild(el);
});
