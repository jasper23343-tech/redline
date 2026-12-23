import type { Loops } from './bank';

type Set = { rev: number[]; layers: { gain: GainNode; level: number }[] };
const even = (_: unknown, i: number) => i % 2 === 0;

/**
 * One engine: loops recorded at several revs, mixed two at a time. All of them follow one control signal,
 * so they stay in step and never drift against each other.
 */
export class Motor {
  readonly out: GainNode;
  private revs: ConstantSourceNode;
  private open: Set;
  private shut?: Set;
  private sources: AudioBufferSourceNode[] = [];

  /** `full` is the player's engine, with every open throttle step and the shut throttle. Rivals make do with half the open ones. */
  constructor(private ctx: BaseAudioContext, { rev, a, b }: Loops, full: boolean) {
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.revs = ctx.createConstantSource();
    this.revs.offset.automationRate = 'k-rate';
    this.revs.offset.value = rev[0];
    const at = ctx.currentTime + 0.03, build = (rev: number[], buffers: AudioBuffer[]): Set => ({ rev, layers: buffers.map((buffer, i) => {
      const src = ctx.createBufferSource(), pitch = ctx.createGain(), gain = ctx.createGain();
      src.buffer = buffer; src.loop = true; src.playbackRate.value = 0;
      pitch.gain.value = 1 / rev[i]; gain.gain.automationRate = 'k-rate'; gain.gain.value = 0;
      this.revs.connect(pitch).connect(src.playbackRate);
      src.connect(gain).connect(this.out);
      src.start(at);
      this.sources.push(src);
      return { gain, level: 0 };
    }) });
    this.open = full ? build(rev, a) : build(rev.filter(even), a.filter(even));
    if (full) this.shut = build(rev.filter(even), b.filter(even));
    this.revs.start();
  }

  private mix({ rev, layers }: Set, rpm: number, level: number) {
    let i = 0;
    while (i < rev.length - 2 && rpm > rev[i + 1]) i++;
    const x = Math.max(0, Math.min(1, (rpm - rev[i]) / (rev[i + 1] - rev[i]))) * Math.PI / 2;
    layers.forEach((layer, j) => {
      const want = level * (j === i ? Math.cos(x) ** 1.4 : j === i + 1 ? Math.max(0, Math.sin(x)) ** 1.4 : 0);
      if (Math.abs(want - layer.level) < 0.012 && (want || !layer.level)) return;
      layer.level = want;
      layer.gain.gain.setTargetAtTime(want, this.ctx.currentTime, 0.025);
    });
  }

  /** rpm as a share of the redline, throttle 0..1, loudness */
  set(rpm: number, load: number, level: number, quick = 0.02) {
    const t = this.ctx.currentTime;
    this.revs.offset.setTargetAtTime(Math.max(0.1, rpm), t, 0.014);
    this.out.gain.setTargetAtTime(level, t, quick);
    this.mix(this.open, rpm, this.shut ? Math.sqrt(load) : 1);
    if (this.shut) this.mix(this.shut, rpm, (1 - load) ** 0.8);
  }

  stop() { for (const s of this.sources) s.stop(); this.revs.stop(); this.out.disconnect(); }
}
