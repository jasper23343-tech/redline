import type { ModeId } from './modes';

/** one car's mode records on one circuit */
export interface TrackRecords {
  driftBest: number;            // best score attack total
  driftChain: number;           // best single chain
  endurance: Record<string, number>; // variant (laps) -> best total time, s
}

/** The player's level, distance and per-circuit mode records. Saved between visits. */
export interface Profile {
  name: string;
  xp: number;
  km: number;
  laps: number;
  lastMode: ModeId | null;
  lastVariant: string | null;
  /** by car and circuit (recordKey in car/cars.ts), like the best-lap and ghost keys */
  records: Record<string, TrackRecords>;
}

const KEY = 'apex.profile.v1';

const blank = (): Profile => ({ name: 'Driver', xp: 0, km: 0, laps: 0, lastMode: null, lastVariant: null, records: {} });
const FIRST_TRACK = 'Nürburgring Nordschleife';

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const { driftBest, driftChain, endurance, ...rest } = JSON.parse(raw);
      const p: Profile = { ...blank(), ...rest };
      // profiles saved before there was a second circuit kept their records at the top level
      if (!p.records[FIRST_TRACK] && (driftBest || driftChain || endurance)) {
        p.records[FIRST_TRACK] = { driftBest: driftBest ?? 0, driftChain: driftChain ?? 0, endurance: endurance ?? {} };
      }
      return p;
    }
  } catch { /* ignore */ }
  return blank();
}

/** the records for one car on one circuit, created empty on first use */
export function recordsFor(p: Profile, recordKey: string): TrackRecords {
  return (p.records[recordKey] ??= { driftBest: 0, driftChain: 0, endurance: {} });
}

export function saveProfile(p: Profile) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

/** XP to go from `level` to the next one */
const step = (level: number) => 1000 + 250 * (level - 1);

export function levelOf(xp: number): { level: number; into: number; need: number } {
  let level = 1, left = xp;
  while (left >= step(level)) { left -= step(level); level++; }
  return { level, into: left, need: step(level) };
}

/** what earns XP */
export const XP = { perKm: 10, lap: 200, personalBest: 500, driftPer: 0.01, enduranceFinish: 1000 };
