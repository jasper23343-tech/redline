import { LIVERIES } from '../car/livery';
import { GT_ENTRIES, teamEntry } from './Teams';
import * as THREE from 'three';
import type { WorldContext } from '../core/types';
import type { CarId } from '../car/cars';
import { CarModel } from '../car/Model';
import { lightState } from '../gfx/state';
import type { AiDriver } from './AI';

/**
 * The AI cars' bodies: each car's exterior model (loaded once per car and kept), posed from its driver's
 * Vehicle every frame, with a contact shadow. No cockpit, no camera rig, no tyre effects and no lights:
 * a light added or removed changes every lit material's program, so their lamps are emissive only.
 */

interface Body {
  model: CarModel;
  object: THREE.Group;
  driver: AiDriver | null;
}

const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _cg = new THREE.Vector3();

export class AiCars {
  readonly group = new THREE.Group();
  private readonly bodies = new Map<CarId, Body>();
  private readonly shadows = new Map<string, Promise<THREE.Texture | null>>();

  constructor(private readonly ctx: WorldContext) {
    this.group.name = 'ai-cars';
    this.group.visible = false;
    ctx.scene.add(this.group);
  }

  /** loads the models the drivers need (once per car) and compiles their programs before they show */
  async load(drivers: AiDriver[]): Promise<void> {
    const base = import.meta.env.BASE_URL;
    const fresh: THREE.Object3D[] = [];
    await Promise.all(drivers.map(async (d) => {
      if (this.bodies.has(d.car.id)) return;
      const model = new CarModel(d.car.model);
      await model.load(base, this.ctx.settings.shadows);
      const team = GT_ENTRIES.find(t=>t.car===d.car.id);
      if (team) {
        const e = teamEntry(team,0);
        model.repaint(e.paint,LIVERIES[e.livery]);
      }
      const object = new THREE.Group();
      object.name = 'ai-' + d.car.id;
      object.matrixAutoUpdate = false;
      object.add(model.root);
      const shadow = await this.shadow(d.car.model.aoUrl, d.car.model.aoSize);
      if (shadow) object.add(shadow);
      this.bodies.set(d.car.id, { model, object, driver: null });
      this.group.add(object);
      fresh.push(object);
    }));
    if (fresh.length) {
      const was = this.group.visible;
      this.group.visible = true;
      for (const b of this.bodies.values()) b.object.visible = fresh.includes(b.object);
      await this.ctx.renderer.compileAsync(this.group, this.ctx.camera, this.ctx.scene);
      this.group.visible = was;
    }
    // the physics wheelbase comes from the model's wheel nodes, as for the player's car
    for (const d of drivers) {
      const m = this.bodies.get(d.car.id)!.model;
      if (m.wheelPos.length === 4) d.vehicle.layout(m.wheelPos);
    }
  }

  /** shows a body for each driver (and hides the rest) */
  show(drivers: AiDriver[]) {
    for (const b of this.bodies.values()) { b.driver = null; b.object.visible = false; }
    for (const d of drivers) {
      const b = this.bodies.get(d.car.id);
      if (b) { b.driver = d; b.object.visible = true; }
    }
    this.group.visible = drivers.length > 0;
    this.update(0);
  }

  hide() { this.show([]); }

  /** interpolated pose, wheels, brake and tail lamps */
  update(dt: number) {
    if (!this.group.visible) return;
    for (const b of this.bodies.values()) {
      const d = b.driver;
      if (!d) continue;
      const v = d.vehicle, a = v.alpha;
      _pos.copy(v.prev.pos).lerp(v.pos, a);
      _quat.copy(v.prev.quat).slerp(v.quat, a);
      _cg.copy(v.cg).applyQuaternion(_quat);
      b.object.position.copy(_pos.sub(_cg));
      b.object.quaternion.copy(_quat);
      b.object.updateMatrix();
      b.model.lights = lightState.head;
      b.model.update(v, d.brake, dt);
    }
  }

  /** a dark footprint under the car (the model's AO image turned into alpha), flat in car space */
  private async shadow(url: string | undefined, size: [number, number]): Promise<THREE.Mesh | null> {
    if (!url) return null;
    let tex = this.shadows.get(url);
    if (!tex) {
      tex = new THREE.ImageLoader().loadAsync(import.meta.env.BASE_URL + url).then((img) => {
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = c.getContext('2d');
        if (!g) return null;
        g.drawImage(img, 0, 0);
        const px = g.getImageData(0, 0, c.width, c.height);
        for (let i = 0; i < px.data.length; i += 4) {
          const a = 255 - px.data[i];
          px.data[i] = px.data[i + 1] = px.data[i + 2] = a;
          px.data[i + 3] = 255;
        }
        g.putImageData(px, 0, 0);
        return new THREE.CanvasTexture(c);
      }).catch(() => null);
      this.shadows.set(url, tex);
    }
    const alpha = await tex;
    if (!alpha) return null;
    const mat = new THREE.MeshBasicMaterial({
      color: 0x000000, alphaMap: alpha, transparent: true, opacity: 0.85, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    const geo = new THREE.PlaneGeometry(size[0], size[1]).rotateX(-Math.PI / 2).translate(0, 0.02, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'ai-contact-shadow';
    mesh.renderOrder = 1;
    return mesh;
  }
}
