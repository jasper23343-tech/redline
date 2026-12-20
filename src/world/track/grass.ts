import * as THREE from 'three';
import type { TrackModel } from './model';
import { hash01, rng } from './util';
import { circuitOf } from '../circuits';

/** samples per grass cell (~80 m of track); cells are generated lazily near the focus point */
const CELL_SAMPLES = 40;
const DENSITY_VERGE = 2.6;   // tufts per m2 between the dirt strip and the armco
const DENSITY_BEYOND = 1.6;  // tufts per m2 behind the armco
const MAX_BUILDS_PER_FRAME = 1;

interface Cell {
  index: number;
  i0: number; i1: number;
  center: THREE.Vector3;
  radius: number;
  mesh: THREE.InstancedMesh | null;
}

/** three crossed unit cards (x -0.5..0.5, y 0..1), normals up so tufts shade like the ground they stand on */
function cardGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let q = 0; q < 3; q++) {
    const a = (q / 3) * Math.PI;
    const cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5;
    const b = pos.length / 3;
    pos.push(-cx, -0.04, -cz, cx, -0.04, cz, cx, 1, cz, -cx, 1, -cz);
    for (let i = 0; i < 4; i++) nor.push(0, 1, 0);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export class GrassField {
  readonly group = new THREE.Group();
  private readonly cells: Cell[] = [];
  private readonly base = cardGeometry();
  private distance = 0;

  constructor(private readonly model: TrackModel, private readonly material: THREE.Material) {
    this.group.name = 'track-grass';
    const T = model.track;
    for (let i0 = 0, ci = 0; i0 < model.n; i0 += CELL_SAMPLES, ci++) {
      const i1 = Math.min(i0 + CELL_SAMPLES, model.n);
      const c = new THREE.Vector3();
      for (let k = i0; k < i1; k++) c.add(new THREE.Vector3(T.x[k], T.y[k], T.z[k]));
      c.multiplyScalar(1 / (i1 - i0));
      let r = 0;
      for (let k = i0; k < i1; k++) r = Math.max(r, Math.hypot(T.x[k] - c.x, T.y[k] - c.y, T.z[k] - c.z));
      this.cells.push({ index: ci, i0, i1, center: c, radius: r + 14, mesh: null });
    }
    // one always-present (degenerate) instance so the grass program compiles with the rest of the scene
    const ph = this.makeMesh([new THREE.Matrix4().makeScale(0, 0, 0)], new Float32Array(4));
    ph.frustumCulled = false;
    this.group.add(ph);
  }

  setDistance(d: number) { this.distance = d; }

  update(focus: THREE.Vector3) {
    const D = this.distance;
    const queue: { cell: Cell; d: number }[] = [];
    for (const cell of this.cells) {
      const d = focus.distanceTo(cell.center) - cell.radius;
      const want = D > 0 && d < D;
      if (want) {
        if (cell.mesh) cell.mesh.visible = true;
        else queue.push({ cell, d });
      } else if (cell.mesh) {
        cell.mesh.visible = false;
        if (D <= 0 || d > D * 2 + 250) this.dispose(cell);
      }
    }
    queue.sort((a, b) => a.d - b.d);
    for (let i = 0; i < Math.min(MAX_BUILDS_PER_FRAME, queue.length); i++) this.build(queue[i].cell);
  }

  private dispose(cell: Cell) {
    if (!cell.mesh) return;
    this.group.remove(cell.mesh);
    cell.mesh.geometry.dispose();
    cell.mesh.dispose();
    cell.mesh = null;
  }

  private makeMesh(mats: THREE.Matrix4[], attr: Float32Array): THREE.InstancedMesh {
    const g = this.base.clone();
    g.setAttribute('aGrass', new THREE.InstancedBufferAttribute(attr, 4));
    const im = new THREE.InstancedMesh(g, this.material, mats.length);
    for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = false;
    im.receiveShadow = true;
    im.matrixAutoUpdate = false;
    return im;
  }

  private build(cell: Cell) {
    const M = this.model, T = M.track;
    const r = rng(cell.index * 7919 + 17);
    const mats: THREE.Matrix4[] = [];
    const attr: number[] = [];
    const c = new THREE.Vector3(), R = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    const p = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0);
    const mown = !!circuitOf(T.name).mown;
    const emit = (s: number, side: number, e: number, tall: number, lawn = false) => {
      const hw = T.halfWidth(s);
      const t = side * (hw + e);
      T.centerAt(s, c); T.rightAt(s, R);
      p.set(c.x + R.x * t, M.groundHeight(s, t) - 0.03, c.z + R.z * t);
      const flower = r() < (lawn ? 0.015 : 0.1);
      const type = flower ? 4 + Math.floor(r() * 4) : (r() < 0.82 ? Math.floor(r() * 3) : 3);
      const h = (flower ? 0.34 + r() * 0.26 : 0.26 + r() * 0.3) * tall;
      const w = (flower ? 0.45 : 0.5 + r() * 0.35) * (0.8 + 0.4 * tall);
      q.setFromAxisAngle(yAxis, r() * Math.PI * 2);
      sc.set(w, h, w);
      mats.push(new THREE.Matrix4().compose(p, q, sc));
      const dry = Math.min(1, Math.max(0, hash01(Math.floor(s / 9) * 31 + side) * 0.7 + r() * 0.35 - 0.15));
      attr.push(type, dry, r() * 6.283, 0);
    };
    for (let k = cell.i0; k < cell.i1; k++) {
      if (M.isBridgeK(k) || M.isBridgeK(k + 1)) continue;
      const s0 = M.sAt(k);
      for (const side of [-1, 1]) {
        if (T.pit?.side === side && T.pitU(s0) >= 0) continue;
        const eB = T.vergeAtK(k, side);
        const e0 = M.ringE[M.ringIndex(k, side, 0)];
        const a0 = Math.max(e0 + 0.8 + M.wear(k, side) * 2.0, M.hasKerbK(k, side) ? 1.35 : 0.8);
        const a1 = eB - 0.12;
        // only on grass: paved run-off and gravel traps are cut out of the verge zone
        const zones: [number, number, number, boolean][] = M.grassSpans(k, side, a0, a1).map(([z0, z1]) => [z0, z1, DENSITY_VERGE, mown]);
        zones.push([eB + 0.25, eB + 5.2, DENSITY_BEYOND, false]);
        for (const [z0, z1, dens, lawn] of zones) {
          if (z1 <= z0) continue;
          const want = (z1 - z0) * M.step * dens * (lawn ? 0.55 : 1);
          const count = Math.floor(want) + (r() < want - Math.floor(want) ? 1 : 0);
          for (let i = 0; i < count; i++) {
            const e = z0 + (z1 - z0) * r();
            const nearArmco = 1 - Math.min(1, Math.abs(e - eB) / 0.6);
            // mown verge: short even turf, a little longer only where the mower cannot reach (at the armco)
            emit(s0 + r() * M.step, side, e, lawn ? 0.3 + nearArmco * 0.6 : 1 + nearArmco * 0.6, lawn);
          }
        }
      }
    }
    if (!mats.length) return;
    const mesh = this.makeMesh(mats, Float32Array.from(attr));
    mesh.computeBoundingSphere();
    mesh.name = 'grass-cell-' + cell.index;
    cell.mesh = mesh;
    this.group.add(mesh);
  }
}
