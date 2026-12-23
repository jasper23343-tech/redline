import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { probeMaterials } from '../../gfx/Probe';
import { H as ART_H, W as ART_W, paintHelmet } from '../helmet';
import { Gearbox } from '../race/gears';
import type { Heat } from '../sim';
import { numberOf, teamName, teamPaint } from '../state';
import { sign } from './kit';

/** Halo hoop per class, from the centre of the arch back to its foot on the right. Karts have none. */
const hoops: number[][][] = [
  [],
  [[0, 0.962, -0.372], [0.11, 0.96, -0.352], [0.205, 0.955, -0.275], [0.262, 0.94, -0.17], [0.292, 0.918, -0.06], [0.302, 0.855, 0.1], [0.304, 0.785, 0.24], [0.304, 0.715, 0.375]],
  [[0, 0.952, -0.372], [0.11, 0.95, -0.352], [0.205, 0.945, -0.275], [0.255, 0.93, -0.17], [0.275, 0.905, -0.06], [0.27, 0.845, 0.1], [0.25, 0.785, 0.22], [0.238, 0.722, 0.33]],
  [[0, 0.962, -0.372], [0.11, 0.96, -0.352], [0.205, 0.955, -0.275], [0.262, 0.94, -0.17], [0.292, 0.918, -0.06], [0.302, 0.855, 0.1], [0.304, 0.785, 0.24], [0.304, 0.715, 0.375]],
  [[0, 0.967, -0.5], [0.1, 0.966, -0.485], [0.185, 0.96, -0.425], [0.242, 0.944, -0.32], [0.276, 0.92, -0.2], [0.291, 0.882, -0.08], [0.295, 0.815, 0.07], [0.294, 0.7, 0.245]],
];
/** Where the driver camera sits on the car: just behind and above the helmet, looking over the halo. */
export function driverCamera(k: number) {
  const [, y, z] = hoops[k][0];
  return { eye: new T.Vector3(0, y + 0.2, z + 0.735), pitch: -0.178, fov: 58 };
}

const sponsors: [string, string][] = [['HELIOMAR', '#f4d35e'], ['KORVANT', '#ff5a3c'], ['ASTRAVIA', '#8fb4ff'], ['PELMARK', '#4fd9a4'], ['ZEPHYLO', '#ff8a3d'], ['NOVERRA', '#c79bff'], ['TRIVANT', '#ff5560'], ['OSTERLYN', '#4cd3ee']];
type Pen = CanvasRenderingContext2D;
const lettering = (p: Pen, px: number, weight = 800) => { p.font = `${weight} ${px}px "Saira Variable", Arial, sans-serif`; if ('fontStretch' in p) (p as Pen & { fontStretch: string }).fontStretch = 'expanded'; p.textBaseline = 'middle'; };
/** A made-up company's badge and name, centred on x, y. */
function brand(p: Pen, n: number, x: number, y: number, px: number, color = '#f4f5f6') {
  const [name, tone] = sponsors[n % sponsors.length], r = px * 0.52;
  lettering(p, px);
  p.textAlign = 'left';
  const w = p.measureText(name).width, left = x - (w + r * 2.5) / 2, cx = left + r;
  p.fillStyle = tone;
  p.beginPath();
  if (n % 4 === 0) p.arc(cx, y, r, 0, 7);
  else if (n % 4 === 1) { p.moveTo(cx - r, y + r); p.lineTo(cx, y - r); p.lineTo(cx + r, y + r); p.closePath(); }
  else if (n % 4 === 2) { p.moveTo(cx, y - r); p.lineTo(cx + r, y); p.lineTo(cx, y + r); p.lineTo(cx - r, y); p.closePath(); }
  else p.rect(cx - r, y - r, r * 1.9, r * 1.9);
  p.fill();
  p.fillStyle = '#0b0d12';
  p.fillRect(cx - r, y - r * 0.12, r * 2, r * 0.24);
  p.fillStyle = color;
  p.fillText(name, left + r * 2.5, y + px * 0.05);
}
const dark = (hex: string) => { const c = new T.Color(hex); return c.r * 0.3 + c.g * 0.6 + c.b * 0.1 < 0.32; };
function weave(p: Pen, w: number, h: number, a = '#14161a', b = '#1b1e23') {
  p.fillStyle = a; p.fillRect(0, 0, w, h); p.fillStyle = b;
  for (let y = 0; y < h; y += 6) for (let x = (y % 12) * 1; x < w; x += 12) p.fillRect(x, y, 6, 6);
}

/** A hollow-section tube along a hoop. The middle of the texture faces the camera. */
function sweep(half: number[][], tall: number, wide: number, facing: number) {
  const right = half.map((v) => new T.Vector3(...v)), left = right.slice(1).reverse().map((v) => new T.Vector3(-v.x, v.y, v.z));
  const path = new T.CatmullRomCurve3([...left, ...right], false, 'centripetal'), N = 110, M = 22;
  const pos: number[] = [], uv: number[] = [], index: number[] = [], t = new T.Vector3(), inward = new T.Vector3(), up = new T.Vector3(), p = new T.Vector3(), q = new T.Vector3();
  const round = (x: number) => Math.sign(x) * Math.abs(x) ** 0.86;
  for (let i = 0; i <= N; i++) {
    path.getPointAt(i / N, p); path.getTangentAt(i / N, t);
    inward.set(-p.x, 0, 0.12 - p.z).addScaledVector(t, -inward.dot(t)).normalize();
    up.crossVectors(inward, t).normalize();
    if (up.y < 0) up.negate();
    inward.crossVectors(t, up);
    if (inward.x * p.x + inward.z * (p.z - 0.12) > 0) inward.negate();
    for (let j = 0; j <= M; j++) {
      const a = facing + (j / M) * Math.PI * 2 - Math.PI;
      q.copy(p).addScaledVector(up, tall * round(Math.cos(a))).addScaledVector(inward, wide * round(Math.sin(a)));
      pos.push(q.x, q.y, q.z); uv.push(i / N, 1 - j / M);
      if (i && j) { const k = i * (M + 1) + j; index.push(k, k - 1, k - M - 1, k - 1, k - M - 2, k - M - 1); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  g.computeVertexNormals();
  return { g, length: path.getLength() };
}

/** The same mesh without the parts `drop` picks. Shares its vertices, so only the index is new. */
function without(g: T.BufferGeometry, drop: (b: T.Box3) => boolean, cut?: (v: T.Vector3) => boolean) {
  const at = g.getAttribute('position'), index = g.getIndex()!, ids = new Map<string, number>(), at0 = new Uint32Array(at.count), up: number[] = [];
  for (let i = 0; i < at.count; i++) {
    const key = [at.getX(i), at.getY(i), at.getZ(i)].map((v) => Math.round(v * 5000)).join();
    let n = ids.get(key);
    if (n === undefined) { ids.set(key, (n = up.length)); up.push(n); }
    at0[i] = n;
  }
  const find = (x: number) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
  for (let i = 0; i < index.count; i += 3) { const a = find(at0[index.getX(i)]); up[find(at0[index.getX(i + 1)])] = a; up[find(at0[index.getX(i + 2)])] = a; }
  const boxes = new Map<number, T.Box3>(), v = new T.Vector3();
  for (let i = 0; i < at.count; i++) { const n = find(at0[i]); (boxes.get(n) ?? boxes.set(n, new T.Box3()).get(n)!).expandByPoint(v.fromBufferAttribute(at, i)); }
  const gone = new Set([...boxes].filter(([, b]) => drop(b)).map(([n]) => n)), keep: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const tri = [0, 1, 2].map((j) => index.getX(i + j));
    if (gone.has(find(at0[tri[0]])) || (cut && tri.every((n) => cut(v.fromBufferAttribute(at, n))))) continue;
    keep.push(...tri);
  }
  const out = new T.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, a);
  out.setIndex(keep); out.boundingBox = g.boundingBox; out.boundingSphere = g.boundingSphere;
  return out;
}

const tint = (g: T.BufferGeometry, color: T.Color) => { const n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) color.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
/** A rod with round ends between two points. */
function rod(a: number[], b: number[], r: number, color: T.Color, r2 = r) {
  const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from), len = way.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize());
  const place = (g: T.BufferGeometry, y: number) => tint(g.translate(0, y, 0).applyQuaternion(q).translate(...(from.toArray() as [number, number, number])), color);
  return [place(new T.CylinderGeometry(r2, r, len, 12, 1, true), len / 2), place(new T.SphereGeometry(r, 12, 8), 0), place(new T.SphereGeometry(r2, 12, 8), len)];
}

/** Everything the driver sees of the car up close. It replaces the plain parts of the model while the camera is there. */
export function cockpit(car: T.Object3D, h: Heat) {
  const k = h.k, c = h.c, team = h.you.id >> 1, paint = teamPaint(k, team), color = new T.Color(paint), root = new T.Group();
  const [, topY, topZ] = hoops[k][0], light = dark(paint) ? '#ffffff' : '#0c0e13', number = String(numberOf(c, h.you.id));
  root.name = 'Cockpit'; root.visible = false;
  car.updateMatrixWorld(true);
  const shiny = new Set<T.MeshStandardMaterial>(), gloss = (m: T.MeshStandardMaterial) => { shiny.add(m); probeMaterials.add(m); return m; };
  const add = <O extends T.Object3D>(o: O, to: T.Object3D = root) => { o.castShadow = o.receiveShadow = true; to.add(o); return o; };

  // ---------------------------------------------------------------- the car without its own helmet and hoop
  const swaps: { mesh: T.Mesh; full: T.BufferGeometry; open: T.BufferGeometry }[] = [], skin: T.Mesh[] = [], ownHead = car.getObjectByName('RaceHelmet');
  car.traverse((o) => {
    const mesh = o as T.Mesh;
    if (!mesh.isMesh || !mesh.geometry.index || /wheel|flap/.test(o.name + o.parent?.name)) return;
    const size = new T.Vector3(), mid = new T.Vector3();
    if ((mesh.material as T.Material).name === 'Team') skin.push(mesh);
    swaps.push({ mesh, full: mesh.geometry, open: without(mesh.geometry, (b) => {
      b.getSize(size); b.getCenter(mid);
      const head = Math.abs(mid.x) < 0.02 && b.max.y > 0.86 && b.min.z < 0 && b.max.z > 0.05 && b.max.z < 0.32 && size.x > 0.2 && size.x < 0.42;
      const hoop = k !== 2 && b.max.y > 0.93 && b.max.y < 0.996 && b.max.z < 0.4 && b.min.z > -0.6 && b.min.z < -0.05 && size.x > 0.06;
      return head || hoop;
    }, k === 2 ? (v) => v.y > 0.735 && v.z < 0.34 && (v.z < -0.1 || Math.abs(v.x) > 0.19) : undefined) });
  });

  // ---------------------------------------------------------------- halo
  {
    const { g, length } = sweep(hoops[k], 0.037, 0.03, 0.95), W = 4096, H = 432, px = W / length, mid = W / 2;
    const map = sign(W, H, (p) => {
      weave(p, W, H);
      const y = H / 2, half = 0.135 * px;
      // the panel at the top of the arch carries the team
      p.fillStyle = paint; p.beginPath(); p.moveTo(mid - half - 60, 0); p.lineTo(mid + half + 60, 0); p.lineTo(mid + half, H); p.lineTo(mid - half, H); p.fill();
      p.fillStyle = '#f4f5f6'; for (const e of [-1, 1]) { p.beginPath(); p.moveTo(mid + e * (half + 60), 0); p.lineTo(mid + e * (half + 84), 0); p.lineTo(mid + e * (half + 24), H); p.lineTo(mid + e * half, H); p.fill(); }
      lettering(p, 92, 850); p.textAlign = 'center'; p.fillStyle = light; p.fillText(teamName(k, team).toUpperCase(), mid, y + 16, half * 1.8);
      [[-0.33, 74], [0.33, 74], [-0.64, 78], [0.64, 78], [-0.92, 72], [0.92, 72]].forEach(([at, size], i) => { if (Math.abs(at) < length / 2 - 0.08) brand(p, team + i * 3 + (i >> 1), mid + at * px, y, size); });
      if (h.wet) for (let i = 0; i < 2600; i++) {
        const x = Math.random() * W, v = Math.random() * H, r = 1 + Math.random() ** 3 * 5;
        p.fillStyle = '#05060866'; p.beginPath(); p.ellipse(x, v + r * 0.3, r * 1.15, r, 0, 0, 7); p.fill();
        p.fillStyle = `rgba(205,215,225,${0.25 + Math.random() * 0.4})`; p.beginPath(); p.arc(x - r * 0.2, v - r * 0.3, r * 0.5, 0, 7); p.fill();
      }
    }, 16);
    add(new T.Mesh(g, gloss(new T.MeshStandardMaterial({ map, roughness: h.wet ? 0.2 : 0.3, metalness: 0.05 }))));
  }

  // ---------------------------------------------------------------- helmet
  if (!ownHead) {
    const rings = [[0, 0.099, 0.131, 0.117], [0.008, 0.112, 0.151, 0.129], [0.017, 0.117, 0.155, 0.136], [0.046, 0.122, 0.156, 0.146], [0.093, 0.125, 0.15, 0.151], [0.125, 0.124, 0.145, 0.148], [0.149, 0.12, 0.137, 0.14], [0.175, 0.109, 0.123, 0.126], [0.197, 0.092, 0.101, 0.107], [0.216, 0.064, 0.072, 0.076], [0.226, 0.037, 0.043, 0.045], [0.231, 1e-4, 1e-4, 1e-4]];
    const pos: number[] = [], uv: number[] = [], index: number[] = [], S = 56;
    rings.forEach(([y, w, front, back], j) => { for (let n = 0; n <= S; n++) {
      const a = ((2 * n) / S - 1) * Math.PI, q = Math.cos(a);
      pos.push(-Math.sin(a) * w, y, -q * (q > 0 ? front : back)); uv.push(n / S, y / 0.231);
      if (n && j) { const v = pos.length / 3 - 1; index.push(v - S - 2, v - S - 1, v, v - S - 2, v, v - 1); }
    } });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
    const shell = add(new T.Mesh(g, gloss(new T.MeshPhysicalMaterial({ map: sign(ART_W, ART_H, (p) => paintHelmet(p, c.look, k, team)), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }))));
    shell.position.set(0, topY - 0.232, topZ + 0.45);
  }

  // ---------------------------------------------------------------- number and names on the bodywork
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0);
  /** Lay a print on the paint. `turn` rotates it on the car, `long` runs forward. */
  function decal(x: number, z: number, wide: number, long: number, w: number, hgt: number, draw: (p: Pen) => void) {
    const g = new T.PlaneGeometry(wide, long, 10, 8), at = g.getAttribute('position');
    let y = NaN;
    for (let i = 0; i < at.count; i++) {
      const X = x + at.getX(i), Z = z - at.getY(i);
      ray.set(new T.Vector3(X, 1.4, Z), down);
      const hit = ray.intersectObjects(skin, false).find((q) => q.normal && q.normal.y > 0.12 && q.point.y < topY - 0.1);
      y = hit ? hit.point.y : y;
      at.setXYZ(i, X, y + 0.004, Z);
    }
    if (!Number.isFinite(y)) return;
    for (let i = 0; i < at.count; i++) if (!Number.isFinite(at.getY(i))) at.setY(i, y);
    g.computeVertexNormals();
    const m = add(new T.Mesh(g, gloss(new T.MeshStandardMaterial({ map: sign(w, hgt, draw, 16), transparent: true, depthWrite: false, roughness: 0.32, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))));
    m.castShadow = false; m.renderOrder = 1;
  }
  const front = car.getObjectByName('wheel_FL')!.position, nose = front.z + (k === 4 ? 0.47 : 0.32);
  // the halo post stands in the middle, so the digits keep clear of it
  decal(0, nose, 0.3, 0.34, 512, 340, (p) => {
    lettering(p, 330, 850); p.fillStyle = '#f6f7f8'; p.strokeStyle = '#0b0d12'; p.lineWidth = 22; p.lineJoin = 'round';
    [...number].forEach((d, i, all) => { const x = all.length > 1 ? 256 + (i ? 1 : -1) * 128 : 256; p.textAlign = 'center'; p.strokeText(d, x, 180, 200); p.fillText(d, x, 180, 200); });
  });

  // ---------------------------------------------------------------- steering wheel
  const hub = new T.Group(), rim = new T.Group(), rubber = new T.MeshStandardMaterial({ color: 0x16181c, roughness: 0.82 });
  hub.position.set(0, topY - 0.16, topZ + 0.13); hub.rotation.x = -0.62; hub.add(rim); root.add(hub);
  const shape = new T.Shape();
  [[-0.088, 0.066], [0.088, 0.066], [0.116, 0.056], [0.128, 0.03], [0.124, -0.035], [0.106, -0.058], [0.07, -0.05], [0.05, -0.068], [-0.05, -0.068], [-0.07, -0.05], [-0.106, -0.058], [-0.124, -0.035], [-0.128, 0.03], [-0.116, 0.056]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  const body = new T.ExtrudeGeometry(shape, { depth: 0.016, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }).translate(0, 0, -0.02);
  add(new T.Mesh(body, new T.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.5, metalness: 0.2 })), rim);
  add(new T.Mesh(mergeGeometries([-1, 1].map((e) => new T.CapsuleGeometry(0.0165, 0.075, 6, 14).translate(e * 0.126, -0.002, -0.008))), rubber), rim);
  add(new T.Mesh(new RoundedBoxGeometry(0.19, 0.011, 0.012, 2, 0.004).translate(0, 0.071, -0.008), new T.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2 })), rim);
  const face = sign(1024, 560, (p) => {
    const dot = (x: number, y: number, r: number, col: string, word: string, ink = '#fff') => {
      p.fillStyle = '#07080a'; p.beginPath(); p.arc(x, y, r + 7, 0, 7); p.fill(); p.fillStyle = col; p.beginPath(); p.arc(x, y, r, 0, 7); p.fill();
      lettering(p, r * 0.85, 750); p.textAlign = 'center'; p.fillStyle = ink; p.fillText(word, x, y + 2);
    };
    dot(205, 118, 34, '#18a04a', 'N'); dot(819, 118, 34, '#d3202b', 'PIT'); dot(150, 214, 27, '#2465d8', 'RAD'); dot(874, 214, 27, '#e0b012', 'OT', '#14120a');
    dot(168, 310, 25, '#e8eaee', 'BB', '#101318'); dot(856, 310, 25, '#e8eaee', 'DRK', '#101318'); dot(300, 430, 40, '#24272e', 'DIF'); dot(724, 430, 40, '#24272e', 'ENG'); dot(512, 446, 44, paint, 'STR', light);
    p.strokeStyle = '#ffffff55'; p.lineWidth = 3; for (const x of [300, 724, 512]) for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; p.beginPath(); p.moveTo(x + Math.cos(a) * 54, (x === 512 ? 446 : 430) + Math.sin(a) * 54); p.lineTo(x + Math.cos(a) * 62, (x === 512 ? 446 : 430) + Math.sin(a) * 62); p.stroke(); }
  }, 8);
  const plate = add(new T.Mesh(new T.PlaneGeometry(0.256, 0.14), new T.MeshStandardMaterial({ map: face, transparent: true, roughness: 0.6 })), rim);
  plate.position.z = 0.0015; plate.castShadow = false;
  const screen = document.createElement('canvas'); screen.width = 384; screen.height = 232;
  const pen = screen.getContext('2d')!, glow = new T.CanvasTexture(screen);
  glow.colorSpace = T.SRGBColorSpace; glow.anisotropy = 8;
  const lcd = add(new T.Mesh(new T.PlaneGeometry(0.112, 0.0677), new T.MeshBasicMaterial({ map: glow, color: new T.Color(1.5, 1.5, 1.5) })), rim);
  lcd.position.set(0, 0.02, 0.003); lcd.castShadow = lcd.receiveShadow = false;

  // ---------------------------------------------------------------- gloves and sleeves
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }), black = new T.Color(0x191b21), pale = new T.Color(0xdfe1e4), suit = new T.Color(0x202329);
  const sleeves: { arm: T.Mesh; wrist: T.Vector3; elbow: T.Vector3 }[] = [];
  const bits: T.BufferGeometry[] = [];
  for (const e of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = 0.034 - i * 0.0215, r = i === 3 ? 0.0092 : 0.0106;
      bits.push(...rod([e * 0.119, y - 0.002, -0.031], [e * 0.147, y, -0.018], r, black), ...rod([e * 0.147, y, -0.018], [e * 0.152, y - 0.001, 0.012], r * 1.06, i === 1 || i === 2 ? color : black));
    }
    const palm = tint(new T.SphereGeometry(1, 18, 12).scale(0.021, 0.047, 0.027).rotateZ(e * -0.1).translate(e * 0.152, -0.002, 0.023), black);
    bits.push(palm, ...rod([e * 0.148, 0.016, 0.032], [e * 0.124, 0.034, 0.024], 0.0125, black, 0.011), ...rod([e * 0.124, 0.034, 0.024], [e * 0.1, 0.037, 0.014], 0.011, black, 0.0098));
    bits.push(...rod([e * 0.155, -0.012, 0.036], [e * 0.16, -0.026, 0.062], 0.0215, black, 0.0245), rod([e * 0.1575, -0.0195, 0.049], [e * 0.16, -0.026, 0.063], 0.0262, pale, 0.0285)[0]);
    const arm = add(new T.Mesh(mergeGeometries([rod([0, 0, 0], [0, 0, 0.16], 0.0262, suit, 0.029)[0], rod([0, 0, 0.16], [0, 0, 0.2], 0.0291, color, 0.0298)[0], rod([0, 0, 0.2], [0, 0, 1], 0.0298, suit, 0.044)[0]]), cloth));
    sleeves.push({ arm, wrist: new T.Vector3(e * 0.16, -0.026, 0.06), elbow: new T.Vector3(e * 0.225, hub.position.y - 0.105, hub.position.z + 0.27) });
  }

  add(new T.Mesh(mergeGeometries(bits), cloth), rim);

  // ---------------------------------------------------------------- mirrors
  const glass = gloss(new T.MeshStandardMaterial({ color: 0xc9d2da, metalness: 1, roughness: 0.03 }));
  const frames: T.BufferGeometry[] = [], panes: T.BufferGeometry[] = [];
  const mirrorAt = [[], [0.476, 0.753, -0.207], [0.43, 0.705, -0.3], [0.476, 0.753, -0.207], [0.513, 0.74, -0.4375]][k];
  if (k === 2) add(new T.Mesh(mergeGeometries(rod([0, 0.94, -0.378], [0, 0.61, -0.52], 0.019, black, 0.024)), cloth));
  for (const e of [-1, 1]) {
    const [x, y, z] = mirrorAt, wide = k === 4 ? 0.168 : 0.15;
    if (k === 2) {
      const shellPaint = gloss(new T.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.3 }));
      add(new T.Mesh(new RoundedBoxGeometry(0.178, 0.082, 0.055, 3, 0.018).translate(e * x, y, z - 0.03), shellPaint));
      add(new T.Mesh(mergeGeometries(rod([e * 0.4, y - 0.03, z - 0.03], [e * 0.29, 0.56, z - 0.06], 0.008, black)), cloth));
    }
    frames.push(new RoundedBoxGeometry(wide + 0.012, 0.074, 0.006, 2, 0.003).translate(e * x, y, z));
    // a slightly domed glass, aimed so the driver sees the road behind
    const dome = new T.PlaneGeometry(wide, 0.062, 8, 4), n = dome.getAttribute('normal'), at = dome.getAttribute('position'), v = new T.Vector3();
    for (let i = 0; i < n.count; i++) { v.set(-e * 0.3 + at.getX(i) * 1.5, 0.235 + at.getY(i) * 1.5, 1).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    panes.push(dome.translate(e * x, y, z + 0.0042));
  }
  add(new T.Mesh(mergeGeometries(frames), rubber));
  const pane = add(new T.Mesh(mergeGeometries(panes), glass));
  pane.castShadow = pane.receiveShadow = false;

  // ---------------------------------------------------------------- covers over the front tyres
  const covers: { cover: T.Group; wheel: T.Object3D }[] = [];
  if (k === 4) for (const [name, e] of [['wheel_FL', -1], ['wheel_FR', 1]] as const) {
    const wheel = car.getObjectByName(name)!, cover = new T.Group(), r = 0.384, from = 0.62, to = 1.9;
    const strip = new T.Shape().absarc(0, 0, r + 0.012, from, to, false).absarc(0, 0, r, to, from, true);
    const flap = new T.ExtrudeGeometry(strip, { depth: 0.115, bevelEnabled: false, curveSegments: 22 }).rotateY(-Math.PI / 2).translate(e > 0 ? 0.015 : 0.1, 0, 0); // toward the car
    add(new T.Mesh(mergeGeometries([tint(flap, black), ...rod([-e * 0.13, 0.1, 0.1], [-e * 0.13, r * 0.82, 0.14], 0.012, black)]), cloth), cover);
    cover.position.copy(wheel.position); root.add(cover); covers.push({ cover, wheel });
  }
  car.add(root);

  // ---------------------------------------------------------------- moving parts
  const box = new Gearbox(k), axis = new T.Vector3(0, 0, 1), wrist = new T.Vector3();
  let turn = 0, drawn = '', wait = 0;
  function display() {
    const a = h.you, gear = a.lane === 2 || a.v < 0.6 ? 'N' : String(box.gear), kmh = Math.round(Math.abs(a.v) * 3.6), soc = Math.round(a.soc * 100), n = Math.max(0, Math.min(15, Math.floor(((box.rpm - 0.62) / 0.35) * 15))), id = [gear, kmh, soc, n].join();
    if (id === drawn) return;
    drawn = id;
    const p = pen;
    p.fillStyle = '#04060a'; p.fillRect(0, 0, 384, 232);
    for (let i = 0; i < 15; i++) { p.fillStyle = i < n ? ['#2dff5a', '#ff3040', '#b060ff'][Math.floor(i / 5)] : '#262a32'; p.beginPath(); p.arc(24 + i * 24, 15, 8.5, 0, 7); p.fill(); }
    p.fillStyle = n > 13 ? '#5a2bd0' : '#10151f'; p.fillRect(134, 34, 116, 190);
    p.textAlign = 'center'; p.fillStyle = '#fff'; lettering(p, 170, 800); p.fillText(gear, 192, 134);
    lettering(p, 22, 600); p.fillStyle = '#7fd6ff'; p.fillText('KM/H', 66, 52); p.fillText(k === 4 ? 'BAT' : 'LAP', 318, 52);
    lettering(p, 62, 750); p.fillStyle = '#fff'; p.fillText(String(kmh), 66, 98, 118); p.fillStyle = '#ffd21f'; p.fillText(k === 4 ? String(soc) : String(Math.max(1, Math.floor(a.s / h.road.L) + 1)), 318, 98, 118);
    p.fillStyle = '#1d2430'; p.fillRect(12, 150, 110, 30); p.fillRect(262, 150, 110, 30);
    p.fillStyle = '#35d04f'; p.fillRect(12, 150, 110 * Math.max(0, a.pedal), 30); p.fillStyle = a.boost ? '#ffd21f' : '#38a0ff'; p.fillRect(262, 150, 110 * (k === 4 ? a.soc : box.rpm), 30);
    lettering(p, 24, 650); p.fillStyle = '#cfd4dc'; p.fillText('P' + h.position(), 66, 206); p.fillText(String(Math.round(a.life)) + '%', 318, 206);
    glow.needsUpdate = true;
  }
  display();
  return {
    update(dt: number, on: boolean, steer: number) {
      const a = h.you;
      box.update(h.clock < 0 ? 0 : a.v, a.lane ? 0.35 : Math.max(0, a.pedal), dt);
      if (root.visible !== on) { root.visible = on; for (const s of swaps) s.mesh.geometry = on ? s.open : s.full; }
      if (!on) return;
      turn += (-steer * (0.62 + 0.5 / (1 + a.v * 0.06)) - turn) * (dt > 0 ? 1 - Math.exp(-dt * 16) : 1);
      rim.quaternion.setFromAxisAngle(axis, turn);
      for (const { arm, wrist: w, elbow } of sleeves) {
        wrist.copy(w).applyQuaternion(rim.quaternion).applyQuaternion(hub.quaternion).add(hub.position);
        arm.position.copy(wrist); arm.scale.z = wrist.distanceTo(elbow);
        arm.quaternion.setFromUnitVectors(axis, w.copy(elbow).sub(wrist).normalize()); w.set(elbow.x < 0 ? -0.16 : 0.16, -0.026, 0.06);
      }
      for (const { cover, wheel } of covers) cover.rotation.y = wheel.rotation.y;
      wait -= dt;
      if (wait <= 0) { wait = 0.1; display(); }
    },
    dispose() { for (const m of shiny) probeMaterials.delete(m); for (const s of swaps) { s.mesh.geometry = s.full; s.open.dispose(); } },
  };
}
