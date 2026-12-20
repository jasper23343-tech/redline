import * as THREE from 'three';
import { LAMP_SLOTS } from '../../gfx/state';
import type { SharedUniforms } from './materials';
import type { TrackPhotos } from './photo';
import { KERB_WIDTH } from '../TrackData';
import { RINGS, type Chunk, type TrackModel } from './model';
import { PAINT_FRAG, PAINT_PARS } from './paint';

/**
 * Run-off overlays from the per-side cross-section (TrackData paveAtK / gravelAtK): paved run-off with Spa's
 * painted bands, gravel traps, and the concrete-wall material (barriers.ts builds the wall geometry).
 * Overlay vertices sit on the verge mesh's own ring heights (TrackModel.ringLookup) plus a small lift, with a
 * column at every verge ring inside the band, so they follow the verge exactly. One draw per chunk and kind.
 */

export type RunoffKind = 'paved' | 'gravel';

const LIFT = { paved: 0.006, gravel: 0.014 };
const STRIPE_SCHEME = [1.0, 3.5, 6.5, 8.5, 11.0]; // band edges from the kerb outward: plain | red | yellow | red | cream
const TEAL_W = 3.0;                                 // apex paint from the kerb outward

/**
 * Overlay ribbon for one chunk and kind, both sides. Columns per row: band start, the verge rings 1..4 clamped
 * into the band, band end. aRun: paved (pave, stripe origin, teal, wear), gravel (e0, e1, wear, 0).
 */
export function buildRunoffGeometry(model: TrackModel, c: Chunk, normals: Float32Array, kind: RunoffKind): THREE.BufferGeometry | null {
  const T = model.track;
  if (!T.hasXsec) return null;
  const NC = 6;
  const rows = c.i1 - c.i0 + 1;
  const N = rows * 2 * NC;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), aR = new Float32Array(N * 4);
  const active = new Uint8Array(rows * 2);
  const cols = new Float32Array(NC);
  const g: [number, number] = [0, 0];
  let any = false;
  for (let r = 0; r < rows; r++) {
    const k = c.i0 + r, m = k % model.n, s = model.sAt(k);
    for (let si = 0; si < 2; si++) {
      const side = si === 0 ? -1 : 1;
      const eB = T.vergeAtK(m, side);
      const pave = T.paveAtK(m, side);
      const kerb = T.kerbAtK(m, side);
      let e0: number, e1: number;
      if (kind === 'paved') { e0 = 0; e1 = Math.min(pave, eB - 0.05); }
      else {
        T.gravelAtK(m, side, g);
        e0 = Math.max(g[0], pave, kerb ? KERB_WIDTH : 0); e1 = Math.min(g[1], eB - 0.05);
      }
      const base0 = model.ringIndex(m, side, 0);
      const ok = e1 - e0 > (kind === 'paved' ? 0.3 : 0.2) && T.apronAtK(m, side) <= 0 && !model.concreteK(m, side);
      active[r * 2 + si] = ok ? 1 : 0;
      if (!ok) { e0 = e1 = Math.max(model.ringE[base0], 0); }
      cols[0] = e0; cols[NC - 1] = e1;
      for (let j = 1; j <= 4; j++) cols[j] = Math.min(e1, Math.max(e0, model.ringE[base0 + j]));
      const curv = model.curvS[m] * side; // > 0: this side is the inside of the corner
      const teal = smooth01((curv - 0.0045) / 0.0045);
      const wear = model.wear(m, side);
      T.centerAt(s, _c); T.rightAt(s, _r);
      for (let q = 0; q < NC; q++) {
        const e = cols[q];
        const o = (r * 2 + si) * NC + q;
        const t = side * (T.halfWidth(s) + e);
        // ring bracket for the height / normal
        let j = 0;
        while (j < RINGS - 3 && model.ringE[base0 + j + 1] < e) j++;
        const ea = model.ringE[base0 + j], eb = model.ringE[base0 + j + 1];
        const f = Math.min(1, Math.max(0, (e - ea) / Math.max(1e-4, eb - ea)));
        const ya = model.ringY[base0 + j], yb = model.ringY[base0 + j + 1];
        const lift = kind === 'paved' ? LIFT.paved * Math.min(1, 0.3 + e / 0.4) : LIFT.gravel;
        pos[o * 3] = _c.x + _r.x * t; pos[o * 3 + 1] = ya + (yb - ya) * f + lift; pos[o * 3 + 2] = _c.z + _r.z * t;
        const na = (base0 + j) * 3, nb = (base0 + j + 1) * 3;
        _n.set(normals[na] + (normals[nb] - normals[na]) * f, normals[na + 1] + (normals[nb + 1] - normals[na + 1]) * f,
          normals[na + 2] + (normals[nb + 2] - normals[na + 2]) * f).normalize();
        nor[o * 3] = _n.x; nor[o * 3 + 1] = _n.y; nor[o * 3 + 2] = _n.z;
        uv[o * 2] = e; uv[o * 2 + 1] = s - c.sOff;
        if (kind === 'paved') { aR[o * 4] = pave; aR[o * 4 + 1] = kerb ? KERB_WIDTH : 0; aR[o * 4 + 2] = teal; aR[o * 4 + 3] = wear; }
        else { aR[o * 4] = e0; aR[o * 4 + 1] = e1; aR[o * 4 + 2] = wear; aR[o * 4 + 3] = 0; }
      }
      if (ok) any = true;
    }
  }
  if (!any) return null;
  const idx: number[] = [];
  for (let r = 0; r < rows - 1; r++) {
    const k = c.i0 + r;
    if (model.isBridgeK(k) || model.isBridgeK(k + 1)) continue;
    for (let si = 0; si < 2; si++) {
      if (!active[r * 2 + si] || !active[(r + 1) * 2 + si]) continue;
      for (let q = 0; q < NC - 1; q++) {
        const a = (r * 2 + si) * NC + q, b = a + 1, d = a + 2 * NC, cc = d + 1;
        if (uv[b * 2] - uv[a * 2] < 1e-4 && uv[cc * 2] - uv[d * 2] < 1e-4) continue; // collapsed column pair
        // up-facing winding as in verge.ts
        if (si === 1) idx.push(a, b, cc, a, cc, d);
        else idx.push(a, cc, b, a, d, cc);
      }
    }
  }
  if (!idx.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aRun', new THREE.BufferAttribute(aR, 4));
  geo.setIndex(N > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  return geo;
}

// ------------------------------------------------------------------ materials

const COMMON = /* glsl */`
uniform float uWet;
uniform sampler2D tMacro;
uniform sampler2D tDetail;
float ro_lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// box-filtered coverage of [a, b] along x (fw = filter width)
float ro_band(float x, float a, float b, float fw) {
  fw = max(fw, 1e-4);
  return clamp((x - a) / fw + 0.5, 0.0, 1.0) - clamp((x - b) / fw + 0.5, 0.0, 1.0);
}
`;
// 2D cellular noise: (distance to the second-nearest minus the nearest feature point, id of the nearest cell)
const CELL = /* glsl */`
vec2 ro_h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec2 ro_cell(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 h = ro_h22(i + g);
    vec2 r = g + h - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = h.x; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d2) - sqrt(d1), id);
}
`;
const HARD = /* glsl */`
uniform sampler2DArray tHardAlb; uniform sampler2DArray tHardNrm; uniform sampler2DArray tHardArm; uniform vec4 uHardInfo[5];
`;
const SOFT = /* glsl */`
uniform sampler2DArray tSoftAlb; uniform sampler2DArray tSoftNrm; uniform sampler2DArray tSoftArm; uniform vec4 uSoftInfo[4];
`;
// albedo / normal / ARM of one array layer with explicit gradients
const FETCH = (A: string, N: string, R: string, fn = 'ro_fetch') => /* glsl */`
void ${fn}(vec2 uv, float layer, vec2 gx, vec2 gy, out vec3 alb, out vec3 nrm, out vec4 arm) {
  alb = textureGrad(${A}, vec3(uv, layer), gx, gy).rgb;
  nrm = textureGrad(${N}, vec3(uv, layer), gx, gy).xyz * 2.0 - 1.0;
  arm = textureGrad(${R}, vec3(uv, layer), gx, gy);
}
`;

// track floodlights, same model as the other trackside materials (materials.ts LAMP_LIGHT)
const LAMP_PARS = `
uniform vec4 uLampPos[${LAMP_SLOTS}];
uniform vec3 uLampCol;
uniform vec3 uLampDown;`;
const LAMP_LIGHT = `
if ( uLampCol.r > 0.0 ) {
  ReflectedLight mastLight = ReflectedLight(vec3(0.),vec3(0.),vec3(0.),vec3(0.));
  IncidentLight lampL;
  lampL.visible = true;
  for ( int li = 0; li < ${LAMP_SLOTS}; li ++ ) {
    vec4 lp = uLampPos[ li ];
    vec3 Ld = lp.xyz - geometryPosition;
    float d2 = dot( Ld, Ld );
    if ( lp.w < 0.5 || d2 > 1764.0 ) continue;
    float dl = sqrt( d2 );
    lampL.direction = Ld / dl;
    float cone = smoothstep( 0.22, 0.78, dot( - lampL.direction, uLampDown ) );
    float win = 1.0 - d2 / 1764.0;
    lampL.color = uLampCol * ( cone * win * win / max( d2, 4.0 ) );
    RE_Direct( lampL, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, mastLight );
  }
  reflectedLight.directDiffuse += mastLight.directDiffuse;
  reflectedLight.directSpecular += rlSoftPeak(mastLight.directSpecular, 1.05);
}`;

// ---- paved run-off: asphalt (worn-asphalt scan, lighter and less rubbered than the racing surface) with
// Spa's painted bands parallel to the edge where the run-off is wide, teal paint on the inside of tight corners
const PAVED_FRAG = (photo: boolean) => /* glsl */`
float e = vRun.x, sl = vRun.y;
float pave = vRunA.x, eK = vRunA.y, teal = vRunA.z, wear = vRunA.w;
vec4 m64 = texture2D(tMacro, vec2(e + 11.0, sl) * 0.015625);
vec4 m8 = texture2D(tMacro, vec2(e * 0.125 + 0.53, sl * 0.125));
vec4 m2 = texture2D(tMacro, vec2(e * 0.5 + 0.17, sl * 0.5));
vec2 gX = dFdx(vRun), gY = dFdy(vRun);
${photo ? `
float fA = uHardInfo[1].w;
vec3 aA, nA; vec4 rA;
ro_fetch(vRun * fA + vec2(0.31, 0.77), 1.0, gX * fA, gY * fA, aA, nA, rA);
vec3 aMean = uHardInfo[1].rgb;
vec3 rel = aA / max(vec3(ro_lum(aMean)), vec3(1e-3));
float rl = ro_lum(rel);
vec3 col = mix(vec3(rl), rel, 0.3) * 0.092 * mix(1.0, rA.r, 0.5);
float rough = clamp(rA.g, 0.55, 1.0);
vec2 nxy = nA.xy;
` : `
vec4 dd = texture2D(tDetail, vRun);
vec3 col = vec3(0.092) * mix(0.72, 1.28, dd.r);
float rough = 0.86;
vec2 nxy = vec2(0.0);
`}
col *= (0.88 + 0.24 * m64.r) * (0.95 + 0.1 * m8.g);
// ---- paint: box-filtered bands with thin dark gaps; wide run-off only (fades in over 3-4 m of pave)
float fw = length(vec2(gX.x, gY.x)) * 1.2;
float x = e - eK;
float stripes = smoothstep(3.0, 4.0, pave) * (1.0 - teal);
float gap = 0.05;
float bR1 = ro_band(x, ${STRIPE_SCHEME[0].toFixed(2)} + gap, ${STRIPE_SCHEME[1].toFixed(2)} - gap, fw);
float bY  = ro_band(x, ${STRIPE_SCHEME[1].toFixed(2)} + gap, ${STRIPE_SCHEME[2].toFixed(2)} - gap, fw);
float bR2 = ro_band(x, ${STRIPE_SCHEME[2].toFixed(2)} + gap, ${STRIPE_SCHEME[3].toFixed(2)} - gap, fw);
float bW  = ro_band(x, ${STRIPE_SCHEME[3].toFixed(2)} + gap, ${STRIPE_SCHEME[4].toFixed(2)} - gap, fw);
float bT  = ro_band(x, 0.0, ${TEAL_W.toFixed(2)}, fw) * teal;
// clip at the end of the paved strip (the bands never run onto gravel / grass)
float inPave = 1.0 - smoothstep(pave - 0.25, pave - 0.05, e);
vec3 paintC = (uPaintR * (bR1 + bR2) + uPaintY * bY + uPaintW * bW) * stripes + uTeal * bT;
float paintA = (bR1 + bY + bR2 + bW) * stripes + bT;
paintC /= max(paintA, 1e-3);
paintA = min(paintA, 1.0) * inPave;
// worn paint: scuffed patches, aggregate showing through, tyre marks where cars run wide
float scuff = smoothstep(0.5, 0.85, m8.r * 0.6 + m2.b * 0.4);
float tyre = smoothstep(0.62, 0.9, texture2D(tMacro, vec2(e * 0.9 + 0.4, sl * 0.035)).g) * (0.35 + 0.65 * wear) * (1.0 - smoothstep(2.0, 9.0, x));
float paintCover = paintA * (1.0 - 0.45 * scuff) * (0.82 + 0.18 * m2.r);
col = mix(col, paintC * (0.86 + 0.14 * m2.g), paintCover);
col = mix(col, vec3(0.035, 0.034, 0.033), tyre * 0.55);
rough = mix(rough, 0.78, paintCover);
nxy *= 1.0 - 0.65 * paintCover;
diffuseColor.rgb *= col;
float roRough = rough;
float roWetDark = 0.42 - 0.12 * paintCover;
`;

// ---- gravel trap: pale crushed stone (gravel scan re-tinted), raked tyre trails, darker damp edges
const GRAVEL_FRAG = (photo: boolean) => /* glsl */`
float e = vRun.x, sl = vRun.y;
float g0 = vRunA.x, g1 = vRunA.y, wear = vRunA.z;
vec4 m64 = texture2D(tMacro, vec2(e + 37.0, sl) * 0.015625);
vec4 m8 = texture2D(tMacro, vec2(e * 0.125 + 0.21, sl * 0.125 + 0.4));
vec2 gX = dFdx(vRun), gY = dFdy(vRun);
${photo ? `
// two decorrelated projections of the gravel scan (the second rotated, finer) for a grainy, untiled bed
float fG = uSoftInfo[2].w * 1.6, fG2 = fG * 2.7;
vec3 ga, gn, ga2, gn2; vec4 gr, gr2;
ro_fetch(vRun * fG + vec2(0.7, 0.3), 2.0, gX * fG, gY * fG, ga, gn, gr);
ro_fetch(vec2(sl, -e) * fG2 + vec2(0.17, 0.59), 2.0, vec2(gX.y, -gX.x) * fG2, vec2(gY.y, -gY.x) * fG2, ga2, gn2, gr2);
vec3 rel = (ga + ga2) * 0.5 / max(uSoftInfo[2].rgb, vec3(1e-3));
float rl = ro_lum(rel);
rl = max(0.0, 1.0 + (rl - 1.0) * 2.2);  // stones read at range: more contrast than the scan's own
vec3 col = uGravel * 0.8 * mix(vec3(rl), rel * rl / max(ro_lum(rel), 1e-3), 0.25) * mix(1.0, gr.r * gr2.r, 0.7);
float rough = 0.95;
vec2 nxy = (gn.xy + gn2.xy) * 0.9;
` : `
vec4 dd = texture2D(tDetail, vRun * 2.0);
vec4 dd2 = texture2D(tDetail, vec2(sl, e) * 5.3);
vec3 col = uGravel * 0.8 * mix(0.5, 1.35, dd.r * 0.5 + dd2.r * 0.5);
float rough = 0.95;
vec2 nxy = vec2(0.0);
`}
// individual stones: two scales of cellular noise (each cell one stone, own tone, dark gaps between),
// faded to their mean once a stone is under a pixel so the bed does not shimmer at range
{
  vec2 fwp = fwidth(vRun);
  float px = max(fwp.x, fwp.y);
  vec2 cA = ro_cell(vRun * 26.0), cB = ro_cell(vRun * 9.0 + 3.1);
  float sA = mix(0.66, 1.28, cA.y * cA.y) * mix(0.72, 1.0, smoothstep(0.0, 0.2, cA.x));
  float sB = mix(0.8, 1.15, cB.y) * mix(0.7, 1.0, smoothstep(0.0, 0.12, cB.x));
  float wA = 1.0 - smoothstep(0.012, 0.05, px), wB = 1.0 - smoothstep(0.04, 0.14, px);
  col *= mix(0.93, sA, wA) * mix(0.97, sB, wB);
}
// mottled bed: fresh pale stone, older greyer patches, a few darker (damp / dirty) ones
col *= (0.82 + 0.3 * m64.r) * (0.88 + 0.22 * m8.g);
col = mix(col, col * vec3(0.86, 0.88, 0.92), smoothstep(0.45, 0.75, m8.b) * 0.6);
// raked / tyre trails: long streaks along s, more where cars run wide
float trail = smoothstep(0.6, 0.85, texture2D(tMacro, vec2(e * 0.35 + 0.8, sl * 0.02)).b) * (0.4 + 0.6 * wear);
col *= 1.0 - 0.22 * trail;
nxy *= 1.0 - 0.4 * trail;
// stone thrown onto the edges thins out, slightly darker (damp) along the band edges
float edge = min(e - g0, g1 - e);
col *= 0.9 + 0.1 * smoothstep(0.0, 0.8, edge);
diffuseColor.rgb *= col;
float roRough = rough;
float roWetDark = 0.36;
`;

// ---- concrete wall: light-grey concrete scan, 4 m panel joints, grime at the foot, tyre rubber on the face
const WALL_FRAG = (photo: boolean, painted: boolean) => /* glsl */`
float u = vRun.x, h = vRun.y;
vec2 gX = dFdx(vRun), gY = dFdy(vRun);
vec4 m8 = texture2D(tMacro, vec2(u * 0.125 + 0.61, h * 0.5));
${photo ? `
float fC = uHardInfo[3].w;
vec3 ca, cn; vec4 cr;
ro_fetch(vRun * fC + vec2(0.23, 0.41), 3.0, gX * fC, gY * fC, ca, cn, cr);
vec3 rel = ca / max(vec3(ro_lum(uHardInfo[3].rgb)), vec3(1e-3));
vec3 col = mix(vec3(ro_lum(rel)), rel, 0.3) * 0.42 * mix(1.0, cr.r, 0.5);
float rough = clamp(cr.g, 0.6, 1.0);
vec2 nxy = cn.xy;
` : `
vec4 dd = texture2D(tDetail, vRun);
vec3 col = vec3(0.42) * mix(0.8, 1.15, dd.r);
float rough = 0.88;
vec2 nxy = vec2(0.0);
`}
col *= 0.9 + 0.2 * m8.r;
// panel joints every 4 m
float jd = (fract(u * 0.25 + 0.5) - 0.5) * 4.0;
float fwu = max(length(vec2(gX.x, gY.x)), 1e-4);
float joint = ro_band(jd, -0.012, 0.012, fwu * 1.5) * (1.0 - smoothstep(0.08, 0.3, fwu));
col *= 1.0 - 0.55 * joint;
// grime at the foot, rubber streaks on the face (h < 1 is the front face)
float foot = 1.0 - smoothstep(0.0, 0.35, h);
col *= 1.0 - 0.35 * foot * (0.6 + 0.4 * m8.g);
float rub = smoothstep(0.7, 0.92, texture2D(tMacro, vec2(u * 0.05 + 0.3, 0.37)).r) * (1.0 - smoothstep(0.15, 0.6, abs(h - 0.35))) * step(h, 1.0);
col = mix(col, vec3(0.04), rub * 0.6);
${painted ? `
// painted blocks on the face and the top (h < WALL_H + WALL_T): alternating wall A / B (Spa red / yellow), 2.56 m each (the pair
// period divides S_PERIOD, so chunk seams do not show), the paint worn and grimy at the foot; the back stays bare
{
  float blk = mod(floor(u / 2.56), 2.0);
  float edgeB = abs(fract(u / 2.56) - 0.5) * 2.56;          // m from the block centre
  float onFace = 1.0 - step(1.25, h);
  vec3 pc = mix(uWallA, uWallB, blk) * (0.8 + 0.2 * m8.g);
  float pa = onFace * (1.0 - 0.35 * foot) * (1.0 - 0.3 * smoothstep(0.55, 0.85, m8.b));
  pa *= 1.0 - 0.6 * ro_band(edgeB, 1.23, 1.4, fwu * 1.5) * (1.0 - smoothstep(0.08, 0.3, fwu));
  col = mix(col, pc * mix(1.0, 0.25, rub * 0.6), pa);
  rough = mix(rough, 0.72, pa);
  nxy *= 1.0 - 0.6 * pa;
}` : ''}
diffuseColor.rgb *= col;
float roRough = rough;
float roWetDark = 0.3;
`;

export interface RunoffMaterials {
  paved: THREE.MeshStandardMaterial;
  gravel: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  /** concrete wall painted in alternating red / yellow blocks (TrackData wall type 2) */
  wallPaint: THREE.MeshStandardMaterial;
  /** paint-map overlay (paint.ts); null without a paint map */
  paint: THREE.MeshStandardMaterial | null;
  all: THREE.Material[];
}

/** colours of the run-off paint and gravel (linear from sRGB hex) */
export interface RunoffColours {
  red: string; yellow: string; white: string; teal: string; green: string; gravel: string;
  /** painted wall blocks (default: the run-off red / yellow; Monza: one green) */
  wallA?: string; wallB?: string;
}
const DEFAULT_COLOURS: RunoffColours = { red: '#b8302a', yellow: '#e2b628', white: '#e8e2d0', teal: '#2f8f8a', green: '#2f8f8a', gravel: '#c4b699' };

/** the run-off / wall materials; U = the shared trackside uniforms (createMaterials().uniforms) */
export function createRunoffMaterials(U: SharedUniforms, photos?: TrackPhotos,
  paint?: Record<string, THREE.IUniform> | null, colours: Partial<RunoffColours> = {}): RunoffMaterials {
  const hard = !!photos?.hard, soft = !!photos?.soft;
  const lin = (hex: string) => new THREE.Color(hex);
  const C = { ...DEFAULT_COLOURS, ...colours };
  const own = {
    uPaintR: { value: lin(C.red) }, uPaintY: { value: lin(C.yellow) }, uPaintW: { value: lin(C.white) },
    uTeal: { value: lin(C.teal) }, uGravel: { value: lin(C.gravel) }, uPaintG: { value: lin(C.green) },
    uWallA: { value: lin(C.wallA ?? C.red) }, uWallB: { value: lin(C.wallB ?? C.yellow) },
    ...(paint ?? {}),
  };
  const make = (key: string, frag: string, photo: boolean, pars: string, extra: string, opts: THREE.MeshStandardMaterialParameters) => {
    // a normal map only switches on the tangent frame (tbn) for the scan normals
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, normalMap: photo ? U.tMacroN.value : null, ...opts });
    mat.name = 'track-' + key;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, own);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aRun; varying vec2 vRun; varying vec4 vRunA;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvRun = uv; vRunA = aRun;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vRun; varying vec4 vRunA;\n' + extra + COMMON +
          (photo ? pars : '') + LAMP_PARS)
        .replace('#include <map_fragment>', frag)
        .replace('#include <roughnessmap_fragment>',
          'float roughnessFactor = mix(roRough, 0.08 + 0.3 * roRough, uWet);\ndiffuseColor.rgb *= 1.0 - roWetDark * uWet;')
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + LAMP_LIGHT);
      if (photo) sh.fragmentShader = sh.fragmentShader
        .replace('#include <normal_fragment_maps>', 'normal = normalize(tbn * normalize(vec3(nxy * 0.8, 1.0)));');
    };
    mat.customProgramCacheKey = () => 'redline-runoff-' + key + (photo ? '-photo' : '');
    return mat;
  };
  const paved = make('runoff-paved', PAVED_FRAG(hard), hard, HARD + FETCH('tHardAlb', 'tHardNrm', 'tHardArm'),
    'uniform vec3 uPaintR; uniform vec3 uPaintY; uniform vec3 uPaintW; uniform vec3 uTeal;\n',
    { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
  const gravel = make('runoff-gravel', GRAVEL_FRAG(soft), soft, SOFT + FETCH('tSoftAlb', 'tSoftNrm', 'tSoftArm'),
    'uniform vec3 uGravel;\n' + CELL, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  // the wall reuses the overlay program layout: uv = (s along, height), aRun unused
  const wall = make('wall', WALL_FRAG(hard, false), hard, HARD + FETCH('tHardAlb', 'tHardNrm', 'tHardArm'), '', {});
  const wallPaint = make('wall-paint', WALL_FRAG(hard, true), hard, HARD + FETCH('tHardAlb', 'tHardNrm', 'tHardArm'),
    'uniform vec3 uWallA; uniform vec3 uWallB;\n', {});
  // paint map overlay: both photo sets (asphalt + gravel); the procedural fallback when either is missing
  const both = hard && soft;
  const paintMat = paint ? make('paint', PAINT_FRAG(both), both,
    HARD + SOFT + FETCH('tHardAlb', 'tHardNrm', 'tHardArm', 'ro_fetchH') + FETCH('tSoftAlb', 'tSoftNrm', 'tSoftArm', 'ro_fetchS'),
    PAINT_PARS + CELL, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }) : null;
  const all: THREE.Material[] = [paved, gravel, wall, wallPaint];
  if (paintMat) all.push(paintMat);
  return { paved, gravel, wall, wallPaint, paint: paintMat, all };
}

const _c = new THREE.Vector3(), _r = new THREE.Vector3(), _n = new THREE.Vector3();
function smooth01(x: number) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
