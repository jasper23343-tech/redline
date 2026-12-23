/**
 * Car definition: physics spec (GT3, Porsche 911 GT3 R 992-like) and the visual model config.
 *
 * Car space (model space): origin on the ground under the car centre, x = right, y = up, -z = forward.
 * The physics body frame uses the same axes with its origin at the centre of gravity.
 */

export type Vec3 = [number, number, number];

export interface ModelConfig {
  endurance?: boolean;
  /** GLB path relative to import.meta.env.BASE_URL */
  url: string;
  /** soft contact-shadow texture under the car (optional) */
  aoUrl?: string;
  /** shadow quad size: [width (x), length (z)] in metres */
  aoSize: [number, number];
  /** wheel node names in FL, FR, RL, RR order; their positions define the physics wheel base */
  wheelNodes: [string, string, string, string];
  /** materials that receive the livery paint */
  paintMaterials: string[];
  /** materials rendered as glass */
  glassMaterials: string[];
  /** nodes hidden in cockpit view (road-car interior replaced by the procedural GT3 cockpit) */
  cockpitHide: string[];
  /** driver's eye in car space */
  eye: Vec3;
  /** bonnet camera in car space */
  bonnetEye: Vec3;
  /** tyre radius as modelled */
  tyreRadius: number;
  /** cabin landmarks the procedural cockpit is built around (car space) */
  cabin: {
    /** windscreen base (lower edge) z and y at the driver's x */
    screenBase: [number, number];
    /** windscreen top (header) z and y */
    screenTop: [number, number];
    /** half width of the cabin at the doors (inner) */
    halfWidth: number;
    /** roof liner height */
    roofY: number;
    /** rear bulkhead z */
    rearZ: number;
    /** floor height */
    floorY: number;
    /** open-top shell: build a procedural hard top (roof, side and rear glass) */
    hardtop?: boolean;
    /** windscreen side edge on the left (base to top corner); the A-pillar trims and cage follow it */
    pillar?: Vec3[];
    /** windscreen top edge: y = top - curve * x^2 at z = headerZ */
    header?: { top: number; curve: number; z: number };
  };
  /** collision hull points (car space) checked against the barriers */
  hull: Vec3[];
  /** plain paint colour (sRGB hex), used when no livery applies */
  paint: number;
  /** livery id from LIVERIES in livery.ts (default: DEFAULT_LIVERY) */
  livery?: string;
  /** windscreen banner strip along the glass top edge (car space); omit for none */
  banner?: { top: number; curve: number; height: number; halfWidth: number; z0: number; z1: number };
  /**
   * The model has its own roof and cabin (the GT3 models in public/models/cars.json). Its cockpitHide
   * nodes show outside the cockpit view only and the procedural cockpit shows inside it only, the
   * road-car cabin trim pass is skipped, and the paint's back faces render as dark trim from inside.
   * Meshes are matched by mesh name as well as material name (paint, glass, headlight, taillight,
   * wheel_xx_tyre, brake_disc_xx, caliper_xx); the rest keep the model's own colours.
   */
  ownCabin?: boolean;
  /** livery fit to this body: x scale, z scale, z centre (car point -> the livery's reference body) */
  liveryFit?: [number, number, number];
  /** models without a taillight mesh: glass behind this z is the tail-lamp lens */
  tailLens?: number;
  /** headlight-mesh parts further back than this z are not lamps (badges, cabin LEDs) */
  headZ?: number;
  /** build the coupe roof, wing, splitter and race wheels onto the open 458 body (gt3Kit.ts) */
  gt3Kit?: boolean;
}

export const FERRARI_PLACEHOLDER: ModelConfig = {
  gt3Kit: true,
  url: 'models/ferrari.glb',
  aoUrl: 'models/ferrari_ao.png',
  aoSize: [0.655 * 4, 1.3 * 4],
  wheelNodes: ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'],
  paintMaterials: ['Body_Color'],
  glassMaterials: ['Glass_Gray'],
  cockpitHide: ['trim', 'leather', 'carpet', 'carbon_fibre_trim', 'carbon fibre', 'blue', 'steering_wheel'],
  eye: [-0.36, 1.035, 0.07],
  bonnetEye: [0, 0.99, -1.22],
  tyreRadius: 0.36,
  cabin: {
    screenBase: [-1.1, 0.84],
    screenTop: [-0.3, 1.18],
    halfWidth: 0.84,
    roofY: 1.165,
    rearZ: 0.46,
    floorY: 0.2,
    hardtop: true,
    pillar: [[-0.702, 0.851, -0.802], [-0.716, 0.887, -0.718], [-0.698, 0.937, -0.637], [-0.682, 0.97, -0.585], [-0.663, 1.005, -0.529],
      [-0.642, 1.038, -0.473], [-0.622, 1.068, -0.421], [-0.586, 1.112, -0.338], [-0.556, 1.137, -0.299]],
    header: { top: 1.197, curve: 0.16, z: -0.289 },
  },
  hull: [
    [-0.6, 0.32, -2.25], [0.6, 0.32, -2.25], [-0.9, 0.36, -2.05], [0.9, 0.36, -2.05],
    [-0.97, 0.45, -1.3], [0.97, 0.45, -1.3], [-0.97, 0.5, 0.0], [0.97, 0.5, 0.0],
    [-0.97, 0.5, 1.35], [0.97, 0.5, 1.35], [-0.9, 0.5, 2.1], [0.9, 0.5, 2.1],
    [-0.55, 0.5, 2.25], [0.55, 0.5, 2.25],
  ],
  paint: 0xb3121c,
  livery: 'redline',
  banner: { top: 1.202, curve: 0.16, height: 0.07, halfWidth: 0.72, z0: -1.25, z1: -0.2 },
};

export interface CarSpec {
  mass: number;
  /** principal inertia in body axes: [pitch (x), yaw (y), roll (z)] kg m^2 */
  inertia: Vec3;
  cgHeight: number;
  /** front axle weight share */
  frontWeight: number;
  /** wheel centres at static ride height (car space), FL FR RL RR; overwritten from the model when it loads */
  wheelPos: [Vec3, Vec3, Vec3, Vec3];
  wheelRadius: number;
  wheelInertia: [number, number];          // front, rear (wheel + tyre + disc + hub + shaft)
  spring: [number, number];                // N/m wheel rate
  damperBump: [number, number];            // N/(m/s) low speed
  damperRebound: [number, number];
  damperKnee: number;                      // m/s, digressive above
  damperHighRatio: number;                 // high-speed slope / low-speed slope
  arb: [number, number];                   // N/m per m of wheel travel difference
  bumpStop: number;                        // compression (m) where the bump stop starts
  bumpStopRate: number;                    // N/m, progressive
  droop: number;                           // m of extension below static before the wheel hangs
  rollCentre: [number, number];            // m above the contact patch where planar tyre forces act
  tyre: {
    mu: number;                            // peak friction (slick)
    kappaPeak: number;
    alphaPeakDeg: number;
    Cx: number; Ex: number;
    Cy: number; Ey: number;
    loadSens: number;                      // friction loss per unit (Fz/Fz0 - 1)
    fz0: number;
    sigmaX: number;                        // relaxation lengths (m)
    sigmaY: number;
    rollingRes: number;
  };
  engine: {
    rpm: number[];
    torque: number[];                      // Nm at full throttle
    idle: number;
    limiter: number;
    shiftRpm: number;
    inertia: number;                       // crank + flywheel + clutch + gearbox input
    dragBase: number;                      // Nm, closed-throttle drag (engine braking)
    dragPerKrpm: number;
  };
  gearbox: {
    ratios: number[];
    reverse: number;
    final: number;
    efficiency: number;
    upTime: number;                        // ignition cut on upshift (s)
    downTime: number;
  };
  clutchTorque: number;                    // Nm at the crank, fully engaged
  lsd: { preload: number; power: number; coast: number };
  aero: { cda: number; cla: number; front: number; rho: number };
  brakes: { torque: number; bias: number };
  steering: { lock: number; wheelLockDeg: number; ackermann: number };
}

export const GT3_SPEC: CarSpec = {
  mass: 1300,
  inertia: [1850, 2000, 480],
  cgHeight: 0.42,
  frontWeight: 0.43,
  wheelPos: [[-0.836, 0.36, -1.155], [0.836, 0.36, -1.155], [-0.823, 0.36, 1.496], [0.823, 0.36, 1.496]],
  wheelRadius: 0.36,
  wheelInertia: [1.2, 1.5],
  spring: [125000, 145000],
  damperBump: [5200, 6000],
  damperRebound: [8000, 9500],
  damperKnee: 0.1,
  damperHighRatio: 0.35,
  arb: [45000, 50000],
  bumpStop: 0.045,
  bumpStopRate: 450000,
  droop: 0.075,
  rollCentre: [0.05, 0.09],
  tyre: {
    mu: 1.6,
    kappaPeak: 0.1,
    alphaPeakDeg: 5.5,
    Cx: 1.6, Ex: 0.1,
    Cy: 1.45, Ey: -0.6,
    loadSens: 0.11,
    fz0: 3600,
    sigmaX: 0.12,
    sigmaY: 0.3,
    rollingRes: 0.013,
  },
  engine: {
    rpm:    [0,   1000, 2000, 3000, 4000, 5000, 6000, 6500, 7000, 7500, 8000, 8750, 9000, 9400, 10000],
    torque: [150, 230,  310,  365,  405,  432,  455,  465,  470,  468,  460,  448,  436,  410,  300],
    idle: 1500,
    limiter: 9400,
    shiftRpm: 8900,
    inertia: 0.22,
    dragBase: 18,
    dragPerKrpm: 7,
  },
  gearbox: {
    ratios: [3.15, 2.3, 1.85, 1.53, 1.31, 1.13],
    reverse: 3.0,
    final: 3.76,
    efficiency: 0.92,
    upTime: 0.06,
    downTime: 0.08,
  },
  clutchTorque: 900,
  lsd: { preload: 120, power: 0.35, coast: 0.25 },
  aero: { cda: 1.1, cla: 2.4, front: 0.38, rho: 1.16 },
  brakes: { torque: 11500, bias: 0.67 },
  steering: { lock: 0.42, wheelLockDeg: 270, ackermann: 0.3 },
};
