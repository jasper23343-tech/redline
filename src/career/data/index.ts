import { teams as karts } from './karts';
import { teams as f4 } from './f4';
import { teams as f3 } from './f3';
import { teams as f2 } from './f2';
import { teams as f1 } from './f1';
import type { RealDriver, RealTeam } from './types';
export type { RealDriver, RealTeam } from './types';

/** Entries by tier, in the order of the team slots of state.ts. Unofficial: names belong to their owners. */
export const entries: RealTeam[][] = [karts, f4, f3, f2, f1];

/** Everyone once, in the highest series where they hold a race seat. Reserves count for their own series only when they race nowhere. */
export const people: { driver: RealDriver; tier: number }[] = [];
const seen = new Map<string, number>();
for (const race of [true, false])
  for (let tier = 4; tier >= 0; tier--)
    for (const team of entries[tier])
      for (const driver of race ? team.drivers.slice(0, 2) : team.drivers.slice(2)) {
        if (seen.has(driver.name)) continue;
        seen.set(driver.name, people.length);
        people.push({ driver, tier });
      }
/** Place in `people`. */
export const personAt = (name: string) => seen.get(name)!;
