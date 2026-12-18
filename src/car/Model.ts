import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { ModelConfig } from './config';
import type { Vehicle } from './Vehicle';
import { paintMaterial, glassMaterial, suedeMaterial } from './materials';
import { cabinFaceMask, cabinCutMask } from './cabinTrim';
import { LIVERIES, DEFAULT_LIVERY, liveryAtlas, type Livery } from './livery';

type Vec3 = [number, number, number];

interface WheelRig {
  pivot: THREE.Group;          // at the wheel centre: steer (y) + suspension travel
  spin: THREE.Object3D;        // the model's wheel node: base rotation * spin about the axle
  base: THREE.Quaternion;
  rest: THREE.Vector3;
  disc: THREE.MeshStandardMaterial | null;
}

const _q = new THREE.Quaternion();
const X_AXIS = new THREE.Vector3(1, 0, 0);

/**
 * The exterior: loads the GLB (Draco), swaps its flat materials for PBR ones (clearcoat paint
 * with flake, reflective glass, rubber, machined rims, cast-iron discs that glow when hot,
 * emissive head, tail and brake lights) and rigs the wheels for spin, steer and travel.
 * Material assignment goes by the GLB's material and node names from the config, so a
 * different car only needs a different ModelConfig.
 */
export class CarModel {
  readonly root = new THREE.Group();
  readonly wheelPos: Vec3[] = [];
  readonly paint: THREE.MeshPhysicalMaterial;
  readonly glass: THREE.MeshPhysicalMaterial;
  readonly livery: Livery;
  private readonly wheels: WheelRig[] = [];
  private readonly brakeLights: THREE.MeshStandardMaterial[] = [];
  private readonly tailLights: THREE.MeshStandardMaterial[] = [];
  private brakeGlow = 0;
  loaded = false;

  constructor(private readonly cfg: ModelConfig) {
    this.root.name = 'car-model';
    this.livery = LIVERIES[cfg.livery ?? DEFAULT_LIVERY] ?? LIVERIES[DEFAULT_LIVERY];
    const atlas = liveryAtlas(this.livery);
    this.paint = paintMaterial(cfg.paint, this.livery, atlas);
    this.glass = glassMaterial(0x1a2026, 0.22, atlas && cfg.banner ? { texture: atlas.banner, shape: cfg.banner } : undefined);
  }

  async load(base: string, shadows: boolean): Promise<void> {
    const cfg = this.cfg;
    let scene: THREE.Object3D;
    try {
      const draco = new DRACOLoader();
      draco.setDecoderPath(base + 'draco/');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      const gltf = await loader.loadAsync(base + cfg.url);
      draco.dispose();
      scene = gltf.scene;
    } catch (err) {
      console.warn('[car] model failed to load, using a stand-in body', err);
      this.buildStandIn(shadows);
      return;
    }
    scene.updateMatrixWorld(true);
    this.root.add(scene);

    // hide the road-car interior: the procedural GT3 cockpit replaces it
    // (GLTFLoader sanitizes names: spaces become underscores, duplicates get _1, _2 ...)
    const norm = (n: string) => n.replace(/\s+/g, '_').replace(/_\d+$/, '');
    const hide = new Set(cfg.cockpitHide.map(norm));
    scene.traverse((o) => { if (hide.has(norm(o.name))) o.visible = false; });

    const mats = this.makeMaterials();
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const old = mesh.material as THREE.Material;
      const name = mesh.name.replace(/_\d+$/, '');
      const matName = old?.name ?? '';
      const m = this.pick(name, matName, mats, mesh);
      if (m) mesh.material = m;
      mesh.castShadow = shadows && !this.isGlass(matName);
      mesh.receiveShadow = false;
    });

    this.bakeToCarSpace(scene);
    this.trimCabin();

    // wheels: wrap each wheel node in a pivot at its centre
    for (let i = 0; i < 4; i++) {
      const node = scene.getObjectByName(cfg.wheelNodes[i]);
      if (!node) throw new Error('wheel node missing: ' + cfg.wheelNodes[i]);
      const rest = new THREE.Vector3();
      node.getWorldPosition(rest);
      this.root.worldToLocal(rest);
      const pivot = new THREE.Group();
      pivot.name = 'pivot_' + cfg.wheelNodes[i];
      pivot.position.copy(rest);
      this.root.add(pivot);
      const base = node.getWorldQuaternion(new THREE.Quaternion());
      pivot.add(node);
      node.position.set(0, 0, 0);
      node.quaternion.copy(base);
      node.scale.set(1, 1, 1);
      // a per-wheel disc material so each can glow on its own
      let disc: THREE.MeshStandardMaterial | null = null;
      node.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && /^brake/.test(mesh.name)) {
          disc = (mesh.material as THREE.MeshStandardMaterial).clone();
          mesh.material = disc;
        }
      });
      this.wheels.push({ pivot, spin: node, base, rest, disc });
      this.wheelPos.push([rest.x, rest.y, rest.z]);
    }
    this.loaded = true;
  }

  /**
   * Body faces that look into the cabin get interior trim instead of paint, and the road car's
   * own interior bits (vents, trims, switches) inside the cabin are dropped.
   */
  private trimCabin() {
    const scene = this.root;
    const wheelNodes = new Set(this.cfg.wheelNodes.map((n) => scene.getObjectByName(n)).filter(Boolean));
    const trim = suedeMaterial(0x5a5a5e);
    const tmp = new THREE.Vector3();
    const inv = new THREE.Matrix4().copy(scene.matrixWorld).invert();
    const toCar = new THREE.Matrix4();
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (let a: THREE.Object3D | null = mesh; a; a = a.parent) if (wheelNodes.has(a)) return;
      const mat = mesh.material as THREE.Material;
      if (mat === this.glass || Array.isArray(mesh.material)) return;
      const geo = mesh.geometry;
      const pa = geo.attributes.position;
      const pos = new Float32Array(pa.count * 3);
      toCar.multiplyMatrices(inv, mesh.matrixWorld);
      for (let i = 0; i < pa.count; i++) {
        tmp.fromBufferAttribute(pa, i).applyMatrix4(toCar);
        pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y; pos[i * 3 + 2] = tmp.z;
      }
      const index = geo.index ? (geo.index.array as ArrayLike<number>) : null;
      const vi = (t: number, k: number) => (index ? index[t * 3 + k] : t * 3 + k);
      if (mat === this.paint) {
        const mask = cabinFaceMask(pos, index);
        const n = mask.reduce((a, b) => a + b, 0);
        if (!n) return;
        const out: number[] = [], inner: number[] = [];
        for (let t = 0; t < mask.length; t++) (mask[t] ? inner : out).push(vi(t, 0), vi(t, 1), vi(t, 2));
        geo.setIndex([...out, ...inner]);
        geo.clearGroups();
        geo.addGroup(0, out.length, 0);
        geo.addGroup(out.length, inner.length, 1);
        mesh.material = [this.paint, trim];
      } else {
        const mask = cabinCutMask(pos, index, this.cfg.cabin);
        const n = mask.reduce((a, b) => a + b, 0);
        if (!n) return;
        if (n === mask.length) { mesh.visible = false; return; }
        const keep: number[] = [];
        for (let t = 0; t < mask.length; t++) if (!mask[t]) keep.push(vi(t, 0), vi(t, 1), vi(t, 2));
        geo.setIndex(keep);
      }
    });
  }

  /**
   * Paint and glass meshes get their transform baked into the geometry and hang straight off the
   * root, so their vertex positions are car space: the livery and the windscreen banner are
   * painted from those positions (the same space the cockpit's hard top is built in).
   */
  private bakeToCarSpace(scene: THREE.Object3D) {
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    const list: THREE.Mesh[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material === this.paint || m.material === this.glass)) list.push(m);
    });
    for (const m of list) {
      m.geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
      this.root.add(m);
      m.position.set(0, 0, 0);
      m.quaternion.identity();
      m.scale.set(1, 1, 1);
      m.updateMatrixWorld(true);
    }
  }

  private isGlass(matName: string) {
    return this.cfg.glassMaterials.includes(matName);
  }

  private makeMaterials() {
    const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
    return {
      tyre: std({ color: 0x141414, roughness: 0.86, metalness: 0 }),
      rim: new THREE.MeshPhysicalMaterial({ color: 0x24262a, roughness: 0.3, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
      disc: std({ color: 0x5c5f63, roughness: 0.52, metalness: 0.9, emissive: 0xff3a08, emissiveIntensity: 0 }),
      metal: std({ color: 0x8f9398, roughness: 0.3, metalness: 1 }),
      chrome: std({ color: 0xe2e4e6, roughness: 0.06, metalness: 1 }),
      plastic: std({ color: 0x18181a, roughness: 0.55, metalness: 0 }),
      grille: std({ color: 0x0a0a0b, roughness: 0.6, metalness: 0.2 }),
      lock: std({ color: 0xc0281e, roughness: 0.28, metalness: 1 }),
      titanium: std({ color: 0x9c9ea3, roughness: 0.28, metalness: 1 }),
      tail: std({ color: 0x2a0202, roughness: 0.18, metalness: 0, emissive: 0xff1a0a, emissiveIntensity: 1.4 }),
      brake: std({ color: 0x220202, roughness: 0.18, metalness: 0, emissive: 0xff1006, emissiveIntensity: 0.15 }),
      head: new THREE.MeshPhysicalMaterial({ color: 0xc8d0dc, roughness: 0.05, metalness: 0.2, clearcoat: 1, emissive: 0xfff1de, emissiveIntensity: 1.6 }),
      drl: std({ color: 0xf0f0f0, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 3 }),
      dark: std({ color: 0x1b1b1d, roughness: 0.6, metalness: 0.1 }),
    };
  }

  private pick(name: string, matName: string, m: ReturnType<CarModel['makeMaterials']>, mesh: THREE.Mesh): THREE.Material | null {
    const cfg = this.cfg;
    if (cfg.paintMaterials.includes(matName)) return this.paint;
    if (cfg.glassMaterials.includes(matName)) return this.glass;
    switch (matName) {
      case 'Tires': return name === 'tire' ? m.tyre : m.grille;
      case 'metal_gray':
        if (/^brake/.test(name)) return m.disc;
        if (/^(wheel|rim)/.test(name)) return m.rim;
        return m.metal;
      case 'metal_chrome': return m.chrome;
      case 'plastic_gray': return m.plastic;
      case 'Taillight_Glass':
        if (name === 'brakes') { const b = m.brake.clone(); this.brakeLights.push(b); return b; }
        { const t = m.tail.clone(); this.tailLights.push(t); return t; }
      case 'Projector_Glass': return m.head;
      case 'Turn_Signal_LED': return m.drl;
      case 'Ferrari_Yellow': return name === 'centre' ? m.lock : m.dark;
      case 'Interior_dark': return name === 'nuts' ? m.titanium : m.dark;
      case 'Interior_light': return m.dark;
      default: break;
    }
    void mesh;
    return null;
  }

  /** a box-and-cylinders car so a missing model never stops the game */
  private buildStandIn(shadows: boolean) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.75, 4.4).translate(0, 0.62, 0), this.paint); // car space for the livery
    body.castShadow = shadows;
    this.root.add(body);
    const tyre = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.86 });
    const pos: Vec3[] = [[-0.84, 0.36, -1.155], [0.83, 0.36, -1.154], [-0.82, 0.36, 1.495], [0.82, 0.36, 1.496]];
    for (const p of pos) {
      const pivot = new THREE.Group();
      pivot.position.set(p[0], p[1], p[2]);
      const g = new THREE.CylinderGeometry(0.36, 0.36, 0.3, 24);
      g.rotateZ(Math.PI / 2);
      const w = new THREE.Mesh(g, tyre);
      w.castShadow = shadows;
      pivot.add(w);
      this.root.add(pivot);
      this.wheels.push({ pivot, spin: w, base: new THREE.Quaternion(), rest: new THREE.Vector3(...p), disc: null });
      this.wheelPos.push(p);
    }
    this.loaded = true;
  }

  /** wheels and lights for this frame */
  update(vehicle: Vehicle, brake: number, dt: number) {
    for (let i = 0; i < this.wheels.length; i++) {
      const r = this.wheels[i];
      const wv = vehicle.wheelVisual(i);
      r.pivot.position.set(r.rest.x, r.rest.y + wv.d, r.rest.z);
      r.pivot.rotation.set(0, -wv.steer, 0);
      _q.setFromAxisAngle(X_AXIS, -wv.spin);
      r.spin.quaternion.copy(_q).multiply(r.base);
      if (r.disc) r.disc.emissiveIntensity = Math.max(0, wv.heat - 0.7) * 1.6;
    }
    this.brakeGlow += ((brake > 0.05 ? 1 : 0) - this.brakeGlow) * Math.min(1, dt * 30);
    for (const b of this.brakeLights) b.emissiveIntensity = 0.15 + 9 * this.brakeGlow;
    for (const t of this.tailLights) t.emissiveIntensity = 1.4 + 2.5 * this.brakeGlow;
  }
}
