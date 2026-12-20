import { waterGLSL } from '../water';
import * as THREE from 'three';
import { LAMP_SLOTS, lampUniforms, weatherUniforms } from '../../gfx/state';
import { PALETTE } from '../../core/palette';
import type { TrackTextures } from './textures';
import { dummyArray, type PhotoLayerSet, type TrackPhotos } from './photo';

export const MAX_DECALS = 8;

/** kerb paint colours (linear), set per circuit by track/index.ts (default red / white) */
export const kerbColours = {
  uKerbA: { value: new THREE.Color().setRGB(0.48, 0.028, 0.032, THREE.LinearSRGBColorSpace) },
  uKerbB: { value: new THREE.Color().setRGB(0.73, 0.72, 0.68, THREE.LinearSRGBColorSpace) },
};

/** track asphalt look per circuit (set by track/index.ts): brightness gain and saturation (Spa's aged surface is light
 * neutral grey, a fresh one is darker); 1 / 1 keeps the scan's own tone */
export const roadLook = {
  uAsphaltGain: { value: 1 },
  uAsphaltSat: { value: 1 },
  /** linear multiplier on the verge grass (not on dirt or gravel): pulls the scans' late-summer hue to a place's own */
  uGrassTint: { value: new THREE.Color(1, 1, 1) },
};

/** uniforms shared by every trackside material (one object, referenced from each program) */
export interface SharedUniforms {
  uTime: { value: number };
  uWet: { value: number };
  uPuddle: { value: number };
  uMirror: { value: THREE.Texture | null };
  uMirrorMat: { value: THREE.Matrix4 };
  uMirrorOn: { value: number };
  uPuddleDebug: { value: number };
  uCarPos: { value: THREE.Vector4 };
  uCarLight: { value: number };
  uLampPos: { value: THREE.Vector4[] };
  uLampCol: { value: THREE.Color };
  uLampDown: { value: THREE.Vector3 };
  uTrackLen: { value: number };
  uSheen: { value: number };
  uGrassDist: { value: number };
  uDecalRect: { value: THREE.Vector4[] };
  uDecalUv: { value: THREE.Vector4[] };
  tDetail: { value: THREE.Texture };
  tMacro: { value: THREE.Texture };
  tMacroN: { value: THREE.Texture };
  tGrass: { value: THREE.Texture };
  tGraffiti: { value: THREE.Texture };
  uGrass: { value: THREE.Color };
  uGrassDry: { value: THREE.Color };
  uDirt: { value: THREE.Color };
  uRock: { value: THREE.Color };
  // photo-scanned layers (see photo.ts). hard: asphalt, worn asphalt, damaged road, concrete, steel
  tHardAlb: { value: THREE.DataArrayTexture };
  tHardNrm: { value: THREE.DataArrayTexture };
  tHardArm: { value: THREE.DataArrayTexture };
  uHardInfo: { value: THREE.Vector4[] };   // linear mean albedo, frequency (1/m)
  uRoadFreqB: { value: number };           // second, rotated asphalt projection
  // soft: leafy grass, sparse grass, gravel, soil
  tSoftAlb: { value: THREE.DataArrayTexture };
  tSoftNrm: { value: THREE.DataArrayTexture };
  tSoftArm: { value: THREE.DataArrayTexture };
  uSoftInfo: { value: THREE.Vector4[] };
  uVergeFreqB: { value: number };
}

export interface TrackMaterials {
  uniforms: SharedUniforms;
  road: THREE.MeshStandardMaterial;
  kerb: THREE.MeshStandardMaterial;
  verge: THREE.MeshStandardMaterial;
  rail: THREE.MeshStandardMaterial;
  post: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  structure: THREE.MeshStandardMaterial;
  signs: THREE.MeshStandardMaterial;
  fence: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  all: THREE.Material[];
}

// ------------------------------------------------------------------ GLSL helpers

const GLSL_COMMON = /* glsl */`
float rl_hash11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec4 rl_hash41(float p) {
  vec4 p4 = fract(vec4(p) * vec4(.1031, .1030, .0973, .1099));
  p4 += dot(p4, p4.wzxy + 33.33);
  return fract((p4.xxyz + p4.yzzw) * p4.zywx);
}
// box-filtered coverage of a band of half-width hw centred on x = 0 (fw = filter width, e.g. fwidth)
float rl_pulse(float x, float hw, float fw) {
  fw = max(fw, 1e-4);
  return clamp((x + hw) / fw + 0.5, 0.0, 1.0) - clamp((x - hw) / fw + 0.5, 0.0, 1.0);
}
`;

const GLSL_PATCH = /* glsl */`
// Nordschleife patchwork: one candidate repair patch per cell along s. Returns (mask, seam, tone -1..1).
vec3 rl_patch(float s, float t, float hw, float cellLen, float seed, float prob, float small, float fwd) {
  float ci = floor(s / cellLen);
  vec4 h = rl_hash41(ci * 1.37 + seed);
  if (h.x > prob) return vec3(0.0);
  float s0 = (ci + 0.04 + 0.3 * h.y) * cellLen;
  float s1 = min(s0 + cellLen * (0.18 + 0.6 * h.z), (ci + 0.97) * cellLen);
  float typ = rl_hash11(h.w * 91.7 + seed);
  float r2 = rl_hash11(h.w * 37.3 + 1.7);
  float t0 = -hw - 0.6, t1 = hw + 0.6;
  if (small > 0.5 || typ > 0.82) {
    float c = (r2 - 0.5) * 1.3 * hw;
    float w = 0.35 + 1.1 * rl_hash11(h.w * 13.1 + seed);
    t0 = c - w; t1 = c + w;
    s1 = min(s0 + w * (1.2 + h.z * 2.2), (ci + 0.97) * cellLen);
  } else if (typ > 0.56) {
    t0 = mix(-0.55, 0.3, r2) * hw;
  } else if (typ > 0.3) {
    t1 = mix(-0.3, 0.55, r2) * hw;
  }
  vec2 c = vec2(0.5 * (t0 + t1), 0.5 * (s0 + s1));
  vec2 hs = vec2(0.5 * (t1 - t0), 0.5 * (s1 - s0));
  vec2 q = abs(vec2(t, s) - c) - hs;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float mask = 1.0 - smoothstep(-fwd, fwd, d);
  float seam = rl_pulse(d, 0.022, fwd * 1.5);
  return vec3(mask, seam, rl_hash11(h.w * 57.9 + seed) * 2.0 - 1.0);
}
`;

const GLSL_PHOTO = /* glsl */`
float rl_lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// blend two samples of one texture without the washed-out look of a plain lerp (variance preserving)
vec3 rl_vblend(vec3 a, vec3 b, float w, vec3 mean) {
  return max(mean + (mix(a, b, w) - mean) * inversesqrt(w * w + (1.0 - w) * (1.0 - w)), vec3(0.0));
}
// albedo, tangent-space normal and ARM of one array layer, with explicit gradients (safe inside branches)
void rl_fetch(sampler2DArray A, sampler2DArray N, sampler2DArray R, vec2 uv, float layer, vec2 gx, vec2 gy,
              out vec3 alb, out vec3 nrm, out vec4 arm) {
  alb = textureGrad(A, vec3(uv, layer), gx, gy).rgb;
  nrm = textureGrad(N, vec3(uv, layer), gx, gy).xyz * 2.0 - 1.0;
  arm = textureGrad(R, vec3(uv, layer), gx, gy);
}
`;

const HARD_PARS = /* glsl */`
uniform sampler2DArray tHardAlb;
uniform sampler2DArray tHardNrm;
uniform sampler2DArray tHardArm;
uniform vec4 uHardInfo[5];
uniform float uRoadFreqB;
${GLSL_PHOTO}
`;

const SOFT_PARS = /* glsl */`
uniform sampler2DArray tSoftAlb;
uniform sampler2DArray tSoftNrm;
uniform sampler2DArray tSoftArm;
uniform vec4 uSoftInfo[4];
uniform float uVergeFreqB;
${GLSL_PHOTO}
`;

// one photo patch layer blended into the road (layer 1 worn asphalt, 2 damaged road), w = coverage
const GLSL_PATCH_LAYER = /* glsl */`
void rl_patchLayer(float layer, float w, float tone, vec2 uv, vec2 gx, vec2 gy, float target,
                   inout vec3 col, inout float rough, inout vec2 nxy) {
  if (w < 0.002) return;
  vec4 inf = uHardInfo[int(layer)];
  vec3 a, n; vec4 r;
  rl_fetch(tHardAlb, tHardNrm, tHardArm, uv * inf.w, layer, gx * inf.w, gy * inf.w, a, n, r);
  vec3 pc = a * (target / max(rl_lum(inf.rgb), 1e-3)) * mix(1.0, r.r, 0.5) * (1.0 + 0.22 * tone);
  // keep the scan's texture but not its hue: the damaged-road scan is muddy brown and read as dirt on the track
  float pl = rl_lum(pc);
  pc = mix(vec3(pl) * vec3(0.97, 0.99, 1.03), pc, layer > 1.5 ? 0.12 : 0.35);
  col = mix(col, pc, w);
  rough = mix(rough, clamp(r.g, 0.35, 1.0), w);
  nxy = mix(nxy, n.xy, w);
}
`;

// ------------------------------------------------------------------ road

const ROAD_VERT_PARS = /* glsl */`
attribute vec4 aTrack;   // s (full), half width, racing-line t, rubber
attribute vec2 aTrack2;  // bowl, braking zone
varying vec2 vRoad;      // t, s local
varying vec4 vTrack;
varying vec2 vTrack2;
`;

const ROAD_FRAG_PARS = /* glsl */`
uniform sampler2D tDetail;
uniform sampler2D tMacro;
uniform sampler2D tMacroN;
uniform sampler2D tGraffiti;
uniform float uTrackLen;
uniform float uSheen;
uniform vec4 uDecalRect[${MAX_DECALS}];  // t centre, s start, 1/width, 1/length
uniform vec4 uDecalUv[${MAX_DECALS}];    // atlas u0, v0, du, dv
varying vec2 vRoad;
varying vec4 vTrack;
varying vec2 vTrack2;
${GLSL_COMMON}
${GLSL_PATCH}
`;

const ROAD_PRE = /* glsl */`
float tt = vRoad.x;
float sl = vRoad.y;
float sF = vTrack.x;
float hw = vTrack.y;
float lineT = vTrack.z;
float rubAmt = vTrack.w;
float bowl = vTrack2.x;
float brk = vTrack2.y;
float at = abs(tt);
vec2 fwR = fwidth(vRoad);
float pxMax = max(max(fwR.x, fwR.y), 1e-4);
float pxMin = max(min(fwR.x, fwR.y), 1e-4);
float rlNear = 1.0 - smoothstep(0.006, 0.045, pxMin);
`;

const ROAD_BASE_PROC = /* glsl */`
// ---- textures: 1 m aggregate (two orientations blended to kill tiling), 64/32/8 m macro
vec4 dA = texture2D(tDetail, vec2(tt, sl));
vec4 dB = texture2D(tDetail, vec2(sl, -tt) * 0.5 + 0.37);
vec4 m64 = texture2D(tMacro, vec2(tt, sl) * 0.015625);
vec4 m32 = texture2D(tMacro, vec2(tt + 3.7, sl) * 0.03125);
vec4 m8 = texture2D(tMacro, vec2(tt * 0.125 + 0.31, sl * 0.125));
vec4 dd = mix(dA, dB, smoothstep(0.3, 0.7, m8.a));

// ---- base asphalt: dark binder, lighter aggregate, slow tone drift
vec3 col = vec3(0.060, 0.059, 0.058);
col *= mix(0.68, 1.45, dd.r) * mix(0.8, 1.06, dd.b);
col *= (0.84 + 0.3 * m64.r) * (0.93 + 0.14 * m8.g);
col = mix(col, col * vec3(1.05, 1.0, 0.94), m64.b * 0.6);
float rough = mix(0.55, 0.86, dd.g) + (m64.g - 0.5) * 0.12;

// ---- Karussell concrete bowl (same test as TrackData.surfaceAt)
float cm = step(0.0, tt * bowl) * smoothstep(0.28, 0.33, abs(bowl)) * smoothstep(0.15 * hw - 0.05, 0.15 * hw + 0.05, at);
if (cm > 0.0) {
  vec3 cc = vec3(0.22, 0.215, 0.2) * mix(0.75, 1.18, dd.r) * (0.72 + 0.45 * m64.r) * (0.88 + 0.22 * m8.b);
  float jd = (fract(sl * 0.5 + 0.5) - 0.5) * 2.0;
  float joint = max(rl_pulse(jd, 0.02, fwR.y * 1.5), rl_pulse(at - hw, 0.025, fwR.x * 1.5));
  cc *= 1.0 - 0.6 * joint * (1.0 - smoothstep(0.04, 0.12, pxMax));
  cc = mix(cc, vec3(0.05, 0.048, 0.045), smoothstep(0.55, 0.9, m8.r) * 0.35); // oil / rubber stains
  col = mix(col, cc, cm);
  rough = mix(rough, 0.8 + (dd.g - 0.5) * 0.12, cm);
}
float pa = 1.0 - cm;

// ---- repair patches: two campaigns of larger patches + small pothole squares
float seamFade = 1.0 - smoothstep(0.03, 0.1, pxMax);
vec3 P;
P = rl_patch(sF, tt, hw, 17.0, 11.0, 0.34, 0.0, pxMax);
col = mix(col, col * (P.z < 0.0 ? vec3(mix(1.0, 0.58, -P.z)) : mix(vec3(1.0), vec3(1.2, 1.2, 1.24), P.z)), P.x * pa);
rough += (0.04 + 0.05 * P.z) * P.x * pa;  col *= 1.0 - 0.6 * P.y * pa * seamFade;
P = rl_patch(sF + 5.0, tt, hw, 43.0, 57.0, 0.30, 0.0, pxMax);
col = mix(col, col * (P.z < 0.0 ? vec3(mix(1.0, 0.62, -P.z)) : mix(vec3(1.0), vec3(1.24, 1.23, 1.22), P.z)), P.x * pa);
rough += (0.04 + 0.05 * P.z) * P.x * pa;  col *= 1.0 - 0.6 * P.y * pa * seamFade;
P = rl_patch(sF + 2.0, tt, hw, 6.5, 91.0, 0.12, 1.0, pxMax);
col = mix(col, col * mix(0.55, 1.15, P.z * 0.5 + 0.5), P.x * pa);
col *= 1.0 - 0.55 * P.y * pa * seamFade;
`;

const ROAD_REST = /* glsl */`
// ---- per-circuit asphalt tone
col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, uAsphaltSat) * uAsphaltGain;
// ---- resurfaced stretches (50-200 m): each laid in its own year, newer ones darker and tighter, older ones grey
// and open; a 200 m drift on top so no two corners share a tone
vec4 lay = rl_hash41(floor((sF + 61.0 * sin(sF * 0.0021)) / 115.0) + 313.0);
float m200 = texture2D(tMacro, vec2(tt * 0.2, sF) * 0.005).r; // sF: the per-chunk sl would jump at this scale
col *= (mix(0.9, 1.1, lay.x) * (0.92 + 0.16 * m200) - 1.0) * pa + 1.0;
rough += ((lay.x - 0.5) * 0.08 + (m200 - 0.5) * 0.08) * pa;

// ---- sealed cracks: tar snakes (contours of a noise field) + the longitudinal paving joint
float sn = m32.b;
float gsn = max(fwidth(sn), 1e-5) / pxMax;
float snake = rl_pulse(abs(sn - 0.5) / gsn, 0.016, pxMax) * smoothstep(0.55, 0.7, m64.a) * pa;
col = mix(col, vec3(0.015, 0.015, 0.016), snake * 0.9);
rough = mix(rough, 0.4, snake);
vec4 jh = rl_hash41(floor(sF / 97.0) + 701.0);
float jt = (jh.y - 0.5) * 0.7 + 0.05 * sin(sF * 0.21 + jh.z * 6.283);
float pj = rl_pulse(tt - jt, 0.028, fwR.x * 1.5) * step(jh.x, 0.55) * pa * seamFade;
col = mix(col, vec3(0.02), pj * 0.75);

// ---- edge grime (dust and grass debris collect at the edges)
float grime = (1.0 - smoothstep(0.0, 0.22 + 0.35 * m8.r, hw - at)) * pa;
col = mix(col, vec3(0.075, 0.064, 0.05), grime * 0.5);
rough = mix(rough, 0.93, grime * 0.6);

// ---- rubbered racing line: broad polish + two darker wheel tracks
float rel = tt - lineT;
float band = exp(-rel * rel * 0.3);
float wt = abs(rel) - 0.82;
float tracks = exp(-wt * wt * 8.0);
float rub = rubAmt * (0.45 * band + 0.55 * tracks) * (0.65 + 0.7 * m8.r);
col *= 1.0 - 0.4 * rub;
rough -= 0.2 * rub;

// ---- tyre streaks in braking zones
float skid = 0.0;
if (brk > 0.03) {
  float cell = floor(sF / 16.0);
  for (int w = 0; w < 2; w++) {
    float side = w == 0 ? -1.0 : 1.0;
    float c = rel - side * 0.82;
    float lane = floor(c / 0.3 + 0.5);
    if (abs(lane) > 2.0) continue;
    for (int q = 0; q < 2; q++) {
      float cc = cell - float(q);
      vec4 h = rl_hash41(cc * 3.1 + lane * 17.7 + side * 5.3 + 11.0);
      if (h.x > 0.6 * brk) continue;
      float sS = (cc + h.y * 0.8) * 16.0;
      float len = 5.0 + 20.0 * h.z;
      float u = (sF - sS) / len;
      if (u < 0.0 || u > 1.0) continue;
      float lc = c - lane * 0.3 - (h.w - 0.5) * 0.35 * u;
      float m = rl_pulse(lc, 0.075 + 0.04 * h.w, fwR.x * 1.5);
      m *= smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.55, 1.0, u)) * (0.45 + 0.55 * h.y);
      skid = max(skid, m);
    }
  }
}
col *= 1.0 - 0.6 * skid * (0.75 + 0.5 * dd.b);
rough -= 0.06 * skid;

// ---- solid white edge lines, 0.15 m wide, 0.3 m in from the edge; paint misses the pores up close
float lineX = at - (hw - 0.3);
float paint = rl_pulse(lineX, 0.075, fwR.x * 1.25) * pa;
float worn = smoothstep(0.12, 0.42, dd.a + 0.25 * m8.g - 0.08);
paint *= mix(1.0, worn, rlNear * 0.85) * (0.82 + 0.18 * m64.b);
col = mix(col, vec3(0.6, 0.6, 0.58) * mix(0.86, 1.05, dd.r), paint);
rough = mix(rough, 0.45, paint);

// ---- start / finish: chequered band across the road at s = 0
float sd = sF > 0.5 * uTrackLen ? sF - uTrackLen : sF;
float startL = 0.0;
if (abs(sd) < 1.2) {
  startL = rl_pulse(sd, 0.45, fwR.y * 1.5) * (1.0 - smoothstep(hw - 0.06, hw, at));
  float ch = mod(floor(tt / 0.3 + 200.0) + floor((sd + 0.45) / 0.3 + 200.0), 2.0);
  vec3 ck = mix(vec3(0.025), vec3(0.62), ch);
  ck = mix(ck, vec3(0.3), smoothstep(0.06, 0.25, pxMax)) * mix(0.86, 1.05, dd.r);
  col = mix(col, ck, startL);
  rough = mix(rough, 0.48, startL);
}

// ---- fan graffiti (canvas atlas), sampled with explicit gradients (non-uniform control flow)
vec2 gdx = vec2(dFdx(tt), dFdx(sF)), gdy = vec2(dFdy(tt), dFdy(sF));
for (int i = 0; i < ${MAX_DECALS}; i++) {
  vec4 r = uDecalRect[i];
  float dv = (sF - r.y) * r.w;
  if (dv <= 0.0 || dv >= 1.0) continue;
  float du = (tt - r.x) * r.z + 0.5;
  if (du <= 0.0 || du >= 1.0) continue;
  vec4 cu = uDecalUv[i];
  vec2 sc = vec2(r.z, r.w) * cu.zw;
  vec4 g = textureGrad(tGraffiti, cu.xy + vec2(du, dv) * cu.zw, gdx * sc, gdy * sc);
  float a = g.a * mix(1.0, smoothstep(0.08, 0.4, dd.a + 0.15), rlNear) * 0.9 * pa;
  col = mix(col, g.rgb * 0.78, a);
  rough = mix(rough, 0.5, a);
}

// Fine aggregate catches the light between the rubbered strips.
float aggregate = (dd.r - .5) * rlNear;
col *= 1.0 + .26 * aggregate;
rough += .11 * aggregate;
diffuseColor.rgb *= col;
float rlRough = clamp(rough * uSheen + (1.0 - rlNear) * 0.05, 0.26, 1.0);
float rlNStr = rlNear * 0.9 * (1.0 - 0.7 * paint) * (1.0 - 0.6 * startL);
`;

const ROAD_BASE_PHOTO = /* glsl */`
// ---- macro noise: tone drift (64 / 32 m) and the anti-tiling blend mask (8 m)
vec4 m64 = texture2D(tMacro, vec2(tt, sl) * 0.015625);
vec4 m32 = texture2D(tMacro, vec2(tt + 3.7, sl) * 0.03125);
vec4 m8 = texture2D(tMacro, vec2(tt * 0.125 + 0.31, sl * 0.125));
vec2 gX = dFdx(vRoad), gY = dFdy(vRoad);

// ---- photo-scanned track asphalt: two decorrelated projections (the second rotated 90 deg and rescaled)
float fA = uHardInfo[0].w;
vec2 uvB = vec2(sl, -tt) * uRoadFreqB + vec2(0.37, 0.61);
vec3 aA, nA0, aB, nB0; vec4 rA, rB;
rl_fetch(tHardAlb, tHardNrm, tHardArm, vRoad * fA, 0.0, gX * fA, gY * fA, aA, nA0, rA);
rl_fetch(tHardAlb, tHardNrm, tHardArm, uvB, 0.0, vec2(gX.y, -gX.x) * uRoadFreqB, vec2(gY.y, -gY.x) * uRoadFreqB, aB, nB0, rB);
float wB = smoothstep(0.3, 0.7, m8.a);
vec3 aMean = uHardInfo[0].rgb;
float aLum = max(rl_lum(aMean), 1e-3);
vec3 alb = rl_vblend(aA, aB, wB, aMean);
vec4 rAB = mix(rA, rB, wB);
vec2 rlNxy = mix(nA0.xy, vec2(-nB0.y, nB0.x), wB);
float lumRel = rl_lum(alb) / aLum;
// dd mirrors the procedural detail texture for the shared code below: r tone, g roughness, b cavity, a height
vec4 dd = vec4(clamp(lumRel * 0.5, 0.0, 1.0), rAB.g, rAB.r, clamp(lumRel - 0.4, 0.0, 1.0));
vec3 col = alb * (0.078 / aLum) * mix(1.0, rAB.r, 0.5);
col *= (0.86 + 0.26 * m64.r) * (0.94 + 0.12 * m8.g);
col = mix(col, col * vec3(1.05, 1.0, 0.94), m64.b * 0.5);
float rough = clamp(rAB.g, 0.35, 1.0) + (m64.g - 0.5) * 0.1;

// ---- Karussell concrete bowl (same test as TrackData.surfaceAt): brushed concrete scan + slab joints
float cm = step(0.0, tt * bowl) * smoothstep(0.28, 0.33, abs(bowl)) * smoothstep(0.15 * hw - 0.05, 0.15 * hw + 0.05, at);
if (cm > 0.0) {
  float fC = uHardInfo[3].w;
  vec3 ca, cn; vec4 cr;
  rl_fetch(tHardAlb, tHardNrm, tHardArm, vRoad * fC + vec2(0.13, 0.71), 3.0, gX * fC, gY * fC, ca, cn, cr);
  vec3 cc = ca * (0.2 / max(rl_lum(uHardInfo[3].rgb), 1e-3)) * (0.75 + 0.4 * m64.r) * (0.9 + 0.2 * m8.b);
  float jd = (fract(sl * 0.5 + 0.5) - 0.5) * 2.0;
  float joint = max(rl_pulse(jd, 0.02, fwR.y * 1.5), rl_pulse(at - hw, 0.025, fwR.x * 1.5));
  cc *= 1.0 - 0.6 * joint * (1.0 - smoothstep(0.04, 0.12, pxMax));
  cc = mix(cc, vec3(0.05, 0.048, 0.045), smoothstep(0.55, 0.9, m8.r) * 0.35); // oil / rubber stains
  col = mix(col, cc, cm);
  rough = mix(rough, clamp(cr.g, 0.5, 1.0), cm);
  rlNxy = mix(rlNxy, cn.xy, cm);
}
float pa = 1.0 - cm;

// ---- repair patches: worn-asphalt and damaged-road scans in two campaigns + small worn squares
float seamFade = 1.0 - smoothstep(0.03, 0.1, pxMax);
vec3 P;
P = rl_patch(sF, tt, hw, 17.0, 11.0, 0.34, 0.0, pxMax);
rl_patchLayer(1.0, P.x * pa, P.z, vRoad + P.z * 5.3, gX, gY, 0.07, col, rough, rlNxy);
col *= 1.0 - 0.6 * P.y * pa * seamFade;
P = rl_patch(sF + 5.0, tt, hw, 43.0, 57.0, 0.30, 0.0, pxMax);
rl_patchLayer(2.0, P.x * pa, P.z, vRoad + P.z * 3.1, gX, gY, 0.085, col, rough, rlNxy);
col *= 1.0 - 0.6 * P.y * pa * seamFade;
P = rl_patch(sF + 2.0, tt, hw, 6.5, 91.0, 0.12, 1.0, pxMax);
rl_patchLayer(1.0, P.x * pa, P.z - 0.6, vRoad + P.z * 7.7, gX, gY, 0.06, col, rough, rlNxy);
col *= 1.0 - 0.55 * P.y * pa * seamFade;
`;

const ROAD_NORMAL_PHOTO = /* glsl */`
{
  vec3 nM = texture2D(tMacroN, vec2(tt * 0.125, sl * 0.125)).xyz * 2.0 - 1.0;
  float ps = mix(0.45, 1.0, rlNear) * (1.0 - 0.6 * paint) * (1.0 - 0.5 * startL);
  vec3 mapN = normalize(vec3(rlNxy * ps + nM.xy * 0.5, 1.0));
  normal = normalize(tbn * mapN);
}
`;

const ROAD_FRAG_NORMAL = /* glsl */`
{
  vec3 nA = texture2D(normalMap, vec2(tt, sl)).xyz * 2.0 - 1.0;
  vec3 nM = texture2D(tMacroN, vec2(tt * 0.125, sl * 0.125)).xyz * 2.0 - 1.0;
  vec3 mapN = normalize(vec3(nA.xy * rlNStr + nM.xy * 0.5, 1.0));
  normal = normalize(tbn * mapN);
}
`;

// ------------------------------------------------------------------ kerb

const KERB_TEX_PROC = /* glsl */`
float ke = vKerb.x, ks = vKerb.y;
vec2 fwK = fwidth(vKerb);
vec4 kd = texture2D(tDetail, vec2(ke, ks));
vec4 km = texture2D(tMacro, vec2(ke * 0.125 + 0.2, ks * 0.125));
`;

// painted kerbs over the brushed-concrete scan (layer 3)
const KERB_TEX_PHOTO = /* glsl */`
float ke = vKerb.x, ks = vKerb.y;
vec2 fwK = fwidth(vKerb);
float fK = uHardInfo[3].w;
vec3 kA, kN; vec4 kR;
rl_fetch(tHardAlb, tHardNrm, tHardArm, vKerb * fK + vec2(0.5, 0.0), 3.0, dFdx(vKerb) * fK, dFdy(vKerb) * fK, kA, kN, kR);
float kRel = rl_lum(kA) / max(rl_lum(uHardInfo[3].rgb), 1e-3);
vec4 kd = vec4(clamp(kRel * 0.5, 0.0, 1.0), kR.g, kR.r, 0.0);
vec2 kNxy = kN.xy;
vec4 km = texture2D(tMacro, vec2(ke * 0.125 + 0.2, ks * 0.125));
`;

const KERB_REST = /* glsl */`
float tri = abs(fract(ks * 0.5) - 0.5) * 2.0;
float kk = clamp((tri - 0.5) / max(fwidth(tri), 1e-4) + 0.5, 0.0, 1.0);
kk = mix(kk, 0.5, smoothstep(0.25, 0.8, fwK.y));
vec3 kc = mix(uKerbA, uKerbB, kk);
kc *= mix(0.84, 1.08, kd.r) * (0.86 + 0.24 * km.r);
float krub = (1.0 - smoothstep(0.1, 0.75, ke)) * smoothstep(0.3, 0.8, km.g);
kc = mix(kc, vec3(0.03), krub * 0.6);
float kdirt = smoothstep(0.6, 1.1, ke) * smoothstep(0.35, 0.85, km.b);
kc = mix(kc, vec3(0.16, 0.12, 0.08), kdirt * 0.55);
float kj = rl_pulse(fract(ks) - 0.5, 0.012, fwK.y * 1.5);
kc *= 1.0 - 0.45 * kj;
diffuseColor.rgb *= kc;
float kRough = clamp(0.5 + (kd.g - 0.5) * 0.2 - krub * 0.08 + kdirt * 0.3, 0.3, 1.0);
`;

// ------------------------------------------------------------------ verge

const VERGE_FRAG = /* glsl */`
float ve = vVerge.x, vs = vVerge.y;
float eB = vVergeA.x, vw = vVergeA.y, wear = vVergeA.z, e0 = vVergeA.w;
vec4 vg = texture2D(tGrass, vec2(ve, vs) * 0.5);
vec4 vg2 = texture2D(tGrass, vec2(vs, ve) * 0.125 + 0.3);
vec4 vm64 = texture2D(tMacro, vec2(ve, vs) * 0.015625);
vec4 vm8 = texture2D(tMacro, vec2(ve * 0.125 + 0.7, vs * 0.125));
float dry = smoothstep(0.3, 0.8, vm64.r * 0.6 + vg2.g * 0.4);
vec3 vc = mix(uGrass, uGrassDry, dry * 0.85) * uGrassTint;
vc *= 0.72 + 0.55 * vg.r * (0.8 + 0.4 * vg2.r);
vc = mix(vc, vc * vec3(0.8, 0.72, 0.55), vg.b * 0.6);
// worn dirt / gravel strip along the asphalt (wider where cars run wide)
float stripW = 0.22 + 0.4 * vm8.b + wear * (0.5 + 1.9 * vm8.r);
float strip = 1.0 - smoothstep(stripW - 0.12, stripW + 0.12, ve - e0);
vec4 vd = texture2D(tDetail, vec2(ve, vs));
vec3 gravel = mix(uDirt, vec3(0.16, 0.155, 0.15), 0.4) * mix(0.55, 1.4, vd.r);
vc = mix(vc, gravel, strip);
// bare soil and lush weeds right under the armco
float under = 1.0 - smoothstep(0.15, 0.6, abs(ve - eB + 0.05));
vc = mix(vc, vc * vec3(0.6, 0.66, 0.52), under * 0.8);
// steep cuttings show soil / rock
vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix);
float steep = 1.0 - smoothstep(0.55, 0.78, wn.y);
float farW = smoothstep(0.35, 1.0, vw);
vc = mix(vc, uRock * (0.75 + 0.35 * vg.r), steep * 0.65 * (1.0 - 0.5 * farW));
// outermost ring fades to the terrain's plain grass tone so the seam disappears
vc = mix(vc, uGrass * (0.92 + 0.16 * vm64.r), farW * (1.0 - steep * 0.5));
vc *= mix(vec3(.78,.82,.71),vec3(1.16,1.1,.97),smoothstep(.25,.75,vm8.r));
diffuseColor.rgb *= vc;
float vRough = clamp(mix(0.92, 0.97, strip) - under * 0.05, 0.5, 1.0);
`;

const VERGE_FRAG_PHOTO = /* glsl */`
float ve = vVerge.x, vs = vVerge.y;
float eB = vVergeA.x, vw = vVergeA.y, wear = vVergeA.z, e0 = vVergeA.w;
vec4 vm64 = texture2D(tMacro, vec2(ve, vs) * 0.015625);
vec4 vm8 = texture2D(tMacro, vec2(ve * 0.125 + 0.7, vs * 0.125));
vec2 vX = dFdx(vVerge), vY = dFdy(vVerge);
// ---- grass scans: leafy grass in two decorrelated projections, sparse / dry grass, mixed by large-scale noise
float fL = uSoftInfo[0].w, fS = uSoftInfo[1].w;
vec3 gA, gNA, gB, gNB, gS, gNS; vec4 gRA, gRB, gRS;
rl_fetch(tSoftAlb, tSoftNrm, tSoftArm, vVerge * fL, 0.0, vX * fL, vY * fL, gA, gNA, gRA);
rl_fetch(tSoftAlb, tSoftNrm, tSoftArm, vec2(vs, -ve) * uVergeFreqB + vec2(0.29, 0.53), 0.0,
         vec2(vX.y, -vX.x) * uVergeFreqB, vec2(vY.y, -vY.x) * uVergeFreqB, gB, gNB, gRB);
rl_fetch(tSoftAlb, tSoftNrm, tSoftArm, vVerge * fS + vec2(0.41, 0.17), 1.0, vX * fS, vY * fS, gS, gNS, gRS);
float wB = smoothstep(0.3, 0.7, vm8.a);
float dry = smoothstep(0.3, 0.8, vm64.r * 0.65 + vm8.g * 0.35);
vec3 photoC = mix(rl_vblend(gA, gB, wB, uSoftInfo[0].rgb), gS, dry * 0.8);
vec3 photoM = mix(uSoftInfo[0].rgb, uSoftInfo[1].rgb, dry * 0.8);
vec3 rel = photoC / max(photoM, vec3(1e-3));
vec3 palette = mix(uGrass, uGrassDry, dry * 0.85);
float farW = smoothstep(0.35, 1.0, vw);
// near the road: the scan's own hue at the palette's brightness; outward: the palette hue the terrain uses
vec3 nearC = photoM * (rl_lum(palette) / max(rl_lum(photoM), 1e-3));
vec3 vc = mix(nearC, palette, 0.35 + 0.65 * farW) * rel;
vc *= (0.86 + 0.28 * vm64.r) * mix(1.0, mix(gRA.r, gRS.r, dry * 0.8), 0.4) * uGrassTint;
vec2 vNxy = mix(mix(gNA.xy, vec2(-gNB.y, gNB.x), wB), gNS.xy, dry * 0.8);
float vRgh = 0.93;
// ---- worn gravel strip along the asphalt (wider where cars run wide), ragged where the grass starts
float stripW = 0.22 + 0.4 * vm8.b + wear * (0.5 + 1.9 * vm8.r);
float strip = 1.0 - smoothstep(stripW - 0.1, stripW + 0.1, ve - e0 + (rl_lum(rel) - 1.0) * 0.18);
if (strip > 0.002) {
  float fG = uSoftInfo[2].w;
  vec3 ga, gn; vec4 gr;
  rl_fetch(tSoftAlb, tSoftNrm, tSoftArm, vVerge * fG + vec2(0.7, 0.3), 2.0, vX * fG, vY * fG, ga, gn, gr);
  vec3 gravel = ga * (0.16 / max(rl_lum(uSoftInfo[2].rgb), 1e-3)) * mix(1.0, gr.r, 0.5);
  vc = mix(vc, gravel, strip);
  vNxy = mix(vNxy, gn.xy, strip);
  vRgh = mix(vRgh, gr.g, strip);
}
// ---- bare soil under the armco and on steep cuttings
float under = 1.0 - smoothstep(0.15, 0.6, abs(ve - eB + 0.05));
vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix);
float steep = 1.0 - smoothstep(0.55, 0.78, wn.y);
float soil = max(under * 0.55, steep * 0.75 * (1.0 - 0.5 * farW));
if (soil > 0.002) {
  float fD = uSoftInfo[3].w;
  vec3 da, dn; vec4 dr;
  rl_fetch(tSoftAlb, tSoftNrm, tSoftArm, vVerge * fD + vec2(0.11, 0.83), 3.0, vX * fD, vY * fD, da, dn, dr);
  vec3 dRel = da / max(uSoftInfo[3].rgb, vec3(1e-3));
  vec3 dirt = mix(uDirt, uRock, steep * 0.6) * dRel;
  vc = mix(vc, dirt, soil);
  vNxy = mix(vNxy, dn.xy, soil);
  vRgh = mix(vRgh, dr.g, soil);
}
// ---- outermost ring fades to the terrain's plain grass tone so the seam disappears
vc = mix(vc, uGrassTint * uGrass * (0.92 + 0.16 * vm64.r) * mix(vec3(1.0), rel, 0.4), farW * (1.0 - steep * 0.5));
vc *= mix(vec3(.78,.82,.71),vec3(1.16,1.1,.97),smoothstep(.25,.75,vm8.r));
vNxy *= 1.24;
diffuseColor.rgb *= vc;
float vRough = clamp(vRgh, 0.5, 1.0);
`;

// ------------------------------------------------------------------ armco (galvanized W-beam)

const RAIL_TEX_PROC = /* glsl */`
float rs = vRail.x, rh = vRail.y;
vec2 fwRl = fwidth(vRail);
vec4 rd = texture2D(tDetail, vec2(rs * 0.5, rh * 2.0));
vec4 rm = texture2D(tMacro, vec2(rs * 0.0625, rh * 0.25 + 0.4));
`;

// galvanized tone kept, micro detail / roughness / normal from the steel plate scan (layer 4)
const RAIL_TEX_PHOTO = /* glsl */`
float rs = vRail.x, rh = vRail.y;
vec2 fwRl = fwidth(vRail);
float fM = uHardInfo[4].w;
vec3 mA, mN; vec4 mR;
rl_fetch(tHardAlb, tHardNrm, tHardArm, vRail * fM, 4.0, dFdx(vRail) * fM, dFdy(vRail) * fM, mA, mN, mR);
float mRel = rl_lum(mA) / max(rl_lum(uHardInfo[4].rgb), 1e-3);
vec4 rd = vec4(clamp(mRel * 0.5, 0.0, 1.0), mR.g, mR.r, 0.0);
vec2 rNxy = mN.xy;
vec4 rm = texture2D(tMacro, vec2(rs * 0.0625, rh * 0.25 + 0.4));
`;

const RAIL_REST = /* glsl */`
vec3 rc = mix(vec3(0.62), vec3(0.78), rd.r) * (0.82 + 0.3 * rm.r);
float rr = roughness + (rd.g - 0.5) * 0.22 + (rm.g - 0.5) * 0.16;
float rmet = metalness;
// road dirt splashed on the lower beam
float rdirt = (1.0 - smoothstep(0.08, 0.42, rh)) * (0.45 + 0.55 * rm.b);
rc = mix(rc, vec3(0.1, 0.085, 0.065), rdirt * 0.75);
rr = mix(rr, 0.9, rdirt); rmet = mix(rmet, 0.1, rdirt);
// beam laps every 4 m with bolt heads
float jx = (fract(rs * 0.25 + 0.5) - 0.5) * 4.0;
float lap = rl_pulse(jx, 0.01, fwRl.x * 1.5);
float bolt = rl_pulse(jx - 0.06, 0.012, fwRl.x * 1.5) * rl_pulse(fract(rh / 0.155 + 0.5) - 0.5, 0.06, fwRl.y * 8.0);
rc *= 1.0 - 0.5 * max(lap, bolt * 0.8);
// impact scuffs: dark rubber smears with bright scratched steel
vec4 sh = rl_hash41(floor(rs / 8.0) * 1.7 + floor(rh * 0.0) + 23.0);
if (sh.x < 0.2) {
  float s0 = fract(rs / 8.0) * 8.0 - sh.y * 5.0;
  float hh = rh - (0.3 + 0.3 * sh.z);
  float sc = smoothstep(0.0, 0.3, s0) * (1.0 - smoothstep(1.2, 2.8 + sh.w * 2.0, s0)) * (1.0 - smoothstep(0.03, 0.09, abs(hh)));
  float scratch = sc * step(0.55, rd.r);
  rc = mix(rc, vec3(0.03), sc * 0.65);
  rc = mix(rc, vec3(0.9), scratch * 0.35);
  rr = mix(rr, 0.55, sc);
}
// Long brushed zinc streaks and bright lips above the shadow of each fold.
float zinc = texture2D(tMacro,vec2(rs*.32,rh*7.5)).r-.5;
float ridge = cos(40.54*rh);
rc *= 1.0 + .24*zinc + .075*ridge;
rr = clamp(rr + zinc*.12 - .09*max(0.,ridge),.18,.93);
diffuseColor.rgb *= rc;
`;

// ------------------------------------------------------------------ concrete (world-space projected)

const CONC_FRAG = /* glsl */`
vec3 an = abs(vCN);
vec2 cuv = an.y > 0.7 ? vCW.xz : (an.x > an.z ? vCW.zy : vCW.xy);
vec4 cd = texture2D(tDetail, cuv * 0.7);
vec4 cm8 = texture2D(tMacro, cuv * 0.125);
vec4 cm40 = texture2D(tMacro, cuv * 0.025 + 0.3);
vec3 cc = vec3(0.92) * mix(0.84, 1.1, cd.r) * (0.78 + 0.36 * cm8.r) * (0.84 + 0.26 * cm40.g);
// rain streaks down vertical faces + formwork lines
float vert = 1.0 - an.y;
float streak = texture2D(tMacro, vec2((an.x > an.z ? vCW.z : vCW.x) * 0.35, vCW.y * 0.02)).b;
cc *= 1.0 - vert * smoothstep(0.55, 0.85, streak) * 0.35;
float fl = rl_pulse(fract(vCW.y / 1.2 + 0.5) - 0.5, 0.004, fwidth(vCW.y / 1.2) * 1.5);
cc *= 1.0 - vert * fl * 0.25;
diffuseColor.rgb *= cc;
float cRough = clamp(0.86 + (cd.g - 0.5) * 0.12, 0.5, 1.0);
`;

// brushed-concrete scan (layer 3), projected on the dominant world axis
const CONC_FRAG_PHOTO = /* glsl */`
vec3 an = abs(vCN);
vec2 cuv = an.y > 0.7 ? vCW.xz : (an.x > an.z ? vCW.zy : vCW.xy);
float fC = uHardInfo[3].w;
vec3 cA, cN; vec4 cR;
rl_fetch(tHardAlb, tHardNrm, tHardArm, cuv * fC, 3.0, dFdx(cuv) * fC, dFdy(cuv) * fC, cA, cN, cR);
vec4 cm8 = texture2D(tMacro, cuv * 0.125);
vec4 cm40 = texture2D(tMacro, cuv * 0.025 + 0.3);
vec3 cc = cA / max(rl_lum(uHardInfo[3].rgb), 1e-3) * mix(0.7, 1.0, cR.r) * 0.92 * (0.8 + 0.32 * cm8.r) * (0.86 + 0.24 * cm40.g);
float vert = 1.0 - an.y;
float streak = texture2D(tMacro, vec2((an.x > an.z ? vCW.z : vCW.x) * 0.35, vCW.y * 0.02)).b;
cc *= 1.0 - vert * smoothstep(0.55, 0.85, streak) * 0.35;
float fl = rl_pulse(fract(vCW.y / 1.2 + 0.5) - 0.5, 0.004, fwidth(vCW.y / 1.2) * 1.5);
cc *= 1.0 - vert * fl * 0.25;
diffuseColor.rgb *= cc;
float cRough = clamp(cR.g + (cm8.g - 0.5) * 0.1, 0.45, 1.0);
`;

const CONC_NORMAL_PHOTO = /* glsl */`
{
  vec3 cT = an.y > 0.7 ? vec3(1.0, 0.0, 0.0) : (an.x > an.z ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0));
  vec3 cB = an.y > 0.7 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec3 nW = normalize(normalize(vCN) + (cT * cN.x + cB * cN.y) * 0.8);
  normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
}
`;

// ------------------------------------------------------------------ standing water + planar reflection (road only)

const PUDDLE_PARS = /* glsl */`
${waterGLSL}
uniform float uTime, uPuddle, uMirrorOn, uPuddleDebug, uCarLight;
uniform sampler2D uMirror;
uniform mat4 uMirrorMat;
uniform vec4 uCarPos;
varying vec3 vRlW;
`;

// after the asphalt: where water stands. Broad + fine macro noise in world space; the crown sheds water
// toward the edges, the rubbered wheel tracks squeeze it out
const ROAD_PUDDLE = /* glsl */`
float rlPud = 0.0;
if (uPuddle > 0.001) {
  vec2 pw = vRlW.xz;
  float basin = basinAt(pw, min(1.,at/max(hw,.5)), uWet);
  float grit = texture2D(tMacro, pw * .83).b - .5;
  rlPud = smoothstep(.73,1.57,basin + .42*grit - .16*rubAmt);
}
`;

// in a puddle the water is a near-perfect mirror over darker, soaked asphalt
const ROAD_PUDDLE_ROUGH = /* glsl */`
roughnessFactor = mix(roughnessFactor, 0.03, rlPud);
diffuseColor.rgb *= 1.0 - 0.3 * rlPud;`;

// before output: the mirrored scenery, strongest in the puddles and at grazing angles, faded with distance
// (one plane under the car only fits the road nearby) and at the capture's borders
const ROAD_MIRROR = /* glsl */`
{
  // the car is not in the capture: no sky in the water right under and around it, and in the wet its tail lights streak
  vec2 cd = vRlW.xz - uCarPos.xy;
  vec2 crel = vec2(dot(cd, vec2(-uCarPos.w, uCarPos.z)), dot(cd, uCarPos.zw));
  vec2 cl = abs(crel);
  float foot = 1.0 - smoothstep(0.0, 0.9, length(max(cl - vec2(0.95, 2.25), vec2(0.0))));
  vec3 rlRefl = vec3(0.0);
  if (uMirrorOn > 0.5 && uPuddle > 0.001) {
    vec4 rp = uMirrorMat * vec4(vRlW, 1.0);
    if (rp.w > 0.05) {
      vec2 proj = rp.xy / rp.w * 0.5 + 0.5;
      vec2 rip = texture2D(tMacro, vRlW.xz * 0.9).ba - 0.5;
      vec2 uvR = proj + (rip * 0.044 + vec2(0.0, 0.007 * (rlPud - 0.5))) * (1.0 - rlPud * 0.8);
      float nearWater = (1.-smoothstep(6.,21.,length(vViewPosition))) * uPuddle;
      vec2 waves = vec2(0.);
      if (nearWater > .001) {
        waves = nearWater * (dropWave(vRlW.xz*1.32,uTime*1.86)
                  + dropWave(vRlW.zx*1.87+.37,uTime*2.25).yx);
        uvR += waves * vec2(.019,.041) * (.34 + rlPud);
      }
      rlRefl = min(texture2D(uMirror, clamp(uvR, 0.003, 0.997)).rgb, vec3(4.0));
      rlRefl *= 1. + (.28 + .56*rlPud)*waves.y;
      vec2 ed = min(proj, 1.0 - proj);
      float fade = (1.0 - smoothstep(18.0, 52.0, length(vViewPosition))) * smoothstep(0.0, 0.05, min(ed.x, ed.y));
      float glancing = pow(1.0 - max(0.0, dot(normal, normalize(vViewPosition))), 2.0);
      float strength = uWet * fade * (0.075 * uPuddle + 0.41 * rlPud + 0.23 * glancing * uPuddle) * (1.0 - foot);
      outgoingLight = mix(outgoingLight, rlRefl, strength);
    }
  }
  float tail = exp(-abs(cl.x - 0.68) * 9.0 - abs(crel.y + 2.75) * 1.1);
  outgoingLight += vec3(0.09, 0.003, 0.0008) * tail * uWet * uCarLight * (0.35 + rlPud);
  if (uPuddleDebug > 0.5) outgoingLight = uPuddleDebug < 1.5 ? vec3(rlPud) : rlRefl;
}
`;

// ------------------------------------------------------------------ factory

// wet surface: a water film darkens the albedo and leaves a near-mirror top coat (the sky shows in it)
const WET_GLSL = `
roughnessFactor = mix(roughnessFactor, 0.06 + 0.22 * roughnessFactor, uWet);
diffuseColor.rgb *= 1.0 - 0.42 * uWet;`;

// the road's water film is uneven: thin and damp (broad sheen) on the crown and where the tyres squeeze the line
// dry, thick and mirror-like (tight sun glint) toward the edges and in the low spots of the macro noise
const ROAD_WET = `
float rlFilm = clamp(0.55 + 0.55 * (m32.g - 0.5) + 0.45 * (m8.b - 0.5) + 0.3 * smoothstep(0.4, 1.0, at / max(hw, 0.5)) - 0.35 * rub, 0.0, 1.0);
roughnessFactor = mix(roughnessFactor, mix(0.14 + 0.35 * roughnessFactor, 0.05 + 0.18 * roughnessFactor, rlFilm), uWet);
diffuseColor.rgb *= 1.0 - (0.3 + 0.18 * rlFilm) * uWet;`;

// track floodlights (lamps.ts): the nearest masts as downward floods through the material's own BRDF,
// so a wet road shows their highlights; skipped by day (uLampCol = 0)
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

function inject(mat: THREE.MeshStandardMaterial, key: string, U: SharedUniforms,
  edit: (s: { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform> }) => void, lamps = true) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, U);
    edit(shader);
    if (lamps) shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + LAMP_PARS)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + LAMP_LIGHT);
  };
  mat.customProgramCacheKey = () => 'redline-track-' + key;
}

export function createMaterials(tex: TrackTextures, trackLength: number, photos?: TrackPhotos): TrackMaterials {
  const decalRect: THREE.Vector4[] = [], decalUv: THREE.Vector4[] = [];
  for (let i = 0; i < MAX_DECALS; i++) { decalRect.push(new THREE.Vector4(0, -1e6, 0, 0)); decalUv.push(new THREE.Vector4()); }
  const hard = photos?.hard ?? null, soft = photos?.soft ?? null;
  const dummy = (hard && soft) ? null : dummyArray();
  const info = (set: PhotoLayerSet | null, n: number) => set ? set.info : Array.from({ length: n }, () => new THREE.Vector4(0.1, 0.1, 0.1, 0.5));
  const U: SharedUniforms = {
    uTime: { value: 0 },
    uWet: weatherUniforms.uWet,
    uPuddle: weatherUniforms.uPuddle,
    uMirror: weatherUniforms.uMirror,
    uMirrorMat: weatherUniforms.uMirrorMat,
    uMirrorOn: weatherUniforms.uMirrorOn,
    uPuddleDebug: weatherUniforms.uPuddleDebug,
    uCarPos: weatherUniforms.uCarPos,
    uCarLight: weatherUniforms.uCarLight,
    uLampPos: lampUniforms.uLampPos,
    uLampCol: lampUniforms.uLampCol,
    uLampDown: lampUniforms.uLampDown,
    uTrackLen: { value: trackLength },
    uSheen: { value: 0.9 },
    uGrassDist: { value: 120 },
    uDecalRect: { value: decalRect },
    uDecalUv: { value: decalUv },
    tDetail: { value: tex.detail },
    tMacro: { value: tex.macro },
    tMacroN: { value: tex.macroN },
    tGrass: { value: tex.grass },
    tGraffiti: { value: tex.graffiti },
    uGrass: { value: new THREE.Color(PALETTE.grass) },
    uGrassDry: { value: new THREE.Color(PALETTE.grassDry) },
    uDirt: { value: new THREE.Color(PALETTE.dirt) },
    uRock: { value: new THREE.Color(PALETTE.rock) },
    tHardAlb: { value: hard?.alb ?? dummy! },
    tHardNrm: { value: hard?.nrm ?? dummy! },
    tHardArm: { value: hard?.arm ?? dummy! },
    uHardInfo: { value: info(hard, 5) },
    uRoadFreqB: { value: photos?.hardFreqB ?? 0.4 },
    tSoftAlb: { value: soft?.alb ?? dummy! },
    tSoftNrm: { value: soft?.nrm ?? dummy! },
    tSoftArm: { value: soft?.arm ?? dummy! },
    uSoftInfo: { value: info(soft, 4) },
    uVergeFreqB: { value: photos?.softFreqB ?? 0.4 },
  };
  const H = hard ? '-photo' : '';
  // a tangent frame for the photo normal maps: geometry without tangents gets it from screen-space derivatives
  const tangentFrame = hard ? tex.detailN : null;

  // ---- road: normalMap enables the tangent frame (geometry carries tangents)
  const road = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, normalMap: tex.detailN });
  road.name = 'track-asphalt';
  inject(road, 'road' + H, U, (sh) => {
    Object.assign(sh.uniforms, roadLook);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + ROAD_VERT_PARS)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvRoad = uv; vTrack = aTrack; vTrack2 = aTrack2;')
      .replace('#include <common>', '#include <common>\nvarying vec3 vRlW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRlW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uWet; uniform float uAsphaltGain; uniform float uAsphaltSat;\n' + PUDDLE_PARS + ROAD_FRAG_PARS + (hard ? HARD_PARS + GLSL_PATCH_LAYER : ''))
      .replace('#include <map_fragment>', ROAD_PRE + (hard ? ROAD_BASE_PHOTO : ROAD_BASE_PROC) + ROAD_REST + ROAD_PUDDLE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rlRough;' + ROAD_WET + ROAD_PUDDLE_ROUGH)
      .replace('#include <normal_fragment_maps>', hard ? ROAD_NORMAL_PHOTO : ROAD_FRAG_NORMAL)
      .replace('#include <opaque_fragment>', ROAD_MIRROR + '#include <opaque_fragment>');
  });

  // ---- kerbs
  const kerb = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    normalMap: tangentFrame,
  });
  kerb.name = 'track-kerb';
  inject(kerb, 'kerb' + H, U, (sh) => {
    Object.assign(sh.uniforms, kerbColours);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vKerb;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvKerb = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uWet; uniform sampler2D tDetail; uniform sampler2D tMacro; varying vec2 vKerb; uniform vec3 uKerbA; uniform vec3 uKerbB;\n' +
        GLSL_COMMON + (hard ? HARD_PARS : ''))
      .replace('#include <map_fragment>', (hard ? KERB_TEX_PHOTO : KERB_TEX_PROC) + KERB_REST)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kRough;' + WET_GLSL);
    if (hard) sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_maps>', 'normal = normalize(tbn * normalize(vec3(kNxy * 0.6, 1.0)));');
  });

  // ---- verge grass / dirt
  const verge = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, normalMap: soft ? tex.detailN : null });
  verge.name = 'track-verge';
  inject(verge, 'verge' + (soft ? '-photo' : ''), U, (sh) => {
    sh.uniforms.uGrassTint = roadLook.uGrassTint;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aVerge; varying vec2 vVerge; varying vec4 vVergeA;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvVerge = uv; vVergeA = aVerge;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tDetail; uniform sampler2D tMacro; uniform sampler2D tGrass;\n' +
        'uniform vec3 uGrass; uniform vec3 uGrassDry; uniform vec3 uGrassTint; uniform vec3 uDirt; uniform vec3 uRock;\nvarying vec2 vVerge; varying vec4 vVergeA;\n' +
        GLSL_COMMON + (soft ? SOFT_PARS : ''))
      .replace('#include <map_fragment>', soft ? VERGE_FRAG_PHOTO : VERGE_FRAG)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRough;');
    if (soft) sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_maps>', 'normal = normalize(tbn * normalize(vec3(vNxy * 0.9, 1.0)));');
  });

  // ---- galvanized armco rails (double-sided thin sheet)
  const rail = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.4, metalness: 0.72, side: THREE.DoubleSide, normalMap: tangentFrame,
  });
  rail.name = 'track-armco';
  inject(rail, 'rail' + H, U, (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRail;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvRail = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tDetail; uniform sampler2D tMacro; varying vec2 vRail;\n' +
        GLSL_COMMON + (hard ? HARD_PARS : ''))
      .replace('#include <map_fragment>', (hard ? RAIL_TEX_PHOTO : RAIL_TEX_PROC) + RAIL_REST)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rr, 0.2, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rmet;');
    if (hard) sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_maps>', 'normal = normalize(tbn * normalize(vec3(rNxy * 0.5, 1.0)));');
  });

  const post = new THREE.MeshStandardMaterial({ color: 0x8e9398, roughness: 0.5, metalness: 0.65 });
  post.name = 'track-armco-post';
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa0a5, roughness: 0.42, metalness: 0.7 });
  metal.name = 'track-metal';

  // ---- concrete: parapets, bridges, abutments, gantry footings
  const concrete = new THREE.MeshStandardMaterial({ color: 0x9c9890, roughness: 0.88, metalness: 0 });
  concrete.name = 'track-concrete';
  inject(concrete, 'concrete' + H, U, (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCW; varying vec3 vCN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvCW = (modelMatrix * vec4(transformed, 1.0)).xyz; vCN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tDetail; uniform sampler2D tMacro; varying vec3 vCW; varying vec3 vCN;\n' +
        GLSL_COMMON + (hard ? HARD_PARS : ''))
      .replace('#include <map_fragment>', hard ? CONC_FRAG_PHOTO : CONC_FRAG)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cRough;');
    if (hard) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', CONC_NORMAL_PHOTO);
  });

  const structure = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0, vertexColors: true });
  structure.name = 'track-structure';
  // sign faces sit a few mm in front of their backing boards: polygon offset keeps them on top at range
  const signs = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.42, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
  });
  signs.name = 'track-signs';

  const fence = new THREE.MeshStandardMaterial({
    color: 0x8d9296, map: tex.chainLink, roughness: 0.55, metalness: 0.35,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: 0.02,
  });
  fence.name = 'track-catch-fence';

  // ---- grass tufts / wildflowers (instanced crossed cards)
  const grass = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: tex.grassAtlas, roughness: 0.85, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide,
  });
  grass.name = 'track-grass';
  inject(grass, 'grass', U, (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aGrass; uniform float uTime; uniform float uGrassDist; varying float vGTint; varying float vGH;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv = (vec2(mod(aGrass.x, 4.0), 1.0 - floor(aGrass.x / 4.0)) + uv) * vec2(0.25, 0.5);
#endif
  vGTint = aGrass.y; vGH = uv.y;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec3 gBase = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
#else
  vec3 gBase = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
#endif
  float gDist = distance(gBase, cameraPosition);
  float gScale = 1.0 - smoothstep(uGrassDist * 0.72, uGrassDist, gDist);
  float sway = sin(uTime * 1.9 + aGrass.z + gBase.x * 0.21 + gBase.z * 0.17) * 0.6 + sin(uTime * 3.7 + aGrass.z * 1.7) * 0.25;
  float bend = uv.y * uv.y;
  transformed.x += sway * bend * 0.11;
  transformed.z += sway * bend * 0.05;
  transformed *= gScale;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uGrass; uniform vec3 uGrassDry; varying float vGTint; varying float vGH;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec3 tc = diffuseColor.rgb;
  float greenness = smoothstep(0.0, 0.04, tc.g - max(tc.r, tc.b));
  float lum = dot(tc, vec3(0.3, 0.59, 0.11));
  vec3 tint = mix(uGrass, uGrassDry, vGTint);
  diffuseColor.rgb = mix(tc, tint * (lum / 0.13), greenness);
  diffuseColor.rgb *= 0.43 + 0.82 * vGH;
#ifdef USE_MAP
  vec2 gdx = dFdx(vMapUv * vec2(1024.0, 512.0)), gdy = dFdy(vMapUv * vec2(1024.0, 512.0));
  float glod = max(0.0, 0.5 * log2(max(dot(gdx, gdx), dot(gdy, gdy))));
  diffuseColor.a *= 1.0 + glod * 0.3;
#endif
}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(vNormal);');
  }, false);

  const all = [road, kerb, verge, rail, post, metal, concrete, structure, signs, fence, grass];
  return { uniforms: U, road, kerb, verge, rail, post, metal, concrete, structure, signs, fence, grass, all };
}
