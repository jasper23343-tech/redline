import * as THREE from 'three';
import { hash2 } from '../../gfx/noise';
import type { BuildingRec, Heightfield } from './data';
import { NOISE_GLSL } from './glsl';
import type { BuildingPhoto } from './photo';

/*
 * OSM footprints extruded into Eifel houses: plastered walls (white, cream, pale grey, some dark
 * timber), steep slate or tile roofs (gabled / hipped on 4-corner footprints, a hipped "tent" on small
 * polygons), flat roofs on large or commercial buildings and grandstands. Windows, frames, plinths
 * and roof courses are drawn in the shader from per-vertex wall coordinates, so nothing is a blank box.
 * Merged into one mesh per 1 km chunk.
 */

const CHUNK = 1024;
const FLAT_KINDS = new Set(['commercial', 'industrial', 'retail', 'grandstand', 'garage', 'garages', 'roof', 'warehouse', 'public',
  'service', 'sports_hall', 'hangar', 'parking', 'supermarket', 'office', 'transportation', 'school', 'hospital', 'stadium', 'carport']);
const BIG_KINDS = new Set(['commercial', 'industrial', 'retail', 'grandstand', 'warehouse', 'public', 'sports_hall', 'hangar',
  'supermarket', 'office', 'school', 'hospital', 'stadium', 'hotel']);

const WALLS = [0xe8e5dc, 0xe2d9c0, 0xd9d4c6, 0xc9c8c2, 0xeadfb8, 0xd8cfbd, 0xf0ede6];
const TIMBER = 0x3b3029;
const BIG_WALLS = [0xa8a7a1, 0x9aa0a6, 0xb9b6ad, 0x8f9499];
const ROOFS = [0x2c2e33, 0x2c2e33, 0x34363b, 0x7a3c27, 0x8a4a30, 0x4b352b];
const FLAT_ROOFS = [0x5a5c5f, 0x46484b, 0x6a6862];

type V2 = [number, number];

class Builder {
  pos: number[] = []; nrm: number[] = []; col: number[] = []; bd: number[] = [];
  private tmpA = new THREE.Vector3(); private tmpB = new THREE.Vector3(); private tmpN = new THREE.Vector3();

  tri(a: number[], b: number[], c: number[], color: THREE.Color, bdA: number[], bdB: number[], bdC: number[]) {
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
  quad(a: number[], b: number[], c: number[], d: number[], color: THREE.Color, ba: number[], bb: number[], bc: number[], bdd: number[]) {
    this.tri(a, b, c, color, ba, bb, bc);
    this.tri(a, c, d, color, ba, bc, bdd);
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

// bd attribute: x = along wall / ridge (m), y = height above base / up-slope (m), z = type*1000 + eave height, w = seed
const T_WALL = 1, T_BIGWALL = 2, T_ROOF = 3, T_FLATROOF = 4, T_GABLE = 5;

function addBuilding(B: Builder, rec: BuildingRec, hf: Heightfield, idx: number) {
  let p = rec.p.map((q) => [q[0], q[1]] as V2);
  if (p.length < 3) return;
  // make the ring counter-clockwise seen from above (+y): then every wall quad (p_i, p_i+1, up) faces outward
  if (signedArea(p) > 0) p = p.reverse();
  const n = p.length;
  const area = Math.abs(signedArea(p));
  let cx = 0, cz = 0;
  for (const [x, z] of p) { cx += x; cz += z; }
  cx /= n; cz /= n;
  let gMin = hf.heightAt(cx, cz), gMax = gMin;
  for (const [x, z] of p) { const g = hf.heightAt(x, z); gMin = Math.min(gMin, g); gMax = Math.max(gMax, g); }
  const base = gMin - 0.4;
  const kind = rec.k ?? 'yes';
  const big = BIG_KINDS.has(kind) || area > 700;
  const seed = hash2(idx, 3, 9);
  const eaveH = Math.max(2.4, rec.h) + (gMax - gMin) * 0.6 + 0.4;
  const eave = base + eaveH;

  const wallHex = big ? BIG_WALLS[Math.floor(seed * BIG_WALLS.length)] : seed < 0.06 ? TIMBER : WALLS[Math.floor(hash2(idx, 5, 2) * WALLS.length)];
  const wallCol = new THREE.Color(wallHex);
  const wallType = big ? T_BIGWALL : T_WALL;
  const flat = big || FLAT_KINDS.has(kind) || (n !== 4 && (n > 12 || area > 380)) || rec.h < 3.2;
  const roofHex = flat ? FLAT_ROOFS[Math.floor(seed * 7.7) % FLAT_ROOFS.length] : ROOFS[Math.floor(hash2(idx, 7, 4) * ROOFS.length)];
  const roofCol = new THREE.Color(roofHex);

  // walls
  let u = 0;
  for (let i = 0; i < n; i++) {
    const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % n];
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.05) continue;
    const z = wallType * 1000 + eaveH;
    B.quad([x1, base, z1], [x2, base, z2], [x2, eave, z2], [x1, eave, z1], wallCol,
      [u, 0, z, seed], [u + len, 0, z, seed], [u + len, eaveH, z, seed], [u, eaveH, z, seed]);
    u += len;
  }

  if (flat) {
    const contour = p.map(([x, z]) => new THREE.Vector2(x, z));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    const zf = T_FLATROOF * 1000 + eaveH;
    for (const [a, b, c] of tris) {
      const A = [p[a][0], eave, p[a][1]], Bv = [p[b][0], eave, p[b][1]], C = [p[c][0], eave, p[c][1]];
      // keep the roof facing up
      const ux = Bv[0] - A[0], uz = Bv[2] - A[2], vx = C[0] - A[0], vz = C[2] - A[2];
      const up = uz * vx - ux * vz;
      const ba = [A[0], A[2], zf, seed], bb = [Bv[0], Bv[2], zf, seed], bc = [C[0], C[2], zf, seed];
      if (up >= 0) B.tri(A, Bv, C, roofCol, ba, bb, bc); else B.tri(A, C, Bv, roofCol, ba, bc, bb);
    }
    return;
  }

  const pitch = (38 + 9 * hash2(idx, 11, 3)) * (Math.PI / 180);
  const tanP = Math.tan(pitch);
  const over = 0.35;
  const zr = T_ROOF * 1000 + eaveH;
  const zg = T_GABLE * 1000 + eaveH;

  if (n === 4) {
    // ridge along the longer axis
    const e0 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
    const e1 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
    const q = e0 >= e1 ? p : [p[1], p[2], p[3], p[0]];
    // q0-q1 and q2-q3 are the long (eave) sides; q1-q2 and q3-q0 the gable ends
    const half = Math.min(e0, e1) * 0.5;
    const ridgeY = eave + half * tanP;
    const m12: V2 = [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2];
    const m30: V2 = [(q[3][0] + q[0][0]) / 2, (q[3][1] + q[0][1]) / 2];
    const rl = Math.hypot(m12[0] - m30[0], m12[1] - m30[1]) || 1;
    const rdx = (m12[0] - m30[0]) / rl, rdz = (m12[1] - m30[1]) / rl;
    const hipped = hash2(idx, 13, 1) < 0.16 && rl > half * 2.2;
    // overhang: push eave corners out from the centroid, drop them along the slope
    const ex = (v: V2): number[] => {
      const dx = v[0] - cx, dz = v[1] - cz, l = Math.hypot(dx, dz) || 1;
      return [v[0] + (dx / l) * over, eave - over * tanP * 0.7, v[1] + (dz / l) * over];
    };
    const E = q.map(ex);
    let R1 = [m12[0] + rdx * over, ridgeY, m12[1] + rdz * over];
    let R0 = [m30[0] - rdx * over, ridgeY, m30[1] - rdz * over];
    if (hipped) {
      R1 = [m12[0] - rdx * half, ridgeY, m12[1] - rdz * half];
      R0 = [m30[0] + rdx * half, ridgeY, m30[1] + rdz * half];
    }
    const slope = half / Math.cos(pitch) + over;
    const rb = (a: number[], up: number) => [ (a[0] - cx) * rdx + (a[2] - cz) * rdz, up, zr, seed ];
    // the two roof planes
    B.quad(E[0], E[1], R1, R0, roofCol, rb(E[0], 0), rb(E[1], 0), rb(R1, slope), rb(R0, slope));
    B.quad(E[2], E[3], R0, R1, roofCol, rb(E[2], 0), rb(E[3], 0), rb(R0, slope), rb(R1, slope));
    if (hipped) {
      B.tri(E[1], E[2], R1, roofCol, rb(E[1], 0), rb(E[2], 0), rb(R1, slope));
      B.tri(E[3], E[0], R0, roofCol, rb(E[3], 0), rb(E[0], 0), rb(R0, slope));
    } else {
      // gable triangles (wall material) and the roof's end caps
      const G1 = [m12[0], ridgeY, m12[1]], G0 = [m30[0], ridgeY, m30[1]];
      const w = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]);
      B.tri([q[1][0], eave, q[1][1]], [q[2][0], eave, q[2][1]], G1, wallCol, [0, eaveH, zg, seed], [w, eaveH, zg, seed], [w / 2, eaveH + half * tanP, zg, seed]);
      B.tri([q[3][0], eave, q[3][1]], [q[0][0], eave, q[0][1]], G0, wallCol, [0, eaveH, zg, seed], [w, eaveH, zg, seed], [w / 2, eaveH + half * tanP, zg, seed]);
    }
    return;
  }

  // small polygon: hipped "tent" roof toward a shrunken copy of the footprint
  let rMean = 0;
  for (const [x, z] of p) rMean += Math.hypot(x - cx, z - cz);
  rMean /= n;
  const topY = eave + Math.min(rMean * 0.55, 4.5) * tanP * 0.8;
  const shrink = 0.28;
  const E = p.map(([x, z]) => { const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; return [x + (dx / l) * over, eave - over * tanP * 0.7, z + (dz / l) * over]; });
  const T = p.map(([x, z]) => [cx + (x - cx) * shrink, topY, cz + (z - cz) * shrink]);
  const slope = rMean * (1 - shrink) / Math.cos(pitch);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const el = Math.hypot(E[j][0] - E[i][0], E[j][2] - E[i][2]);
    B.quad(E[i], E[j], T[j], T[i], roofCol, [0, 0, zr, seed], [el, 0, zr, seed], [el * 0.7, slope, zr, seed], [el * 0.3, slope, zr, seed]);
  }
  const contour = T.map((v) => new THREE.Vector2(v[0], v[2]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) {
    const ux = T[b][0] - T[a][0], uz = T[b][2] - T[a][2], vx = T[c][0] - T[a][0], vz = T[c][2] - T[a][2];
    if (uz * vx - ux * vz >= 0) B.tri(T[a], T[b], T[c], roofCol, [0, slope, zr, seed], [1, slope, zr, seed], [0, slope, zr, seed]);
    else B.tri(T[a], T[c], T[b], roofCol, [0, slope, zr, seed], [0, slope, zr, seed], [1, slope, zr, seed]);
  }
}

const BUILD_VERT_PRE = /* glsl */ `
attribute vec4 bd;
varying vec4 vBd;
`;

const BUILD_FRAG_PRE = /* glsl */ `
varying vec4 vBd;
${NOISE_GLSL}
float bPulse( float x, float a, float b ) {
	float w = max( fwidth( x ), 1e-4 );
	return clamp( ( x - a ) / w + 0.5, 0.0, 1.0 ) - clamp( ( x - b ) / w + 0.5, 0.0, 1.0 );
}
`;

const PHOTO_PRE = /* glsl */ `
#define BUILD_PHOTO
uniform sampler2D uPlasterA;
uniform sampler2D uPlasterN;
uniform sampler2D uSlateA;
uniform sampler2D uSlateN;
uniform vec3 uPlasterMean;
uniform vec3 uSlateMean;
`;

// photo normals on walls and roofs; tangent frame from screen derivatives (three's perturbNormal2Arb)
const PHOTO_NORMAL = /* glsl */ `#include <normal_fragment_maps>
#ifdef BUILD_PHOTO
{
	vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition );
	vec2 bx = dFdx( vBd.xy ), by = dFdy( vBd.xy );
	float bt = floor( vBd.z / 1000.0 + 0.001 );
	bool roofP = bt == 3.0;
	if ( roofP || bt == 1.0 || bt == 2.0 || bt == 5.0 ) {
		float inv = 1.0 / ( roofP ? 2.4 : 2.2 );
		vec2 st = vec2( vBd.x, - vBd.y ) * inv;
		vec2 st0 = vec2( bx.x, - bx.y ) * inv, st1 = vec2( by.x, - by.y ) * inv;
		vec3 mapN = ( roofP ? textureGrad( uSlateN, st, st0, st1 ) : textureGrad( uPlasterN, st, st0, st1 ) ).xyz * 2.0 - 1.0;
		mapN.y = - mapN.y;            // v runs down the image here
		mapN.xy *= roofP ? 1.0 : 0.55;
		vec3 N = normal;
		vec3 q1perp = cross( q1, N ), q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float sc = det == 0.0 ? 0.0 : inversesqrt( det );
		normal = normalize( T * ( mapN.x * sc ) + B * ( mapN.y * sc ) + N * mapN.z );
	}
}
#endif`;

const BUILD_SHADE = /* glsl */ `
#include <color_fragment>
float bType = floor( vBd.z / 1000.0 + 0.001 );
float bEave = vBd.z - bType * 1000.0;
float bRough = 0.88;
if ( bType == 1.0 || bType == 2.0 || bType == 5.0 ) {
	float big = bType == 2.0 ? 1.0 : 0.0;
	float spacing = mix( 3.1, 3.8, big ) + floor( vBd.w * 3.0 ) * 0.3;
	float floorH = mix( 2.75, 3.6, big );
	float wu = vBd.x + vBd.w * 13.0;
	float cell = floor( wu / spacing );
	float fu = wu - cell * spacing;
	float fl = floor( ( vBd.y - 0.8 ) / floorH );
	float fv = ( vBd.y - 0.8 ) - fl * floorH;
	float winW = mix( 1.15, 2.6, big );
	float winH = mix( 1.3, 1.6, big );
	float present = step( 0.18, hash12( vec2( cell, fl ) + vBd.w * 31.0 ) ) * step( 0.0, fl );
	float top = bType == 5.0 ? bEave + 50.0 : bEave - 0.45;
	present *= step( vBd.y + winH * 0.2, top ) * ( bType == 5.0 ? step( vBd.y, bEave + 1.6 ) * step( bEave + 0.3, vBd.y ) : 1.0 );
	float u0 = ( spacing - winW ) * 0.5;
	float win = bPulse( fu, u0, u0 + winW ) * bPulse( fv, 0.55, 0.55 + winH ) * present;
	float frame = bPulse( fu, u0 - 0.12, u0 + winW + 0.12 ) * bPulse( fv, 0.43, 0.67 + winH ) * present * ( 1.0 - big * 0.6 );
	vec3 wall = diffuseColor.rgb * ( 0.92 + 0.08 * hash12( floor( vBd.xy * 2.0 ) ) );
#ifdef BUILD_PHOTO
	wall *= clamp( texture2D( uPlasterA, vec2( vBd.x, - vBd.y ) / 2.2 ).rgb / uPlasterMean, 0.35, 1.7 );
#endif
	wall = mix( wall, vec3( 0.86, 0.86, 0.84 ), frame * 0.85 );
	float shade = 0.5 + 0.5 * hash12( vec2( cell, fl ) + 3.7 );
	vec3 glass = mix( vec3( 0.025, 0.03, 0.036 ), vec3( 0.09, 0.085, 0.07 ), shade * 0.5 );
	wall = mix( wall, glass, win );
	wall = mix( wall, vec3( 0.32, 0.31, 0.29 ), bPulse( vBd.y, - 10.0, 0.55 ) * ( 1.0 - big * 0.5 ) );
	diffuseColor.rgb = wall;
	bRough = mix( 0.9, 0.12, win );
} else if ( bType == 3.0 ) {
#ifdef BUILD_PHOTO
	diffuseColor.rgb *= clamp( texture2D( uSlateA, vec2( vBd.x, - vBd.y ) / 2.4 ).rgb / uSlateMean, 0.15, 2.4 );
	bRough = 0.7;
#else
	float course = bPulse( fract( vBd.y / 0.34 ), 0.0, 0.18 );
	float tile = hash12( floor( vec2( vBd.x / 0.3, vBd.y / 0.34 ) ) );
	diffuseColor.rgb *= ( 0.86 + 0.18 * tile ) * ( 1.0 - 0.2 * course );
	bRough = 0.75;
#endif
} else {
	diffuseColor.rgb *= 0.9 + 0.12 * hash12( floor( vBd.xy * 0.5 ) );
}
`;

export class Buildings {
  readonly group = new THREE.Group();
  readonly material: THREE.MeshStandardMaterial;
  triangles = 0;

  constructor(recs: BuildingRec[], hf: Heightfield, photo: BuildingPhoto | null = null) {
    this.group.name = 'buildings';
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
    this.material.name = 'buildings';
    this.material.onBeforeCompile = (sh) => {
      if (photo) {
        Object.assign(sh.uniforms, {
          uPlasterA: { value: photo.plaster }, uPlasterN: { value: photo.plasterN }, uPlasterMean: { value: photo.plasterMean },
          uSlateA: { value: photo.slate }, uSlateN: { value: photo.slateN }, uSlateMean: { value: photo.slateMean },
        });
      }
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + BUILD_VERT_PRE)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBd = bd;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + (photo ? PHOTO_PRE : '') + BUILD_FRAG_PRE)
        .replace('#include <color_fragment>', BUILD_SHADE)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = bRough;')
        .replace('#include <normal_fragment_maps>', PHOTO_NORMAL);
    };
    this.material.customProgramCacheKey = () => 'redline-buildings-2' + (photo ? 'p' : '');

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
