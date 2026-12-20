import * as THREE from 'three';
import { hash2 } from '../../gfx/noise';
import { lightState } from '../../gfx/state';
import type { BuildingRec, Heightfield } from './data';
import { NOISE_GLSL } from './glsl';
import type { BuildingPhoto } from './photo';

/*
 * OSM footprints as believable buildings. tools/buildings.py classifies each footprint (class, eave height, roof
 * shape, wall / roof material, tints) and keeps generic buildings away from the track; this file turns the records
 * into geometry: walls with a plinth (a basement where the ground falls away), gable / hipped / mono-pitch / flat
 * roofs with parapets, a door, and raked grandstands with seats and a cantilevered roof that face the track.
 * Brick courses, rubble stone, half-timbering, metal cladding, concrete panels, curtain walls, boards, windows,
 * roof tiles / slate / standing seams are drawn in the shader from per-vertex wall coordinates (metres), so the
 * look holds up close. With the photo layers loaded (photo.ts BUILDING_LAYERS: CC0 Poly Haven, one texture-array
 * layer per material) walls and roofs take the photo albedo over the building's tint, its roughness and normal map;
 * the procedural patterns remain the fallback and draw windows, timber framing, doors and seats either way.
 * Windows light up at night from lightState.lamps. Everything shares one material, merged per 1 km chunk.
 */

const CHUNK = 1024;

// classes (bd.z hundreds digit) and materials (floor of bd.w), matching tools/buildings.py
const CLS: Record<string, number> = { house: 0, apartments: 1, shed: 2, industrial: 3, commercial: 4, farm: 5, church: 6, grandstand: 7 };
const W_RENDER = 0, W_CONCRETE = 5, W_GLASS = 6;
const R_TILE = 0, R_SLATE = 1, R_METAL = 2, R_FLAT = 3;

// fallbacks for records written before tools/buildings.py (no class / material / tint)
const OLD_WALLS = [0xe8e5dc, 0xe2d9c0, 0xd9d4c6, 0xc9c8c2, 0xeadfb8, 0xd8cfbd, 0xf0ede6];
const OLD_ROOFS = [0x2c2e33, 0x34363b, 0x7a3c27, 0x8a4a30];

// bd.z = type * 1000 + class * 100 + eave height; bd.w = material + seed * 0.98
const T_WALL = 1, T_PLINTH = 2, T_ROOF = 3, T_FLATROOF = 4, T_GABLE = 5, T_SEAT = 6, T_STAND = 7, T_DOOR = 8;

type V2 = [number, number];
type V3 = number[];

/** where a grandstand's seats are (stand frame: ux/uz along, f toward the track), for the crowd (Crowd.ts) */
export interface StandRec {
  ux: number; uz: number; fx: number; fz: number;
  a0: number; a1: number; d1: number;
  yFront: number; rise: number; rd: number; rows: number;
  seed: number;
}

class Builder {
  stands: StandRec[] = [];
  pos: number[] = []; nrm: number[] = []; col: number[] = []; bd: number[] = [];
  private tmpA = new THREE.Vector3(); private tmpB = new THREE.Vector3(); private tmpN = new THREE.Vector3();

  tri(a: V3, b: V3, c: V3, color: THREE.Color, bdA: number[], bdB: number[], bdC: number[]) {
    this.tmpA.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    this.tmpB.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    this.tmpN.crossVectors(this.tmpA, this.tmpB);
    const l = this.tmpN.length();
    if (l < 1e-6) return;
    this.tmpN.multiplyScalar(1 / l);
    for (const [p, d] of [[a, bdA], [b, bdB], [c, bdC]] as const) {
      this.pos.push(p[0], p[1], p[2]);
      this.nrm.push(this.tmpN.x, this.tmpN.y, this.tmpN.z);
      this.col.push(color.r, color.g, color.b);
      this.bd.push(d[0], d[1], d[2], d[3]);
    }
  }
  quad(a: V3, b: V3, c: V3, d: V3, color: THREE.Color, ba: number[], bb: number[], bc: number[], bdd: number[]) {
    this.tri(a, b, c, color, ba, bb, bc);
    this.tri(a, c, d, color, ba, bc, bdd);
  }
  /** a quad turned to face `n` (x, y, z), whatever order its corners came in */
  quadFacing(a: V3, b: V3, c: V3, d: V3, n: V3, color: THREE.Color, ba: number[], bb: number[], bc: number[], bdd: number[]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const dot = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (dot >= 0) this.quad(a, b, c, d, color, ba, bb, bc, bdd);
    else this.quad(a, d, c, b, color, ba, bdd, bc, bb);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('bd', new THREE.Float32BufferAttribute(this.bd, 4));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

function signedArea(p: V2[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; }
  return a / 2;
}

/** minimum-area rectangle: corners (ring order), long and short side */
function minRect(p: V2[]): { q: V2[]; long: number; short: number; area: number } {
  let best = { q: p, long: 0, short: 0, area: Infinity };
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(ang), s = Math.sin(ang);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of p) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const area = (u1 - u0) * (v1 - v0);
    if (area < best.area) {
      const w = (u: number, v: number): V2 => [u * c - v * s, u * s + v * c];
      best = { q: [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)], long: Math.max(u1 - u0, v1 - v0), short: Math.min(u1 - u0, v1 - v0), area };
    }
  }
  return best;
}

const col = (hex: number) => new THREE.Color(hex);

interface Site { base: number; floor0: number; eaveH: number; eave: number; cx: number; cz: number }

function site(p: V2[], hf: Heightfield, eaveH: number): Site {
  let cx = 0, cz = 0;
  for (const [x, z] of p) { cx += x; cz += z; }
  cx /= p.length; cz /= p.length;
  let gMin = hf.heightAt(cx, cz), gMax = gMin;
  for (const [x, z] of p) { const g = hf.heightAt(x, z); gMin = Math.min(gMin, g); gMax = Math.max(gMax, g); }
  // floors count from the high side; where the ground falls away the wall goes on down as a plinth / basement
  const floor0 = gMin + Math.min(gMax - gMin, 4) * 0.8;
  return { base: gMin - 0.4, floor0, eaveH, eave: floor0 + eaveH, cx, cz };
}

function addBuilding(B: Builder, rec: BuildingRec, hf: Heightfield, idx: number) {
  let p = rec.p.map((q) => [q[0], q[1]] as V2);
  if (p.length < 3) return;
  if (signedArea(p) > 0) p = p.reverse();     // counter-clockwise seen from above: wall quads (p_i, p_i+1, up) face out
  const cls = rec.k && rec.k in CLS ? CLS[rec.k] : 0;
  const seed = hash2(idx, 3, 9);
  const legacy = rec.w === undefined;
  if (cls === CLS.grandstand && rec.f) { addGrandstand(B, p, rec, hf, seed); return; }

  // near-rectangular outlines with extra vertices (OSM traces) become their rectangle, so they get a proper roof
  const area = Math.abs(signedArea(p));
  const mr = minRect(p);
  if (p.length > 4 && area > mr.area * 0.88) { p = mr.q; if (signedArea(p) > 0) p = p.reverse(); }
  const n = p.length;

  const wallMat = rec.w ?? W_RENDER;
  let roofShape = rec.r ?? 'gabled';
  if (legacy) roofShape = area > 380 || (rec.h ?? 0) < 3.2 ? 'flat' : 'gabled';
  const roofMat = roofShape === 'flat' ? R_FLAT : (rec.rm ?? R_SLATE);
  const S = site(p, hf, Math.max(2.3, rec.h));
  const wallCol = col(rec.c ?? OLD_WALLS[Math.floor(hash2(idx, 5, 2) * OLD_WALLS.length)]);
  const roofCol = col(rec.rc ?? OLD_ROOFS[Math.floor(hash2(idx, 7, 4) * OLD_ROOFS.length)]);
  // per-building weathering of the tint
  const v = 0.92 + 0.12 * hash2(idx, 8, 1);
  wallCol.multiplyScalar(v); roofCol.multiplyScalar(0.94 + 0.1 * hash2(idx, 9, 6));
  const matW = wallMat + seed * 0.98;
  const zW = (t: number) => t * 1000 + cls * 100 + S.eaveH;
  const flat = roofShape === 'flat' || (n !== 4 && n > 12);
  const parapet = flat ? (cls === CLS.house ? 0.25 : 0.7) : 0;

  // walls, from below the lowest ground to the eave (+ parapet); y in bd counts from floor0
  let u = 0, longest = -1, longLen = 0;
  const top = S.eave + parapet;
  for (let i = 0; i < n; i++) {
    const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % n];
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.05) continue;
    const z = zW(T_WALL), y0 = S.base - S.floor0, y1 = top - S.floor0;
    B.quad([x1, S.base, z1], [x2, S.base, z2], [x2, top, z2], [x1, top, z1], wallCol,
      [u, y0, z, matW], [u + len, y0, z, matW], [u + len, y1, z, matW], [u, y1, z, matW]);
    if (parapet > 0) {   // inside face of the parapet
      B.quad([x2, S.eave, z2], [x1, S.eave, z1], [x1, top, z1], [x2, top, z2], wallCol,
        [u + len, -50, zW(T_PLINTH), matW], [u, -50, zW(T_PLINTH), matW], [u, -49, zW(T_PLINTH), matW], [u + len, -49, zW(T_PLINTH), matW]);
    }
    if (len > longLen) { longLen = len; longest = i; }
    u += len;
  }
  addDoor(B, p, longest, S, cls, wallMat, seed, idx);

  if (flat) {
    const contour = p.map(([x, z]) => new THREE.Vector2(x, z));
    const zf = zW(T_FLATROOF), m = R_FLAT + seed * 0.98;
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) {
      const A = [p[a][0], S.eave, p[a][1]], Bv = [p[b][0], S.eave, p[b][1]], C = [p[c][0], S.eave, p[c][1]];
      const ba = [A[0], A[2], zf, m], bb = [Bv[0], Bv[2], zf, m], bc = [C[0], C[2], zf, m];
      const up = (Bv[2] - A[2]) * (C[0] - A[0]) - (Bv[0] - A[0]) * (C[2] - A[2]);
      if (up >= 0) B.tri(A, Bv, C, roofCol, ba, bb, bc); else B.tri(A, C, Bv, roofCol, ba, bc, bb);
    }
    return;
  }

  // pitched roofs: houses steep, sheds / farms / industry low
  const pitchDeg = cls === CLS.industrial ? 12 + 6 * hash2(idx, 11, 3)
    : cls === CLS.shed ? (roofShape === 'shed' ? 10 : 22) + 8 * hash2(idx, 11, 3)
    : cls === CLS.farm ? 26 + 10 * hash2(idx, 11, 3)
    : roofMat === R_TILE ? 30 + 10 * hash2(idx, 11, 3) : 38 + 9 * hash2(idx, 11, 3);
  const tanP = Math.tan(pitchDeg * (Math.PI / 180));
  const over = cls === CLS.industrial ? 0.25 : 0.45;
  const mR = roofMat + seed * 0.98;
  const zr = zW(T_ROOF), zg = zW(T_GABLE);
  const { cx, cz, eave } = S;

  if (n === 4) {
    const e0 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
    const e1 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
    const q = e0 >= e1 ? p : [p[1], p[2], p[3], p[0]];
    // q0-q1 and q2-q3 are the long (eave) sides; q1-q2 and q3-q0 the gable ends
    const span = Math.min(e0, e1);
    const m12: V2 = [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2];
    const m30: V2 = [(q[3][0] + q[0][0]) / 2, (q[3][1] + q[0][1]) / 2];
    const rl = Math.hypot(m12[0] - m30[0], m12[1] - m30[1]) || 1;
    const rdx = (m12[0] - m30[0]) / rl, rdz = (m12[1] - m30[1]) / rl;
    const ex = (vv: V2, drop: number): V3 => {
      const dx = vv[0] - cx, dz = vv[1] - cz, l = Math.hypot(dx, dz) || 1;
      return [vv[0] + (dx / l) * over, eave - drop, vv[1] + (dz / l) * over];
    };
    const rb = (a: V3, up: number) => [(a[0] - cx) * rdx + (a[2] - cz) * rdz, up, zr, mR];

    if (roofShape === 'shed') {
      // mono-pitch: high along q2-q3, low along q0-q1
      const rise = span * tanP;
      const E0 = ex(q[0], over * tanP), E1 = ex(q[1], over * tanP);
      const H2 = ex(q[2], -rise), H3 = ex(q[3], -rise);
      const slope = Math.hypot(span, rise) + over;
      B.quad(E0, E1, H2, H3, roofCol, rb(E0, 0), rb(E1, 0), rb(H2, slope), rb(H3, slope));
      // walls up to the high side: the two triangles at the ends and the high wall strip
      const hiA: V3 = [q[2][0], eave + rise, q[2][1]], hiB: V3 = [q[3][0], eave + rise, q[3][1]];
      B.quad([q[2][0], eave, q[2][1]], [q[3][0], eave, q[3][1]], hiB, hiA, wallCol,
        [0, S.eaveH, zg, matW], [e0, S.eaveH, zg, matW], [e0, S.eaveH + rise, zg, matW], [0, S.eaveH + rise, zg, matW]);
      B.tri([q[1][0], eave, q[1][1]], [q[2][0], eave, q[2][1]], hiA, wallCol, [0, S.eaveH, zg, matW], [span, S.eaveH, zg, matW], [span, S.eaveH + rise, zg, matW]);
      B.tri([q[3][0], eave, q[3][1]], [q[0][0], eave, q[0][1]], hiB, wallCol, [0, S.eaveH, zg, matW], [span, S.eaveH, zg, matW], [0, S.eaveH + rise, zg, matW]);
      return;
    }

    const half = span * 0.5;
    const ridgeY = eave + half * tanP;
    const hipped = roofShape === 'hipped' && rl > half * 1.4;
    const E = q.map((vv) => ex(vv, over * tanP * 0.7));
    let R1: V3 = [m12[0] + rdx * over, ridgeY, m12[1] + rdz * over];
    let R0: V3 = [m30[0] - rdx * over, ridgeY, m30[1] - rdz * over];
    if (hipped) {
      R1 = [m12[0] - rdx * half, ridgeY, m12[1] - rdz * half];
      R0 = [m30[0] + rdx * half, ridgeY, m30[1] + rdz * half];
    }
    const slope = half / Math.cos(Math.atan(tanP)) + over;
    B.quad(E[0], E[1], R1, R0, roofCol, rb(E[0], 0), rb(E[1], 0), rb(R1, slope), rb(R0, slope));
    B.quad(E[2], E[3], R0, R1, roofCol, rb(E[2], 0), rb(E[3], 0), rb(R0, slope), rb(R1, slope));
    if (hipped) {
      const rh = (a: V3, up: number) => [(a[0] - cx) * -rdz + (a[2] - cz) * rdx, up, zr, mR];
      B.tri(E[1], E[2], R1, roofCol, rh(E[1], 0), rh(E[2], 0), rh(R1, slope));
      B.tri(E[3], E[0], R0, roofCol, rh(E[3], 0), rh(E[0], 0), rh(R0, slope));
    } else {
      const G1: V3 = [m12[0], ridgeY, m12[1]], G0: V3 = [m30[0], ridgeY, m30[1]];
      const w = span, gy = S.eaveH + half * tanP;
      B.tri([q[1][0], eave, q[1][1]], [q[2][0], eave, q[2][1]], G1, wallCol, [0, S.eaveH, zg, matW], [w, S.eaveH, zg, matW], [w / 2, gy, zg, matW]);
      B.tri([q[3][0], eave, q[3][1]], [q[0][0], eave, q[0][1]], G0, wallCol, [0, S.eaveH, zg, matW], [w, S.eaveH, zg, matW], [w / 2, gy, zg, matW]);
      // the roof's verge (end) boards so the overhang has a thickness
      for (const [a, b] of [[E[1], R1], [R1, E[2]], [E[3], R0], [R0, E[0]]] as const) {
        const a2 = [a[0], a[1] - 0.18, a[2]], b2 = [b[0], b[1] - 0.18, b[2]];
        const nx = rdx * (a === E[1] || b === E[2] ? 1 : -1), nz = rdz * (a === E[1] || b === E[2] ? 1 : -1);
        B.quadFacing(a2, b2, b as V3, a as V3, [nx, 0, nz], roofCol, [0, 0, zr, mR], [1, 0, zr, mR], [1, 0.18, zr, mR], [0, 0.18, zr, mR]);
      }
    }
    return;
  }

  // other polygons: hipped "tent" toward a shrunken copy of the footprint, flat on top
  let rMean = 0;
  for (const [x, z] of p) rMean += Math.hypot(x - cx, z - cz);
  rMean /= n;
  const topY = eave + Math.min(rMean * 0.55, 4.5) * tanP * 0.8;
  const shrink = 0.28;
  const E = p.map(([x, z]) => { const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; return [x + (dx / l) * over, eave - over * tanP * 0.7, z + (dz / l) * over]; });
  const Tp = p.map(([x, z]) => [cx + (x - cx) * shrink, topY, cz + (z - cz) * shrink]);
  const slope = rMean * (1 - shrink) / Math.cos(Math.atan(tanP));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const el = Math.hypot(E[j][0] - E[i][0], E[j][2] - E[i][2]);
    B.quad(E[i], E[j], Tp[j], Tp[i], roofCol, [0, 0, zr, mR], [el, 0, zr, mR], [el * 0.7, slope, zr, mR], [el * 0.3, slope, zr, mR]);
  }
  const contour = Tp.map((vv) => new THREE.Vector2(vv[0], vv[2]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) {
    const ux = Tp[b][0] - Tp[a][0], uz = Tp[b][2] - Tp[a][2], vx = Tp[c][0] - Tp[a][0], vz = Tp[c][2] - Tp[a][2];
    if (uz * vx - ux * vz >= 0) B.tri(Tp[a], Tp[b], Tp[c], roofCol, [0, slope, zr, mR], [1, slope, zr, mR], [0, slope, zr, mR]);
    else B.tri(Tp[a], Tp[c], Tp[b], roofCol, [0, slope, zr, mR], [0, slope, zr, mR], [1, slope, zr, mR]);
  }
}

/** a door (or a garage / barn / roller door) on the longest wall, 3 cm proud of it */
function addDoor(B: Builder, p: V2[], i: number, S: Site, cls: number, wallMat: number, seed: number, idx: number) {
  if (i < 0) return;
  const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length];
  const len = Math.hypot(x2 - x1, z2 - z1);
  const big = cls === CLS.industrial || cls === CLS.farm || (cls === CLS.shed && len > 4.5 && hash2(idx, 2, 2) < 0.6);
  const w = big ? Math.min(len * 0.45, cls === CLS.industrial ? 5 : 3.4) : cls === CLS.commercial || cls === CLS.apartments ? 1.9 : 1.05;
  const h = big ? Math.min(S.eaveH - 0.4, cls === CLS.industrial ? 4.6 : 3.0) : 2.15;
  if (len < w + 1 || h < 1.8) return;
  const tx = (x2 - x1) / len, tz = (z2 - z1) / len, nx = -tz, nz = tx;   // wall normal (p2 - p1) x up points out
  const c = len * (0.3 + 0.4 * hash2(idx, 4, 4));
  const a = Math.max(0.5, Math.min(len - w - 0.5, c - w / 2));
  const o = 0.1, y0 = S.floor0 - (big ? 0.05 : 0.0), y1 = S.floor0 + h;   // 3 cm z-fought with the wall at 100 m+
  const P = (along: number, y: number): V3 => [x1 + tx * along + nx * o, y, z1 + tz * along + nz * o];
  // dark timber / painted for houses, steel for the rest; the shader draws panels from bd
  const hex = big ? (cls === CLS.farm ? 0x5a4632 : 0x7b8086) : wallMat === W_GLASS ? 0x2a3138 : [0x4a3426, 0x2f4a3a, 0x6b2a24, 0x2c3a52, 0x3a3a3a][Math.floor(seed * 5)];
  const z = T_DOOR * 1000 + cls * 100 + (big ? 1 : 0);
  B.quad(P(a, y0), P(a + w, y0), P(a + w, y1), P(a, y1), col(hex), [0, 0, z, seed], [w, 0, z, seed], [w, h, z, seed], [0, h, z, seed]);
}

/**
 * A raked grandstand in the footprint's rectangle, seats toward the track (rec.f): a front wall, concrete
 * steps with a row of seats on each riser, side walls, a back wall and a cantilevered roof over the upper rows.
 */
function addGrandstand(B: Builder, p: V2[], rec: BuildingRec, hf: Heightfield, seed: number) {
  const f = rec.f as [number, number];
  const ux = -f[1], uz = f[0];                   // along the stand
  let a0 = Infinity, a1 = -Infinity, d0 = Infinity, d1 = -Infinity;
  for (const [x, z] of p) { const a = x * ux + z * uz, d = x * f[0] + z * f[1]; a0 = Math.min(a0, a); a1 = Math.max(a1, a); d0 = Math.min(d0, d); d1 = Math.max(d1, d); }
  const at = (a: number, d: number, y: number): V3 => [ux * a + f[0] * d, y, uz * a + f[1] * d];
  let gMin = Infinity;
  for (const a of [a0, (a0 + a1) / 2, a1]) for (const d of [d0, d1]) { const q = at(a, d, 0); gMin = Math.min(gMin, hf.heightAt(q[0], q[2])); }
  const base = gMin - 0.3;
  const depth = d1 - d0, H = Math.max(6, rec.h);
  const yFront = base + 2.4, yTop = base + H - 3.4;
  const seatDepth = Math.max(3, depth - 1.6);
  const rows = Math.max(4, Math.min(34, Math.round(seatDepth / 0.82)));
  const rd = seatDepth / rows, rise = Math.max(0.25, (yTop - yFront) / rows);
  const len = a1 - a0;
  const concrete = col(rec.c ?? 0xb4b1a8), seatCol = col(rec.rc ?? 0x2a5aa8), steel = col(0x9aa1a8), dark = col(0x3b4046);
  const zS = T_STAND * 1000 + CLS.grandstand * 100, zSeat = T_SEAT * 1000 + CLS.grandstand * 100;
  const m = W_CONCRETE + seed * 0.98;
  const toTrack: V3 = [f[0], 0, f[1]], back: V3 = [-f[0], 0, -f[1]], up: V3 = [0, 1, 0];

  B.stands.push({ ux, uz, fx: f[0], fz: f[1], a0, a1, d1, yFront, rise, rd, rows, seed });
  // front wall (faces the track)
  B.quadFacing(at(a0, d1, base), at(a1, d1, base), at(a1, d1, yFront), at(a0, d1, yFront), toTrack, concrete,
    [0, 0, zS, m], [len, 0, zS, m], [len, yFront - base, zS, m], [0, yFront - base, zS, m]);
  let y = yFront;
  for (let r = 0; r < rows; r++) {
    const dA = d1 - r * rd, dB = dA - rd;
    // tread, then the riser up to the next row, which carries the seats
    B.quadFacing(at(a0, dA, y), at(a1, dA, y), at(a1, dB, y), at(a0, dB, y), up, concrete,
      [0, r, zS, m], [len, r, zS, m], [len, r + 0.9, zS, m], [0, r + 0.9, zS, m]);
    B.quadFacing(at(a0, dB, y), at(a1, dB, y), at(a1, dB, y + rise), at(a0, dB, y + rise), toTrack, seatCol,
      [0, 0, zSeat, seed + r], [len, 0, zSeat, seed + r], [len, rise, zSeat, seed + r], [0, rise, zSeat, seed + r]);
    // side walls: one vertical strip per row
    for (const [a, n] of [[a0, -1], [a1, 1]] as const) {
      B.quadFacing(at(a, dA, base), at(a, dB, base), at(a, dB, y + rise), at(a, dA, y + rise), [ux * n, 0, uz * n], concrete,
        [dA, 0, zS, m], [dB, 0, zS, m], [dB, y + rise - base, zS, m], [dA, y + rise - base, zS, m]);
    }
    y += rise;
  }
  // rear walkway, back wall up to the roof
  const dBack = d1 - rows * rd, yRoof = base + H;
  B.quadFacing(at(a0, dBack, y), at(a1, dBack, y), at(a1, d0, y), at(a0, d0, y), up, concrete, [0, 0, zS, m], [len, 0, zS, m], [len, 1, zS, m], [0, 1, zS, m]);
  B.quadFacing(at(a0, d0, base), at(a1, d0, base), at(a1, d0, yRoof), at(a0, d0, yRoof), back, concrete,
    [0, 0, zS, m], [len, 0, zS, m], [len, yRoof - base, zS, m], [0, yRoof - base, zS, m]);
  B.quadFacing(at(a0, d0, y), at(a1, d0, y), at(a1, d0, yRoof), at(a0, d0, yRoof), toTrack, dark,
    [0, 0, zS, m], [len, 0, zS, m], [len, 1, zS, m], [0, 1, zS, m]);
  for (const [a, n] of [[a0, -1], [a1, 1]] as const) {
    B.quadFacing(at(a, d0, base), at(a, dBack, base), at(a, dBack, y), at(a, d0, y), [ux * n, 0, uz * n], concrete,
      [0, 0, zS, m], [1, 0, zS, m], [1, 1, zS, m], [0, 1, zS, m]);
  }
  // cantilevered roof over the upper ~70 % of the rows: top, underside, fascia; slight upward tilt toward the track
  const reach = d0 + Math.min(depth * 0.78, depth - 1.5), lift = 0.8, t = 0.35;
  const mr = R_METAL + seed * 0.98, zRoof = T_ROOF * 1000 + CLS.grandstand * 100;
  const R = (a: number, d: number, dy: number) => at(a, d, yRoof + (d - d0) / Math.max(1, reach - d0) * lift + dy);
  B.quadFacing(R(a0, d0, t), R(a1, d0, t), R(a1, reach, t), R(a0, reach, t), up, steel,
    [0, 0, zRoof, mr], [len, 0, zRoof, mr], [len, reach - d0, zRoof, mr], [0, reach - d0, zRoof, mr]);
  B.quadFacing(R(a0, d0, 0), R(a1, d0, 0), R(a1, reach, 0), R(a0, reach, 0), [0, -1, 0], dark,
    [0, 0, zS, m], [len, 0, zS, m], [len, 1, zS, m], [0, 1, zS, m]);
  B.quadFacing(R(a0, reach, 0), R(a1, reach, 0), R(a1, reach, t), R(a0, reach, t), toTrack, col(0xe8e6df),
    [0, 0, zS, m], [len, 0, zS, m], [len, 1, zS, m], [0, 1, zS, m]);
  for (const a of [a0, a1]) {
    const n: V3 = [ux * (a === a0 ? -1 : 1), 0, uz * (a === a0 ? -1 : 1)];
    B.quadFacing(R(a, d0, 0), R(a, reach, 0), R(a, reach, t), R(a, d0, t), n, steel, [0, 0, zS, m], [1, 0, zS, m], [1, 1, zS, m], [0, 1, zS, m]);
  }
}

const BUILD_VERT_PRE = /* glsl */ `
attribute vec4 bd;
varying vec4 vBd;
`;

const BUILD_FRAG_PRE = /* glsl */ `
varying vec4 vBd;
uniform float uNight;
${NOISE_GLSL}
float bPulse( float x, float a, float b ) {
	float w = max( fwidth( x ), 1e-4 );
	return clamp( ( x - a ) / w + 0.5, 0.0, 1.0 ) - clamp( ( x - b ) / w + 0.5, 0.0, 1.0 );
}
// the same with the filter width given: for coordinates wrapped with fract / mod, whose own fwidth jumps at the seam
float bPulseW( float x, float a, float b, float w ) {
	w = max( w, 1e-4 );
	return clamp( ( x - a ) / w + 0.5, 0.0, 1.0 ) - clamp( ( x - b ) / w + 0.5, 0.0, 1.0 );
}
// 1 on lines of width w centred on every multiple of p, faded out once they get finer than a pixel
float bLines( float x, float p, float w ) {
	float fw = max( fwidth( x ), 1e-4 );
	float d = abs( fract( x / p + 0.5 ) - 0.5 ) * p;
	return ( 1.0 - smoothstep( w * 0.5 - fw * 0.5, w * 0.5 + fw * 0.5, d ) ) * ( 1.0 - smoothstep( 0.12, 0.35, fw / p ) );
}
float bNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( hash12( i ), hash12( i + vec2( 1, 0 ) ), f.x ), mix( hash12( i + vec2( 0, 1 ) ), hash12( i + vec2( 1, 1 ) ), f.x ), f.y );
}
`;

const PHOTO_PRE = /* glsl */ `
#define BUILD_PHOTO
uniform highp sampler2DArray uBldA;
uniform highp sampler2DArray uBldD;
uniform vec3 uBldMean[ 15 ];
uniform float uBldTile[ 15 ];
uniform float uBldSize;
// texture-array layer per surface (BUILDING_LAYERS in photo.ts); -1 = procedural only
float bLayerOf( float type, float mat, float seed ) {
	if ( type == 1.0 || type == 5.0 ) {
		if ( mat < 0.5 || ( mat > 1.5 && mat < 2.5 ) ) return seed < 0.55 ? 0.0 : seed < 0.85 ? 1.0 : 2.0;
		if ( mat < 1.5 ) return seed < 0.6 ? 3.0 : 4.0;
		if ( mat < 3.5 ) return seed < 0.75 ? 5.0 : 6.0;
		if ( mat < 4.5 ) return seed < 0.7 ? 7.0 : 8.0;
		if ( mat < 5.5 ) return 9.0;
		if ( mat < 6.5 ) return - 1.0;
		return seed < 0.6 ? 10.0 : 11.0;
	}
	if ( type == 3.0 ) return mat < 0.5 ? 12.0 : mat < 1.5 ? ( seed < 0.5 ? 13.0 : 14.0 ) : mat < 2.5 ? 7.0 : - 1.0;
	if ( type == 7.0 ) return 9.0;
	return - 1.0;
}
`;

/*
 * Wall albedo per material, procedural. bh is a height for the bump (0 recessed .. 1 proud).
 * Approved CC0 textures replace a material by sampling a texture array layer here (uv in metres / tile size).
 */
const WALL_ALBEDO = /* glsl */ `
vec3 wallAlbedo( float mat, vec2 uv, vec3 tint, float seed, vec4 photo, inout float rough, inout float bh ) {
	vec3 c = tint;
	// photo layer (photo.a > 0): its albedo over the building's tint; the procedural patterns stay as the fallback
	bool usePhoto = photo.a > 0.0;
	if ( usePhoto && ! ( mat > 1.5 && mat < 2.5 ) ) { rough = - 1.0; return photo.rgb; }
	if ( mat < 0.5 || ( mat > 1.5 && mat < 2.5 ) ) {                   // render (and the infill of half-timbering)
		float n = bNoise( uv * 1.7 + seed * 40.0 ) * 0.6 + bNoise( uv * 6.0 ) * 0.4;
		c = usePhoto ? photo.rgb : c * ( 0.93 + 0.1 * n );
		// rain streaks below the eave and a damp band above the plinth
		c *= 1.0 - 0.1 * smoothstep( 0.55, 1.0, bNoise( vec2( uv.x * 1.3, uv.y * 0.12 ) + seed * 17.0 ) );
		rough = 0.92; bh = n * 0.3;
		if ( mat > 1.5 ) {
			float post = bLines( uv.x + 0.09, 1.15, 0.18 );
			float rail = bLines( uv.y - 0.55, 2.75, 0.2 ) + bPulse( uv.y, 0.3, 0.5 );
			float cell = floor( uv.x / 1.15 ) + floor( ( uv.y - 0.55 ) / 2.75 ) * 31.0;
			float fy = fract( ( uv.y - 0.55 ) / 2.75 ), fx = fract( uv.x / 1.15 );
			float diag = step( 0.62, hash12( vec2( cell, seed ) ) ) * bPulse( abs( fy - ( hash12( vec2( cell, 3.0 ) ) > 0.5 ? fx : 1.0 - fx ) ), -1.0, 0.09 );
			float tim = clamp( post + rail + diag, 0.0, 1.0 );
			c = mix( c, vec3( 0.12, 0.085, 0.06 ), tim ); bh = mix( bh, 1.0, tim );
		}
	} else if ( mat < 1.5 ) {                                          // brick, stretcher bond
		float row = floor( uv.y / 0.075 );
		float bx = uv.x / 0.24 + 0.5 * mod( row, 2.0 );
		float id = hash12( vec2( floor( bx ), row ) + seed * 9.0 );
		float mortar = clamp( bLines( uv.y, 0.075, 0.011 ) + bLines( bx * 0.24, 0.24, 0.011 ), 0.0, 1.0 );
		c *= 0.82 + 0.3 * id;
		c = mix( c, vec3( 0.62, 0.6, 0.56 ), mortar * 0.8 );
		rough = 0.9; bh = 1.0 - mortar;
	} else if ( mat < 3.5 ) {                                          // rubble stone (Ardennes / Eifel)
		float row = floor( uv.y / 0.32 );
		float sx = uv.x / ( 0.45 + 0.25 * hash12( vec2( row, seed ) ) ) + hash12( vec2( row, 7.0 ) );
		float id = hash12( vec2( floor( sx ), row ) + seed * 5.0 );
		float joint = clamp( bLines( uv.y + ( id - 0.5 ) * 0.04, 0.32, 0.025 ) + bLines( sx, 1.0, 0.06 ), 0.0, 1.0 );
		float n = bNoise( uv * 9.0 );
		c *= ( 0.72 + 0.45 * id ) * ( 0.9 + 0.2 * n );
		c = mix( c, vec3( 0.36, 0.35, 0.33 ), joint * 0.85 );
		rough = 0.95; bh = ( 1.0 - joint ) * ( 0.6 + 0.4 * n );
	} else if ( mat < 4.5 ) {                                          // trapezoidal metal cladding, vertical ribs
		float f = fract( uv.x / 0.2 );
		float rib = smoothstep( 0.0, 0.08, f ) * ( 1.0 - smoothstep( 0.32, 0.4, f ) );
		c *= 0.9 + 0.1 * rib - 0.08 * bNoise( vec2( uv.x * 0.3, uv.y * 2.0 ) + seed * 11.0 );
		rough = 0.5; bh = rib;
	} else if ( mat < 5.5 ) {                                          // precast concrete panels
		float joint = clamp( bLines( uv.x, 3.0, 0.02 ) + bLines( uv.y, 1.2, 0.02 ), 0.0, 1.0 );
		float n = bNoise( uv * 2.5 + seed * 23.0 );
		c *= ( 0.88 + 0.16 * n ) * ( 1.0 - 0.18 * smoothstep( 0.6, 1.0, bNoise( vec2( uv.x * 2.0, uv.y * 0.25 ) ) ) );
		c = mix( c, c * 0.55, joint );
		rough = 0.93; bh = 1.0 - joint;
	} else if ( mat < 6.5 ) {                                          // curtain wall
		float mull = clamp( bLines( uv.x, 1.5, 0.08 ) + bLines( uv.y - 0.6, 3.4, 0.12 ), 0.0, 1.0 );
		float spandrel = bPulseW( fract( ( uv.y - 0.6 ) / 3.4 ), 0.78, 1.0, fwidth( uv.y / 3.4 ) );
		c = mix( tint * 0.6, vec3( 0.55, 0.57, 0.6 ), mull );
		c = mix( c, tint * 0.9, spandrel * ( 1.0 - mull ) );
		rough = mix( 0.08, 0.45, max( mull, spandrel ) ); bh = mull;
	} else {                                                           // vertical timber boards
		float f = fract( uv.x / 0.17 );
		float id = hash12( vec2( floor( uv.x / 0.17 ), seed ) );
		float gap = bLines( uv.x, 0.17, 0.012 );
		c *= ( 0.8 + 0.35 * id ) * ( 0.92 + 0.12 * bNoise( vec2( uv.x * 30.0, uv.y * 0.8 ) ) );
		c = mix( c, c * 0.35, gap );
		rough = 0.88; bh = 1.0 - gap;
	}
	return c;
}
`;

const BUILD_SHADE = /* glsl */ `
#include <color_fragment>
float bType = floor( vBd.z / 1000.0 + 0.001 );
float bCls = floor( ( vBd.z - bType * 1000.0 ) / 100.0 + 0.001 );
float bEave = vBd.z - bType * 1000.0 - bCls * 100.0;
float bMat = floor( vBd.w );
float bSeed = vBd.w - bMat;
float bRough = 0.88;
float bWin = 0.0;
float bLayer = - 1.0;
vec4 bTexA = vec4( 0.0 ), bTexD = vec4( 0.5, 0.5, 0.85, 1.0 );
vec2 bGx = vec2( 0.0 ), bGy = vec2( 0.0 );
vec3 bMean = vec3( 1.0 );
#ifdef BUILD_PHOTO
{
	bLayer = bLayerOf( bType, bMat, bSeed );
	int li = int( max( bLayer, 0.0 ) );
	vec2 st = vec2( vBd.x, - vBd.y ) / uBldTile[ li ];
	bGx = dFdx( st ); bGy = dFdy( st );     // in uniform control flow; layers only change at triangle edges
	bMean = uBldMean[ li ];
	if ( bLayer >= 0.0 ) {
		bTexA = textureGrad( uBldA, vec3( st, bLayer ), bGx, bGy );
		bTexD = textureGrad( uBldD, vec3( st, bLayer ), bGx, bGy );
		// photo over the per-building tint (its mean taken out), ambient occlusion from the map
		// half of the photo's own hue variation, so the building's palette tint still decides the colour
		vec3 ratio = clamp( bTexA.rgb / bMean, 0.25, 2.5 );
		ratio = mix( vec3( dot( ratio, vec3( 0.3, 0.55, 0.15 ) ) ), ratio, 0.5 );
		bTexA.rgb = diffuseColor.rgb * ratio * mix( 1.0, bTexD.a, 0.5 );
		bTexA.a = 1.0;
	}
}
#endif
float bMetal = 0.0;
float bH = 0.0;
vec3 bGlow = vec3( 0.0 );
if ( bType == 1.0 || bType == 5.0 ) {
	vec2 uv = vBd.xy;
	vec3 wall = wallAlbedo( bMat, uv, diffuseColor.rgb, bSeed, bTexA, bRough, bH );
	if ( bRough < 0.0 ) { bRough = bTexD.b; bH = bTexD.a; }   // photo: roughness map, AO as the bump height
	if ( bMat > 3.5 && bMat < 4.5 ) bMetal = 0.35;
	// windows by class: 0 house 1 apartments 2 shed 3 industrial 4 commercial 5 farm 6 church
	float spacing = bCls == 1.0 ? 3.0 : bCls == 4.0 ? 3.6 : bCls == 6.0 ? 4.2 : bCls == 3.0 ? 4.0 : 3.0 + floor( bSeed * 3.0 ) * 0.3;
	float floorH = bCls == 1.0 ? 2.95 : bCls == 4.0 ? 3.4 : bCls == 6.0 ? 30.0 : 2.8;
	float winW = bCls == 4.0 ? 2.4 : bCls == 6.0 ? 1.1 : bCls == 3.0 ? 3.0 : bCls == 1.0 ? 1.4 : 1.05 + 0.25 * fract( bSeed * 7.0 );
	float winH = bCls == 6.0 ? min( 4.2, bEave - 2.6 ) : bCls == 3.0 ? 0.9 : bCls == 4.0 ? 1.8 : 1.3;
	float sill = bCls == 6.0 ? 1.6 : bCls == 3.0 ? bEave - 2.0 : 0.85;
	float wu = uv.x + bSeed * 13.0;
	float cell = floor( wu / spacing );
	float fu = wu - cell * spacing;
	float fl = floor( uv.y / floorH );
	float fv = uv.y - fl * floorH;
	float present = step( 0.0, fl );
	present *= bCls == 2.0 ? step( 0.8, hash12( vec2( cell, bSeed ) ) ) * step( fl, 0.5 ) : step( 0.14, hash12( vec2( cell, fl ) + bSeed * 31.0 ) );
	present *= bCls == 3.0 || bCls == 6.0 ? step( fl, 0.5 ) : 1.0;
	present *= bMat > 5.5 && bMat < 6.5 ? 0.0 : 1.0;                    // curtain walls are all glass already
	float topLim = bType == 5.0 ? bEave + 50.0 : bEave - 0.35;
	present *= step( fl * floorH + sill + winH, topLim );
	if ( bType == 5.0 ) present *= step( bEave + 0.4, fl * floorH + sill ) * step( fl * floorH + sill + winH, bEave + 2.4 ) * step( bCls, 1.5 );
	float bwx = fwidth( uv.x ), bwy = fwidth( uv.y );
	float u0 = ( spacing - winW ) * 0.5;
	float win = bPulseW( fu, u0, u0 + winW, bwx ) * bPulseW( fv, sill, sill + winH, bwy ) * present;
	float frameW = bMat > 3.5 ? 0.06 : 0.1;
	float frame = bPulseW( fu, u0 - frameW, u0 + winW + frameW, bwx ) * bPulseW( fv, sill - 0.12, sill + winH + frameW, bwy ) * present - win;
	// glazing bars on house windows, shutters on some rendered walls
	float bars = ( bCls == 0.0 || bCls == 5.0 ) ? clamp( bPulseW( fu, u0 + winW * 0.5 - 0.03, u0 + winW * 0.5 + 0.03, bwx ) + bPulseW( fv, sill + winH * 0.62 - 0.03, sill + winH * 0.62 + 0.03, bwy ), 0.0, 1.0 ) * win : 0.0;
	float shut = bCls == 0.0 && bMat < 0.5 && fract( bSeed * 5.3 ) < 0.35 ? ( bPulseW( fu, u0 - 0.6, u0 - 0.1, bwx ) + bPulseW( fu, u0 + winW + 0.1, u0 + winW + 0.6, bwx ) ) * bPulseW( fv, sill, sill + winH, bwy ) * present : 0.0;
	vec3 frameCol = bMat > 3.5 ? vec3( 0.25, 0.26, 0.27 ) : fract( bSeed * 3.7 ) < 0.7 ? vec3( 0.86, 0.86, 0.84 ) : vec3( 0.3, 0.22, 0.16 );
	wall = mix( wall, frameCol, frame * 0.9 );
	wall = mix( wall, mix( vec3( 0.18, 0.3, 0.22 ), vec3( 0.45, 0.2, 0.15 ), step( 0.5, fract( bSeed * 9.1 ) ) ), shut );
	float shade = hash12( vec2( cell, fl ) + 3.7 );
	vec3 glass = mix( vec3( 0.02, 0.026, 0.032 ), vec3( 0.07, 0.075, 0.08 ), shade );
	// curtains / blinds behind some panes
	glass = mix( glass, vec3( 0.32, 0.3, 0.26 ) * ( 0.6 + 0.4 * shade ), step( 0.72, shade ) * bPulseW( fv, sill + winH * 0.55, sill + winH, bwy ) );
	wall = mix( wall, glass, win );
	wall = mix( wall, frameCol, bars );
	// plinth / basement: darker stone band at the bottom, the whole wall below the ground floor
	float plinth = bPulse( uv.y, - 100.0, 0.45 );
	wall = mix( wall, vec3( 0.3, 0.29, 0.27 ) * ( 0.85 + 0.3 * bNoise( uv * 3.0 ) ), plinth * ( bMat > 3.5 && bMat < 4.5 ? 0.6 : 1.0 ) );
	diffuseColor.rgb = wall;
	bRough = mix( mix( bRough, 0.85, plinth ), 0.16, win );   // not mirror-sharp: the HDRI's foliage read as speckle
	bMetal = mix( bMetal, 0.0, win );
	bH = mix( mix( bH, 0.0, frame ), -1.0, win );                    // frames are smooth paint, not the wall's relief
	bWin = max( win, frame );
	// lit windows at night: a share of them, warm, a few cool (TV / office)
	float lit = step( hash12( vec2( cell * 1.3, fl ) + bSeed * 57.0 ), bCls == 3.0 ? 0.25 : 0.42 ) * win;
	bGlow = lit * uNight * mix( vec3( 1.0, 0.62, 0.3 ), vec3( 0.6, 0.75, 1.0 ), step( 0.85, shade ) ) * ( 0.6 + 0.6 * shade );
} else if ( bType == 3.0 ) {
	vec2 uv = vBd.xy;
	float mat = bMat;
	if ( bLayer >= 0.0 ) {                                             // photo tiles / slate / sheet
		diffuseColor.rgb = bTexA.rgb * 0.78;                           // the procedural roofs' mean shading (laps, troughs)
		bRough = bTexD.b; bH = bTexD.a; bMetal = mat > 1.5 ? 0.35 : 0.0;
	} else if ( mat < 0.5 ) {                                          // clay pantiles
		float row = floor( uv.y / 0.33 );
		float tx = uv.x / 0.22;
		float f = fract( tx );
		float wave = 0.5 + 0.5 * cos( f * 6.2832 );
		float lap = smoothstep( 0.0, 0.08, fract( uv.y / 0.33 ) );
		float id = hash12( vec2( floor( tx ), row ) + bSeed * 13.0 );
		diffuseColor.rgb *= ( 0.8 + 0.28 * id ) * ( 0.78 + 0.22 * wave ) * ( 0.75 + 0.25 * lap );
		diffuseColor.rgb *= 1.0 - 0.25 * smoothstep( 0.55, 0.9, bNoise( uv * 0.6 + bSeed * 9.0 ) ); // moss / soot patches
		bRough = 0.82; bH = wave * lap;
	} else if ( mat < 1.5 ) {                                          // slate
		float course = bPulseW( fract( uv.y / 0.26 ), 0.0, 0.12, fwidth( uv.y / 0.26 ) );
		float id = hash12( floor( vec2( uv.x / 0.3 + 0.5 * mod( floor( uv.y / 0.26 ), 2.0 ), uv.y / 0.26 ) ) );
		diffuseColor.rgb *= ( 0.86 + 0.2 * id ) * ( 1.0 - 0.25 * course );
		bRough = 0.6; bH = 1.0 - course;
	} else {                                                           // standing-seam / trapezoidal sheet
		float f = fract( uv.x / 0.5 );
		float seam = bPulseW( f, 0.0, 0.06, fwidth( uv.x / 0.5 ) );
		diffuseColor.rgb *= ( 0.94 + 0.1 * seam ) * ( 0.9 + 0.12 * bNoise( vec2( uv.x * 0.2, uv.y * 0.5 ) + bSeed * 5.0 ) );
		bRough = 0.45; bMetal = 0.4; bH = seam;
	}
} else if ( bType == 4.0 ) {                                         // flat roof: gravel / bitumen membrane, rooflights
	diffuseColor.rgb *= ( 0.85 + 0.2 * bNoise( vBd.xy * 0.4 + bSeed * 7.0 ) ) * ( 0.94 + 0.08 * hash12( floor( vBd.xy * 9.0 ) ) );
	bRough = 0.95;
} else if ( bType == 6.0 ) {                                         // grandstand riser: a row of seats
	float f = fract( vBd.x / 0.5 );
	float seat = bPulseW( f, 0.05, 0.95, fwidth( vBd.x / 0.5 ) ) * bPulse( vBd.y, 0.02, 0.42 );
	float empty = step( 0.93, hash12( vec2( floor( vBd.x / 0.5 ), vBd.w ) ) );
	diffuseColor.rgb = mix( vec3( 0.55, 0.54, 0.51 ), diffuseColor.rgb * ( 0.9 + 0.15 * hash12( vec2( floor( vBd.x / 0.5 ), 1.0 ) ) ), seat * ( 1.0 - empty * 0.5 ) );
	bRough = mix( 0.9, 0.45, seat ); bH = seat;
} else if ( bType == 7.0 ) {                                         // grandstand concrete / steel
	diffuseColor.rgb = bLayer >= 0.0 ? bTexA.rgb : diffuseColor.rgb * ( 0.9 + 0.12 * bNoise( vBd.xy * 0.7 ) );
	bRough = bLayer >= 0.0 ? bTexD.b : 0.9;
} else if ( bType == 8.0 ) {                                         // doors: panels (house) or horizontal slats (roller / barn)
	float big = step( 0.5, bEave );   // not a bare mod of vBd.z: interpolation error flipped 8000 to 7999.99 (99.99) per pixel
	float slat = big > 0.5 ? bLines( vBd.y, 0.12, 0.015 ) : bLines( vBd.y, 0.7, 0.04 );
	diffuseColor.rgb *= 1.0 - 0.35 * slat;
	bRough = big > 0.5 ? 0.5 : 0.7; bMetal = big > 0.5 ? 0.4 : 0.0; bH = 1.0 - slat;
} else {
	diffuseColor.rgb *= 0.9;
}
`;

// shared bump: a height (bH) set in the colour stage, differentiated in screen space like three's bump map
const BUILD_NORMAL = /* glsl */ `#include <normal_fragment_maps>
#ifdef BUILD_PHOTO
if ( bLayer >= 0.0 && bWin < 0.5 ) {
	// the layer's normal map in a tangent frame from screen derivatives (three's perturbNormal2Arb); faded out
	// once a texel is several pixels' worth smaller (distant mips), where the height bump below carries the relief
	vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition );
	vec2 mn = bTexD.xy * 2.0 - 1.0;
	mn.y = - mn.y;                       // v runs down the image here
	float fw = max( length( bGx ), length( bGy ) ) * uBldSize;
	mn *= ( bType == 3.0 ? 1.0 : 0.8 ) * ( 1.0 - smoothstep( 2.0, 8.0, fw ) );
	vec3 mapN = vec3( mn, sqrt( max( 0.0, 1.0 - dot( mn, mn ) ) ) );
	vec3 N = normal;
	vec3 q1perp = cross( q1, N ), q0perp = cross( N, q0 );
	vec3 T = q1perp * bGx.x + q0perp * bGy.x;
	vec3 B = q1perp * bGx.y + q0perp * bGy.y;
	float det = max( dot( T, T ), dot( B, B ) );
	float sc = det == 0.0 ? 0.0 : inversesqrt( det );
	normal = normalize( T * ( mapN.x * sc ) + B * ( mapN.y * sc ) + N * mapN.z );
}
#endif
{
	vec2 dH = vec2( dFdx( bH ), dFdy( bH ) ) * ( bType == 1.0 || bType == 5.0 ? 0.012 : 0.02 );
	vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition );
	vec3 R1 = cross( sy, normal ), R2 = cross( normal, sx );
	float det = dot( sx, R1 );
	vec3 grad = sign( det ) * ( dH.x * R1 + dH.y * R2 );
	if ( abs( det ) > 1e-12 ) normal = normalize( abs( det ) * normal - grad );
}`;

export class Buildings {
  readonly group = new THREE.Group();
  readonly material: THREE.MeshStandardMaterial;
  triangles = 0;
  readonly stands: StandRec[] = [];

  constructor(recs: BuildingRec[], hf: Heightfield, photo: BuildingPhoto | null = null) {
    this.group.name = 'buildings';
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
    this.material.name = 'buildings';
    // window glow follows the night lamps; read every frame by three's uniform upload
    const uNight = { get value() { return lightState.lamps; } };
    this.material.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = uNight as unknown as THREE.IUniform<number>;
      if (photo) {
        Object.assign(sh.uniforms, {
          uBldA: { value: photo.albedo }, uBldD: { value: photo.detail }, uBldMean: { value: photo.means },
          uBldTile: { value: photo.tiles }, uBldSize: { value: photo.albedo.image.width },
        });
      }
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + BUILD_VERT_PRE)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBd = bd;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + (photo ? PHOTO_PRE : '') + BUILD_FRAG_PRE + WALL_ALBEDO)
        .replace('#include <color_fragment>', BUILD_SHADE)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = bRough;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = bMetal;')
        .replace('#include <normal_fragment_maps>', BUILD_NORMAL)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += bGlow * 0.4;');
    };
    this.material.customProgramCacheKey = () => 'redline-buildings-4' + (photo ? 'p' : '');

    const buckets = new Map<number, Builder>();
    recs.forEach((rec, i) => {
      if (!rec.p || rec.p.length < 3) return;
      let cx = 0, cz = 0;
      for (const q of rec.p) { cx += q[0]; cz += q[1]; }
      cx /= rec.p.length; cz /= rec.p.length;
      const key = Math.floor((cx - hf.x0) / CHUNK) * 1000 + Math.floor((cz - hf.z0) / CHUNK);
      let b = buckets.get(key);
      if (!b) { b = new Builder(); buckets.set(key, b); }
      addBuilding(b, rec, hf, i);
    });
    for (const [key, b] of buckets) {
      this.stands.push(...b.stands);
      if (!b.pos.length) continue;
      const mesh = new THREE.Mesh(b.geometry(), this.material);
      mesh.name = `buildings-${key}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.triangles += b.pos.length / 9;
      this.group.add(mesh);
    }
  }
}
