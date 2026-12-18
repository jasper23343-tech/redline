import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boxUV } from '../materials';

/**
 * Geometry helpers for the procedural cockpit. Car space: x right, y up, -z forward, metres.
 * Parts are merged per material by Batch so the whole interior is a few dozen draw calls.
 */

export type V3 = [number, number, number];
export const v = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
export const mirrorX = (p: V3): V3 => [-p[0], p[1], p[2]];

export interface AddOpts {
  /** box-projected UVs in metres (default true); false keeps the geometry's own UVs */
  boxUv?: boolean;
  /** per-part colour (sRGB hex) written as a vertex colour */
  color?: number;
}

export class Batch {
  private readonly parts = new Map<string, THREE.BufferGeometry[]>();
  private readonly colored = new Set<string>();

  add(key: string, geo: THREE.BufferGeometry, m?: THREE.Matrix4, opts: AddOpts | boolean = {}) {
    const o: AddOpts = typeof opts === 'boolean' ? { boxUv: opts } : opts;
    if (m) geo.applyMatrix4(m);
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (o.boxUv !== false) g = boxUV(g);
    else if (!g.attributes.normal) g.computeVertexNormals();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (o.color !== undefined) {
      const c = new THREE.Color(o.color);
      const n = g.attributes.position.count;
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      this.colored.add(key);
    }
    const list = this.parts.get(key) ?? [];
    list.push(g);
    this.parts.set(key, list);
  }

  /** one mesh per key; returns them by key */
  build(mats: Record<string, THREE.Material>, parent: THREE.Object3D, shadows: boolean, noShadow: string[] = []): Record<string, THREE.Mesh> {
    const out: Record<string, THREE.Mesh> = {};
    for (const [key, list] of this.parts) {
      if (this.colored.has(key)) {
        for (const g of list) {
          if (g.attributes.color) continue;
          const a = new Float32Array(g.attributes.position.count * 3).fill(1);
          g.setAttribute('color', new THREE.BufferAttribute(a, 3));
        }
      }
      const geo = mergeGeometries(list, false);
      if (!geo) continue;
      const mat = mats[key];
      if (!mat) throw new Error('cockpit: no material for ' + key);
      if (this.colored.has(key)) (mat as THREE.MeshStandardMaterial).vertexColors = true;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = 'cockpit_' + key;
      mesh.castShadow = shadows && !noShadow.includes(key);
      mesh.receiveShadow = shadows;
      parent.add(mesh);
      out[key] = mesh;
    }
    return out;
  }
}

const Q = new THREE.Quaternion();
const E = new THREE.Euler();
export function at(pos: V3, rx = 0, ry = 0, rz = 0, s: V3 = [1, 1, 1], order: THREE.EulerOrder = 'XYZ'): THREE.Matrix4 {
  return new THREE.Matrix4().compose(v(pos), Q.setFromEuler(E.set(rx, ry, rz, order)), v(s));
}

export function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const x = w / 2, y = h / 2, c = Math.min(r, x, y);
  const s = new THREE.Shape();
  s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.quadraticCurveTo(x, -y, x, -y + c);
  s.lineTo(x, y - c); s.quadraticCurveTo(x, y, x - c, y); s.lineTo(-x + c, y);
  s.quadraticCurveTo(-x, y, -x, y - c); s.lineTo(-x, -y + c); s.quadraticCurveTo(-x, -y, -x + c, -y);
  return s;
}

/** rounded box centred on the origin (depth along z) */
export function rbox(w: number, h: number, d: number, r = 0.006, seg = 2): THREE.BufferGeometry {
  const bs = Math.min(r, w / 4, h / 4, d / 4);
  if (bs <= 0.0005) return new THREE.BoxGeometry(w, h, d);
  const g = new THREE.ExtrudeGeometry(roundedRectShape(w - 2 * bs, h - 2 * bs, bs * 0.8), {
    depth: d - 2 * bs, bevelEnabled: true, bevelSize: bs, bevelThickness: bs, bevelSegments: seg, curveSegments: 3,
  });
  g.translate(0, 0, -(d - 2 * bs) / 2);
  return g;
}

/** shape extruded along z by depth, centred, with a soft bevel */
export function slab(shape: THREE.Shape, depth: number, bevel = 0.002, curveSegments = 8): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(1e-4, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments,
  });
  g.translate(0, 0, -(depth - 2 * bevel) / 2);
  return g;
}

/** profile in the (z, y) plane extruded along x from x0 to x1 */
export function extrudeZY(profile: Array<[number, number]>, x0: number, x1: number, bevel = 0.004, curveSegments = 6): THREE.BufferGeometry {
  const s = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: x1 - x0 - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments,
  });
  // shape -x -> car z, shape y -> car y, extrusion z -> car x
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x0 + bevel, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1));
  return g;
}

/** flat polygon given in car space (roughly planar), triangulated in its best-fit plane */
export function panel(pts: V3[], thickness = 0): THREE.BufferGeometry {
  const P = pts.map(v);
  const n = new THREE.Vector3();
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y);
  }
  n.normalize();
  const t = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(n).normalize() : new THREE.Vector3(1, 0, 0).cross(n).normalize();
  const b = n.clone().cross(t);
  const p2 = P.map((p) => new THREE.Vector2(p.dot(t), p.dot(b)));
  const tris = THREE.ShapeUtils.triangulateShape(p2, []);
  const pos: number[] = [];
  const push = (p: THREE.Vector3) => pos.push(p.x, p.y, p.z);
  for (const [i, j, k] of tris) {
    const e1 = P[j].clone().sub(P[i]), e2 = P[k].clone().sub(P[i]);
    if (e1.cross(e2).dot(n) >= 0) { push(P[i]); push(P[j]); push(P[k]); } else { push(P[i]); push(P[k]); push(P[j]); }
  }
  if (thickness > 0) {
    const off = n.clone().multiplyScalar(-thickness);
    const n0 = pos.length;
    for (let i = 0; i < n0; i += 9) {
      const a = new THREE.Vector3(pos[i], pos[i + 1], pos[i + 2]).add(off);
      const bb = new THREE.Vector3(pos[i + 3], pos[i + 4], pos[i + 5]).add(off);
      const c = new THREE.Vector3(pos[i + 6], pos[i + 7], pos[i + 8]).add(off);
      push(a); push(c); push(bb);
    }
    // edges
    for (let i = 0; i < P.length; i++) {
      const a = P[i], bq = P[(i + 1) % P.length];
      const a2 = a.clone().add(off), b2 = bq.clone().add(off);
      push(a); push(a2); push(bq); push(bq); push(a2); push(b2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function tube(points: V3[], r: number, radial = 10, closed = false, curveType: 'centripetal' | 'chordal' | 'catmullrom' = 'centripetal', step = 0.03): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(v), closed, curveType);
  const len = curve.getLength();
  return new THREE.TubeGeometry(curve, Math.max(4, Math.ceil(len / step)), r, radial, closed);
}

/** straight tube between two points (a cylinder), optionally capped */
export function rod(a: V3, b: V3, r: number, radial = 12, capped = false): THREE.BufferGeometry {
  const A = v(a), B = v(b);
  const len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r, r, len, radial, 1, !capped);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return g;
}

export function capsule(a: V3, b: V3, r: number, radial = 12): THREE.BufferGeometry {
  const A = v(a), B = v(b);
  const len = A.distanceTo(B);
  const g = new THREE.CapsuleGeometry(r, len, 4, radial);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return g;
}

/** ellipsoid blob (scaled sphere) at a point */
export function blob(c: V3, r: V3, rx = 0, ry = 0, rz = 0): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 18, 12);
  g.applyMatrix4(at(c, rx, ry, rz, r));
  return g;
}

/**
 * A strip between two polylines (same point count), given a thickness along the strip normal.
 * Used for trims that have to meet the glass and body edges exactly.
 */
export function ribbon(a: V3[], b: V3[], thickness = 0, flip = false): THREE.BufferGeometry {
  const pos: number[] = [];
  const quad = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3) => {
    if (flip) pos.push(p.x, p.y, p.z, r.x, r.y, r.z, q.x, q.y, q.z, p.x, p.y, p.z, s.x, s.y, s.z, r.x, r.y, r.z);
    else pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z, p.x, p.y, p.z, r.x, r.y, r.z, s.x, s.y, s.z);
  };
  const A = a.map(v), B = b.map(v);
  const nrm: THREE.Vector3[] = [];
  for (let i = 0; i < A.length; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(A.length - 1, i + 1);
    const along = A[i1].clone().sub(A[i0]);
    const across = B[i].clone().sub(A[i]);
    nrm.push(along.cross(across).normalize().multiplyScalar(flip ? -1 : 1));
  }
  for (let i = 0; i < A.length - 1; i++) quad(A[i], A[i + 1], B[i + 1], B[i]);
  if (thickness > 0) {
    const A2 = A.map((p, i) => p.clone().addScaledVector(nrm[i], -thickness));
    const B2 = B.map((p, i) => p.clone().addScaledVector(nrm[i], -thickness));
    const f = !flip;
    const quad2 = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3) => {
      if (f) pos.push(p.x, p.y, p.z, r.x, r.y, r.z, q.x, q.y, q.z, p.x, p.y, p.z, s.x, s.y, s.z, r.x, r.y, r.z);
      else pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z, p.x, p.y, p.z, r.x, r.y, r.z, s.x, s.y, s.z);
    };
    for (let i = 0; i < A.length - 1; i++) {
      quad2(A2[i], A2[i + 1], B2[i + 1], B2[i]);
      quad2(A[i], A[i + 1], A2[i + 1], A2[i]);
      quad(B[i], B[i + 1], B2[i + 1], B2[i]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** welds coincident vertices so a faceted surface shades smoothly (returns an indexed geometry) */
export function smoothNormals(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (g.attributes.normal) g.deleteAttribute('normal');
  const m = mergeVertices(g, 1e-5);
  m.computeVertexNormals();
  return m;
}

/** lofted surface through rings of points (all rings the same length), optionally closed around */
export function loft(rings: V3[][], closedRing = false, flip = false): THREE.BufferGeometry {
  const pos: number[] = [];
  const n = rings[0].length;
  const seg = closedRing ? n : n - 1;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < seg; i++) {
      const a = rings[r][i], b = rings[r][(i + 1) % n], c = rings[r + 1][(i + 1) % n], d = rings[r + 1][i];
      if (flip) pos.push(...a, ...c, ...b, ...a, ...d, ...c);
      else pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return smoothNormals(g);
}

/** triangular weld gusset in the plane of three points, thickness t */
export function gusset(a: V3, b: V3, c: V3, t = 0.004): THREE.BufferGeometry {
  return panel([a, b, c], t);
}

/** sample a polyline at fraction u (0..1) by arc length */
export function along(points: V3[], u: number): V3 {
  const curve = new THREE.CatmullRomCurve3(points.map(v), false, 'centripetal');
  const p = curve.getPointAt(Math.min(1, Math.max(0, u)));
  return [p.x, p.y, p.z];
}

export function lerp3(a: V3, b: V3, t: number): V3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** flips triangles so every face points toward a point (single-sided trims seen from the driver) */
export function faceToward(g: THREE.BufferGeometry, target: V3): THREE.BufferGeometry {
  const geo = g.index ? g.toNonIndexed() : g;
  const p = geo.attributes.position as THREE.BufferAttribute;
  const T = v(target);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(b, a).cross(m.subVectors(c, a));
    m.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    if (n.dot(T.clone().sub(m)) < 0) {
      p.setXYZ(i + 1, c.x, c.y, c.z);
      p.setXYZ(i + 2, b.x, b.y, b.z);
    }
  }
  p.needsUpdate = true;
  return smoothNormals(geo);
}

/**
 * Flat band along a path (a harness strap): width across, `up` hints which way the band's face
 * points. UVs: u = metres along, v = 0..1 across.
 */
export function band(points: V3[], width: number, up: V3, samples = 24): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(v), false, 'centripetal');
  const U = v(up).normalize();
  const pos: number[] = [], uv: number[] = [];
  let len = 0;
  let prev = curve.getPointAt(0);
  const L: THREE.Vector3[] = [], R: THREE.Vector3[] = [], D: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPointAt(t);
    len += p.distanceTo(prev); prev = p;
    const tan = curve.getTangentAt(t);
    const side = tan.clone().cross(U).normalize().multiplyScalar(width / 2);
    L.push(p.clone().sub(side)); R.push(p.clone().add(side)); D.push(len);
  }
  for (let i = 0; i < samples; i++) {
    const q = [L[i], R[i], R[i + 1], L[i], R[i + 1], L[i + 1]];
    const w = [[D[i], 0], [D[i], 1], [D[i + 1], 1], [D[i], 0], [D[i + 1], 1], [D[i + 1], 0]];
    for (let k = 0; k < 6; k++) { pos.push(q[k].x, q[k].y, q[k].z); uv.push(w[k][0] / 0.4, w[k][1]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return smoothNormals(g);
}

/** quadratic Bezier through a control point */
export function bez(a: V3, c: V3, b: V3, t: number): V3 {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1], u * u * a[2] + 2 * u * t * c[2] + t * t * b[2]];
}

/** point on a polyline at a given y (linear, clamped/extrapolated at the ends) */
export function atY(line: V3[], y: number): V3 {
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1];
    if ((y >= a[1] && y <= b[1]) || i === line.length - 2 || (i === 0 && y < a[1])) {
      const t = (y - a[1]) / (b[1] - a[1] || 1e-6);
      return lerp3(a, b, t);
    }
  }
  return line[line.length - 1];
}
