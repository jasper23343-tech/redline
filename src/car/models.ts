/**
 * The GT3 bodies in public/models (built by tools/cars/build_cars.sh, measured by tools/cars/probe.mjs).
 * Wheel centres, tyre radius and lengths are cars.json's; the cabin landmarks, hull and lamp cut-offs
 * come from each model's paint and glass geometry. The eye sits 0.12 m under the windscreen's top edge and
 * 0.36 m behind it, where the reference cockpit has it, so the procedural cockpit (moved with the eye)
 * meets the glass the same way in every car; floorY and rearZ keep the seat and door cards where they are
 * in the reference cabin. The bonnet eye is 0.1 m over the body. All checked in the game (work/cars/ingame).
 */
import type { CarSpec, ModelConfig, Vec3 } from './config';

interface Body {
  file: string;
  /** wheel centres (cars.json wheelPos), FL FR RL RR; the hub height is the rear tyre radius */
  wheels: CarSpec['wheelPos'];
  /** livery id (livery.ts) and its base colour, for menus */
  livery: string;
  paint: number;
  /** paint bounds: half width, nose z, tail z */
  halfWidth: number;
  nose: number;
  tail: number;
  tyreRadius: number;
  eye: Vec3;
  bonnetEye: Vec3;
  cabin: ModelConfig['cabin'];
  /** hull outline on the left side, front to back: [x, y, z] (mirrored to the right) */
  outline: Vec3[];
  tailLens?: number;
}

/** the livery reference body (FERRARI_PLACEHOLDER's paint): half width and z range */
const REF = { halfWidth: 1.129, nose: -2.267, tail: 2.256 };

export interface Gt3Body {
  model: ModelConfig;
  /** the physics spec's wheel layout to match the model (the game re-reads it from the wheel nodes) */
  wheelPos: CarSpec['wheelPos'];
  wheelRadius: number;
}

function gt3(b: Body): Gt3Body {
  const len = b.tail - b.nose;
  return { wheelPos: b.wheels, wheelRadius: b.wheels[2][1], model: {
    url: `models/${b.file}.glb`,
    aoSize: [2 * b.halfWidth + 0.45, len + 0.6],
    wheelNodes: ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'],
    paintMaterials: ['paint'],
    glassMaterials: ['glass'],
    cockpitHide: ['interior'],
    ownCabin: true,
    eye: b.eye,
    bonnetEye: b.bonnetEye,
    tyreRadius: b.tyreRadius,
    cabin: { ...b.cabin, hardtop: false },
    hull: b.outline.flatMap((p): Vec3[] => (p[0] === 0 ? [p] : [p, [-p[0], p[1], p[2]]])),
    paint: b.paint,
    livery: b.livery,
    liveryFit: [REF.halfWidth / b.halfWidth, (REF.tail - REF.nose) / len, (b.nose + b.tail) / 2 - ((REF.nose + REF.tail) / 2) * (len / (REF.tail - REF.nose))],
    tailLens: b.tailLens,
    headZ: b.nose + 1.0,
  } };
}

export const PORSCHE = gt3({
  file: 'porsche', wheels: [[-0.8374, 0.3523, -1.2583], [0.8447, 0.3522, -1.2584], [-0.8308, 0.3522, 1.2583], [0.8234, 0.3523, 1.2584]],
  livery: 'kestrel', paint: 0xd8dce0, halfWidth: 1.026, nose: -2.342, tail: 2.432, tyreRadius: 0.3464,
  eye: [-0.36, 1.036, 0.108], bonnetEye: [0, 1.0, -1.192],
  cabin: {
    screenBase: [-0.846, 0.84], screenTop: [-0.232, 1.142], halfWidth: 0.77, roofY: 1.165, rearZ: 0.498, floorY: 0.201,
    pillar: [[-0.662, 0.844, -0.633], [-0.65, 0.908, -0.527], [-0.616, 0.991, -0.392], [-0.592, 1.043, -0.308], [-0.565, 1.09, -0.233], [-0.523, 1.116, -0.207]],
    header: { top: 1.156, curve: 0.135, z: -0.252 },
  },
  outline: [[-0.44, 0.42, -2.3], [-0.89, 0.4, -2.09], [-1.02, 0.5, -1.3], [-0.95, 0.5, 0], [-1.026, 0.5, 1.3], [-0.76, 0.45, 2.18], [-0.45, 0.45, 2.39]],
});

export const AMG = gt3({
  file: 'amg', wheels: [[-0.8294, 0.3553, -1.315], [0.8294, 0.3553, -1.315], [-0.8261, 0.3553, 1.315], [0.8261, 0.3553, 1.315]],
  livery: 'granite', paint: 0x2b2f33, halfWidth: 1.028, nose: -2.214, tail: 2.352, tyreRadius: 0.3477,
  eye: [-0.36, 1.04, 0.422], bonnetEye: [0, 1.01, -1.164],
  cabin: {
    screenBase: [-0.38, 0.851], screenTop: [0.101, 1.151], halfWidth: 0.84, roofY: 1.19, rearZ: 0.812, floorY: 0.205,
    pillar: [[-0.725, 0.88, -0.146], [-0.695, 0.945, -0.063], [-0.669, 0.993, -0.003], [-0.635, 1.051, 0.074], [-0.609, 1.093, 0.127], [-0.581, 1.121, 0.16]],
    header: { top: 1.16, curve: 0.084, z: 0.062 },
  },
  outline: [[-0.57, 0.42, -2.17], [-0.93, 0.4, -1.96], [-1.025, 0.5, -1.3], [-1.0, 0.5, 0], [-1.025, 0.5, 1.3], [-0.86, 0.45, 2.1], [-0.56, 0.45, 2.31]],
});

export const HURACAN = gt3({
  file: 'huracan', wheels: [[-0.8286, 0.3522, -1.3226], [0.8287, 0.3522, -1.3226], [-0.8128, 0.3522, 1.3226], [0.8127, 0.3522, 1.3226]],
  livery: 'taurox', paint: 0x9ac61b, halfWidth: 1.113, nose: -2.456, tail: 2.258, tyreRadius: 0.3464,
  eye: [-0.36, 0.901, -0.403], bonnetEye: [0, 0.962, -1.306],
  cabin: {
    screenBase: [-1.281, 0.806], screenTop: [-0.75, 1.017], halfWidth: 0.86, roofY: 1.09, rearZ: -0.013, floorY: 0.066,
    pillar: [[-0.788, 0.783, -0.98], [-0.757, 0.855, -0.9], [-0.726, 0.915, -0.84], [-0.7, 0.96, -0.79], [-0.672, 0.99, -0.76]],
    header: { top: 1.021, curve: 0.03, z: -0.763 },
  },
  outline: [[-0.33, 0.42, -2.42], [-0.74, 0.4, -2.21], [-1.01, 0.5, -1.3], [-0.95, 0.5, 0], [-1.007, 0.5, 1.3], [-0.68, 0.45, 2.01], [-0.45, 0.45, 2.22]],
});

export const MCLAREN = gt3({
  file: 'mclaren', wheels: [[-0.8324, 0.3537, -1.3343], [0.8318, 0.3537, -1.3347], [-0.8189, 0.3537, 1.3347], [0.8195, 0.3537, 1.3343]],
  livery: 'vortex', paint: 0xff7a00, halfWidth: 1.047, nose: -2.481, tail: 2.235, tyreRadius: 0.3487,
  eye: [-0.36, 0.855, -0.42], bonnetEye: [0, 0.927, -1.331],
  cabin: {
    screenBase: [-1.231, 0.748], screenTop: [-0.721, 0.976], halfWidth: 0.78, roofY: 1.08, rearZ: -0.03, floorY: 0.02,
    pillar: [[-0.652, 0.781, -0.983], [-0.66, 0.85, -0.9], [-0.65, 0.92, -0.83], [-0.628, 0.956, -0.79]],
    header: { top: 0.975, curve: 0.03, z: -0.78 },
  },
  outline: [[-0.13, 0.42, -2.44], [-0.71, 0.4, -2.23], [-1.012, 0.5, -1.3], [-0.98, 0.5, 0], [-1.012, 0.5, 1.3], [-0.95, 0.45, 1.98], [-0.45, 0.45, 2.19]],
});

export const CORVETTE = gt3({
  file: 'corvette', wheels: [[-0.8637, 0.3507, -1.3545], [0.8637, 0.3507, -1.3544], [-0.8549, 0.3508, 1.3545], [0.8549, 0.3507, 1.3544]],
  livery: 'sidewinder', paint: 0xf2c500, halfWidth: 1.103, nose: -2.418, tail: 2.275, tyreRadius: 0.3456,
  eye: [-0.36, 0.898, -0.316], bonnetEye: [0, 0.884, -1.371],
  cabin: {
    screenBase: [-1.2, 0.75], screenTop: [-0.637, 1.012], halfWidth: 0.82, roofY: 1.11, rearZ: 0.074, floorY: 0.063,
    pillar: [[-0.71, 0.768, -0.979], [-0.69, 0.85, -0.85], [-0.67, 0.93, -0.73], [-0.653, 0.979, -0.67]],
    header: { top: 1.018, curve: 0.065, z: -0.676 },
  },
  outline: [[-0.32, 0.42, -2.38], [-0.69, 0.4, -2.17], [-1.023, 0.5, -1.3], [-0.95, 0.5, 0], [-1.024, 0.5, 1.3], [-0.96, 0.45, 2.03], [-0.47, 0.45, 2.24]],
});

export const BMW = gt3({
  file: 'bmw', wheels: [[-0.8538, 0.3571, -1.4535], [0.8538, 0.3571, -1.4535], [-0.8416, 0.3571, 1.4535], [0.8417, 0.3571, 1.4535]],
  livery: 'nordwerk', paint: 0x1f4fa8, halfWidth: 1.043, nose: -2.318, tail: 2.617, tyreRadius: 0.3493,
  eye: [-0.36, 1.028, -0.026], bonnetEye: [0, 1.002, -1.243],
  cabin: {
    screenBase: [-0.8, 0.9], screenTop: [-0.358, 1.131], halfWidth: 0.815, roofY: 1.26, rearZ: 0.364, floorY: 0.193,
    pillar: [[-0.696, 0.906, -0.657], [-0.664, 0.983, -0.53], [-0.634, 1.047, -0.421], [-0.603, 1.107, -0.33]],
    header: { top: 1.148, curve: 0.114, z: -0.386 },
  },
  outline: [[-0.63, 0.42, -2.28], [-0.93, 0.4, -2.07], [-1.02, 0.5, -1.3], [-0.95, 0.5, 0], [-1.02, 0.5, 1.3], [-0.81, 0.45, 2.37], [-0.5, 0.45, 2.58]],
});

export const FERRARI = gt3({
  file: 'ferrari296', wheels: [[-0.8481, 0.351, -1.3302], [0.8479, 0.3516, -1.3302], [-0.8448, 0.3514, 1.3302], [0.845, 0.3508, 1.3302]],
  livery: 'fiamma', paint: 0xc8102e, halfWidth: 1.185, nose: -2.483, tail: 2.258, tyreRadius: 0.345,
  // the roof's front edge hangs to 0.99 m along the driver's line (z -0.4), below the glass's top: the eye
  // goes by that edge instead
  eye: [-0.36, 0.875, -0.06], bonnetEye: [0, 0.956, -1.333],
  cabin: {
    screenBase: [-1.321, 0.714], screenTop: [-0.465, 1.0], halfWidth: 0.82, roofY: 1.09, rearZ: 0.33, floorY: 0.04,
    pillar: [[-0.782, 0.752, -0.9], [-0.725, 0.873, -0.7], [-0.662, 0.94, -0.609], [-0.61, 1.013, -0.465], [-0.59, 1.038, -0.412]],
    header: { top: 0.995, curve: 0.034, z: -0.42 },
  },
  outline: [[-0.43, 0.42, -2.44], [-0.89, 0.4, -2.23], [-1.024, 0.5, -1.3], [-0.98, 0.5, 0], [-1.024, 0.5, 1.3], [-0.85, 0.45, 2.01], [-0.45, 0.45, 2.22]],
  tailLens: 1.85,
});
