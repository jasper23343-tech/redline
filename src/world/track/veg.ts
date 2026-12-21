import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import type { TrackModel } from './model';
import type { PhotoAsset } from './photo';
import type { SharedUniforms } from './materials';
import { rng } from './util';
import { circuitOf } from '../circuits';

/**
 * Verge dressing from photo-scanned Poly Haven plants and rocks (meshopt GLBs), drawn only within the grass
 * distance (0 = off). Two instanced meshes per model: the scan itself near the car and a simplified copy
 * further out. Placements are generated per ~80 m cell as cells come into range; the instance buffers are
 * refilled from them when the car or the view direction moves. A visible-triangle budget thins every kind
 * evenly. Models that fail to load are skipped; with none loaded the field draws nothing.
 */

type Zone = 'verge' | 'outer' | 'both';

interface VegKind {
  id: string;
  zone: Zone;
  per100: number;            // placements per 100 m of track per side, before the triangle budget
  cluster: number;           // instances per placement
  scale: [number, number];
  sway: number;              // wind amplitude (m at the top of the model)
  cast: boolean;             // casts shadows (also exempts it from view-cone culling, its shadow may be in view)
  reach: number;             // fraction of the grass distance it is drawn to
  sink: number;              // fraction of its height buried (rocks sit in the ground)
  variants: number;          // separate objects of the scanned set kept (each costs a draw call per LOD)
}

const KINDS: VegKind[] = [
  { id: 'grass_medium_02', zone: 'both', per100: 40, cluster: 1, scale: [0.8, 1.3], sway: 0.1, cast: false, reach: 0.75, sink: 0, variants: 2 },
  { id: 'grass_medium_01', zone: 'both', per100: 25, cluster: 1, scale: [0.8, 1.3], sway: 0.1, cast: false, reach: 0.6, sink: 0, variants: 2 },
  { id: 'dandelion_01', zone: 'verge', per100: 2, cluster: 2, scale: [0.8, 1.2], sway: 0.06, cast: false, reach: 0.45, sink: 0, variants: 1 },
  { id: 'celandine_01', zone: 'verge', per100: 8, cluster: 3, scale: [0.8, 1.2], sway: 0.05, cast: false, reach: 0.5, sink: 0, variants: 1 },
  { id: 'nettle_plant', zone: 'outer', per100: 5, cluster: 2, scale: [1.3, 2.1], sway: 0.08, cast: false, reach: 0.7, sink: 0, variants: 1 },
  { id: 'fern_02', zone: 'outer', per100: 10, cluster: 2, scale: [0.7, 1.2], sway: 0.06, cast: false, reach: 0.75, sink: 0, variants: 1 },
  { id: 'moss_01', zone: 'outer', per100: 20, cluster: 3, scale: [0.7, 1.4], sway: 0, cast: false, reach: 0.6, sink: 0, variants: 1 },
  { id: 'shrub_01', zone: 'outer', per100: 0.8, cluster: 1, scale: [1.4, 2.4], sway: 0.05, cast: true, reach: 1, sink: 0, variants: 1 },
  { id: 'shrub_02', zone: 'outer', per100: 2.5, cluster: 1, scale: [0.7, 1.1], sway: 0.05, cast: true, reach: 1, sink: 0, variants: 1 },
  { id: 'shrub_03', zone: 'outer', per100: 4, cluster: 1, scale: [1.4, 2.4], sway: 0.05, cast: true, reach: 1, sink: 0, variants: 1 },
  { id: 'shrub_04', zone: 'outer', per100: 2, cluster: 1, scale: [1.4, 2.4], sway: 0.05, cast: true, reach: 1, sink: 0, variants: 1 },
  { id: 'rock_moss_set_01', zone: 'outer', per100: 0.8, cluster: 1, scale: [0.6, 1.2], sway: 0, cast: true, reach: 1, sink: 0.15, variants: 2 },
  { id: 'rock_moss_set_02', zone: 'outer', per100: 0.8, cluster: 1, scale: [0.6, 1.2], sway: 0, cast: true, reach: 1, sink: 0.15, variants: 2 },
];

const CELL_SAMPLES = 40;          // ~80 m of track per placement cell
const LOD_NEAR = 26;              // m: full scan inside, simplified copy outside
const LOD_RATIO = 0.12;           // simplified triangle share
const TRI_BUDGET = 300_000;       // estimated visible triangles at a 120 m grass distance (scaled with distance)
const TEX_MAX = 512;              // texture size cap (a dozen 1k scans would cost ~200 MB of video memory)
const REFILL_MOVE = 3;            // m of focus movement before the instance buffers are refilled
const REFILL_TURN = Math.cos(THREE.MathUtils.degToRad(8));

interface Kind {
  def: VegKind;
  near: THREE.InstancedMesh;
  far: THREE.InstancedMesh | null;   // null when the scan is already light
  trisNear: number;
  trisFar: number;
}

interface Cell {
  index: number;
  i0: number; i1: number;
  center: THREE.Vector3;
  radius: number;
  /** per kind: x, y, z, rank (0..1, for density thinning), then the 16 matrix elements */
  placements: Float32Array[] | null;
}
const STRIDE = 20;

function shrink(tex: THREE.Texture | null | undefined) {
  const img = tex?.image as { width: number; height: number } | undefined;
  if (!tex || !img || !(img.width > TEX_MAX)) return;
  const c = document.createElement('canvas');
  c.width = TEX_MAX;
  c.height = Math.max(1, Math.round(img.height * TEX_MAX / img.width));
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(tex.image as CanvasImageSource, 0, 0, c.width, c.height);
  (tex.image as { close?: () => void }).close?.();
  tex.image = c;
  tex.needsUpdate = true;
}

/** wind sway + shrink-out toward the edge of the draw distance, shared by the colour and shadow passes */
function vertexMod(def: VegKind, height: number, U: SharedUniforms) {
  const f0 = (0.72 * def.reach).toFixed(3), f1 = def.reach.toFixed(3);
  const amp = def.sway.toFixed(3), H = Math.max(0.2, height).toFixed(3);
  const key = `redline-veg-${f0}-${f1}-${amp}-${H}`;
  const apply = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    sh.uniforms.uTime = U.uTime;
    sh.uniforms.uGrassDist = U.uGrassDist;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uGrassDist;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec3 vgBase = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
#else
  vec3 vgBase = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
#endif
  float vgFade = 1.0 - smoothstep(uGrassDist * ${f0}, uGrassDist * ${f1}, distance(vgBase, cameraPosition));
  float vgBend = clamp(transformed.y / ${H}, 0.0, 1.5);
  vgBend *= vgBend;
  float vgSway = sin(uTime * 1.7 + vgBase.x * 0.37 + vgBase.z * 0.23) * 0.6 + sin(uTime * 3.1 + vgBase.z * 0.5 + vgBase.x * 0.11) * 0.25;
  transformed.x += vgSway * vgBend * ${amp};
  transformed.z += vgSway * vgBend * ${amp} * 0.6;
  transformed *= vgFade;`);
  };
  return { key, apply };
}

function vegMaterials(src: THREE.Material, def: VegKind, height: number, U: SharedUniforms) {
  const m = src.clone() as THREE.MeshStandardMaterial;
  for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap'] as const) {
    shrink(m[k]);
    if (m[k]) m[k]!.channel = 0;     // only the first uv set is kept
  }
  m.vertexColors = false;            // nor are vertex colours
  // no MSAA in this renderer: blended foliage becomes alpha-tested, double-sided cut-outs
  if (m.alphaTest > 0 || m.transparent) {
    m.transparent = false;
    m.depthWrite = true;
    m.alphaTest = Math.max(m.alphaTest, 0.45);
    m.side = THREE.DoubleSide;
  }
  const mod = vertexMod(def, height, U);
  m.onBeforeCompile = mod.apply;
  m.customProgramCacheKey = () => mod.key;
  let depth: THREE.MeshDepthMaterial | null = null;
  if (def.cast) {
    depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: m.alphaTest, side: m.side });
    depth.onBeforeCompile = mod.apply;
    depth.customProgramCacheKey = () => mod.key + '-depth';
  }
  return { material: m, depth };
}

/** float copy of a (possibly quantized / normalized) attribute */
function floatAttr(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) out[i * a.itemSize + j] = a.getComponent(i, j);
  return new THREE.BufferAttribute(out, a.itemSize);
}

/** the scan in plain float attributes and world units (quantized GLB attributes are expanded) */
function toFloat(mesh: THREE.Mesh): THREE.BufferGeometry {
  const src = mesh.geometry;
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = src.getAttribute(name);
    if (a) g.setAttribute(name, floatAttr(a));
  }
  const n = g.getAttribute('position').count;
  g.setIndex(new THREE.BufferAttribute(src.index ? Uint32Array.from(src.index.array as ArrayLike<number>) : Uint32Array.from({ length: n }, (_, i) => i), 1));
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.applyMatrix4(mesh.matrixWorld);
  return g;
}

/** triangle subset of g as its own compact geometry */
function subset(g: THREE.BufferGeometry, tris: number[]): THREE.BufferGeometry {
  const I = g.index!.array as Uint32Array, remap = new Map<number, number>(), idx = new Uint32Array(tris.length * 3);
  tris.forEach((t, j) => { for (let c = 0; c < 3; c++) { const v = I[t * 3 + c]; let w = remap.get(v); if (w === undefined) { w = remap.size; remap.set(v, w); } idx[j * 3 + c] = w; } });
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.getAttribute(name) as THREE.BufferAttribute, k = a.itemSize, arr = new Float32Array(remap.size * k);
    for (const [v, w] of remap) for (let c = 0; c < k; c++) arr[w * k + c] = (a.array as Float32Array)[v * k + c];
    out.setAttribute(name, new THREE.BufferAttribute(arr, k));
  }
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

/** groups of triangles separated by an empty gap of at least `gap` metres along one axis */
function splitAxis(g: THREE.BufferGeometry, tris: number[], axis: 0 | 2, gap: number): number[][] {
  const P = g.getAttribute('position').array as Float32Array, I = g.index!.array as Uint32Array;
  const span = tris.map((t) => {
    let lo = Infinity, hi = -Infinity;
    for (let c = 0; c < 3; c++) { const x = P[I[t * 3 + c] * 3 + axis]; lo = Math.min(lo, x); hi = Math.max(hi, x); }
    return { t, lo, hi };
  }).sort((a, b) => a.lo - b.lo);
  const groups: number[][] = [];
  let cur: number[] = [], end = -Infinity;
  for (const sp of span) {
    if (cur.length && sp.lo > end + gap) { groups.push(cur); cur = []; end = -Infinity; }
    cur.push(sp.t); end = Math.max(end, sp.hi);
  }
  if (cur.length) groups.push(cur);
  return groups;
}

/**
 * Poly Haven sets lay their variations out side by side and the optimizer merged them into one mesh:
 * split it back into objects (gaps along x, then z, then x again) and keep the larger ones.
 */
function splitVariants(g: THREE.BufferGeometry, want: number): THREE.BufferGeometry[] {
  const all = Array.from({ length: g.index!.count / 3 }, (_, i) => i);
  for (let gap = 0.08; gap < 2; gap *= 2) {
    let parts = [all];
    for (const axis of [0, 2, 0] as const) parts = parts.flatMap((p) => splitAxis(g, p, axis, gap));
    let big = parts.filter((p) => p.length >= all.length * 0.04);
    if (big.length > 14 && gap < 1) continue;                 // leaves of one plant split apart: widen the gap
    // fragments and much smaller variations would read as litter: keep objects at least half the tallest
    const P = g.getAttribute('position').array as Float32Array, I = g.index!.array as Uint32Array;
    const height = (p: number[]) => {
      let lo = Infinity, hi = -Infinity;
      for (const t of p) for (let c = 0; c < 3; c++) { const y = P[I[t * 3 + c] * 3 + 1]; lo = Math.min(lo, y); hi = Math.max(hi, y); }
      return hi - lo;
    };
    const hMax = Math.max(...big.map(height));
    big = big.filter((p) => height(p) >= hMax * 0.5).sort((a, b) => b.length - a.length);
    const pick = big.length <= want ? big : Array.from({ length: want }, (_, i) => big[Math.round(i * (big.length - 1) / Math.max(1, want - 1))]);
    return pick.map((p) => subset(g, p));
  }
  return [g];
}

/** centred on its footprint and stood on the ground (rocks partly buried) */
function bake(g: THREE.BufferGeometry, def: VegKind): THREE.BufferGeometry {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y - (b.max.y - b.min.y) * def.sink - 0.01, -(b.min.z + b.max.z) / 2);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

function triCount(g: THREE.BufferGeometry) {
  return (g.index ? g.index.count : g.getAttribute('position').count) / 3;
}

/** position-only "sloppy" simplification: fine for foliage and rocks seen from 26 m and further */
function simplified(g: THREE.BufferGeometry): THREE.BufferGeometry | null {
  if (!MeshoptSimplifier.supported || !g.index) return null;
  const tris = triCount(g);
  if (tris < 1200) return null;
  const target = Math.max(150, Math.floor(tris * LOD_RATIO)) * 3;
  const [idx] = MeshoptSimplifier.simplifySloppy(g.index.array as Uint32Array, g.getAttribute('position').array as Float32Array,
    3, null, target, 1);
  if (idx.length < 3 || idx.length >= g.index.count * 0.8) return null;
  const lod = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) lod.setAttribute(name, g.getAttribute(name));
  lod.setIndex(new THREE.BufferAttribute(idx.slice(), 1));
  lod.boundingBox = g.boundingBox;
  lod.boundingSphere = g.boundingSphere;
  return lod;
}

function instanced(g: THREE.BufferGeometry, mats: { material: THREE.Material; depth: THREE.MeshDepthMaterial | null },
  def: VegKind, capacity: number, name: string) {
  const im = new THREE.InstancedMesh(g, mats.material, capacity);
  im.count = 0;
  im.frustumCulled = false;      // instances surround the camera; the refill does the culling
  im.castShadow = def.cast;
  im.receiveShadow = true;
  im.matrixAutoUpdate = false;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (mats.depth) im.customDepthMaterial = mats.depth;
  im.name = name;
  return im;
}

async function loadKind(loader: GLTFLoader, def: VegKind, url: string, U: SharedUniforms, capacity: number): Promise<Kind[]> {
  const gltf = await loader.loadAsync(url);
  gltf.scene.updateMatrixWorld(true);
  let mesh: THREE.Mesh | null = null;
  gltf.scene.traverse((o) => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
  if (!mesh) return [];
  const m = mesh as THREE.Mesh;
  const variants = splitVariants(toFloat(m), def.variants).map((g) => bake(g, def));
  const h = Math.max(...variants.map((g) => g.boundingBox!.max.y - g.boundingBox!.min.y));
  const mats = vegMaterials(Array.isArray(m.material) ? m.material[0] : m.material, def, h, U);
  // each variant gets its own share of the kind's placements
  const vdef = { ...def, per100: def.per100 / variants.length };
  const cap = Math.ceil(capacity / variants.length) + 8;
  return variants.map((g, i) => {
    const lod = simplified(g);
    return {
      def: vdef,
      near: instanced(g, mats, vdef, cap, `veg-${def.id}-${i}`),
      far: lod ? instanced(lod, mats, vdef, cap, `veg-${def.id}-${i}-far`) : null,
      trisNear: triCount(g),
      trisFar: lod ? triCount(lod) : triCount(g),
    };
  });
}

export class VegetationField {
  readonly group = new THREE.Group();
  private readonly cells: Cell[] = [];
  private distance = 0;
  private density = 1;
  private readonly lastFocus = new THREE.Vector3(1e9, 0, 0);
  private readonly lastDir = new THREE.Vector3();
  private dirty = true;

  private constructor(private readonly model: TrackModel, private readonly kinds: Kind[]) {
    this.group.name = 'track-vegetation';
    const T = model.track;
    for (let i0 = 0, ci = 0; i0 < model.n; i0 += CELL_SAMPLES, ci++) {
      const i1 = Math.min(i0 + CELL_SAMPLES, model.n);
      const c = new THREE.Vector3();
      for (let k = i0; k < i1; k++) c.add(new THREE.Vector3(T.x[k], T.y[k], T.z[k]));
      c.multiplyScalar(1 / (i1 - i0));
      let r = 0;
      for (let k = i0; k < i1; k++) r = Math.max(r, Math.hypot(T.x[k] - c.x, T.y[k] - c.y, T.z[k] - c.z));
      this.cells.push({ index: ci, i0, i1, center: c, radius: r + 12, placements: null });
    }
    for (const k of kinds) { this.group.add(k.near); if (k.far) this.group.add(k.far); }
  }

  /** loads every verge model the manifest lists (in parallel); resolves with an empty field when none load */
  static async load(model: TrackModel, assets: Map<string, PhotoAsset>, U: SharedUniforms, maxDistance: number) {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    await MeshoptSimplifier.ready.catch(() => undefined);
    const kinds = await Promise.all(KINDS.map(async (def) => {
      const url = assets.get(def.id)?.models[0];
      if (!url) return [];
      // instances per metre (both sides) over the whole reach, with slack for cell edges and clusters
      const capacity = Math.ceil((def.per100 / 100) * 2 * def.cluster * (2 * def.reach * maxDistance + 120) * 1.6) + 16;
      try {
        return await loadKind(loader, def, url, U, capacity);
      } catch (e) {
        console.warn('[track] verge model failed', def.id, e);
        return [];
      }
    }));
    return new VegetationField(model, kinds.flat());
  }

  get loaded() { return this.kinds.map((k) => k.def.id); }

  /** estimated visible triangles at a grass distance, before thinning */
  estimateTris(D: number) {
    let t = 0;
    for (const k of this.kinds) {
      const perM = (k.def.per100 / 100) * 2 * k.def.cluster;
      const reach = k.def.reach * D, near = Math.min(LOD_NEAR, reach);
      const cone = k.def.cast ? 1 : 0.5;
      t += perM * cone * (2 * near * k.trisNear + 2 * Math.max(0, reach - near) * k.trisFar);
    }
    return t;
  }

  setDistance(d: number) {
    if (d === this.distance) return;
    this.distance = d;
    const budget = TRI_BUDGET * THREE.MathUtils.clamp(d / 120, 0.4, 1);
    this.density = d > 0 ? Math.min(1, budget / Math.max(1, this.estimateTris(d))) : 0;
    this.dirty = true;
  }

  update(focus: THREE.Vector3, camera: THREE.Camera) {
    const D = this.distance;
    if (!this.kinds.length) return;
    if (D <= 0) {
      if (this.dirty) { for (const k of this.kinds) { k.near.count = 0; k.near.visible = false; if (k.far) { k.far.count = 0; k.far.visible = false; } } this.dirty = false; }
      return;
    }
    // placements for cells in range (one new cell per frame), dropped when far away
    let built = false;
    for (const cell of this.cells) {
      const d = focus.distanceTo(cell.center) - cell.radius;
      if (d < D) {
        if (!cell.placements && !built) { this.place(cell); built = true; this.dirty = true; }
      } else if (cell.placements && d > D * 2 + 250) cell.placements = null;
    }
    const dir = camera.getWorldDirection(new THREE.Vector3());
    if (!this.dirty && focus.distanceToSquared(this.lastFocus) < REFILL_MOVE * REFILL_MOVE && dir.dot(this.lastDir) > REFILL_TURN) return;
    this.lastFocus.copy(focus);
    this.lastDir.copy(dir);
    this.dirty = false;
    this.refill(focus, camera, dir);
  }

  private refill(focus: THREE.Vector3, camera: THREE.Camera, dir: THREE.Vector3) {
    const D = this.distance;
    const cam = camera.getWorldPosition(new THREE.Vector3());
    // view cone: half the diagonal field of view plus a margin for turning between refills
    const pc = camera as THREE.PerspectiveCamera;
    const half = pc.isPerspectiveCamera
      ? Math.atan(Math.tan(THREE.MathUtils.degToRad(pc.fov / 2)) * Math.hypot(1, pc.aspect)) + 0.35 : Math.PI;
    const cosHalf = Math.cos(Math.min(Math.PI, half));
    const near = this.cells.filter((c) => c.placements && focus.distanceTo(c.center) - c.radius < D);
    this.kinds.forEach((k, ki) => {
      const reach2 = (k.def.reach * D) ** 2, lod2 = LOD_NEAR * LOD_NEAR;
      const nA = k.near.instanceMatrix.array as Float32Array;
      const fA = k.far ? k.far.instanceMatrix.array as Float32Array : nA;
      const cap = k.near.instanceMatrix.count;
      let nn = 0, nf = 0;
      for (const cell of near) {
        const P = cell.placements![ki];
        for (let o = 0; o < P.length; o += STRIDE) {
          if (P[o + 3] >= this.density) continue;
          const dx = P[o] - focus.x, dy = P[o + 1] - focus.y, dz = P[o + 2] - focus.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > reach2) continue;
          if (!k.def.cast && d2 > 36) {
            const vx = P[o] - cam.x, vy = P[o + 1] - cam.y, vz = P[o + 2] - cam.z;
            if (vx * dir.x + vy * dir.y + vz * dir.z < cosHalf * Math.hypot(vx, vy, vz)) continue;
          }
          if (d2 < lod2 || !k.far) { if (nn < cap) nA.set(P.subarray(o + 4, o + 20), 16 * nn++); }
          else if (nf < cap) fA.set(P.subarray(o + 4, o + 20), 16 * nf++);
        }
      }
      k.near.count = nn;
      k.near.visible = nn > 0; // an empty InstancedMesh still costs a draw call per pass
      k.near.instanceMatrix.clearUpdateRanges();
      k.near.instanceMatrix.addUpdateRange(0, nn * 16);
      k.near.instanceMatrix.needsUpdate = true;
      if (k.far) {
        k.far.count = nf;
        k.far.visible = nf > 0;
        k.far.instanceMatrix.clearUpdateRanges();
        k.far.instanceMatrix.addUpdateRange(0, nf * 16);
        k.far.instanceMatrix.needsUpdate = true;
      }
    });
  }

  private place(cell: Cell) {
    const M = this.model, T = M.track;
    const mown = !!circuitOf(T.name).mown;
    const r = rng(cell.index * 4271 + 991);
    const c = new THREE.Vector3(), R = new THREE.Vector3(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const q = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0), mat = new THREE.Matrix4();
    cell.placements = this.kinds.map((k) => {
      const def = k.def, out: number[] = [];
      const emit = (s: number, side: number, e: number, rank: number) => {
        if (T.clubOpening(s,side,7)) return;
        const t = side * (T.halfWidth(s) + e);
        T.centerAt(s, c); T.rightAt(s, R);
        p.set(c.x + R.x * t, M.groundHeight(s, t), c.z + R.z * t);
        q.setFromAxisAngle(yAxis, r() * Math.PI * 2);
        const f = def.scale[0] + (def.scale[1] - def.scale[0]) * r();
        sc.set(f, f * (0.9 + 0.2 * r()), f);
        mat.compose(p, q, sc);
        out.push(p.x, p.y, p.z, rank, ...mat.elements);
      };
      for (let k = cell.i0; k < cell.i1; k++) {
        if (M.isBridgeK(k) || M.isBridgeK(k + 1)) continue;
        for (const side of [-1, 1]) {
          const eB = T.vergeAtK(k, side);
          const e0 = M.ringE[M.ringIndex(k, side, 0)];
          // verge plants only on grass: paved run-off and gravel traps are cut out
          const verge = M.grassSpans(k, side, Math.max(e0 + 1.0 + M.wear(k, side) * 2.0, M.hasKerbK(k, side) ? 1.5 : 1.0), eB - 0.35, 1.0);
          const outer: [number, number] = [eB + 0.7, eB + 5.4];
          // a mown GP verge (circuits.ts mown) has no flowers and only the odd clump of longer grass
          const vz = mown ? (def.zone === 'verge' ? [] : verge.map(([a, b]) => [a, b, 0.12] as [number, number, number])) : verge.map(([a, b]) => [a, b, 1] as [number, number, number]);
          const zones: [number, number, number][] = def.zone === 'verge' ? vz : def.zone === 'outer' ? [[outer[0], outer[1], 1]] : [...vz, [outer[0], outer[1], 1]];
          for (const [z0, z1, dens] of zones) {
            if (z1 - z0 < 0.3) continue;
            const want = (def.per100 / 100) * M.step * dens;
            const n = Math.floor(want) + (r() < want - Math.floor(want) ? 1 : 0);
            for (let i = 0; i < n; i++) {
              const s = M.sAt(k) + r() * M.step, e = z0 + (z1 - z0) * r(), rank = r();
              for (let j = 0; j < def.cluster; j++) {
                const a = r() * Math.PI * 2, d = j === 0 ? 0 : 0.3 + 0.6 * r();
                emit(s + Math.sin(a) * d, side, Math.min(z1, Math.max(z0, e + Math.cos(a) * d)), rank);
              }
            }
          }
        }
      }
      return Float32Array.from(out);
    });
  }
}
