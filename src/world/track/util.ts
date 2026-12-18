import * as THREE from 'three';

/**
 * Every texture that tiles along the track is laid out in "local s" = s - sOffset(chunk), where sOffset is a
 * multiple of S_PERIOD. Any texture period along s must divide S_PERIOD so chunk seams are invisible.
 */
export const S_PERIOD = 256;
export const sOffsetFor = (s0: number) => Math.floor(s0 / S_PERIOD) * S_PERIOD;

/** let the loading screen repaint between build steps */
export const yieldFrame = () => new Promise<void>((r) => setTimeout(r, 0));

/** small fast seeded PRNG (mulberry32) */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** deterministic 0..1 hash of an integer */
export function hash01(n: number): number {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

export function maxAniso(renderer: THREE.WebGLRenderer) {
  return Math.min(8, renderer.capabilities.getMaxAnisotropy());
}

/** mipmapped, anisotropic, optionally repeating texture setup */
export function configureTexture<T extends THREE.Texture>(tex: T, renderer: THREE.WebGLRenderer, srgb: boolean, repeat = true): T {
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = maxAniso(renderer);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

/**
 * Growable triangle-list builder (indexed). Used for every merged trackside mesh.
 * Faces are given CCW as seen from the side their normal points to.
 */
export class MeshBuilder {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];
  readonly idx: number[] = [];
  constructor(readonly withColor = false) {}

  get vertexCount() { return this.pos.length / 3; }
  get empty() { return this.idx.length === 0; }

  v(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, color?: THREE.Color): number {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    if (this.withColor) { const c = color ?? WHITE; this.col.push(c.r, c.g, c.b); }
    return this.pos.length / 3 - 1;
  }

  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  quad(a: number, b: number, c: number, d: number) { this.idx.push(a, b, c, a, c, d); }

  /** quad whose winding is chosen so that its geometric normal agrees with `want` */
  quadFacing(a: number, b: number, c: number, d: number, want: THREE.Vector3) {
    const P = this.pos;
    _a.set(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]);
    _b.set(P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]);
    _c.crossVectors(_a, _b);
    if (_c.dot(want) >= 0) this.quad(a, b, c, d); else this.quad(a, d, c, b);
  }

  /**
   * Rectangle centered at c with in-plane unit axes u, v (u x v = normal). uv rect [u0,v0]-[u1,v1]
   * defaults to meters (so tiling textures keep their scale).
   */
  face(c: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, hu: number, hv: number,
    color?: THREE.Color, rect?: [number, number, number, number]) {
    const n = _c.crossVectors(u, v).normalize().clone();
    const [u0, v0, u1, v1] = rect ?? [0, 0, hu * 2, hv * 2];
    const p = new THREE.Vector3();
    const i0 = this.v(p.copy(c).addScaledVector(u, -hu).addScaledVector(v, -hv), n, u0, v0, color);
    const i1 = this.v(p.copy(c).addScaledVector(u, hu).addScaledVector(v, -hv), n, u1, v0, color);
    const i2 = this.v(p.copy(c).addScaledVector(u, hu).addScaledVector(v, hv), n, u1, v1, color);
    const i3 = this.v(p.copy(c).addScaledVector(u, -hu).addScaledVector(v, hv), n, u0, v1, color);
    this.quad(i0, i1, i2, i3);
  }

  /** oriented box. ax, ay must be orthonormal; az = ax x ay. Half extents hx, hy, hz. */
  box(c: THREE.Vector3, ax: THREE.Vector3, ay: THREE.Vector3, hx: number, hy: number, hz: number,
    color?: THREE.Color, skipBottom = true) {
    const az = new THREE.Vector3().crossVectors(ax, ay).normalize();
    const nax = ax.clone().negate(), nay = ay.clone().negate(), naz = az.clone().negate();
    const fc = new THREE.Vector3();
    this.face(fc.copy(c).addScaledVector(ax, hx), ay, az, hy, hz, color);
    this.face(fc.copy(c).addScaledVector(ax, -hx), az, ay, hz, hy, color);
    this.face(fc.copy(c).addScaledVector(ay, hy), az, ax, hz, hx, color);
    if (!skipBottom) this.face(fc.copy(c).addScaledVector(ay, -hy), ax, az, hx, hz, color);
    this.face(fc.copy(c).addScaledVector(az, hz), ax, ay, hx, hy, color);
    this.face(fc.copy(c).addScaledVector(az, -hz), ay, ax, hy, hx, color);
    void nax; void nay; void naz;
  }

  /** vertical-ish prism (tube) from a to b, `sides` facets, smooth normals, no caps */
  tube(a: THREE.Vector3, b: THREE.Vector3, r: number, sides: number, color?: THREE.Color) {
    const axis = new THREE.Vector3().subVectors(b, a);
    const len = axis.length();
    axis.normalize();
    const ref = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const e1 = new THREE.Vector3().crossVectors(axis, ref).normalize();
    const e2 = new THREE.Vector3().crossVectors(axis, e1).normalize();
    const base = this.vertexCount;
    const n = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i <= sides; i++) {
      const ang = (i / sides) * Math.PI * 2;
      n.copy(e1).multiplyScalar(Math.cos(ang)).addScaledVector(e2, Math.sin(ang));
      this.v(p.copy(a).addScaledVector(n, r), n, i / sides, 0, color);
      this.v(p.copy(b).addScaledVector(n, r), n, i / sides, len, color);
    }
    for (let i = 0; i < sides; i++) {
      const i0 = base + i * 2, i1 = i0 + 1, i2 = i0 + 2, i3 = i0 + 3;
      // outward facing: (i0 -> i2 -> i3) with e1,e2 orientation
      this.quadFacingIdx(i0, i2, i3, i1);
    }
  }

  private quadFacingIdx(a: number, b: number, c: number, d: number) {
    // outward normal is the stored vertex normal of a
    const P = this.nor;
    const want = new THREE.Vector3(P[a * 3] + P[b * 3], P[a * 3 + 1] + P[b * 3 + 1], P[a * 3 + 2] + P[b * 3 + 2]);
    this.quadFacing(a, b, c, d, want);
  }

  toGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.withColor) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const vc = this.vertexCount;
    g.setIndex(vc > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

const WHITE = new THREE.Color(1, 1, 1);

/** linear-space color from an sRGB hex (THREE.Color does the conversion with ColorManagement on) */
export const col = (hex: number) => new THREE.Color(hex);

export function makeMesh(geo: THREE.BufferGeometry, mat: THREE.Material, opts: { cast?: boolean; receive?: boolean; name?: string } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = !!opts.cast;
  m.receiveShadow = opts.receive ?? true;
  m.matrixAutoUpdate = false;
  m.updateMatrix();
  if (opts.name) m.name = opts.name;
  return m;
}
