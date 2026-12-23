import { time } from './race/time';
import type { Heat } from './sim';
import { clamp, classify, classifySprint, finishPractice, grades, type Career } from './state';

/** Write a finished session into the career. */
export function settle(c: Career, h: Heat): { text: string; grade?: number; rp?: number; report?: number } {
  const id = h.programme;
  if (id) {
    const { grade, text } = h.grade(), rp = finishPractice(c, id, grade);
    return { grade, rp, text: (grade ? grades[grade] : 'No grade') + ', ' + text + (rp ? `, +${rp} RP` : '') };
  }
  if (h.kind === 'quali') {
    c.grid = h.qualifyingGrid();
    return { text: h.invalid || !h.you.best ? `No valid lap. Starting P${c.grid}` : `${time(h.you.best)}, starting P${c.grid}` };
  }
  c.bond = clamp(c.bond - h.bondLost);
  if (h.kind === 'sprint') {
    classifySprint(c, h.results(), h.hits, h.damage);
    return { text: c.sprintNote };
  }
  const before = c.history.length;
  classify(c, h.results(), h.hits, h.damage);
  if (c.history.length === before) return { text: '' };
  const r = c.history[c.history.length - 1];
  r.km = Math.round(Math.max(0, Math.min(h.you.s, h.target)) / 100) / 10;
  r.laps = Math.round(Math.max(0, Math.min(h.you.s, h.target)) / h.road.L);
  return { text: '', report: c.history.length - 1 };
}
