import { series, tracks } from '../../state';

/** A partner on the boards: name, board colour, logo colour (none: the logo's own colours). */
export type Partner = [name: string, back: string, ink?: string];

// Partners of Formula 1 in 2026. Alcohol, tobacco and betting partners are left out.
const f1: Partner[] = [
  ['Pirelli', '#ffd900', '#d81e1e'], ['Aramco', '#0a7a4b', '#ffffff'], ['DHL', '#ffcc00', '#d40511'], ['Qatar Airways', '#5c0632', '#ffffff'],
  ['AWS', '#1f2b39', '#ffffff'], ['Lenovo', '#e1251b', '#ffffff'], ['MSC Cruises', '#0b2545', '#ffffff'], ['Salesforce', '#0d9dda', '#ffffff'],
  ['Louis Vuitton', '#efe9dc', '#2b1d14'], ['TAG Heuer', '#0c4a3a', '#ffffff'], ['Santander', '#ec0000', '#ffffff'], ['Crypto.com', '#03316c', '#ffffff'],
  ['American Express', '#016fd0', '#ffffff'], ['Barilla', '#12327a', '#ffffff'], ['Globant', '#0c0d0c', '#bfd732'], ['LIQUI MOLY', '#1c3f94', '#ffffff'],
  ['KitKat', '#d3121b', '#ffffff'], ['PwC', '#f4f3ef', '#d04a02'], ['Standard Chartered', '#f4f6f8', '#0473ea'], ['Paramount+', '#0064ff', '#ffffff'],
  ['Pepsi', '#00308f', '#ffffff'], ['Marsh', '#002c77', '#ffffff'], ['Tata Communications', '#eef0f4', '#3b4b9e'], ['Puma', '#111214', '#ffffff'],
];
const local: Record<string, Partner> = {
  'bh-2002': ['Gulf Air', '#b8955a', '#ffffff'], 'sg-2008': ['Singapore Airlines', '#0a1f4a', '#f0b323'], 'ae-2009': ['Etihad Airways', '#bd8b13', '#ffffff'],
  'sa-2021': ['stc', '#4f008c', '#ffffff'], 'us-2023': ['T-Mobile', '#e20074', '#ffffff'], 'us-2012': ['T-Mobile', '#e20074', '#ffffff'], 'us-2022': ['T-Mobile', '#e20074', '#ffffff'],
};
const support: Partner[] = [['Dallara', '#10151c', '#ffffff'], ['Mecachrome', '#eceff1', '#16458c']];
const f4: Partner[] = [
  ['Pirelli', '#ffd900', '#d81e1e'], ['Tatuus', '#f3f4f4', '#c4161c'], ['Abarth', '#c8102e', '#ffffff'], ['Aramco', '#0a7a4b', '#ffffff'],
  ['ACI Sport', '#0b3a82', '#ffffff'], ['Sparco', '#0a3f8f', '#ffffff'], ['OMP', '#d8161d', '#ffffff'], ['Brembo', '#d10a11', '#ffffff'],
];
const kart: Partner[] = [
  ['LeCont', '#123a86', '#ffffff'], ['IAME', '#f2f2ee', '#c4161c'], ['TM Kart', '#17181b', '#f0c419'], ['OMP', '#d8161d', '#ffffff'], ['Tony Kart', '#0b8a4d', '#ffffff'],
  ['Birel ART', '#d31425', '#ffffff'], ['CRG', '#141416', '#ff681b'], ['Sodi', '#ff751e', '#17181b'], ['KR', '#163878', '#f9cb21'], ['Sparco', '#0a3f8f', '#ffffff'],
  ['ETS Racing Fuels', '#f4f4f1', '#10467f'], ['Freeline', '#1a1b1e', '#ffffff'],
];
export function partners(tier: number, id: string): Partner[] {
  if (!tier) return kart;
  if (tier === 1) return f4;
  const home = local[id], all = home ? [...f1.slice(0, 8), home, ...f1.slice(8)] : f1;
  return tier === 4 ? all : [...all.slice(0, 6), ...support, ...all.slice(6, 22)];
}

/** Official names of the 2026 races, in the two halves they are set in on the gantry. Names with a drinks brand go without it. */
const titles: Record<string, [string, string]> = {
  'au-1953': ['Formula 1 Qatar Airways', 'Australian Grand Prix 2026'], 'cn-2004': ['Formula 1', 'Chinese Grand Prix 2026'],
  'jp-1962': ['Formula 1 Aramco', 'Japanese Grand Prix 2026'], 'bh-2002': ['Formula 1 Gulf Air', 'Bahrain Grand Prix 2026'],
  'sa-2021': ['Formula 1 stc', 'Saudi Arabian Grand Prix 2026'], 'us-2022': ['Formula 1 Crypto.com', 'Miami Grand Prix 2026'],
  'ca-1978': ['Formula 1 Lenovo', 'Grand Prix du Canada 2026'], 'mc-1929': ['Formula 1 Louis Vuitton', 'Grand Prix de Monaco 2026'],
  'es-1991': ['Formula 1 MSC Cruises', 'Gran Premio de Barcelona-Catalunya 2026'], 'at-1969': ['Formula 1 Lenovo', 'Austrian Grand Prix 2026'],
  'gb-1948': ['Formula 1 Pirelli', 'British Grand Prix 2026'], 'be-1925': ['Formula 1', 'Belgian Grand Prix 2026'],
  'hu-1986': ['Formula 1 AWS', 'Hungarian Grand Prix 2026'], 'nl-1948': ['Formula 1', 'Dutch Grand Prix 2026'],
  'it-1922': ['Formula 1 Pirelli', 'Gran Premio d’Italia 2026'], 'es-2026': ['Formula 1 TAG Heuer', 'Gran Premio de España 2026'],
  'az-2016': ['Formula 1 Qatar Airways', 'Azerbaijan Grand Prix 2026'], 'sg-2008': ['Formula 1 Singapore Airlines', 'Singapore Grand Prix 2026'],
  'us-2012': ['Formula 1 MSC Cruises', 'United States Grand Prix 2026'], 'mx-1962': ['Formula 1', 'Gran Premio de la Ciudad de México 2026'],
  'br-1940': ['Formula 1 MSC Cruises', 'Grande Prêmio de São Paulo 2026'], 'us-2023': ['Formula 1', 'Las Vegas Grand Prix 2026'],
  'qa-2004': ['Formula 1 Qatar Airways', 'Qatar Grand Prix 2026'], 'ae-2009': ['Formula 1 Etihad Airways', 'Abu Dhabi Grand Prix 2026'],
};
export const titleOf = (tier: number, id: string): [string, string] => (tier === 4 && titles[id] && [titles[id][0].replace('Formula 1', 'Formula\u00a01'), titles[id][1]]) || [series[tier], tracks[id] ?? id];

/** Paint of the real places: kerb colours in order with the length of a stripe, and the bands on asphalt runoff where there are any. */
export type Paint = { kerb: number[]; stripe: number; runoff?: [number, number]; behind: number };
const red = 0xc4201d, white = 0xe6e4de, green = 0x1b7a48, blue = 0x1d4f9e;
const paints: Record<string, Partial<Paint>> = {
  'it-1922': { kerb: [green, white, red] }, 'it-1953': { kerb: [green, white, red] }, 'it-1914': { kerb: [green, white, red] },
  'mx-1962': { kerb: [green, white, red], runoff: [0x1f7f4c, 0xb52a26] }, 'hu-1986': { kerb: [red, white, green] },
  'us-2012': { kerb: [red, white, blue], runoff: [blue, red] }, 'us-2022': { runoff: [0x1597a5, 0xd9668f] },
  'ae-2009': { runoff: [0x1c70b8, 0x2f94c9], behind: 0x1a5fa6 }, 'at-1969': { kerb: [red, white], behind: 0x262a5c }, 'be-1925': { kerb: [red, white] },
  'sa-2021': { behind: 0x14704a }, 'jp-1962': { behind: 0x1a6b3c },
};
export function paintOf(id: string, look: [number, number], isKart: boolean): Paint {
  return { kerb: look, stripe: isKart ? 1.2 : 1.7, behind: 0x1c6a36, ...paints[id] };
}

/** Team slots most of the crowd supports at a circuit, by F1 team name. */
export const home: Record<string, string[]> = {
  it: ['Ferrari'], nl: ['Red Bull', 'McLaren'], gb: ['McLaren', 'Mercedes', 'Williams'], at: ['Red Bull'], es: ['Aston Martin', 'Williams'], mc: ['Ferrari'],
  de: ['Mercedes', 'Audi'], us: ['Cadillac', 'McLaren', 'Ferrari'], au: ['McLaren'], jp: ['Aston Martin', 'Haas'], ca: ['Aston Martin'], mx: ['Cadillac', 'Red Bull'], br: ['Audi'],
};
