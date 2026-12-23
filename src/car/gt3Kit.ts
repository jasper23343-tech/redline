import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Turns the open 458 body into the GT3 coupe: roof and rear screen, side windows, cage and seat, splitter,
 * canards, skirts, rear wing, and centre-lock race wheels. Everything is in car space (x right, y up, nose at -z)
 * and was fitted to heights measured on the body: the roof grows out of the windscreen header and lands on the
 * ridges behind the doors.
 */
type P3 = [number, number, number];

/** a surface through rows of points; u runs along a row, v from row to row */
function sheet(rows: P3[][], flip = false): THREE.BufferGeometry {
  const n = rows[0].length, idx: number[] = [];
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < n; i++) {
    const a = r * n + i, b = a + 1, c = a + n, d = c + 1;
    if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const box = (x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) =>
  new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
const tube = (pts: P3[], r: number, bend = 0.12) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', bend), pts.length * 8, r, 8);
/** a flat outline (z, y) given thickness along x, centred on x */
function plate(outline: [number, number][], x: number, thick: number) {
  const s = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
  // shape x -> car z, shape y -> car y, extrusion -> car -x
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + thick / 2, 0, 0);
}
/** smooth samples of keyed values */
const track = (keys: number[][]) => (t: number, k: number) => {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]], f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  const before = keys[Math.max(0, i - 1)], after = keys[Math.min(keys.length - 1, i + 2)], h = b[0] - a[0];
  const m0 = (b[k] - before[k]) / (b[0] - before[0]) * h, m1 = (after[k] - a[k]) / (after[0] - a[0]) * h, f2 = f * f, f3 = f2 * f;
  return a[k] * (2 * f3 - 3 * f2 + 1) + m0 * (f3 - 2 * f2 + f) + b[k] * (3 * f2 - 2 * f3) + m1 * (f3 - f2);
};

// z, edge x, edge y, crown y
const roof = track([[-0.19, 0.612, 1.152, 1.243], [0, 0.626, 1.152, 1.256], [0.25, 0.632, 1.14, 1.25], [0.45, 0.626, 1.126, 1.234],
  [0.54, 0.59, 1.152, 1.224], [0.64, 0.54, 1.172, 1.208], [0.8, 0.52, 1.13, 1.166], [1, 0.52, 1.08, 1.113], [1.2, 0.52, 1.036, 1.057], [1.39, 0.5, 0.997, 1.012]]);
const SCREEN = 0.7; // the rear screen starts here

function roofRows(z0: number, z1: number, u0: number, u1: number, lift = 0) {
  const rows: P3[][] = [];
  for (let i = 0, n = Math.ceil((z1 - z0) / 0.045); i <= n; i++) {
    const z = z0 + (z1 - z0) * i / n, x = roof(z, 1), e = roof(z, 2), c = roof(z, 3), row: P3[] = [];
    for (let k = 0; k <= 20; k++) { const u = u0 + (u1 - u0) * k / 20; row.push([u * x, c - (c - e) * Math.abs(u) ** 2.6 + lift, z]); }
    rows.push(row);
  }
  return rows;
}

// side window: z, bottom x, bottom y, top x, top y
const pane = track([[-0.63, 0.768, 0.872, 0.748, 0.905], [-0.5, 0.786, 0.866, 0.672, 1.022], [-0.3, 0.803, 0.866, 0.618, 1.135], [0, 0.798, 0.893, 0.632, 1.15],
  [0.3, 0.788, 0.92, 0.638, 1.135], [0.5, 0.752, 0.966, 0.64, 1.118]]);

export interface KitMaterials { paint: THREE.Material; rim: THREE.Material; }

export function gt3Kit(mats: KitMaterials, shadows: boolean): THREE.Group {
  const kit = new THREE.Group(); kit.name = 'gt3-kit';
  const carbon = new THREE.MeshPhysicalMaterial({ color: 0x141517, roughness: 0.42, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.22, side: THREE.DoubleSide });
  const matt = new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.8, side: THREE.DoubleSide });
  const cage = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.5, metalness: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x090b0e, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.2 });
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const add = (m: THREE.Material, ...g: THREE.BufferGeometry[]) => { parts.set(m, [...(parts.get(m) ?? []), ...g]); };

  // roof, then the strips either side of the rear screen
  add(mats.paint, sheet(roofRows(-0.19, SCREEN, -1, 1), true), sheet(roofRows(SCREEN, 1.39, -1, -0.86), true), sheet(roofRows(SCREEN, 1.39, 0.86, 1), true));
  add(glass, sheet(roofRows(SCREEN, 1.36, -0.86, 0.86, -0.003), true));
  // black border printed round the screen, and the louvres over the engine
  add(matt, sheet(roofRows(SCREEN, SCREEN + 0.05, -0.86, 0.86, 0.001), true), sheet(roofRows(1.31, 1.39, -0.86, 0.86, 0.001), true),
    sheet(roofRows(SCREEN, 1.36, -0.86, -0.8, 0.001), true), sheet(roofRows(SCREEN, 1.36, 0.8, 0.86, 0.001), true));
  for (let z = 1.05; z < 1.3; z += 0.06) add(matt, box(0, roof(z, 3) + 0.002, z, 0.72, 0.006, 0.026, 0.12));

  // side windows with a black surround
  for (const s of [-1, 1]) {
    const rows: P3[][] = [], low: P3[] = [], high: P3[] = [];
    for (let i = 0; i <= 24; i++) {
      const z = -0.63 + 1.13 * i / 24, a: P3 = [s * pane(z, 1), pane(z, 2), z], b: P3 = [s * pane(z, 3), pane(z, 4), z];
      rows.push([a, [(a[0] + b[0]) / 2 + s * 0.012, (a[1] + b[1]) / 2, z], b]); low.push(a); high.push(b);
    }
    add(glass, sheet(rows, s > 0));
    add(matt, tube(low, 0.009), tube(high, 0.011), tube([[s * 0.752, 0.966, 0.5], [s * 0.64, 1.118, 0.5]], 0.012));
    // rain gutter closing the roof's edge over the window
    const drip: P3[][] = [];
    for (let i = 0; i <= 16; i++) { const z = -0.19 + 0.7 * i / 16; drip.push([[s * roof(z, 1), roof(z, 2), z], [s * (roof(z, 1) + 0.004), roof(z, 2) - 0.03, z]]); }
    add(mats.paint, sheet(drip, s < 0));
    // net and cage
    add(cage, tube([[s * 0.6, 0.35, 0.36], [s * 0.6, 0.85, 0.36], [s * 0.5, 1.13, 0.36], [0, 1.16, 0.36]], 0.02, 0.3),
      tube([[s * 0.66, 0.5, -0.75], [s * 0.63, 0.86, -0.66], [s * 0.54, 1.12, -0.25], [s * 0.5, 1.13, 0.36]], 0.018, 0.3),
      tube([[s * 0.66, 0.42, -0.6], [s * 0.66, 0.72, 0.34]], 0.017), tube([[s * 0.66, 0.72, -0.6], [s * 0.66, 0.42, 0.34]], 0.017));
  }
  add(cage, tube([[-0.5, 1.1, 0.36], [0.5, 0.5, 0.36]], 0.017));
  // driver's seat, dash and floor
  add(matt, box(-0.36, 0.42, 0.02, 0.5, 0.12, 0.5), box(-0.36, 0.74, 0.27, 0.48, 0.64, 0.1, 0.22), box(-0.36, 1.0, 0.33, 0.3, 0.2, 0.09, 0.22),
    box(-0.59, 0.95, 0.2, 0.04, 0.24, 0.22), box(-0.13, 0.95, 0.2, 0.04, 0.24, 0.22), box(0, 0.76, -0.66, 1.28, 0.16, 0.36), box(0, 0.25, -0.1, 1.4, 0.03, 1.3),
    new THREE.TorusGeometry(0.14, 0.017, 10, 28).rotateX(-0.35).translate(-0.36, 0.82, -0.36));

  // splitter: the nose's outline pushed forward, one board thick, with fences
  const nose: [number, number][] = [[0, -2.33], [0.3, -2.31], [0.55, -2.25], [0.72, -2.15], [0.86, -2.0], [0.955, -1.78], [0.975, -1.56]];
  const outline = [...nose.slice(1).reverse().map(([x, z]) => new THREE.Vector2(-x, z)), ...nose.map(([x, z]) => new THREE.Vector2(x, z)), new THREE.Vector2(0.8, -1.5), new THREE.Vector2(-0.8, -1.5)];
  add(carbon, new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: 0.014, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.128, 0));
  for (const s of [-1, 1]) {
    add(carbon, plate([[-1.9, 0.115], [-1.56, 0.115], [-1.56, 0.2], [-1.82, 0.17]], s * 0.955, 0.008));
    // canards
    for (const [y, z, w] of [[0.3, -1.84, 0.1], [0.43, -1.78, 0.085]]) add(carbon, box(s * (0.86 + w / 2), y, z, w, 0.007, 0.26, 0.24, s * -0.2, s * 0.06));
    // skirt under the door
    add(carbon, box(s * 0.9, 0.142, 0.17, 0.1, 0.014, 1.84), box(s * 0.888, 0.18, 0.17, 0.02, 0.08, 1.82));
  }
  // diffuser
  add(carbon, box(0, 0.17, 1.98, 1.32, 0.012, 0.5, -0.2));
  for (const x of [-0.62, -0.36, -0.12, 0.12, 0.36, 0.62]) add(carbon, plate([[1.8, 0.1], [2.22, 0.13], [2.22, 0.26], [1.82, 0.16]], x, 0.008));

  // rear wing: an aerofoil on two swan-neck struts, end plates in the car's paint
  const foil: [number, number][] = [];
  const CH = 0.36, thick = (t: number) => 0.6 * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4), camber = (t: number) => 0.09 * (t - t * t) * -4 * 0.35;
  for (let i = 0; i <= 14; i++) { const t = (1 - Math.cos(i / 14 * Math.PI)) / 2; foil.push([t * CH, (camber(t) + thick(t)) * CH]); }
  for (let i = 13; i > 0; i--) { const t = (1 - Math.cos(i / 14 * Math.PI)) / 2; foil.push([t * CH, (camber(t) - thick(t)) * CH]); }
  const wingY = 1.165, wingZ = 1.97;
  add(carbon, plate(foil, 0, 1.84).rotateX(-0.13).translate(0, wingY, wingZ), box(0, wingY + 0.06, wingZ + 0.352, 1.84, 0.022, 0.006));
  for (const s of [-1, 1]) {
    add(carbon, plate([[1.66, 0.94], [1.92, 0.93], [2.0, 1.03], [2.12, 1.12], [2.22, 1.2], [2.02, 1.18], [1.93, 1.13], [1.83, 1.04]], s * 0.37, 0.014));
    add(mats.paint, plate([[1.93, 1.03], [1.97, 1.235], [2.36, 1.255], [2.375, 1.0], [2.2, 0.985], [2.0, 1.0]], s * 0.926, 0.012));
  }

  for (const [mat, list] of parts) {
    const flat = list.map((g) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); return f; });
    const mesh = new THREE.Mesh(mergeGeometries(flat, false), mat);
    mesh.name = mat === mats.paint ? 'kit_paint' : mat === glass ? 'kit_glass' : 'kit_trim';
    mesh.castShadow = shadows && mat !== glass; mesh.renderOrder = mat === glass ? 2 : 0;
    kit.add(mesh);
  }
  return kit;
}

let lettering: THREE.MeshStandardMaterial | null = null;
function tyreLetters() {
  if (lettering || typeof document === 'undefined') return lettering;
  const c = document.createElement('canvas'); c.width = 2048; c.height = 96;
  const p = c.getContext('2d')!;
  p.fillStyle = '#f0a31c'; p.font = 'italic 700 76px "Barlow Semi Condensed", Arial, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle';
  for (const x of [512, 1536]) { p.fillText('Continental', x, 50); p.fillRect(x + 330, 40, 330, 9); p.fillRect(x - 660, 40, 330, 9); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = THREE.RepeatWrapping; map.repeat.x = -1;
  return (lettering = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
}

/** swaps a road wheel for a ten-spoke centre-lock race wheel; the node's x axis is the axle, `side` its outer face */
export function raceWheel(node: THREE.Object3D, side: 1 | -1, rim: THREE.Material, nut: THREE.Material, shadows: boolean) {
  let tyre: THREE.Mesh | null = null;
  for (const o of node.children) {
    if (/^(wheel|rim|centre|nuts)/.test(o.name)) o.visible = false;
    if (/^tire/.test(o.name)) tyre = o as THREE.Mesh;
  }
  const face = 0.112, parts: THREE.BufferGeometry[] = [];
  const barrel = [[0.248, -0.125], [0.272, -0.125], [0.276, -0.11], [0.258, -0.09], [0.25, 0.06], [0.262, 0.1], [0.276, 0.118], [0.277, 0.13], [0.266, 0.131], [0.25, 0.1], [0.24, 0.05], [0.24, -0.11]];
  parts.push(new THREE.LatheGeometry(barrel.map(([r, x]) => new THREE.Vector2(r, x)), 56).rotateZ(-Math.PI / 2)); // lathe y -> x
  const spoke = (r0: number, a0: number, x0: number, w0: number, r1: number, a1: number, x1: number, w1: number) => {
    const at = (r: number, a: number, x: number) => new THREE.Vector3(x, Math.cos(a) * r, Math.sin(a) * r);
    const A = at(r0, a0, x0), B = at(r1, a1, x1), d = B.clone().sub(A).normalize(), across = new THREE.Vector3(1, 0, 0).cross(d).normalize(), v: P3[][] = [];
    for (const [c, w, t] of [[A, w0, 0.03], [B, w1, 0.022]] as const) v.push([[-1, -t, 1], [-0.6, 0, 1], [0.6, 0, 1], [1, -t, 1], [-1, -t, 1]].map(([u, x]) => { const q = c.clone().addScaledVector(across, u * w); return [q.x + x, q.y, q.z] as P3; }));
    return sheet(v, true);
  };
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    parts.push(spoke(0.05, a, face - 0.03, 0.013, 0.165, a, face - 0.012, 0.011));
    for (const s of [-1, 1]) parts.push(spoke(0.16, a, face - 0.012, 0.009, 0.252, a + s * 0.17, face, 0.009));
  }
  parts.push(new THREE.CylinderGeometry(0.07, 0.078, 0.05, 32).rotateZ(-Math.PI / 2).translate(face - 0.045, 0, 0));
  const merged = mergeGeometries(parts.map((g) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); return f; }), false);
  const lock = mergeGeometries([new THREE.CylinderGeometry(0.03, 0.036, 0.035, 6).rotateZ(-Math.PI / 2).translate(face - 0.01, 0, 0), new THREE.CylinderGeometry(0.047, 0.05, 0.012, 24).rotateZ(-Math.PI / 2).translate(face - 0.02, 0, 0)], false);
  const g = new THREE.Group(); g.name = 'race-rim';
  for (const [geo, m] of [[merged, rim], [lock, nut]] as const) { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = shadows; g.add(mesh); }
  if (side < 0) g.rotation.y = Math.PI;
  node.add(g);

  const mat = tyreLetters();
  if (!tyre || !mat) return;
  // the sidewall's outer face, sampled from the tyre itself, lifted 1.5 mm
  const pos = tyre.geometry.getAttribute('position'), R = [0.296, 0.342], out = [0, 0], v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); const r = Math.hypot(v.y, v.z), x = v.x * side + tyre.position.x * side;
    if (r > 0.28 && r < 0.32) out[0] = Math.max(out[0], x); if (r >= 0.32 && r < 0.352) out[1] = Math.max(out[1], x);
  }
  if (!out[0]) return;
  if (!out[1]) out[1] = out[0] - 0.01;
  const ring = new THREE.LatheGeometry([new THREE.Vector2(R[0], out[0] + 0.0015), new THREE.Vector2(R[1], Math.min(out[1], out[0]) + 0.0015)], 72).rotateZ(-Math.PI / 2);
  const text = new THREE.Mesh(ring, mat); text.name = 'tyre-letters';
  mat.side = THREE.DoubleSide;
  const holder = new THREE.Group(); holder.add(text); if (side < 0) holder.rotation.y = Math.PI;
  node.add(holder);
}
