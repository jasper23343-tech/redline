import * as THREE from 'three';
import type { CameraMode, DriverInput, WorldContext } from '../core/types';
import type { Settings } from '../core/settings';
import type { ModelConfig } from './config';
import type { Car } from './cars';
import { Vehicle, type CarTelemetryEx } from './Vehicle';
import { CarModel, disposeUnused } from './Model';
import { Cockpit } from './Cockpit';
import { CameraRig, type LookState } from './CameraRig';
import { setMaxAnisotropy } from './materials';
import { projectTrack, type Projection } from './project';
import { lightState, weatherUniforms } from '../gfx/state';
import { REFLECT_LAYER } from '../gfx/Mirror';
import { TyreFx } from '../gfx/TyreFx';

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
/** headlight beam intensity at full (scene units, like the floodlights') */
const HEAD_CANDELA = 1850;

/**
 * The player's car: 480 Hz vehicle physics, the exterior model, the procedural GT3 cockpit,
 * the camera rig and the ground contact shadow. `object` is posed at the car-space origin
 * (on the ground under the car) every update, interpolated between physics substeps.
 */
export class PlayerCar {
  readonly object = new THREE.Group();
  /** replaced, with the model, cockpit and camera rig, when another car is swapped in (swap) */
  vehicle: Vehicle;
  private model: CarModel;
  get exterior(){return this.model;}
  private cockpit: Cockpit | null = null;
  private rig: CameraRig;
  private cfg: ModelConfig;
  private readonly look: LookState = { back: false, left: false, right: false };
  private shadow: THREE.Mesh | null = null;
  private shadowHint = -1;
  private ownedCamera = false;
  private brake = 0;
  /** headlights (no shadows) and a warm glow off the dash, present only while the lights are on */
  private heads: THREE.SpotLight[] = [];
  /** the lights ride in their own group, outside `object`, so clones of the car (the ghost) carry none */
  private readonly lightRig = new THREE.Group();
  private readonly cabin = new THREE.PointLight(0xffd9b8, 0, 1.5, 2);
  /** smoke, spray, clippings and sparks behind the wheels */
  private readonly fx: TyreFx;
  /** the render target the scene is drawn into (post-processing), so a swapped-in car compiles the programs the game draws */
  compileTarget: (() => THREE.WebGLRenderTarget | null) | null = null;

  constructor(private readonly ctx: WorldContext, public car: Car) {
    this.cfg = car.model;
    this.vehicle = new Vehicle(car.spec, ctx.track, this.cfg.hull);
    this.model = new CarModel(this.cfg);
    this.rig = new CameraRig(ctx.camera, ctx.track, this.cfg.eye, this.cfg.bonnetEye);
    this.object.name = 'player-car';
    this.fx = new TyreFx(ctx.scene);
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
    this.addLights();
    this.lightRig.name = 'player-car-lights';
    this.lightRig.matrixAutoUpdate = false;
    ctx.scene.add(this.lightRig);
    await this.loadShadow(base);
    ctx.scene.add(this.object);
    this.reset(this.vehicle.telemetry.s);
  }

  /**
   * Puts another car in this one's place, on the same spot: its model, cockpit, lights, contact shadow,
   * camera rig and a new Vehicle on its spec (so `vehicle` is a new object afterwards). The new car's shaders
   * are compiled before it is shown and the old car's GPU resources are freed. The caller re-applies the
   * garage setup and the weather to the new vehicle. Only from the menus.
   */
  async swap(car: Car): Promise<void> {
    const ctx = this.ctx, base = import.meta.env.BASE_URL, shadows = ctx.settings.shadows;
    const model = new CarModel(car.model);
    await model.load(base, shadows);
    const cockpit = new Cockpit(car.model, { paint: model.paint }, shadows);
    // compile off the frame: the first draw of a new program would otherwise stall
    const stage = this.stage(model.root, cockpit.group);
    await this.compile(stage);
    // and upload its textures (the livery atlas is a fresh canvas per car) so the first frame does not
    stage.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        for (const v of Object.values(mat)) if ((v as THREE.Texture)?.isTexture) ctx.renderer.initTexture(v as THREE.Texture);
      }
    });

    const s = this.vehicle.telemetry.s;
    const old: THREE.Object3D[] = [this.model.root];
    if (this.cockpit) old.push(this.cockpit.group);
    if (this.shadow) old.push(this.shadow);
    this.object.remove(...old);
    this.shadow = null;
    this.shadowHint = -1;
    for (const h of this.heads) this.lightRig.remove(h, h.target);
    this.lightRig.remove(this.cabin);
    this.heads = [];

    this.car = car;
    this.cfg = car.model;
    this.model = model;
    this.cockpit = cockpit;
    this.vehicle = new Vehicle(car.spec, ctx.track, car.model.hull);
    if (model.wheelPos.length === 4) this.vehicle.layout(model.wheelPos);
    this.rig = new CameraRig(ctx.camera, ctx.track, this.cfg.eye, this.cfg.bonnetEye);
    this.object.add(model.root, cockpit.group);
    this.addLights();
    this.applySettings(ctx.settings);
    this.reset(s);
    await this.loadShadow(base);
    if (this.shadow) {
      await this.compile(this.stage(this.shadow));
      this.object.add(this.shadow);
    }
    disposeUnused(old, ctx.scene);
  }

  /**
   * After the world moved to another circuit (ctx.track replaced): a new Vehicle on that track with the same
   * spec and wheelbase, and the camera rig pointed at it. The caller re-applies setup and weather, as after swap().
   */
  retrack(): void {
    this.vehicle = new Vehicle(this.car.spec, this.ctx.track, this.cfg.hull);
    if (this.model.wheelPos.length === 4) this.vehicle.layout(this.model.wheelPos);
    this.rig.track = this.ctx.track;
    this.shadowHint = -1;
    this.applySettings(this.ctx.settings);
  }

  /** programs are keyed by the target too (tone mapping and output space): compile against the game's */
  private compile(stage: THREE.Scene): Promise<unknown> {
    const r = this.ctx.renderer, prev = r.getRenderTarget();
    r.setRenderTarget(this.compileTarget?.() ?? prev);
    try { return r.compileAsync(stage, this.ctx.camera, this.ctx.scene); } finally { r.setRenderTarget(prev); }
  }

  /**
   * A scene holding `parts` with the game scene's fog and environment, for compiling them: programs depend on
   * those, so compiling under a bare group builds variants the game never draws.
   */
  private stage(...parts: THREE.Object3D[]): THREE.Scene {
    const sc = this.ctx.scene, st = new THREE.Scene();
    st.fog = sc.fog;
    st.environment = sc.environment;
    st.environmentIntensity = sc.environmentIntensity;
    st.environmentRotation.copy(sc.environmentRotation);
    st.add(...parts);
    return st;
  }

  /** headlight beams at the model's lamps and the dash glow, in the light rig */
  private addLights() {
    for (const p of this.model.headPos) {
      const s = new THREE.SpotLight(0xfff2e2, 0, 170, 0.35, 0.78, 2);
      s.name = 'headlight';
      s.castShadow = false;
      const z = Math.min(p[2], this.model.noseZ - 0.12);
      s.position.set(p[0], p[1], z);
      s.target.position.set(p[0] * 1.6, p[1] - 1.3, z - 40); // axis meets flat road ~19 m out, still lights a descent
      s.visible = false;
      this.lightRig.add(s, s.target);
      this.heads.push(s);
    }
    const e = this.cfg.eye;
    this.cabin.name = 'cabin-glow';
    this.cabin.position.set(e[0] + 0.05, e[1] - 0.3, e[2] - 0.55);
    this.cabin.visible = false;
    this.lightRig.add(this.cabin);
    for (const l of [...this.heads, this.cabin]) l.layers.enable(REFLECT_LAYER); // same light set in the puddle capture
  }

  reset(s: number, parked=false) {
    this.vehicle.reset(s,parked);
    this.fx.clear();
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
    this.updateLights(t);
    this.fx.update(dt, this.vehicle, this.object, this.ctx.track);
    if (ownsCamera) {
      if (!this.ownedCamera) this.rig.snap();
      this.rig.update(dt, _pos, _quat, t, this.look, this.vehicle.vel);
      this.setInterior(this.rig.inside, this.look.back);
    } else {
      this.setInterior(false, false);
    }
    this.ownedCamera = ownsCamera;
    this.updateShadow();
  }

  /** headlights, tail lights and the dash glow follow the night lighting; the road shader gets the car's footprint */
  private updateLights(t: CarTelemetryEx) {
    const on = lightState.head;
    const vis = lightState.rig; // presence changes programs: see lightState
    for (const s of this.heads) { s.visible = vis; s.intensity = HEAD_CANDELA * lightState.beam; }
    this.cabin.visible = vis;
    this.cabin.intensity = 0.16 * on * (this.rig.inside ? 1 : 0);
    this.model.lights = on;
    this.cockpit?.setNight(lightState.lamps > 0 || on > 0 ? Math.max(on, lightState.lamps) : 0);
    _fwd.set(0, 0, -1).applyQuaternion(this.object.quaternion);
    _fwd.y = 0;
    if (_fwd.lengthSq() > 1e-6) _fwd.normalize();
    weatherUniforms.uCarPos.value.set(this.object.position.x, this.object.position.z, _fwd.x, _fwd.z);
    weatherUniforms.uCarLight.value = 0.35 + 0.65 * on + 1.2 * Math.max(this.brake, t.brake);
  }

  /** cockpit view or not: glass gets lighter inside; a model with its own cabin swaps it for the GT3 cockpit */
  private setInterior(inside: boolean, lookBack: boolean) {
    this.cockpit?.setInterior(inside && !lookBack);
    if (!this.cfg.ownCabin) return;
    this.model.setInterior(inside);
    if (this.cockpit) this.cockpit.group.visible = inside;
  }

  setCameraMode(m: CameraMode) {
    this.rig.setMode(m);
  }

  applySettings(s: Settings) {
    // ABS and TC belong to the garage setup (game/Setup), not to the settings
    this.vehicle.assists.transmission = s.transmission;
    this.vehicle.assists.steeringAssist = s.steeringAssist;
    this.rig.fov = s.fov;
    this.fx.setLevel(s.particles ?? 1);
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
    this.lightRig.matrix.copy(this.object.matrix);
    this.lightRig.updateMatrixWorld(true);
  }

  // ------------------------------------------------------------------ contact shadow

  private async loadShadow(base: string) {
    const cfg = this.cfg;
    let alpha: THREE.Texture | null = cfg.aoUrl ? null : footprintAlpha(cfg.aoSize);
    if (cfg.aoUrl) try {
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
    let h = tr.surfaceHeight(p.s, p.t);
    // ground normal from the analytic surface
    const e = 0.6;
    const hx = tr.surfaceHeight(p.s, p.t + e) - tr.surfaceHeight(p.s, p.t - e);
    const hs = tr.surfaceHeight(p.s + e, p.t) - tr.surfaceHeight(p.s - e, p.t);
    tr.rightAt(p.s, _r);
    const tx = _r.z, tz = -_r.x;
    _n.set(-(hs * tx + hx * _r.x) / (2 * e), 1, -(hs * tz + hx * _r.z) / (2 * e)).normalize();
    const floor=this.vehicle.garage?.ground(_pos,_n) ?? NaN;
    if(Number.isFinite(floor))h=floor;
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

/**
 * A soft contact-shadow footprint for a model without a baked AO image: a rounded body outline,
 * darkest under the middle, blurred out to the edge of the quad (aoSize: [width, length], metres).
 */
function footprintAlpha(size: [number, number]): THREE.Texture | null {
  const W = 64, H = Math.round((64 * size[1]) / size[0]);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  // body outline 0.3 m in from the quad's edge, blurred by about that much
  const m = (0.3 / size[0]) * W;
  g.filter = `blur(${(m * 0.55).toFixed(1)}px)`;
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(m, m, W - 2 * m, H - 2 * m, m * 1.6);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
