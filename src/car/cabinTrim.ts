/**
 * Finds the body triangles that face into the cabin (inner door skins, the inside of the
 * A-pillars and the windscreen header). Road-car models often leave these in body colour;
 * in a GT3 interior they are trimmed, so the model re-materials them.
 *
 * Positions are car space (x right, y up, -z forward). Returns one flag per triangle.
 */
export interface CabinBox { x: number; y0: number; y1: number; z0: number; z1: number }

export const DEFAULT_CABIN_BOX: CabinBox = { x: 0.86, y0: 0.7, y1: 1.3, z0: -1.15, z1: 0.45 };

export function cabinFaceMask(pos: ArrayLike<number>, index: ArrayLike<number> | null, box: CabinBox = DEFAULT_CABIN_BOX): Uint8Array {
  const triCount = (index ? index.length : pos.length / 3) / 3;
  const mask = new Uint8Array(triCount);
  for (let t = 0; t < triCount; t++) {
    const ia = index ? index[t * 3] : t * 3, ib = index ? index[t * 3 + 1] : t * 3 + 1, ic = index ? index[t * 3 + 2] : t * 3 + 2;
    const ax = pos[ia * 3], ay = pos[ia * 3 + 1], az = pos[ia * 3 + 2];
    const bx = pos[ib * 3], by = pos[ib * 3 + 1], bz = pos[ib * 3 + 2];
    const cx = pos[ic * 3], cy = pos[ic * 3 + 1], cz = pos[ic * 3 + 2];
    const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3;
    if (Math.abs(mx) > box.x || my < box.y0 || my > box.y1 || mz < box.z0 || mz > box.z1) continue;
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az, e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-12) continue;
    nx /= l; ny /= l; nz /= l;
    const inward = Math.abs(mx) > 0.25 && nx * Math.sign(mx) < -0.35;
    const down = ny < -0.45;
    const toDriver = nz > 0.45 && mz < -0.15 && my > 0.88;
    const sill = ny > 0.5 && Math.abs(mx) > 0.55 && Math.abs(mx) < 0.78 && my > 0.8 && my < 0.97 && mz > -0.66 && mz < 0.45;
    if (inward || down || toDriver || sill) mask[t] = 1;
  }
  return mask;
}

/** the inside of the cabin, where the road car's own interior bits live */
export const INNER_CABIN_BOX: CabinBox = { x: 0.74, y0: 0.15, y1: 1.12, z0: -0.88, z1: 0.42 };

/** flags triangles whose centroid lies inside the box (road-car interior parts to drop) */
export function insideMask(pos: ArrayLike<number>, index: ArrayLike<number> | null, box: CabinBox = INNER_CABIN_BOX): Uint8Array {
  const triCount = (index ? index.length : pos.length / 3) / 3;
  const mask = new Uint8Array(triCount);
  for (let t = 0; t < triCount; t++) {
    let mx = 0, my = 0, mz = 0;
    for (let k = 0; k < 3; k++) {
      const i = index ? index[t * 3 + k] : t * 3 + k;
      mx += pos[i * 3]; my += pos[i * 3 + 1]; mz += pos[i * 3 + 2];
    }
    mx /= 3; my /= 3; mz /= 3;
    if (Math.abs(mx) < box.x && my > box.y0 && my < box.y1 && mz > box.z0 && mz < box.z1) mask[t] = 1;
  }
  return mask;
}

export interface CabinCut {
  /** windscreen base and top: [z, y] at the centre line */
  screenBase: [number, number];
  screenTop: [number, number];
  halfWidth: number;
  floorY: number;
  roofY: number;
  rearZ: number;
}

/**
 * Flags triangles of the road car's own trim that sit inside the cabin the procedural cockpit
 * fills: within the side walls, above the floor, ahead of the rear bulkhead, under the roof and
 * behind (under) the windscreen. Anything outside the glass line (cowl, wipers, exterior trim)
 * is kept, so the exterior stays closed.
 */
export function cabinCutMask(pos: ArrayLike<number>, index: ArrayLike<number> | null, c: CabinCut): Uint8Array {
  const triCount = (index ? index.length : pos.length / 3) / 3;
  const mask = new Uint8Array(triCount);
  const [bz, by] = c.screenBase, [tz, ty] = c.screenTop;
  const slope = (ty - by) / (tz - bz);
  const xw = c.halfWidth - 0.05;
  for (let t = 0; t < triCount; t++) {
    let mx = 0, my = 0, mz = 0;
    for (let k = 0; k < 3; k++) {
      const i = index ? index[t * 3 + k] : t * 3 + k;
      mx += pos[i * 3]; my += pos[i * 3 + 1]; mz += pos[i * 3 + 2];
    }
    mx /= 3; my /= 3; mz /= 3;
    if (Math.abs(mx) >= xw || my <= c.floorY - 0.05 || my >= c.roofY + 0.2 || mz <= bz - 0.02 || mz >= c.rearZ) continue;
    // under the windscreen: below the glass line (with a small margin so the cowl stays)
    if (mz < tz && my > by + slope * (mz - bz) - 0.006) continue;
    mask[t] = 1;
  }
  return mask;
}
