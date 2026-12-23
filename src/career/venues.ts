import type * as T from 'three';
import { place } from './places';
import type { Ground } from './scene/ground';
import type { Road } from './sim';

const accents: Record<string, number> = {
  'it-1914': 0xcc2831,
  'de-1932': 0x3374bf,
  'it-1953': 0xdf2922,
  'at-1969': 0xd42233,
  'it-1922': 0x12734d,
  'bh-2002': 0xcb1826,
  'es-1991': 0xc6262c,
  'gb-1948': 0x135889,
  'hu-1986': 0xa6353f,
  'be-1925': 0xe1a632,
  'au-1953': 0x068883,
  'nl-1948': 0xec6f14,
  'ae-2009': 0x17b9c1,
  'cn-2004': 0xbb2832,
  'us-2022': 0x17cacc,
  'mc-1929': 0xca3341,
  'ca-1978': 0xb32e31,
  'az-2016': 0x21a5bd,
  'sg-2008': 0x404ec1,
  'us-2012': 0xde3427,
  'mx-1962': 0x238451,
  'br-1940': 0xd7ba21,
  'qa-2004': 0x852644,
};
export function venueAccent(id: string) {
  return accents[id] ?? 0xd63735;
}

/** The real surroundings of a circuit. Returns spots the trackside furniture has to leave free. */
export function addVenue(scene: T.Scene, road: Road, id: string, dusk = false, land?: Ground, wet = false) {
  return land ? place(scene, road, id, dusk, land, wet) : [];
}
