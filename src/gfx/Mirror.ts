import * as THREE from 'three';
import { weatherUniforms } from './state';

/** layer of everything puddles reflect: sky, trees, buildings, trackside structures and the lights on them */
export const REFLECT_LAYER = 3;

const _eye = new THREE.Vector3(), _dir = new THREE.Vector3(), _up = new THREE.Vector3(), _look = new THREE.Vector3();
const _q = new THREE.Quaternion(), _plane = new THREE.Plane(), _clip = new THREE.Vector4(), _qv = new THREE.Vector4();

/**
 * Planar reflection of the scenery in the road: the view camera mirrored in the road plane under the car
 * (surface point + normal from the track, so body roll and pitch stay out of it), rendered into a small HDR
 * target. The road shader projects its world positions with the same matrix (weatherUniforms.uMirrorMat).
 * A skipped frame keeps the previous texture and matrix together, so puddles never swim.
 */
export class RoadMirror {
  readonly target: THREE.WebGLRenderTarget;
  readonly camera = new THREE.PerspectiveCamera();
  enabled = false;
  /** capture every n-th frame (2 on the low setting) */
  every = 1;
  /** extra vertical field of view so ripple distortion can look past the frame edge */
  extraFov = 5;
  /** last capture time in ms (GPU submit, not GPU time) */
  lastMs = 0;
  captures = 0;
  private frame = 0;
  private fresh = false;

  constructor(width = 640, height = 360) {
    this.target = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: false,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    });
    this.target.texture.name = 'road-mirror';
    this.camera.layers.set(REFLECT_LAYER);
    weatherUniforms.uMirror.value = this.target.texture;
  }

  setSize(width: number, height: number) {
    if (this.target.width === width && this.target.height === height) return;
    this.target.setSize(width, height);
    this.invalidate();
  }

  /** force a capture next frame (camera cut, weather change, re-enabled) */
  invalidate() { this.fresh = false; }

  capture(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, point: THREE.Vector3, normal: THREE.Vector3) {
    if (!this.enabled) { weatherUniforms.uMirrorOn.value = 0; this.fresh = false; return; }
    this.frame++;
    if (this.fresh && this.frame % this.every !== 0) return;
    const t0 = performance.now();

    camera.updateMatrixWorld();
    const n = normal;
    camera.getWorldPosition(_eye);
    camera.getWorldDirection(_dir).reflect(n);
    _up.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(_q)).reflect(n);
    const m = this.camera;
    m.fov = camera.fov + this.extraFov;
    m.aspect = camera.aspect;
    m.near = camera.near;
    m.far = camera.far;
    m.position.copy(_eye).addScaledVector(n, -2 * _look.copy(_eye).sub(point).dot(n));
    m.up.copy(_up);
    m.lookAt(_look.copy(m.position).add(_dir));
    m.updateMatrixWorld(true);
    m.updateProjectionMatrix();

    // oblique near plane on the road plane: nothing below the road (downhill trunks, the far side of a crest) leaks in
    _plane.setFromNormalAndCoplanarPoint(n, point).applyMatrix4(m.matrixWorldInverse);
    _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
    const e = m.projectionMatrix.elements;
    _qv.set((Math.sign(_clip.x) + e[8]) / e[0], (Math.sign(_clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    _clip.multiplyScalar(2 / _clip.dot(_qv));
    e[2] = _clip.x; e[6] = _clip.y; e[10] = _clip.z + 1 - 0.003; e[14] = _clip.w;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();

    const prev = renderer.getRenderTarget();
    const autoShadow = renderer.shadowMap.autoUpdate;
    try {
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(this.target);
      renderer.clear();
      renderer.render(scene, m);
    } finally {
      renderer.setRenderTarget(prev);
      renderer.shadowMap.autoUpdate = autoShadow;
    }
    // x, y and w do not depend on the oblique depth row, so the road can project with this matrix as is
    weatherUniforms.uMirrorMat.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse);
    weatherUniforms.uMirrorOn.value = 1;
    this.fresh = true;
    this.captures++;
    this.lastMs = performance.now() - t0;
  }

  dispose() { this.target.dispose(); }
}

/** put an object tree (meshes, lights) on the reflection layer as well as its own */
export function tagReflective(root: THREE.Object3D | null | undefined) {
  root?.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as THREE.Light).isLight || (o as THREE.Points).isPoints) o.layers.enable(REFLECT_LAYER); });
}
