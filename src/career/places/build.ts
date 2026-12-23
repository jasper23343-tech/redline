import * as T from 'three';
import { surface } from './surface';

export const PLAIN = 0, WINDOWS = 1, CURTAIN = 2, GLOW = 3, METAL = 4, SCREEN = 5, SEATS = 6, STONE = 7, BALCONY = 8, HALL = 9, PEOPLE = 10;
export type V = [number, number, number];
type Tile = { away: boolean; pos: number[]; nor: number[]; col: number[]; data: number[]; index: number[] };
const tint = new T.Color();

/** Everything a place is made of, merged by area into a few meshes that share one material. */
export class Build {
  private tiles = new Map<string, Tile>();
  /** the tile the next parts go into */
  into: 'near' | 'mid' | 'far' = 'near';
  constructor(readonly night: boolean, private cx: number, private cz: number) {}
  /** near and middle things are kept apart by quarter, so that half of them can be skipped */
  tile(x: number, z: number) {
    const name = this.into === 'far' ? 'far' : this.into + (x > this.cx ? 1 : 0) + (z > this.cz ? 1 : 0);
    let t = this.tiles.get(name);
    if (!t) this.tiles.set(name, (t = { away: this.into !== 'near', pos: [], nor: [], col: [], data: [], index: [] }));
    return t;
  }
  vertex(t: Tile, x: number, y: number, z: number, nx: number, ny: number, nz: number, color: number, kind: number, u: number, v: number, seed: number) {
    t.pos.push(x, y, z);
    t.nor.push(nx, ny, nz);
    tint.setHex(color);
    // floodlights only reach what stands close to the course
    if (this.night && t.away && kind !== GLOW && kind !== SCREEN) tint.multiplyScalar(0.4);
    t.col.push(tint.r, tint.g, tint.b);
    t.data.push(kind, u, v, seed);
    return t.pos.length / 3 - 1;
  }
  frame(x: number, y: number, z: number, yaw = 0) { return new Frame(this, x, y, z, yaw); }
  triangles() { let n = 0; for (const t of this.tiles.values()) n += t.index.length / 3; return n; }
  done(shadows: (tile: string) => boolean) {
    const group = new T.Group(), mat = surface(this.night);
    group.name = 'place';
    for (const [name, t] of this.tiles) {
      if (!t.index.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(t.pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(t.nor, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(t.col, 3));
      g.setAttribute('facade', new T.Float32BufferAttribute(t.data, 4));
      g.setIndex(t.index);
      const m = new T.Mesh(g, mat);
      m.name = 'place-' + name;
      m.castShadow = shadows(name);
      m.receiveShadow = true;
      group.add(m);
    }
    return group;
  }
}

/** Local axes: x along the yaw, y up, z to its right. */
export class Frame {
  private c: number;
  private s: number;
  private t: Tile;
  seed: number;
  constructor(readonly b: Build, readonly x: number, readonly y: number, readonly z: number, readonly yaw: number) {
    this.c = Math.cos(yaw);
    this.s = Math.sin(yaw);
    this.t = b.tile(x, z);
    this.seed = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
  }
  world(x: number, y: number, z: number): V { return [this.x + x * this.c - z * this.s, this.y + y, this.z + x * this.s + z * this.c]; }
  at(x: number, y: number, z: number, turn = 0) { const p = this.world(x, y, z); return new Frame(this.b, p[0], p[1], p[2], this.yaw + turn); }
  private put(t: Tile, p: V, n: V, color: number, kind: number, u: number, v: number) {
    const w = this.world(...p);
    return this.b.vertex(t, w[0], w[1], w[2], n[0] * this.c - n[2] * this.s, n[1], n[0] * this.s + n[2] * this.c, color, kind, u, v, this.seed);
  }
  /** Flat polygon through corners in order; the front is where they run counter-clockwise. */
  face(pts: V[], color: number, kind = PLAIN, uv?: [number, number][]) {
    const t = this.t, [a, b, c] = pts;
    const e: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n: V = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1;
    n[0] /= l; n[1] /= l; n[2] /= l;
    const k = pts.map((p, i) => this.put(t, p, n, color, kind, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0));
    for (let i = 1; i < k.length - 1; i++) t.index.push(k[0], k[i], k[i + 1]);
  }
  /** A box by its centre and size. */
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number, kind = PLAIN, top = color) {
    const X = sx / 2, Y = sy / 2, Z = sz / 2, v = (a: number, b: number, c: number): V => [x + a * X, y + b * Y, z + c * Z];
    // pictures fill the longest side, everything else is measured in metres
    const k = kind === SCREEN ? 1 / Math.max(sx, sy, sz) : 1, wall = (p: V[], w: number) => this.face(p, color, kind, [[0, 0], [w * k, 0], [w * k, sy * k], [0, sy * k]]);
    wall([v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)], sx);
    wall([v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1)], sx);
    wall([v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1)], sz);
    wall([v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1)], sz);
    const flat = kind === GLOW || kind === METAL || kind === STONE ? kind : PLAIN;
    this.face([v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)], top, flat);
    if (y - Y > 0.5) this.face([v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)], top, flat);
  }
  /** Walls and flat roof over a footprint, given as x, z pairs with x turning towards z. */
  prism(p: [number, number][], y0: number, y1: number, color: number, kind = PLAIN, roof = color, lid = true) {
    let u = 0;
    const n = p.length;
    for (let i = 0; i < n; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % n], w = Math.hypot(bx - ax, bz - az);
      if (w < 0.05) continue;
      this.face([[bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz]], color, kind, [[u + w, 0], [u, 0], [u, y1 - y0], [u + w, y1 - y0]]);
      u += w;
    }
    if (lid) this.lid(p, y1, roof);
  }
  lid(p: [number, number][], y: number, color: number, kind = PLAIN, down = false) {
    const t = this.t, flat = p.map(([x, z]) => new T.Vector2(x, z));
    const k = p.map(([x, z]) => this.put(t, [x, y, z], [0, down ? -1 : 1, 0], color, kind, x, z));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(flat, [])) {
      const cross = (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]);
      if (cross > 0 !== down) t.index.push(k[a], k[c], k[b]); else t.index.push(k[a], k[b], k[c]);
    }
  }
  /** Smooth surface over a grid. `both` adds the back, for thin roofs and sails. */
  sheet(f: (u: number, v: number) => V, nu: number, nv: number, color: number | ((u: number, v: number) => number), kind = PLAIN, both = false, size: [number, number] = [1, 1]) {
    const t = this.t, e = 1e-3;
    for (const side of both ? [1, -1] : [1]) {
      const at: number[] = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = f(u, v), w = Math.min(0.985, Math.max(0.015, v)), a = f(Math.max(0, u - e), w), b = f(Math.min(1, u + e), w), c = f(u, w - e), d = f(u, w + e);
        const x: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y: V = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
        const n: V = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = (Math.hypot(...n) || 1) * side;
        at.push(this.put(t, p, l * l < 1e-22 ? [0, side, 0] : [n[0] / l, n[1] / l, n[2] / l], typeof color === 'number' ? color : color(u, v), kind, u * size[0], v * size[1]));
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = j * (nu + 1) + i, q = k + nu + 1;
        if (side > 0) t.index.push(at[k], at[k + 1], at[q + 1], at[k], at[q + 1], at[q]);
        else t.index.push(at[k], at[q + 1], at[k + 1], at[k], at[q], at[q + 1]);
      }
    }
  }
  /** Turned shape: radius and height pairs from the bottom up. */
  lathe(profile: [number, number][], sides: number, color: number, kind = PLAIN, x = 0, z = 0, sx = 1, sz = 1) {
    for (let i = 1; i < profile.length; i++) {
      const [r0, y0] = profile[i - 1], [r1, y1] = profile[i], r = Math.max(r0, r1);
      this.sheet((u, v) => { const a = -u * Math.PI * 2, q = r0 + (r1 - r0) * v; return [x + Math.cos(a) * q * sx, y0 + (y1 - y0) * v, z + Math.sin(a) * q * sz]; }, sides, 1, color, kind, false, [r * Math.PI * 2, Math.hypot(y1 - y0, r1 - r0)]);
    }
  }
  /** Round bar through points. */
  tube(pts: V[], radius: number | ((k: number) => number), color: number, sides = 5, kind = PLAIN) {
    const t = this.t, n = pts.length, up = new T.Vector3(0, 1, 0), d = new T.Vector3(), a = new T.Vector3(), c = new T.Vector3();
    let last: number[] = [], run = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)], r = typeof radius === 'number' ? radius : radius(i / (n - 1));
      d.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
      a.crossVectors(Math.abs(d.y) > 0.95 ? new T.Vector3(1, 0, 0) : up, d).normalize();
      c.crossVectors(d, a);
      if (i) run += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
      const row: number[] = [];
      for (let k = 0; k <= sides; k++) {
        const w = (k / sides) * Math.PI * 2, x = Math.cos(w), y = Math.sin(w), m: V = [a.x * x + c.x * y, a.y * x + c.y * y, a.z * x + c.z * y];
        row.push(this.put(t, [p[0] + m[0] * r, p[1] + m[1] * r, p[2] + m[2] * r], m, color, kind, (k / sides) * r * 6.28, run));
      }
      if (i) for (let k = 0; k < sides; k++) t.index.push(last[k], last[k + 1], row[k + 1], last[k], row[k + 1], row[k]);
      last = row;
    }
  }
  /** Square bar between two points. */
  beamTo(a: V, b: V, r: number, color: number) { this.tube([a, b], r, color, 4, METAL); }
  ball(x: number, y: number, z: number, r: number, color: number, kind = PLAIN, nu = 12, nv = 8, from = 0) {
    this.sheet((u, v) => { const a = -u * Math.PI * 2, b = Math.PI * (from + (1 - from) * v) - Math.PI / 2; return [x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(b) * r, z + Math.sin(a) * Math.cos(b) * r]; }, nu, nv, color, kind, false, [1, 1]);
  }
}
