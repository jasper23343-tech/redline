/**
 * Every mode on the Play screen. A mode is either playable on the one car and any circuit, or a
 * locked "coming soon" card; the table is the single place the menu, the session and the HUD read from.
 */

export type ModeId = 'race' | 'gt3' | 'timetrial' | 'endurance' | 'drift' | 'open' | 'formula' | 'career' | 'karting' | 'rally';

export interface Variant {
  id: string;
  label: string;
}

export interface ModeDef {
  id: ModeId;
  title: string;
  tag: string;            // small caps line under the title; {track} becomes the circuit's short name
  variants: Variant[];    // first one is the default
  playable: boolean;
  art: string;            // card image under public/assets/ui/
  /** what a session of this mode runs */
  rules: {
    lapTimer: boolean;     // sector/lap plate and lap records
    ghost?: boolean;
    drift?: boolean;
    endurance?: boolean;
    racingLine?: boolean;  // overrides the setting while the mode runs
    tc?: number;           // overrides the garage setup
  };
}

export const MODES: ModeDef[] = [
  {
    id: 'race', title: 'Race', tag: 'Realistic · Arcade', playable: true, art: 'gt3',
    variants: [{ id: 'club', label: 'Club' }, { id: 'sport', label: 'Sport' }, { id: 'pro', label: 'Pro' }],
    rules: { lapTimer: false },
  },
  {
    id: 'gt3', title: 'GT3', tag: 'Hot lap · {track}', playable: true, art: 'gt3',
    variants: [{ id: 'hotlap', label: 'Hot lap' }],
    rules: { lapTimer: true },
  },
  {
    id: 'endurance', title: 'Endurance', tag: 'Fuel, tyres, into the night', playable: true, art: 'endurance',
    variants: [{ id: '3', label: '3 laps' }, { id: '6', label: '6 laps' }, { id: '12', label: '12 laps' }],
    rules: { lapTimer: true, endurance: true },
  },
  {
    id: 'timetrial', title: 'Time Trial', tag: 'Chase your best lap', playable: true, art: 'timetrial',
    variants: [{ id: 'ghost', label: 'Ghost on' }, { id: 'solo', label: 'Ghost off' }],
    rules: { lapTimer: true, ghost: true },
  },
  {
    id: 'drift', title: 'Drifting', tag: 'Angle, speed, combo', playable: true, art: 'drift',
    variants: [{ id: 'attack', label: 'Score attack' }, { id: 'free', label: 'Freerun' }],
    rules: { lapTimer: false, drift: true, racingLine: false, tc: 0 },
  },
  {
    id: 'open', title: 'Open Drive', tag: 'No clock, no rules', playable: true, art: 'open',
    variants: [{ id: 'golden', label: 'Golden hour' }, { id: 'day', label: 'Afternoon' }, { id: 'morning', label: 'Morning' }, { id: 'night', label: 'Night' }],
    rules: { lapTimer: false, racingLine: false },
  },
  { id: 'formula', title: 'Formula', tag: 'Open-wheel racing', playable: false, art: 'formula', variants: [], rules: { lapTimer: true } },
  { id: 'career', title: 'Career', tag: 'Karting to F1', playable: true, art: 'career', variants: [{id:'driver',label:'Drive'}], rules: { lapTimer: true } },
  { id: 'karting', title: 'Karting', tag: 'Pure racing, pure skill', playable: false, art: 'karting', variants: [], rules: { lapTimer: true } },
  { id: 'rally', title: 'Rally', tag: 'Tarmac, gravel, snow', playable: false, art: 'rally', variants: [], rules: { lapTimer: true } },
];

export const modeById = (id: ModeId): ModeDef => MODES.find((m) => m.id === id)!;

/** hour of day each Open Drive variant sets */
export const OPEN_HOURS: Record<string, number> = { day: 15, golden: 18.25, morning: 8.5, night: 22.5 };

export const DRIFT_ATTACK_SECONDS = 180;

/** the clock in an endurance run sweeps from START to END over the whole distance */
export const ENDURANCE_HOURS = { start: 13.5, end: 20.75 }; // ends in the dark: track lamps and headlights come on at dusk
