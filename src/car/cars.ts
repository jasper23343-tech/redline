import { fleet } from './fleet';
/**
 * The cars the player can pick. Every one is a GT3 car with a made-up name; the comment on each entry says
 * which real body it stands for, so the right model ends up on the right car. Physics differ per car
 * (CarSpec); each body is its own model (models.ts), whose wheel layout and tyre radius the spec takes.
 *
 * Every car is balanced against the first one (BoP style): peak power ~410 kW, mass 1250-1330 kg and aero
 * within a few percent, so laps stay within ~2 % of each other and the cars differ in how they get there.
 * The player's pick is saved on this device; switching reloads the page.
 */
import { FERRARI_PLACEHOLDER, GT3_SPEC, type CarSpec, type ModelConfig } from './config';
import { PORSCHE, AMG, HURACAN, MCLAREN, CORVETTE, BMW, FERRARI, type Gt3Body } from './models';

const endurance = ['audi','gtr','mustang','bentley','mp650','sls','huracan','porsche','bmw'] as const;
export type CarId = 'solis' | 'valen' | 'arden' | `${typeof endurance[number]}24h` | typeof fleet[number]['id'] | 'redline' | 'porsche' | 'amg' | 'huracan' | 'mclaren' | 'corvette' | 'bmw' | 'ferrari';

export interface Car {
  id: CarId;
  name: string;           // menu name
  tagline: string;        // one line under the name
  layout: string;         // engine and drive, e.g. "Mid-engine NA V10 · RWD"
  model: ModelConfig;
  spec: CarSpec;
}

type SpecDelta = Omit<Partial<CarSpec>, 'engine' | 'gearbox' | 'aero' | 'lsd'> & {
  engine: Partial<CarSpec['engine']>;
  gearbox?: Partial<CarSpec['gearbox']>;
  aero?: Partial<CarSpec['aero']>;
  lsd?: Partial<CarSpec['lsd']>;
};

/**
 * A spec that differs from the first car's where `d` says; tyres, brake torque and steering stay shared.
 * The body's wheel layout and tyre radius replace the first car's; the final drive scales with the
 * radius so road speed per rpm (and so the gearing `d` was tuned with) stays the same.
 */
const spec = (body: Gt3Body, d: SpecDelta): CarSpec => {
  const r = body.wheelRadius;
  const final = (d.gearbox?.final ?? GT3_SPEC.gearbox.final) * (GT3_SPEC.wheelRadius / r);
  return {
    ...GT3_SPEC,
    ...d,
    wheelPos: body.wheelPos.map((p) => [...p]) as CarSpec['wheelPos'],
    wheelRadius: r,
    engine: { ...GT3_SPEC.engine, ...d.engine },
    gearbox: { ...GT3_SPEC.gearbox, ...d.gearbox, final },
    aero: { ...GT3_SPEC.aero, ...d.aero },
    lsd: { ...GT3_SPEC.lsd, ...d.lsd },
  };
};

export const CARS: Car[] = [
  {
    // the original car: the Ferrari 458 Italia body (FERRARI_PLACEHOLDER), GT3_SPEC physics.
    // The id stays 'redline' so saved cars, records and teams keep pointing at it.
    id: 'redline', name: 'Ferrari 458 Italia GT3', tagline: 'The benchmark. Rear-biased, revs to the sky.',
    layout: 'Mid-engine NA V8 · RWD', model: FERRARI_PLACEHOLDER, spec: GT3_SPEC,
  },
  {
    // role: rear-engine NA flat-six, high-revving; traction-strong, but lifting mid-corner swings the tail
    id: 'porsche', name: 'Porsche 911 GT3 R', tagline: 'Weight over the rear wheels. Lift and it bites back.',
    layout: 'Rear-engine NA flat-six · RWD', model: PORSCHE.model,
    spec: spec(PORSCHE, {
      mass: 1290, inertia: [1900, 2120, 470], cgHeight: 0.4, frontWeight: 0.39,
      spring: [118750, 153700], damperBump: [4940, 6360], damperRebound: [7600, 10070], arb: [52000, 44000],
      engine: {
        rpm:    [0,   1000, 2000, 3000, 4000, 5000, 6000, 7000, 7500, 8000, 8500, 9000, 9300, 9600, 10200],
        torque: [140, 220,  300,  355,  392,  418,  436,  450,  454,  452,  446,  436,  425,  400,  285],
        limiter: 9600, shiftRpm: 9150, inertia: 0.2,
      },
      gearbox: { final: 3.84 },
      lsd: { power: 0.45, coast: 0.15 },
    }),
  },
  {
    // role: front-mid NA V8, heavy, big torque; stable, long gearing
    id: 'amg', name: 'Mercedes-AMG GT3', tagline: 'Big-bore torque and a long stride. Unflappable.',
    layout: 'Front-mid NA V8 · RWD', model: AMG.model,
    spec: spec(AMG, {
      mass: 1330, inertia: [2050, 2109, 520], cgHeight: 0.428, frontWeight: 0.471,
      spring: [141782, 149698], damperBump: [5898, 6194], damperRebound: [9074, 9808], arb: [40121, 41947],
      brakes: { torque: 11500, bias: 0.629 },
      engine: {
        rpm:    [0,   1000, 2000, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500, 7000, 7400, 8000],
        torque: [250, 330,  450,  560,  600,  625,  635,  632,  618,  604,  594,  562,  522,  380],
        idle: 1100, limiter: 7400, shiftRpm: 7150, inertia: 0.28, dragBase: 24, dragPerKrpm: 8,
      },
      gearbox: { final: 2.96 },
      aero: { cda: 1.12, cla: 2.457 },
      lsd: { coast: 0.23 },
    }),
  },
  {
    // role: mid-engine NA V10, neutral balance, screams past 8500 rpm (RWD like every GT3)
    id: 'huracan', name: 'Lamborghini Huracán GT3', tagline: 'Ten cylinders, perfectly neutral, howling to 8700.',
    layout: 'Mid-engine NA V10 · RWD', model: HURACAN.model,
    spec: spec(HURACAN, {
      mass: 1290, inertia: [1800, 1944, 470], cgHeight: 0.415, frontWeight: 0.415,
      spring: [134033, 143759], damperBump: [5576, 5949], damperRebound: [8578, 9419], arb: [47081, 53054],
      brakes: { torque: 11500, bias: 0.655 },
      engine: {
        rpm:    [0,   1000, 2000, 3000, 4000, 5000, 6000, 6500, 7000, 7500, 8000, 8250, 8500, 8700, 9300],
        torque: [180, 260,  350,  410,  450,  475,  495,  505,  510,  506,  488,  475,  458,  440,  320],
        limiter: 8700, shiftRpm: 8450, inertia: 0.24,
      },
      gearbox: { final: 3.48 },
      lsd: { coast: 0.2 },
    }),
  },
  {
    // role: mid-engine twin-turbo V8, light, high downforce, flat torque; nervous at the limit
    id: 'mclaren', name: 'McLaren 720S GT3', tagline: 'Featherweight, pinned by downforce. Twitchy on the edge.',
    layout: 'Mid-engine twin-turbo V8 · RWD', model: MCLAREN.model,
    spec: spec(MCLAREN, {
      mass: 1260, inertia: [1720, 1790, 450], cgHeight: 0.4, frontWeight: 0.428,
      spring: [126710, 156901], damperBump: [5271, 6492], damperRebound: [8109, 10280], arb: [39138, 56730],
      brakes: { torque: 11500, bias: 0.68 },
      engine: {
        rpm:    [0,   1000, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 6500, 7000, 7500, 8000, 8600],
        torque: [200, 280,  420,  520,  570,  585,  585,  585,  580,  572,  555,  515,  465,  330],
        limiter: 8000, shiftRpm: 7750, inertia: 0.21,
      },
      gearbox: { final: 3.2 },
      aero: { cda: 1.14, cla: 2.451, front: 0.4 },
      lsd: { coast: 0.24 },
    }),
  },
  {
    // role: mid-engine NA flat-plane V8, good traction, low drag
    id: 'corvette', name: 'Corvette C8.R GT3', tagline: 'Slippery and planted. Puts every newton down.',
    layout: 'Mid-engine NA flat-plane V8 · RWD', model: CORVETTE.model,
    spec: spec(CORVETTE, {
      mass: 1300, inertia: [1850, 1949, 480], cgHeight: 0.419, frontWeight: 0.437,
      spring: [126755, 134862], damperBump: [5273, 5581], damperRebound: [8112, 8836], arb: [54051, 43991],
      brakes: { torque: 11500, bias: 0.608 },
      engine: {
        rpm:    [0,   1000, 2000, 3000, 4000, 5000, 6000, 6500, 7000, 7500, 8000, 8500, 8800, 9400],
        torque: [200, 290,  380,  440,  480,  500,  515,  520,  520,  512,  488,  460,  440,  320],
        limiter: 8800, shiftRpm: 8550, inertia: 0.24,
      },
      gearbox: { final: 3.52 },
      aero: { cda: 1.03, cla: 2.3 },
      lsd: { power: 0.42, coast: 0.27 },
    }),
  },
  {
    // role: front-engine turbo straight-six, long wheelbase, very stable, leans to understeer
    id: 'bmw', name: 'BMW M4 GT3', tagline: 'Long, calm and planted. Pushes before it slides.',
    layout: 'Front-engine turbo straight-six · RWD', model: BMW.model,
    spec: spec(BMW, {
      mass: 1320, inertia: [2150, 2190, 510], cgHeight: 0.429, frontWeight: 0.451,
      spring: [143626, 150622], damperBump: [5975, 6233], damperRebound: [9192, 9868], arb: [36352, 42813],
      brakes: { torque: 11500, bias: 0.669 },
      engine: {
        rpm:    [0,   1000, 1500, 2000, 2500, 3000, 4000, 5000, 5500, 6000, 6500, 7000, 7300, 7900],
        torque: [230, 330,  450,  560,  630,  660,  668,  664,  658,  648,  600,  556,  520,  380],
        idle: 1200, limiter: 7300, shiftRpm: 7050, inertia: 0.26,
      },
      gearbox: { final: 2.92 },
      aero: { cla: 2.456 },
      lsd: { power: 0.49, coast: 0.32 },
    }),
  },
  {
    // role: mid-engine twin-turbo V6, agile, strong mid-range
    id: 'ferrari', name: 'Ferrari 296 GT3', tagline: 'Compact and eager. Shoves hard out of every turn.',
    layout: 'Mid-engine twin-turbo V6 · RWD', model: FERRARI.model,
    spec: spec(FERRARI, {
      mass: 1270, inertia: [1760, 1781, 460], cgHeight: 0.408, frontWeight: 0.433,
      spring: [130910, 143448], damperBump: [5446, 5936], damperRebound: [8378, 9398], arb: [36223, 52986],
      brakes: { torque: 11500, bias: 0.655 },
      engine: {
        rpm:    [0,   1000, 2000, 2500, 3000, 4000, 5000, 5500, 6000, 6500, 7000, 7500, 8000, 8300, 8900],
        torque: [190, 270,  410,  500,  560,  615,  625,  622,  615,  600,  560,  520,  490,  460,  330],
        limiter: 8300, shiftRpm: 8050, inertia: 0.21,
      },
      gearbox: { final: 3.32 },
      aero: { cda: 1.158, cla: 2.446 },
      lsd: { coast: 0.2 },
    }),
  },
];

for (const f of fleet) {
  const donor = CARS.find(c => c.id === f.base)!;
  const wheels = f.wheels.map(p => [...p]) as CarSpec['wheelPos'];
  const radius = wheels[2][1];
  const model: ModelConfig = {
    ...donor.model, url: 'models/' + f.id + '.glb', paint: f.paint, livery: f.id,
    tyreRadius: radius, aoSize: [f.width + .45, f.tail - f.nose + .6],
    eye: [...f.eye], bonnetEye: [0, f.bonnetEye[1]+.1, f.bonnetEye[2]],
    headZ: f.nose + 1, liveryFit: [2.258/f.width, 4.523/(f.tail-f.nose), (f.nose+f.tail)/2],
    hull: donor.model.hull.map(([x,y,z]) => [x*f.width/(donor.model.aoSize[0]-.45), y, z*(f.tail-f.nose)/(donor.model.aoSize[1]-.6)]),
  };
  const spec = { ...donor.spec, mass:f.mass, wheelPos:wheels, wheelRadius:radius,
    gearbox:{...donor.spec.gearbox, final:donor.spec.gearbox.final * donor.spec.wheelRadius / radius} };
  CARS.push({id:f.id, name:f.name, layout:f.layout, tagline:f.tagline, model, spec});
}

// Club-built GTs. Dimensions match the hubs and body profiles in tools/club_racers.py.
for (const [id,name,base,axle,nose,tail,eyeY,eyeZ,color] of [
  ['solis','Apex Solis GT3','mclaren',1.32,-2.29,2.25,1.01,-.18,0xff6217],
  ['valen','Apex Valen GT3','amg',1.41,-2.41,2.30,1.14,.36,0x046b58],
  ['arden','Apex Arden GT3','porsche',1.27,-2.23,2.19,1.16,.14,0x3f53c3],
] as const){
  const donor=CARS.find(c=>c.id===base)!;
  const wheelPos:CarSpec['wheelPos']=[[-.839,.341,-axle],[.839,.341,-axle],[-.839,.341,axle],[.839,.341,axle]];
  const model:ModelConfig={...donor.model,url:'models/'+id+'.glb',paint:color,livery:id,
    tyreRadius:.341,eye:[-.36,eyeY,eyeZ],bonnetEye:[0,.91,nose+1.12],tailLens:undefined,
    aoSize:[2.5,tail-nose+.6],liveryFit:[1.1,4.523/(tail-nose),(nose+tail)/2],headZ:nose+1,
    hull:donor.model.hull.map(([x,y,z])=>[x,y,z*(tail-nose)/(donor.model.aoSize[1]-.6)])};
  const spec={...donor.spec,wheelPos,wheelRadius:.341,
    gearbox:{...donor.spec.gearbox,final:donor.spec.gearbox.final*donor.spec.wheelRadius/.341}};
  CARS.push({id,name,model,spec,layout:donor.layout,tagline:'Apex Club original · '+donor.layout});
}

// Independent records and setup for the long-distance packages.
for(const base of endurance){
  const car=CARS.find(c=>c.id===base)!;
  const id=`${base}24h` as const;
  const {aero,gearbox}=car.spec;
  CARS.push({...car,id,name:car.name+' · Club 24H',
    tagline:'Club endurance build. Taller gearing, low-drag aero and auxiliary lamps.',
    model:{...car.model,livery:id,paint:0x152234,endurance:true},
    spec:{...car.spec,mass:car.spec.mass+12,gearbox:{...gearbox,final:gearbox.final*.965},
      aero:{...aero,cda:aero.cda*.966,cla:aero.cla*.938}}});
}

export const carById = (id: string): Car | undefined => CARS.find((c) => c.id === id);

const KEY = 'apex.car.v1';

/** the car to drive: ?car=<id> in the address (not saved), else the saved pick, else the first car */
export function selectedCar(): Car {
  const q = new URLSearchParams(location.search).get('car');
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* ignore */ }
  return carById(q ?? '') ?? carById(saved ?? '') ?? CARS[0];
}

export function saveCar(id: CarId) {
  try { localStorage.setItem(KEY, id); } catch { /* ignore */ }
}

/**
 * The storage key for a car's best lap, ghost and mode records on a circuit. The first car keeps the bare
 * track name, so saves from before there was a choice of car stay its own.
 */
export const recordKey = (trackName: string, car: CarId) => (car === 'redline' ? trackName : `${trackName}|${car}`);

const G = 9.81;

/** engine torque (Nm) at rpm, linear between the curve's points */
function torqueAt(e: CarSpec['engine'], rpm: number): number {
  const { rpm: x, torque: y } = e;
  if (rpm <= x[0]) return y[0];
  for (let i = 1; i < x.length; i++) {
    if (rpm <= x[i]) return y[i - 1] + ((y[i] - y[i - 1]) * (rpm - x[i - 1])) / (x[i] - x[i - 1]);
  }
  return y[y.length - 1];
}

export interface CarStats {
  kw: number;        // peak engine power up to the limiter
  kg: number;
  downforce: number; // N at 200 km/h
  topKmh: number;    // where drive force meets drag and rolling resistance, or the limiter in top gear
}

/** headline numbers for the menu, worked out from the spec */
export function carStats(s: CarSpec): CarStats {
  let kw = 0;
  for (let rpm = 1000; rpm <= s.engine.limiter; rpm += 50) kw = Math.max(kw, (torqueAt(s.engine, rpm) * rpm) / 9549);
  const { ratios, final, efficiency } = s.gearbox;
  let top = 0;
  for (let v = 1; v < 120; v += 0.05) {
    const resist = 0.5 * s.aero.rho * s.aero.cda * v * v + s.tyre.rollingRes * s.mass * G;
    let drive = 0;
    for (const r of ratios) {
      const rpm = ((v / s.wheelRadius) * r * final * 60) / (2 * Math.PI);
      if (rpm <= s.engine.limiter) drive = Math.max(drive, (torqueAt(s.engine, rpm) * r * final * efficiency) / s.wheelRadius);
    }
    if (drive < resist) break;
    top = v;
  }
  const v200 = 200 / 3.6;
  return { kw, kg: s.mass, downforce: 0.5 * s.aero.rho * s.aero.cla * v200 * v200, topKmh: top * 3.6 };
}
