import * as THREE from 'three';
import type { ModelConfig } from './config';
import type { CarTelemetryEx } from './Vehicle';
import { carbonMaterial, suedeMaterial, windowNetTexture, glassMaterial, setGlassInterior } from './materials';
import { LIVERIES, DEFAULT_LIVERY } from './livery';
import {
  Batch, at, rbox, extrudeZY, panel, tube, rod, capsule, blob, loft, band, bez, atY, faceToward, gusset,
  mirrorX, roundedRectShape, slab, smoothNormals, type V3,
} from './cockpit/geom';
import { brushedTextures, webbingTextures, panelFaceTexture, PANEL, PANEL_BUTTONS } from './cockpit/textures';
import { buildWheel, buildColumn, LED_COUNT } from './cockpit/wheel';
import { DriverArms } from './cockpit/arms';

/**
 * Procedural GT3 interior that replaces the road car's, modelled on current GT3 cabins
 * (911 GT3 R / M4 GT3): carbon dash with an anti-glare flock top and a hooded display, a
 * button box angled at the driver, suede A-pillar and header trims that meet the glass edges,
 * a welded satin cage with gussets and FIA padding, carbon door cards with suede caps, a carbon
 * bucket seat with a six-point harness, a small rear-view mirror, and a GT3 wheel with a live
 * LCD and shift lights. For an open-top shell (the placeholder spider) it also builds the hard
 * top: livery-painted roof, liner, side and rear glass.
 *
 * Static parts are merged per material; the wheel is its own group. Car space: x right, y up,
 * -z forward, origin on the ground.
 */

const v3 = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);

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

export interface CockpitMaterials {
  paint: THREE.Material;
}

const FONT = '"Barlow Semi Condensed", "Arial Narrow", sans-serif';

/** the driver's eye the cockpit's fixed parts were modelled around (the placeholder body's) */
const REF_EYE: V3 = [-0.36, 1.035, 0.07];

/** a model config with its eye and cabin landmarks moved by d (car space) */
function shiftCabin(cfg: ModelConfig, d: V3): ModelConfig {
  if (!d[0] && !d[1] && !d[2]) return cfg;
  const p = (v: V3): V3 => [v[0] + d[0], v[1] + d[1], v[2] + d[2]];
  const zy = (v: [number, number]): [number, number] => [v[0] + d[2], v[1] + d[1]];
  const c = cfg.cabin;
  return {
    ...cfg,
    eye: p(cfg.eye),
    bonnetEye: p(cfg.bonnetEye),
    cabin: {
      ...c,
      screenBase: zy(c.screenBase), screenTop: zy(c.screenTop),
      halfWidth: c.halfWidth, roofY: c.roofY + d[1], rearZ: c.rearZ + d[2], floorY: c.floorY + d[1],
      pillar: c.pillar?.map(p),
      header: c.header && { top: c.header.top + d[1], curve: c.header.curve, z: c.header.z + d[2] },
    },
  };
}

export class Cockpit {
  readonly group = new THREE.Group();
  /** rotating steering wheel (column axis = local z) */
  readonly wheel = new THREE.Group();
  private readonly wheelSpin = new THREE.Group();
  private readonly arms: DriverArms;
  private readonly leds: THREE.InstancedMesh;
  private readonly ledColors: THREE.Color[] = [];
  private readonly wheelLcd = new Lcd(256, 136);
  private readonly dashLcd = new Lcd(512, 200);
  private lcdT = 0;
  private dashT = 0;
  private flash = 0;
  private panelFace: THREE.MeshStandardMaterial | null = null;
  units: 'kmh' | 'mph' = 'kmh';
  /** materials whose look depends on the camera (glass gets lighter from inside) */
  readonly glass: THREE.MeshPhysicalMaterial;
  readonly sideGlass: THREE.MeshPhysicalMaterial;

  constructor(carCfg: ModelConfig, mats: CockpitMaterials, shadows = true) {
    this.group.name = 'gt3-cockpit';
    // A model with its own cabin: the cockpit is built around the reference driver (REF_EYE) and moved to
    // this car's eye, so the seat, wheel, dash and cage keep their reach; the cabin landmarks are this car's.
    const off: V3 = carCfg.ownCabin ? [carCfg.eye[0] - REF_EYE[0], carCfg.eye[1] - REF_EYE[1], carCfg.eye[2] - REF_EYE[2]] : [0, 0, 0];
    const cfg = shiftCabin(carCfg, [-off[0], -off[1], -off[2]]);
    this.group.position.set(off[0], off[1], off[2]);
    const c = cfg.cabin;
    const hw = c.halfWidth - 0.065;      // inner wall
    const floorY = c.floorY + 0.02;
    const eye = cfg.eye;
    const dx = eye[0];                   // driver centre line
    const livery = LIVERIES[cfg.livery ?? DEFAULT_LIVERY] ?? LIVERIES[DEFAULT_LIVERY];

    // ---------------- materials
    this.glass = glassMaterial(0x161c22, 0.2);
    this.sideGlass = glassMaterial(0x10151a, 0.28);
    const carbon = carbonMaterial(false);
    const carbonGloss = carbonMaterial(true);
    const suede = suedeMaterial(0xd0d0d4);
    // anti-glare flock: velvet-like and uniform (no texture, so no moire on the big flat top)
    const flock = new THREE.MeshPhysicalMaterial({ color: 0x18181a, roughness: 0.95, sheen: 1, sheenRoughness: 0.8, sheenColor: new THREE.Color(0x26262a) });
    const liner = suedeMaterial(0xffffff);
    const pad = suedeMaterial(0x6a6a6e, 1 / 0.05);
    pad.sheenColor.setHex(0x303034);
    pad.normalScale.set(0.6, 0.6);
    // satin graphite powder coat
    const cage = new THREE.MeshPhysicalMaterial({ color: 0x5f646b, metalness: 0.35, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45 });
    const br = brushedTextures();
    const alu = new THREE.MeshPhysicalMaterial({ color: 0xd2d6db, metalness: 1, roughness: 0.32, anisotropy: 0.75 });
    if (br) { alu.map = br.map; alu.roughnessMap = br.roughnessMap ?? null; alu.roughness = 1; }
    const steel = new THREE.MeshStandardMaterial({ color: 0x4f5258, roughness: 0.38, metalness: 1 });
    const web = webbingTextures(livery.colors.primary);
    const strap = new THREE.MeshStandardMaterial({ color: web ? 0xffffff : livery.colors.primary, roughness: 0.78, map: web?.map ?? null, normalMap: web?.normalMap ?? null, side: THREE.DoubleSide });
    const suit = new THREE.MeshPhysicalMaterial({ color: 0x1a1d24, roughness: 0.85, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x3c4250) });
    const red = new THREE.MeshPhysicalMaterial({ color: 0xc0101a, roughness: 0.3, metalness: 0.1, clearcoat: 0.6 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.88 });
    const plastic = new THREE.MeshPhysicalMaterial({ color: 0x141416, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.4 });
    const caps = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0x000000 });
    const net = windowNetTexture();
    const matNet = new THREE.MeshStandardMaterial({
      color: net ? 0xffffff : 0x111111, map: net ?? undefined, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, roughness: 0.9,
    });
    if (net) net.repeat.set(1 / 0.16, 1 / 0.16);
    const mirrorGlass = new THREE.MeshPhysicalMaterial({ color: 0x58606a, metalness: 1, roughness: 0.03, envMapIntensity: 0.9 });
    const face = panelFaceTexture();
    const panelFace = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: face ?? undefined, roughness: 0.45, metalness: 0.3, emissive: 0xffffff, emissiveMap: face ?? undefined, emissiveIntensity: 0.06,
    });

    this.panelFace = panelFace;
    const B = new Batch();

    if (c.hardtop) this.hardTop(B);
    const dash = this.dash(B, cfg, hw, floorY, dx);
    this.pillarsAndHeader(B, cfg, eye);
    this.cage(B, cfg, hw, floorY, dx, eye);
    this.doors(B, hw, floorY, c.rearZ, c.screenBase[0]);
    this.floorAndTunnel(B, hw, floorY, c.rearZ, c.screenBase[0], dx);
    this.seatAndDriver(B, dx, floorY);
    this.switchPanel(B, panelFace);
    this.mirror(B, cfg, mirrorGlass, shadows);

    B.build({
      carbon, carbonGloss, flock, suede, liner, pad, cage, alu, steel, strap, suit, red, rubber, plastic, caps, net: matNet,
      paint: mats.paint, glass: this.glass, sideGlass: this.sideGlass,
    }, this.group, shadows, ['glass', 'sideGlass', 'net', 'liner']);

    // dash display under the hood
    const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.188, 0.0735), new THREE.MeshBasicMaterial({ color: 0xffffff, map: this.dashLcd.texture ?? undefined, toneMapped: false }));
    dashScreen.position.copy(dash.screenPos);
    dashScreen.rotation.x = dash.screenTilt;
    dashScreen.name = 'dash_display';
    this.group.add(dashScreen);

    // ---------------- steering wheel: centre ahead of the eye, column tilted ~17 degrees
    const wc = new THREE.Vector3(dx, eye[1] - 0.26, eye[2] - 0.49);
    this.wheel.position.copy(wc);
    this.wheel.rotation.x = -0.3; // column rises toward the driver, wheel top leans forward
    this.wheel.name = 'gt3-wheel';
    this.group.add(this.wheel);
    this.wheel.add(this.wheelSpin);
    this.arms = new DriverArms(this.wheel, eye);
    this.wheel.add(this.arms.group);
    buildColumn(this.wheel, carbon, steel, 0.17, shadows);
    const parts = buildWheel(this.wheelSpin, { gloss: carbonGloss, carbon, alu, steel, rubber, plastic, caps }, this.wheelLcd.texture, shadows);

    // LED shift lights across the top bar
    const ledGeo = new THREE.CylinderGeometry(0.0048, 0.0048, 0.003, 14);
    ledGeo.rotateX(Math.PI / 2);
    this.leds = new THREE.InstancedMesh(ledGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), LED_COUNT);
    const ledM = new THREE.Matrix4();
    for (let i = 0; i < LED_COUNT; i++) {
      const p = parts.ledPositions[i];
      ledM.makeTranslation(p.x, p.y, parts.ledZ);
      this.leds.setMatrixAt(i, ledM);
      const col = i < 4 ? 0x18ff3a : i < 7 ? 0xff1a10 : 0x2a6bff;
      this.ledColors.push(new THREE.Color(col));
      this.leds.setColorAt(i, new THREE.Color(0x050505));
    }
    this.leds.name = 'shift_leds';
    this.wheelSpin.add(this.leds);
  }

  // ------------------------------------------------------------------ dash

  private dash(B: Batch, cfg: ModelConfig, hw: number, floorY: number, dx: number) {
    const sbz = cfg.cabin.screenBase[0];
    const topY = 0.815;
    const x0 = -hw + 0.003, x1 = hw - 0.003;
    // carbon body: flat top under the glass, rounded lip, driver-facing face, underside to the firewall
    B.add('carbon', extrudeZY([
      [sbz - 0.08, 0.5], [sbz - 0.08, topY], [-0.708, topY], [-0.682, topY - 0.003], [-0.664, topY - 0.016], [-0.657, 0.775],
      [-0.659, 0.70], [-0.668, 0.625], [-0.69, 0.568], [-0.74, 0.535], [-0.98, 0.505],
    ], x0, x1, 0.006));
    // anti-glare flock skin on the top
    // (the extrusion's 6 mm bevel puts the carbon top at topY + 0.006)
    B.add('flock', rbox(x1 - x0 - 0.012, 0.003, 0.47, 0.0012), at([0, topY + 0.0076, (sbz - 0.08 - 0.71) / 2]));
    // display hood in front of the driver: sculpted visor over a recessed screen, raised on a
    // plinth so the screen clears the wheel's LED bar from the eye point
    const L = 0.014;
    const sTop = 0.8975 + L, sBot = 0.8195 + L, zTop = -0.689, zBot = -0.6735;
    B.add('carbonGloss', extrudeZY([
      [-0.88, topY], [-0.8, 0.862 + L], [-0.735, 0.898 + L], [-0.684, 0.911 + L], [-0.658, 0.909 + L], [-0.654, 0.9035 + L], [-0.664, 0.9 + L], [zTop, sTop],
      [zBot, sBot], [-0.667, sBot - 0.004], [-0.664, topY],
    ], dx - 0.124, dx + 0.124, 0.002, 8));
    // round vents at the dash ends
    for (const s of [-1, 1]) {
      const vx = s * (hw - 0.105), vy = 0.735, vz = -0.656;
      B.add('rubber', new THREE.TorusGeometry(0.031, 0.0065, 10, 28), at([vx, vy, vz]));
      B.add('plastic', new THREE.CylinderGeometry(0.029, 0.029, 0.012, 28), at([vx, vy, vz - 0.004], Math.PI / 2));
      for (let k = -2; k <= 2; k++) B.add('alu', new THREE.BoxGeometry(0.05 - Math.abs(k) * 0.008, 0.0022, 0.01), at([vx, vy + k * 0.0105, vz + 0.003]));
    }
    // firewall / knee panel under the dash
    B.add('carbon', panel([[x0, floorY, -1.0], [x1, floorY, -1.0], [x1, 0.51, -1.0], [x0, 0.51, -1.0]].map((p) => p as V3)));
    // tilt of the display face: from the profile, top at z -0.689, bottom at z -0.6735
    const tilt = -Math.atan2(zBot - zTop, sTop - sBot);
    // face normal (z, y) and the bevel the extrusion added in front of the face
    const nz = Math.cos(tilt), ny = -Math.sin(tilt), off = 0.002 + 0.0012;
    return { screenPos: new THREE.Vector3(dx, (sTop + sBot) / 2 + ny * off, (zTop + zBot) / 2 + nz * off), screenTilt: tilt };
  }

  private switchPanel(B: Batch, faceMat: THREE.Material) {
    // panel frame: centre of the dash, tilted back and turned toward the driver
    const pm = at([0.012, 0.712, -0.632], -0.32, -0.34, 0, [1, 1, 1], 'YXZ');
    const add = (key: string, g: THREE.BufferGeometry, local: THREE.Matrix4, color?: number) => {
      B.add(key, g, new THREE.Matrix4().multiplyMatrices(pm, local), color === undefined ? {} : { color });
    };
    add('carbonGloss', rbox(PANEL.w + 0.024, PANEL.h + 0.024, 0.05, 0.01), at([0, 0, -0.026]));
    const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(PANEL.w, PANEL.h), faceMat);
    facePlane.matrixAutoUpdate = false;
    facePlane.matrix.copy(pm).multiply(at([0, 0, 0.0005]));
    facePlane.name = 'switch_panel';
    facePlane.receiveShadow = true;
    this.group.add(facePlane);
    for (const b of PANEL_BUTTONS) {
      if (b.kind === 'push') {
        add('plastic', new THREE.CylinderGeometry(0.0118, 0.0124, 0.005, 24), at([b.x, b.y, 0.0025], Math.PI / 2));
        add('caps', new THREE.CylinderGeometry(0.0088, 0.0092, 0.0075, 24), at([b.x, b.y, 0.0058], Math.PI / 2), b.cap);
      } else if (b.kind === 'toggle') {
        add('alu', new THREE.CylinderGeometry(0.0062, 0.0068, 0.006, 6), at([b.x, b.y, 0.003], Math.PI / 2));
        add('alu', capsule([b.x, b.y, 0.005], [b.x, b.y + 0.007, 0.02], 0.0022, 8), new THREE.Matrix4());
        // flip guard, raised
        add('caps', rbox(0.022, 0.03, 0.0025, 0.002), at([b.x, b.y + 0.011, 0.016], -1.0), b.cap);
        add('caps', rbox(0.0025, 0.03, 0.012, 0.001), at([b.x - 0.0098, b.y + 0.006, 0.011], -1.0), b.cap);
        add('caps', rbox(0.0025, 0.03, 0.012, 0.001), at([b.x + 0.0098, b.y + 0.006, 0.011], -1.0), b.cap);
      } else {
        add('rubber', new THREE.CylinderGeometry(0.0115, 0.0125, 0.016, 20), at([b.x, b.y, 0.008], Math.PI / 2));
        add('caps', new THREE.BoxGeometry(0.0024, 0.009, 0.0016), at([b.x, b.y + 0.0045, 0.0165]), b.cap);
      }
    }
  }

  // ------------------------------------------------------------------ A-pillars, header, mirror

  private pillarStations(cfg: ModelConfig) {
    const W: V3[] = cfg.cabin.pillar ?? [[-0.7, 0.85, -0.8], [-0.66, 1.0, -0.53], [-0.56, 1.137, -0.3]];
    // side-window front edge (the hard top's side glass) on the left
    const S: V3[] = [[-0.775, 0.84, -0.66], [-0.76, 0.865, -0.64], [-0.695, 0.95, -0.6], [-0.645, 1.06, -0.45], [-0.6, 1.15, -0.27]];
    const ys = [0.845, 0.88, 0.92, 0.965, 1.01, 1.05, 1.085, 1.115, 1.137];
    return ys.map((y) => ({ w: atY(W, y), s: atY(S, y), y }));
  }

  private pillarsAndHeader(B: Batch, cfg: ModelConfig, eye: V3) {
    const st = this.pillarStations(cfg);
    const E = v3(eye);
    for (const side of [-1, 1]) {
      const rings: V3[][] = [];
      for (const { w, s } of st) {
        // a convex trim from just inside the windscreen edge round to the side window
        const W = v3(w), S = v3(s);
        const mid = W.clone().add(S).multiplyScalar(0.5);
        const inward = E.clone().setX(eye[0] * 0.3).sub(mid).normalize();
        const w2 = W.clone().addScaledVector(inward, 0.006).add(new THREE.Vector3(0, 0, 0.004));
        const s2 = S.clone().addScaledVector(inward, 0.008);
        const ctrl = mid.clone().addScaledVector(inward, 0.034);
        const ring: V3[] = [];
        for (let k = 0; k <= 6; k++) {
          const p = bez([w2.x, w2.y, w2.z], [ctrl.x, ctrl.y, ctrl.z], [s2.x, s2.y, s2.z], k / 6);
          ring.push(side < 0 ? p : mirrorX(p));
        }
        rings.push(ring);
      }
      B.add('suede', faceToward(loft(rings), [eye[0] * 0.3, eye[1], eye[2]]));
    }
    // header: from the windscreen top edge, a soft roll back to the liner
    const h = cfg.cabin.header ?? { top: 1.197, curve: 0.16, z: -0.289 };
    const yT = (x: number) => h.top - h.curve * x * x;
    const rings: V3[][] = [];
    for (let i = 0; i <= 16; i++) {
      const x = -0.56 + (1.12 * i) / 16;
      // from the glass edge, down round the cage header and back up into the liner
      const a: V3 = [x, yT(x) - 0.004, h.z + 0.003];
      const b: V3 = [x, yT(x) + 0.002, h.z + 0.09];
      const cc: V3 = [x, yT(x) - 0.06, h.z + 0.03];
      const ring: V3[] = [];
      for (let k = 0; k <= 4; k++) ring.push(bez(a, cc, b, k / 4));
      rings.push(ring);
    }
    B.add('suede', faceToward(loft(rings), [eye[0], eye[1] - 0.1, eye[2]]));
  }

  private mirror(B: Batch, cfg: ModelConfig, glassMat: THREE.Material, shadows: boolean) {
    const h = cfg.cabin.header ?? { top: 1.197, curve: 0.16, z: -0.289 };
    const mount: V3 = [0, h.top - 0.02, h.z + 0.01];
    const centre: V3 = [0.0, h.top - 0.076, h.z - 0.03];
    // stalk from the header to the back of the mirror
    B.add('steel', rod(mount, [centre[0], centre[1] + 0.014, centre[2] - 0.004], 0.0055, 10, true));
    B.add('plastic', rbox(0.04, 0.012, 0.03, 0.004), at([mount[0], mount[1] + 0.004, mount[2]]));
    // housing turned to the driver (half way between the eye and the rear screen)
    const yaw = -0.26, pitch = 0.04;
    const m = at(centre, pitch, yaw, 0, [1, 1, 1], 'YXZ');
    B.add('carbonGloss', slab(roundedRectShape(0.152, 0.046, 0.016), 0.022, 0.004, 6), m);
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(roundedRectShape(0.138, 0.034, 0.011), 6), glassMat);
    glass.matrixAutoUpdate = false;
    glass.matrix.copy(m).multiply(at([0, 0, 0.0112]));
    glass.name = 'rear_mirror';
    glass.castShadow = false;
    glass.receiveShadow = shadows;
    this.group.add(glass);
  }

  // ------------------------------------------------------------------ roll cage

  private cage(B: Batch, cfg: ModelConfig, hw: number, floorY: number, dx: number, eye: V3) {
    const cr = 0.0205;
    const E = v3(eye);
    // front legs follow the A-pillar trims, a hand's width inboard
    const st = this.pillarStations(cfg);
    const legUpper: V3[] = st.filter((_, i) => i % 2 === 0 || i === st.length - 1).map(({ w, s }) => {
      const mid = v3(w).add(v3(s)).multiplyScalar(0.5);
      const inward = E.clone().setX(eye[0] * 0.3).sub(mid).normalize();
      const p = mid.addScaledVector(inward, 0.068);
      return [p.x, p.y, p.z];
    });
    const top = legUpper[legUpper.length - 1];
    // the lower leg drops outboard, behind the dash end and the kick panel
    const base: V3 = [-(hw - 0.04), 0.8, -0.79];
    const leg: V3[] = [[base[0], floorY + 0.01, base[2] - 0.02], [base[0], 0.6, base[2] - 0.01], base, ...legUpper.slice(1)];
    // the GT3 bodies' glass stops lower above the eye (their eye sits 0.12 m under it, the reference's
    // 0.16 m): the header bar stays where it is relative to the driver, just under the glass's top edge
    const h0 = cfg.cabin.header ?? { top: 1.197, curve: 0.16, z: -0.289 };
    const h = cfg.ownCabin ? { ...h0, top: h0.top + 0.042 } : h0;
    const yT = (x: number) => h.top - h.curve * x * x;
    const hdr: V3 = [top[0] + 0.05, yT(top[0] + 0.05) - 0.05, h.z + 0.035];
    const legFull: V3[] = [...leg, hdr];
    const both = (p: V3[], r = cr) => { B.add('cage', tube(p, r, 16)); B.add('cage', tube(p.map(mirrorX), r, 16)); };
    both(legFull);
    // header bar across the windscreen top
    const hx = hdr[0];
    const header: V3[] = [];
    for (let i = 0; i <= 6; i++) { const x = hx + (-2 * hx * i) / 6; header.push([x, yT(x) - 0.05, h.z + 0.035]); }
    B.add('cage', tube(header, cr, 16, false, 'centripetal', 0.05));
    // main hoop behind the seats
    const mainHoop: V3[] = [[-0.73, floorY + 0.01, 0.43], [-0.727, 0.8, 0.43], [-0.69, 0.98, 0.425], [-0.6, 1.08, 0.415], [-0.42, 1.128, 0.41], [0, 1.142, 0.41]];
    const hoop = [...mainHoop, ...mainHoop.slice(0, -1).reverse().map(mirrorX)];
    B.add('cage', tube(hoop, cr, 16, false, 'centripetal', 0.04));
    // roof rails from the header corners back to the hoop
    const rail: V3[] = [hdr, [hdr[0] - 0.03, 1.118, -0.1], [-0.555, 1.112, 0.15], [-0.6, 1.08, 0.415]];
    both(rail);
    // roof diagonal over the driver
    // (front passenger corner to the driver's rear corner, so it runs behind the driver's eye line)
    B.add('cage', tube([mirrorX([hdr[0] + 0.02, hdr[1] + 0.004, hdr[2] + 0.02]), [0.0, 1.142, 0.05], [-0.42, 1.128, 0.41]], cr * 0.9, 16, false, 'centripetal', 0.03));
    // door bars: two on the driver's side bowed into the door, one on the passenger side
    B.add('cage', tube([[base[0], 0.66, base[2] - 0.012], [-0.738, 0.70, -0.32], [-0.742, 0.685, 0.08], [-0.728, 0.64, 0.43]], cr, 16));
    B.add('cage', tube([[base[0], 0.40, base[2] - 0.018], [-0.738, 0.45, -0.3], [-0.73, 0.43, 0.43]], cr, 16));
    B.add('cage', tube([mirrorX([base[0], 0.62, base[2] - 0.012]), [0.735, 0.66, -0.25], [0.73, 0.62, 0.43]], cr, 16));
    // main hoop diagonal and harness bar
    B.add('cage', rod([-0.6, 1.08, 0.415], [0.725, 0.3, 0.43], cr, 12));
    B.add('cage', rod([-0.727, 0.66, 0.43], [0.727, 0.66, 0.43], cr, 12));
    // gussets: hoop corners, header corners, door bar joints
    for (const s of [-1, 1]) {
      const f = (p: V3): V3 => (s < 0 ? p : mirrorX(p));
      B.add('cage', gusset(f([-0.66, 1.03, 0.421]), f([-0.6, 1.08, 0.415]), f([-0.598, 1.096, 0.33]), 0.004));
      B.add('cage', gusset(f([-0.69, 0.98, 0.425]), f([-0.6, 1.08, 0.415]), f([-0.63, 1.075, 0.418]), 0.004));
      // feet
      B.add('steel', rbox(0.07, 0.006, 0.07, 0.002), at(f([-0.73, floorY + 0.003, 0.43])));
      B.add('steel', rbox(0.07, 0.006, 0.07, 0.002), at(f([base[0], floorY + 0.003, base[2] - 0.02])));
    }
    B.add('cage', gusset([-0.727, 0.66, 0.43], [-0.727, 0.74, 0.43], [-0.65, 0.66, 0.43], 0.004));
    // weld collars where the bars meet the hoop
    for (const p of [[-0.727, 0.66, 0.43], [0.727, 0.66, 0.43], [-0.728, 0.64, 0.43], [0.73, 0.62, 0.43]] as V3[]) {
      B.add('cage', new THREE.TorusGeometry(cr + 0.002, 0.0028, 6, 16), at(p, Math.PI / 2));
    }

    // FIA padding where the driver's head and knees are
    const padR = 0.036;
    B.add('pad', tube([[hdr[0] - 0.02, 1.117, -0.18], [-0.548, 1.113, 0.05], [-0.558, 1.11, 0.28]], padR, 14));
    B.add('pad', tube([[-0.738, 0.698, -0.5], [-0.741, 0.69, -0.1], [-0.741, 0.682, 0.2]], padR - 0.004, 14));
    // velcro seams on the pads
    B.add('rubber', tube([[hdr[0] - 0.02, 1.117 - padR + 0.002, -0.18], [-0.548, 1.113 - padR + 0.002, 0.05], [-0.558, 1.11 - padR + 0.002, 0.28]], 0.004, 6));

    // window net on the driver's side, on its own rods
    B.add('net', panel([[-hw + 0.03, 0.905, -0.32], [-hw + 0.03, 0.925, 0.36], [-0.625, 1.085, 0.36], [-0.61, 1.1, -0.12]]), undefined, true);
    B.add('steel', tube([[-0.615, 1.1, -0.14], [-0.627, 1.088, 0.37]], 0.006, 6));
    B.add('steel', tube([[-hw + 0.03, 0.905, -0.33], [-hw + 0.03, 0.927, 0.37]], 0.005, 6));
    void dx;
  }

  // ------------------------------------------------------------------ doors, kick panels

  private doors(B: Batch, hw: number, floorY: number, rearZ: number, sbz: number) {
    // door top follows the side glass's lower edge, a touch higher so nothing shows under it
    const topLine: V3[] = [[0, 0.852, -0.7], [0, 0.872, -0.6], [0, 0.875, -0.3], [0, 0.9, 0.0], [0, 0.935, rearZ - 0.03]];
    for (const s of [-1, 1]) {
      const x = s * hw;
      const pts: V3[] = [[x, floorY, -0.7], [x, floorY, rearZ - 0.03], ...topLine.slice().reverse().map((p) => [x, p[1], p[2]] as V3)];
      B.add('carbon', panel(s < 0 ? pts : pts.slice().reverse(), 0.01));
      // suede cap along the top edge
      B.add('suede', tube(topLine.map((p) => [x - s * 0.016, p[1] - 0.006, p[2]] as V3), 0.019, 12));
      // sculpted lower pocket / armrest
      B.add('carbon', rbox(0.05, 0.2, 0.62, 0.018), at([x - s * 0.026, 0.5, -0.16], 0, 0, s * 0.06));
      B.add('suede', rbox(0.055, 0.03, 0.5, 0.012), at([x - s * 0.03, 0.62, -0.14]));
      // pull loop
      B.add('pad', band([[x - s * 0.005, 0.79, -0.47], [x - s * 0.03, 0.772, -0.44], [x - s * 0.034, 0.75, -0.4], [x - s * 0.006, 0.755, -0.37]], 0.025, [0, 1, 0]), undefined, { boxUv: false });
      // kick panel between the dash end and the door
      const kick: V3[] = [[x, floorY, sbz + 0.1], [x, floorY, -0.7], [x, 0.852, -0.7], [x, 0.82, -0.86], [x, 0.52, sbz + 0.1]];
      B.add('carbon', panel(s < 0 ? kick : kick.slice().reverse(), 0.008));
    }
  }

  // ------------------------------------------------------------------ floor, tunnel, bulkhead

  private floorAndTunnel(B: Batch, hw: number, floorY: number, rearZ: number, sbz: number, dx: number) {
    B.add('carbon', new THREE.BoxGeometry(2 * hw, 0.02, rearZ - sbz + 0.1), at([0, floorY - 0.01, (rearZ + sbz) / 2]));
    // transmission tunnel and the console up to the switch panel
    B.add('carbon', rbox(0.24, 0.2, 1.36, 0.03), at([0, floorY + 0.1, -0.32]));
    B.add('carbon', extrudeZY([[-0.66, 0.6], [-0.6, 0.6], [-0.42, floorY + 0.2], [-0.9, floorY + 0.2], [-0.92, 0.5]], -0.1, 0.1, 0.01));
    // brake bias knob and the fire system pull on the console
    B.add('alu', new THREE.CylinderGeometry(0.016, 0.017, 0.022, 24), at([0.0, 0.49, -0.555], -0.75));
    B.add('caps', new THREE.CylinderGeometry(0.012, 0.012, 0.006, 20), at([0.0, 0.505, -0.545], -0.75), { color: 0xf08a18 });
    B.add('red', rbox(0.04, 0.03, 0.02, 0.006), at([0.0, 0.43, -0.48], -0.75));
    // driver's footrest and pedals
    B.add('alu', rbox(0.1, 0.006, 0.22, 0.003), at([dx - 0.16, floorY + 0.1, -0.86], 0.75));
    B.add('alu', rbox(0.07, 0.11, 0.008, 0.004), at([dx + 0.02, floorY + 0.15, -0.88], -0.4));
    B.add('alu', rbox(0.05, 0.14, 0.008, 0.004), at([dx + 0.12, floorY + 0.15, -0.9], -0.35));
    B.add('steel', rod([dx + 0.02, floorY + 0.2, -0.9], [dx + 0.02, 0.52, -0.97], 0.008, 8));
    B.add('steel', rod([dx + 0.12, floorY + 0.22, -0.92], [dx + 0.12, 0.52, -0.97], 0.008, 8));
    // fire extinguisher on the passenger floor, strapped down
    B.add('red', capsule([0.36, floorY + 0.075, -0.36], [0.36, floorY + 0.075, -0.06], 0.062, 18));
    B.add('alu', new THREE.CylinderGeometry(0.022, 0.022, 0.07, 16), at([0.36, floorY + 0.075, -0.43], Math.PI / 2));
    for (const z of [-0.28, -0.12]) B.add('alu', new THREE.TorusGeometry(0.064, 0.005, 6, 24), at([0.36, floorY + 0.075, z]));
    // rear bulkhead with a small window to the rear screen
    {
      const s = new THREE.Shape();
      s.moveTo(-hw, floorY); s.lineTo(hw, floorY); s.lineTo(hw, 0.9); s.lineTo(0.72, 0.97); s.lineTo(0.6, 1.11);
      s.lineTo(-0.6, 1.11); s.lineTo(-0.72, 0.97); s.lineTo(-hw, 0.9); s.lineTo(-hw, floorY);
      const hole = new THREE.Path();
      hole.moveTo(-0.32, 0.95); hole.lineTo(-0.32, 1.09); hole.lineTo(0.32, 1.09); hole.lineTo(0.32, 0.95); hole.lineTo(-0.32, 0.95);
      s.holes.push(hole);
      B.add('carbon', new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false }), at([0, 0, rearZ]));
    }
  }

  // ------------------------------------------------------------------ seat, harness, driver

  private seatAndDriver(B: Batch, dx: number, floorY: number) {
    const sz = 0.3; // seat back plane z
    // carbon shell: back, base and the big head and shoulder wings
    B.add('carbon', extrudeZY([[sz + 0.02, 0.28], [sz + 0.035, 1.09], [sz - 0.005, 1.105], [sz - 0.02, 0.3], [0.0, 0.26], [-0.25, 0.3], [-0.27, 0.34], [0.0, 0.3], [sz - 0.03, 0.32]],
      dx - 0.235, dx + 0.235, 0.008));
    for (const s of [-1, 1]) {
      const x = dx + s * 0.235;
      const wing: V3[] = [[x, 0.3, sz], [x, 1.09, sz + 0.01], [x - s * 0.02, 1.1, 0.14], [x - s * 0.02, 0.98, 0.1], [x, 0.88, 0.17], [x, 0.58, 0.18], [x, 0.44, -0.06], [x, 0.33, -0.22]];
      B.add('carbon', panel(wing, 0.014));
      B.add('suede', rbox(0.05, 0.18, 0.18, 0.022), at([dx + s * 0.195, 1.0, 0.2]));
      B.add('suede', rbox(0.06, 0.3, 0.12, 0.026), at([dx + s * 0.205, 0.69, 0.24], 0.1));
      B.add('suede', rbox(0.07, 0.08, 0.38, 0.026), at([dx + s * 0.19, 0.39, -0.03]));
    }
    B.add('suede', rbox(0.34, 0.7, 0.05, 0.022), at([dx, 0.69, sz - 0.04], 0.18));
    B.add('suede', rbox(0.34, 0.05, 0.42, 0.022), at([dx, 0.345, -0.02]));

    // driver: torso and legs in a race suit (seen when looking down or around)
    B.add('suit', capsule([dx, 0.47, 0.12], [dx, 0.84, 0.2], 0.155, 16), undefined, false);
    for (const s of [-1, 1]) {
      const hip: V3 = [dx + s * 0.095, 0.43, 0.02], knee: V3 = [dx + s * 0.115, 0.55, -0.44], ankle: V3 = [dx + s * 0.1 + (s > 0 ? 0.02 : 0), floorY + 0.12, -0.8];
      B.add('suit', capsule(hip, knee, 0.072, 14), undefined, false);
      B.add('suit', capsule(knee, ankle, 0.055, 14), undefined, false);
      B.add('rubber', blob([ankle[0], ankle[1] - 0.02, ankle[2] - 0.08], [0.045, 0.05, 0.12], -0.5), undefined, false);
    }
    // six-point harness: flat webbing bands
    const up: V3 = [0, 0, 1];
    for (const s of [-1, 1]) {
      // shoulder straps from the harness bar over the shoulders to the buckle
      B.add('strap', band([[dx + s * 0.1, 0.66, 0.43], [dx + s * 0.095, 0.98, sz + 0.04], [dx + s * 0.09, 0.985, 0.2], [dx + s * 0.082, 0.93, 0.07], [dx + s * 0.05, 0.75, 0.02], [dx + s * 0.018, 0.58, -0.005]], 0.05, up, 30), undefined, { boxUv: false });
      // lap belts
      B.add('strap', band([[dx + s * 0.2, 0.34, 0.1], [dx + s * 0.17, 0.45, 0.0], [dx + s * 0.06, 0.53, -0.03], [dx + s * 0.02, 0.565, -0.03]], 0.05, [0, 1, 0.3], 16), undefined, { boxUv: false });
      // crotch straps
      B.add('strap', band([[dx + s * 0.04, 0.35, -0.08], [dx + s * 0.03, 0.47, -0.06], [dx + s * 0.012, 0.55, -0.03]], 0.044, [0, 0.4, 1], 10), undefined, { boxUv: false });
      // adjusters
      B.add('alu', rbox(0.056, 0.03, 0.008, 0.003), at([dx + s * 0.07, 0.85, 0.05], -0.6));
    }
    // camlock buckle
    B.add('alu', new THREE.CylinderGeometry(0.042, 0.042, 0.014, 28), at([dx, 0.57, -0.035], Math.PI / 2 - 0.35));
    B.add('steel', new THREE.CylinderGeometry(0.026, 0.026, 0.017, 24), at([dx, 0.572, -0.033], Math.PI / 2 - 0.35));
  }

  // ------------------------------------------------------------------ hard top

  private hardTop(B: Batch) {
    // Lofted roof skins tuned to the shell: the painted skin starts where the body's header ends,
    // the liner starts at the windscreen top; both overhang the side glass a little.
    const loftRoof = (zs: number[], crown: number[], edgeX: number[], drop: number, up: boolean) => {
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
      return smoothNormals(g);
    };
    const roofZ = [-0.14, 0.05, 0.2, 0.35, 0.5, 0.64];
    const roofC = [1.243, 1.241, 1.228, 1.21, 1.185, 1.155];
    const roofX = [0.62, 0.635, 0.64, 0.64, 0.635, 0.62];
    B.add('paint', loftRoof(roofZ, roofC, roofX, 0.085, true));
    B.add('liner', loftRoof([-0.3, -0.2, -0.1, 0.05, 0.2, 0.35, 0.5],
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
  }

  // ------------------------------------------------------------------ per frame

  update(t: CarTelemetryEx, dt: number) {
    this.wheelSpin.rotation.z = -t.wheelSteer;

    // shift lights: fill toward the shift point, flash at it
    const shift = t.shiftRpm, start = shift - 2300;
    const atShift = t.rpm >= shift - 20 || t.limiter;
    this.flash = (this.flash + dt * 12) % 2;
    const on = this.flash < 1;
    const off = _off, tmp = _tmp;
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
    if (this.dashT >= 1 / 10) {
      this.dashT = 0;
      this.drawDash(t);
    }
  }

  /** glass is lighter from the inside so the windscreen does not grey out the view or flare */
  /** night: backlit switch legends (0..1) */
  setNight(n: number) {
    if (this.panelFace) this.panelFace.emissiveIntensity = 0.06 + 0.9 * n;
  }

  setInterior(inside: boolean) {
    this.arms.group.visible = inside;
    if (inside) this.arms.pose(this.wheelSpin.quaternion);
    setGlassInterior(inside);
  }

  private drawWheelLcd(t: CarTelemetryEx) {
    const kmh = this.units === 'kmh';
    const spd = Math.round(Math.abs(t.speed) * (kmh ? 3.6 : 2.23694));
    const gear = t.gear < 0 ? 'R' : t.gear === 0 ? 'N' : String(t.gear);
    const rpm = Math.round(t.rpm / 10) * 10;
    const thr = Math.round(t.throttle * 20), brk = Math.round(t.brake * 20);
    const key = `${spd}|${gear}|${rpm}|${thr}|${brk}|${t.tcActive}|${t.absActive}|${t.limiter}`;
    this.wheelLcd.draw(key, (g) => {
      const W = 256, H = 136;
      g.fillStyle = '#020304'; g.fillRect(0, 0, W, H);
      g.textBaseline = 'middle';
      // gear
      g.fillStyle = t.limiter ? '#4aa3ff' : '#ffffff';
      g.font = `bold 88px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(gear, W / 2, 70);
      // speed
      g.textAlign = 'left';
      g.fillStyle = '#f4f4f4';
      g.font = `bold 40px ${FONT}`;
      g.fillText(String(spd), 8, 60);
      g.fillStyle = '#8c939c';
      g.font = `16px ${FONT}`;
      g.fillText(kmh ? 'KM/H' : 'MPH', 10, 90);
      // rpm
      g.textAlign = 'right';
      g.fillStyle = '#f4f4f4';
      g.font = `bold 30px ${FONT}`;
      g.fillText(String(rpm), W - 8, 56);
      g.fillStyle = '#8c939c';
      g.font = `16px ${FONT}`;
      g.fillText('RPM', W - 10, 90);
      // assists
      g.textAlign = 'left';
      g.font = `bold 16px ${FONT}`;
      g.fillStyle = t.tcActive ? '#ffb020' : '#3a3f46'; g.fillText('TC', 8, 15);
      g.fillStyle = t.absActive ? '#ffb020' : '#3a3f46'; g.fillText('ABS', 34, 15);
      g.textAlign = 'right';
      g.fillStyle = '#8c939c'; g.fillText('BB 57.0', W - 8, 15);
      // pedal bars
      g.fillStyle = '#12161b'; g.fillRect(8, H - 15, 240, 4); g.fillRect(8, H - 8, 240, 4);
      g.fillStyle = '#2bd94f'; g.fillRect(8, H - 15, 12 * thr, 4);
      g.fillStyle = '#ff3b30'; g.fillRect(8, H - 8, 12 * brk, 4);
    });
  }

  /** race display (Bosch/Cosworth style): rpm bar, big gear, speed, brake temps, assist states */
  private drawDash(t: CarTelemetryEx) {
    const heat = t.brakeHeat.map((h) => Math.round(Math.min(1, h / 3) * 10));
    const kmh = this.units === 'kmh';
    const spd = Math.round(Math.abs(t.speed) * (kmh ? 3.6 : 2.23694));
    const gear = t.gear < 0 ? 'R' : t.gear === 0 ? 'N' : String(t.gear);
    const key = `${heat.join(',')}|${gear}|${spd}|${t.tcActive}|${t.absActive}|${Math.round(t.rpm / 100)}|${t.limiter}`;
    this.dashLcd.draw(key, (g) => {
      const W = 512, H = 200;
      g.fillStyle = '#030405'; g.fillRect(0, 0, W, H);
      // segmented rpm bar across the top
      const f = Math.min(1, t.rpm / t.maxRpm), fs = t.shiftRpm / t.maxRpm;
      const segs = 40;
      for (let i = 0; i < segs; i++) {
        const a = (i + 1) / segs;
        const x = 10 + i * 12.3;
        const lit = f >= a;
        const col = a > fs ? '#4aa3ff' : a > 0.78 ? '#ff3b30' : a > 0.6 ? '#ffd21a' : '#2bd94f';
        g.fillStyle = lit ? col : '#151a20';
        g.fillRect(x, 10, 10, 22);
      }
      g.textBaseline = 'middle';
      // big gear in the middle
      g.textAlign = 'center';
      g.fillStyle = t.limiter ? '#4aa3ff' : '#ffffff';
      g.font = `bold 120px ${FONT}`;
      g.fillText(gear, W / 2, 118);
      // speed and rpm left
      g.textAlign = 'left';
      g.fillStyle = '#f2f2f2';
      g.font = `bold 52px ${FONT}`;
      g.fillText(String(spd), 14, 86);
      g.fillStyle = '#7d858f';
      g.font = `bold 18px ${FONT}`;
      g.fillText(kmh ? 'KM/H' : 'MPH', 16, 120);
      g.fillStyle = '#e8e8e8';
      g.font = `bold 30px ${FONT}`;
      g.fillText(String(Math.round(t.rpm / 10) * 10), 14, 156);
      g.fillStyle = '#7d858f';
      g.font = `bold 16px ${FONT}`;
      g.fillText('RPM', 16, 184);
      // brake temperature blocks right (FL FR / RL RR)
      const cols = ['#2bd94f', '#ffd21a', '#ff7a1a', '#ff3b30'];
      g.textAlign = 'center';
      g.fillStyle = '#7d858f';
      g.font = `bold 15px ${FONT}`;
      g.fillText('BRAKES', 432, 52);
      for (let i = 0; i < 4; i++) {
        const x = 386 + (i % 2) * 50, y = 66 + Math.floor(i / 2) * 52;
        g.fillStyle = '#12161b'; g.fillRect(x, y, 42, 44);
        const h = heat[i];
        g.fillStyle = cols[Math.min(3, Math.floor(h / 3))];
        g.fillRect(x, y + 44 - 4.4 * h, 42, 4.4 * h);
      }
      // assist states along the bottom
      g.textAlign = 'center';
      g.font = `bold 20px ${FONT}`;
      const tag = (label: string, x: number, active: boolean) => {
        g.fillStyle = active ? '#ffb020' : '#1b2027';
        g.fillRect(x - 34, 170, 68, 24);
        g.fillStyle = active ? '#0b0c0e' : '#6b737d';
        g.fillText(label, x, 183);
      };
      tag('TC', 196, t.tcActive);
      tag('ABS', 276, t.absActive);
      g.fillStyle = '#7d858f';
      g.font = `bold 16px ${FONT}`;
      g.textAlign = 'left';
      g.fillText('MAP 3', 196 - 34, 52);
      g.textAlign = 'right';
      g.fillText('BB 57.0', 276 + 34, 52);
    });
  }
}

const _off = new THREE.Color(0x050505);
const _tmp = new THREE.Color();
