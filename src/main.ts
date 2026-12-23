import { publishLap } from './ui/standings';
import { Garage } from './club/Garage';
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
import { OnFoot } from './game/OnFoot';
import { RacingLine } from './game/RacingLine';
import { Ghost } from './game/Ghost';
import { Session } from './game/Session';
import { applyDriftSetup, applySetup, loadSetup, saveSetup } from './game/Setup';
import { loadProfile } from './game/Profile';
import { PitLane } from './world/PitLane';
import { PitStop } from './ui/PitStop';
import { pitSigns } from './world/PitSigns';
import { Radio } from './game/Radio';
import { Race, placeAcross } from './game/Race';
import { AiCars } from './game/AiCars';
import { savedTeam, playerEntry } from './game/Teams';
import { House } from './club/House';
import { Club } from './club/Club';
import { Hangar } from './gfx/Hangar';
import { DEFAULT_LIVERY, LIVERIES } from './car/livery';
import type { CarModel } from './car/Model';
import { modeById, type ModeId } from './game/modes';
import { WEATHER } from './gfx/Weather';
import { lightState } from './gfx/state';
import { circuitById, circuitDataBase, prefetchOtherCircuits, saveCircuit, selectedCircuit, useCircuitPalette, type CircuitId } from './world/circuits';
import type { Environment } from './world/env';
import type { TrackWorld } from './world/track';
import { freeUnused, gpuResources } from './world/dispose';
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
  const backup = {...settings};
  const light = new URLSearchParams(location.search).has('light') ||
    sessionStorage.getItem('apex.starting') === '1';
  sessionStorage.setItem('apex.starting','1');
  if (light) {
    settings.quality = 'low';
    settings.renderScale = Math.min(.7, settings.renderScale);
    settings.shadows = settings.bloom = false;
    settings.reflections = 'off';
  }
  // Camera and headlight hotkeys should not save temporary recovery settings.
  const rememberControls = () => saveSettings(light
    ? {...backup, camera: settings.camera, headlights: settings.headlights}
    : settings);
  let circuit = selectedCircuit();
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

  let track = await TrackData.load(dataBase);
  ui.setTrack(track);
  const ctx: WorldContext = { scene, renderer, camera, track, dataBase, settings, progress };

  // Everything the circuit puts in the scene. Switching circuit frees it and builds the next one in place
  // (switchCircuit); the renderer, its compiled programs, the car, PostFX, audio and the menus stay.
  let env!: Environment, trackWorld!: TrackWorld;
  const buildWorld = async () => {
    const before = new Set(scene.children);
    env = await buildEnvironment(ctx, light);
    ctx.terrainHeight = (x, z) => env.heightAt(x, z);
    trackWorld = await buildTrack(ctx);
    pitSigns(track,scene);
    const lane = new PitLane(track,scene);
    return { roots: new Set(scene.children.filter((o) => !before.has(o))), lane };
  };
  let world = await buildWorld();
  let building: House | undefined;
  const clubhouse = () => {
    if(!building){
      building=new House(scene,track);
      env.shelter(building.scene.matrixWorld);
    }
    return building;
  };
  const pits = new PitStop(world.lane);
  progress('Preparing the car', 0.9);
  const car = new PlayerCar(ctx, carChoice);
  await car.load();
  const post = new PostFX(renderer, scene, camera, settings);
  post.setMotionBody(car.object);
  car.compileTarget = () => post.sceneTarget;
  const input = new KeyboardInput();
  const foot = new OnFoot(ctx, trackWorld, input);
  const audio = new CarAudio(carChoice.spec);
  audio.setVolume(settings.volume);
  // best laps, ghosts and mode records are kept per car and circuit
  let records = recordKey(track.name, carChoice.id);
  const makeTimer = () => new LapTimer(track, records, time => {
    void publishLap(circuit.id, car.car.id, time, message => ui.toast(message));
  });
  let timer = makeTimer();
  let racingLine = new RacingLine(track);
  scene.add(racingLine.mesh);

  let START_S = track.length - 60; // grid slot just before the start line
  car.reset(START_S);
  // Let Three compile the visible menu view with normal frustum and LOD culling.
  progress('Opening the paddock', .97);
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  let state: State = 'menu';
  const setup = loadSetup();
  const profile = loadProfile();
  applySetup(car.vehicle, setup);
  car.vehicle.wetness = WEATHER[settings.weather].wet;
  let ghost = new Ghost(car.object, records);
  scene.add(ghost.object);
  const newSession = () => new Session(track, car.vehicle, car.object, ghost, profile, { setHour: (h) => env.setTime(h) }, records);
  let session = newSession();
  const radio = new Radio();
  const rivals = new AiCars(ctx);
  let race: Race | null = null;
  const front = new FrontEnd({ root, settings, setup, profile, bestLap: () => timer.state.best, circuit, car: carChoice });
  let menuScreen: Screen = 'play';
  let xpAtStart = profile.xp;
  if (sessionStorage.getItem('apex.pickTrack')) {
    sessionStorage.removeItem('apex.pickTrack');
    front.showMenu('play');
  } else front.showLobby();

  const applySettings = (s: Settings) => {
    Object.assign(settings, s);
    Object.assign(backup,settings);
    saveSettings(settings);
    renderer.shadowMap.enabled = settings.shadows;
    dyn.max = maxDpr(); dyn.step = 0; renderer.setPixelRatio(dynScale());
    camera.fov = settings.fov; camera.updateProjectionMatrix();
    env.applySettings(settings);
    session.refreshHour();
    trackWorld.applySettings?.(settings);
    car.applySettings(settings);
    car.vehicle.wetness = WEATHER[settings.weather].wet;
    race?.setWetness(car.vehicle.wetness);
    if (session.active && session.mode.rules.drift) applyDriftSetup(car.vehicle); // the settings' steering assist stays off in a drift run
    ui.setSettings(settings);
    audio.setVolume(settings.volume);
    post.applySettings(settings);
    post.setSize(window.innerWidth, window.innerHeight);
  };

  const drive = () => { state = 'driving'; input.enabled = true; front.hide(); ui.setHudVisible(true); audio.resume(); audio.setMuted(false); };
  const pause = () => { pits.hide(); radio.pause(); foot.unlock(); state = 'paused'; input.enabled = false; front.showPause(session.mode.title + ' · ' + (session.mode.variants.find((v) => v.id === session.variant)?.label ?? '')); audio.setMuted(true); };

  const returnToCar = () => {
    foot.leave();
    ui.setOnFoot(false);
  };

  let club:Club|undefined;

  let hangar: Hangar | undefined;
  let previousModel: CarModel | undefined, previousTeam='';
  function showLivery(id:string) {
    const model=car.exterior;
    if(previousModel===model && id===previousTeam)return;
    previousModel=model; previousTeam=id;
    const e=playerEntry(car.car,id);
    const base=car.car.model.livery ?? DEFAULT_LIVERY;
    model.repaint(e.paint,LIVERIES[e.team ? e.livery : base] ?? LIVERIES[DEFAULT_LIVERY],true);
  }
  showLivery(savedTeam(car.car.id));
  let undress: (() => void) | null = null;
  const dressForRace = () => {
    showLivery(front.raceSetup.team);
    const v=car.vehicle, damage=v.damageOn;
    undress=()=>{v.damageOn=damage;undress=null;};
  };

  const startSession = async (id: ModeId, variant: string, bay?:number) => {
    const m = modeById(id);
    if (!m.playable || swapping || state === 'loading') return;
    pits.stop();
    clubhouse();
    car.vehicle.garage=undefined;
    car.vehicle.tow = 0;
    radio.stop();
    race = null;
    rivals.hide();
    undress?.();
    ui.setRace(null);
    returnToCar();
    if (session.active) session.finish();
    env.setTime(settings.timeOfDay);
    car.applySettings(settings); // steering assist back, in case the last mode took it away
    const sessionSetup = id==='race' ? {...setup,compound:front.startTyre} : setup;
    if (id === 'race') {
      state = 'loading';
      front.hide();
      ui.setHudVisible(false);
      ui.gridBrief(car.car.name, [front.raceSetup.laps + (front.raceSetup.laps === 1 ? ' lap' : ' laps'),
        WEATHER[settings.weather].label, sessionSetup.compound + ' tyres'].join('   /   '));
      ui.setLoading('Preparing starting grid', 0.25);
      audio.resume();
      try {
        const skill = variant === 'pro' ? 0.98 : variant === 'sport' ? 0.82 : 0.65;
        dressForRace();
        race = new Race(track, car, { ...front.raceSetup, skill, compound: sessionSetup.compound });
        await rivals.load(race.drivers);
        ui.setLoading('Placing cars', 0.88);
        race.placeGrid(car.vehicle.wetness);
        const slot = race.playerSlot;
        car.reset(slot.s);
        placeAcross(car.vehicle, slot.s, slot.t);
        rivals.show(race.drivers);
        race.begin();
        ui.setRace(race);
      } catch (err) {
        console.error(err);
        toMenu();
        ui.toast('Could not load rivals. Retry Race.');
        return;
      } finally {
        ui.hideLoading();
      }
    } else {
      showLivery(savedTeam(car.car.id));
      if(bay!==undefined)car.vehicle.garage=new Garage(clubhouse(),bay);
      car.reset(bay===undefined?START_S:track.clubS,bay!==undefined);
    }
    timer.reset();
    xpAtStart = profile.xp;
    session.start(m, variant, sessionSetup, timer.state);
    ui.setSession(session);
    pits.start(race,session,car.vehicle,car.car,savedTeam(car.car.id),sessionSetup.compound,car.object);
    drive();
  };

  /** back to the menus: bank the session, put the car and the clock back the way the garage and settings have them */
  const toMenu = () => {

    if(club?.racing||club?.onCircuit)club.leave();
    pits.stop();
    radio.stop();
    car.vehicle.garage=undefined;
    car.vehicle.tow = 0;
    race = null;
    rivals.hide();
    undress?.();
    ui.setRace(null);
    returnToCar();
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
      case 'club': {
        if(swapping||state!=='menu')break;
        const house=clubhouse();
        club??=new Club(house,scene,circuit,profile,{
          view:(cam,dt,watch)=>{
            // One world camera, one depth buffer, including the entire garage exit.
            camera.position.copy(house.scene.localToWorld(cam.position.clone()));
            const basis=house.scene.quaternion;
            if(watch){
              const local=watch.clone().sub(camera.position).applyQuaternion(basis.clone().invert());
              if(local.z<0&&local.length()<100){
                const target=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(),local,new THREE.Vector3(0,1,0)));
                cam.quaternion.slerp(target,1-Math.exp(-dt*10));
              }
            }
            camera.quaternion.copy(basis).multiply(cam.quaternion);
            camera.fov=cam.fov;camera.updateProjectionMatrix();
            car.object.visible=false;racingLine.mesh.visible=false;
            env.update(dt,camera,camera.position);trackWorld.update(dt,camera,camera.position);
            post.taa.shutter=0;post.render(dt);
          },
          restore:()=>{
            car.object.visible=true;camera.fov=settings.fov;camera.updateProjectionMatrix();
            env.setTime(settings.timeOfDay);
          },
          launch:bay=>{
            void startSession('gt3','hotlap',bay);
            env.setTime(18.65);
            ui.toast('Garage open · WASD to drive · Hold S from standstill to reverse');
          },
          car:()=>car.car,volume:()=>settings.volume,best:()=>timer.state.best,
          menu:()=>front.showMenu('play'),exit:()=>front.showLobby(),
          pick:async id=>{await swapCar(id);showLivery(savedTeam(car.car.id))},
          race:()=>front.clubRace(),quit:toMenu,
          drive:slot=>{
            void startSession('gt3','hotlap');
            if(slot!==undefined){
              const s=START_S-7*Math.floor(slot/2);
              car.reset(s);placeAcross(car.vehicle,s,slot%2?2:-2);
            }
          }
        });
        front.hide();input.enabled=false;input.releaseAll();env.setTime(18.65);club.enter();break;
      }
      case 'start': startSession(e.mode, e.variant); break;
      case 'resume': if (state === 'paused') drive(); break;
      case 'restart': if(club?.racing){toMenu();break} if (session.mode) startSession(session.mode.id, session.variant,car.vehicle.garage?.bay); break;
      case 'quit': toMenu(); break;
      case 'settings': applySettings(e.settings); break;
      case 'setup':
        Object.assign(setup, e.setup); saveSetup(setup);
        if (!session.active) applySetup(car.vehicle, setup);
        break;
      case 'camera':
        settings.camera = e.mode; car.setCameraMode(e.mode); rememberControls();
        break;
      case 'screen': menuScreen = e.screen; break;
      case 'orbit': if(front.inHangar){hangar?.rotate(e.dx);break;} orbit.angle -= e.dx * 0.008; orbit.idle = 0; break;
      case 'circuit': void switchCircuit(e.id); break;
      case 'car': swapCar(e.id); break;
    }
  });

  /**
   * Another car from the menus, swapped in without a reload: the car's model and physics, the sound's
   * gearing, and everything kept per car and circuit (best lap, ghost, mode records). Picks made while a
   * swap is loading collapse into the last one. A ?car= override gives way to the pick, which is saved.
   */
  let swapping = false, wanted: CarId | null = null;
  let switching = false;
  const swapCar = async (id: CarId) => {
    wanted = id;
    if (swapping || switching) return;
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
        timer = makeTimer();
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

  /**
   * Another circuit without a page reload: the old world leaves the scene and the next one is built into it.
   * Geometry and textures only the old world drew with are freed before the build; its materials once the new
   * world has drawn a frame, so programs both circuits use are never recompiled. Objects that own window or
   * document listeners (car camera rig, pit stop, on-foot) are pointed at the new track instead of rebuilt.
   */
  const switchCircuit = async (id: CircuitId) => {
    const next = circuitById(id);
    if (!next || next.id === circuit.id || switching || swapping) return;
    saveCircuit(id);
    const reload = () => { sessionStorage.setItem('apex.pickTrack', '1'); location.replace(location.pathname + location.hash); };
    if (club?.racing) return;
    if (state !== 'menu') toMenu();
    // the club and its house belong to this circuit's paddock; the next visit builds them at the new one
    club?.dispose();
    club = undefined;
    switching = true;
    const t0 = performance.now();
    try {
      state = 'loading'; input.enabled = false;
      front.hide(); ui.setHudVisible(false);
      ui.setVenue(next);
      ui.setLoading(`Reading ${next.title}`, 0.02);
      pits.stop(); pits.hide(); radio.stop(); rivals.hide();
      await new Promise<void>((r) => requestAnimationFrame(() => r()));

      const old = [...world.roots];
      if (building) old.push(building.scene);
      scene.remove(...old);
      const freeMaterials = freeUnused(gpuResources(renderer, old), gpuResources(renderer, scene.children));
      env.dispose();
      building = undefined;

      circuit = next;
      useCircuitPalette(next);
      document.title = `Apex Circuit · ${next.short}`;
      const u = new URL(location.href);
      if (u.searchParams.has('track')) { u.searchParams.delete('track'); history.replaceState(history.state, '', u.href); }
      ctx.dataBase = circuitDataBase(next);
      track = await TrackData.load(ctx.dataBase);
      ctx.track = track;
      ctx.terrainHeight = undefined;
      ui.setTrack(track);
      world = await buildWorld();
      pits.lane = world.lane;

      ui.setLoading('Preparing the car', 0.9);
      car.retrack();
      applySetup(car.vehicle, setup);
      car.vehicle.wetness = WEATHER[settings.weather].wet;
      foot.setWorld(trackWorld);
      START_S = track.length - 60;
      attractS = START_S - 400;
      car.reset(START_S);
      records = recordKey(track.name, car.car.id);
      timer = makeTimer();
      scene.remove(racingLine.mesh);
      racingLine = new RacingLine(track);
      scene.add(racingLine.mesh);
      scene.remove(ghost.object);
      ghost = new Ghost(car.object, records);
      scene.add(ghost.object);
      session = newSession();
      env.setTime(settings.timeOfDay);
      post.probe.tag();
      front.setCircuit(circuit);

      ui.setLoading('Opening the paddock', 0.97);
      state = 'menu';
      frame();
      front.showMenu('play');
      ui.hideLoading();
      prefetchOtherCircuits(circuit.id);
      requestAnimationFrame(() => requestAnimationFrame(() => freeMaterials(gpuResources(renderer, scene.children))));
      console.info(`[circuit] ${next.id} built in place in ${Math.round(performance.now() - t0)} ms`);
    } catch (err) {
      console.error('[circuit] in-place switch failed, reloading', err);
      reload();
    } finally {
      switching = false;
    }
  };

  input.onAction((a) => {
    if (a === 'pause') {
      if (foot.locked) { foot.unlock(); return; }
      if (state === 'driving') pause();
      else if (state === 'paused') drive();
      return;
    }
    if (state !== 'driving') return;
    if (club?.racing && (a==='door'||a==='reset'))return;
    if (pits.locked && (a === 'door' || a === 'reset')) return;
    if (race && a === 'door') { ui.toast('Stay in the car during a race'); return; }
    if (race && !race.green && (a === 'reset' || a === 'hud')) return;
    if (a === 'door') {
      if (foot.active) {
        if (foot.near(car.object)) returnToCar();
        else ui.toast('Move within 3 m of the car');
      } else if (car.vehicle.vel.lengthSq() < (5 / 3.6) ** 2) {
        // Holding the brake normally selects reverse. Disarm it and leave auto-reverse for neutral.
        const v = car.vehicle;
        if (v.reverseByBrake) v.requestShift(1);
        v.stopArmed = false;
        v.brakeHold = 0;
        timer.invalidate('Got out');
        foot.enter(car.object, car.telemetry.s,car.vehicle.garage);
        ui.setOnFoot(true);
        ui.toast('Press F to get back in');
      } else ui.toast('Slow below 5 km/h to get out');
      return;
    }
    if (foot.active) {
      if (a === 'camera') foot.toggleView();
      else if (a === 'hud') ui.toggleHud();
      return;
    }
    if (a === 'camera') {
      const order = ['cockpit', 'bonnet', 'chase'] as const;
      settings.camera = order[(order.indexOf(settings.camera) + 1) % order.length];
      car.setCameraMode(settings.camera); rememberControls();
      ui.toast(settings.camera === 'cockpit' ? 'Cockpit' : settings.camera === 'bonnet' ? 'Bonnet' : 'Chase');
    } else if (a === 'reset') {
      if (race?.director.service || race?.classifiedIn) return;
      race?.director.resetPenalty();
      car.reset(car.telemetry.s); timer.invalidate('Reset');
    } else if (a === 'hud') {
      ui.toggleHud();
    } else if (a === 'lights') {
      settings.headlights = lightState.head > 0 ? 'off' : 'on';
      env.applySettings(settings); rememberControls();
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
  (window as unknown as { __redline: unknown }).__redline = { scene, renderer, camera, car, get track() { return track; }, get env() { return env; }, get trackWorld() { return trackWorld; }, get circuit() { return circuit; }, get race() { return race; }, get timer() { return timer; }, get racingLine() { return racingLine; }, get session() { return session; }, front, get ghost() { return ghost; }, setup, profile, settings, debug, post, ui, input, get house(){return building},get club(){return club}, get state() { return state; }, frame: () => frame() };

  // one whole frame; also reachable as __redline.frame() so work/bench-aa.js can drive frames itself
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.1);
    debug.fps = debug.fps * 0.95 + (1 / Math.max(dt, 1e-4)) * 0.05;
    if(club?.active){club.frame(dt);return}
    if (state === 'driving' && foot.active) {
      car.step(dt, foot.parked);
    } else if (state === 'driving') {
      const di = pits.filter(session.filter(input.poll(dt)));
      if (race) {
        // Keep steering decisions and contact resolution stable even on slow frames.
        const steps = Math.max(1, Math.ceil(dt * 60));
        for (let i = 0; i < steps && !race.view.finished; i++) {
          car.step(dt / steps, race.filter(di));
          race.step(dt / steps);
        }
        rivals.update(dt);
        ui.updateRace();
        radio.update(race, settings.volume);
      } else if(!club?.waiting)car.step(dt, di);
      if (session.mode.rules.lapTimer) timer.update(car.telemetry.s, dt, car.telemetry);
      session.update(dt, car.telemetry, timer.state);
      pits.update(dt);
      ui.updateSession(session);
      if (race?.view.finished) {
        session.finishRace(race);
        ui.setHudVisible(false);
      }
      if (session.result) {
        pits.hide();
        state = 'results'; input.enabled = false; audio.setMuted(true);
        front.showResults(session.result, xpAtStart);
      }
    }
    if (state === 'menu' || state === 'results') {
      car.step(dt, { throttle: 0, brake: 1, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false });
    }
    if (state === 'menu') {
      car.update(dt, false);
      if (front.inHangar) {
        showLivery(front.previewTeam);
        hangar ??= new Hangar(renderer);
        hangar.render(car.exterior,dt);
        return;
      }
      if (front.inLobby) {
        const p = car.object.position;
        _right.set(1,0,0).applyQuaternion(car.object.quaternion);
        camera.position.set(-4.6,1.52,-4.85).applyQuaternion(car.object.quaternion).add(p);
        _target.copy(p).addScaledVector(_right,1.55);
        _target.y += .62;
        camera.lookAt(_target);
      } else if (front.currentScreen === 'garage') garageCamera(dt); else attract(dt);
    } else if (foot.active) {
      car.update(dt, false);
      if (state === 'driving') foot.update(dt, car.object);
    } else {
      car.update(dt, true); // visuals + camera rig
    }
    if(!foot.active)car.vehicle.garage?.constrainCamera(car.object.position,camera);
    if(club?.racing||club?.onCircuit)club.raceFrame(car.object,timer.state.lap,timer.state.distance/track.length,dt);
    if (state === 'driving' && pits.left > 0) pits.lane.view(camera,car.vehicle);
    racingLine.mesh.visible = !foot.active && settings.racingLine && session.mode?.rules.racingLine !== false && (state === 'driving' || state === 'paused');
    racingLine.update(car.telemetry.s, car.telemetry.speed, car.vehicle.gripScale,
      car.vehicle.wetness, Math.min(...car.vehicle.tyreHealth));
    focus.copy(state === 'menu' || foot.active ? camera.position : car.telemetry.position);
    env.update(dt, camera, focus);
    trackWorld.update(dt, camera, focus);
    if (!foot.active && (state === 'driving' || state === 'paused' || state === 'results')) ui.updateHUD(car.telemetry, timer.state, dt);
    if (state === 'driving') audio.update(car.telemetry, dt);
    adaptResolution(dt); // before rendering: resizing clears the canvas, so a resize after the frame showed a blank one
    post.taa.shutter = state === 'driving' && !foot.active && settings.quality !== 'low'
      ? 0.46 * THREE.MathUtils.smoothstep(car.telemetry.speed, 13, 48) * Math.min(1, 1 / (60 * Math.max(dt,0.001))) : 0;
    post.render(dt);
  };
  frame();
  if (renderer.getContext().isContextLost()) throw new Error('Graphics memory exhausted');
  ui.hideLoading();
  prefetchOtherCircuits(circuit.id);
  sessionStorage.removeItem('apex.starting');
  let last = 0;
  renderer.setAnimationLoop(time => {
    if (document.hidden || switching) return;
    if (!club?.active && state !== 'driving' && time - last < 32) return;
    last = time;
    frame();
  });
}

(new URLSearchParams(location.search).has('career') ? import('./career').then(m=>m.career()) : main()).catch((err) => {
  console.error(err);
  const retry = document.createElement('a');
  const url = new URL(location.href);
  url.searchParams.set('light','1');
  retry.href = url.href;
  retry.textContent = 'Retry with lighter graphics';
  retry.style.cssText = 'position:fixed;inset:40% auto auto 50%;transform:translateX(-50%);z-index:99999;background:#caf43a;color:#111;padding:16px;font:600 18px sans-serif';
  document.body.appendChild(retry);
  const el = document.createElement('pre');
  el.className = 'fatal';
  el.textContent = 'Failed to start: ' + (err?.stack || err);
  document.body.appendChild(el);
});
