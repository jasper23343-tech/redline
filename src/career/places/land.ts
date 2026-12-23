import * as T from 'three';
import type { Ground } from '../scene/ground';
import type { Road } from '../sim';

export type Mask = { x: number; z: number; n: number; s: number; r: number[] };
export type Place = {
  at: [number, number];
  /** height, 1 glass + 2 pitched roof, colour, first corner, then steps, in half metres */
  b: number[][];
  near: { x: number; z: number; n: number; s: number; h: number[] };
  far: number[][];
  water?: Mask;
  sea?: Mask;
  shore?: number[][];
  lines?: number[][];
};
const rings = [0, 1200, 1800, 2500, 3300, 4200, 5200, 6400, 8000, 10000];

/** Ground around the course: real hills beyond the barriers, basins for the water, and what is taken by buildings. */
export class Terrain {
  /** centre of the outline: the origin of everything in the map file */
  readonly cx: number;
  readonly cz: number;
  readonly low: number;
  readonly level: number;
  private wetNear?: Uint8Array;
  private wetFar?: Uint8Array;
  private taken: Uint8Array;
  private tn: number;
  private x0: number;
  private z0: number;
  private free: (x: number, z: number, reach?: number) => number;
  constructor(private road: Road, private land: Ground, private map: Place, readonly o: { relief: number; water: boolean; depth: number; round: number }) {
    this.cx = road.path.reduce((a, p) => a + p.x, 0) / road.n;
    this.cz = road.path.reduce((a, p) => a + p.z, 0) / road.n;
    this.low = Math.min(...road.path.map((p) => p.y));
    this.level = this.low - o.depth;
    const open = (m?: Mask) => {
      if (!m || !o.water) return;
      const out = new Uint8Array(m.r.reduce((a, b) => a + b, 0));
      let k = 0, v = 0;
      for (const run of m.r) { if (v) out.fill(1, k, k + run); k += run; v = 1 - v; }
      return out;
    };
    this.wetNear = open(map.water);
    this.wetFar = open(map.sea);
    const { x0, z0, x1, z1 } = land.bounds;
    this.x0 = x0; this.z0 = z0;
    this.tn = Math.ceil((x1 - x0) / 4) + 1;
    this.taken = new Uint8Array(this.tn * (Math.ceil((z1 - z0) / 4) + 1));
    this.free = land.near.clear.bind(land.near);
  }
  /** Free distance to the nearest barrier, whatever else stands there. */
  clear(x: number, z: number, reach = 60) { return this.free(x, z, reach); }
  /** Share of water at a spot, 0 to 1. */
  wet(x: number, z: number) {
    const u = x - this.cx, v = z - this.cz, m = this.map.water, f = this.map.sea;
    const read = (q: Mask, a: Uint8Array) => {
      const gx = (u - q.x) / q.s - 0.5, gz = (v - q.z) / q.s - 0.5, i = Math.floor(gx), j = Math.floor(gz), rows = a.length / q.n;
      if (i < 0 || j < 0 || i >= q.n - 1 || j >= rows - 1) return -1;
      const k = j * q.n + i, s = gx - i, t = gz - j;
      return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + q.n] * (1 - s) + a[k + q.n + 1] * s) * t;
    };
    if (m && this.wetNear) { const w = read(m, this.wetNear); if (w >= 0) return w; }
    if (f && this.wetFar) return Math.max(0, read(f, this.wetFar));
    return 0;
  }
  /** Real height above the lowest point of the road. */
  hill(x: number, z: number) {
    const u = x - this.cx, v = z - this.cz, { near, far } = this.map, rows = near.h.length / near.n;
    const gx = (u - near.x) / near.s, gz = (v - near.z) / near.s, i = Math.floor(gx), j = Math.floor(gz);
    if (i >= 0 && j >= 0 && i < near.n - 1 && j < rows - 1) {
      const e = (t: number) => t * t * (3 - 2 * t), s = e(gx - i), t = e(gz - j), k = j * near.n + i, h = near.h;
      return (h[k] * (1 - s) + h[k + 1] * s) * (1 - t) + (h[k + near.n] * (1 - s) + h[k + near.n + 1] * s) * t;
    }
    const r = Math.hypot(u, v), a = ((Math.atan2(v, u) / (Math.PI * 2) + 1) % 1) * 72, p = Math.floor(a), s = a - p;
    let q = 1;
    while (q < 9 && rings[q + 1] < r) q++;
    const t = Math.max(0, Math.min(1, (r - rings[q]) / ((rings[q + 1] ?? 12000) - rings[q]))), ring = (n: number) => { const o = far[Math.min(8, n)]; return o[p % 72] * (1 - s) + o[(p + 1) % 72] * s; };
    return ring(q - 1) * (1 - t) + ring(q) * t;
  }
  shape(scene: T.Scene) {
    const { road, land, o } = this, meshes: T.Mesh[] = [], cell = 8;
    scene.traverse((m) => { if (m.name === 'land') meshes.push(m as T.Mesh); });
    if (!meshes.length || (!o.relief && !this.wetNear && !this.wetFar)) return;
    const { x0, z0, x1, z1 } = land.bounds, nx = Math.round((x1 - x0) / cell) + 1, nz = Math.round((z1 - z0) / cell) + 1;
    const G = new Float32Array(nx * nz).fill(NaN), ringMesh = meshes[meshes.length - 1], grid = meshes.slice(0, -1);
    const each = (m: T.Mesh, f: (k: number, x: number, y: number, z: number) => void) => { const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) f(k, p.getX(k), p.getY(k), p.getZ(k)); };
    const spot = (x: number, z: number) => Math.round((z - z0) / cell) * nx + Math.round((x - x0) / cell);
    for (const m of grid) each(m, (_, x, y, z) => { G[spot(x, z)] = y; });
    // distance to the road, close enough for blending
    const D = new Float32Array(nx * nz).fill(1e4);
    for (let i = 0; i < road.n; i++) { const p = road.path[i], k = spot(p.x, p.z); if (k >= 0 && k < D.length) D[k] = 0; }
    const a = cell, b = cell * 1.414;
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; D[k] = Math.min(D[k], D[k - 1] + a, D[k - nx] + a, D[k - nx - 1] + b, D[k - nx + 1] + b); }
    for (let j = nz - 2; j > 0; j--) for (let i = nx - 2; i > 0; i--) { const k = j * nx + i; D[k] = Math.min(D[k], D[k + 1] + a, D[k + nx] + a, D[k + nx + 1] + b, D[k + nx - 1] + b); }
    const formed = (x: number, z: number, y: number, d: number) => {
      if (o.relief) y = T.MathUtils.lerp(y, this.low + this.hill(x, z) * o.relief, T.MathUtils.smoothstep(d, 38, 190));
      if (this.wetNear || this.wetFar) {
        const w = this.wet(x, z), out = Math.max(0, d - 900);
        if (w > 0.5 && d > 20 && (d > 60 || this.free(x, z, 30) > 2)) return Math.min(y, this.level - 3 - out * 0.012);
        if (d > 24) y = Math.max(y, this.level + 1 + out * 0.004);
      }
      return y;
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, edge = i === 0 || j === 0 || i === nx - 1 || j === nz - 1;
      G[k] = formed(x0 + i * cell, z0 + j * cell, G[k], edge ? 600 : D[k]);
    }
    const v = new T.Vector3(), h = (i: number, j: number) => G[T.MathUtils.clamp(j, 0, nz - 1) * nx + T.MathUtils.clamp(i, 0, nx - 1)];
    for (const m of grid) {
      const p = m.geometry.attributes.position, n = m.geometry.attributes.normal;
      each(m, (k, x, _y, z) => {
        const i = Math.round((x - x0) / cell), j = Math.round((z - z0) / cell);
        p.setY(k, h(i, j));
        v.set(h(i - 1, j) - h(i + 1, j), 2 * cell, h(i, j - 1) - h(i, j + 1)).normalize();
        n.setXYZ(k, v.x, v.y, v.z);
      });
      m.geometry.computeBoundingSphere();
    }
    land.heightAt = (x: number, z: number) => {
      const gx = T.MathUtils.clamp((x - x0) / cell, 0, nx - 1.001), gz = T.MathUtils.clamp((z - z0) / cell, 0, nz - 1.001);
      const i = Math.floor(gx), j = Math.floor(gz), s = gx - i, t = gz - j, k = j * nx + i;
      return (G[k] * (1 - s) + G[k + 1] * s) * (1 - t) + (G[k + nx] * (1 - s) + G[k + nx + 1] * s) * t;
    };
    const p = ringMesh.geometry.attributes.position;
    each(ringMesh, (k, x, y, z) => {
      if (k < 160) { p.setY(k, land.heightAt(x, z) - 0.3); return; }
      p.setY(k, formed(x, z, y, 600 + Math.max(0, Math.hypot(x - this.cx, z - this.cz) - 1300)));
    });
    ringMesh.geometry.computeVertexNormals();
    ringMesh.geometry.computeBoundingSphere();
  }
  /** Streets and yards instead of grass around and between the houses. */
  pave(scene: T.Scene, night: boolean, wide = 16) {
    const meshes: T.Mesh[] = [], { x0, z0, x1, z1 } = this.land.bounds, cell = 8, nx = Math.round((x1 - x0) / cell) + 1, nz = Math.round((z1 - z0) / cell) + 1;
    scene.traverse((m) => { if (m.name === 'land') meshes.push(m as T.Mesh); });
    if (!meshes.length) return;
    const town = this.map.b.length >= 40;
    let P = new Float32Array(nx * nz);
    if (town) for (const q of this.map.b) {
      let x = this.cx, z = this.cz, a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
      for (let k = 3; k < q.length; k += 2) { x += q[k] / 2; z += q[k + 1] / 2; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }
      const r = q[1] & 2 ? 6 : wide;
      for (let j = Math.max(0, Math.floor((c - r - z0) / cell)); j <= Math.min(nz - 1, (d + r - z0) / cell); j++) for (let i = Math.max(0, Math.floor((a - r - x0) / cell)); i <= Math.min(nx - 1, (b + r - x0) / cell); i++) P[j * nx + i] = 1;
    }
    // a town built down to the kerb has walls and terraces where others have verges
    if (wide > 30) for (const p of this.road.path) for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const k = (Math.round((p.z - z0) / cell) + j) * nx + Math.round((p.x - x0) / cell) + i; if (k >= 0 && k < P.length) P[k] = 1; }
    for (let n = 0; n < 2; n++) { const Q = P.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; Q[k] = (P[k] * 2 + P[k - 1] + P[k + 1] + P[k - nx] + P[k + nx]) / 6; } P = Q; }
    for (const m of meshes) {
      const p = m.geometry.attributes.position, v = new Float32Array(p.count * 2);
      if (m !== meshes[meshes.length - 1]) for (let k = 0; k < p.count; k++) {
        v[k * 2] = P[Math.round((p.getZ(k) - z0) / cell) * nx + Math.round((p.getX(k) - x0) / cell)] ?? 0;
        if (night) v[k * 2 + 1] = 1 - T.MathUtils.smoothstep(this.free(p.getX(k), p.getZ(k), 120), 12, 110);
      }
      m.geometry.setAttribute('paved', new T.BufferAttribute(v, 2));
    }
    const mat = meshes[0].material as T.Material, before = mat.onBeforeCompile, end = 'diffuseColor.rgb=c*(';
    mat.onBeforeCompile = (sh, r) => {
      before.call(mat, sh, r);
      if (!sh.fragmentShader.includes(end)) return;
      sh.vertexShader = 'attribute vec2 paved; varying vec2 vPaved;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaved=paved;');
      sh.fragmentShader = 'varying vec2 vPaved;\n' + sh.fragmentShader.replace(end, `float town=smoothstep(.35,.62,vPaved.x+.25*(m-.45));
        c=mix(c,mix(vec3(dot(texture2D(tAsphalt,u*.13).rgb,vec3(.33)))*1.05,texture2D(tCement,u*.09).rgb*.78,smoothstep(.25,.5,m)),town*.9);
        ${night ? 'c*=mix(.09,1.,vPaved.y);' : ''}
        ` + end);
    };
    mat.needsUpdate = true;
  }
  /** Keep trees, houses and stands off a disc or a polygon. */
  take(x: number, z: number, r: number) {
    const i0 = Math.floor((x - r - this.x0) / 4), i1 = Math.ceil((x + r - this.x0) / 4), j0 = Math.floor((z - r - this.z0) / 4), j1 = Math.ceil((z + r - this.z0) / 4);
    for (let j = Math.max(0, j0); j <= j1; j++) for (let i = Math.max(0, i0); i <= Math.min(this.tn - 1, i1); i++)
      if (Math.hypot(this.x0 + i * 4 - x, this.z0 + j * 4 - z) <= r + 2 && j * this.tn + i < this.taken.length) this.taken[j * this.tn + i] = 1;
  }
  takeShape(p: [number, number][]) {
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
    for (const [x, z] of p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }
    for (let j = Math.max(0, Math.floor((c - this.z0) / 4)); j <= Math.ceil((d - this.z0) / 4); j++) for (let i = Math.max(0, Math.floor((a - this.x0) / 4)); i <= Math.min(this.tn - 1, Math.ceil((b - this.x0) / 4)); i++) {
      const x = this.x0 + i * 4, z = this.z0 + j * 4;
      let inside = false;
      for (let k = 0, q = p.length - 1; k < p.length; q = k++) if (p[k][1] > z !== p[q][1] > z && x < ((p[q][0] - p[k][0]) * (z - p[k][1])) / (p[q][1] - p[k][1]) + p[k][0]) inside = !inside;
      if (inside && j * this.tn + i < this.taken.length) this.taken[j * this.tn + i] = 1;
    }
    for (const [x, z] of p) this.take(x, z, 2);
  }
  isTaken(x: number, z: number) {
    const i = Math.round((x - this.x0) / 4), j = Math.round((z - this.z0) / 4), k = j * this.tn + i;
    return i >= 0 && i < this.tn && k >= 0 && k < this.taken.length && this.taken[k] === 1;
  }
  /** From here on the shared distance check also sees the water and everything built. */
  guard() {
    this.land.near.clear = (x: number, z: number, reach = 60) => (this.isTaken(x, z) || this.wet(x, z) > 0.4 ? -5 : this.free(x, z, reach));
  }
}
