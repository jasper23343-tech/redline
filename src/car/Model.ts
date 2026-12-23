import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { ModelConfig } from './config';
import type { Vehicle } from './Vehicle';
import { paintMaterial, glassMaterial, suedeMaterial } from './materials';
import { cabinFaceMask, cabinCutMask } from './cabinTrim';
import { LIVERIES, DEFAULT_LIVERY, liveryAtlas, liveryUniforms, liveryImage, type Livery, type LiveryAtlas } from './livery';
import { tyreSag, tyreWobble } from './Damage';
import { gt3Kit, raceWheel } from './gt3Kit';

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
 * The livery uniforms a paint material compiles with. paintMaterial keeps them in its onBeforeCompile
 * closure and assigns the same objects to every program, so running the hook on a stand-in shader hands
 * back those objects: setting their values recolours the car without a new program.
 */
function liveryUniformsOf(m: THREE.Material): Record<string, THREE.IUniform> | null {
  const sh = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: '', fragmentShader: '' };
  m.onBeforeCompile(sh as unknown as THREE.WebGLProgramParametersWithUniforms, null as unknown as THREE.WebGLRenderer);
  return sh.uniforms.lvBase ? sh.uniforms : null;
}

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
  livery: Livery;
  /** decal atlas + windscreen banner textures (null without a DOM), and the paint's live livery uniforms */
  private readonly atlas: LiveryAtlas | null;
  private readonly lvU: Record<string, THREE.IUniform> | null;
  private readonly wheels: WheelRig[] = [];
  private readonly brakeLights: THREE.MeshStandardMaterial[] = [];
  private readonly tailLights: THREE.MeshStandardMaterial[] = [];
  /** tail lamps that are brake lights too (one mesh for both) */
  private readonly rearLamps: THREE.MeshStandardMaterial[] = [];
  /** the model's own cabin (cockpitHide nodes of an ownCabin model): shown outside the cockpit view */
  private readonly cabinNodes: THREE.Object3D[] = [];
  private readonly cabinMats: THREE.Material[] = [];
  private readonly cabinPaint: THREE.Mesh[] = [];
  private readonly cabinTrim = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.85, side: THREE.DoubleSide });
  private brakeGlow = 0;
  private headMat: THREE.MeshPhysicalMaterial | null = null;
  /** headlamp centres in car space, left then right (the spot lights sit here) */
  readonly headPos: Vec3[] = [];
  /** front-most point of the body (car space z) */
  noseZ = -2.3;
  /** 0..1: head and tail lights on */
  lights = 0;
  loaded = false;
  private kit: THREE.Object3D | null = null;

  constructor(private readonly cfg: ModelConfig) {
    this.root.name = 'car-model';
    this.livery = LIVERIES[cfg.livery ?? DEFAULT_LIVERY] ?? LIVERIES[DEFAULT_LIVERY];
    const atlas = liveryAtlas(this.livery);
    this.paint = paintMaterial(cfg.paint, this.livery, atlas, { fit: cfg.liveryFit, inner: cfg.ownCabin });
    this.atlas = atlas;
    this.lvU = liveryUniformsOf(this.paint);
    this.glass = glassMaterial(0x1a2026, 0.22, atlas && cfg.banner ? { texture: atlas.banner, shape: cfg.banner } : undefined);
  }

  async load(base: string, shadows: boolean): Promise<void> {
    const cfg = this.cfg;
    let scene: THREE.Object3D;
    try {
      draco ??= new DRACOLoader().setDecoderPath(base + 'draco/'); // kept: a swap back would start its workers again
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      loader.setMeshoptDecoder(MeshoptDecoder);
      const url = base + cfg.url;
      const gltf = await loader.parseAsync(await modelFile(url), url.slice(0, url.lastIndexOf('/') + 1));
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
    // (a model with its own cabin keeps it, and swaps it for the procedural cockpit in the cockpit view)
    const hide = new Set(cfg.cockpitHide.map(norm));
    scene.traverse((o) => {
      if (!hide.has(norm(o.name))) return;
      if (cfg.ownCabin) this.cabinNodes.push(o);
      else o.visible = false;
    });

    const mats = this.makeMaterials();
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const old = mesh.material as THREE.Material;
      const name = mesh.name.replace(/_\d+$/, '');
      const matName = old?.name ?? '';
      const m = this.pick(name, matName, mats, mesh);
      if (m) mesh.material = m;
      mesh.castShadow = shadows && mesh.material !== this.glass;
      mesh.receiveShadow = false;
    });

    this.bakeToCarSpace(scene);
    if (cfg.ownCabin) this.splitCabin();
    else this.trimCabin();
    if (cfg.gt3Kit) this.root.add(this.kit = gt3Kit({ paint: this.paint, rim: mats.rim }, shadows));
    if (cfg.tailLens !== undefined) this.tailLensFromGlass(cfg.tailLens, mats);
    this.headMat = mats.head;
    this.findHeadlamps(scene, mats.head);
    if(cfg.endurance){
      const housing=new THREE.MeshStandardMaterial({color:0x15191c,roughness:.36});
      const lens=new THREE.MeshBasicMaterial({color:0xffdf7b});
      for(const side of [-1,1]){
        const pod=new THREE.Mesh(new THREE.BoxGeometry(.324,.088,.19),housing);
        pod.position.set(side*.343,.28,this.noseZ+.062);
        for(let j=0;j<6;j++){
          const light=new THREE.Mesh(new THREE.BoxGeometry(.039,.052,.012),lens);
          light.position.set((j-2.5)*.049,0,-.098);
          pod.add(light);
        }
        this.root.add(pod);
      }
    }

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
      if (cfg.gt3Kit) raceWheel(node, rest.x < 0 ? -1 : 1, mats.raceRim, mats.nut, shadows);
      // a per-wheel disc material so each can glow on its own
      let disc: THREE.MeshStandardMaterial | null = null;
      node.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && /^brake/.test(mesh.name)) {
          disc = (mesh.material as THREE.MeshStandardMaterial).clone();
          mesh.material = disc;
        }
      });
      // discs and calipers modelled outside the wheel node (body meshes brake_disc_xx, caliper_xx) steer and
      // travel with the wheel but do not spin; the disc glows with this corner's heat
      const corner = cfg.wheelNodes[i].replace(/^wheel_/, '');
      for (const part of ['brake_disc_' + corner, 'caliper_' + corner]) {
        const mesh = scene.getObjectByName(part) as THREE.Mesh | undefined;
        if (!mesh?.isMesh) continue;
        pivot.attach(mesh);
        if (part.startsWith('brake_disc')) {
          disc = mats.disc.clone();
          mesh.material = disc;
        }
      }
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
      const toCar = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
      // quantized attributes (meshopt / KHR_mesh_quantization: normalized int16 positions scaled by the
      // node) cannot hold car-space metres: widen them to float before baking
      for (const name of ['position', 'normal']) {
        const a = m.geometry.getAttribute(name) as THREE.BufferAttribute | undefined;
        if (!a || a.array instanceof Float32Array) continue;
        const f = new Float32Array(a.count * 3);
        for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
        m.geometry.setAttribute(name, new THREE.BufferAttribute(f, 3));
      }
      m.geometry.applyMatrix4(toCar);
      // a mirroring transform turns the faces inside out once baked: put the winding back
      if (toCar.determinant() < 0) flipWinding(m.geometry);
      this.root.add(m);
      m.position.set(0, 0, 0);
      m.quaternion.identity();
      m.scale.set(1, 1, 1);
      m.updateMatrixWorld(true);
    }
  }

  private makeMaterials() {
    const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
    return {
      tyre: std({ color: 0x141414, roughness: 0.86, metalness: 0 }),
      rim: new THREE.MeshPhysicalMaterial({ color: 0x24262a, roughness: 0.3, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
      raceRim: std({ color: 0x55585d, roughness: 0.34, metalness: 0.9, side: THREE.DoubleSide }),
      nut: std({ color: 0xe0a400, roughness: 0.35, metalness: 0.5 }),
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
      none: new THREE.MeshBasicMaterial({ visible: false }),
    };
  }

  private pick(name: string, matName: string, m: ReturnType<CarModel['makeMaterials']>, mesh: THREE.Mesh): THREE.Material | THREE.Material[] | null {
    const cfg = this.cfg;
    if (cfg.paintMaterials.includes(matName)) return this.paint;
    if (cfg.glassMaterials.includes(matName)) return this.glass;
    if (cfg.ownCabin) {
      // the GT3 models: one material palette, parts told apart by mesh name
      if (cfg.paintMaterials.includes(name)) return this.paint;
      if (cfg.glassMaterials.includes(name)) return this.glass;
      if (name === 'headlight') return this.splitHeadlight(mesh, m.head, m.none);
      if (name === 'taillight') { const t = m.brake.clone(); this.rearLamps.push(t); return t; }
      if (/^wheel_.*_tyre$/.test(name)) return m.tyre;
      return null;
    }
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

  /** centres of the projector glass (one mesh may hold both), split per vertex into the left and right lamp */
  private findHeadlamps(scene: THREE.Object3D, head: THREE.Material) {
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    const sides = [new THREE.Box3(), new THREE.Box3()], m = new THREE.Matrix4(), v = new THREE.Vector3();
    const headZ = this.cfg.headZ ?? Infinity;
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const mat = mesh.material;
      if (!mesh.isMesh || (mat !== head && !(Array.isArray(mat) && mat[0] === head))) return;
      m.multiplyMatrices(inv, mesh.matrixWorld);
      const pos = mesh.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m);
        if (v.z < headZ) sides[v.x < 0 ? 0 : 1].expandByPoint(v);
      }
    });
    this.headPos.length = 0;
    for (const s of sides) if (!s.isEmpty()) { s.getCenter(v); this.headPos.push([v.x, v.y, v.z]); }
    if (this.headPos.length !== 2) this.headPos.splice(0, this.headPos.length, [-0.62, 0.62, -2.1], [0.62, 0.62, -2.1]);
    // the nose: the beams start just ahead of it so they never light the car's own body
    this.noseZ = new THREE.Box3().setFromObject(this.root).min.z;
  }

  /**
   * The headlight mesh of the GT3 models also holds bits further back (the windscreen's top strip, cabin and
   * roof lamps): only the part ahead of cfg.headZ is the headlamps, the rest is not drawn (from the cockpit
   * the strip reads as a line across the windscreen).
   */
  private splitHeadlight(mesh: THREE.Mesh, head: THREE.Material, own: THREE.Material): THREE.Material | THREE.Material[] {
    const z = this.cfg.headZ;
    if (z === undefined) return head;
    mesh.updateWorldMatrix(true, false);
    const toCar = new THREE.Matrix4().copy(this.root.matrixWorld).invert().multiply(mesh.matrixWorld);
    return splitFaces(mesh.geometry, toCar, (c) => c.z < z) ? [head, own] : head;
  }

  /** a model without tail-lamp meshes: its glass behind z is the lamp lens (lit like a tail and brake lamp) */
  private tailLensFromGlass(z: number, m: ReturnType<CarModel['makeMaterials']>) {
    const lamp = m.brake.clone();
    lamp.side = THREE.DoubleSide;
    this.rearLamps.push(lamp);
    for (const mesh of this.root.children as THREE.Mesh[]) {
      if (!mesh.isMesh || mesh.material !== this.glass) continue;
      // glass hangs off the root in car space (bakeToCarSpace)
      if (splitFaces(mesh.geometry, new THREE.Matrix4(), (c) => c.z < z)) mesh.material = [this.glass, lamp];
    }
  }

  /**
   * From the driver's seat an ownCabin model's own cabin gives way to the procedural cockpit: faces of the
   * non-paint meshes inside the cabin below the waist (dash, tunnel, seats) are not drawn, and paint faces in
   * the cabin that turn towards the driver (door and roof skins) are dark trim. Other views keep the model.
   */
  private splitCabin() {
    const c = this.cfg.cabin, eye = this.cfg.eye;
    const [bz, by] = c.screenBase, [tz, ty] = c.screenTop;
    const slope = (ty - by) / (tz - bz);
    const inCabin = (p: THREE.Vector3, halfWidth: number, top: number) =>
      Math.abs(p.x) < halfWidth && p.y > c.floorY && p.y < top && p.z > bz + 0.02 && p.z < c.rearZ + 0.1 &&
      !(p.z < tz && p.y > by + slope * (p.z - bz) - 0.006); // the cowl under the windscreen stays
    const driver = new THREE.Vector3(0, eye[1], eye[2]);
    const d = new THREE.Vector3();
    const skip = new Set<THREE.Object3D>(this.cabinNodes);
    for (const n of this.cfg.wheelNodes) { const o = this.root.getObjectByName(n); if (o) skip.add(o); }
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    const meshes: THREE.Mesh[] = [];
    this.root.traverse((o) => {
      for (let a: THREE.Object3D | null = o; a; a = a.parent) if (skip.has(a)) return;
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && !Array.isArray(mesh.material) && mesh.material !== this.glass && !/^(brake_disc|caliper)_/.test(mesh.name)) meshes.push(mesh);
    });
    for (const mesh of meshes) {
      const mat = mesh.material as THREE.Material;
      const toCar = inv.clone().multiply(mesh.matrixWorld);
      if (mat === this.paint) {
        const inner = (p: THREE.Vector3, n: THREE.Vector3) => inCabin(p, c.halfWidth + 0.15, c.roofY + 0.05) && n.dot(d.subVectors(p, driver)) < 0;
        if (splitFaces(mesh.geometry, toCar, inner)) {
          mesh.material = [this.paint, this.paint];
          this.cabinPaint.push(mesh);
        }
      } else if (splitFaces(mesh.geometry, toCar, (p) => inCabin(p, c.halfWidth, by + 0.12))) {
        const own = mat.clone();
        mesh.material = [own, mat];
        this.cabinMats.push(own);
      }
    }
  }

  /** the model's own cabin is shown everywhere but the cockpit view (ownCabin models) */
  setInterior(inside: boolean) {
    if (this.kit) this.kit.visible = !inside;
    for (const o of this.cabinNodes) o.visible = !inside;
    for (const m of this.cabinMats) m.visible = !inside;
    for (const mesh of this.cabinPaint) (mesh.material as THREE.Material[])[0] = inside ? this.cabinTrim : this.paint;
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
    this.headPos.push([-0.62, 0.62, -2.15], [0.62, 0.62, -2.15]);
    this.loaded = true;
  }

  /**
   * A team's colours and livery on this body: the paint's livery uniforms take the new colours and the
   * decal atlas and windscreen banner textures are redrawn in place, so no new shader program compiles.
   * `paint` is the body colour of a material without a livery field (the livery colours rule otherwise).
   * `hiRes`: a painted livery loads its 4096 picture (the player's car) rather than the 2048 one.
   */
  repaint(paint: number, livery: Livery, hiRes = false): void {
    this.livery = livery;
    const u = this.lvU;
    if (!u) { this.paint.color.setHex(paint); return; }
    // a painted livery takes over once its picture is in; until then the colour field stands in
    u.lvAtlas.value = this.atlas?.texture ?? null;
    u.lvUseAtlas.value = this.atlas ? 1 : 0;
    if (livery.image) {
      liveryImage(livery.image, hiRes).then((tex) => {
        if (this.livery !== livery) return;
        u.lvAtlas.value = tex;
        u.lvUseAtlas.value = 2;
      }, (err) => console.warn('[car] livery image failed', err));
    }
    const nu = liveryUniforms(livery, null) as unknown as Record<string, THREE.IUniform>;
    for (const k of ['lvBase', 'lvPrimary', 'lvBand', 'lvAccent', 'lvPin', 'lvLower', 'lvSweep', 'lvZones', 'lvTail']) {
      (u[k].value as THREE.Color | THREE.Vector4).copy(nu[k].value);
    }
    this.paint.metalness = livery.metalness;
    const old = this.atlas, fresh = old ? liveryAtlas(livery) : null;
    if (!old || !fresh) return;
    // the bound textures keep their identity (the glass banner uniform is not reachable); they take the
    // new canvases, and the stand-in textures liveryAtlas made are dropped (never uploaded)
    const swap = () => {
      old.texture.image = fresh.texture.image; old.texture.needsUpdate = true;
      old.banner.image = fresh.banner.image; old.banner.needsUpdate = true;
    };
    swap();
    fresh.texture.dispose(); fresh.banner.dispose();
    // liveryAtlas redraws its canvases once the web fonts are in: upload again after that
    document.fonts?.ready.then(() => setTimeout(swap, 0), () => {});
  }

  /** wheels and lights for this frame */
  update(vehicle: Vehicle, brake: number, dt: number) {
    for (let i = 0; i < this.wheels.length; i++) {
      const r = this.wheels[i];
      const wv = vehicle.wheelVisual(i);
      const h = vehicle.tyreHealth[i];
      if (h < 1) {
        // a deflated tyre: the rim sits low with the tread spread flat under it (the bottom of the drawn
        // tyre goes into the road), bulging and wobbling once a turn as the shreds go round. The physics
        // hub is `drop` low (an effective support drop); the drawn rim sits `sag` low.
        const R = vehicle.wheels[i].radius, sag = tyreSag(h);
        const sy = 1 - 0.4 * sag / R;
        r.pivot.position.set(r.rest.x, r.rest.y + wv.d + vehicle.damage.drop[i] - sag, r.rest.z);
        r.pivot.rotation.set(0, -wv.steer, tyreWobble(h) * 5 * Math.sin(wv.spin) * (r.rest.x < 0 ? -1 : 1));
        r.pivot.scale.set(1 + 0.6 * sag / R, sy, 1 + 0.25 * sag / R);
      } else {
        r.pivot.position.set(r.rest.x, r.rest.y + wv.d, r.rest.z);
        r.pivot.rotation.set(0, -wv.steer, 0);
        if (r.pivot.scale.y !== 1) r.pivot.scale.set(1, 1, 1);
      }
      _q.setFromAxisAngle(X_AXIS, -wv.spin);
      r.spin.quaternion.copy(_q).multiply(r.base);
      if (r.disc) r.disc.emissiveIntensity = Math.max(0, wv.heat - 0.7) * 1.6;
    }
    this.brakeGlow += ((brake > 0.05 ? 1 : 0) - this.brakeGlow) * Math.min(1, dt * 30);
    const L = this.lights;
    if (this.headMat) this.headMat.emissiveIntensity = 1.6 + 2.2 * L;
    for (const b of this.brakeLights) b.emissiveIntensity = 0.15 + 2 * L + 9 * this.brakeGlow;
    for (const t of this.tailLights) t.emissiveIntensity = 1.4 + 2.4 * L + 2.5 * this.brakeGlow;
    for (const t of this.rearLamps) t.emissiveIntensity = 0.6 + 1.6 * L + 3.2 * this.brakeGlow;
  }
}

function flipWinding(geo: THREE.BufferGeometry) {
  if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
  const ix = geo.index!;
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); }
  ix.needsUpdate = true;
}

/**
 * Reorders a mesh's triangles into two groups: those whose centroid (in the space `m` maps to) passes
 * `first`, then the rest; material index 0 and 1. Returns false when every face falls in one group.
 */
/**
 * Model files by url, fetched once per visit: swapping back to a car parses it again (the load pass edits
 * the geometry in place, so a parsed scene cannot be shared) but does not download it again.
 */
const files = new Map<string, Promise<ArrayBuffer>>();
let draco: DRACOLoader | null = null;
function modelFile(url: string): Promise<ArrayBuffer> {
  let f = files.get(url);
  if (!f) {
    f = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
      return r.arrayBuffer();
    });
    f.catch(() => files.delete(url));
    files.set(url, f);
  }
  return f;
}

/**
 * Frees the GPU side of what the `old` objects held (geometry, materials and their textures) that nothing
 * still in `scene` uses: materials and textures are shared through caches (paint, tyres, the environment
 * map), and disposing one in use would only make it compile or upload again on the next frame.
 */
export function disposeUnused(old: THREE.Object3D[], scene: THREE.Scene) {
  const texturesOf = (m: THREE.Material) => Object.values(m).filter((v): v is THREE.Texture => !!(v as THREE.Texture)?.isTexture);
  const meshMats = (o: THREE.Mesh) => (Array.isArray(o.material) ? o.material : [o.material]);
  const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>(), texs = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    geos.add(m.geometry);
    for (const mat of meshMats(m)) { mats.add(mat); for (const t of texturesOf(mat)) texs.add(t); }
  });
  for (const t of [scene.environment, scene.background]) if ((t as THREE.Texture)?.isTexture) texs.add(t as THREE.Texture);
  for (const root of old) root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (!geos.has(m.geometry)) { m.geometry.dispose(); geos.add(m.geometry); }
    for (const mat of meshMats(m)) {
      if (mats.has(mat)) continue;
      mats.add(mat);
      for (const t of texturesOf(mat)) if (!texs.has(t)) { t.dispose(); texs.add(t); }
      mat.dispose();
    }
  });
}

function splitFaces(geo: THREE.BufferGeometry, m: THREE.Matrix4, first: (c: THREE.Vector3, n: THREE.Vector3) => boolean): boolean {
  const pa = geo.attributes.position, na = geo.attributes.normal;
  const idx = geo.index;
  const n = (idx ? idx.count : pa.count) / 3;
  const vi = (t: number, k: number) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
  const a: number[] = [], b: number[] = [];
  const c = new THREE.Vector3(), v = new THREE.Vector3(), nm = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(m);
  for (let t = 0; t < n; t++) {
    c.set(0, 0, 0);
    nm.set(0, 0, 0);
    for (let k = 0; k < 3; k++) {
      c.add(v.fromBufferAttribute(pa, vi(t, k)));
      if (na) nm.add(v.fromBufferAttribute(na, vi(t, k)));
    }
    c.multiplyScalar(1 / 3).applyMatrix4(m);
    nm.applyMatrix3(normalMatrix).normalize();
    (first(c, nm) ? a : b).push(vi(t, 0), vi(t, 1), vi(t, 2));
  }
  if (!a.length || !b.length) return false;
  geo.setIndex([...a, ...b]);
  geo.clearGroups();
  geo.addGroup(0, a.length, 0);
  geo.addGroup(a.length, b.length, 1);
  return true;
}
