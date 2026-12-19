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
import { FrontEnd, type Screen } from './ui/front';
import { LapTimer } from './game/LapTimer';
import { RacingLine } from './game/RacingLine';
import { Ghost } from './game/Ghost';
import { Session } from './game/Session';
import { applyDriftSetup, applySetup, loadSetup, saveSetup } from './game/Setup';
import { loadProfile } from './game/Profile';
import { modeById, type ModeId } from './game/modes';
import { WEATHER } from './gfx/Weather';
import { lightState } from './gfx/state';
import { circuitDataBase, saveCircuit, selectedCircuit } from './world/circuits';
import { carById, recordKey, saveCar, selectedCar, type CarId } from './car/cars';

/*
 * Integration layer (owned by the lead). Module contracts:
 *   buildEnvironment(ctx) -> Environment   (src/world/env)   terrain, forest, buildings, roads, sky, sun, fog
 *   buildTrack(ctx)       -> TrackWorld    (src/world/track) road, kerbs, verge, armco, bridges, signs, grass
 *   new PostFX(...)                        (src/gfx/Post.ts) composer: bloom, tonemap, grade, AA
 *   PlayerCar / KeyboardInput / CarAudio   (src/car)         physics, model, cockpit, camera rig, sound
 *   UI / FrontEnd                          (src/ui)          loading + HUD + minimap / menus, garage, pause, results
 *   LapTimer, Session, Ghost, Setup        (src/game)        lap timing, mode rules and scoring, best-lap ghost, car setup
 */

type State = 'loading' | 'menu' | 'driving' | 'paused' | 'results';

async function main() {
  const settings: Settings = loadSettings();
  const circuit = selectedCircuit();
  const carChoice = selectedCar();
  const dataBase = circuitDataBase(circuit);
  document.title = `Apex Circuit · ${circuit.short}`;

  const root = document.getElementById('app')!;
  const canvas = document.createElement('canvas');
  canvas.id = 'view';
  root.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.setClearColor(0x0b0d10, 1);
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
  progress(`Reading ${circuit.title}`, 0.02);

  const track = await TrackData.load(dataBase);
  ui.setTrack(track);
  const ctx: WorldContext = { scene, renderer, camera, track, dataBase, settings, progress };

  const env = await buildEnvironment(ctx);
  ctx.terrainHeight = (x, z) => env.heightAt(x, z);
  const trackWorld = await buildTrack(ctx);
  progress('Preparing the car', 0.9);
  const car = new PlayerCar(ctx, carChoice);
  await car.load();
  const post = new PostFX(renderer, scene, camera, settings);
  post.setMotionBody(car.object);
  car.compileTarget = () => post.sceneTarget;
  const input = new KeyboardInput();
  const audio = new CarAudio(carChoice.spec);
  audio.setVolume(settings.volume);
  // best laps, ghosts and mode records are kept per car and circuit
  let records = recordKey(track.name, carChoice.id);
  let timer = new LapTimer(track, records);
  const racingLine = new RacingLine(track);
  scene.add(racingLine.mesh);

  const START_S = track.length - 60; // grid slot just before the start line
  car.reset(START_S);
  progress('Warming up', 1);

  // compile every shader before the first visible frame, including the ones for objects that only appear
  // later (LOD swaps, roadside plants refilled as you drive) and the shadow-pass variants; otherwise each
  // first appearance stalls a frame for a shader compile
  await warmShaders();

  let state: State = 'menu';
  ui.hideLoading();

  async function warmShaders() {
    const restore: Array<() => void> = [];
    scene.traverse((o) => {
      if (!o.visible) { o.visible = true; restore.push(() => { o.visible = false; }); }
      const m = o as THREE.InstancedMesh;
      if (m.isInstancedMesh && m.count === 0 && m.instanceMatrix.count > 0) { m.count = 1; restore.push(() => { m.count = 0; }); }
      if (o.frustumCulled) { o.frustumCulled = false; restore.push(() => { o.frustumCulled = true; }); }
    });
    try {
      await renderer.compileAsync(scene, camera);
      post.render(0); // one real frame also builds the shadow-pass and post variants
    } finally {
      for (const r of restore) r();
    }
  }
  const setup = loadSetup();
  const profile = loadProfile();
  applySetup(car.vehicle, setup);
  car.vehicle.wetness = WEATHER[settings.weather].wet;
  let ghost = new Ghost(car.object, records);
  scene.add(ghost.object);
  const newSession = () => new Session(track, car.vehicle, car.object, ghost, profile, { setHour: (h) => env.setTime(h) }, records);
  let session = newSession();
  const front = new FrontEnd({ root, settings, setup, profile, bestLap: () => timer.state.best, circuit, car: carChoice });
  let menuScreen: Screen = 'play';
  let xpAtStart = profile.xp;
  front.showMenu();

  const applySettings = (s: Settings) => {
    Object.assign(settings, s);
    saveSettings(settings);
    renderer.shadowMap.enabled = settings.shadows;
    dyn.max = maxDpr(); dyn.step = 0; renderer.setPixelRatio(dynScale());
    camera.fov = settings.fov; camera.updateProjectionMatrix();
    env.applySettings(settings);
    session.refreshHour();
    trackWorld.applySettings?.(settings);
    car.applySettings(settings);
    car.vehicle.wetness = WEATHER[settings.weather].wet;
    if (session.active && session.mode.rules.drift) applyDriftSetup(car.vehicle); // the settings' steering assist stays off in a drift run
    ui.setSettings(settings);
    audio.setVolume(settings.volume);
    post.applySettings(settings);
    post.setSize(window.innerWidth, window.innerHeight);
  };

  const drive = () => { state = 'driving'; input.enabled = true; front.hide(); ui.setHudVisible(true); audio.resume(); audio.setMuted(false); };
  const pause = () => { state = 'paused'; input.enabled = false; front.showPause(session.mode.title + ' · ' + (session.mode.variants.find((v) => v.id === session.variant)?.label ?? '')); audio.setMuted(true); };

  const startSession = (id: ModeId, variant: string) => {
    const m = modeById(id);
    if (!m.playable) return;
    if (session.active) session.finish();
    env.setTime(settings.timeOfDay);
    car.applySettings(settings); // steering assist back, in case the last mode took it away
    car.reset(START_S); timer.reset();
    xpAtStart = profile.xp;
    session.start(m, variant, setup, timer.state);
    ui.setSession(session);
    drive();
  };

  /** back to the menus: bank the session, put the car and the clock back the way the garage and settings have them */
  const toMenu = () => {
    if (session.active) session.finish();
    env.setTime(settings.timeOfDay);
    applySetup(car.vehicle, setup);
    car.applySettings(settings);
    ghost.object.visible = false;
    ui.setSession(null);
    state = 'menu'; input.enabled = false; ui.setHudVisible(false); audio.setMuted(true);
    car.reset(START_S); timer.reset();
    front.showMenu(menuScreen === 'garage' ? 'garage' : 'play');
  };

  front.onEvent((e) => {
    switch (e.type) {
      case 'start': startSession(e.mode, e.variant); break;
      case 'resume': if (state === 'paused') drive(); break;
      case 'restart': if (session.mode) startSession(session.mode.id, session.variant); break;
      case 'quit': toMenu(); break;
      case 'settings': applySettings(e.settings); break;
      case 'setup':
        Object.assign(setup, e.setup); saveSetup(setup);
        if (!session.active) applySetup(car.vehicle, setup);
        break;
      case 'camera':
        settings.camera = e.mode; car.setCameraMode(e.mode); saveSettings(settings);
        break;
      case 'screen': menuScreen = e.screen; break;
      case 'orbit': orbit.angle -= e.dx * 0.008; orbit.idle = 0; break;
      case 'circuit': {
        // a new circuit is a new world: save the pick and load it fresh (drops any ?track= override)
        saveCircuit(e.id);
        location.replace(location.pathname + location.hash);
        break;
      }
      case 'car': swapCar(e.id); break;
    }
  });

  /**
   * Another car from the menus, swapped in without a reload: the car's model and physics, the sound's
   * gearing, and everything kept per car and circuit (best lap, ghost, mode records). Picks made while a
   * swap is loading collapse into the last one. A ?car= override gives way to the pick, which is saved.
   */
  let swapping = false, wanted: CarId | null = null;
  const swapCar = async (id: CarId) => {
    wanted = id;
    if (swapping) return;
    swapping = true;
    try {
      while (wanted && wanted !== car.car.id) {
        const next = carById(wanted);
        if (!next) break;
        if (state !== 'menu') toMenu(); // a pick from the pause menu ends the session first
        front.setCarLoading(next.id);
        await car.swap(next);
        audio.spec = next.spec;
        records = recordKey(track.name, next.id);
        timer = new LapTimer(track, records);
        scene.remove(ghost.object);
        ghost = new Ghost(car.object, records);
        scene.add(ghost.object);
        session = newSession();
        applySetup(car.vehicle, setup);
        car.vehicle.wetness = WEATHER[settings.weather].wet;
        car.reset(START_S);
        saveCar(next.id);
        const u = new URL(location.href);
        if (u.searchParams.has('car')) { u.searchParams.delete('car'); history.replaceState(history.state, '', u.href); }
      }
    } catch (err) {
      console.error('[car] swap failed', err);
    } finally {
      swapping = false;
      wanted = null;
      front.setCar(car.car);
    }
  };

  input.onAction((a) => {
    if (a === 'pause') {
      if (state === 'driving') pause();
      else if (state === 'paused') drive();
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
    } else if (a === 'lights') {
      settings.headlights = lightState.head > 0 ? 'off' : 'on';
      env.applySettings(settings); saveSettings(settings);
      ui.toast(settings.headlights === 'on' ? 'Lights on' : 'Lights off');
    }
  });
  window.addEventListener('blur', () => { if (state === 'driving') pause(); });

  // ---- garage camera: circles the car parked on the grid, framed left of the setup panel; drag to turn it
  const orbit = { angle: 0.75, idle: 10 };
  const _target = new THREE.Vector3(), _right = new THREE.Vector3();
  const garageCamera = (dt: number) => {
    orbit.idle += dt;
    if (orbit.idle > 3) orbit.angle += dt * 0.12;
    const p = car.object.position, R = 6.2;
    camera.position.set(p.x + Math.sin(orbit.angle) * R, p.y + 1.55, p.z + Math.cos(orbit.angle) * R);
    _target.set(p.x, p.y + 0.55, p.z);
    _right.set(Math.cos(orbit.angle), 0, -Math.sin(orbit.angle));
    camera.lookAt(_target.addScaledVector(_right, 1.4));
  };

  // ---- attract camera for the menu: glides along the racing line
  let attractS = START_S - 400;
  const attract = (dt: number) => {
    attractS = track.wrap(attractS + dt * 22);
    const p = track.worldPoint(attractS, track.racingLine(attractS) * 0.6);
    const q = track.worldPoint(attractS + 30, track.racingLine(attractS + 30) * 0.6);
    camera.position.set(p.x, p.y + 2.2, p.z);
    camera.lookAt(q.x, q.y + 1.2, q.z);
  };

  // ---- dynamic resolution: a few fixed steps with hysteresis. Each change reallocates the HDR buffers and
  // drops the TAA history, so it must be rare: drop a step after 2 slow seconds, climb back after 5 fast ones, and ignore time spent
  // hidden or in one-off hitches (a throttled background tab used to drag it to the minimum).
  const DYN_STEPS = [1, 0.87, 0.75, 0.66];
  const dyn = { step: 0, max: maxDpr(), acc: 0, frames: 0, slow: 0, fast: 0 };
  const dynScale = () => dyn.max * DYN_STEPS[dyn.step];
  const adaptResolution = (dt: number) => {
    if (document.hidden || dt > 0.25 || state !== 'driving') { dyn.acc = 0; dyn.frames = 0; return; }
    dyn.acc += dt; dyn.frames++;
    if (dyn.acc < 1.0) return;
    const fps = dyn.frames / dyn.acc; dyn.acc = 0; dyn.frames = 0;
    if (fps < 50) { dyn.slow++; dyn.fast = 0; } else if (fps > 58) { dyn.fast++; dyn.slow = 0; } else { dyn.slow = 0; dyn.fast = 0; }
    let next = dyn.step;
    if (dyn.slow >= 2 && dyn.step < DYN_STEPS.length - 1) next++;
    else if (dyn.fast >= 5 && dyn.step > 0) next--;
    if (next !== dyn.step) {
      dyn.step = next; dyn.slow = 0; dyn.fast = 0;
      renderer.setPixelRatio(dynScale()); post.setSize(window.innerWidth, window.innerHeight);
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
  (window as unknown as { __redline: unknown }).__redline = { scene, renderer, camera, car, track, env, trackWorld, get timer() { return timer; }, racingLine, get session() { return session; }, front, get ghost() { return ghost; }, setup, profile, settings, debug, post, ui, input, get state() { return state; }, frame: () => frame() };

  // one whole frame; also reachable as __redline.frame() so work/bench-aa.js can drive frames itself
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.1);
    debug.fps = debug.fps * 0.95 + (1 / Math.max(dt, 1e-4)) * 0.05;
    if (state === 'driving') {
      const di = session.filter(input.poll(dt));
      car.step(dt, di);
      if (session.mode.rules.lapTimer) timer.update(car.telemetry.s, dt, car.telemetry);
      session.update(dt, car.telemetry, timer.state);
      ui.updateSession(session);
      if (session.result) {
        state = 'results'; input.enabled = false; audio.setMuted(true);
        front.showResults(session.result, xpAtStart);
      }
    }
    if (state === 'menu' || state === 'results') {
      car.step(dt, { throttle: 0, brake: 1, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false });
    }
    if (state === 'menu') {
      car.update(dt, false);
      if (front.currentScreen === 'garage') garageCamera(dt); else attract(dt);
    } else {
      car.update(dt, true); // visuals + camera rig
    }
    racingLine.mesh.visible = settings.racingLine && session.mode?.rules.racingLine !== false && (state === 'driving' || state === 'paused');
    racingLine.update(car.telemetry.s, car.telemetry.speed);
    focus.copy(state === 'menu' ? camera.position : car.telemetry.position);
    env.update(dt, camera, focus);
    trackWorld.update(dt, camera, focus);
    if (state === 'driving' || state === 'paused' || state === 'results') ui.updateHUD(car.telemetry, timer.state, dt);
    if (state === 'driving') audio.update(car.telemetry, dt);
    adaptResolution(dt); // before rendering: resizing clears the canvas, so a resize after the frame showed a blank one
    post.render(dt);
  };
  renderer.setAnimationLoop(frame);
}

main().catch((err) => {
  console.error(err);
  const el = document.createElement('pre');
  el.className = 'fatal';
  el.textContent = 'Failed to start: ' + (err?.stack || err);
  document.body.appendChild(el);
});
