import * as T from 'three';
import { mountLogger, wheelTurn } from '../kartDash';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { probeMaterials } from '../../gfx/Probe';
import { finishCar } from '../carFinish';
import { liveryReady } from '../livery/core';
import { batchWheels, driverLod } from '../grid';
import { rigControls } from '../paddock';
import type { Heat, Runner } from '../sim';
import { dressKart, shells } from '../kartKit';
import { lookOf, numberOf, teamPaint } from '../state';
import { sign } from './kit';

/** Sidewall colours by compound id: soft, hard, wet, medium, intermediate. */
export const rings = [0xe23a2e, 0xe9ebec, 0x2f7de0, 0xf2c230, 0x3aa856];
const finishes: Record<string, number> = { Gold: 0xffbf26, Carbon: 0x15191f, Glass: 0x112638, Ivory: 0xf4ecdb };

export async function cars(scene: T.Scene, h: Heat) {
  const base = (await new GLTFLoader().loadAsync('./career/class' + h.k + '.glb')).scene;
  // the detailed F1 body is only worth its triangles up close
  const light = h.k === 4 ? (await new GLTFLoader().loadAsync('./career/class4-lod.glb')).scene : null, coarse = new Map<T.BufferGeometry, T.BufferGeometry>();
  if (h.k) await liveryReady(h.k).catch(() => {});
  if (light) {
    const list = (o: T.Object3D) => { const out = new Map<string, T.Mesh>(); o.traverse((m) => { if (m instanceof T.Mesh && !/wheel/.test(m.name + m.parent?.name)) out.set((/^(flap_front|flap_rear|Chassis|Steering)/.exec(m.name) ?? /^(flap_front|flap_rear|Chassis|Steering)/.exec(m.parent!.name) ?? ['?'])[0] + (m.material as T.Material).name, m); }); return out; };
    const plain = list(light);
    for (const [key, m] of list(base)) { const less = plain.get(key); if (less) coarse.set(m.geometry, less.geometry); }
    finishCar(light, h.k, h.field[0].id, h.wet, numberOf(h.c, h.field[0].id), 1024);
  }
  const [simple, bodies] = h.k ? [] : await Promise.all([driverLod(base), shells(h.field.map(r => r.id >> 1))]);
  const blob = sign(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(0.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const shade = new T.Mesh(new T.PlaneGeometry(h.k ? 2.9 : 1.9, h.k ? 6.4 : 2.7), new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0.72 }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = 0.024; shade.renderOrder = 1;
  const slick = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81 });
  const column = { value: 0 }, brakes = h.field.map(() => ({ value: 0 }));
  const heads: T.Object3D[] = [], used = new Set<T.MeshStandardMaterial>();
  const models = h.field.map((r, n) => {
    const model = base.clone(), wheels: T.Object3D[] = [], flaps: T.Object3D[] = [], mine = r === h.you;
    model.traverse((o) => {
      if (o.name.startsWith('flap')) flaps.push(o);
      if (!h.k && o.name.startsWith('wheel_')) wheels.push(o);
      if (!(o instanceof T.Mesh)) return;
      if (!mine && simple) o.geometry = simple.get(o.geometry) ?? o.geometry;
      o.castShadow = o.receiveShadow = true;
      if (h.k && o.name.includes('wheel')) { wheels.push(o); o.material = slick; }
      const finish = finishes[o.material.name];
      if (finish) { o.material.color.set(finish); o.material.roughness = 0.38; }
      if (['Team', 'Mono1'].includes(o.material.name)) { o.material = o.material.clone(); o.material.color.set(teamPaint(h.k,r.id >> 1)); }
    });
    if (!h.k && mine) model.traverse((o) => { if (o instanceof T.Mesh) rigControls(o, column); });
    const number = numberOf(h.c, r.id);
    if (bodies) dressKart(model, bodies.get(r.id >> 1)!, r.id, { look: lookOf(h.c, r.id), number, fine: mine });
    if (bodies && mine) heads.push(model.getObjectByName("RaceHelmet")!);
    finishCar(model, h.k, r.id, h.wet, number, mine ? 2048 : 1024);
    if (mine) model.traverse((o) => {
      if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial && ['Team', 'Body', 'Casco', 'Fixed'].includes(o.material.name)) { probeMaterials.add(o.material); used.add(o.material); }
    });
    if (h.k) {
      const light = new T.Mesh(new T.BoxGeometry(0.1, 0.09, 0.03), new T.MeshBasicMaterial({ color: 0x300000 }));
      const [up, back] = [[0.36, 2.07], [0.3, 2], [0.29, 2.26], [0.465, 2.45]][h.k - 1];
      light.position.set(0, up, back); light.name = 'light';
      model.add(light);
    }
    model.add(shade.clone());
    model.rotation.order = 'YXZ';
    scene.add(model);
    const panels: { mesh: T.Mesh; near: T.BufferGeometry; far: T.BufferGeometry }[] = [];
    if (light && !mine) model.traverse((o) => { if (o instanceof T.Mesh && coarse.has(o.geometry)) panels.push({ mesh: o, near: o.geometry, far: coarse.get(o.geometry)! }); });
    return { model, wheels, panels, flaps, ring: new T.Color(h.k ? rings[r.tyre] : 0), driver: model.getObjectByName('Suit'), light: model.getObjectByName('light') as T.Mesh | undefined, sway: 0, brake: brakes[n] };
  });
  const logger = h.k ? undefined : mountLogger(models[h.field.indexOf(h.you)].model);
  let displaySteer=0;
  const sync = batchWheels(scene, models), ink = new T.Color();
  const radius = h.k === 4 ? 0.357 : h.k === 1 ? 0.307 : h.k === 3 ? 0.343 : 0.33;
  const pose = { p: new T.Vector3(), yaw: 0, pitch: 0 };
  /** where a car is this instant, between simulation steps */
  function where(r: Runner) {
    const s = r.s + r.v * h.lead, { p, a } = h.road.at(s, r.t + (r.lane ? 0 : r.vt * h.lead));
    return { p, a, s };
  }
  return {
    you: models[h.field.indexOf(h.you)].model, pose, heads, where,
    /** the closest rivals in view, for motion-aware anti-aliasing */
    near() {
      return models.filter((m, i) => h.field[i] !== h.you && m.model.visible).map((m) => m.model)
        .sort((a, b) => a.position.distanceToSquared(pose.p) - b.position.distanceToSquared(pose.p)).slice(0, 12);
    },
    update(dt: number, cam: T.Camera, reach: number, rpm=.24, input=h.steer) {
      displaySteer += ((h.clock<0 ? input : h.steer)-displaySteer)*(1-Math.exp(-dt*19));
      column.value = wheelTurn(displaySteer,h.you.v);
      if(logger){
        const lap=Math.max(1,Math.min(Math.ceil(h.target/h.road.L),Math.floor(h.you.s/h.road.L)+1));
        logger(h.clock<0?0:h.you.v,rpm,lap,h.you.s<0?0:h.clock-h.you.last,column.value);
      }
      const eye = h.road.path[h.road.index(h.you.s)];
      h.field.forEach((r, i) => {
        const m = models[i], mine = r === h.you, { p, a, s } = where(r);
        m.model.visible = (!r.done || r.parked || mine || (!h.online && !r.dnf && r.s < h.target + 420)) && p.distanceToSquared(eye) < reach * reach;
        if (!m.model.visible) return;
        if (m.panels.length) { const far = p.distanceToSquared(cam.position) > 45 * 45; for (const q of m.panels) q.mesh.geometry = far ? q.far : q.near; }
        const k = h.road.index(s), slope = Math.atan(h.road.sample(h.road.grade, s));
        const yaw = a + (mine ? h.heading : r.yaw);
        const kerb = Math.abs(r.t) > h.road.w && Math.abs(r.t) < h.road.w + 1 ? 1 : 0, rough = (kerb ? 0.014 : Math.abs(r.t) > h.road.w + 1 && !r.lane ? 0.02 : 0.002) * Math.min(1, r.v / 25);
        const bob = rough * Math.sin(s * (kerb ? 2.9 : 1.7) + r.id);
        const lateral = mine ? h.ay : h.road.lineCurve[k] * r.v * r.v;
        m.sway += (lateral - m.sway) * Math.min(1, dt * 7);
        m.model.position.set(p.x, p.y + 0.004 + Math.max(0, bob) + (kerb ? 0.02 : 0), p.z);
        const pitch = slope + (mine ? h.ax * 0.0011 : r.pedal * 0.006) + bob * 0.25;
        m.model.rotation.set(pitch, -Math.PI / 2 - yaw, m.sway * (h.k ? 0.0011 : 0.0016) + bob * 0.4);
        if (mine) { pose.p.copy(m.model.position); pose.yaw = yaw; pose.pitch = pitch; }
        const steer = mine ? (h.k?h.steer:displaySteer) : T.MathUtils.clamp(h.road.lineCurve[k] * 13 - r.yaw * 0.8, -1, 1);
        if (m.driver && !mine) m.driver.rotation.z = -steer * 0.046;
        for (const f of m.flaps) f.rotation.x = r.flap * (f.name.includes('rear') ? 0.56 : 0.34);
        if (m.light) (m.light.material as T.MeshBasicMaterial).color.setRGB(r.pedal < -0.1 ? 7 : h.wet || (r.soc < 0.2 && Math.sin(h.clock * 22) > 0) ? 4 : 0.12, 0.02, 0.02);
        if (h.k) m.ring.copy(ink.setHex(rings[r.tyre]));
        for (const o of m.wheels) {
          const front = o.name.includes('_F');
          if (front) { o.rotation.order = 'YXZ'; o.rotation.y = -steer * Math.min(0.44, 13 / (20 + r.v * r.v * 0.24)); }
          const stopped = front && ((mine && r.pedal < -0.6 && h.slide > 0.4) || (!mine && r.slip === 2));
          if (!stopped) o.rotation.x -= (r.v * dt) / (h.k ? radius : front ? 0.1275 : 0.14);
        }
      });
      sync(cam);
    },
    dispose() { for (const m of used) probeMaterials.delete(m); },
  };
}
