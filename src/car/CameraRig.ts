import * as THREE from 'three';
import type { CameraMode } from '../core/types';
import type { TrackData } from '../world/TrackData';
import type { CarTelemetryEx } from './Vehicle';
import { projectTrack, type Projection } from './project';

type Vec3 = [number, number, number];

export interface LookState { back: boolean; left: boolean; right: boolean }

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _m = new THREE.Matrix4();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _proj: Projection = { s: 0, t: 0, i: -1 };

/** frame-rate independent exponential smoothing factor */
const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / Math.max(1e-4, tau));
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

/**
 * Cockpit, bonnet and chase cameras.
 * - cockpit: driver's eye with head motion from the body's specific force (spring-damper),
 *   look-into-corner yaw, road/kerb vibration and held-key looks (left, right, back).
 * - bonnet: rigid on the nose, a touch of vibration.
 * - chase: low, a little above the roofline, car in the lower third; the follow frame trails
 *   the car's heading (blended with its travel direction) so slides read, and never dips
 *   into the ground.
 */
const CHASE_KEY = 'redline.chaseLevel.v1';
const MOUSE_DEADZONE = 0.12;
const MOUSE_YAW = 0.6;     // rad, about 35 deg either side
const MOUSE_PITCH = 0.21;  // rad, about 12 deg up/down

export class CameraRig {
  mode: CameraMode = 'cockpit';
  fov = 58;
  private readonly eye: THREE.Vector3;
  private readonly bonnet: THREE.Vector3;
  // cockpit head state (car space offset + velocity)
  private readonly head = new THREE.Vector3();
  private readonly headVel = new THREE.Vector3();
  private cornerYaw = 0;
  private lookYaw = 0;
  private time = 0;
  // chase state (world)
  private readonly chaseQ = new THREE.Quaternion();
  private readonly chasePos = new THREE.Vector3();
  private chaseHint = -1;
  private needSnap = true;
  // mouse look (cockpit/bonnet): pointer position on screen -> limited, slow head turn
  private mouseX = 0;
  private mouseY = 0;
  private mouseYaw = 0;
  private mousePitch = 0;
  /** chase camera height, 0 = low and close, 1 = high and far; mouse wheel in chase view, saved */
  chaseLevel = 0.45;

  /** the track under the chase camera; main.ts points it at the next circuit's (the rig owns window listeners, so it is kept) */
  track: TrackData;
  constructor(private readonly camera: THREE.PerspectiveCamera, track: TrackData, eye: Vec3, bonnet: Vec3) {
    this.track = track;
    this.eye = new THREE.Vector3(...eye);
    this.bonnet = new THREE.Vector3(...bonnet);
    const saved = Number(localStorage.getItem(CHASE_KEY));
    if (localStorage.getItem(CHASE_KEY) !== null && Number.isFinite(saved)) this.chaseLevel = clamp(saved, 0, 1);
    window.addEventListener('mousemove', (e) => {
      this.mouseX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.mouseY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    });
    const recenter = () => { this.mouseX = 0; this.mouseY = 0; };
    document.addEventListener('mouseleave', recenter);
    window.addEventListener('blur', recenter);
    window.addEventListener('wheel', (e) => {
      if (this.mode !== 'chase') return;
      this.chaseLevel = clamp(this.chaseLevel + Math.sign(e.deltaY) * 0.06, 0, 1);
      localStorage.setItem(CHASE_KEY, this.chaseLevel.toFixed(2));
    }, { passive: true });
  }

  /** limited, low-sensitivity look toward the pointer: dead zone in the middle, soft curve, slow follow */
  private updateMouseLook(dt: number, snap: boolean, keyLook: boolean) {
    const shape = (m: number) => {
      const a = Math.abs(m);
      return a < MOUSE_DEADZONE ? 0 : Math.sign(m) * Math.pow(Math.min(1, (a - MOUSE_DEADZONE) / (1 - MOUSE_DEADZONE)), 1.4);
    };
    const yT = keyLook ? 0 : -shape(this.mouseX) * MOUSE_YAW;
    const pT = keyLook ? 0 : -shape(this.mouseY) * MOUSE_PITCH;
    const k = snap ? 1 : ease(dt, 0.28);
    this.mouseYaw += (yT - this.mouseYaw) * k;
    this.mousePitch += (pT - this.mousePitch) * k;
  }

  setMode(m: CameraMode) {
    if (m !== this.mode) this.needSnap = true;
    this.mode = m;
  }

  /** jump straight to the target pose next update (reset, mode change, regaining the camera) */
  snap() { this.needSnap = true; }

  /** true when the camera sits inside the cabin this frame */
  get inside() { return this.mode === 'cockpit'; }

  /**
   * @param pos  car-space origin in world space (interpolated)
   * @param quat car orientation (interpolated)
   */
  update(dt: number, pos: THREE.Vector3, quat: THREE.Quaternion, t: CarTelemetryEx, look: LookState, vel?: THREE.Vector3) {
    const cam = this.camera;
    const snap = this.needSnap;
    this.needSnap = false;
    this.time += dt;
    const speed = Math.abs(t.speed);

    if (this.mode === 'chase' || (look.back && this.mode !== 'cockpit')) {
      this.updateChase(dt, pos, quat, t, look, snap, vel);
      return;
    }

    let fov = this.fov;
    // body-frame specific force (x right, y up, z forward); remove gravity from y
    const ax = t.accel.x, ay = t.accel.y - 9.81, az = t.accel.z;

    if (this.mode === 'cockpit') {
      // head: spring-damper toward the offset the g-forces push it to
      const k = 0.0026;
      _v.set(clamp(-ax * k, -0.04, 0.04), clamp(-ay * 0.0012, -0.02, 0.02), clamp(az * k * 0.9, -0.035, 0.035));
      if (snap) { this.head.copy(_v); this.headVel.set(0, 0, 0); }
      const w = 11, z = 0.75;
      _v2.copy(_v).sub(this.head).multiplyScalar(w * w).addScaledVector(this.headVel, -2 * z * w);
      this.headVel.addScaledVector(_v2, Math.min(dt, 0.05));
      this.head.addScaledVector(this.headVel, Math.min(dt, 0.05));

      // look into the corner (toward the steered direction), held-key looks
      const cTarget = -clamp(t.steerAngle * 0.45, -0.16, 0.16);
      this.cornerYaw += (cTarget - this.cornerYaw) * ease(dt, 0.3);
      const lTarget = look.left ? 1.35 : look.right ? -1.35 : 0;
      this.lookYaw = snap ? lTarget : this.lookYaw + (lTarget - this.lookYaw) * ease(dt, 0.07);
      this.updateMouseLook(dt, snap, look.left || look.right);

      // vibration: road texture, kerbs, engine
      const vib = 0.0005 + Math.min(0.004, t.roadRough * 0.01) + t.kerb * 0.005 + Math.min(1, speed / 80) * 0.0006;
      const tt = this.time;
      const nx = Math.sin(tt * 71.3) * 0.6 + Math.sin(tt * 113.7) * 0.4;
      const ny = Math.sin(tt * 89.1 + 1.3) * 0.6 + Math.sin(tt * 151.9) * 0.4;

      if (look.back) {
        // rear view from the roof line
        _v.set(0, this.eye.y + 0.34, this.eye.z + 0.25).applyQuaternion(quat).add(pos);
        cam.position.copy(_v);
        _q.setFromAxisAngle(_up, Math.PI);
        _q2.setFromAxisAngle(_v2.set(1, 0, 0), -0.06);
        cam.quaternion.copy(quat).multiply(_q).multiply(_q2);
      } else {
        _v.copy(this.eye).add(this.head);
        _v.y += ny * vib;
        _v.x += nx * vib * 0.5;
        cam.position.copy(_v.applyQuaternion(quat).add(pos));
        // head stays a little more level than the car: counter part of the body roll
        _e.set(-0.11 + ny * vib * 0.6 - this.head.z * 0.4 + this.mousePitch, this.cornerYaw + this.lookYaw + this.mouseYaw, -this.head.x * 0.9, 'YXZ');
        cam.quaternion.copy(quat).multiply(_q.setFromEuler(_e));
      }
    } else {
      // bonnet
      const vib = 0.0004 + Math.min(0.003, t.roadRough * 0.008) + t.kerb * 0.004;
      _v.copy(this.bonnet);
      _v.y += Math.sin(this.time * 83.0) * vib;
      cam.position.copy(_v.applyQuaternion(quat).add(pos));
      const yaw = look.left ? 1.2 : look.right ? -1.2 : 0;
      this.lookYaw = snap ? yaw : this.lookYaw + (yaw - this.lookYaw) * ease(dt, 0.07);
      this.updateMouseLook(dt, snap, look.left || look.right);
      _e.set(-0.02 + this.mousePitch, this.lookYaw + this.mouseYaw, 0, 'YXZ');
      cam.quaternion.copy(quat).multiply(_q.setFromEuler(_e));
      fov += 4;
    }
    this.setFov(fov);
  }

  private updateChase(dt: number, pos: THREE.Vector3, quat: THREE.Quaternion, t: CarTelemetryEx, look: LookState, snap: boolean, vel?: THREE.Vector3) {
    const cam = this.camera;
    const speed = Math.abs(t.speed);
    // follow frame: car forward on the horizontal, blended toward the travel direction when sliding
    _fwd.set(0, 0, -1).applyQuaternion(quat);
    const pitch = Math.asin(clamp(_fwd.y, -1, 1));
    let yaw = Math.atan2(-_fwd.x, -_fwd.z);
    // blend part of the slide in: the camera swings toward where the car is going
    if (vel && t.speed > 5) {
      let d = Math.atan2(-vel.x, -vel.z) - yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      yaw += 0.35 * clamp(d, -0.8, 0.8);
    }
    if (look.back) yaw += Math.PI;
    _e.set(pitch * 0.6, yaw, 0, 'YXZ');
    _q.setFromEuler(_e);
    if (snap) this.chaseQ.copy(_q);
    else this.chaseQ.slerp(_q, ease(dt, 0.16));

    const L = this.chaseLevel;
    const dist = 4.9 + L * 1.9 + Math.min(0.5, speed / 100);
    const height = 1.25 + L * 2.3;
    _v.set(0, height, dist).applyQuaternion(this.chaseQ).add(pos);
    // keep the camera above the ground
    // after a reset/teleport the old hint points at the previous spot: search the whole lap again
    if (snap) this.chaseHint = -1;
    const p = projectTrack(this.track, _v.x, _v.z, this.chaseHint, _proj);
    this.chaseHint = p.i;
    const ground = this.track.surfaceHeight(p.s, p.t) + 0.45;
    // only trust the clamp near the car (a bad projection must never launch the camera into the sky)
    if (_v.y < ground && ground - pos.y < 6) _v.y = ground;
    if (snap) this.chasePos.copy(_v);
    else this.chasePos.lerp(_v, ease(dt, 0.045));
    cam.position.copy(this.chasePos);
    // aim above and ahead of the car so it sits in the lower third
    _v2.set(0, 1.0 + L * 0.9, -3.2 - L * 1.5).applyQuaternion(this.chaseQ).add(pos);
    _m.lookAt(cam.position, _v2, _up);
    cam.quaternion.setFromRotationMatrix(_m);
    this.setFov(54 + Math.min(5, speed / 16));
  }

  private setFov(f: number) {
    if (Math.abs(this.camera.fov - f) > 1e-3) {
      this.camera.fov = f;
      this.camera.updateProjectionMatrix();
    }
  }
}
