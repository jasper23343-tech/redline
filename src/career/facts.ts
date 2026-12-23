import type { Road } from './sim';
import { specs } from './road';

export type TrackFacts = { km: number; corners: number; climb: number; topSpeed: number; character: string };
/** Official corner counts; kart tracks without one are measured. */
const corners: Record<string, number> = {
  'au-1953': 14, 'cn-2004': 16, 'jp-1962': 18, 'bh-2002': 15, 'sa-2021': 27, 'us-2022': 19, 'ca-1978': 14, 'mc-1929': 19,
  'es-1991': 14, 'at-1969': 10, 'gb-1948': 18, 'be-1925': 19, 'hu-1986': 14, 'nl-1948': 14, 'it-1922': 11, 'es-2026': 22,
  'az-2016': 20, 'sg-2008': 19, 'us-2012': 20, 'mx-1962': 17, 'br-1940': 15, 'us-2023': 17, 'qa-2004': 16, 'ae-2009': 16,
  'it-1914': 15, 'de-1932': 17, 'it-1953': 19, 'it-1972': 16, 'it-1951': 15, k1: 12, k2: 12,
};
const known = new WeakMap<Road, TrackFacts>();
/** Numbers for the menus, measured from the course itself. */
export function trackFacts(road: Road): TrackFacts {
  const before = known.get(road);
  if (before) return before;
  const car = specs[road.kart ? 0 : 4], ideal = road.speeds(car, road.lineCurve, 1, road.kart ? 40 : 100);
  const bends = road.bends(ideal), y = road.path.map((p) => p.y), top = Math.max(...ideal);
  const slow = bends.filter((b) => b.speed < top * 0.42).length, fast = bends.filter((b) => b.speed > top * 0.68).length;
  const character = road.street ? 'Street circuit' : slow > fast * 1.6 ? 'Technical' : fast > slow * 1.3 ? 'High speed' : 'Balanced';
  const facts = { km: road.L / 1000, corners: corners[road.id] ?? bends.length, climb: Math.round(Math.max(...y) - Math.min(...y)), topSpeed: Math.round(top * 3.6), character };
  known.set(road, facts);
  return facts;
}
