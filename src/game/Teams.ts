import { CARS, carById, type Car, type CarId } from '../car/cars';
import { LIVERIES, DEFAULT_LIVERY, team as teamLivery, type Livery } from '../car/livery';

/**
 * Real and fictional teams with simulated drivers. Each team runs two cars of one model in its own
 * livery; every circuit has its own entry list, so a Spa field differs from a Monza one. The player races
 * for one of the teams running the car they drive (with an AI team-mate in the other car) or as a privateer.
 */

export interface Team {
  id: string;
  name: string;
  /** three letters for the timing tower */
  short: string;
  car: CarId;
  /** livery colours (sRGB hex), see Livery['colors'] */
  colors: Livery['colors'];
  /** the timing tower's chip */
  chip: number;
  numbers: [string, string];
  drivers: [string, string];
  /** factor on the race's AI skill (car 2 runs a touch slower) */
  pace: number;
  /** wordmarks on the car */
  words: { brand: string; door: string; quarter: string };
  look?: Partial<Pick<Livery, 'sweep' | 'roof' | 'metalness' | 'lowerLine'>>;
}

/** one car in a race */
export interface Entry {
  /** null: a privateer (the player's own livery, no team-mate) */
  team: Team | null;
  car: Car;
  number: string;
  driver: string;
  you: boolean;
  /** factor on the race's AI skill */
  pace: number;
  /** key into LIVERIES and the body colour the car wears */
  livery: string;
  paint: number;
  /** CSS colour and three-letter code for the timing tower */
  color: string;
  short: string;
}

export const PRIVATEER = 'privateer';

const sweep = (slope: number, offset: number, band: number, dots = true) => ({ slope, offset, band, pin: 0.05, dots });

// Cross-season photo references. The second seat shares the lead car's design.
// image: a painted livery in public/liveries/<key>.webp (tools/livery) replaces the shader layout once loaded.
const racePaint: Record<string, {event:string; layout:number; base:number; primary:number; door:string; bonnet:string; banner:string; sill:string; quarter:string; image?:boolean}> = {
  // Scuderia Corsa #63, IMSA GTD, Virginia 2014 (work/liveries/redline/notes.md)
  redline:{event:'Virginia 2014',layout:3,base:0xc4101a,primary:0xf4f4f0,door:'MOTOROLA',bonnet:'MOTOROLA',banner:'SCUDERIA  CORSA',sill:'FERRARI SILICON VALLEY',quarter:'CONTINENTAL',image:true},
  // https://www.fordracing.com/articles/series/road-racing/2026/5/sro-gtwce-monza
  mustang:{event:'Monza 2026',layout:1,base:0x103b94,primary:0x061732,door:'Allianz',bonnet:'Allianz',banner:'GT WORLD',sill:'FORD PERFORMANCE',quarter:'ROWE',image:true},
  // Manthey #911 "Grello" 30-year special, Nürburgring 24h 2026 (work/liveries/porsche/notes.md)
  porsche:{event:'Nürburgring 24h 2026',layout:2,base:0xedff04,primary:0x17b637,door:'KÜS',bonnet:'KÜS',banner:'GRAN TURISMO',sill:'MANTHEY',quarter:'VELTINS',image:true},
  // https://www.as-web.jp/sports-car/1095019/attachment/asimg_322_8566799b6d2571b
  bmw:{event:'Spa 2024',layout:3,base:0xf6f8ff,primary:0xf11831,door:'SKECHERS',bonnet:'SKECHERS',banner:'FANATEC',sill:'M Motorsport',quarter:'FANATEC',image:true},
  // https://www.endurance-info.com/auto/article/105992-cinq-tres-beaux-equipages-chez-sainteloc-racing
  audi:{event:'GT World 2023',layout:4,base:0x154deb,primary:0x10131c,door:'SAINTÉLOC',bonnet:'Audi Sport',banner:'FANATEC',sill:'MOTUL',quarter:'Audi Sport',image:true},
  // https://www.bentleymedia.com/en/heritage-collection/2019-continental-gt3
  bentley:{event:'Bathurst 2020',layout:5,base:0x39c009,primary:0x102329,door:'Mobil 1',bonnet:'BENTLEY',banner:'LIQUI MOLY',sill:'M-SPORT',quarter:'PIRELLI',image:true},
  // https://www.gt-world-challenge-europe.com/news/615/bentley-team-m-sport-reveals-new-livery
  classic:{event:'Blancpain 2016',layout:6,base:0xf3f4ef,primary:0x02352d,door:'Mobil 1',bonnet:'BENTLEY',banner:'BLANCPAIN',sill:'@BentleyRacing',quarter:'PIRELLI',image:true},
  // https://www.gt-world-challenge-europe.com/news/1498/grasser-racing-confirms-full-season-blancpain-gt-series-assault-with-new-lamborghini
  huracan:{event:'Blancpain 2019',layout:7,base:0x52be04,primary:0xff6900,door:'ORANGE1',bonnet:'ORANGE1',banner:'BLANCPAIN',sill:'GRT',quarter:'brose',image:true},
  // https://www.thesupercarblog.com/toyota-gr-gt3-makes-its-racing-debut-in-striking-eneos-livery/
  gr:{event:'Motegi 2026',layout:8,base:0xff4803,primary:0x121317,door:'ENEOS',bonnet:'ENEOS',banner:'seven  seven',sill:'BRIDGESTONE',quarter:'AISIN',image:true},
  // Garage 59 #159 720S GT3 Evo in Gulf/ROFGO colours, GT World Challenge Nürburgring 2024 (work/liveries/mclaren/notes.md)
  mclaren:{event:'Nürburgring 2024',layout:9,base:0x131a30,primary:0x2a8fdc,door:'ROFGO',bonnet:'Gulf',banner:'FANATEC',sill:'GARAGE 59',quarter:'Gulf',image:true},
  // GetSpeed #3 "Beast of the Green Hell" art car, Nürburgring 24h 2023 (work/liveries/amg/notes.md)
  amg:{event:'Nürburgring 24h 2023',layout:10,base:0x2f9f25,primary:0x2a2d31,door:'RAVENOL',bonnet:'AMG',banner:'GRAN TURISMO',sill:'GETSPEED',quarter:'DEKRA',image:true},
  // AF Corse - Francorchamps Motors #51 296 GT3, GT World Challenge 2025 (work/liveries/ferrari/notes.md)
  ferrari:{event:'GT World 2025',layout:11,base:0xc80f19,primary:0x16171a,door:'Shell',bonnet:'AF CORSE',banner:'GT WORLD',sill:'AF CORSE',quarter:'FANATEC',image:true},
  // Pratt Miller Corvette #3 Z06 GT3.R, IMSA 2025 (work/liveries/corvette/notes.md)
  corvette:{event:'IMSA 2025',layout:12,base:0xe3a200,primary:0x1a1b1e,door:'Mobil 1',bonnet:'CORVETTE',banner:'CORVETTE',sill:'CORVETTE RACING',quarter:'MICHELIN',image:true},
  // KCMG #18 EVISU GT-R, FIA GT World Cup Macau 2018: denim blue, red roof/bonnet/haunches (work/liveries/gtr/notes.md)
  gtr:{event:'Macau 2018',layout:13,base:0xf4f5f7,primary:0x1557d4,door:'EVISU',bonnet:'KCMG',banner:'SJM',sill:'KCMG',quarter:'NISMO',image:true},
  // Black Falcon #9, Nürburgring 24h 2013 winner: white with a red lower swoosh
  // Audi Sport launch livery of the R8 LMS GT3 Evo, 2019 (user's photo; work/liveries/r8evo/make.py)
  r8evo:{event:'Launch 2019',layout:15,base:0xc3c6ca,primary:0xd8202b,door:'Audi Sport',bonnet:'Audi Sport',banner:'Audi Sport',sill:'customer racing',quarter:'V10',image:true},
  sls:{event:'Nürburgring 24h 2013',layout:14,base:0xf3f3f1,primary:0xd31b24,door:'porta',bonnet:'porta',banner:'GRAN TURISMO',sill:'BLACK-FALCON.COM',quarter:'ZURICH',image:true},
};
function reference(id:string) {
  return id.startsWith('gt-') ? racePaint[id.slice(3)] : undefined;
}
export function paintLabel(id:string) {
  const ref=reference(id);
  return ref ? 'Replica · '+ref.event : 'Custom';
}
export const GT_ENTRIES: Team[] = ([
  ['gr','Rookie Racing','ROO',0xff4803,'32'],
  ['audi','Sainteloc Racing','SLR',0x288bff,'25'],
  ['mustang','HRT Ford Racing','HRT',0x2647cc,'64'],
  ['bmw','Team WRT','WRT',0xf33647,'32'],
  ['porsche','Manthey Racing','MNT',0xc0ec21,'911'],
  ['amg','GetSpeed','GSP',0x00c5aa,'3'],
  ['sls','Black Falcon','BLF',0xba81fa,'9'],
  ['bentley','Bentley Team M-Sport','MSP',0x20985b,'7'],
  ['corvette','Corvette Racing','COR',0xffc400,'3'],
  ['gtr','KCMG','KCM',0x79d4ff,'18'],
  ['ferrari','AF Corse','AFC',0xe43320,'51'],
  ['redline','Scuderia Corsa','SCC',0xe01a28,'63'],
  ['huracan','Grasser Racing Team','GRT',0x64ce35,'63'],
  ['mclaren','Garage 59','G59',0xff7829,'159'],
  ['r8evo','Audi Sport','AUD',0xd8202b,'28'],
] as const).map(([car,name,short,chip,num]) => ({
  id:'gt-'+car, car, name, short, chip, pace:1, numbers:[num,String(+num+1)],
  drivers:['J. Okafor','L. Moretti'], words:{brand:name.toUpperCase(),door:short,quarter:'APEX'},
  colors:{base:racePaint[car]?.base ?? chip,primary:racePaint[car]?.primary ?? 0x10131a,band:0xffffff,accent:chip,pin:0xffffff,lower:0x12151a},
}));
export function badge(t?: Team | null) {
  if (!t?.id.startsWith('gt-') || t.car==='r8evo' || t.car==='redline') return '';
  return (import.meta.env?.BASE_URL ?? '/')+'assets/teams/'+t.car+(t.car==='gtr'||t.car==='gr'?'.svg':'.png');
}

export const TEAMS: Team[] = [
  ...GT_ENTRIES,
  { ...GT_ENTRIES.find(t=>t.car==='bentley')!,id:'gt-classic',name:'Bentley M-Sport 2016',
    colors:{base:racePaint.classic.base,primary:racePaint.classic.primary,band:0xffffff,accent:0x8bc43c,pin:0xffffff,lower:0x12151a} },
  { id: 'redline-works', name: 'Redline Works', short: 'RLW', car: 'redline', pace: 1.0,
    colors: { base: 0xf0f0ec, primary: 0xc90a14, band: 0x0e0f12, accent: 0xffc21f, pin: 0xf0f0ec, lower: 0x0e0f12 }, chip: 0xe0202a,
    numbers: ['27', '28'], drivers: ['L. Moretti', 'J. Okafor'], words: { brand: 'REDLINE', door: 'VANTA LUBRICANTS', quarter: 'HALCYON' } },
  { id: 'ashgrove', name: 'Ashgrove Motorsport', short: 'AGM', car: 'redline', pace: 0.975,
    colors: { base: 0x0f3d2e, primary: 0xd9b45a, band: 0xf2f0e6, accent: 0xd9b45a, pin: 0x0f3d2e, lower: 0x0a1712 }, chip: 0x1f7a52,
    numbers: ['14', '15'], drivers: ['T. Ashby', 'R. Varga'], words: { brand: 'ASHGROVE', door: 'OAKMERE BANK', quarter: 'FENWICK' },
    look: { sweep: sweep(1.4, 0.4, 0.3, false), metalness: 0.5 } },
  { id: 'kestrel-works', name: 'Kestrel Works', short: 'KSW', car: 'porsche', pace: 1.02,
    colors: { base: 0xd8dce0, primary: 0x14171c, band: 0xe0301e, accent: 0xe0301e, pin: 0xd8dce0, lower: 0x14171c }, chip: 0xc8ccd2,
    numbers: ['91', '92'], drivers: ['E. Brandt', 'M. Laurent'], words: { brand: 'KESTREL', door: 'HALCYON OIL', quarter: 'MERIDIAN' },
    look: { metalness: 0.55 } },
  { id: 'hohenlind', name: 'Hohenlind Racing', short: 'HLR', car: 'porsche', pace: 0.985,
    colors: { base: 0x0b8a8f, primary: 0xf4f4f0, band: 0x101317, accent: 0xff6b3d, pin: 0x101317, lower: 0x101317 }, chip: 0x12a8ad,
    numbers: ['44', '45'], drivers: ['K. Morita', 'N. Halvorsen'], words: { brand: 'HOHENLIND', door: 'ALPENGLAS', quarter: 'MERIDIAN' },
    look: { sweep: sweep(2.0, 0.7, 0.36) } },
  { id: 'granite-perf', name: 'Granite Performance', short: 'GRP', car: 'amg', pace: 1.005,
    colors: { base: 0x2b2f33, primary: 0x00a19b, band: 0xe8e8e4, accent: 0x00a19b, pin: 0xe8e8e4, lower: 0x111315 }, chip: 0x00b3ac,
    numbers: ['4', '48'], drivers: ['A. Lindqvist', 'D. Kowalczyk'], words: { brand: 'GRANITE', door: 'VANTA LUBRICANTS', quarter: 'NORDWERK' },
    look: { metalness: 0.5, roof: false } },
  { id: 'stormhaven', name: 'Stormhaven GT', short: 'SHG', car: 'amg', pace: 0.97,
    colors: { base: 0x14244a, primary: 0xff8a1e, band: 0xf2f2ee, accent: 0xff8a1e, pin: 0x14244a, lower: 0x0b1226 }, chip: 0xff8a1e,
    numbers: ['77', '78'], drivers: ['C. Reyes', 'O. Keane'], words: { brand: 'STORMHAVEN', door: 'BRIGHTWATER', quarter: 'HALCYON' },
    look: { sweep: sweep(1.2, 0.2, 0.28), metalness: 0.35 } },
  { id: 'squadra-taurox', name: 'Squadra Taurox', short: 'SQT', car: 'huracan', pace: 1.01,
    colors: { base: 0x9ac61b, primary: 0x101214, band: 0xf2f2ee, accent: 0xf2c500, pin: 0x101214, lower: 0x101214 }, chip: 0x9ac61b,
    numbers: ['63', '19'], drivers: ['M. Duarte', 'F. Castellano'], words: { brand: 'TAUROX', door: 'MERIDIAN FUELS', quarter: 'KESTREL' },
    look: { metalness: 0.3 } },
  { id: 'vallorsa', name: 'Vallorsa Corse', short: 'VLC', car: 'huracan', pace: 0.98,
    colors: { base: 0x3b1a5e, primary: 0xe3b23c, band: 0x101214, accent: 0xe3b23c, pin: 0xf2f2ee, lower: 0x160a24 }, chip: 0x7b3fc0,
    numbers: ['11', '12'], drivers: ['I. Draganov', 'S. Marchetti'], words: { brand: 'VALLORSA', door: 'LUMIERA', quarter: 'VANTA' },
    look: { sweep: sweep(2.6, 1.1, 0.4), metalness: 0.45 } },
  { id: 'vortex', name: 'Vortex Racing', short: 'VTX', car: 'mclaren', pace: 1.015,
    colors: { base: 0xff7a00, primary: 0x1a2a4a, band: 0xf2f2ee, accent: 0x34c0ff, pin: 0x1a2a4a, lower: 0x1a2a4a }, chip: 0xff7a00,
    numbers: ['59', '58'], drivers: ['H. Ishida', 'B. Whitfield'], words: { brand: 'VORTEX', door: 'HALCYON', quarter: 'VANTA' },
    look: { metalness: 0.2 } },
  { id: 'tidewater', name: 'Tidewater Motorsport', short: 'TDW', car: 'mclaren', pace: 0.975,
    colors: { base: 0x7cc7ee, primary: 0xf4f4f0, band: 0x0d3b66, accent: 0x0d3b66, pin: 0xf4f4f0, lower: 0x0d3b66 }, chip: 0x7cc7ee,
    numbers: ['33', '34'], drivers: ['Z. Dlamini', 'M. Kaur'], words: { brand: 'TIDEWATER', door: 'SALTMARSH', quarter: 'MERIDIAN' },
    look: { sweep: sweep(1.8, 0.5, 0.32, false), metalness: 0.25 } },
  { id: 'sidewinder', name: 'Sidewinder Racing', short: 'SWR', car: 'corvette', pace: 1.0,
    colors: { base: 0xf2c500, primary: 0x15171b, band: 0xf2f2ee, accent: 0xc90a14, pin: 0x15171b, lower: 0x15171b }, chip: 0xf2c500,
    numbers: ['3', '30'], drivers: ['J. Delgado', 'W. Hart'], words: { brand: 'SIDEWINDER', door: 'MERIDIAN FUELS', quarter: 'NORDWERK' },
    look: { metalness: 0.25 } },
  { id: 'copperline', name: 'Copperline Racing', short: 'CPL', car: 'corvette', pace: 0.97,
    colors: { base: 0xb4622d, primary: 0x121416, band: 0xe9e4da, accent: 0xe9e4da, pin: 0x121416, lower: 0x121416 }, chip: 0xc8733a,
    numbers: ['81', '82'], drivers: ['T. Okonkwo', 'G. Mercer'], words: { brand: 'COPPERLINE', door: 'IRONBARK TOOLS', quarter: 'HALCYON' },
    look: { sweep: sweep(2.2, 0.9, 0.34), metalness: 0.6 } },
  { id: 'nordwerk', name: 'Team Nordwerk', short: 'TNW', car: 'bmw', pace: 1.025,
    colors: { base: 0x1f4fa8, primary: 0xf2f2ee, band: 0x0e0f12, accent: 0xd6232f, pin: 0x5bb2ea, lower: 0x0e0f12 }, chip: 0x2a62cc,
    numbers: ['98', '99'], drivers: ['F. Lindner', 'A. Novak'], words: { brand: 'NORDWERK', door: 'VANTA LUBRICANTS', quarter: 'KESTREL' },
    look: { metalness: 0.45 } },
  { id: 'eisberg', name: 'Eisberg Motorsport', short: 'EBM', car: 'bmw', pace: 0.99,
    colors: { base: 0xeef3f6, primary: 0x00c2d9, band: 0x0f1b24, accent: 0x0f1b24, pin: 0x00c2d9, lower: 0x0f1b24 }, chip: 0x00c2d9,
    numbers: ['21', '22'], drivers: ['J. Virtanen', 'S. van Leeuwen'], words: { brand: 'EISBERG', door: 'POLARIS COLD STORE', quarter: 'MERIDIAN' },
    look: { sweep: sweep(1.5, 0.3, 0.3), metalness: 0.3 } },
  { id: 'fiamma', name: 'Fiamma Corse', short: 'FMC', car: 'ferrari', pace: 1.02,
    colors: { base: 0xc8102e, primary: 0x15171b, band: 0xf2c500, accent: 0xf2f2ee, pin: 0x15171b, lower: 0x15171b }, chip: 0xc8102e,
    numbers: ['51', '71'], drivers: ['G. Ferrante', 'Y. Haddad'], words: { brand: 'FIAMMA', door: 'HALCYON OIL', quarter: 'MERIDIAN' },
    look: { metalness: 0.3 } },
  { id: 'verdemare', name: 'Scuderia Verdemare', short: 'SVM', car: 'ferrari', pace: 0.985,
    colors: { base: 0x0e6b3a, primary: 0xf4f4f0, band: 0xc8102e, accent: 0xc8102e, pin: 0xf4f4f0, lower: 0x08301b }, chip: 0x16a35a,
    numbers: ['88', '89'], drivers: ['R. Azevedo', 'E. Moreau'], words: { brand: 'VERDEMARE', door: 'LUMIERA', quarter: 'VANTA' },
    look: { sweep: sweep(2.4, 1.0, 0.38) } },
];

// Two original club liveries per chassis. Keeping the underlying car ID
// preserves setup, physics, and lap records across paint changes.
const accents = [0xbafd26,0xf65235,0x65d5ff,0xffc441,0xdb80ff,0x12d8ae,0xff5982,0x4896ff];
for(const [i,c] of CARS.entries()){
  for(const dark of [true,false]){
    const chip=accents[(i+(dark?0:3))%accents.length];
    const name=dark?'Night Shift':'Polar Sport', short=dark?'NSR':'PLR';
    const n=10+i+(dark?0:50);
    TEAMS.push({
      id:'edition-'+c.id+'-'+short,car:c.id,name,short,chip,pace:1,
      numbers:[String(n),String(n+1)],drivers:['R. Hill','M. Ito'],
      colors:{base:dark?0x11182a:0xf2f2ed,primary:chip,band:dark?0x373d5e:0x19304a,accent:chip,pin:dark?0xf0f2fd:chip,lower:0x121827},
      look:{sweep:dark?sweep(2.7,1.12,.27,true):sweep(1.2,.28,.54,false),roof:!dark,metalness:dark?.61:.31},
      words:{brand:name.toUpperCase(),door:short,quarter:'APEX'},
    });
  }
}

const BY_ID = new Map(TEAMS.map((t) => [t.id, t]));
export const teamById = (id: string | null | undefined): Team | undefined => (id ? BY_ID.get(id) : undefined);

/** the teams running `car` (works team first) */
export const teamsFor = (car: string): Team[] => TEAMS.filter((t) => t.car === car);

/**
 * Who enters each circuit, in order of entry: a race takes whole teams from the top of its list. Spa leans to
 * the German and Belgian-run squads, Monza to the Italian ones, the Nordschleife to the endurance regulars.
 */
export const ENTRIES: Record<'spa' | 'monza' | 'nordschleife', string[]> = {
  spa: ['nordwerk', 'kestrel-works', 'eisberg', 'fiamma', 'granite-perf', 'vortex', 'hohenlind', 'squadra-taurox',
    'stormhaven', 'sidewinder', 'redline-works', 'ashgrove', 'verdemare', 'tidewater', 'copperline', 'vallorsa'],
  monza: ['fiamma', 'verdemare', 'squadra-taurox', 'vallorsa', 'kestrel-works', 'vortex', 'granite-perf', 'redline-works',
    'nordwerk', 'tidewater', 'hohenlind', 'sidewinder', 'eisberg', 'ashgrove', 'stormhaven', 'copperline'],
  nordschleife: ['nordwerk', 'eisberg', 'hohenlind', 'kestrel-works', 'granite-perf', 'stormhaven', 'copperline', 'sidewinder',
    'fiamma', 'squadra-taurox', 'vortex', 'redline-works', 'ashgrove', 'tidewater', 'verdemare', 'vallorsa'],
};

/** a circuit id (the folder under public/data) or a track name to its entry list */
export function entryList(circuit: string): string[] {
  const c = circuit.toLowerCase();
  if (c in ENTRIES) return ENTRIES[c as keyof typeof ENTRIES];
  if (c.includes('spa')) return ENTRIES.spa;
  if (c.includes('monza')) return ENTRIES.monza;
  return ENTRIES.nordschleife;
}

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** the LIVERIES key of a team car's livery (registered on first use: colours, number and wordmarks) */
export function liveryKey(t: Team, number: string): string {
  const key = `team-${t.id}-${number}`;
  if (!LIVERIES[key]) {
    const l = teamLivery(t.name, t.colors, number, t.words, t.look);
    const ref = reference(t.id);
    if (ref) {
      const {layout,event: _event,image,...marks} = ref;
      l.layout = layout;
      if (image) l.image = 'liveries/'+t.id.slice(3);
      l.text = {...l.text,...marks,bannerSub:'',rear:marks.sill,fender:'PIRELLI'};
      l.metalness = .23;
    }
    LIVERIES[key] = l;
  }
  return key;
}

/** car `seat` (0 or 1) of team `t` */
export function teamEntry(t: Team, seat: 0 | 1, you = false): Entry {
  const car = carById(t.car)!;
  const number = t.numbers[seat];
  return {
    team: t, car, number, driver: you ? 'You' : t.drivers[seat], you,
    pace: t.pace * (seat ? 0.992 : 1),
    livery: liveryKey(t, number), paint: t.colors.base, color: hex(t.chip), short: t.short,
  };
}

/** the player as a privateer: own car, own livery, no team-mate */
export function privateerEntry(car: Car): Entry {
  const livery = car.model.livery ?? DEFAULT_LIVERY;
  const number = (LIVERIES[livery] ?? LIVERIES[DEFAULT_LIVERY]).race.number;
  return { team: null, car, number, driver: 'You', you: true, pace: 1, livery, paint: car.model.paint, color: hex(car.model.paint), short: 'PRV' };
}

/**
 * The race field at `circuit` for the player in `car` driving for `teamId` (a team running that car, or
 * PRIVATEER), with `rivals` AI cars: the player's team-mate first, then whole teams of two from the
 * circuit's entry list (an odd count leaves the last team with one car). Rivals come back in grid order,
 * a rough qualifying by pace with some scatter.
 */
export function buildField(circuit: string, car: Car, teamId: string | null | undefined, rivals: number, rng: () => number = Math.random): { player: Entry; rivals: Entry[] } {
  const player = playerEntry(car, teamId);
  const own = player.team ?? undefined;
  const out: Entry[] = [];
  const n = Math.max(0, Math.floor(rivals));
  if (own && n > 0) out.push(teamEntry(own, 1));
  const order = [...entryList(circuit), ...TEAMS.map((t) => t.id)];
  const used = new Set(own ? [own.id] : []);
  for (const id of order) {
    if (out.length >= n) break;
    const t = teamById(id);
    if (!t || used.has(id) || !carById(t.car)) continue;
    used.add(id);
    out.push(teamEntry(t, 0));
    if (out.length < n) out.push(teamEntry(t, 1));
  }
  const q = new Map(out.map((e) => [e, e.pace + (rng() - 0.5) * 0.03]));
  out.sort((a, b) => q.get(b)! - q.get(a)!);
  return { player, rivals: out };
}

/** the player's car in a race for `teamId`: that team's first car, or a privateer when the team does not run `car` */
export function playerEntry(car: Car, teamId: string | null | undefined): Entry {
  const t = teamById(teamId);
  return t && t.car === car.id ? teamEntry(t, 0, true) : privateerEntry(car);
}

// ------------------------------------------------------------------ the player's pick (its own storage key)

const KEY = 'apex.team.v1';
interface Saved { team: Record<string, string>; damage: boolean }

function read(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null;
    return { team: raw?.team && typeof raw.team === 'object' ? raw.team : {}, damage: raw?.damage !== false };
  } catch { return { team: {}, damage: true }; }
}
function write(s: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

/** the team picked for `car` (default: the works team, or PRIVATEER for a car no team runs) */
export function savedTeam(car: string): string {
  const pick = read().team[car];
  if(!pick && (car.endsWith('24h')||['solis','valen','arden','z4'].includes(car)))return PRIVATEER;
  if (pick === PRIVATEER) return PRIVATEER;
  const t = teamById(pick);
  return t && t.car === car ? t.id : teamsFor(car)[0]?.id ?? PRIVATEER;
}
export function saveTeam(car: string, id: string) {
  const s = read(); s.team[car] = id; write(s);
}
export const savedDamage = (): boolean => read().damage;
export function saveDamage(on: boolean) {
  const s = read(); s.damage = on; write(s);
}
