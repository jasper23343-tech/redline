import * as THREE from 'three';
import type { CameraMode, DriverInput, WorldContext } from '../core/types';
import type { Settings } from '../core/settings';
import { FERRARI_PLACEHOLDER, GT3_SPEC, type ModelConfig } from './config';
import { Vehicle, type CarTelemetryEx } from './Vehicle';
import { CarModel } from './Model';
import { Cockpit } from './Cockpit';
import { CameraRig, type LookState } from './CameraRig';
import { setMaxAnisotropy } from './materials';
import { projectTrack, type Projection } from './project';

export { KeyboardInput } from './Input';
export type { CarAction } from './Input';
export { CarAudio } from './Audio';
export type { CarTelemetryEx } from './Vehicle';

const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _cg = new THREE.Vector3();
const _n = new THREE.Vector3();
const _r = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _mi = new THREE.Matrix4();
const _proj: Projection = { s: 0, t: 0, i: -1 };
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();

/**
 * The player's car: 480 Hz vehicle physics, the exterior model, the procedural GT3 cockpit,
 * the camera rig and the ground contact shadow. `object` is posed at the car-space origin
 * (on the ground under the car) every update, interpolated between physics substeps.
 */
export class PlayerCar {
  readonly object = new THREE.Group();
  readonly vehicle: Vehicle;
  private readonly model: CarModel;
  private cockpit: Cockpit | null = null;
  private readonly rig: CameraRig;
  private readonly cfg: ModelConfig = FERRARI_PLACEHOLDER;
  private readonly look: LookState = { back: false, left: false, right: false };
  private shadow: THREE.Mesh | null = null;
  private shadowHint = -1;
  private ownedCamera = false;
  private brake = 0;

  constructor(private readonly ctx: WorldContext) {
    this.vehicle = new Vehicle(GT3_SPEC, ctx.track, this.cfg.hull);
    this.model = new CarModel(this.cfg);
    this.rig = new CameraRig(ctx.camera, ctx.track, this.cfg.eye, this.cfg.bonnetEye);
    this.object.name = 'player-car';
    this.object.add(this.model.root);
    this.applySettings(ctx.settings);
  }

  get telemetry(): CarTelemetryEx { return this.vehicle.telemetry; }

  async load(): Promise<void> {
    const ctx = this.ctx;
    setMaxAnisotropy(ctx.renderer.capabilities.getMaxAnisotropy());
    const base = import.meta.env.BASE_URL;
    const shadows = ctx.settings.shadows;
    await this.model.load(base, shadows);
    // the physics wheelbase comes from the model's wheel nodes
    if (this.model.wheelPos.length === 4) this.vehicle.layout(this.model.wheelPos);
    this.cockpit = new Cockpit(this.cfg, { paint: this.model.paint }, shadows);
    this.cockpit.units = ctx.settings.units;
    this.object.add(this.cockpit.group);
    await this.loadShadow(base);
    ctx.scene.add(this.object);
    this.reset(this.vehicle.telemetry.s);
  }

  reset(s: number) {
    this.vehicle.reset(s);
    this.rig.snap();
    this.pose();
  }

  step(dt: number, input: DriverInput) {
    this.look.back = input.lookBack;
    this.look.left = input.lookLeft;
    this.look.right = input.lookRight;
    this.brake = input.brake;
    this.vehicle.step(dt, input);
  }

  update(dt: number, ownsCamera: boolean) {
    this.pose();
    const t = this.vehicle.telemetry;
    this.model.update(this.vehicle, Math.max(this.brake, t.brake), dt);
    if (this.cockpit) this.cockpit.update(t, dt);
    if (ownsCamera) {
      if (!this.ownedCamera) this.rig.snap();
      this.rig.update(dt, _pos, _quat, t, this.look, this.vehicle.vel);
      this.cockpit?.setInterior(this.rig.inside && !this.look.back);
    } else {
      this.cockpit?.setInterior(false);
    }
    this.ownedCamera = ownsCamera;
    this.updateShadow();
  }

  setCameraMode(m: CameraMode) {
    this.rig.setMode(m);
  }

  applySettings(s: Settings) {
    this.vehicle.assists = { transmission: s.transmission, abs: s.abs, tc: s.tc, steeringAssist: s.steeringAssist };
    this.rig.fov = s.fov;
    this.rig.setMode(s.camera);
    if (this.cockpit) this.cockpit.units = s.units;
  }

  /** interpolated body pose -> object transform (car-space origin = CG minus its offset) */
  private pose() {
    const v = this.vehicle;
    const a = v.alpha;
    _pos.copy(v.prev.pos).lerp(v.pos, a);
    _quat.copy(v.prev.quat).slerp(v.quat, a);
    _cg.copy(v.cg).applyQuaternion(_quat);
    _pos.sub(_cg);
    this.object.position.copy(_pos);
    this.object.quaternion.copy(_quat);
    this.object.updateMatrix();
    this.object.updateMatrixWorld(true);
  }

  // ------------------------------------------------------------------ contact shadow

  private async loadShadow(base: string) {
    const cfg = this.cfg;
    if (!cfg.aoUrl) return;
    let alpha: THREE.Texture | null = null;
    try {
      const img = await new THREE.ImageLoader().loadAsync(base + cfg.aoUrl);
      // the AO image is white with a dark footprint: turn darkness into alpha
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      if (g) {
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height);
        for (let i = 0; i < d.data.length; i += 4) {
          const a = 255 - d.data[i];
          d.data[i] = d.data[i + 1] = d.data[i + 2] = a;
          d.data[i + 3] = 255;
        }
        g.putImageData(d, 0, 0);
        alpha = new THREE.CanvasTexture(c);
      }
    } catch {
      alpha = null;
    }
    if (!alpha) return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0x000000, alphaMap: alpha, transparent: true, opacity: 0.92, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    const geo = new THREE.PlaneGeometry(cfg.aoSize[0], cfg.aoSize[1]);
    geo.rotateX(-Math.PI / 2);
    this.shadow = new THREE.Mesh(geo, mat);
    this.shadow.name = 'car-contact-shadow';
    this.shadow.matrixAutoUpdate = false;
    this.shadow.renderOrder = 1;
    this.object.add(this.shadow);
  }

  /** the shadow quad lies on the road under the car (not on the body), fading with height */
  private updateShadow() {
    const sh = this.shadow;
    if (!sh) return;
    const tr = this.ctx.track;
    const p = projectTrack(tr, _pos.x, _pos.z, this.shadowHint, _proj);
    this.shadowHint = p.i;
    const h = tr.surfaceHeight(p.s, p.t);
    // ground normal from the analytic surface
    const e = 0.6;
    const hx = tr.surfaceHeight(p.s, p.t + e) - tr.surfaceHeight(p.s, p.t - e);
    const hs = tr.surfaceHeight(p.s + e, p.t) - tr.surfaceHeight(p.s - e, p.t);
    tr.rightAt(p.s, _r);
    const tx = _r.z, tz = -_r.x;
    _n.set(-(hs * tx + hx * _r.x) / (2 * e), 1, -(hs * tz + hx * _r.z) / (2 * e)).normalize();
    // car heading projected on the ground plane
    const fwd = _fwd.set(0, 0, -1).applyQuaternion(_quat);
    fwd.addScaledVector(_n, -fwd.dot(_n)).normalize();
    _right.crossVectors(fwd, _n).normalize();
    _m.makeBasis(_right, _n, fwd.negate());
    _m.setPosition(_pos.x, h + 0.015, _pos.z);
    const height = Math.max(0, _pos.y - h);
    (sh.material as THREE.MeshBasicMaterial).opacity = 0.92 * Math.max(0, 1 - height / 1.2);
    _mi.copy(this.object.matrixWorld).invert();
    sh.matrix.copy(_mi).multiply(_m);
    sh.matrixWorldNeedsUpdate = true;
  }
}
