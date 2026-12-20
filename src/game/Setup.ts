import { ABS_DEFAULT, TC_DEFAULT, type Vehicle } from '../car/Vehicle';

/** What the garage changes on the car. Saved between visits. */
export interface CarSetup {
  fuel: number;          // litres in the tank at the start of a session
  compound: Compound;
  brakeBias: number;     // share of brake torque on the front axle, 0.5..0.75
  tc: number;            // 0 = off .. 5
  abs: number;           // 0 = off .. 5
}

export type Compound = 'soft' | 'medium' | 'hard' | 'wet';

export const COMPOUNDS: Compound[] = ['soft', 'medium', 'hard', 'wet'];

/** peak grip and how fast each compound wears (endurance) relative to medium */
export const COMPOUND = {
  soft: { grip: 1.035, wear: 1.6 },
  medium: { grip: 1.0, wear: 1.0 },
  wet: { grip: 0.88, wear: 1.3 },
  hard: { grip: 0.97, wear: 0.6 },
} as const;

export function recommendedTyre(wetness:number, metres:number):Compound {
  if(wetness>.65)return 'wet';
  return metres<16000?'soft':metres<30000?'medium':'hard';
}

export const tyreGrip = (c: Compound, wetness: number) => c === 'wet' ? .88 + .25 * wetness : COMPOUND[c].grip;

export const FUEL = { min: 5, max: 120, density: 0.74 };   // litres, kg/l
/** the spec's mass is the car with this much fuel on board */
const SPEC_FUEL = 45;

export const DEFAULT_SETUP: CarSetup = { fuel: 45, compound: 'medium', brakeBias: 0.67, tc: TC_DEFAULT, abs: ABS_DEFAULT };

const KEY = 'apex.setup.v1';

export function loadSetup(): CarSetup {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = { ...DEFAULT_SETUP, ...JSON.parse(raw) } as CarSetup;
      if (!COMPOUNDS.includes(s.compound)) s.compound = 'medium';
      return s;
    }
  } catch { /* ignore */ }
  return { ...DEFAULT_SETUP };
}

export function saveSetup(s: CarSetup) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

const dryMass = new WeakMap<Vehicle, number>();

/** Mass for `litres` of fuel on board; the rest of the spec is untouched. */
export function setFuel(v: Vehicle, litres: number) {
  if (!dryMass.has(v)) dryMass.set(v, v.spec.mass - SPEC_FUEL * FUEL.density);
  v.spec.mass = dryMass.get(v)! + Math.max(0, litres) * FUEL.density;
}

/** Puts a setup on the car. `tcOverride` is a mode's rule (drifting runs with TC off). */
export function applySetup(v: Vehicle, s: CarSetup, tcOverride?: number) {
  setFuel(v, s.fuel);
  v.spec.brakes.bias = s.brakeBias;
  v.gripScale = tyreGrip(s.compound, v.wetness);
  v.assists.abs = s.abs;
  v.assists.tc = tcOverride ?? s.tc;
  v.rearGrip = 1; v.lockScale = 1;
}

/** drift-spec car: harder rear tyres that let go under power, more steering lock, no stability steering.
 *  Steering assist comes back from the settings when the session ends (main re-applies them). */
export const DRIFT_SETUP = { rearGrip: 0.8, lockScale: 2.5 };
export function applyDriftSetup(v: Vehicle) {
  v.rearGrip = DRIFT_SETUP.rearGrip; v.lockScale = DRIFT_SETUP.lockScale;
  v.assists.steeringAssist = false;
}
