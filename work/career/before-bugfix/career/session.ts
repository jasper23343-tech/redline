import { drive, type Checkpoint } from './drive';
import { settle } from './settle';
import { Heat, Road } from './sim';
import { venue, type Career, type ProgrammeId } from './state';

/** Everything the player can drive in a weekend. */
export type SessionKind = 'race' | 'sprint' | 'quali' | `practice:${ProgrammeId}`;
export type Routes = Record<string, { length: number; points: number[][] }>;
export type SessionEnd = {
  kind: SessionKind;
  /** the player backed out; a race or sprint is saved and can be resumed */
  left: boolean;
  /** one line for the hub, e.g. "Gold, +130 RP" or "1:21.402, P4" */
  text: string;
  /** practice only */
  grade?: number;
  rp?: number;
  /** race only: index into c.history of the new report */
  report?: number;
};

/**
 * Runs a session full screen inside `root` and applies its result to the career.
 * `save` is called whenever the career or the paused race changed.
 */
export async function playSession(
  root: HTMLElement,
  c: Career,
  routes: Routes,
  kind: SessionKind,
  paused: Checkpoint | undefined,
  save: (paused?: Checkpoint) => void,
): Promise<SessionEnd> {
  const road = new Road(venue(c), routes);
  for (;;) {
    const h = new Heat(c, road, kind), resumed = h.racing && paused?.format === 2 && paused.kind === kind;
    if (resumed) h.restore(structuredClone(paused!));
    if (h.racing) c.active = true;
    const keep = () => { if (h.racing && !h.you.done) save(h.snapshot()); };
    keep();
    const how = await drive(root, h, keep, resumed);
    if (h.redo) continue;
    if (how === 'exit') return { kind, left: true, text: h.racing ? 'Session saved' : '' };
    const result = settle(c, h);
    save();
    return { kind, left: false, ...result };
  }
}
