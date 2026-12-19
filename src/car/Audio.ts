import type { CarTelemetry } from '../core/types';
import type { CarTelemetryEx } from './Vehicle';
import type { CarSpec } from './config';

/**
 * Fully synthesized car sound. The flat-six runs in an AudioWorklet: a firing-pulse train
 * (3 firings per crank revolution, six slightly different cylinders) excites exhaust
 * resonances, with combustion noise, an induction layer, limiter bounce, ignition cut and
 * overrun crackle. Tyres, wind, kerbs, grass, gear whine and impacts use native nodes.
 * Everything ends in a limiter so the mix never clips.
 */

const ENGINE_WORKLET = /* js */ `
const TAU = Math.PI * 2;
class Biquad {
  constructor() { this.b0 = 0; this.b1 = 0; this.b2 = 0; this.a1 = 0; this.a2 = 0; this.x1 = 0; this.x2 = 0; this.y1 = 0; this.y2 = 0; }
  bandpass(f, q) {
    const w = TAU * Math.min(f, sampleRate * 0.45) / sampleRate, s = Math.sin(w), c = Math.cos(w), al = s / (2 * q), a0 = 1 + al;
    this.b0 = al / a0; this.b1 = 0; this.b2 = -al / a0; this.a1 = -2 * c / a0; this.a2 = (1 - al) / a0;
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}
class RedlineEngine extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rpm', defaultValue: 1500, minValue: 0, maxValue: 12000, automationRate: 'k-rate' },
      { name: 'load', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'cut', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'limiter', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'overrun', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'throttle', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }
  constructor() {
    super();
    this.rpm = 1500; this.load = 0; this.thr = 0;
    this.phase = 0; this.lastFire = 0; this.limCount = 0;
    this.cylGain = [1.0, 0.9, 1.07, 0.95, 1.04, 0.88];
    this.cylTone = [1.0, 1.04, 0.97, 1.02, 0.99, 1.05];
    this.pulseT = 1e9; this.pulseLen = 1; this.pulseAmp = 0; this.noiseEnv = 0; this.noiseAmp = 0;
    this.pendingPop = 0; this.seed = 22222;
    this.lp = 0; this.lp2 = 0; this.dcx = 0; this.dcy = 0; this.inEnv = 0;
    this.res = [new Biquad(), new Biquad(), new Biquad(), new Biquad()];
    this.resF = [92, 255, 610, 1480];
    this.resQ = [1.3, 2.4, 3.2, 1.6];
    this.intake = new Biquad(); this.intake2 = new Biquad();
    this.port.onmessage = (e) => { if (e.data === 'pop') this.pendingPop += 1; };
  }
  rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  fire(c, load, cut, limiter, overrun) {
    let a = (0.22 + 0.78 * load) * this.cylGain[c];
    let pop = false;
    if (limiter > 0.5) { this.limCount++; if (this.limCount % 4 !== 0) a = 0.03; }
    else if (this.rand() < cut) a = 0.03;
    if (this.pendingPop > 0) { this.pendingPop--; pop = true; }
    else if (load < 0.12 && overrun > 0.02 && this.rpm > 3200 && this.rand() < 0.16 * overrun) pop = true;
    if (pop) a = 1.3 + 0.9 * this.rand();
    const firingHz = Math.max(20, this.rpm / 20);
    this.pulseLen = Math.max(8, Math.min(0.0019, 0.42 / firingHz) * sampleRate * this.cylTone[c]);
    this.pulseT = 0; this.pulseAmp = a;
    this.noiseEnv = 1; this.noiseAmp = pop ? 1.6 : 0.12 + 0.5 * load;
  }
  process(inputs, outputs, params) {
    const out = outputs[0];
    if (!out || !out[0]) return true;
    const n = out[0].length;
    const rpmT = params.rpm[0], loadT = params.load[0], cut = params.cut[0], limiter = params.limiter[0];
    const overrun = params.overrun[0], thrT = params.throttle[0];
    for (let i = 0; i < 4; i++) this.res[i].bandpass(this.resF[i] * (i === 0 ? 1 : 1 + 0.08 * this.load), this.resQ[i]);
    const ib = 900 + this.rpm * 0.16;
    this.intake.bandpass(ib, 1.4); this.intake2.bandpass(ib * 2.3, 2.0);
    const k = 1 - Math.exp(-1 / (0.012 * sampleRate));
    const lpk = 1 - Math.exp(-TAU * (900 + 2600 * this.load) / sampleRate);
    const noiseDecay = Math.exp(-1 / (0.0011 * sampleRate));
    const drive = 1.4 + 1.6 * this.load;
    const norm = 1 / Math.tanh(drive);
    for (let s = 0; s < n; s++) {
      this.rpm += (rpmT - this.rpm) * k;
      this.load += (loadT - this.load) * k;
      this.thr += (thrT - this.thr) * k;
      this.phase += this.rpm / 60 / sampleRate;
      const fi = Math.floor(this.phase * 3);
      if (fi !== this.lastFire) { this.lastFire = fi; this.fire(((fi % 6) + 6) % 6, this.load, cut, limiter, overrun); }
      if (this.phase > 4000) { this.phase -= 4000; this.lastFire -= 12000; }
      // pressure pulse of the current firing (half sine) + combustion noise
      let x = 0;
      if (this.pulseT < this.pulseLen) { x = this.pulseAmp * Math.sin(Math.PI * this.pulseT / this.pulseLen); this.pulseT++; }
      const nz = (this.rand() * 2 - 1) * this.noiseEnv * this.noiseAmp;
      this.noiseEnv *= noiseDecay;
      const ex = x + nz * 0.6;
      this.lp += (ex - this.lp) * lpk;
      this.lp2 += (this.lp - this.lp2) * lpk;
      let y = 0.75 * this.lp2;
      y += 1.5 * this.res[0].run(ex) + 1.1 * this.res[1].run(ex) + 0.55 * this.res[2].run(ex) + (0.12 + 0.3 * this.load) * this.res[3].run(ex + nz);
      // induction roar follows the pulses, mostly with the throttle open
      this.inEnv += (Math.abs(x) - this.inEnv) * 0.01;
      const inz = (this.rand() * 2 - 1) * (0.2 + this.inEnv) * this.thr * Math.min(1, this.rpm / 7000);
      y += 0.5 * this.intake.run(inz) + 0.25 * this.intake2.run(inz);
      y = Math.tanh(y * drive * 0.55) * norm * 0.6;
      // DC blocker
      const d = y - this.dcx + 0.995 * this.dcy; this.dcx = y; this.dcy = d;
      out[0][s] = d;
      if (out[1]) out[1][s] = d;
    }
    return true;
  }
}
registerProcessor('redline-engine', RedlineEngine);
`;

function isEx(t: CarTelemetry): t is CarTelemetryEx {
  return 'shiftSeq' in t;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export class CarAudio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private engineOut!: GainNode;
  private engine: AudioWorkletNode | null = null;
  private fallback: { osc: OscillatorNode[]; gain: GainNode } | null = null;
  private noise!: AudioBuffer;
  private squeal!: { gain: GainNode; o1: OscillatorNode; o2: OscillatorNode; bp: BiquadFilterNode };
  private wind!: { gain: GainNode; lp: BiquadFilterNode };
  private kerb!: { gain: GainNode; osc: OscillatorNode };
  private grass!: { gain: GainNode; lp: BiquadFilterNode };
  private road!: { gain: GainNode };
  private whine!: { gain: GainNode; osc: OscillatorNode };
  private volume = 0.8;
  private muted = false;
  private lastShiftSeq = -1;
  private lastImpactSeq = -1;
  private overrun = 0;
  private prevThrottle = 0;

  /** the gear whine follows the driven wheels, so it needs the car's wheel size and final drive */
  /** the car's wheel and gearing (whine pitch); set again when another car is swapped in */
  constructor(public spec: Pick<CarSpec, 'wheelRadius' | 'gearbox'>) {}

  /** create / resume the audio context; call from a user gesture */
  resume() {
    if (!this.ctx) {
      try {
        this.build();
      } catch {
        this.ctx = null;
        return;
      }
    }
    void this.ctx?.resume();
  }

  setVolume(v: number) {
    this.volume = clamp01(v);
    this.applyMaster();
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.applyMaster();
  }

  update(t: CarTelemetry, dt: number) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const ex = isEx(t) ? t : null;
    const speed = Math.abs(t.speed);
    const set = (p: AudioParam, v: number, tc = 0.03) => p.setTargetAtTime(v, now, tc);

    // ---- engine
    const limiter = ex ? ex.limiter : t.rpm >= t.maxRpm - 30;
    const cut = ex && ex.shiftCut ? 1 : 0;
    const load = ex ? clamp01(Math.max(ex.load, t.throttle * 0.6)) : t.throttle;
    if (this.prevThrottle > 0.5 && t.throttle < 0.12 && t.rpm > 4500) this.overrun = 1;
    this.overrun = Math.max(0, this.overrun - dt / 1.6);
    if (t.throttle > 0.3) this.overrun = 0;
    this.prevThrottle = t.throttle;
    if (this.engine) {
      const p = this.engine.parameters;
      set(p.get('rpm')!, t.rpm, 0.012);
      set(p.get('load')!, load, 0.04);
      set(p.get('throttle')!, t.throttle, 0.04);
      set(p.get('cut')!, cut, 0.005);
      set(p.get('limiter')!, limiter ? 1 : 0, 0.005);
      set(p.get('overrun')!, this.overrun, 0.05);
    } else if (this.fallback) {
      const f = t.rpm / 20;
      this.fallback.osc.forEach((o, i) => set(o.frequency, f * [0.5, 1, 1.5, 2][i], 0.02));
      set(this.fallback.gain.gain, cut ? 0.02 : 0.05 + 0.08 * load, 0.02);
    }
    set(this.engineOut.gain, 0.55 + 0.25 * load, 0.05);

    // ---- one-shots
    if (ex) {
      if (this.lastShiftSeq >= 0 && ex.shiftSeq !== this.lastShiftSeq) this.shiftClunk(t.throttle > 0.5 && t.rpm > 5000);
      this.lastShiftSeq = ex.shiftSeq;
      if (this.lastImpactSeq >= 0 && ex.impactSeq !== this.lastImpactSeq && t.impact > 0.8) this.impactThud(t.impact);
      this.lastImpactSeq = ex.impactSeq;
    } else if (t.impact > 0.8) {
      this.impactThud(t.impact);
    }

    // ---- tyres: squeal from the most-slipping wheel on a hard surface
    let slip = 0;
    for (let i = 0; i < 4; i++) {
      const s = t.wheelSurface[i] === 'verge' ? 0 : t.wheelSlip[i] ?? 0;
      if (s > slip) slip = s;
    }
    const sq = clamp01((slip - 0.9) / 0.7) * clamp01((speed - 2) / 8);
    set(this.squeal.gain.gain, 0.16 * sq * sq, 0.06);
    const pitch = 1 - 0.18 * clamp01((slip - 1.4) / 2);
    set(this.squeal.o1.frequency, 830 * pitch, 0.1);
    set(this.squeal.o2.frequency, 1190 * pitch, 0.1);
    set(this.squeal.bp.frequency, 1000 * pitch, 0.1);

    // ---- wind, road, kerbs, grass
    const v = speed / 80;
    set(this.wind.gain.gain, 0.22 * v * v, 0.1);
    set(this.wind.lp.frequency, 260 + speed * 22, 0.1);
    const rough = ex ? ex.roadRough : 0;
    set(this.road.gain.gain, clamp01(speed / 40) * (0.05 + 0.25 * clamp01(rough * 3)), 0.08);
    const kerb = ex ? ex.kerb : t.wheelSurface.filter((s) => s === 'kerb').length / 4;
    set(this.kerb.gain.gain, 0.32 * clamp01(kerb) * clamp01(speed / 8), 0.03);
    set(this.kerb.osc.frequency, Math.max(8, speed / 0.9), 0.03);
    const verge = ex ? ex.verge : t.wheelSurface.filter((s) => s === 'verge').length / 4;
    set(this.grass.gain.gain, 0.3 * clamp01(verge) * clamp01(speed / 10), 0.06);
    set(this.grass.lp.frequency, 300 + speed * 12, 0.1);

    // ---- straight-cut gear whine, tied to the driven wheels
    const wheelRev = speed / (2 * Math.PI * this.spec.wheelRadius);
    const whineF = wheelRev * this.spec.gearbox.final * 23;
    set(this.whine.osc.frequency, Math.max(30, whineF), 0.03);
    set(this.whine.gain.gain, t.gear === 0 ? 0 : 0.012 * clamp01(speed / 50) * (0.5 + t.throttle), 0.08);
  }

  // ------------------------------------------------------------------ graph

  private build() {
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    this.ctx = ctx;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 3;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    this.master = ctx.createGain();
    this.master.connect(limiter).connect(ctx.destination);
    this.applyMaster();

    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // engine bus: gentle body EQ
    this.engineOut = ctx.createGain();
    const body = ctx.createBiquadFilter();
    body.type = 'lowshelf'; body.frequency.value = 160; body.gain.value = 4;
    const tame = ctx.createBiquadFilter();
    tame.type = 'lowpass'; tame.frequency.value = 7000; tame.Q.value = 0.5;
    this.engineOut.connect(body).connect(tame).connect(this.master);
    void this.loadEngine();

    // tyre squeal: two tones with a wobble plus a band of noise
    const sqGain = ctx.createGain(); sqGain.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 7.3;
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 38;
    lfo.connect(lfoAmt);
    const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = 830;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 1190;
    lfoAmt.connect(o1.frequency); lfoAmt.connect(o2.frequency);
    const og = ctx.createGain(); og.gain.value = 0.35;
    o1.connect(og); o2.connect(og); og.connect(sqGain);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1000; bp.Q.value = 5;
    this.loopNoise().connect(bp).connect(sqGain);
    sqGain.connect(this.master);
    lfo.start(); o1.start(); o2.start();
    this.squeal = { gain: sqGain, o1, o2, bp };

    // wind
    const wGain = ctx.createGain(); wGain.gain.value = 0;
    const wLp = ctx.createBiquadFilter(); wLp.type = 'lowpass'; wLp.frequency.value = 400; wLp.Q.value = 0.7;
    this.loopNoise().connect(wLp).connect(wGain).connect(this.master);
    this.wind = { gain: wGain, lp: wLp };

    // road rumble
    const rGain = ctx.createGain(); rGain.gain.value = 0;
    const rLp = ctx.createBiquadFilter(); rLp.type = 'lowpass'; rLp.frequency.value = 110;
    this.loopNoise().connect(rLp).connect(rGain).connect(this.master);
    this.road = { gain: rGain };

    // kerb rumble: square at the stripe rate, low-passed
    const kGain = ctx.createGain(); kGain.gain.value = 0;
    const kOsc = ctx.createOscillator(); kOsc.type = 'square'; kOsc.frequency.value = 30;
    const kLp = ctx.createBiquadFilter(); kLp.type = 'lowpass'; kLp.frequency.value = 190; kLp.Q.value = 1.5;
    kOsc.connect(kLp).connect(kGain).connect(this.master);
    kOsc.start();
    this.kerb = { gain: kGain, osc: kOsc };

    // grass and dirt: low noise with a random thump modulation
    const gGain = ctx.createGain(); gGain.gain.value = 0;
    const gLp = ctx.createBiquadFilter(); gLp.type = 'lowpass'; gLp.frequency.value = 500;
    const gAm = ctx.createGain(); gAm.gain.value = 0.6;
    const thump = ctx.createBiquadFilter(); thump.type = 'lowpass'; thump.frequency.value = 9;
    const thumpAmt = ctx.createGain(); thumpAmt.gain.value = 6;
    this.loopNoise().connect(thump).connect(thumpAmt).connect(gAm.gain);
    this.loopNoise().connect(gLp).connect(gAm).connect(gGain).connect(this.master);
    this.grass = { gain: gGain, lp: gLp };

    // gear whine
    const whGain = ctx.createGain(); whGain.gain.value = 0;
    const whOsc = ctx.createOscillator(); whOsc.type = 'sine'; whOsc.frequency.value = 200;
    whOsc.connect(whGain).connect(this.master);
    whOsc.start();
    this.whine = { gain: whGain, osc: whOsc };
  }

  private async loadEngine() {
    const ctx = this.ctx!;
    try {
      if (!ctx.audioWorklet) throw new Error('no worklet');
      const url = URL.createObjectURL(new Blob([ENGINE_WORKLET], { type: 'application/javascript' }));
      await ctx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      this.engine = new AudioWorkletNode(ctx, 'redline-engine', { numberOfInputs: 0, outputChannelCount: [2] });
      this.engine.connect(this.engineOut);
    } catch {
      // oscillator fallback: firing frequency and its half/one-and-a-half orders
      const gain = ctx.createGain(); gain.gain.value = 0.05;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      const osc = (['sawtooth', 'sawtooth', 'square', 'triangle'] as OscillatorType[]).map((type) => {
        const o = ctx.createOscillator(); o.type = type; o.connect(gain); o.start(); return o;
      });
      gain.connect(lp).connect(this.engineOut);
      this.fallback = { osc, gain };
    }
  }

  private loopNoise(): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.loopStart = Math.random();
    src.start(0, Math.random() * 1.5);
    return src;
  }

  private burst(dur: number, filter: BiquadFilterType, freq: number, q: number, peak: number) {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = filter; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(now, Math.random());
    src.stop(now + dur + 0.02);
  }

  private shiftClunk(pop: boolean) {
    this.burst(0.05, 'lowpass', 500, 1, 0.22);
    this.burst(0.012, 'highpass', 2500, 0.7, 0.08);
    if (pop) this.engine?.port.postMessage('pop');
  }

  private impactThud(speed: number) {
    const ctx = this.ctx!;
    const k = clamp01(speed / 14);
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(95, now);
    o.frequency.exponentialRampToValueAtTime(32, now + 0.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.7 * (0.3 + 0.7 * k), now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.35);
    o.connect(g).connect(this.master);
    o.start(now); o.stop(now + 0.4);
    this.burst(0.25, 'lowpass', 260, 0.8, 0.5 * (0.3 + 0.7 * k));
    if (k > 0.25) this.burst(0.18, 'bandpass', 1900, 1.2, 0.25 * k);
  }

  private applyMaster() {
    if (!this.ctx) return;
    const g = this.muted ? 0 : this.volume * 0.9;
    this.master.gain.setTargetAtTime(g, this.ctx.currentTime, 0.05);
  }
}
