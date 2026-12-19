/**
 * The circuits the game can load. Each one is a folder under public/data built by tools/build_world.py
 * (config in tools/tracks.py). The player's pick is saved on this device; switching reloads the page.
 */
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
}

export const CIRCUITS: Circuit[] = [
  {
    id: 'nordschleife', trackName: 'Nürburgring Nordschleife', title: 'Nordschleife', short: 'Nordschleife',
    place: 'Nürburg, Germany', km: 20.8, corners: 73,
    gantry: ['NÜRBURGRING  NORDSCHLEIFE', 'GRÜNE HÖLLE'], marshal: 'POSTEN',
    fences: ['Brünnchen', 'Pflanzgarten', 'Karussell', 'Schwedenkreuz', 'Adenauer Forst', 'Hohe Acht'],
    splits: ['adenauer', 'karussell', 6500, 11900],
  },
  {
    id: 'spa', trackName: 'Spa-Francorchamps', title: 'Spa-Francorchamps', short: 'Spa',
    place: 'Stavelot, Belgium', km: 7.0, corners: 19,
    gantry: ['SPA-FRANCORCHAMPS', 'ARDENNES'], marshal: 'POSTE',
    fences: ['La Source', 'Raidillon', 'Pouhon', 'Blanchimont', 'Bus Stop'],
    splits: ['les combes', 'paul fr', 2370, 5290],
  },
  {
    id: 'monza', trackName: 'Autodromo Nazionale Monza', title: 'Monza', short: 'Monza',
    place: 'Monza, Italy', km: 5.8, corners: 11,
    gantry: ['AUTODROMO NAZIONALE MONZA', 'TEMPIO DELLA VELOCITÀ'], marshal: 'POSTO',
    fences: ['Variante del Rettifilo', 'Variante della Roggia', 'Lesmo 2', 'Ascari', 'Parabolica'],
    splits: ['roggia', 'rettifilo centro', 1830, 4060],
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
