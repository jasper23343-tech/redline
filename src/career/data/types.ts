/** A driver as entered in the real series. `skill` places them within their own series: 0 slowest, 1 fastest. */
export type RealDriver = {
  name: string;
  /** two-letter country code, see hub/flags.ts */
  nation: string;
  number: number;
  skill: number;
  /** main colours of the race helmet, most visible first */
  helmet: [string, string, string];
  /** broad appearance of the menu figure, indices into the lists of hub/look.ts. Never a portrait. */
  look?: { skin?: number; hair?: number; hairColour?: number; eyes?: number; beard?: number };
};
export type RealTeam = {
  /** short name used in tables */
  name: string;
  /** full entrant name */
  full: string;
  /** lettering on car and suit */
  mark: string;
  nation: string;
  /** main body colour, second colour, third colour */
  paint: string; trim: string; third: string;
  /** team principal */
  boss: string;
  /** up to four real department heads: aerodynamics, chassis, power unit or engine, operations */
  staff: { name: string; role: string }[];
  engine: string;
  /** real partners seen on the car, biggest first. No tobacco, nicotine, alcohol or betting brands. */
  sponsors: string[];
  suit: { body: string; sleeves: string; trim: string };
  /** where each colour and each sponsor sits on the real car, for whoever paints it */
  livery: string;
  /** the two race drivers first, then a third or reserve drivers */
  drivers: RealDriver[];
};
