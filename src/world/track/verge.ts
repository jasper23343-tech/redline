import * as THREE from 'three';
import { KERB_WIDTH } from '../TrackData';
import { RINGS, type Chunk, type TrackModel } from './model';

const _v = new THREE.Vector3();

/**
 * Verge ribbon for one chunk, both sides: from the asphalt (or concrete-bowl) edge, past the armco, out to
 * barrier + 6 m where the outer ring sits exactly on ctx.terrainHeight, plus a buried skirt ring.
 * Quads touching a circuit-bridge sample are left out (the bridge deck takes over there).
 */
export function buildVergeGeometry(model: TrackModel, c: Chunk, normals: Float32Array): THREE.BufferGeometry | null {
  const T = model.track;
  const rows = c.i1 - c.i0 + 1;
  const N = rows * 2 * RINGS;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), aV = new Float32Array(N * 4);
  let v = 0;
  for (let r = 0; r < rows; r++) {
    const k = c.i0 + r;
    const m = k % model.n;
    const s = model.sAt(k);
    for (let si = 0; si < 2; si++) {
      const side = si === 0 ? -1 : 1;
      const eB = T.vergeAtK(m, side);
      const wear = model.wear(m, side);
      for (let j = 0; j < RINGS; j++) {
        const o = model.ringIndex(m, side, j);
        pos[v * 3] = model.ringX[o]; pos[v * 3 + 1] = model.ringY[o]; pos[v * 3 + 2] = model.ringZ[o];
        nor[v * 3] = normals[o * 3]; nor[v * 3 + 1] = normals[o * 3 + 1]; nor[v * 3 + 2] = normals[o * 3 + 2];
        uv[v * 2] = model.ringE[o]; uv[v * 2 + 1] = s - c.sOff;
        aV[v * 4] = eB; aV[v * 4 + 1] = j >= 6 ? [0.18, 0.52, 0.84, 1, 1][j - 6] : 0; aV[v * 4 + 2] = wear;
        aV[v * 4 + 3] = model.ringE[model.ringIndex(m, side, 0)];
        v++;
      }
    }
  }
  const idx: number[] = [];
  for (let r = 0; r < rows - 1; r++) {
    const k = c.i0 + r;
    if (model.isBridgeK(k) || model.isBridgeK(k + 1)) continue;
    for (let si = 0; si < 2; si++) {
      for (let j = 0; j < RINGS - 1; j++) {
        const a = (r * 2 + si) * RINGS + j, b = a + 1, d = a + 2 * RINGS, cc = d + 1;
        // up-facing winding: right side rings run toward +right, left side toward -right
        if (si === 1) idx.push(a, b, cc, a, cc, d);
        else idx.push(a, cc, b, a, d, cc);
      }
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aVerge', new THREE.BufferAttribute(aV, 4));
  g.setIndex(N > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

/** smooth verge normals for every ring of the lap (grid finite differences; terrain normals on the outer rings) */
export function computeVergeNormals(model: TrackModel): Float32Array {
  const n = model.n;
  const out = new Float32Array(n * 2 * RINGS * 3);
  const X = model.ringX, Y = model.ringY, Z = model.ringZ;
  const du = new THREE.Vector3(), dv = new THREE.Vector3(), nn = new THREE.Vector3();
  const terr = model.terrain;
  for (let k = 0; k < n; k++) {
    for (let si = 0; si < 2; si++) {
      const side = si === 0 ? -1 : 1;
      for (let j = 0; j < RINGS; j++) {
        const o = model.ringIndex(k, side, j);
        const ja = Math.max(0, j - 1), jb = Math.min(RINGS - 1, j + 1);
        const oa = model.ringIndex(k, side, ja), ob = model.ringIndex(k, side, jb);
        du.set(X[ob] - X[oa], Y[ob] - Y[oa], Z[ob] - Z[oa]).multiplyScalar(side); // toward +right
        const pa = model.ringIndex(k - 1, side, j), pb = model.ringIndex(k + 1, side, j);
        dv.set(X[pb] - X[pa], Y[pb] - Y[pa], Z[pb] - Z[pa]);
        nn.crossVectors(du, dv).normalize();
        if (nn.y < 0) nn.negate();
        if (terr && j >= 6) {
          const x = X[o], z = Z[o];
          const hx = (terr(x + 1, z) - terr(x - 1, z)) * 0.5, hz = (terr(x, z + 1) - terr(x, z - 1)) * 0.5;
          _v.set(-hx, 1, -hz).normalize();
          const w = j >= 8 ? 1 : j === 7 ? 0.6 : 0.25;
          nn.lerp(_v, w).normalize();
        }
        out[o * 3] = nn.x; out[o * 3 + 1] = nn.y; out[o * 3 + 2] = nn.z;
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ kerbs

/** top profile across the kerb: e (m beyond the asphalt edge) */
const KERB_TOP = [0, 0.1, 0.55, 0.98, 1.06];

/**
 * Red/white kerbs wherever TrackData.hasKerb on that side (nearest-sample rule, so each run spans +-step/2 around its
 * samples), both sides except where that side is concrete bowl. Heights from surfaceHeight; a bevelled
 * outer lip drops to the verge. On circuit bridges the kerb stops short of the parapet.
 */
export function buildKerbGeometry(model: TrackModel, c: Chunk): THREE.BufferGeometry | null {
  const T = model.track;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const P = new THREE.Vector3(), R = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), nrm = new THREE.Vector3();

  const push = (p: THREE.Vector3, n: THREE.Vector3, u: number, vv: number) => {
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, vv);
    return pos.length / 3 - 1;
  };

  for (const side of [-1, 1] as const) {
    let k = c.i0;
    while (k <= c.i1) {
      if (!model.hasKerbK(k, side) || model.concreteK(k, side)) { k++; continue; }
      let b = k;
      while (b + 1 <= c.i1 && model.hasKerbK(b + 1, side) && !model.concreteK(b + 1, side)) b++;
      // run [k..b]; extend half a step at true ends
      const startCap = !(k === c.i0 && model.hasKerbK(k - 1, side) && !model.concreteK(k - 1, side));
      const endCap = !(b === c.i1 && model.hasKerbK(b + 1, side) && !model.concreteK(b + 1, side));
      const sList: number[] = [];
      const half = model.step * 0.49;
      if (startCap) sList.push(model.sAt(k) - half);
      for (let q = k; q <= b; q++) sList.push(model.sAt(q));
      if (endCap) sList.push(model.sAt(b) + half);

      const rowStart: number[] = [];
      for (let qi = 0; qi < sList.length; qi++) {
        const s = sList[qi];
        const hw = T.halfWidth(s);
        const onBridge = T.isBridge(s);
        const maxE = onBridge ? 0.86 : 1.1;
        T.rightAt(s, R);
        const out = R.clone().multiplyScalar(side);
        const prof: { e: number; y: number }[] = [];
        for (const e0 of KERB_TOP) {
          const e = Math.min(e0, maxE - 0.05);
          prof.push({ e, y: T.surfaceHeight(s, side * (hw + Math.max(e, 0.002))) });
        }
        // bevel + outer lip down to the verge
        const yTop = prof[prof.length - 1].y;
        const yVerge = model.groundHeight(s, side * (hw + maxE + 0.02)) - 0.01;
        prof.push({ e: maxE, y: yTop - 0.012 });
        prof.push({ e: maxE + 0.02, y: Math.min(yTop - 0.03, yVerge) });
        // inner lip: from the asphalt edge up to the kerb top
        const yEdge = T.surfaceHeight(s, side * hw);
        const rs = pos.length / 3;
        rowStart.push(rs);
        const base = T.centerAt(s, tmpA);
        for (let pi = 0; pi < prof.length; pi++) {
          const pr = prof[pi];
          P.set(base.x + out.x * (hw + pr.e), pr.y, base.z + out.z * (hw + pr.e));
          // profile normal from neighbours (in the out/up plane)
          const a = prof[Math.max(0, pi - 1)], bb = prof[Math.min(prof.length - 1, pi + 1)];
          const de = bb.e - a.e, dy = bb.y - a.y;
          nrm.copy(out).multiplyScalar(-dy).addScaledVector(up, de).normalize();
          if (pi >= prof.length - 1) nrm.copy(out).multiplyScalar(0.9).addScaledVector(up, 0.3).normalize();
          push(P, nrm, pr.e, s - c.sOff);
        }
        // inner lip pair (2 verts)
        P.set(base.x + out.x * hw, yEdge - 0.005, base.z + out.z * hw);
        nrm.copy(out).negate();
        push(P, nrm, 0, s - c.sOff);
        P.set(base.x + out.x * hw, prof[0].y, base.z + out.z * hw);
        push(P, nrm, 0, s - c.sOff);
        void tmpB;
      }
      const PN = KERB_TOP.length + 2; // profile verts per row (followed by the 2 inner-lip verts)
      for (let qi = 0; qi < sList.length - 1; qi++) {
        const r0 = rowStart[qi], r1 = rowStart[qi + 1];
        for (let pi = 0; pi < PN - 1; pi++) {
          const a = r0 + pi, bq = r0 + pi + 1, cq = r1 + pi + 1, d = r1 + pi;
          // e increases outward: for the right side outward = +right, CCW from above is (a, b, c)
          if (side > 0) idx.push(a, bq, cq, a, cq, d); else idx.push(a, cq, bq, a, d, cq);
        }
        const la = r0 + PN, lb = r0 + PN + 1, lc = r1 + PN + 1, ld = r1 + PN;
        // inner lip faces the road centre
        if (side > 0) idx.push(la, lb, lc, la, lc, ld); else idx.push(la, ld, lc, la, lc, lb);
      }
      // end caps (vertical faces at the run ends)
      const cap = (rowIdx: number, s: number, dir: number) => {
        T.frameAt(s, frame);
        const nCap = frame.tan.clone().setY(0).normalize().multiplyScalar(dir);
        const r0 = rowStart[rowIdx];
        const hw = T.halfWidth(s);
        const yLow = T.surfaceHeight(s, side * hw) - 0.01;
        const capStart = pos.length / 3;
        for (let pi = 0; pi < PN; pi++) {
          const px = pos[(r0 + pi) * 3], py = pos[(r0 + pi) * 3 + 1], pz = pos[(r0 + pi) * 3 + 2];
          P.set(px, py, pz); push(P, nCap, uv[(r0 + pi) * 2], uv[(r0 + pi) * 2 + 1]);
          P.set(px, Math.min(py, yLow), pz); push(P, nCap, uv[(r0 + pi) * 2], uv[(r0 + pi) * 2 + 1]);
        }
        for (let pi = 0; pi < PN - 1; pi++) {
          const a = capStart + pi * 2, bl = a + 1, cq = a + 3, d = a + 2;
          // pick winding facing nCap
          tmpA.set(pos[d * 3] - pos[a * 3], pos[d * 3 + 1] - pos[a * 3 + 1], pos[d * 3 + 2] - pos[a * 3 + 2]);
          tmpB.set(pos[bl * 3] - pos[a * 3], pos[bl * 3 + 1] - pos[a * 3 + 1], pos[bl * 3 + 2] - pos[a * 3 + 2]);
          if (_v.crossVectors(tmpA, tmpB).dot(nCap) >= 0) idx.push(a, d, cq, a, cq, bl); else idx.push(a, cq, d, a, bl, cq);
        }
      };
      if (startCap) cap(0, sList[0], -1);
      if (endCap) cap(sList.length - 1, sList[sList.length - 1], 1);
      k = b + 1;
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

const frame = { pos: new THREE.Vector3(), tan: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3() };
void KERB_WIDTH;
