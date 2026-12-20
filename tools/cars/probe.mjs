// Measure a web-ready car model for its ModelConfig: node <this> <id> [...]
// Prints the collision hull outline (paint), the cabin landmarks (windscreen base/top at the driver's x,
// the windscreen's left edge and header curve, side-glass half width, roof height) and the lamp centres,
// all in car space (y up, -z forward). Reads public/models/<file>.glb (meshopt).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const FILE = { ferrari: 'ferrari296' };
const r3 = (v) => Math.round(v * 1000) / 1000;

function meshes(doc) {
  const out = {};
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    const P = [], T = [];
    for (const prim of mesh.listPrimitives()) {
      const pa = prim.getAttribute('POSITION'), ia = prim.getIndices(), base = P.length;
      const e = [];
      for (let i = 0; i < pa.getCount(); i++) {
        pa.getElement(i, e);
        P.push([m[0] * e[0] + m[4] * e[1] + m[8] * e[2] + m[12], m[1] * e[0] + m[5] * e[1] + m[9] * e[2] + m[13], m[2] * e[0] + m[6] * e[1] + m[10] * e[2] + m[14]]);
      }
      const n = ia ? ia.getCount() : pa.getCount();
      for (let i = 0; i < n; i += 3) T.push([0, 1, 2].map((k) => base + (ia ? ia.getScalar(i + k) : i + k)));
    }
    (out[node.getName()] ??= { P: [], T: [] });
    const o = out[node.getName()], b = o.P.length;
    o.P.push(...P); o.T.push(...T.map((t) => t.map((k) => k + b)));
  }
  return out;
}

function bbox(P) {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const p of P) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
  return { mn: mn.map(r3), mx: mx.map(r3) };
}

for (const id of process.argv.slice(2)) {
  const doc = await io.read(`public/models/${FILE[id] ?? id}.glb`);
  const M = meshes(doc);
  const paint = M.paint, glass = M.glass;
  console.log(`== ${id}`);
  for (const k of ['paint', 'glass', 'interior', 'headlight', 'taillight']) if (M[k]) console.log(k.padEnd(10), JSON.stringify(bbox(M[k].P)));
  // hull: widest paint at body-side height (0.25..0.75 m) per z slice, plus the ends
  const pb = bbox(paint.P);
  const hull = [];
  const zs = [pb.mn[2] + 0.04, pb.mn[2] + 0.25, -1.3, 0, 1.3, pb.mx[2] - 0.25, pb.mx[2] - 0.04];
  for (const z of zs) {
    let w = 0, ylo = 9;
    for (const p of paint.P) if (Math.abs(p[2] - z) < 0.06 && p[1] > 0.2 && p[1] < 0.8) { w = Math.max(w, Math.abs(p[0])); ylo = Math.min(ylo, p[1]); }
    hull.push([r3(w), r3(Math.max(0.3, Math.min(0.5, ylo + 0.15))), r3(z)]);
  }
  console.log('hull      ', JSON.stringify(hull));
  // roof over the cabin (not the wing): paint top near the centre line, mid car
  let crown = 0;
  for (const p of paint.P) if (Math.abs(p[0]) < 0.3 && Math.abs(p[2]) < 0.9) crown = Math.max(crown, p[1]);
  // windscreen triangles: glass facing mostly forward/up (not side windows or lamp lenses), ahead of the B-pillar
  const ws = [];
  for (const t of glass.T) {
    const [a, b, c] = t.map((i) => glass.P[i]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    const cz = (a[2] + b[2] + c[2]) / 3;
    if (Math.abs(n[0] / l) < 0.45 && Math.abs(n[2] / l) > 0.25 && cz < pb.mn[2] + 0.55 * (pb.mx[2] - pb.mn[2]) && (a[1] + b[1] + c[1]) / 3 > crown - 0.42) ws.push(a, b, c);
  }
  const strip = ws.filter((p) => Math.abs(p[0] + 0.36) < 0.05);
  const fr = strip.reduce((a, p) => (p[2] < a[2] ? p : a), [0, 0, 9]);
  const tp = strip.reduce((a, p) => (p[1] > a[1] ? p : a), [0, -9, 0]);
  console.log('screen    ', 'base', [r3(fr[2]), r3(fr[1])], 'top', [r3(tp[2]), r3(tp[1])], 'n', strip.length, 'wsbox', JSON.stringify(bbox(ws)));
  // left edge of the windscreen, base to top corner
  const wb = bbox(ws), pillar = [];
  for (let i = 0; i <= 8; i++) {
    const y = wb.mn[1] + 0.02 + ((wb.mx[1] - wb.mn[1] - 0.04) * i) / 8;
    const band = ws.filter((p) => Math.abs(p[1] - y) < 0.02);
    if (!band.length) continue;
    const L = band.reduce((a, p) => (p[0] < a[0] ? p : a));
    pillar.push([r3(L[0]), r3(L[1]), r3(L[2])]);
  }
  console.log('pillar    ', JSON.stringify(pillar));
  // windscreen top on the centre line: the highest glass ahead of the roof (the raked top of the glass
  // faces mostly up, so it is not in ws)
  const top0 = glass.P.filter((p) => Math.abs(p[0]) < 0.15 && p[2] > wb.mn[2] && p[2] < wb.mx[2] + 0.3).reduce((a, p) => (p[1] > a[1] ? p : a), [0, -9, 0]);
  const topL = glass.P.filter((p) => Math.abs(p[0] + 0.5) < 0.05 && p[2] > wb.mn[2] && p[2] < wb.mx[2] + 0.3).reduce((a, p) => (p[1] > a[1] ? p : a), [0, -9, 0]);
  console.log('glassTop  ', JSON.stringify({ top: r3(top0[1]), z: r3(top0[2]), curve: r3((top0[1] - topL[1]) / 0.25), zL: r3(topL[2]) }));
  // header: the top edge y at x = 0 and x = +-0.5
  const topAt = (x) => ws.filter((p) => Math.abs(p[0] - x) < 0.04).reduce((a, p) => (p[1] > a[1] ? p : a), [0, -9, 0]);
  const h0 = topAt(0), h5 = topAt(-0.5);
  console.log('header    ', JSON.stringify({ top: r3(h0[1]), curve: r3((h0[1] - h5[1]) / 0.25), z: r3(h0[2]) }), 'at-0.5', [r3(h5[1]), r3(h5[2])]);
  // side glass: outer half width at mid-window height near the driver
  const side = glass.P.filter((p) => p[0] < -0.4 && p[2] > tp[2] - 0.1 && p[2] < tp[2] + 0.9);
  const sb = bbox(side);
  console.log('sideglass ', JSON.stringify(sb));
  // roof: paint top over the driver
  let roof = 0;
  for (const p of paint.P) if (Math.abs(p[0] + 0.36) < 0.08 && p[2] > tp[2] && p[2] < tp[2] + 0.8) roof = Math.max(roof, p[1]);
  console.log('roof      ', r3(roof), 'crown', r3(crown));
  // body width at the doors (paint, door height) and sill
  let door = 0;
  for (const p of paint.P) if (Math.abs(p[2] - (tp[2] + 0.4)) < 0.1 && p[1] > 0.5 && p[1] < 0.9) door = Math.max(door, Math.abs(p[0]));
  console.log('doorWidth ', r3(door));
  for (const k of ['headlight', 'taillight']) {
    const P = M[k]?.P ?? [];
    const L = bbox(P.filter((p) => p[0] < 0)), R = bbox(P.filter((p) => p[0] >= 0));
    const c = (b) => b.mn.map((v, i) => r3((v + b.mx[i]) / 2));
    console.log(k.padEnd(10), 'L', JSON.stringify(c(L)), 'R', JSON.stringify(c(R)));
  }
  console.log('names     ', Object.keys(M).join(' '));
}
