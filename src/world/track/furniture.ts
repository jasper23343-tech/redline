import * as THREE from 'three';
import type { TrackModel } from './model';
import type { PartsRegistry } from './parts';
import { buildSignAtlas, fitText, GRAFFITI_COLS, GRAFFITI_ROWS, type AtlasRect, type GraffitiSpec, type SignItem } from './textures';
import { col } from './util';
import { MAX_DECALS } from './materials';
import { circuitOf } from '../circuits';

const UP = new THREE.Vector3(0, 1, 0);
const _c = new THREE.Vector3(), _r = new THREE.Vector3();

// ------------------------------------------------------------------ fan graffiti on the asphalt

interface GraffitiPlace extends GraffitiSpec { section: string; frac: number; lane: number }

export const GRAFFITI: GraffitiPlace[] = [
  { section: 'Brünnchen', frac: 0.35, lane: 0, text: 'GRÜNE HÖLLE', color: '#f2efe6', outline: '#1a1a1a' },
  { section: 'Pflanzgarten', frac: 0.15, lane: -1, text: 'VOLLGAS', color: '#ffd02e' },
  { section: 'Hohe Acht', frac: 0.55, lane: 1, text: 'RING', color: '#ff4f45', heart: true },
  { section: 'Adenauer Forst', frac: 0.05, lane: 0, text: 'EIFEL', color: '#86d4ff' },
  { section: 'Döttinger Höhe', frac: 0.5, lane: -1, text: 'FLAT OUT', color: '#f2efe6' },
  { section: 'Kesselchen', frac: 0.6, lane: 1, text: 'GO GO GO', color: '#b8ff4f' },
  { section: 'Schwedenkreuz', frac: 0.3, lane: 0, text: '24H', color: '#ff9a2e', outline: '#141414' },
  { section: 'Klostertal', frac: 0.5, lane: -1, text: 'NO LIFT', color: '#ff5fb8' },
];

/** pick a straight, bridge-free spot in each named section; returns shader decal rects + atlas uvs */
export function placeGraffiti(model: TrackModel): { rect: THREE.Vector4; uv: THREE.Vector4 }[] {
  const T = model.track;
  const out: { rect: THREE.Vector4; uv: THREE.Vector4 }[] = [];
  GRAFFITI.slice(0, Math.min(MAX_DECALS, GRAFFITI_COLS * GRAFFITI_ROWS)).forEach((g, i) => {
    const sec = T.sections.find((q) => q.name === g.section);
    if (!sec) return;
    const len = T.wrap(sec.s1 - sec.s0);
    const target = sec.s0 + g.frac * len;
    let best = target, bestScore = 1e9;
    for (let d = -60; d <= 60; d += 2) {
      const s = T.wrap(target + d);
      let bad = false;
      for (let q = -4; q <= 14; q += 2) if (T.isBridge(s + q)) bad = true;
      if (bad) continue;
      const score = Math.abs(T.curvature(s)) * 1000 + Math.abs(d) * 0.01;
      if (score < bestScore) { bestScore = score; best = s; }
    }
    const hw = T.halfWidth(best);
    const tc = g.lane * hw * 0.42;
    const w = Math.max(2.2, Math.min(4.8, 2 * (hw - 0.55 - Math.abs(tc))));
    const L = w * 1.3;
    const colI = i % GRAFFITI_COLS, row = Math.floor(i / GRAFFITI_COLS);
    const inset = 4 / 512;
    out.push({
      rect: new THREE.Vector4(tc, T.wrap(best), 1 / w, 1 / L),
      uv: new THREE.Vector4(colI / GRAFFITI_COLS + inset, 1 - (row + 1) / GRAFFITI_ROWS + inset * 0.5,
        1 / GRAFFITI_COLS - inset * 2, 1 / GRAFFITI_ROWS - inset),
    });
  });
  return out;
}

// ------------------------------------------------------------------ sign atlas content

const FONT_NARROW = "'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', Arial, sans-serif";

function boardItems(model: TrackModel, marshalCount: number): SignItem[] {
  const T = model.track;
  const C = circuitOf(T.name);
  const items: SignItem[] = [];
  T.sections.forEach((sec, i) => items.push({
    key: 'name:' + i, w: 512, h: 96,
    draw: (g, w, h) => {
      g.fillStyle = '#f1f0ea'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#17191b'; g.lineWidth = 6; g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#2f7d32'; g.fillRect(14, 14, 10, h - 28);
      g.fillStyle = '#121416';
      fitText(g, sec.name.toUpperCase(), w / 2 + 8, h / 2 + 2, w - 64, 58, 800, FONT_NARROW);
    },
  }));
  const km = Math.floor(model.length / 1000);
  for (let k = 1; k <= km; k++) items.push({
    key: 'km:' + k, w: 128, h: 128,
    draw: (g, w, h) => {
      g.fillStyle = '#f4f3ee'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#141618'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#141618';
      fitText(g, String(k), w / 2, h / 2 - 8, w - 24, 76, 800, FONT_NARROW);
      fitText(g, 'km', w / 2, h - 22, w - 40, 22, 700, FONT_NARROW);
    },
  });
  for (const d of [100, 200, 300]) items.push({
    key: 'brake:' + d, w: 192, h: 128,
    draw: (g, w, h) => {
      g.fillStyle = '#f4f3ee'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#c3161c'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#121416';
      fitText(g, String(d), w / 2, h / 2 + 2, w - 44, 84, 800, FONT_NARROW);
    },
  });
  for (let i = 1; i <= marshalCount; i++) items.push({
    key: 'post:' + i, w: 128, h: 96,
    draw: (g, w, h) => {
      g.fillStyle = '#f2c414'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#151515'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#151515';
      fitText(g, C.marshal, w / 2, 20, w - 24, 16, 700, FONT_NARROW);
      fitText(g, String(i), w / 2, h / 2 + 12, w - 24, 56, 800, FONT_NARROW);
    },
  });
  items.push({
    key: 'gantry:front', w: 1024, h: 128,
    draw: (g, w, h) => {
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, '#1b2024'); grd.addColorStop(1, '#0f1215');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3aa64a'; g.fillRect(0, h - 12, w, 6);
      g.fillStyle = '#f3f3ef';
      fitText(g, C.gantry[0], w / 2, h / 2 - 4, w - 80, 74, 800, FONT_NARROW);
    },
  });
  items.push({
    key: 'gantry:back', w: 1024, h: 128,
    draw: (g, w, h) => {
      g.fillStyle = '#14181b'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3aa64a'; g.fillRect(0, 6, w, 6);
      g.fillStyle = '#f3f3ef';
      fitText(g, C.gantry[1], w / 2, h / 2 + 4, w - 120, 78, 800, FONT_NARROW);
    },
  });
  items.push({
    key: 'checker', w: 256, h: 32,
    draw: (g, w, h) => {
      for (let x = 0; x < w / 16; x++) for (let y = 0; y < h / 16; y++) {
        g.fillStyle = (x + y) % 2 ? '#111' : '#f2f2f2'; g.fillRect(x * 16, y * 16, 16, 16);
      }
    },
  });
  return items;
}

// ------------------------------------------------------------------ placement helpers

interface Ctx { model: TrackModel; parts: PartsRegistry; rects: Map<string, AtlasRect> }

/** first s at or after s0 that is not on a circuit bridge (signs stand on the verge) */
function offBridge(model: TrackModel, s0: number): number {
  let s = s0;
  for (let i = 0; i < 40 && (model.track.isBridge(s) || model.track.isBridge(s + 3)); i++) s += 4;
  return model.track.wrap(s);
}

/** frame at s: centre, horizontal right, forward */
function frame(model: TrackModel, s: number) {
  const T = model.track;
  T.centerAt(s, _c); T.rightAt(s, _r);
  return { c: _c.clone(), r: _r.clone(), f: new THREE.Vector3(_r.z, 0, -_r.x) };
}

/**
 * A board facing approaching traffic, turned `yawDeg` toward the road, standing `beyond` m behind the armco.
 */
function board(cx: Ctx, s: number, side: number, beyond: number, w: number, h: number, bottom: number,
  key: string, yawDeg: number, posts: 1 | 2, backHex = 0x5d6266) {
  const { model, parts, rects } = cx;
  const rect = rects.get(key);
  if (!rect) return;
  const fr = frame(model, s);
  const t = side * (model.vergeBarrier(s, side) + beyond);
  const ground = model.groundHeight(s, t);
  const base = fr.c.clone().addScaledVector(fr.r, t); base.y = ground;
  const yaw = THREE.MathUtils.degToRad(yawDeg);
  const n = fr.f.clone().multiplyScalar(-Math.cos(yaw)).addScaledVector(fr.r, -side * Math.sin(yaw)).normalize();
  const u = new THREE.Vector3().crossVectors(UP, n).normalize();
  const center = base.clone().addScaledVector(UP, bottom + h / 2);
  const p = parts.get(model.chunkIndexOf(s));
  p.signs.face(center.clone().addScaledVector(n, 0.026), u, UP, w / 2, h / 2, undefined, [rect.u0, rect.v0, rect.u1, rect.v1]);
  p.structure.box(center, u, UP, w / 2 + 0.02, h / 2 + 0.02, 0.02, col(backHex));
  const postX = posts === 1 ? [0] : [-(w / 2 - 0.18), w / 2 - 0.18];
  for (const px of postX) {
    const a = base.clone().addScaledVector(u, px).addScaledVector(n, -0.06); a.y = ground - 0.3;
    const b = a.clone(); b.y = center.y + h / 2 - 0.02;
    p.metal.tube(a, b, 0.035, 6);
  }
}

// ------------------------------------------------------------------ builders

export function buildFurniture(renderer: THREE.WebGLRenderer, model: TrackModel, parts: PartsRegistry): THREE.Texture {
  const T = model.track;
  const MARSHAL_STEP = 700;
  const marshalCount = Math.floor((model.length - 350) / MARSHAL_STEP) + 1;
  const { tex, rects } = buildSignAtlas(renderer, boardItems(model, marshalCount));
  const cx: Ctx = { model, parts, rects };

  // corner name boards at each section start (right-hand side)
  T.sections.forEach((sec, i) => {
    const len = T.wrap(sec.s1 - sec.s0);
    const s = offBridge(model, sec.s0 + Math.min(14, len * 0.25));
    board(cx, s, 1, 1.1, 2.5, 0.47, 1.05, 'name:' + i, 28, 2);
  });

  // kilometre boards
  for (let k = 1; k * 1000 < model.length; k++) {
    board(cx, offBridge(model, k * 1000), 1, 0.7, 0.52, 0.52, 1.1, 'km:' + k, 20, 1);
  }

  // brake boards before the slowest corners, on the outside
  for (const sc of model.slowCorners) {
    for (const d of [300, 200, 100]) {
      const s = T.wrap(sc.turnIn - d);
      if (T.isBridge(s)) continue;
      board(cx, s, -sc.dir, 0.6, 0.9, 0.6, 0.95, 'brake:' + d, 14, 2);
    }
  }

  // marshal posts: hut, number board, flag
  for (let i = 0; i < marshalCount; i++) {
    const s = offBridge(model, 350 + i * MARSHAL_STEP);
    const side = i % 2 === 0 ? 1 : -1;
    marshalPost(cx, s, side, i + 1);
  }

  startGantry(cx);
  return tex;
}

function marshalPost(cx: Ctx, s: number, side: number, num: number) {
  const { model, parts, rects } = cx;
  const fr = frame(model, s);
  const t = side * (model.vergeBarrier(s, side) + 2.6);
  const ground = model.groundHeight(s, t);
  const out = fr.r.clone().multiplyScalar(side);
  const base = fr.c.clone().addScaledVector(fr.r, t); base.y = ground;
  const p = parts.get(model.chunkIndexOf(s));
  const wall = col(0xd8d4c8), roof = col(0x34383b), dark = col(0x1e2124), orange = col(0xe4572e);
  // ax = forward, ay = up => az = forward x up = right; box is symmetric so the sign of az does not matter
  const hutC = base.clone().addScaledVector(UP, 1.05);
  p.structure.box(hutC.clone().addScaledVector(UP, -0.25), fr.f, UP, 1.0, 1.35, 0.75, wall);
  p.structure.box(base.clone().addScaledVector(UP, 2.17), fr.f, UP, 1.2, 0.07, 0.95, roof, false);
  // window band + orange stripe facing the track
  const face = base.clone().addScaledVector(out, -0.755);
  p.structure.face(face.clone().addScaledVector(UP, 1.65), fr.f.clone().multiplyScalar(-side), UP, 0.8, 0.28, dark);
  p.structure.face(face.clone().addScaledVector(UP, 0.35), fr.f.clone().multiplyScalar(-side), UP, 1.0, 0.07, orange);
  // number board on the track-facing wall
  const rect = rects.get('post:' + num);
  if (rect) {
    const n = out.clone().negate();
    const u = new THREE.Vector3().crossVectors(UP, n).normalize();
    p.signs.face(face.clone().addScaledVector(UP, 0.95).addScaledVector(n, 0.01), u, UP, 0.38, 0.28, undefined, [rect.u0, rect.v0, rect.u1, rect.v1]);
  }
  // flag pole at the corner facing approaching cars, yellow flag
  const poleB = base.clone().addScaledVector(fr.f, -1.25).addScaledVector(out, -0.6); poleB.y = ground - 0.3;
  const poleT = poleB.clone(); poleT.y = ground + 3.3;
  p.metal.tube(poleB, poleT, 0.03, 6);
  const yel = col(0xf1c40f);
  const f0 = poleT.clone().addScaledVector(UP, -0.3);
  const dir1 = fr.f.clone().multiplyScalar(-0.62).addScaledVector(out, 0.2).normalize();
  const dir2 = fr.f.clone().multiplyScalar(-0.85).addScaledVector(out, -0.25).normalize();
  const c1 = f0.clone().addScaledVector(dir1, 0.2);
  const c2 = f0.clone().addScaledVector(dir1, 0.4).addScaledVector(dir2, 0.2);
  // two folded panels, each with a front and a back face
  for (const sgn of [1, -1]) {
    p.structure.face(c1, dir1.clone().multiplyScalar(sgn), UP, 0.2, 0.26, yel);
    p.structure.face(c2, dir2.clone().multiplyScalar(sgn), UP, 0.2, 0.26, yel);
  }
}

function startGantry(cx: Ctx) {
  const { model, parts, rects } = cx;
  const T = model.track;
  const s = 0;
  const fr = frame(model, s);
  // At T13 the gantry lands on the pit divider, clear of the clubhouse.
  const offOf = (side: number) => T.pit && T.clubOpening(s,side)
    ? T.halfWidth(s)+(T.pit.wall[0]+T.pit.wall[1])*.5
    : model.vergeBarrier(s, side) + 0.9;
  const yRoad = T.surfaceHeight(s, 0);
  const p = parts.get(0);
  const steel = col(0x2b3035), lamp = col(0x121314);
  const beamBot = yRoad + 6.1, beamTop = yRoad + 7.4;
  for (const side of [-1, 1]) {
    const t = side * offOf(side);
    const g = model.groundHeight(s, t);
    const base = fr.c.clone().addScaledVector(fr.r, t);
    const bot = g - 0.4;
    const radius = T.clubOpening(s, side) ? .21 : .38;
    p.structure.box(new THREE.Vector3(base.x, (bot + beamTop) / 2, base.z), fr.f, UP, radius, (beamTop - bot) / 2, radius, steel);
    if(T.clubOpening(s,side))continue;
    p.concrete.box(new THREE.Vector3(base.x, g + 0.1, base.z), fr.f, UP, 0.75, 0.5, 0.75);
  }
  const mid = fr.c.clone().addScaledVector(fr.r, (offOf(1) - offOf(-1)) / 2); mid.y = (beamBot + beamTop) / 2;
  const halfL = (offOf(1) + offOf(-1)) / 2 + 0.38;
  p.structure.box(mid, fr.r, UP, halfL, (beamTop - beamBot) / 2, 0.45, steel, false);
  // timing lights pod under the beam
  p.structure.box(new THREE.Vector3(mid.x, beamBot - 0.28, mid.z), fr.r, UP, 0.9, 0.26, 0.22, lamp, false);
  // front panel (faces approaching cars, i.e. -forward) and back panel
  const front = rects.get('gantry:front'), back = rects.get('gantry:back'), chk = rects.get('checker');
  const nF = fr.f.clone().negate();
  const uF = new THREE.Vector3().crossVectors(UP, nF).normalize();
  const nB = fr.f.clone();
  const uB = new THREE.Vector3().crossVectors(UP, nB).normalize();
  const ph = 1.05, pw = ph * 8;
  if (front) p.signs.face(mid.clone().addScaledVector(nF, 0.455), uF, UP, pw / 2, ph / 2, undefined, [front.u0, front.v0, front.u1, front.v1]);
  if (back) p.signs.face(mid.clone().addScaledVector(nB, 0.455), uB, UP, pw / 2, ph / 2, undefined, [back.u0, back.v0, back.u1, back.v1]);
  if (chk) {
    // chequered bands either side of the name panel, both faces
    const tile = 2.0, th = 0.25;
    for (const [n, u] of [[nF, uF], [nB, uB]] as const) {
      for (let x = pw / 2 + 0.2 + tile / 2; x + tile / 2 < halfL - 0.4; x += tile) {
        for (const sg of [-1, 1]) {
          const c = mid.clone().addScaledVector(n, 0.455).addScaledVector(u, sg * x);
          p.signs.face(c, u, UP, tile / 2, th, undefined, [chk.u0, chk.v0, chk.u1, chk.v1]);
        }
      }
    }
  }
}

// ------------------------------------------------------------------ catch fencing at the spectator spots

export function buildCatchFences(model: TrackModel, parts: PartsRegistry) {
  const T = model.track;
  const H = 3.0, CRANK = 0.5, LEAN = 0.45, BEYOND = 1.5;
  // a circuit fenced all the way round (barriers.ts buildBarrierFences) needs no second fence behind it
  if (circuitOf(T.name).catchFence) return;
  for (const name of circuitOf(T.name).fences) {
    const sec = T.sections.find((q) => q.name === name);
    if (!sec) continue;
    const len = Math.min(650, T.wrap(sec.s1 - sec.s0));
    const k0 = Math.round(sec.s0 / model.step), k1 = k0 + Math.round(len / model.step);
    let avg = 0;
    for (let k = k0; k <= k1; k++) avg += model.curvS[((k % model.n) + model.n) % model.n];
    const side = avg > 0 ? -1 : 1; // outside of the section's dominant turn
    type FP = { s: number; base: THREE.Vector3; top: THREE.Vector3; crank: THREE.Vector3; toRoad: THREE.Vector3; ok: boolean };
    const pts: FP[] = [];
    for (let k = k0; k <= k1; k++) {
      const s = T.wrap(k * model.step);
      const fr = frame(model, s);
      const t = side * (model.vergeBarrier(s, side) + BEYOND);
      const base = fr.c.clone().addScaledVector(fr.r, t);
      base.y = model.groundHeight(s, t) - 0.05;
      const toRoad = fr.r.clone().multiplyScalar(-side);
      const top = base.clone(); top.y += H;
      const crank = top.clone().addScaledVector(toRoad, LEAN); crank.y += CRANK;
      pts.push({ s, base, top, crank, toRoad, ok: !model.isBridgeK(k) });
    }
    // wire-mesh u follows the fence's own arc length (0.2 m texture tile)
    const cum: number[] = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i - 1].base.distanceTo(pts[i].base));
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (!a.ok || !b.ok) continue;
      const p = parts.get(model.chunkIndexOf(a.s));
      const ua = cum[i] / 0.2, ub = cum[i + 1] / 0.2;
      const n = a.toRoad;
      const fb = p.fence;
      const i0 = fb.v(a.base, n, ua, 0), i1 = fb.v(b.base, n, ub, 0);
      const i2 = fb.v(b.top, n, ub, H / 0.2), i3 = fb.v(a.top, n, ua, H / 0.2);
      fb.quadFacing(i0, i1, i2, i3, n);
      const cl = Math.hypot(LEAN, CRANK) / 0.2;
      const i4 = fb.v(a.top, n, ua, H / 0.2), i5 = fb.v(b.top, n, ub, H / 0.2);
      const i6 = fb.v(b.crank, n, ub, H / 0.2 + cl), i7 = fb.v(a.crank, n, ua, H / 0.2 + cl);
      fb.quadFacing(i4, i5, i6, i7, n);
    }
    // posts every ~4 m with the cranked extension
    for (let i = 0; i < pts.length; i += 2) {
      const a = pts[i];
      if (!a.ok) continue;
      const p = parts.get(model.chunkIndexOf(a.s));
      const b0 = a.base.clone(); b0.y -= 0.3;
      p.metal.tube(b0, a.top, 0.038, 6);
      p.metal.tube(a.top, a.crank, 0.03, 5);
    }
    // top tension wire
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (!a.ok || !b.ok) continue;
      parts.get(model.chunkIndexOf(a.s)).metal.tube(a.crank, b.crank, 0.008, 3);
    }
  }
}
