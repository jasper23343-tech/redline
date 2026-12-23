/**
 * The circuits the game can load. Each one is a folder under public/data built by tools/build_world.py
 * (config in tools/tracks.py). The player's pick is saved on this device; switching rebuilds the world in place
 * (main.ts switchCircuit).
 */
import { FOREST, PALETTE } from '../core/palette';

export type CircuitId = 'nordschleife' | 'spa' | 'monza';

export interface Circuit {
  id: CircuitId;
  /** must match track.json's name: best laps, ghosts and records are saved under it */
  trackName: string;
  title: string;          // menu name
  short: string;          // in mode tags and stat lines
  place: string;
  km: number;
  corners: number;
  gantry: [front: string, back: string];
  marshal: string;        // word on the marshal post boards
  /** sections that get catch fencing at the spectator spots */
  fences: string[];
  /** sector 2 and 3 start at these sections (fallback distances in m) */
  splits: [string, string, number, number];
  /** the verges are mown lawn (a GP circuit), not roadside meadow: short grass, no flowers or tall clumps */
  mown?: boolean;
  /** kerb paint, two alternating colours (sRGB hex); default red / white */
  kerb?: [string, string];
  /** run-off paint / gravel colours (sRGB hex) for the paint-map overlay; unset keys keep the defaults (runoff.ts) */
  runoffColours?: { red?: string; yellow?: string; white?: string; green?: string; teal?: string; gravel?: string; wallA?: string; wallB?: string };
  /** a continuous debris fence this tall (m) behind every barrier, armco and walls alike */
  catchFence?: number;
  /** track.json wall type 2 is concrete painted in red / yellow blocks (else it is drawn as armco) */
  paintedWalls?: boolean;
  /** ground look (sRGB hex numbers, see core/palette.ts): the verge / meadow grass of this place */
  ground?: { grass?: number; grassDry?: number; canopy?: number };
  /** linear tints on the trees: spruce / fir and broadleaf (default 1, 1, 1) */
  forest?: { fir?: [number, number, number]; broad?: [number, number, number] };
  /** track asphalt: brightness gain and saturation over the scanned surface (default 1, 1) */
  asphalt?: [gain: number, sat: number];
  /** linear tint on the verge grass and the mown tufts (default 1, 1, 1) */
  grassTint?: [number, number, number];
}

export const CIRCUITS: Circuit[] = [
  {
    id: 'nordschleife', trackName: 'Nürburgring Nordschleife', title: 'Nordschleife', short: 'Nordschleife',
    place: 'Nürburg, Germany', km: 20.8, corners: 73,
    gantry: ['NÜRBURGRING  NORDSCHLEIFE', 'GRÜNE HÖLLE'], marshal: 'POSTEN',
    fences: ['Brünnchen', 'Pflanzgarten', 'Karussell', 'Schwedenkreuz', 'Adenauer Forst', 'Hohe Acht'],
    splits: ['adenauer', 'karussell', 6500, 11900],
    // onboard video (overcast): mid-light grey patched asphalt, olive-green Eifel grass
    asphalt: [1.6, 0.4],
    grassTint: [0.8, 1.02, 0.9],
  },
  {
    id: 'spa', trackName: 'Spa-Francorchamps', title: 'Spa-Francorchamps', short: 'Spa',
    place: 'Stavelot, Belgium', km: 7.0, corners: 19,
    gantry: ['SPA-FRANCORCHAMPS', 'ARDENNES'], marshal: 'POSTE',
    fences: ['La Source', 'Raidillon', 'Pouhon', 'Blanchimont', 'Bus Stop'],
    splits: ['les combes', 'paul fr', 2370, 5290],
    mown: true,
    // matched to onboard video (relative to the run-off asphalt): pale mint green, brick red, warm yellow, beige stone
    kerb: ['#a8302f', '#d6a73c'],
    runoffColours: { green: '#4f8a68', red: '#a02832', yellow: '#b08614', white: '#cfcdc6', gravel: '#a89784' },
    catchFence: 4,
    paintedWalls: true,
    // onboard video: light neutral grey aged asphalt, fresh green Ardennes grass (not late-summer khaki)
    asphalt: [1.8, 0.35],
    ground: { grass: 0x55873f, grassDry: 0x6a8a45, canopy: 0x2a3329 },
    // onboard video: the spruce stands read dark grey-green (about 85, 90, 78 sRGB under cloud), the broadleaf bare
    forest: { fir: [0.7, 0.66, 0.74], broad: [0.82, 0.72, 0.62] },
    grassTint: [0.55, 1.1, 0.8],
  },
  {
    id: 'monza', trackName: 'Autodromo Nazionale Monza', title: 'Monza', short: 'Monza',
    place: 'Monza, Italy', km: 5.8, corners: 11,
    gantry: ['AUTODROMO NAZIONALE MONZA', 'TEMPIO DELLA VELOCITÀ'], marshal: 'POSTO',
    fences: ['Variante del Rettifilo', 'Variante della Roggia', 'Lesmo 2', 'Ascari', 'Parabolica'],
    splits: ['roggia', 'rettifilo centro', 1830, 4060],
    // 2022 / 2024 onboard laps + satellite (work/monza/visual-spec.md): flat red / white kerbs, green-painted
    // concrete walls, pale sand traps, catch fencing round the lap, mown verges, darker asphalt than Spa
    mown: true,
    kerb: ['#c8362f', '#ebf0ee'],
    runoffColours: { green: '#2e9379', teal: '#2e9379', gravel: '#b4a593', wallA: '#26866a', wallB: '#26866a' },
    catchFence: 3.5,
    paintedWalls: true,
    asphalt: [1.25, 0.4],
    grassTint: [0.9, 1.02, 0.9],
  },
];

/** where sectors 2 and 3 start on a loaded track: the first section whose name contains the circuit's split names */
export function sectorSplits(track: { name: string; sections: { name: string; s0: number }[] }): [number, number] {
  const [na, nb, fa, fb] = circuitOf(track.name).splits;
  const find = (n: string, fb: number) => track.sections.find((x) => x.name.toLowerCase().includes(n))?.s0 ?? fb;
  const a = find(na, fa), b = find(nb, fb);
  return a < b ? [a, b] : [fa, fb];
}

const KEY = 'apex.circuit.v1';

export const circuitById = (id: string): Circuit | undefined => CIRCUITS.find((c) => c.id === id);
/** the circuit a loaded track.json belongs to (the first one for an unknown name) */
export const circuitOf = (trackName: string): Circuit => CIRCUITS.find((c) => c.trackName === trackName) ?? CIRCUITS[0];

/** the circuit to load: ?track=<id> in the address, else the saved pick, else the Nordschleife */
export function selectedCircuit(): Circuit {
  const q = new URLSearchParams(location.search).get('track');
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* ignore */ }
  return circuitById(q ?? '') ?? circuitById(saved ?? '') ?? CIRCUITS[0];
}

export function saveCircuit(id: CircuitId) {
  try { localStorage.setItem(KEY, id); } catch { /* ignore */ }
}

export const circuitDataBase = (c: Circuit) => `${import.meta.env.BASE_URL}data/${c.id}/`;

const BASE_PALETTE = { ...PALETTE };
const BASE_FOREST = { fir: [...FOREST.fir] as [number, number, number], broad: [...FOREST.broad] as [number, number, number] };
/** A circuit's ground colours go into the shared palette before the terrain and the verges read it. */
export function useCircuitPalette(c: Circuit) {
  Object.assign(PALETTE, BASE_PALETTE, c.ground ?? {});
  Object.assign(FOREST, { fir: [...BASE_FOREST.fir], broad: [...BASE_FOREST.broad] }, c.forest ?? {});
}
if (typeof location !== 'undefined') useCircuitPalette(selectedCircuit());

/** every file a circuit's world reads from data/<id>/ (env/data.ts, TrackData, track/paintmap.ts) */
const CIRCUIT_FILES = ['track.json', 'paint.json', 'paint.png', 'terrain.json', 'terrain.bin',
  'landcover.json', 'landcover.png', 'trees.bin', 'buildings.json', 'roads.json'];

/**
 * The only files another circuit needs that this one did not are its data/<id>/ folder (3-12 MB). Once the game is up, fetch those for the other circuits one by one
 * at low priority, so a switch later builds straight from the browser cache instead of downloading.
 * The worlds are not built ahead: three worlds at once would triple GPU memory and the start-up time.
 */
export function prefetchOtherCircuits(current: CircuitId): void {
  if (typeof fetch === 'undefined') return;
  const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  const urls = CIRCUITS.filter((c) => c.id !== current)
    .flatMap((c) => CIRCUIT_FILES.map((f) => circuitDataBase(c) + f));
  const idle = (fn: () => void) => ('requestIdleCallback' in window)
    ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500);
  const next = () => {
    const url = urls.shift();
    if (!url) return;
    fetch(url, { priority: 'low' } as RequestInit)
      .then((r) => r.arrayBuffer()) // read the body so the whole file lands in the cache
      .catch(() => { /* a failed prefetch only means that circuit downloads when picked */ })
      .finally(() => idle(next));
  };
  idle(next);
}
