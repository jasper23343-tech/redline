import * as THREE from 'three';
import { Batch, at, roundedRectShape, slab, rbox, tube, type V3 } from './geom';
import { WHEEL_CONTROLS, WHEEL_PLATE, wheelFaceTexture } from './textures';
import { stitchedSuede, suedeMaterial } from '../materials';

/**
 * GT3 steering wheel, wheel-local: x right, y up, +z toward the driver, plate centre at the origin.
 * Rectangular rim with a flat top and bottom, suede grips with a stitched seam, carbon centre
 * plate with a live LCD, coloured push buttons, rotary encoders, thumb dials, a shift-light bar,
 * carbon shift and clutch paddles behind, and an aluminium quick release.
 */

export interface WheelMats {
  gloss: THREE.Material; carbon: THREE.Material; alu: THREE.Material; steel: THREE.Material;
  rubber: THREE.Material; plastic: THREE.Material; caps: THREE.Material;
}

export interface WheelParts {
  lcd: THREE.Mesh;
  /** LED positions along the top bar (wheel-local) */
  ledPositions: THREE.Vector3[];
  ledZ: number;
}

export const LED_COUNT = 10;

export function buildWheel(spin: THREE.Group, mats: WheelMats, lcdTexture: THREE.Texture | null, shadows: boolean): WheelParts {
  const W = new Batch();
  const pw = WHEEL_PLATE.w, ph = WHEEL_PLATE.h;

  // ---- centre plate: carbon, with finger cut-outs between it and the grips
  W.add('gloss', slab(roundedRectShape(pw, ph, 0.024), 0.014, 0.003), at([0, 0, -0.007]));
  // raised LCD housing
  W.add('gloss', slab(roundedRectShape(0.1, 0.058, 0.008), 0.006, 0.002), at([0, 0.034, 0.002]));
  // top bar with the shift lights, bottom bar (flat bottom)
  W.add('gloss', slab(roundedRectShape(0.268, 0.03, 0.012), 0.024, 0.004), at([0, 0.097, -0.006]));
  W.add('gloss', slab(roundedRectShape(0.236, 0.026, 0.011), 0.024, 0.004), at([0, -0.094, -0.006]));
  // black window over the LEDs
  W.add('plastic', slab(roundedRectShape(0.226, 0.013, 0.005), 0.003, 0.001), at([0, 0.099, 0.0065]));
  // grip cores behind the suede (carbon spine visible at the back)
  for (const s of [-1, 1]) {
    W.add('carbon', slab(roundedRectShape(0.02, 0.17, 0.008), 0.02, 0.003), at([s * 0.128, 0.004, -0.012]));
    // thumb rests where grip meets the plate
    W.add('gloss', slab(roundedRectShape(0.03, 0.03, 0.01), 0.016, 0.004), at([s * 0.116, 0.058, -0.002], 0, 0, s * 0.35));
  }

  // ---- controls
  for (const c of WHEEL_CONTROLS) {
    const p: V3 = [c.x, c.y, 0];
    if (c.kind === 'push') {
      W.add('plastic', new THREE.CylinderGeometry(0.0084, 0.0088, 0.004, 20), at([p[0], p[1], 0.0015], Math.PI / 2));
      const cap = new THREE.CylinderGeometry(0.0066, 0.0068, 0.0045, 20);
      W.add('caps', cap, at([p[0], p[1], 0.004], Math.PI / 2), { color: c.cap });
      W.add('caps', new THREE.SphereGeometry(0.0066, 16, 6, 0, Math.PI * 2, 0, 0.6), at([p[0], p[1], 0.0043], Math.PI / 2, 0, 0, [1, 0.35, 1]), { color: c.cap });
    } else if (c.kind === 'rotary') {
      // knurled knob with a pointer
      W.add('alu', new THREE.CylinderGeometry(0.0085, 0.0092, 0.004, 24), at([p[0], p[1], 0.0015], Math.PI / 2));
      W.add('rubber', new THREE.CylinderGeometry(0.0072, 0.0078, 0.011, 18), at([p[0], p[1], 0.008], Math.PI / 2));
      W.add('caps', new THREE.BoxGeometry(0.0016, 0.006, 0.0014), at([p[0], p[1] + 0.0035, 0.0138]), { color: c.cap });
    } else {
      // thumb encoder: a ribbed drum standing proud of the plate edge
      W.add('rubber', new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 16), at([p[0], p[1], 0.004], 0, 0, Math.PI / 2));
      W.add('alu', new THREE.CylinderGeometry(0.003, 0.003, 0.016, 10), at([p[0], p[1], 0.004], 0, 0, Math.PI / 2));
    }
  }

  // ---- paddles behind: big shift paddles, smaller clutch paddles below
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(0, -0.022); sh.lineTo(0.05, -0.03); sh.quadraticCurveTo(0.072, -0.028, 0.07, 0.0);
    sh.lineTo(0.064, 0.052); sh.quadraticCurveTo(0.058, 0.07, 0.04, 0.066); sh.lineTo(0, 0.05); sh.lineTo(0, -0.022);
    const g = slab(sh, 0.005, 0.0015);
    if (s < 0) g.scale(-1, 1, 1);
    W.add('carbon', g, at([s * 0.072, 0.012, -0.042], 0, s * 0.12, 0));
    const cl = new THREE.Shape();
    cl.moveTo(0, -0.012); cl.lineTo(0.045, -0.016); cl.quadraticCurveTo(0.056, -0.012, 0.054, 0.0); cl.lineTo(0.05, 0.012); cl.lineTo(0, 0.012);
    const gc = slab(cl, 0.004, 0.0012);
    if (s < 0) gc.scale(-1, 1, 1);
    W.add('carbon', gc, at([s * 0.07, -0.05, -0.05], 0, s * 0.1, 0));
    // paddle pivots
    W.add('alu', new THREE.CylinderGeometry(0.005, 0.005, 0.014, 12), at([s * 0.07, 0.0, -0.04], Math.PI / 2));
  }

  // ---- quick release hub and its nut
  W.add('alu', new THREE.CylinderGeometry(0.03, 0.033, 0.024, 28), at([0, 0, -0.026], Math.PI / 2));
  W.add('alu', new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6), at([0, 0, -0.05], Math.PI / 2));
  W.add('steel', new THREE.CylinderGeometry(0.019, 0.019, 0.02, 20), at([0, 0, -0.072], Math.PI / 2));

  W.build({
    gloss: mats.gloss, carbon: mats.carbon, alu: mats.alu, steel: mats.steel, rubber: mats.rubber, plastic: mats.plastic, caps: mats.caps,
  }, spin, shadows);

  // ---- grips: suede over a soft D section, stitched seam on the back
  const gripMat = suedeMaterial(0xffffff, 1);
  const st = stitchedSuede('#c41a20');
  if (st) { gripMat.map = st; gripMat.normalMap = null; gripMat.roughness = 1; }
  const gripGeos: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const pts: V3[] = [[s * 0.112, -0.096, -0.004], [s * 0.138, -0.072, -0.002], [s * 0.149, -0.025, 0], [s * 0.15, 0.03, 0], [s * 0.143, 0.075, -0.002], [s * 0.118, 0.104, -0.004]];
    const g = tube(pts, 0.0185, 14, false, 'centripetal', 0.006);
    // flatten front-to-back a little (oval grip section)
    g.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 0.004)).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.86));
    gripGeos.push(g);
  }
  for (const g of gripGeos) {
    const m = new THREE.Mesh(g, gripMat);
    m.castShadow = shadows;
    m.name = 'wheel_grip';
    spin.add(m);
  }

  // ---- legends overlay and the LCD
  const face = wheelFaceTexture();
  if (face) {
    const ov = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({
      map: face, transparent: true, alphaTest: 0.25, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2,
    }));
    ov.position.z = 0.0002;
    ov.name = 'wheel_legends';
    ov.renderOrder = 1;
    spin.add(ov);
  }
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.046), new THREE.MeshBasicMaterial({ color: 0xffffff, map: lcdTexture ?? undefined, toneMapped: false }));
  lcd.position.set(0, 0.034, 0.0052);
  lcd.name = 'wheel_lcd';
  spin.add(lcd);

  const ledPositions: THREE.Vector3[] = [];
  for (let i = 0; i < LED_COUNT; i++) ledPositions.push(new THREE.Vector3(-0.099 + i * 0.022, 0.099, 0));
  return { lcd, ledPositions, ledZ: 0.0082 };
}

/** steering column with a carbon shroud from the hub into the dash (column-local: +z toward the driver) */
export function buildColumn(parent: THREE.Object3D, carbon: THREE.Material, steel: THREE.Material, length: number, shadows: boolean) {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, length, 18).rotateX(Math.PI / 2), steel);
  col.position.z = -0.08 - length / 2;
  col.castShadow = shadows;
  parent.add(col);
  const shroud = new THREE.Mesh(rbox(0.085, 0.075, 0.16, 0.022, 3), carbon);
  shroud.position.set(0, -0.004, -0.08 - length + 0.05);
  shroud.castShadow = shadows;
  parent.add(shroud);
}
