import type { TrackData } from '../world/TrackData';
import type { CarTelemetry } from '../core/types';

export interface LapState {
  lap: number; current: number; last: number | null; best: number | null; delta: number | null;
  sector: number; sectorTimes: (number | null)[]; lastSectors: (number | null)[]; bestSectors: (number | null)[];
  invalid: boolean; invalidReason: string | null; distance: number;
}

const SAMPLE = 50;
const OFF_TRACK_LIMIT = 0.6;

interface Saved { best: number; samples: number[]; bestSectors?: (number | null)[] }

export class LapTimer {
  state: LapState;
  private readonly L: number;
  private readonly splits: [number, number];
  private readonly key: string;
  private bestSamples: number[] | null = null;
  private samples: number[] = [];
  private started = false;
  private prevS = -1;
  private lapDist = 0;
  private offTime = 0;
  private sectorStart = 0;

  constructor(private track: TrackData) {
    this.L = track.length;
    this.key = 'redline.best.v1.' + track.name;
    const find = (re: RegExp, fb: number) => {
      const sec = track.sections.find((x) => re.test(x.name));
      return sec ? sec.s0 : fb;
    };
    const a = find(/adenauer/i, 6500), b = find(/karussell/i, 11900);
    this.splits = a < b ? [a, b] : [6500, 11900];
    this.state = this.blank();
    this.load();
  }

  private blank(): LapState {
    return {
      lap: 1, current: 0, last: null, best: null, delta: null, sector: 0,
      sectorTimes: [null, null, null], lastSectors: [null, null, null], bestSectors: [null, null, null],
      invalid: false, invalidReason: null, distance: 0,
    };
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return;
      const d = JSON.parse(raw) as Saved;
      if (typeof d.best === 'number' && Array.isArray(d.samples)) {
        this.state.best = d.best; this.bestSamples = d.samples;
        if (Array.isArray(d.bestSectors)) this.state.bestSectors = d.bestSectors.slice(0, 3);
      }
    } catch { /* ignore */ }
  }

  private save(): void {
    if (this.state.best === null || !this.bestSamples) return;
    try {
      localStorage.setItem(this.key, JSON.stringify({ best: this.state.best, samples: this.bestSamples, bestSectors: this.state.bestSectors } as Saved));
    } catch { /* ignore */ }
  }

  reset(): void {
    const { best, bestSectors } = this.state;
    this.state = this.blank();
    this.state.best = best; this.state.bestSectors = bestSectors;
    this.started = false; this.prevS = -1; this.lapDist = 0; this.offTime = 0; this.sectorStart = 0;
    this.samples = [];
  }

  invalidate(reason: string): void {
    if (!this.started || this.state.invalid) return;
    this.state.invalid = true; this.state.invalidReason = reason;
  }

  update(s: number, dt: number, tel: CarTelemetry): void {
    const st = this.state;
    const L = this.L;
    if (this.prevS < 0) { this.prevS = s; return; }
    let ds = s - this.prevS;
    if (ds < -L / 2) ds += L; else if (ds > L / 2) ds -= L;   // wrap
    const prev = this.prevS;
    this.prevS = s;

    if (!this.started) {
      // Start the clock when s first wraps forward across the line.
      if (ds > 0 && s < prev) {
        this.started = true; st.current = 0; this.samples = [0]; this.sectorStart = 0; this.lapDist = s;
      }
      return;
    }

    st.current += dt;
    this.lapDist = Math.max(0, this.lapDist + ds);
    st.distance = Math.min(this.lapDist, L);

    // off-track invalidation
    if (!tel.onTrack) {
      this.offTime += dt;
      if (this.offTime > OFF_TRACK_LIMIT) this.invalidate('Off track');
    } else this.offTime = Math.max(0, this.offTime - dt);

    // sample distances
    const idx = Math.floor(st.distance / SAMPLE);
    while (this.samples.length <= idx) this.samples.push(st.current);

    // delta vs best
    if (this.bestSamples && this.bestSamples.length > 1) {
      const f = st.distance / SAMPLE, i = Math.floor(f);
      const a = this.bestSamples[Math.min(i, this.bestSamples.length - 1)];
      const b = this.bestSamples[Math.min(i + 1, this.bestSamples.length - 1)];
      st.delta = st.current - (a + (b - a) * (f - i));
    } else st.delta = null;

    // sector boundaries by distance
    const sec = st.distance < this.splits[0] ? 0 : st.distance < this.splits[1] ? 1 : 2;
    if (sec > st.sector) {
      this.finishSector(st.sector, st.current);
      st.sector = sec;
    }

    // lap completion: s wrapped forward past 0 and we've driven most of the lap
    if (ds > 0 && s < prev && st.distance > L * 0.9) this.completeLap(s);
  }

  private finishSector(i: number, now: number): void {
    const st = this.state;
    const t = now - this.sectorStart;
    st.sectorTimes[i] = t;
    this.sectorStart = now;
  }

  private completeLap(s: number): void {
    const st = this.state;
    const total = st.current;
    this.finishSector(2, total);
    st.last = total;
    st.lastSectors = st.sectorTimes.slice();
    if (!st.invalid) {
      const prevBest = st.bestSectors.slice();
      st.bestSectors = st.sectorTimes.map((t, i) => (t !== null && (prevBest[i] === null || t < (prevBest[i] as number)) ? t : prevBest[i]));
      if (st.best === null || total < st.best) {
        st.best = total;
        this.samples.push(total);
        this.bestSamples = this.samples.slice();
      }
      this.save();
    }
    st.lap += 1; st.current = 0; st.sector = 0; st.sectorTimes = [null, null, null];
    st.invalid = false; st.invalidReason = null; st.delta = null; st.distance = s;
    this.lapDist = s; this.sectorStart = 0; this.offTime = 0; this.samples = [0];
  }
}

/** Best lap time saved for a track (seconds), or null. Used by the menu. */
export function loadBestLap(trackName: string): number | null {
  try {
    const raw = localStorage.getItem('redline.best.v1.' + trackName);
    if (!raw) return null;
    const d = JSON.parse(raw) as { best?: number };
    return typeof d.best === 'number' ? d.best : null;
  } catch { return null; }
}
