import * as THREE from 'three';
import { REFLECT_LAYER } from './Mirror';

/** road and kerbs join the probe (puddles leave them out, the car's flanks need them) */
export const PROBE_LAYER = 5;
const PROBE_PROPS = new Set(['asphalt', 'kerbs', 'verge']);

/** car materials that reflect the probe instead of the sky PMREM (paint, glass); filled by src/car/materials.ts */
export const probeMaterials = new Set<THREE.MeshStandardMaterial>();

const SIZE = 256;   // the sky PMREM's face size: same size and mip count keep the car materials' programs
const LEVELS = 6;   // mips the materials read (256 .. 8), as in a 256 PMREM
const FAR = 600;    // beyond this the reflection is sky and haze anyway; halves the draws of a face

/**
 * A live reflection probe for the player's car: a 256² cube of the scenery around the car (sky, terrain, trees,
 * buildings, trackside, the road), one face drawn per frame (every second frame on the low setting). Instead
 * of a GGX prefilter (about 2.6 ms on an RTX 3050) the cube's own mip chain stands in for the rough levels, and
 * the texture is flagged as a PMREM so paint and glass sample it exactly like the sky's. The world keeps the sky.
 */
export class CarProbe {
  private readonly cube = new THREE.WebGLCubeRenderTarget(SIZE, {
    type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  });
  private readonly cameras: THREE.CubeCamera;
  private face = 0;
  private frame = 0;
  private whole = false;
  private enabledFlag = false;
  /** draw a face every n-th frame */
  every = 1;
  /** last update's submit time, ms (CPU) */
  lastMs = 0;

  constructor(renderer: THREE.WebGLRenderer, private readonly scene: THREE.Scene) {
    void renderer;
    this.cameras = new THREE.CubeCamera(0.3, FAR, this.cube);
    for (const c of this.cameras.children) { c.layers.set(REFLECT_LAYER); c.layers.enable(PROBE_LAYER); }
    this.cube.texture.name = 'car-probe';
  }

  get enabled() { return this.enabledFlag; }
  set enabled(on: boolean) {
    if (on === this.enabledFlag) return;
    this.enabledFlag = on;
    this.whole = false;
    this.face = 0;
    if (on) this.tag();
    else this.assign(null);
  }

  /** tag the road meshes for the probe cameras (the track is built once, before the post chain) */
  private tag() {
    this.scene.traverse((o) => { if (PROBE_PROPS.has(o.name)) o.layers.enable(PROBE_LAYER); });
  }

  private assign(tex: THREE.Texture | null) {
    for (const m of probeMaterials) if (m.envMap !== tex) m.envMap = tex;
  }

  /** draw this frame's face from `at` (the car's centre); the mips follow at the end of each turn */
  update(renderer: THREE.WebGLRenderer, at: THREE.Vector3) {
    if (!this.enabledFlag) return;
    const whole = this.whole;
    if (whole && this.frame++ % this.every !== 0) return;
    const t0 = performance.now();
    const cams = this.cameras, tex = this.cube.texture;
    if (cams.coordinateSystem !== renderer.coordinateSystem) {
      cams.coordinateSystem = renderer.coordinateSystem;
      cams.updateCoordinateSystem();
    }
    cams.position.copy(at);
    cams.updateMatrixWorld(true);

    const prev = renderer.getRenderTarget(), prevFace = renderer.getActiveCubeFace(), prevMip = renderer.getActiveMipmapLevel();
    const autoShadow = renderer.shadowMap.autoUpdate;
    try {
      renderer.shadowMap.autoUpdate = false;
      // until the cube is whole (first frame, re-enabled) every face is drawn at once
      for (let i = whole ? 5 : 0; i < 6; i++) {
        tex.generateMipmaps = this.face === 5;
        renderer.setRenderTarget(this.cube, this.face);
        renderer.clear();
        renderer.render(this.scene, cams.children[this.face] as THREE.Camera);
        this.face = (this.face + 1) % 6;
      }
    } finally {
      renderer.setRenderTarget(prev, prevFace, prevMip);
      renderer.shadowMap.autoUpdate = autoShadow;
    }
    if (!tex.isPMREMTexture) {
      // described only after the target exists: with mip descriptors up front three would build a framebuffer per mip
      tex.isPMREMTexture = true;
      const mips = tex.mipmaps as unknown as { width: number; height: number }[];
      for (let l = 0; l < LEVELS; l++) mips.push({ width: SIZE >> l, height: SIZE >> l });
    }
    // every turn, so a swapped car's new materials pick it up too
    if (this.face === 0) this.assign(tex);
    this.whole = true;
    this.lastMs = performance.now() - t0;
  }

  dispose() {
    this.assign(null);
    this.cube.dispose();
  }
}

/** the frame-to-frame probe centre: the car body's middle, about a metre up */
export function probeCentre(root: THREE.Object3D, out: THREE.Vector3) {
  return root.getWorldPosition(out).add(_lift);
}
const _lift = new THREE.Vector3(0, 0.75, 0);
