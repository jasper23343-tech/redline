import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ModelConfig } from './config';
import type { CarTelemetryEx } from './Vehicle';
import {
  boxUV, carbonMaterial, suedeMaterial, stitchedSuede, windowNetTexture, switchPanelTexture, glassMaterial,
} from './materials';

/**
 * Procedural GT3 interior that replaces the road car's: carbon dash with a display hood,
 * suede A-pillars, header and roof liner, door cards, bulkhead, tunnel and switch panel,
 * a bucket seat with harness, a padded roll cage, window net and a rectangular GT3 wheel
 * with an LCD and LED shift lights. For an open-top shell (the placeholder spider) it also
 * builds the hard top: painted roof, side and rear glass.
 *
 * Static parts are merged per material (a dozen draw calls); the wheel is its own group.
 * Everything is in car space: x right, y up, -z forward, origin on the ground.
 */

type V3 = [number, number, number];
const v = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);

// ------------------------------------------------------------------ geometry helpers

class Batch {
  private readonly parts = new Map<string, THREE.BufferGeometry[]>();
  add(key: string, geo: THREE.BufferGeometry, m?: THREE.Matrix4, uv = true) {
    if (m) geo.applyMatrix4(m);
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (uv) g = boxUV(g);
    else if (!g.attributes.normal) g.computeVertexNormals();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const list = this.parts.get(key) ?? [];
    list.push(g);
    this.parts.set(key, list);
  }
  build(mats: Record<string, THREE.Material>, parent: THREE.Object3D, shadows: boolean) {
    for (const [key, list] of this.parts) {
      const geo = mergeGeometries(list, false);
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, mats[key]);
      mesh.name = 'cockpit_' + key;
      mesh.castShadow = shadows && key !== 'glass' && key !== 'net';
      mesh.receiveShadow = shadows;
      parent.add(mesh);
    }
  }
}

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
function at(pos: V3, rx = 0, ry = 0, rz = 0, s: V3 = [1, 1, 1]): THREE.Matrix4 {
  return new THREE.Matrix4().compose(v(pos), Q.setFromEuler(E.set(rx, ry, rz)), v(s));
}

/** rounded box centred on the origin */
function rbox(w: number, h: number, d: number, r = 0.006): THREE.BufferGeometry {
  const bs = Math.min(r, w / 4, h / 4, d / 4);
  if (bs <= 0.0005) return new THREE.BoxGeometry(w, h, d);
  const x = w / 2 - bs, y = h / 2 - bs, c = Math.min(bs, x, y) * 0.8;
  const s = new THREE.Shape();
  s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.quadraticCurveTo(x, -y, x, -y + c);
  s.lineTo(x, y - c); s.quadraticCurveTo(x, y, x - c, y); s.lineTo(-x + c, y);
  s.quadraticCurveTo(-x, y, -x, y - c); s.lineTo(-x, -y + c); s.quadraticCurveTo(-x, -y, -x + c, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bs, bevelEnabled: true, bevelSize: bs, bevelThickness: bs, bevelSegments: 2, curveSegments: 3 });
  g.translate(0, 0, -(d - 2 * bs) / 2);
  return g;
}

/** profile in the (z, y) plane extruded along x from x0 to x1 */
function extrudeZY(profile: Array<[number, number]>, x0: number, x1: number, bevel = 0.004): THREE.BufferGeometry {
  const s = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: x1 - x0 - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6,
  });
  // rotation about y: shape -x -> car z, shape y -> car y, extrusion z -> car x
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x0 + bevel, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1));
  return g;
}

/** flat polygon given in car space (roughly planar), triangulated in its best-fit plane */
function panel(pts: V3[], thickness = 0): THREE.BufferGeometry {
  const P = pts.map(v);
  const n = new THREE.Vector3();
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y);
  }
  n.normalize();
  const t = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(n).normalize() : new THREE.Vector3(1, 0, 0).cross(n).normalize();
  const b = n.clone().cross(t);
  const p2 = P.map((p) => new THREE.Vector2(p.dot(t), p.dot(b)));
  const tris = THREE.ShapeUtils.triangulateShape(p2, []);
  const pos: number[] = [];
  const push = (p: THREE.Vector3) => pos.push(p.x, p.y, p.z);
  for (const [i, j, k] of tris) {
    // keep the winding consistent with the polygon normal
    const e1 = P[j].clone().sub(P[i]), e2 = P[k].clone().sub(P[i]);
    if (e1.cross(e2).dot(n) >= 0) { push(P[i]); push(P[j]); push(P[k]); } else { push(P[i]); push(P[k]); push(P[j]); }
  }
  if (thickness > 0) {
    const off = n.clone().multiplyScalar(-thickness);
    const n0 = pos.length;
    for (let i = 0; i < n0; i += 9) {
      const a = new THREE.Vector3(pos[i], pos[i + 1], pos[i + 2]).add(off);
      const bb = new THREE.Vector3(pos[i + 3], pos[i + 4], pos[i + 5]).add(off);
      const c = new THREE.Vector3(pos[i + 6], pos[i + 7], pos[i + 8]).add(off);
      push(a); push(c); push(bb);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function tube(points: V3[], r: number, radial = 10, closed = false): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(v), closed, 'centripetal');
  const len = curve.getLength();
  return new THREE.TubeGeometry(curve, Math.max(4, Math.ceil(len / 0.03)), r, radial, closed);
}

function capsule(a: V3, b: V3, r: number): THREE.BufferGeometry {
  const A = v(a), B = v(b);
  const len = A.distanceTo(B);
  const g = new THREE.CapsuleGeometry(r, len, 4, 12);
  const dir = B.clone().sub(A).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return g;
}

const mirrorX = (p: V3): V3 => [-p[0], p[1], p[2]];

// ------------------------------------------------------------------ displays

class Lcd {
  readonly texture: THREE.Texture | null;
  private readonly g: CanvasRenderingContext2D | null;
  private last = '';
  constructor(readonly w: number, readonly h: number) {
    if (typeof document === 'undefined') { this.texture = null; this.g = null; return; }
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    this.g = c.getContext('2d');
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    this.texture = t;
  }
  draw(key: string, fn: (g: CanvasRenderingContext2D) => void) {
    if (!this.g || !this.texture || key === this.last) return;
    this.last = key;
    fn(this.g);
    this.texture.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ cockpit

export interface CockpitMaterials {
  paint: THREE.Material;
}

const LED_COUNT = 10;

export class Cockpit {
  readonly group = new THREE.Group();
  /** rotating steering wheel (column axis = local z) */
  readonly wheel = new THREE.Group();
  private readonly wheelSpin = new THREE.Group();
  private readonly leds: THREE.InstancedMesh;
  private readonly ledColors: THREE.Color[] = [];
  private readonly wheelLcd = new Lcd(256, 128);
  private readonly dashLcd = new Lcd(256, 112);
  private lcdT = 0;
  private dashT = 0;
  private flash = 0;
  units: 'kmh' | 'mph' = 'kmh';
  /** materials whose look depends on the camera (glass gets lighter from inside) */
  readonly glass: THREE.MeshPhysicalMaterial;
  readonly sideGlass: THREE.MeshPhysicalMaterial;

  constructor(cfg: ModelConfig, mats: CockpitMaterials, shadows = true) {
    this.group.name = 'gt3-cockpit';
    const c = cfg.cabin;
    const hw = c.halfWidth - 0.065;      // inner wall
    const floorY = c.floorY + 0.02;
    const eye = cfg.eye;
    const dx = eye[0];                   // driver centre line

    this.glass = glassMaterial(0x161c22, 0.2);
    this.sideGlass = glassMaterial(0x10151a, 0.28);
    const matCarbon = carbonMaterial(false);
    const matCarbonGloss = carbonMaterial(true);
    const matSuede = suedeMaterial();
    const matSuedeDark = suedeMaterial(0xb8b8bc);
    const matCage = new THREE.MeshPhysicalMaterial({ color: 0xc9ccd0, roughness: 0.42, metalness: 0.05, clearcoat: 0.3, clearcoatRoughness: 0.4 });
    const matPad = new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.92 });
    const matMetal = new THREE.MeshStandardMaterial({ color: 0x6d7076, roughness: 0.38, metalness: 1 });
    const matStrap = new THREE.MeshStandardMaterial({ color: 0xb3141b, roughness: 0.8 });
    const matSuit = new THREE.MeshPhysicalMaterial({ color: 0x1d2230, roughness: 0.85, sheen: 0.6, sheenColor: new THREE.Color(0x404860) });
    const matRed = new THREE.MeshStandardMaterial({ color: 0xc0151b, roughness: 0.45, metalness: 0.1 });
    const matRubber = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.9 });
    const net = windowNetTexture();
    const matNet = new THREE.MeshStandardMaterial({
      color: net ? 0xffffff : 0x111111, map: net ?? undefined, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, roughness: 0.9,
    });
    if (net) { net.repeat.set(1 / 0.16, 1 / 0.16); }
    const panelTex = switchPanelTexture();
    const matPanel = new THREE.MeshStandardMaterial({ color: 0xffffff, map: panelTex ?? undefined, roughness: 0.5, emissive: 0xffffff, emissiveMap: panelTex ?? undefined, emissiveIntensity: 0.08 });
    const matMirror = new THREE.MeshPhysicalMaterial({ color: 0x9aa0a6, metalness: 1, roughness: 0.04 });

    const B = new Batch();

    // ---------------- hard top for an open-top shell: painted roof + liner, side and rear glass
    if (c.hardtop) this.hardTop(B, cfg);

    // ---------------- dash: carbon shelf under the windscreen with a rounded lip
    const sb = c.screenBase;
    B.add('carbon', extrudeZY([
      [sb[0] - 0.06, floorY + 0.3], [sb[0] - 0.06, sb[1] - 0.02], [-0.72, sb[1] - 0.012], [-0.66, sb[1] - 0.03],
      [-0.635, sb[1] - 0.07], [-0.625, 0.70], [-0.65, 0.6], [-0.74, 0.52], [sb[0] - 0.06, 0.5],
    ], -hw, hw, 0.006));
    // display hood in front of the driver
    B.add('carbon', extrudeZY([[-0.8, sb[1] - 0.02], [-0.8, sb[1] + 0.07], [-0.68, sb[1] + 0.095], [-0.63, sb[1] + 0.078], [-0.625, sb[1] + 0.06], [-0.645, sb[1] - 0.03]],
      dx - 0.13, dx + 0.13, 0.005));
    // dash display (facing the driver, under the hood)
    const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.07), new THREE.MeshBasicMaterial({ color: 0xffffff, map: this.dashLcd.texture ?? undefined, toneMapped: false }));
    dashScreen.position.set(dx, sb[1] + 0.035, -0.62);
    dashScreen.rotation.x = -0.32;
    dashScreen.name = 'dash_display';
    this.group.add(dashScreen);
    // centre stack with the switch panel
    B.add('carbon', rbox(0.27, 0.3, 0.16, 0.01), at([0, 0.6, -0.69]));
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), matPanel);
    sw.position.set(0, 0.64, -0.608);
    sw.rotation.x = -0.25;
    sw.name = 'switch_panel';
    this.group.add(sw);
    // tunnel
    B.add('carbon', rbox(0.22, 0.2, 1.25, 0.02), at([0, floorY + 0.1, -0.35]));
    // vents on the dash ends
    for (const s of [-1, 1]) B.add('rubber', rbox(0.1, 0.045, 0.02, 0.008), at([s * (hw - 0.09), sb[1] - 0.07, -0.63]));

    // ---------------- floor, kick panels, door cards, bulkhead
    B.add('carbon', new THREE.BoxGeometry(2 * hw, 0.02, c.rearZ - sb[0] + 0.1), at([0, floorY - 0.01, (c.rearZ + sb[0]) / 2]));
    for (const s of [-1, 1]) {
      const x = s * hw;
      const door: V3[] = [[x, floorY, -0.66], [x, floorY, c.rearZ], [x, 0.93, c.rearZ], [x, 0.9, 0.1], [x, 0.865, -0.3], [x, 0.87, -0.66]];
      B.add('carbon', panel(s < 0 ? door : door.slice().reverse(), 0.012));
      const kick: V3[] = [[x, floorY, sb[0] - 0.05], [x, floorY, -0.66], [x, 0.84, -0.66], [x, 0.84, sb[0] - 0.05]];
      B.add('carbon', panel(s < 0 ? kick : kick.slice().reverse(), 0.01));
      // armrest pad and door pull
      B.add('suede', rbox(0.07, 0.05, 0.42, 0.015), at([x - s * 0.03, 0.66, -0.12]));
      B.add('strap', rbox(0.012, 0.03, 0.16, 0.004), at([x - s * 0.02, 0.76, -0.38]));
    }
    // rear bulkhead with a small window to the rear screen
    {
      const s = new THREE.Shape();
      // follows the side-window line: the roof narrows behind the seats, so square top corners poke through the body
      s.moveTo(-hw, floorY); s.lineTo(hw, floorY); s.lineTo(hw, 0.9); s.lineTo(0.72, 0.97); s.lineTo(0.6, 1.11);
      s.lineTo(-0.6, 1.11); s.lineTo(-0.72, 0.97); s.lineTo(-hw, 0.9); s.lineTo(-hw, floorY);
      const hole = new THREE.Path();
      hole.moveTo(-0.32, 0.95); hole.lineTo(-0.32, 1.09); hole.lineTo(0.32, 1.09); hole.lineTo(0.32, 0.95); hole.lineTo(-0.32, 0.95);
      s.holes.push(hole);
      B.add('carbon', new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false }), at([0, 0, c.rearZ]));
    }

    // ---------------- A-pillar trims, header, mirror
    for (const s of [-1, 1]) {
      const pts: V3[] = [[0.705, 0.84, -0.79], [0.69, 0.9, -0.67], [0.66, 0.98, -0.55], [0.625, 1.05, -0.44], [0.585, 1.11, -0.34], [0.545, 1.155, -0.27]];
      B.add('suede', tube(pts.map((p) => [s * (p[0] - 0.035), p[1] - 0.012, p[2] + 0.03] as V3), 0.032, 8));
    }
    B.add('suede', rbox(1.0, 0.05, 0.1, 0.02), at([0, 1.145, -0.255]));
    B.add('carbon', rbox(0.26, 0.055, 0.03, 0.01), at([0, 1.085, -0.335], -0.2));
    B.add('carbon', rbox(0.03, 0.06, 0.03, 0.005), at([0, 1.125, -0.3]));
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.04), matMirror);
    mirror.position.set(0, 1.085, -0.318);
    mirror.rotation.x = 0.15;
    mirror.name = 'rear_mirror';
    this.group.add(mirror);

    // ---------------- roll cage (satin paint), foam padding where the driver's head is
    const cr = 0.021;
    const cageL = (p: V3[]) => { B.add('cage', tube(p, cr, 10)); B.add('cage', tube(p.map(mirrorX), cr, 10)); };
    const frontLeg: V3[] = [[-0.7, floorY + 0.02, -0.86], [-0.7, 0.62, -0.83], [-0.68, 0.86, -0.72], [-0.645, 0.97, -0.58], [-0.6, 1.06, -0.44], [-0.55, 1.12, -0.31]];
    cageL(frontLeg);
    B.add('cage', tube([[-0.55, 1.12, -0.31], [-0.5, 1.135, -0.27], [0, 1.15, -0.26], [0.5, 1.135, -0.27], [0.55, 1.12, -0.31]], cr, 10));
    const mainHoop: V3[] = [[-0.73, floorY + 0.02, 0.43], [-0.72, 0.86, 0.43], [-0.66, 1.05, 0.42], [-0.5, 1.13, 0.41], [0, 1.155, 0.41], [0.5, 1.13, 0.41], [0.66, 1.05, 0.42], [0.72, 0.86, 0.43], [0.73, floorY + 0.02, 0.43]];
    B.add('cage', tube(mainHoop, cr, 10));
    const roofRail: V3[] = [[-0.55, 1.12, -0.31], [-0.575, 1.14, -0.1], [-0.585, 1.14, 0.15], [-0.6, 1.1, 0.42]];
    cageL(roofRail);
    cageL([[-0.7, 0.6, -0.83], [-0.72, 0.62, -0.2], [-0.725, 0.6, 0.43]]);           // door bar
    B.add('cage', tube([[-0.7, 0.34, -0.85], [-0.725, 0.82, 0.43]], cr, 10));          // driver-side X bar
    B.add('cage', tube([[-0.5, 1.13, 0.41], [0.72, 0.3, 0.43]], cr, 10));             // main hoop diagonal
    B.add('cage', tube([[-0.72, 0.62, 0.43], [0.72, 0.62, 0.43]], cr, 10));           // harness bar
    // foam padding
    B.add('pad', tube([[-0.578, 1.14, -0.16], [-0.586, 1.14, 0.12], [-0.595, 1.115, 0.34]], 0.036, 12));
    B.add('pad', tube([[-0.665, 0.95, -0.6], [-0.62, 1.04, -0.47], [-0.575, 1.1, -0.36]], 0.034, 12));
    B.add('pad', tube([[-0.71, 0.62, -0.62], [-0.722, 0.62, -0.2], [-0.725, 0.61, 0.2]], 0.034, 12));
    B.add('pad', tube([[-0.45, 1.14, -0.27], [-0.1, 1.15, -0.26]], 0.034, 12));
    for (const s of [-1, 1]) {
      // gussets at the main hoop corners
      B.add('cage', capsule([s * 0.62, 1.07, 0.425], [s * 0.7, 0.98, 0.43], cr * 0.8));
    }

    // ---------------- window net (driver side)
    B.add('net', panel([[-hw + 0.015, 0.9, -0.3], [-hw + 0.015, 0.92, 0.36], [-0.635, 1.1, 0.36], [-0.635, 1.1, -0.1]]), undefined, true);
    B.add('cage', tube([[-0.64, 1.1, -0.12], [-0.64, 1.1, 0.37]], 0.009, 6));

    // ---------------- bucket seat (carbon shell, suede cushions, big head surround)
    const sz = 0.3; // seat back plane z
    B.add('carbon', extrudeZY([[sz + 0.02, 0.28], [sz + 0.03, 1.13], [sz - 0.01, 1.15], [sz - 0.02, 0.3], [0.0, 0.26], [-0.25, 0.3], [-0.26, 0.33], [0.0, 0.3], [sz - 0.03, 0.32]],
      dx - 0.25, dx + 0.25, 0.008));
    for (const s of [-1, 1]) {
      const x = dx + s * 0.25;
      // side wing (shoulders + head) and thigh bolster
      B.add('carbon', panel([[x, 0.3, sz], [x, 1.13, sz], [x, 1.13, 0.1], [x, 0.98, 0.08], [x, 0.86, 0.15], [x, 0.56, 0.16], [x, 0.42, -0.08], [x, 0.33, -0.2]].map((p) => p as V3), 0.012));
      B.add('suede', rbox(0.05, 0.22, 0.2, 0.02), at([dx + s * 0.2, 1.03, 0.19]));       // head pads
      B.add('suede', rbox(0.06, 0.32, 0.12, 0.025), at([dx + s * 0.205, 0.68, 0.24], 0.1)); // side bolsters
      B.add('suede', rbox(0.07, 0.08, 0.36, 0.025), at([dx + s * 0.19, 0.38, -0.02]));
    }
    B.add('suede', rbox(0.34, 0.7, 0.05, 0.02), at([dx, 0.68, sz - 0.04], 0.18));  // back cushion
    B.add('suede', rbox(0.34, 0.05, 0.42, 0.02), at([dx, 0.34, -0.02]));          // seat cushion

    // ---------------- driver body (only seen when looking around) and harness
    B.add('suit', capsule([dx, 0.45, 0.12], [dx, 0.82, 0.2], 0.16), undefined, false);
    B.add('suit', capsule([dx - 0.11, 0.42, 0.02], [dx - 0.11, 0.5, -0.42], 0.075), undefined, false);
    B.add('suit', capsule([dx + 0.11, 0.42, 0.02], [dx + 0.11, 0.5, -0.42], 0.075), undefined, false);
    for (const s of [-1, 1]) {
      B.add('strap', tube([[dx + s * 0.085, 1.0, sz + 0.03], [dx + s * 0.09, 0.97, 0.2], [dx + s * 0.085, 0.92, 0.1], [dx + s * 0.06, 0.78, 0.04], [dx + s * 0.02, 0.6, 0.0]], 0.012, 6));
      B.add('strap', tube([[dx + s * 0.17, 0.33, 0.08], [dx + s * 0.13, 0.42, -0.02], [dx + s * 0.03, 0.47, -0.02]], 0.012, 6));
      B.add('strap', tube([[dx + s * 0.085, 1.0, sz + 0.03], [dx + s * 0.12, 0.92, 0.45], [dx + s * 0.12, 0.62, 0.43]], 0.012, 6));
    }
    B.add('metal', new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20), at([dx, 0.55, -0.02], Math.PI / 2 - 0.3));

    // ---------------- extinguisher on the passenger floor
    B.add('red', capsule([0.36, floorY + 0.1, -0.35], [0.36, floorY + 0.1, -0.05], 0.06));
    B.add('metal', new THREE.CylinderGeometry(0.02, 0.02, 0.06, 12), at([0.36, floorY + 0.1, -0.4], Math.PI / 2));

    B.build({
      carbon: matCarbon, suede: matSuede, cage: matCage, pad: matPad, metal: matMetal, strap: matStrap, suit: matSuit,
      red: matRed, rubber: matRubber, net: matNet, paint: mats.paint, liner: matSuedeDark, glass: this.glass, sideGlass: this.sideGlass,
    }, this.group, shadows);

    // ---------------- steering wheel: column axis tilted ~20 degrees, wheel centre ahead of the eye
    const wc = new THREE.Vector3(dx, eye[1] - 0.26, eye[2] - 0.49);
    this.wheel.position.copy(wc);
    this.wheel.rotation.x = -0.3; // column rises toward the driver, wheel top leans forward
    this.wheel.name = 'gt3-wheel';
    this.group.add(this.wheel);
    this.wheel.add(this.wheelSpin);
    // column into the dash
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.3, 16), matMetal);
    col.rotation.x = Math.PI / 2;
    col.position.z = -0.17;
    this.wheel.add(col);
    const shroud = new THREE.Mesh(rbox(0.09, 0.08, 0.16, 0.02), matCarbon);
    shroud.position.set(0, -0.005, -0.25);
    this.wheel.add(shroud);

    const W = new Batch();
    // centre plate
    const plate = new THREE.Shape();
    const pw = 0.105, ph = 0.07, pr = 0.022;
    plate.moveTo(-pw + pr, -ph); plate.lineTo(pw - pr, -ph); plate.quadraticCurveTo(pw, -ph, pw, -ph + pr);
    plate.lineTo(pw, ph - pr); plate.quadraticCurveTo(pw, ph, pw - pr, ph); plate.lineTo(-pw + pr, ph);
    plate.quadraticCurveTo(-pw, ph, -pw, ph - pr); plate.lineTo(-pw, -ph + pr); plate.quadraticCurveTo(-pw, -ph, -pw + pr, -ph);
    W.add('gloss', new THREE.ExtrudeGeometry(plate, { depth: 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 6 }), at([0, 0, -0.012]));
    // top and bottom bars joining the grips
    W.add('gloss', rbox(0.25, 0.024, 0.02, 0.008), at([0, 0.092, -0.004]));
    W.add('gloss', rbox(0.2, 0.022, 0.02, 0.008), at([0, -0.09, -0.004]));
    // grips (stitched suede, separate mesh for the seam UVs)
    for (const s of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([v([s * 0.112, -0.095, 0]), v([s * 0.14, -0.04, 0.006]), v([s * 0.143, 0.03, 0.006]), v([s * 0.118, 0.1, 0])]);
      const grip = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0185, 14, false), (() => {
        const m = suedeMaterial(0xffffff, 1);
        const st = stitchedSuede();
        if (st) { m.map = st; m.normalMap = null; }
        return m;
      })());
      grip.castShadow = shadows;
      this.wheelSpin.add(grip);
      // paddle behind
      W.add('gloss', rbox(0.05, 0.085, 0.006, 0.01), at([s * 0.1, 0.025, -0.035], 0, 0, s * -0.2));
      // rotary knobs
      W.add('rubber', new THREE.CylinderGeometry(0.011, 0.012, 0.012, 18), at([s * 0.068, -0.05, 0.004], Math.PI / 2));
      W.add('metal', new THREE.CylinderGeometry(0.004, 0.004, 0.014, 8), at([s * 0.068, -0.05, 0.006], Math.PI / 2));
    }
    // buttons with coloured caps
    const btn: Array<[number, number, string]> = [[-0.078, 0.035, 'red'], [-0.078, 0.005, 'btnY'], [-0.078, -0.025, 'btnB'],
      [0.078, 0.035, 'btnW'], [0.078, 0.005, 'btnB'], [0.078, -0.025, 'red'], [-0.022, -0.055, 'btnW'], [0.022, -0.055, 'btnY']];
    for (const [x, y, key] of btn) {
      W.add('rubber', new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 16), at([x, y, 0.002], Math.PI / 2));
      W.add(key, new THREE.CylinderGeometry(0.0068, 0.0068, 0.006, 16), at([x, y, 0.004], Math.PI / 2));
    }
    // hub behind the plate
    W.add('metal', new THREE.CylinderGeometry(0.032, 0.032, 0.05, 20), at([0, 0, -0.04], Math.PI / 2));
    W.build({
      gloss: matCarbonGloss, rubber: matRubber, metal: matMetal, red: matRed,
      btnY: new THREE.MeshStandardMaterial({ color: 0xe0b21a, roughness: 0.4 }),
      btnB: new THREE.MeshStandardMaterial({ color: 0x1f5fd0, roughness: 0.4 }),
      btnW: new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.4 }),
    }, this.wheelSpin, shadows);

    // LCD
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.096, 0.048), new THREE.MeshBasicMaterial({ color: 0xffffff, map: this.wheelLcd.texture ?? undefined, toneMapped: false }));
    lcd.position.set(0, 0.012, 0.0035);
    lcd.name = 'wheel_lcd';
    this.wheelSpin.add(lcd);
    // LED shift lights across the top bar
    const ledGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 12);
    ledGeo.rotateX(Math.PI / 2);
    this.leds = new THREE.InstancedMesh(ledGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), LED_COUNT);
    const ledM = new THREE.Matrix4();
    for (let i = 0; i < LED_COUNT; i++) {
      ledM.makeTranslation(-0.0945 + i * 0.021, 0.092, 0.0075);
      this.leds.setMatrixAt(i, ledM);
      const col = i < 4 ? 0x18ff3a : i < 7 ? 0xff1a10 : 0x2a6bff;
      this.ledColors.push(new THREE.Color(col));
      this.leds.setColorAt(i, new THREE.Color(0x050505));
    }
    this.leds.name = 'shift_leds';
    this.wheelSpin.add(this.leds);
  }

  // ------------------------------------------------------------------ hard top

  private hardTop(B: Batch, cfg: ModelConfig) {
    // Lofted roof skins tuned to the shell: the painted skin starts where the body's header ends,
    // the liner starts at the windscreen top; both overhang the side glass a little.
    const loft = (zs: number[], crown: number[], edgeX: number[], drop: number, up: boolean) => {
      const nx = 14, out: number[] = [];
      const P = (zi: number, xi: number) => {
        const u = (xi / nx) * 2 - 1;
        return [u * edgeX[zi], crown[zi] - drop * u * u, zs[zi]];
      };
      for (let zi = 0; zi < zs.length - 1; zi++) {
        for (let xi = 0; xi < nx; xi++) {
          const a = P(zi, xi), b = P(zi, xi + 1), c = P(zi + 1, xi + 1), d = P(zi + 1, xi);
          if (up) out.push(...a, ...c, ...b, ...a, ...d, ...c);
          else out.push(...a, ...b, ...c, ...a, ...c, ...d);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
      g.computeVertexNormals();
      return g;
    };
    const roofZ = [-0.14, 0.05, 0.2, 0.35, 0.5, 0.64];
    const roofC = [1.243, 1.241, 1.228, 1.21, 1.185, 1.155];
    const roofX = [0.62, 0.635, 0.64, 0.64, 0.635, 0.62];
    B.add('paint', loft(roofZ, roofC, roofX, 0.085, true));
    B.add('liner', loft([-0.3, -0.2, -0.1, 0.05, 0.2, 0.35, 0.5],
      [1.165, 1.2, 1.222, 1.222, 1.21, 1.192, 1.167], [0.53, 0.57, 0.6, 0.625, 0.625, 0.625, 0.62], 0.08, false));
    // side windows: A-pillar, roof edge, rear buttress, door top
    for (const s of [-1, 1]) {
      const win: V3[] = [[0.76, 0.865, -0.64], [0.695, 0.95, -0.6], [0.645, 1.06, -0.45], [0.6, 1.15, -0.27], [0.618, 1.16, 0.0],
        [0.622, 1.14, 0.3], [0.63, 1.115, 0.5], [0.74, 0.97, 0.48], [0.775, 0.925, 0.42], [0.79, 0.89, 0.0], [0.8, 0.86, -0.3]];
      const pts = win.map((p) => [s * p[0], p[1], p[2]] as V3);
      B.add('sideGlass', panel(s < 0 ? pts : pts.slice().reverse()));
    }
    // rear screen from the roof's trailing edge down to the engine deck
    const top: V3[] = [-0.5, -0.25, 0, 0.25, 0.5].map((x) => [x, 1.155 - 0.085 * (x / 0.62) ** 2 - 0.005, 0.638] as V3);
    B.add('glass', panel([...top, [0.44, 1.0, 0.7], [-0.44, 1.0, 0.7]]));
    void cfg;
  }

  // ------------------------------------------------------------------ per frame

  update(t: CarTelemetryEx, dt: number) {
    this.wheelSpin.rotation.z = -t.wheelSteer;

    // shift lights: fill toward the shift point, flash at it
    const shift = t.shiftRpm, start = shift - 2300;
    const atShift = t.rpm >= shift - 20 || t.limiter;
    this.flash = (this.flash + dt * 12) % 2;
    const on = this.flash < 1;
    const off = new THREE.Color(0x050505);
    const tmp = new THREE.Color();
    for (let i = 0; i < LED_COUNT; i++) {
      let lit = t.rpm >= start + ((i + 1) / LED_COUNT) * (shift - start);
      if (t.gear <= 0) lit = false;
      if (atShift) lit = on;
      if (lit) tmp.copy(atShift ? this.ledColors[LED_COUNT - 1] : this.ledColors[i]).multiplyScalar(4);
      else tmp.copy(off);
      this.leds.setColorAt(i, tmp);
    }
    if (this.leds.instanceColor) this.leds.instanceColor.needsUpdate = true;

    this.lcdT += dt;
    if (this.lcdT >= 1 / 15) {
      this.lcdT = 0;
      this.drawWheelLcd(t);
    }
    this.dashT += dt;
    if (this.dashT >= 1 / 5) {
      this.dashT = 0;
      this.drawDash(t);
    }
  }

  /** glass is lighter from the inside so the windscreen does not grey out the view */
  setInterior(inside: boolean) {
    this.glass.opacity = inside ? 0.07 : 0.2;
    this.sideGlass.opacity = inside ? 0.1 : 0.28;
    this.glass.envMapIntensity = inside ? 0.35 : 1.2;
    this.sideGlass.envMapIntensity = inside ? 0.5 : 1.2;
  }

  private drawWheelLcd(t: CarTelemetryEx) {
    const kmh = this.units === 'kmh';
    const spd = Math.round(Math.abs(t.speed) * (kmh ? 3.6 : 2.23694));
    const gear = t.gear < 0 ? 'R' : t.gear === 0 ? 'N' : String(t.gear);
    const rpm = Math.round(t.rpm / 10) * 10;
    const thr = Math.round(t.throttle * 20), brk = Math.round(t.brake * 20);
    const key = `${spd}|${gear}|${rpm}|${thr}|${brk}|${t.tcActive}|${t.absActive}|${t.limiter}`;
    this.wheelLcd.draw(key, (g) => {
      const W = 256, H = 128;
      g.fillStyle = '#020304'; g.fillRect(0, 0, W, H);
      g.textBaseline = 'middle';
      // gear
      g.fillStyle = t.limiter ? '#4aa3ff' : '#ffffff';
      g.font = 'bold 84px "Barlow Semi Condensed", sans-serif';
      g.textAlign = 'center';
      g.fillText(gear, W / 2, 66);
      // speed
      g.textAlign = 'left';
      g.fillStyle = '#f4f4f4';
      g.font = 'bold 40px "Barlow Semi Condensed", sans-serif';
      g.fillText(String(spd), 8, 56);
      g.fillStyle = '#8c939c';
      g.font = '16px "Barlow Semi Condensed", sans-serif';
      g.fillText(kmh ? 'KM/H' : 'MPH', 10, 86);
      // rpm
      g.textAlign = 'right';
      g.fillStyle = '#f4f4f4';
      g.font = 'bold 30px "Barlow Semi Condensed", sans-serif';
      g.fillText(String(rpm), W - 8, 52);
      g.fillStyle = '#8c939c';
      g.font = '16px "Barlow Semi Condensed", sans-serif';
      g.fillText('RPM', W - 10, 86);
      // assists
      g.textAlign = 'left';
      g.font = 'bold 15px "Barlow Semi Condensed", sans-serif';
      g.fillStyle = t.tcActive ? '#ffb020' : '#3a3f46'; g.fillText('TC', 8, 14);
      g.fillStyle = t.absActive ? '#ffb020' : '#3a3f46'; g.fillText('ABS', 34, 14);
      g.textAlign = 'right';
      g.fillStyle = '#8c939c'; g.fillText('BB 57.0', W - 8, 14);
      // pedal bars
      g.fillStyle = '#12161b'; g.fillRect(8, H - 14, 240, 4); g.fillRect(8, H - 7, 240, 4);
      g.fillStyle = '#2bd94f'; g.fillRect(8, H - 14, 12 * thr, 4);
      g.fillStyle = '#ff3b30'; g.fillRect(8, H - 7, 12 * brk, 4);
    });
  }

  private drawDash(t: CarTelemetryEx) {
    const heat = t.brakeHeat.map((h) => Math.round(Math.min(1, h / 3) * 10));
    const key = `${heat.join(',')}|${t.gear}|${t.tcActive}|${t.absActive}|${Math.round(t.rpm / 250)}`;
    this.dashLcd.draw(key, (g) => {
      const W = 256, H = 112;
      g.fillStyle = '#030405'; g.fillRect(0, 0, W, H);
      // rpm arc bar
      const f = Math.min(1, t.rpm / t.maxRpm);
      g.fillStyle = '#1a1f26'; g.fillRect(8, 8, 240, 10);
      g.fillStyle = f > t.shiftRpm / t.maxRpm ? '#4aa3ff' : f > 0.8 ? '#ff3b30' : '#e8e8e8';
      g.fillRect(8, 8, 240 * f, 10);
      g.textBaseline = 'middle';
      g.font = 'bold 15px "Barlow Semi Condensed", sans-serif';
      const rows: Array<[string, string]> = [['WATER', '88'], ['OIL', '104'], ['FUEL', '64.0']];
      rows.forEach(([k, val], i) => {
        g.textAlign = 'left'; g.fillStyle = '#7d858f'; g.fillText(k, 10, 36 + i * 22);
        g.textAlign = 'right'; g.fillStyle = '#e8e8e8'; g.fillText(val, 100, 36 + i * 22);
      });
      // brake temperature bars FL FR / RL RR
      const cols = ['#2bd94f', '#ffd21a', '#ff7a1a', '#ff3b30'];
      for (let i = 0; i < 4; i++) {
        const x = 140 + (i % 2) * 54, y = 30 + Math.floor(i / 2) * 36;
        g.fillStyle = '#12161b'; g.fillRect(x, y, 46, 26);
        const h = heat[i];
        g.fillStyle = cols[Math.min(3, Math.floor(h / 3))];
        g.fillRect(x, y + 26 - 2.6 * h, 46, 2.6 * h);
      }
      g.textAlign = 'left';
      g.fillStyle = t.tcActive ? '#ffb020' : '#3a3f46'; g.fillText('TC', 10, 102);
      g.fillStyle = t.absActive ? '#ffb020' : '#3a3f46'; g.fillText('ABS', 40, 102);
    });
  }
}

/** keep the canvas helpers tree-shakable for the node sim test */
export const _test = { panel, extrudeZY, M };
