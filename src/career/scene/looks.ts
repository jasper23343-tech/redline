import type { Weather } from '../../gfx/Weather';

/** Art direction of a venue. */
export type Look = {
  hour: number;
  weather: Weather;
  /** races under floodlights */
  night: boolean;
  land: 'meadow' | 'dry' | 'desert' | 'city' | 'dunes';
  kerb: [number, number];
  /** height of the hills around the course, metres */
  hills: number;
  /** trees: share of the ground they cover and share of firs among them */
  trees: number;
  fir: number;
  /** buildings close behind the barriers */
  blocks: number;
};
const base: Look = { hour: 15.6, weather: 'clear', night: false, land: 'meadow', kerb: [0xc9201e, 0xe9e7e1], hills: 14, trees: 0.42, fir: 0.25, blocks: 0 };
const looks: Record<string, Partial<Look>> = {
  k1: { hour: 17.6, fir: 0.05, trees: 0.3, hills: 8 },
  k2: { hour: 16.6, fir: 0.5, trees: 0.55, hills: 3, kerb: [0x1f6fb5, 0xe9e7e1] },
  k3: { hour: 15, trees: 0.35, fir: 0.3, hills: 4, kerb: [0xd9a514, 0x24272b] },
  k4: { hour: 18.4, trees: 0.25, fir: 0.05, hills: 4, kerb: [0x2d8f55, 0xe9e7e1] },
  'au-1953': { hour: 16.2, trees: 0.5, fir: 0.02, hills: 4, kerb: [0x1d7a4d, 0xe6c93a] },
  'cn-2004': { hour: 15.4, weather: 'cloudy', trees: 0.22, fir: 0.1, hills: 3 },
  'jp-1962': { hour: 15.2, trees: 0.6, fir: 0.55, hills: 26 },
  'bh-2002': { night: true, land: 'desert', trees: 0.015, hills: 12 },
  'sa-2021': { night: true, land: 'city', trees: 0.05, hills: 2, kerb: [0x1c8c58, 0xe9e7e1] },
  'us-2022': { hour: 16.8, land: 'meadow', trees: 0.12, fir: 0, hills: 1, kerb: [0x1597a5, 0xe45b8f] },
  'ca-1978': { hour: 15, trees: 0.5, fir: 0.2, hills: 3 },
  'mc-1929': { hour: 15.5, land: 'city', trees: 0.12, fir: 0.2, hills: 70 },
  'es-1991': { hour: 16.4, land: 'dry', trees: 0.3, fir: 0.35, hills: 34 },
  'at-1969': { hour: 16.6, trees: 0.4, fir: 0.88, hills: 90 },
  'gb-1948': { hour: 15.2, weather: 'cloudy', trees: 0.2, fir: 0.05, hills: 3 },
  'be-1925': { hour: 16.9, trees: 0.8, fir: 0.88, hills: 60, kerb: [0xd52b1e, 0xf0c419] },
  'hu-1986': { hour: 16.2, land: 'dry', trees: 0.36, fir: 0.1, hills: 24, kerb: [0xc9201e, 0x2e7d4f] },
  'nl-1948': { hour: 16.4, land: 'dunes', trees: 0.05, fir: 0.2, hills: 13 },
  'it-1922': { hour: 17.4, trees: 0.78, fir: 0.08, hills: 2, kerb: [0xc9201e, 0x1f7f4c] },
  'it-1953': { hour: 16.3, trees: 0.4, fir: 0.2, hills: 22, kerb: [0xc9201e, 0x1f7f4c] },
  'it-1914': { hour: 16.8, land: 'dry', trees: 0.52, fir: 0.45, hills: 55, kerb: [0xc9201e, 0x1f7f4c] },
  'es-2026': { hour: 17.2, land: 'city', trees: 0.14, fir: 0.3, hills: 6 },
  'az-2016': { hour: 17.2, land: 'city', trees: 0.1, fir: 0.1, hills: 4 },
  'sg-2008': { night: true, land: 'city', trees: 0.2, fir: 0, hills: 1 },
  'us-2012': { hour: 15.8, land: 'dry', trees: 0.16, fir: 0.05, hills: 18, kerb: [0xc9201e, 0x27509b] },
  'mx-1962': { hour: 15.4, trees: 0.24, fir: 0.15, hills: 6, kerb: [0x1f7f4c, 0xc9201e] },
  'br-1940': { hour: 16.4, trees: 0.38, fir: 0.05, hills: 20, kerb: [0x1f7f4c, 0xe6c93a] },
  'us-2023': { night: true, land: 'city', trees: 0.03, hills: 2 },
  'qa-2004': { night: true, land: 'desert', trees: 0.01, hills: 4 },
  'ae-2009': { hour: 18.75, land: 'desert', trees: 0.03, hills: 3, kerb: [0x1c70b8, 0xe9e7e1] },
  'it-1972': { hour: 16.6, land: 'dry', trees: 0.12, fir: 0.15, hills: 3, kerb: [0x1f5fae, 0xe9e7e1] },
  'it-1951': { hour: 16.9, land: 'dry', trees: 0.34, fir: 0.3, hills: 26, kerb: [0xc9201e, 0x1f7f4c] },
  'de-1932': { hour: 15.8, trees: 0.66, fir: 0.7, hills: 6 },
};
export function look(id: string, wet: boolean): Look {
  const l = { ...base, ...looks[id] };
  if (l.night) l.hour = 21.5;
  if (wet) { l.weather = 'rain'; if (!l.night) l.hour = 15.2; }
  return l;
}
