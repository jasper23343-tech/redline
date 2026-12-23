import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { rng } from '../../gfx/noise';
import { loadGLB, type Manifest } from './assets';
import type { Heightfield, Landcover } from './data';

/*
 * Photo-scanned 3D dressing near the camera: ferns, shrubs, moss, stumps, branches and fallen trunks at
 * the forest edges (from barrier + 6 m outward; the verge inside that belongs to the track), and mossy
 * rocks / boulders on steep cuttings beside the circuit.
 *
 * Every placement is precomputed (one matrix each). Each model has two LODs simplified at load time with
 * meshoptimizer, drawn as one InstancedMesh per LOD whose instances are refilled from a 32 m grid when
 * the camera moves. LODs cross-fade, and the far edge dissolves, with complementary screen dithers.
 */

type Cls = 'fern' | 'shrub' | 'moss' | 'branch' | 'stump' | 'trunk' | 'rock' | 'boulder';
interface Spec { name: string; cls: Cls; lod0: number; lod1: number }
const SPECS: Spec[] = [
  { name: 'fern_02', cls: 'fern', lod0: 4300, lod1: 320 },
  { name: 'shrub_01', cls: 'shrub', lod0: 8000, lod1: 700 },
  { name: 'shrub_02', cls: 'shrub', lod0: 5000, lod1: 550 },
  { name: 'shrub_03', cls: 'shrub', lod0: 4200, lod1: 450 },
  { name: 'shrub_04', cls: 'shrub', lod0: 5000, lod1: 550 },
  { name: 'moss_01', cls: 'moss', lod0: 200, lod1: 200 },
  { name: 'dry_branches_medium_01', cls: 'branch', lod0: 3000, lod1: 300 },
  { name: 'tree_stump_01', cls: 'stump', lod0: 3000, lod1: 350 },
  { name: 'dead_tree_trunk', cls: 'trunk', lod0: 4000, lod1: 450 },
  { name: 'rock_moss_set_01', cls: 'rock', lod0: 5000, lod1: 450 },
  { name: 'rock_moss_set_02', cls: 'rock', lod0: 5000, lod1: 450 },
  { name: 'boulder_01', cls: 'boulder', lod0: 5000, lod1: 500 },
];

const CELL = 32;
const CAP = [700, 2600]; // instances per model per LOD

export interface DressingModel {
  spec: Spec;
  lods: [THREE.BufferGeometry, THREE.BufferGeometry];
  material: THREE.Material;
  /** node transform recentred so the model stands on y = 0 around the origin */
  base: THREE.Matrix4;
  size: THREE.Vector3;
}

function simplified(g: THREE.BufferGeometry, tris: number, error: number, pos: Float32Array, idx: Uint32Array, sloppy = false): THREE.BufferGeometry {
  if (idx.length / 3 <= tris) return g;
  let [out] = MeshoptSimplifier.simplify(idx, pos, 3, Math.max(3, Math.floor(tris) * 3), error, []);
  // a scan with many UV seams cannot collapse across them (boulder_01 stayed at 52k triangles): the far LOD may
  // ignore topology, it is drawn small and dithered in
  if (sloppy && out.length / 3 > tris * 2) [out] = MeshoptSimplifier.simplifySloppy(idx, pos, 3, null, Math.max(3, Math.floor(tris) * 3), error);
  const s = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) s.setAttribute(k, a);
  s.setIndex(new THREE.BufferAttribute(out, 1));
  return s;
}

/** loads, simplifies and normalizes the dressing models; models that fail are skipped */
export async function loadDressingModels(man: Manifest, onModel?: (done: number, total: number) => void): Promise<DressingModel[]> {
  let simplify = true;
  try { await MeshoptSimplifier.ready; } catch { simplify = false; }
  const out: DressingModel[] = [];
  let done = 0;
  await Promise.all(SPECS.map(async (spec) => {
    const path = man.models[spec.name];
    const gltf = path ? await loadGLB(path) : null;
    onModel?.(++done, SPECS.length);
    if (!gltf) return;
    try {
    gltf.scene.updateMatrixWorld(true);
    let mesh: THREE.Mesh | null = null;
    gltf.scene.traverse((o) => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
    if (!mesh) return;
    const m: THREE.Mesh = mesh;
    const g = m.geometry as THREE.BufferGeometry;
    const pa = g.getAttribute('position');
    const pos = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) { pos[i * 3] = pa.getX(i); pos[i * 3 + 1] = pa.getY(i); pos[i * 3 + 2] = pa.getZ(i); }
    const idx = g.index ? new Uint32Array(g.index.array as ArrayLike<number>) : Uint32Array.from({ length: pa.count }, (_, i) => i);
    if (!g.index) g.setIndex(new THREE.BufferAttribute(idx, 1));
    const tris = idx.length / 3;
    if (!simplify && tris > 16000) return; // too heavy to instance unsimplified
    const l0 = simplify ? simplified(g, spec.lod0, 0.01, pos, idx) : g;
    const l1 = simplify ? simplified(g, spec.lod1, 0.1, pos, idx, true) : g;

    const box = new THREE.Box3().setFromBufferAttribute(new THREE.BufferAttribute(pos, 3)).applyMatrix4(m.matrixWorld);
    const c = box.getCenter(new THREE.Vector3());
    const base = new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z).multiply(m.matrixWorld);
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
    if (mat.transparent || mat.alphaTest > 0) { mat.transparent = false; mat.alphaTest = Math.max(mat.alphaTest, 0.45); mat.depthWrite = true; }
    mat.side = THREE.DoubleSide;
    out.push({ spec, lods: [l0, l1], material: mat, base, size: box.getSize(new THREE.Vector3()) });
    } catch (e) { console.warn(`[env] dressing model ${spec.name} skipped:`, e); }
  }));
  // keep SPECS order so placement is deterministic
  out.sort((a, b) => SPECS.indexOf(a.spec) - SPECS.indexOf(b.spec));
  return out;
}

const FADE_PRE_V = /* glsl */ `
varying float vDressD;
`;
const FADE_V = /* glsl */ `#include <project_vertex>
#ifdef USE_INSTANCING
	vDressD = distance( ( modelMatrix * instanceMatrix[ 3 ] ).xz, cameraPosition.xz );
#else
	vDressD = 0.0;
#endif
`;
const FADE_PRE_F = /* glsl */ `
uniform vec4 uDressFade; // LOD switch start/end, far dissolve start/end
uniform float uDressLod;
varying float vDressD;
float dressHash( vec2 p ) {
	vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
	p3 += dot( p3, p3.yzx + 33.33 );
	return fract( ( p3.x + p3.y ) * p3.z );
}
`;
const FADE_F = /* glsl */ `#include <clipping_planes_fragment>
{
	float dd = dressHash( gl_FragCoord.xy );
	float f0 = smoothstep( uDressFade.x, uDressFade.y, vDressD );
	float fo = 1.0 - smoothstep( uDressFade.z, uDressFade.w, vDressD );
	bool keep = uDressLod < 0.5 ? ( dd >= f0 && dd <= fo ) : ( dd < min( f0, fo ) );
	if ( ! keep ) discard;
}
`;

interface Group { meshes: [THREE.InstancedMesh, THREE.InstancedMesh] }

export class Dressing {
  readonly group = new THREE.Group();
  readonly placements: number;
  private readonly models: DressingModel[];
  private readonly groups: Group[] = [];
  private readonly mats: Float32Array; // 16 per placement
  private readonly owner: Uint16Array;
  private readonly cellStart: Uint32Array;
  private readonly cellItems: Uint32Array;
  private readonly ncx: number; private readonly ncz: number;
  private readonly x0: number; private readonly z0: number;
  private readonly px: Float32Array; private readonly pz: Float32Array;
  private readonly fade = [{ value: new THREE.Vector4() }, { value: new THREE.Vector4() }];
  private range = 150; private lod0 = 35;
  private last = new THREE.Vector3(1e9, 0, 1e9);
  private timer = 0;
  private enabled = true;

  constructor(models: DressingModel[], hf: Heightfield, lc: Landcover, inClub?: (x:number,z:number)=>boolean) {
    this.group.name = 'dressing';
    this.models = models;
    const pl = placeDressing(models, hf, lc, inClub);
    const n = pl.length / 6;
    this.placements = n;
    this.mats = new Float32Array(n * 16);
    this.owner = new Uint16Array(n);
    this.px = new Float32Array(n); this.pz = new Float32Array(n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const o = i * 6;
      const mi = pl[o], x = pl[o + 1], y = pl[o + 2], z = pl[o + 3], yaw = pl[o + 4], sc = pl[o + 5];
      const tilt = (models[mi].spec.cls === 'rock' || models[mi].spec.cls === 'boulder') ? 0.18 : 0.06;
      e.set(Math.sin(yaw * 7.1) * tilt, yaw, Math.cos(yaw * 5.3) * tilt);
      m4.compose(v.set(x, y, z), q.setFromEuler(e), s.set(sc, sc, sc)).multiply(models[mi].base);
      m4.toArray(this.mats, i * 16);
      this.owner[i] = mi; this.px[i] = x; this.pz[i] = z;
    }
    // spatial grid (CSR)
    this.x0 = hf.x0; this.z0 = hf.z0;
    this.ncx = Math.ceil(hf.width / CELL) + 1; this.ncz = Math.ceil(hf.depth / CELL) + 1;
    const cellOf = new Uint32Array(n);
    this.cellStart = new Uint32Array(this.ncx * this.ncz + 1);
    for (let i = 0; i < n; i++) {
      const cx = THREE.MathUtils.clamp(Math.floor((this.px[i] - this.x0) / CELL), 0, this.ncx - 1);
      const cz = THREE.MathUtils.clamp(Math.floor((this.pz[i] - this.z0) / CELL), 0, this.ncz - 1);
      cellOf[i] = cz * this.ncx + cx;
      this.cellStart[cellOf[i] + 1]++;
    }
    for (let c = 0; c < this.ncx * this.ncz; c++) this.cellStart[c + 1] += this.cellStart[c];
    this.cellItems = new Uint32Array(n);
    const fill = this.cellStart.slice(0, this.ncx * this.ncz);
    for (let i = 0; i < n; i++) this.cellItems[fill[cellOf[i]]++] = i;

    for (const mdl of models) {
      const meshes = [0, 1].map((lod) => {
        const mat = mdl.material.clone();
        const U = { uDressFade: this.fade[lod], uDressLod: { value: lod } };
        mat.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, U);
          sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\n' + FADE_PRE_V)
            .replace('#include <project_vertex>', FADE_V);
          sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\n' + FADE_PRE_F)
            .replace('#include <clipping_planes_fragment>', FADE_F);
        };
        mat.customProgramCacheKey = () => 'redline-dress-1';
        const im = new THREE.InstancedMesh(mdl.lods[lod], mat, CAP[lod]);
        im.name = `dress-${mdl.spec.name}-${lod}`;
        im.count = 0;
        im.frustumCulled = false;
        im.castShadow = true;
        im.receiveShadow = true;
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.group.add(im);
        return im;
      }) as [THREE.InstancedMesh, THREE.InstancedMesh];
      this.groups.push({ meshes });
    }
    this.setRange(150, 35, true);
  }

  /** alpha-to-coverage on the alpha-tested foliage when the frame is multisampled */
  setMSAA(on: boolean) {
    for (const g of this.groups) for (const m of g.meshes) {
      const mat = m.material as THREE.Material;
      if (mat.alphaTest > 0 && mat.alphaToCoverage !== on) { mat.alphaToCoverage = on; mat.needsUpdate = true; }
    }
  }

  /** draw radius, LOD0 radius, whether the dressing casts shadows */
  setRange(range: number, lod0: number, shadows: boolean) {
    this.range = range; this.lod0 = lod0;
    this.fade[0].value.set(lod0 - 6, lod0, 1e6, 1e6);
    this.fade[1].value.set(lod0 - 6, lod0, range - 22, range);
    for (const g of this.groups) for (const m of g.meshes) m.castShadow = shadows;
    this.enabled = range > 0;
    this.group.visible = this.enabled;
    this.last.set(1e9, 0, 1e9);
  }

  update(dt: number, camera: THREE.Camera) {
    if (!this.enabled) return;
    this.timer += dt;
    const p = camera.position;
    const moved = (p.x - this.last.x) ** 2 + (p.z - this.last.z) ** 2;
    if (moved < 9 && this.timer < 0.5) return;
    this.timer = 0;
    this.last.copy(p);
    const R = this.range, R2 = R * R, b0 = (this.lod0 - 6) ** 2, b1 = this.lod0 ** 2;
    const counts = this.groups.map(() => [0, 0]);
    const cx0 = Math.max(0, Math.floor((p.x - R - this.x0) / CELL)), cx1 = Math.min(this.ncx - 1, Math.floor((p.x + R - this.x0) / CELL));
    const cz0 = Math.max(0, Math.floor((p.z - R - this.z0) / CELL)), cz1 = Math.min(this.ncz - 1, Math.floor((p.z + R - this.z0) / CELL));
    for (let cz = cz0; cz <= cz1; cz++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const c = cz * this.ncx + cx;
        for (let k = this.cellStart[c]; k < this.cellStart[c + 1]; k++) {
          const i = this.cellItems[k];
          const d2 = (this.px[i] - p.x) ** 2 + (this.pz[i] - p.z) ** 2;
          if (d2 > R2) continue;
          const g = this.groups[this.owner[i]], cnt = counts[this.owner[i]];
          if (d2 < b1 && cnt[0] < CAP[0]) {
            (g.meshes[0].instanceMatrix.array as Float32Array).set(this.mats.subarray(i * 16, i * 16 + 16), cnt[0] * 16); cnt[0]++;
          }
          if (d2 > b0 && cnt[1] < CAP[1]) {
            (g.meshes[1].instanceMatrix.array as Float32Array).set(this.mats.subarray(i * 16, i * 16 + 16), cnt[1] * 16); cnt[1]++;
          }
        }
      }
    }
    this.groups.forEach((g, gi) => {
      for (let lod = 0; lod < 2; lod++) {
        const m = g.meshes[lod];
        m.count = counts[gi][lod];
        m.visible = m.count > 0; // an empty InstancedMesh still costs a draw call per pass (warm-ups force it visible)
        if (m.count) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; }
      }
    });
  }

  /** triangles drawn right now (main pass) */
  get triangles(): number {
    let t = 0;
    for (const g of this.groups) for (const m of g.meshes) t += m.count * ((m.geometry.index?.count ?? 0) / 3);
    return t;
  }
}

/** placements as [model, x, y, z, yaw, scale] */
export function placeDressing(models: DressingModel[], hf: Heightfield, lc: Landcover, inClub?: (x:number,z:number)=>boolean): Float32Array {
  const byCls = new Map<Cls, number[]>();
  models.forEach((m, i) => { const a = byCls.get(m.spec.cls) ?? []; a.push(i); byCls.set(m.spec.cls, a); });
  const R = rng(4242);
  const out: number[] = [];
  const pick = (cls: Cls) => { const a = byCls.get(cls); return a ? a[Math.floor(R() * a.length)] : -1; };
  const put = (cls: Cls, x: number, z: number, scale: number) => {
    const mi = pick(cls);
    if (mi < 0) return;
    if (lc.distBeyondBarrier(x, z) < 6) return;
    const h = models[mi].size.y * scale;
    const sink = cls === 'rock' || cls === 'boulder' ? h * 0.22 : cls === 'trunk' ? h * 0.25 : 0.04;
    const yaw = R() * Math.PI * 2;
    if (!inClub?.(x,z)) out.push(mi, x, hf.surfaceAt(x, z) - sink, z, yaw, scale);
  };
  const d = lc.data, cs = lc.cell;
  const slopeAt = (x: number, z: number) => {
    const e = 4;
    const gx = hf.heightAt(x + e, z) - hf.heightAt(x - e, z), gz = hf.heightAt(x, z + e) - hf.heightAt(x, z - e);
    return Math.hypot(gx, gz) / (2 * e);
  };
  for (let py = 0; py < lc.h; py++) {
    for (let px = 0; px < lc.w; px++) {
      const k = (py * lc.w + px) * 4;
      const a = d[k + 3];
      if (a < 3 || a > 40) continue;
      const B = d[k + 2];
      if (B > 200 || (B > 120 && B < 170)) continue; // roads, yards, forest tracks, water
      const dist = a * 2;
      const forest = d[k] >= 140, scrub = d[k + 1] > 120 && d[k + 1] < 160;
      const bx = lc.x0 + px * cs, bz = lc.z0 + py * cs;
      const rx = () => bx + R() * cs, rz = () => bz + R() * cs;
      const steep = slopeAt(bx + cs / 2, bz + cs / 2);
      if (steep > 0.55 && dist <= 70) {
        // rock cuttings: mossy rock sets and boulders bedded into the slope
        const wall = THREE.MathUtils.smoothstep(steep, 0.55, 0.9);
        if (R() < 0.3 * wall) put('rock', rx(), rz(), 1.3 + R() * 1.5);
        if (R() < 0.16 * wall) put('boulder', rx(), rz(), 0.9 + R() * 1.2);
      }
      if (forest) {
        const near = dist <= 30;
        if (R() < (near ? 0.3 : 0.035)) { const x = rx(), z = rz(), c = 1 + Math.floor(R() * 3); for (let j = 0; j < c; j++) put('fern', x + (R() - 0.5) * 2.2, z + (R() - 0.5) * 2.2, 0.75 + R() * 0.6); }
        if (R() < (near ? 0.14 : 0.035)) put('shrub', rx(), rz(), 0.8 + R() * 0.5);
        if (R() < (near ? 0.12 : 0.04)) put('moss', rx(), rz(), 0.8 + R() * 0.8);
        if (R() < 0.05) put('branch', rx(), rz(), 0.8 + R() * 0.5);
        if (R() < 0.025) put('stump', rx(), rz(), 0.7 + R() * 0.5);
        if (R() < 0.007) put('trunk', rx(), rz(), 0.8 + R() * 0.4);
        if (R() < 0.025) put('rock', rx(), rz(), 0.5 + R() * 0.5);
      } else if (dist <= 40) {
        if (R() < (scrub ? 0.1 : 0.03)) put('shrub', rx(), rz(), 0.8 + R() * 0.6);
        if (R() < 0.004) put('boulder', rx(), rz(), 0.5 + R() * 0.5);
      }
    }
  }
  return Float32Array.from(out);
}
