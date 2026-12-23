// Turntable of the real career karts. Built with the same steps as scene/cars.ts.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as kit from '/src/career/kartKit.ts';
import { finishCar } from '/src/career/carFinish.ts';
import { rigControls, seatHelmet } from '/src/career/paddock.ts';
import * as dash from '/src/career/kartDash.ts';
import { teamPaint } from '/src/career/state.ts';
let r: T.WebGLRenderer, scene: T.Scene, cam: T.PerspectiveCamera, model: T.Object3D, angle = { value: 0 }, read: any;
export async function setup(w = 1200, h = 800) {
  document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#222';
  r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h); document.body.append(r.domElement);
  r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  scene = new T.Scene(); scene.background = new T.Color(0x8d9299);
  scene.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .55;
  const key = new T.DirectionalLight(0xfff6ea, 2.6); key.position.set(2.2, 4, -3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 9 }); key.shadow.normalBias = .01;
  const back = new T.DirectionalLight(0xdfe9ff, 1.2); back.position.set(-3, 3, 3);
  const floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.MeshStandardMaterial({ color: 0x77797d, roughness: .9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(key, back, floor); cam = new T.PerspectiveCamera(30, w / h, .02, 50);
}
export async function kart(team: number, extra: any = {}) {
  if (model) scene.remove(model);
  const base = (await new GLTFLoader().loadAsync('./career/class0.glb')).scene; seatHelmet(base);
  const bodies = await kit.shells([team]); model = base; angle = { value: 0 };
  model.traverse((o: any) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
    if (['Team', 'Body', 'Mono1', 'Casco2'].includes(o.material.name)) { o.material = o.material.clone(); o.material.color.set(teamPaint(0, team)); } });
  model.traverse((o: any) => { if (o.isMesh) rigControls(o, angle); });
  (kit.dressKart as any)(model, bodies.get(team)!, team * 2, extra); (finishCar as any)(model, 0, team * 2, false, extra.number);
  read = dash.mountLogger(model); scene.add(model);
  await document.fonts.load('italic 800 40px "Saira Variable"').catch(() => {});
}
export function shot(pos: number[], aim: number[], fov: number, turn = 0, near = .02) {
  angle.value = turn; read(22, .8, 2, 71.3, turn); model.traverse((o: any) => { if (o.name?.startsWith('wheel_F')) o.rotation.y = -turn * .6; });
  cam.position.set(pos[0], pos[1], pos[2]); cam.fov = fov; cam.near = near; cam.updateProjectionMatrix(); cam.lookAt(aim[0], aim[1], aim[2]); r.info.reset(); r.render(scene, cam);
  return { calls: r.info.render.calls, tri: r.info.render.triangles };
}
export const helm = (turn = 0) => { const e = dash.driverEye, h = model.getObjectByName('RaceHelmet')!; h.visible = false;
  const out = shot([0, e.height, e.distance], [0, e.height - 9.315 * Math.tan(e.pitch), -9], e.fov, turn, e.near); h.visible = true; return out; };
export const box = () => { const b: any = {}; model.updateMatrixWorld(true); model.traverse((o: any) => { if (!o.isMesh || !o.visible) return; const q = new T.Box3().setFromObject(o, true); b[o.parent.name + '/' + (o.name) + '/' + o.material.name] = [(o.geometry.index?.count ?? 0) / 3, ...q.min.toArray().map((x) => +x.toFixed(3)), '|', ...q.max.toArray().map((x) => +x.toFixed(3))].join(' '); }); return b; };
export const hide = (re: string, on = false) => model.traverse((o: any) => { if (o.isMesh && new RegExp(re).test(o.parent.name + '/' + o.name + '/' + o.material.name)) o.visible = on; });
export async function formula(tier: number, team: number, number: number) {
  if (model) scene.remove(model);
  model = (await new GLTFLoader().loadAsync('./career/class' + tier + '.glb')).scene; read = () => {};
  model.traverse((o: any) => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.name === 'Team') o.material.color.set(teamPaint(tier, team)); } });
  finishCar(model, tier, team * 2, false, number); scene.add(model);
}
