import fs from 'node:fs';
import { Heat, Road } from '../../../src/career/sim.ts';
import * as S from '../../../src/career/state.ts';
import { pilot } from '../../../src/career/pilot.ts';
export { Heat, Road, S, pilot };
export const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
export function career(tier: number, round: number, o: any = {}) {
  const c: any = S.start('Test', 'India', o.team ?? 0, 1); Object.assign(c, { tier, round, ai: o.ai ?? 55, grid: o.grid ?? 4, decision: 1, seed: o.seed ?? 420, distance: o.distance ?? 0 });
  if (o.wet !== undefined) for (let i = 0; i < 400 && S.rain(c) !== o.wet; i++) c.seed++;
  c.tyre = o.tyre ?? (S.rain(c) ? 2 : 0); return c;
}
export const roads = new Map<string, any>();
export const roadOf = (c: any) => { const v = S.venue(c); if (!roads.has(v)) roads.set(v, new Road(v, routes)); return roads.get(v); };
export const heat = (c: any, kind: any = 'race') => new Heat(c, roadOf(c), kind);
export function run(h: any, o: any = {}) { const t = o.max ?? 1500; while (!h.finished && h.clock < t && !(o.until && o.until(h))) { const u = pilot(h, o.nerve ?? 0.95); h.wantWing = h.wingReady && !u.stop; o.each?.(h, u); h.step(1 / 60, u); } return h; }
