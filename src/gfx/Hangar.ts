import * as T from 'three';
import type { CarModel } from '../car/Model';
import { buildRoom } from './hangar/room';
import { sunDust, sunLight, sunShafts } from './hangar/sun';
import { HangarFrame } from './hangar/frame';

const EXPOSURE = 1.04;

/** A race garage at sunset with its own light rig and frame pipeline (hangar/frame.ts). The low sun comes in
 * through the window wall: a shadowed directional light, haze ray-marched through its beam, and dust motes. The
 * preview shares the loaded car's geometry and paint uniforms, without disturbing its position on the track.
 * Every light is created here, once. */
export class Hangar {
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(34, 1, .1, 160);
  private platform = new T.Group();
  private model?: CarModel;
  private size = new T.Vector2();
  private yaw = 2.27;
  private idle = 0;
  private time = 0;
  private frame: HangarFrame;
  private room: ReturnType<typeof buildRoom>;
  private shafts = sunShafts();
  private dust = sunDust();
  private blob: T.Mesh;
  private pmrem: T.PMREMGenerator;
  private env?: T.WebGLRenderTarget;
  /** the car's bounds as an ellipsoid, in platform space; the haze uses it for the car's shadow and occlusion */
  private ellipsoid = new T.Matrix4();

  constructor(private renderer: T.WebGLRenderer) {
    const scene = this.scene;
    this.frame = new HangarFrame(renderer);
    this.room = buildRoom(scene, renderer, () => this.bake());
    this.room.reflection.tRefl.value = this.frame.reflection;

    // skylight through the window and bounce off the sunlit floor; the battens overhead; a soft key on the camera side
    scene.add(new T.HemisphereLight(0x93abcc, 0x6a4a34, .3));
    const top = new T.DirectionalLight(0xe9f0ff, .8); top.position.set(.6, 10, 1.5);
    const key = new T.DirectionalLight(0xe6ecf6, 1.7); key.position.set(-3, 2.6, 8);
    const sun = sunLight();
    scene.add(top, key, sun, sun.target);
    scene.environmentIntensity = .8;

    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d')!, g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, '#000e'); g.addColorStop(.5, '#000a'); g.addColorStop(.8, '#0004'); g.addColorStop(1, '#0000');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    this.blob = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0, alphaMap: new T.CanvasTexture(canvas), transparent: true, depthWrite: false }));
    this.blob.position.y = .004; this.blob.renderOrder = 5;
    scene.add(this.platform, this.shafts.mesh, this.dust.points);

    this.pmrem = new T.PMREMGenerator(renderer);
    this.bake();
  }

  /** The car's reflections come from this room: bake it (without the car, haze or dust) into the environment. */
  private bake() {
    const r = this.renderer, shadows = r.shadowMap.enabled;
    r.shadowMap.enabled = true;
    const hidden = [this.platform, this.shafts.mesh, this.dust.points];
    for (const o of hidden) o.visible = false;
    this.room.reflection.uReflOn.value = 0;
    const env = this.pmrem.fromScene(this.scene, 0, .1, 150, { size: 256, position: new T.Vector3(0, 1, .5) });
    for (const o of hidden) o.visible = true;
    r.shadowMap.enabled = shadows;
    this.env?.dispose();
    this.env = env;
    this.scene.environment = env.texture;
  }

  rotate(dx: number) { this.yaw -= dx * .009; this.idle = 0; }

  render(model: CarModel, dt: number) {
    if (model !== this.model) {
      this.model = model; this.platform.clear();
      const car = model.root.clone(true);
      car.visible = true; car.position.setScalar(0); car.quaternion.identity();
      car.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.isMesh) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        m.castShadow = !mats.some((x) => x.transparent);
        m.receiveShadow = true;
      });
      car.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(car), c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3());
      this.ellipsoid.compose(c, new T.Quaternion(), s.clone().multiplyScalar(.56));
      this.blob.scale.set(s.x * 1.12, 1, s.z * 1.06);
      this.blob.position.set(c.x, .004, c.z);
      this.platform.add(car, this.blob);
      this.yaw = 2.27; this.idle = 0;
    }
    this.idle += dt; this.time += dt;
    this.platform.rotation.y = this.yaw + .17 * Math.sin(Math.max(0, this.idle - 2) * .35);
    this.platform.updateMatrixWorld(true);
    const carM = this.shafts.uniforms.uCar.value.multiplyMatrices(this.platform.matrixWorld, this.ellipsoid).invert();
    this.dust.uniforms.uCar.value.copy(carM);
    this.shafts.uniforms.uTime.value = this.dust.uniforms.uTime.value = this.time;

    const r = this.renderer, { x: w, y: h } = r.getSize(this.size);
    this.dust.uniforms.uScale.value = h * r.getPixelRatio() / 768;
    const cam = this.camera;
    cam.setViewOffset(w, h, -.1 * w, 0, w, h);
    const dist = Math.max(6.45, 11.9 / (w / h));
    cam.position.set(0, 1.36, dist); cam.lookAt(0, .58, 0);

    const shadows = r.shadowMap.enabled;
    r.shadowMap.enabled = true;
    this.frame.render(this.scene, cam, this.room.reflection, [this.room.floor, this.room.marks, this.blob, this.shafts.mesh, this.dust.points], EXPOSURE);
    r.shadowMap.enabled = shadows;
  }
}
