import type { Garage } from '../club/Garage';
import * as THREE from 'three';
import type { KeyboardInput } from '../car/Input';
import type { DriverInput, WorldContext } from '../core/types';
import type { TrackWorld } from '../world/track';

export function driver() {
  const body = new THREE.Group();
  body.name = 'walking-driver';
  body.visible = false;
  const suit = new THREE.MeshStandardMaterial({ color: 0x364255, roughness: 0.88 });
  const black = new THREE.MeshStandardMaterial({ color: 0x11151e, roughness: 0.55 });
  const red = new THREE.MeshStandardMaterial({ color: 0xe34129, roughness: 0.38 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe6e6e0 });
  const ball = new THREE.SphereGeometry(1, 12, 8);
  const box = new THREE.BoxGeometry();
  function part(parent: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material,
    x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
  }
  part(body, new THREE.CylinderGeometry(0.24, 0.18, 0.62, 10), suit, 0, 1.19, 0, 1, 1, 0.68);
  part(body, box, black, 0, 1, 0, 0.38, 0.075, 0.265);
  part(body, box, white, 0, 1.36, 0, 0.4, 0.065, 0.31);
  part(body, ball, red, 0, 1.66, 0, 0.164, 0.185, 0.18);
  part(body, ball, black, 0, 1.69, -0.063, 0.164, 0.082, 0.15);
  part(body, box, red, 0, 1.57, -0.11, 0.23, 0.079, 0.15);
  const limbs = [-1, 1].map(side => {
    const arm = new THREE.Group(), leg = new THREE.Group();
    arm.position.set(side * 0.255, 1.435, 0);
    leg.position.set(side * 0.106, 0.92, 0);
    body.add(arm, leg);
    part(arm, new THREE.CapsuleGeometry(0.077, 0.43, 3, 8), suit, 0, -0.21, 0, 1, 1, 1);
    part(arm, box, red, 0, -0.12, 0, 0.156, 0.06, 0.156);
    part(arm, ball, black, 0, -0.54, -0.03, 0.069, 0.11, 0.08);
    part(leg, new THREE.CylinderGeometry(0.103, 0.073, 0.78, 8), suit, 0, -0.39, 0, 1, 1, 1.12);
    part(leg, box, black, 0, -0.84, -0.044, 0.164, 0.16, 0.285);
    return { arm, leg, side };
  });
  return { body, limbs };
}

export class OnFoot {
  active = false;
  readonly parked: DriverInput = {
    throttle: 0, brake: 1, steer: 0, shiftUp: false, shiftDown: false,
    lookBack: false, lookLeft: false, lookRight: false,
  };
  private readonly avatar = driver();
  private readonly p = this.avatar.body.position;
  private readonly projection = { s: 0, t: 0, i: -1 };
  private readonly forward = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0;
  private phase = 0;
  private swing = 0;

  constructor(private ctx: WorldContext, private world: TrackWorld, private input: KeyboardInput) {
    ctx.scene.add(this.avatar.body);
    const canvas = ctx.renderer.domElement;
    canvas.addEventListener('click', () => {
      if (this.active && input.enabled && !this.locked) canvas.requestPointerLock?.()?.catch(() => {});
    });
    document.addEventListener('pointerlockchange', () => {
      if (!this.active || !input.enabled) this.unlock();
    });
    document.addEventListener('mousemove', e => {
      if (!this.active || !input.enabled || !this.locked) return;
      this.yaw -= e.movementX * 0.002;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.002, -1.45, 1.45);
    });
  }

  /** the next circuit's world after an in-place switch (main.ts); the pointer listeners stay this object's */
  setWorld(world: TrackWorld) { this.world = world; }

  get locked() { return document.pointerLockElement === this.ctx.renderer.domElement; }
  unlock() { if (this.locked) document.exitPointerLock(); }

  private garage?: Garage;
  private normal=new THREE.Vector3();
  enter(car: THREE.Object3D, s: number, garage?:Garage) {
    this.garage=garage;
    this.input.releaseAll();
    this.active = true;
    this.p.set(-1.65, 0, 0.1).applyQuaternion(car.quaternion).add(car.position);
    this.projection.i = Math.floor(s / this.ctx.track.step);
    this.yaw = Math.atan2(this.p.x - car.position.x, this.p.z - car.position.z);
    this.pitch = -0.42;
    this.phase = this.swing = 0;
    this.update(0, car);
  }

  leave() {
    if (!this.active) return;
    this.active = this.avatar.body.visible = false;
    this.unlock();
    this.input.releaseAll();
  }

  near(car: THREE.Object3D) { return this.p.distanceToSquared(car.position) <= 9; }
  toggleView() { this.avatar.body.visible = !this.avatar.body.visible; }

  update(dt: number, car: THREE.Object3D) {
    const keys = this.input, p = this.p;
    const x = +keys.down('KeyD') - +keys.down('KeyA');
    const z = +keys.down('KeyS') - +keys.down('KeyW');
    const jog = keys.down('ShiftLeft') || keys.down('ShiftRight');
    const step = dt * (jog ? 3.5 : 1.4) / Math.max(1, Math.sqrt(x*x + z*z));
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const oldX = p.x, oldZ = p.z;
    p.x += (x * cos + z * sin) * step;
    p.z += (z * cos - x * sin) * step;

    // Sweep the 1.2 m exclusion radius along the chassis to cover the nose and tail.
    const f = this.forward.set(0, 0, -1).applyQuaternion(car.quaternion);
    f.y = 0;
    f.normalize();
    const dx = p.x - car.position.x, dz = p.z - car.position.z;
    const along = THREE.MathUtils.clamp(dx * f.x + dz * f.z, -1.35, 1.35);
    const rx = dx - along * f.x, rz = dz - along * f.z;
    const r = Math.sqrt(rx * rx + rz * rz);
    if (r < 1.2 && r > 0) {
      p.x += rx * (1.2 / r - 1);
      p.z += rz * (1.2 / r - 1);
    }
    const track = this.ctx.track;
    const q = track.project(p.x, p.z, this.projection.i, this.projection);
    p.y = Math.abs(q.t) > track.halfWidth(q.s) + track.vergeWidth(q.s, q.t < 0 ? -1 : 1) + 6
      ? this.ctx.terrainHeight!(p.x, p.z) : this.world.groundHeight(q.s, q.t);

    if(this.garage){
      const depth=this.garage.contact(p,this.normal);
      if(depth>0)p.addScaledVector(this.normal,depth+.01);
      const floor=this.garage.ground(p,this.normal);
      if(Number.isFinite(floor))p.y=floor;
    }
    const { body, limbs } = this.avatar;
    const distance = Math.sqrt((p.x - oldX) ** 2 + (p.z - oldZ) ** 2);
    this.phase += distance * (jog ? 3.3 : 4.6);
    this.swing += ((distance > 0.0001 ? (jog ? 0.66 : 0.4) : 0) - this.swing) * (1 - Math.exp(-14 * dt));
    body.rotation.y = this.yaw;
    for (let i = 0; i < 2; i++) {
      const { leg, arm, side } = limbs[i];
      leg.rotation.x = side * Math.sin(this.phase) * this.swing;
      arm.rotation.x = -leg.rotation.x * 0.85;
    }

    const cam = this.ctx.camera;
    const pitch = body.visible ? THREE.MathUtils.clamp(this.pitch, -1.2, 0.2) : this.pitch;
    cam.rotation.set(pitch, this.yaw, 0, 'YXZ');
    cam.position.copy(p);
    cam.position.y += body.visible ? 1.12 : 1.7;
    if (body.visible) cam.translateZ(3.25);
  }
}
