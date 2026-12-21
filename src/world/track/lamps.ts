import * as THREE from 'three';
import type { TrackModel } from './model';
import { LAMP_SLOTS, lampUniforms, lightState } from '../../gfx/state';
import { tagReflective } from '../../gfx/Mirror';

/**
 * Floodlight masts along the circuit for night and storm driving: one every SPACING m, alternating sides,
 * behind the armco, an arm reaching out over the edge. The light itself is analytic: the nearest LAMP_SLOTS
 * lamps go to the road / kerb / verge shaders each frame (materials.ts LAMP_LIGHT), and two real point lights
 * follow the closest lamps so the car body is lit as it passes under them.
 */
const SPACING = 45;
const HEIGHT = 9.5;
const REACH = 3.2;          // arm length toward the track
export const LAMP_COLOR = new THREE.Color(1.0, 0.9, 0.76);
const LAMP_POWER = 420;     // shader units: irradiance ~ power / d^2 straight below

const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

export class TrackLamps {
  readonly group = new THREE.Group();
  /** light points (under the heads) and their circuit s, sorted by s */
  private readonly pts: THREE.Vector3[] = [];
  private readonly sOf: number[] = [];
  private readonly heads: THREE.MeshStandardMaterial;
  private readonly follow: THREE.PointLight[] = [];
  private hint = -1;

  constructor(private readonly model: TrackModel) {
    const T = model.track;
    this.group.name = 'track-lamps-root';
    const poleGeo = new THREE.CylinderGeometry(0.09, 0.14, HEIGHT, 8, 1).translate(0, HEIGHT / 2, 0);
    const armGeo = new THREE.BoxGeometry(0.1, 0.1, REACH).translate(0, HEIGHT - 0.1, -REACH / 2);
    const headGeo = new THREE.BoxGeometry(0.55, 0.12, 0.9).translate(0, HEIGHT - 0.22, -REACH + 0.2);
    const steel = new THREE.MeshStandardMaterial({ color: 0x8a8f94, roughness: 0.45, metalness: 0.8 });
    this.heads = new THREE.MeshStandardMaterial({ color: 0x202224, roughness: 0.3, metalness: 0.2, emissive: LAMP_COLOR, emissiveIntensity: 0 });

    const mats: THREE.Matrix4[] = [];
    const n = Math.floor(T.length / SPACING);
    for (let i = 0; i < n; i++) {
      const s = i * SPACING + 12;
      if (T.isBridge(s) || T.isBridge(s + 6) || T.isBridge(s - 6)) continue;
      const side = i % 2 === 0 ? 1 : -1;
      if(T.clubOpening(s,side,1.6))continue;
      const off = model.vergeBarrier(s, side) + 1.4;
      const t = side * off;
      const base = T.worldPoint(s, t, new THREE.Vector3());
      base.y = model.groundHeight(s, t) - 0.2;
      const r = T.rightAt(s, new THREE.Vector3());
      // local -z points at the track: rotate so -z = -side * right
      const toTrack = r.clone().multiplyScalar(-side);
      _q.setFromUnitVectors(new THREE.Vector3(0, 0, -1), toTrack);
      mats.push(_m.compose(base, _q, _s.set(1, 1, 1)).clone());
      const light = base.clone().addScaledVector(toTrack, REACH - 0.2); light.y += HEIGHT - 0.35;
      this.pts.push(light);
      this.sOf.push(s);
    }
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, name: string, shadow: boolean) => {
      const im = new THREE.InstancedMesh(geo, mat, mats.length);
      mats.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.castShadow = shadow; im.receiveShadow = false;
      im.matrixAutoUpdate = false;
      im.name = name;
      this.group.add(im);
      return im;
    };
    inst(poleGeo, steel, 'track-lamps', true);
    inst(armGeo, steel, 'track-lamps', false);
    inst(headGeo, this.heads, 'track-lamps', false);
    for (let i = 0; i < 2; i++) {
      const p = new THREE.PointLight(LAMP_COLOR, 0, 38, 2);
      p.castShadow = false;
      p.name = 'lamp-follow';
      this.follow.push(p);
      this.group.add(p);
    }
    tagReflective(this.group);
  }

  get count() { return this.pts.length; }

  update(camera: THREE.Camera, focus: THREE.Vector3) {
    const level = lightState.lamps;
    this.heads.emissiveIntensity = 3.6 * level;
    const U = lampUniforms;
    U.uLampCol.value.copy(LAMP_COLOR).multiplyScalar(LAMP_POWER * level);
    for (const p of this.follow) { p.intensity = 0; p.visible = lightState.rig; }
    if (level <= 0.001 || !this.pts.length) {
      for (const v of U.uLampPos.value) v.w = 0;
      return;
    }
    const T = this.model.track;
    const pr = T.project(focus.x, focus.z, this.hint);
    this.hint = pr.i;
    // nearest lamps by circuit distance: a window around the car, more of it ahead
    const N = this.pts.length;
    let lo = 0, hi = N;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (this.sOf[mid] < pr.s) lo = mid + 1; else hi = mid; }
    const first = lo - Math.floor(LAMP_SLOTS * 0.35);
    const view = (camera as THREE.PerspectiveCamera).matrixWorldInverse;
    const best: [number, number][] = [];
    for (let k = 0; k < LAMP_SLOTS; k++) {
      const idx = (((first + k) % N) + N) % N;
      const p = this.pts[idx];
      _v.copy(p).applyMatrix4(view);
      U.uLampPos.value[k].set(_v.x, _v.y, _v.z, 1);
      best.push([p.distanceToSquared(focus), idx]);
    }
    U.uLampDown.value.set(0, -1, 0).transformDirection(view);
    best.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < this.follow.length && i < best.length; i++) {
      const L = this.follow[i];
      L.position.copy(this.pts[best[i][1]]);
      // Fade to zero at the boundary with the next excluded mast. Swapping
      // nearest-light slots can otherwise light an entire car in one frame.
      const next = best[this.follow.length];
      const gap = next ? Math.sqrt(next[0]) - Math.sqrt(best[i][0]) : 18;
      L.intensity = 95 * level * THREE.MathUtils.smoothstep(gap, 0, 18);
    }
  }
}
