import * as THREE from 'three';
import { KERB_WIDTH } from '../TrackData';
import { RINGS, type Chunk, type TrackModel } from './model';
import { paintDrawn, type PaintMap } from './paintmap';

/**
 * Ground paint from the circuit's paint map (paintmap.ts): ONE overlay per chunk and side from the asphalt edge
 * (or the kerb's outer edge) to the barrier, drawing per fragment what the aerial photo shows there: asphalt
 * run-off, green / red / yellow / white paint, gravel. Grass, shade and unknown texels are discarded so the mown
 * verge underneath shows. Replaces the cross-section's paved / gravel overlays (runoff.ts) on such circuits.
 *
 * Vertices sit on the verge mesh's own ring heights (as runoff.ts), with a column at every verge ring inside the
 * band, so the overlay follows the verge exactly; each row is trimmed to where the map has something to draw.
 */

const LIFT = 0.008;

/** R8 texture of the (cleaned) class map, sampled with texelFetch (no filtering, no colour management) */
export function createPaintTexture(map: PaintMap): THREE.DataTexture {
  const tex = new THREE.DataTexture(map.data, map.width, map.height, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.unpackAlignment = 1;
  tex.colorSpace = THREE.NoColorSpace;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/** shader uniforms describing the map layout */
export function paintUniforms(map: PaintMap, tex: THREE.Texture) {
  const M = map.meta;
  return {
    tPaint: { value: tex },
    uPaintInfo: { value: new THREE.Vector4(1 / M.ds, 1 / M.de, M.E, M.cols) },
    uPaintInfo2: { value: new THREE.Vector4(M.rows, M.segCols, 0, 0) },
  };
}

/**
 * e range [a, b] beyond the asphalt edge where the map draws something within +-step of sample k on one side,
 * searched inside [e0, e1]; null if nothing
 */
function paintExtent(model: TrackModel, k: number, side: number, e0: number, e1: number): [number, number] | null {
  const T = model.track, P = T.paint!, M = P.meta;
  const s = model.sAt(k);
  const c0 = Math.floor(T.wrap(s - model.step) / M.ds), nc = Math.ceil(2 * model.step / M.ds) + 1;
  let lo = Infinity, hi = -Infinity;
  for (let q = 0; q <= nc; q++) {
    const sc = (c0 + q + 0.5) * M.ds;
    const hw = T.halfWidth(sc);
    const r0 = Math.round((side * (hw + (side > 0 ? e0 : e1)) + M.E) / M.de);
    const r1 = Math.round((side * (hw + (side > 0 ? e1 : e0)) + M.E) / M.de);
    for (let r = Math.max(0, r0); r <= Math.min(M.rows - 1, r1); r++) {
      const i = P.index(c0 + q, r);
      if (i < 0 || !paintDrawn(P.data[i])) continue;
      const e = Math.abs(r * M.de - M.E) - hw;
      if (e < lo) lo = e;
      if (e > hi) hi = e;
    }
  }
  return hi >= lo ? [lo, hi] : null;
}

/** paint overlay for one chunk, both sides; null where the map draws nothing. aRun = (s, t, wear, 0) */
export function buildPaintGeometry(model: TrackModel, c: Chunk, normals: Float32Array): THREE.BufferGeometry | null {
  const T = model.track;
  if (!T.paint) return null;
  const NC = 6;
  const rows = c.i1 - c.i0 + 1;
  const N = rows * 2 * NC;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), aR = new Float32Array(N * 4);
  const active = new Uint8Array(rows * 2);
  const cols = new Float32Array(NC);
  const _c = new THREE.Vector3(), _r = new THREE.Vector3(), _n = new THREE.Vector3();
  let any = false;
  for (let r = 0; r < rows; r++) {
    const k = c.i0 + r, m = k % model.n, s = model.sAt(k);
    const hw = T.halfWidth(s);
    for (let si = 0; si < 2; si++) {
      const side = si === 0 ? -1 : 1;
      const eB = T.vergeAtK(m, side);
      const base0 = model.ringIndex(m, side, 0);
      let e0 = T.kerbAtK(m, side) ? KERB_WIDTH : 0, e1 = eB - 0.05;
      let ok = e1 - e0 > 0.2 && T.apronAtK(m, side) <= 0 && !model.concreteK(m, side);
      const ext = ok ? paintExtent(model, k, side, e0, e1) : null;
      if (ext) { e0 = Math.max(e0, ext[0] - 0.5); e1 = Math.min(e1, ext[1] + 0.5); ok = e1 - e0 > 0.05; } else ok = false;
      active[r * 2 + si] = ok ? 1 : 0;
      if (!ok) { e0 = e1 = Math.max(model.ringE[base0], 0); }
      cols[0] = e0; cols[NC - 1] = e1;
      for (let j = 1; j <= 4; j++) cols[j] = Math.min(e1, Math.max(e0, model.ringE[base0 + j]));
      const wear = model.wear(m, side);
      T.centerAt(s, _c); T.rightAt(s, _r);
      for (let q = 0; q < NC; q++) {
        const e = cols[q];
        const o = (r * 2 + si) * NC + q;
        const t = side * (hw + e);
        let j = 0;
        while (j < RINGS - 3 && model.ringE[base0 + j + 1] < e) j++;
        const ea = model.ringE[base0 + j], eb = model.ringE[base0 + j + 1];
        const f = Math.min(1, Math.max(0, (e - ea) / Math.max(1e-4, eb - ea)));
        const ya = model.ringY[base0 + j], yb = model.ringY[base0 + j + 1];
        // the lift ramps in from the asphalt edge so the overlay meets the road without a step
        const lift = LIFT * Math.min(1, 0.25 + e / 0.4);
        pos[o * 3] = _c.x + _r.x * t; pos[o * 3 + 1] = ya + (yb - ya) * f + lift; pos[o * 3 + 2] = _c.z + _r.z * t;
        const na = (base0 + j) * 3, nb = (base0 + j + 1) * 3;
        _n.set(normals[na] + (normals[nb] - normals[na]) * f, normals[na + 1] + (normals[nb + 1] - normals[na + 1]) * f,
          normals[na + 2] + (normals[nb + 2] - normals[na + 2]) * f).normalize();
        nor[o * 3] = _n.x; nor[o * 3 + 1] = _n.y; nor[o * 3 + 2] = _n.z;
        uv[o * 2] = e; uv[o * 2 + 1] = s - c.sOff;
        aR[o * 4] = s; aR[o * 4 + 1] = t; aR[o * 4 + 2] = wear; aR[o * 4 + 3] = 0;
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
        if (uv[b * 2] - uv[a * 2] < 1e-4 && uv[cc * 2] - uv[d * 2] < 1e-4) continue;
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

// ------------------------------------------------------------------ shader

/** uniforms + class lookup; pt_weights returns sharpened, normalised class weights at track (s, t) */
export const PAINT_PARS = /* glsl */`
uniform sampler2D tPaint; uniform vec4 uPaintInfo; uniform vec4 uPaintInfo2;
uniform vec3 uPaintG; uniform vec3 uPaintR; uniform vec3 uPaintY; uniform vec3 uPaintW; uniform vec3 uGravel;
float pt_class(vec2 cr) {
  float cols = uPaintInfo.w, rows = uPaintInfo2.x, segC = uPaintInfo2.y;
  float col = mod(cr.x, cols);
  float row = clamp(cr.y, 0.0, rows - 1.0);
  float seg = floor(col / segC);
  return floor(texelFetch(tPaint, ivec2(int(col - seg * segC), int(seg * rows + row)), 0).r * 255.0 + 0.5);
}
// a: asphalt, gravel, green, red; b: yellow, white, none (grass / shade / unknown)
void pt_add(float c, float wt, inout vec4 a, inout vec4 b) {
  a += wt * vec4(equal(vec4(c), vec4(1.0, 3.0, 4.0, 5.0)));
  b += wt * vec4(equal(vec4(c), vec4(6.0, 7.0, -1.0, -1.0)));
}
`;

export const PAINT_FRAG = (photo: boolean) => /* glsl */`
float e = vRun.x, sl = vRun.y;
float sA = vRunA.x, tA = vRunA.y, wear = vRunA.z;
vec2 gX = dFdx(vRun), gY = dFdy(vRun);
vec4 m64 = texture2D(tMacro, vec2(e + 11.0, sl) * 0.015625);
vec4 m8 = texture2D(tMacro, vec2(e * 0.125 + 0.53, sl * 0.125));
vec4 m2 = texture2D(tMacro, vec2(e * 0.5 + 0.17, sl * 0.5));
float tyreM = texture2D(tMacro, vec2(e * 0.9 + 0.4, sl * 0.035)).g;
float trailM = texture2D(tMacro, vec2(e * 0.35 + 0.8, sl * 0.02)).b;
vec2 fwp = fwidth(vRun);
// (everything with implicit derivatives above: the discard below makes the flow non-uniform)
// ---- class weights: bilinear indicator of each class over the 2x2 texels around the point, then sharpened to
// about a pixel, so the boundaries follow smooth contours instead of 0.5 x 0.25 m steps
vec2 tc = vec2(sA * uPaintInfo.x - 0.5, (tA + uPaintInfo.z) * uPaintInfo.y);
vec2 tcw = fwidth(tc);
tc += (vec2(m2.r, m8.g) - 0.5) * vec2(0.5, 0.3);
vec2 fl = floor(tc), fr = tc - fl;
vec4 wa = vec4(0.0), wb = vec4(0.0);
pt_add(pt_class(fl), (1.0 - fr.x) * (1.0 - fr.y), wa, wb);
pt_add(pt_class(fl + vec2(1.0, 0.0)), fr.x * (1.0 - fr.y), wa, wb);
pt_add(pt_class(fl + vec2(0.0, 1.0)), (1.0 - fr.x) * fr.y, wa, wb);
pt_add(pt_class(fl + vec2(1.0, 1.0)), fr.x * fr.y, wa, wb);
wb.z = max(0.0, 1.0 - dot(wa, vec4(1.0)) - wb.x - wb.y);
float pw = clamp(1.6 / max(max(tcw.x, tcw.y), 1e-3), 1.5, 14.0);
wa = pow(wa, vec4(pw)); wb.xyz = pow(wb.xyz, vec3(pw)); wb.w = 0.0;
float wsum = dot(wa, vec4(1.0)) + wb.x + wb.y + wb.z;
wa /= wsum; wb /= wsum;
if (wb.z > 0.5) discard;
float drawn = 1.0 - wb.z;
wa /= drawn; wb.xy /= drawn;
float wAsp = wa.x, wGrav = wa.y, wG = wa.z, wR = wa.w, wY = wb.x, wW = wb.y;
float paintCover = wG + wR + wY + wW;
// ---- asphalt base (run-off: a touch lighter and less rubbered than the racing surface)
vec3 col = vec3(0.0); float rough = 0.9; vec2 nxy = vec2(0.0);
if (wGrav < 0.999) {
${photo ? `
  float fA = uHardInfo[1].w;
  vec3 aA, nA; vec4 rA;
  ro_fetchH(vRun * fA + vec2(0.31, 0.77), 1.0, gX * fA, gY * fA, aA, nA, rA);
  vec3 rel = aA / max(vec3(ro_lum(uHardInfo[1].rgb)), vec3(1e-3));
  vec3 aC = mix(vec3(ro_lum(rel)), rel, 0.3) * 0.12 * mix(1.0, rA.r, 0.5);
  float aRough = clamp(rA.g, 0.6, 1.0);
  vec2 aN = nA.xy;
` : `
  vec4 dd = texture2D(tDetail, vRun);
  vec3 aC = vec3(0.12) * mix(0.72, 1.28, dd.r);
  float aRough = 0.86;
  vec2 aN = vec2(0.0);
`}
  aC *= (0.88 + 0.24 * m64.r) * (0.95 + 0.1 * m8.g);
  // paint: worn where cars run over it (aggregate showing through), a little colour drift
  vec3 paintC = (uPaintG * wG + uPaintR * wR + uPaintY * wY + uPaintW * wW) / max(paintCover, 1e-3);
  float scuff = smoothstep(0.5, 0.85, m8.r * 0.6 + m2.b * 0.4);
  float cover = min(paintCover, 1.0) * (1.0 - 0.4 * scuff) * (0.84 + 0.16 * m2.r);
  aC = mix(aC, paintC * (0.86 + 0.14 * m2.g), cover / max(1.0 - wGrav, 1e-3));
  // tyre marks close to the edge where cars run wide
  float tyre = smoothstep(0.62, 0.9, tyreM) * (0.35 + 0.65 * wear) * (1.0 - smoothstep(2.0, 9.0, e));
  aC = mix(aC, vec3(0.035, 0.034, 0.033), tyre * 0.5);
  float pc = cover / max(1.0 - wGrav, 1e-3);
  aRough = mix(aRough, 0.74, pc);
  aN *= 1.0 - 0.65 * pc;
  col = aC * (1.0 - wGrav); rough = aRough; nxy = aN * (1.0 - wGrav);
}
// ---- gravel trap: pale crushed stone, two scales of stones, mottled bed
if (wGrav > 0.001) {
${photo ? `
  float fG = uSoftInfo[2].w * 1.6, fG2 = fG * 2.7;
  vec3 ga, gn, ga2, gn2; vec4 gr, gr2;
  ro_fetchS(vRun * fG + vec2(0.7, 0.3), 2.0, gX * fG, gY * fG, ga, gn, gr);
  ro_fetchS(vec2(sl, -e) * fG2 + vec2(0.17, 0.59), 2.0, vec2(gX.y, -gX.x) * fG2, vec2(gY.y, -gY.x) * fG2, ga2, gn2, gr2);
  vec3 grel = (ga + ga2) * 0.5 / max(uSoftInfo[2].rgb, vec3(1e-3));
  float grl = max(0.0, 1.0 + (ro_lum(grel) - 1.0) * 2.2);
  vec3 gC = uGravel * 0.8 * mix(vec3(grl), grel * grl / max(ro_lum(grel), 1e-3), 0.25) * mix(1.0, gr.r * gr2.r, 0.7);
  vec2 gN = (gn.xy + gn2.xy) * 0.9;
` : `
  vec4 gd = texture2D(tDetail, vRun * 2.0);
  vec4 gd2 = texture2D(tDetail, vec2(sl, e) * 5.3);
  vec3 gC = uGravel * 0.8 * mix(0.5, 1.35, gd.r * 0.5 + gd2.r * 0.5);
  vec2 gN = vec2(0.0);
`}
  float px = max(fwp.x, fwp.y);
  vec2 cA = ro_cell(vRun * 26.0), cB = ro_cell(vRun * 9.0 + 3.1);
  float stA = mix(0.66, 1.28, cA.y * cA.y) * mix(0.72, 1.0, smoothstep(0.0, 0.2, cA.x));
  float stB = mix(0.8, 1.15, cB.y) * mix(0.7, 1.0, smoothstep(0.0, 0.12, cB.x));
  gC *= mix(0.93, stA, 1.0 - smoothstep(0.012, 0.05, px)) * mix(0.97, stB, 1.0 - smoothstep(0.04, 0.14, px));
  gC *= (0.82 + 0.3 * m64.r) * (0.88 + 0.22 * m8.g);
  gC = mix(gC, gC * vec3(0.86, 0.88, 0.92), smoothstep(0.45, 0.75, m8.b) * 0.6);
  float trail = smoothstep(0.6, 0.85, trailM) * (0.4 + 0.6 * wear);
  gC *= 1.0 - 0.22 * trail;
  col += gC * wGrav;
  rough = mix(rough, 0.95, wGrav);
  nxy += gN * (1.0 - 0.4 * trail) * wGrav;
}
diffuseColor.rgb *= col;
float roRough = rough;
float roWetDark = mix(0.42 - 0.12 * min(paintCover, 1.0), 0.36, wGrav);
`;
