/** How a town looks and what the land does. One line per circuit. */
export type Style = {
  /** share of the real hills beyond the barriers */
  relief?: number;
  /** colour of the water, none when left out */
  water?: number;
  /** water below the lowest point of the road, metres */
  depth?: number;
  quay?: number;
  walls: number[];
  towers: number[];
  halls: number[];
  roof: number;
  tiles: number[];
  /** share of tall buildings with a glass skin, and of flats with balconies */
  glass: number;
  balcony: number;
  /** lit bands on top of the towers at night */
  neon?: number[];
  /** light of the city on the haze at night */
  glow?: number;
  /** paved this far around the houses, metres */
  paved?: number;
  palms?: { every: number; off: number; h: number; where?: [number, number, number, number][]; side?: number };
};
const lake = 0x1f3a3a;
export const styles: Record<string, Partial<Style>> & { base: Style } = {
  base: {
    walls: [0xcfc8ba, 0xb9b1a4, 0xd8d3c8, 0xa99f92, 0xc2b8a2], towers: [0x9fb0ba, 0x8697a4, 0xb7b6b0, 0x6f8496], halls: [0xc9cdce, 0xb4babd, 0xdadcdb, 0x9da6ab],
    roof: 0x8b8b87, tiles: [0x9a5a3e, 0x8a4c36, 0x6b5a50], glass: 0.7, balcony: 0.3,
  },
  'au-1953': { water: 0x2c4a50, depth: 1.3, quay: 0x8f8b80, walls: [0xc9b9a0, 0xa9674c, 0xd9d2c4, 0x8f8478, 0xb8a792], glass: 0.75, palms: { every: 34, off: 7, h: 11, where: [[-380, 60, -720, -420], [-80, 200, 640, 500]] } },
  'cn-2004': { water: lake, depth: 2.4 },
  'jp-1962': { relief: 0.8, water: 0x35524c, depth: 4 },
  'sa-2021': { glow: 0x4a4a48, neon: [0x35d07a, 0x4aa8ff, 0xffffff], water: 0x0c4a58, quay: 0xb6b0a2, walls: [0xe4dccb, 0xd6c9b2, 0xefece4, 0xc8bba4], towers: [0xb9c4c8, 0xd9d2c2, 0x8aa0ac], palms: { every: 30, off: 6, h: 10 } },
  'us-2022': { walls: [0xf0ece2, 0xe2d8c6, 0xf4f3ee, 0xd9c8b0], palms: { every: 24, off: 5, h: 11 } },
  'ca-1978': { water: 0x24434f, depth: 1.8, quay: 0x807c74, walls: [0xb9b0a2, 0x9b8a7a, 0xcac5ba] },
  'mc-1929': { paved: 40, relief: 1, water: 0x0d4257, depth: 1.9, quay: 0xb7ae9c, walls: [0xe7c9a0, 0xe0b18f, 0xf0e2c6, 0xdcc7a6, 0xefd3b0, 0xf2ebdc, 0xd9a689], towers: [0xe9dfcd, 0xd8ccb8, 0xf0ebe0, 0xcbbba4], halls: [0xe4d3b4, 0xd8c8ae], roof: 0xa9927c, tiles: [0xb5653f, 0xa95a3b, 0xc0754e], glass: 0.12, balcony: 0.62, palms: { every: 25, off: 5, h: 8, where: [[60, 10, -170, 490], [-250, 490, -60, -60]] } },
  'es-1991': { relief: 0.9 },
  'at-1969': { relief: 1 },
  'gb-1948': { relief: 0.5, walls: [0xa8705a, 0xc9bfae, 0xb58268] },
  'be-1925': { relief: 1, walls: [0xe6e2d8, 0xb7aa9a, 0x8c857c], tiles: [0x3f444a, 0x4b4f54] },
  'hu-1986': { relief: 1 },
  'nl-1948': { relief: 0.6, water: 0x3c5a62, depth: 3, walls: [0xa7614a, 0xd9d4c8, 0x9c5a46, 0xe4e0d6] },
  'it-1922': { walls: [0xe2c595, 0xd8a878, 0xe9dcc2, 0xcfb48c] },
  'it-1953': { relief: 0.9, walls: [0xe2c08c, 0xd9a070, 0xead9b8, 0xcf9264] },
  'it-1972': { water: 0x2a6070, depth: 4, walls: [0xf0ece2, 0xe6dcc8, 0xe2c08c, 0xd9d2c4] },
  'it-1951': { relief: 0.9, walls: [0xe2c08c, 0xd9a070, 0xead9b8] },
  'it-1914': { relief: 1, walls: [0xe0c79a, 0xcdb28a, 0xe8dabc] },
  'es-2026': { relief: 0.6, walls: [0xb5785a, 0xd8c9b0, 0xc79a78, 0xe5ddcd], halls: [0xd5d8d8, 0xbfc5c8, 0xe6e6e2] },
  'az-2016': { water: 0x24505a, quay: 0xb9ab92, walls: [0xd9c8a8, 0xcdba98, 0xe3d8c0, 0xc4b08c, 0xe8dfcd], towers: [0xc9b48e, 0x8fa3ae, 0xd8c8a6], halls: [0xd6c6a2, 0xc9b78f], roof: 0x9b8c74, glass: 0.4, balcony: 0.35 },
  'sg-2008': { glow: 0x5a4a5e, neon: [0x4aa8ff, 0xffffff, 0xff5a5a, 0x7dffd0], water: 0x10272f, quay: 0x9a978f, walls: [0xe4e1d8, 0xcfccc4, 0xd8c9b4, 0xb9bdbd], towers: [0x8ea4b0, 0xb8c0c2, 0x6e8898, 0xd6d3ca], glass: 0.85, palms: { every: 34, off: 5, h: 10 } },
  'us-2012': { relief: 0.8, walls: [0xc7b59a, 0xb39e84, 0xd8cdb8] },
  'mx-1962': { walls: [0xd98f5c, 0xd9c79c, 0xb9c4b4, 0xe2d8c4, 0xc56e54, 0xa9b9c2, 0xe6c46e], roof: 0x9a938a, balcony: 0.2 },
  'br-1940': { relief: 0.7, water: 0x3a4c48, depth: 3, walls: [0xe8e2d4, 0xd7c3a4, 0xc98f6c, 0xeeeae0, 0xb7a48e], towers: [0xe9e5da, 0xd8d0c0, 0xc9cfd0, 0xe0c9a8], glass: 0.15, balcony: 0.7 },
  'us-2023': { glow: 0x6a4a48, neon: [0xff2f6d, 0x2f7dff, 0xffa42a, 0xb04dff, 0x24d6c8, 0xffe08a], walls: [0xcdb894, 0xb89f7c, 0xd9cdb8, 0xa48c70], towers: [0xb98d4e, 0xc9b48c, 0x8c7454, 0xd9c8a8, 0x6d6257], halls: [0xb9a88c, 0xa59a88, 0xcabfa8], glass: 0.75, balcony: 0.1, palms: { every: 18, off: 5, h: 11, where: [[-250, -1060, -560, 820]] } },
  'qa-2004': { paved: 6, glow: 0x3a3440, water: 0x0e4a58, walls: [0xe6dcc6, 0xd8c8a8], palms: { every: 40, off: 8, h: 9 } },
  'ae-2009': { glow: 0x4a3a44, water: 0x0d4a5a, depth: 1.7, quay: 0xb9b2a4, walls: [0xe9e4d8, 0xd9cfbc, 0xc9bda6], towers: [0xd9d6cc, 0xb7c0c4], palms: { every: 32, off: 6, h: 9 } },
  'bh-2002': { paved: 5, glow: 0x3a3028, walls: [0xe6dcc4, 0xd9caa8, 0xefe9da], palms: { every: 38, off: 9, h: 9, where: [[-320, 500, -290, -520]] } },
};
