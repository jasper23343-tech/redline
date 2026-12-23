import { loadSettings } from '../../core/settings';
import type { Heat } from '../sim';
import { Gearbox, redline } from './gears';

/** firing pulses per crank revolution and tone of each class: single two-stroke, inline four, V6, V8 turbo, V6 hybrid */
const voices = [
  { fire: 1, cut: 2600, drive: 5, body: 0.55 }, { fire: 2, cut: 1900, drive: 3, body: 0.8 }, { fire: 3, cut: 2300, drive: 3.4, body: 0.75 },
  { fire: 3, cut: 2700, drive: 4, body: 0.7 }, { fire: 3, cut: 3100, drive: 4.4, body: 0.6 },
];

function wave(ctx: BaseAudioContext, seed: number) {
  const n = 40, re = new Float32Array(n), im = new Float32Array(n);
  let x = seed;
  for (let i = 1; i < n; i++) {
    x = (x * 16807) % 2147483647;
    // half orders give the uneven, mechanical part of the note
    const whole = i % 2 === 0;
    im[i] = (whole ? 1 : 0.2 + 0.18 * (x / 2147483647)) / Math.pow(i / 2, whole ? 0.72 : 1);
    re[i] = im[i] * ((x % 97) / 97 - 0.5);
  }
  return ctx.createPeriodicWave(re, im);
}

export function sound(h: Heat) {
  let ctx: AudioContext;
  try { ctx = new AudioContext(); } catch { return { update() {}, beep() {}, thump() {}, stop() {}, mute: false }; }
  const volume = loadSettings().volume, k = h.k, tone = voices[k];
  const master = ctx.createGain(), squeeze = ctx.createDynamicsCompressor();
  master.gain.value = 0;
  master.connect(squeeze).connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(((i - 512) / 512) * tone.drive);
  const hiss = (type: BiquadFilterType, freq: number, q: number) => {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; src.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    src.connect(f).connect(g).connect(master); src.start(0, Math.random() * 2);
    return { src, f, g };
  };
  function motor(seed: number) {
    const a = ctx.createOscillator(), b = ctx.createOscillator(), sub = ctx.createOscillator(), pre = ctx.createGain(), bite = ctx.createWaveShaper();
    const low = ctx.createBiquadFilter(), honk = ctx.createBiquadFilter(), out = ctx.createGain(), pan = ctx.createStereoPanner(), bass = ctx.createGain();
    a.setPeriodicWave(wave(ctx, seed)); b.setPeriodicWave(wave(ctx, seed + 77)); b.detune.value = 7; sub.type = 'triangle';
    bite.curve = curve; low.type = 'lowpass'; low.Q.value = 0.6; honk.type = 'peaking'; honk.frequency.value = k ? 900 : 1500; honk.gain.value = 7; honk.Q.value = 1.1;
    pre.gain.value = 0.3; out.gain.value = 0; bass.gain.value = tone.body * 0.5;
    a.connect(pre); b.connect(pre); pre.connect(bite).connect(honk).connect(low).connect(out); sub.connect(bass).connect(low);
    out.connect(pan).connect(master);
    for (const o of [a, b, sub]) o.start();
    return {
      set(rpm: number, load: number, level: number, side = 0, shift = 1) {
        const t = ctx.currentTime, f = ((rpm * redline[k]) / 60) * tone.fire * 0.5;
        for (const o of [a, b]) o.frequency.setTargetAtTime(f, t, 0.018);
        sub.frequency.setTargetAtTime(f, t, 0.018);
        pre.gain.setTargetAtTime(0.12 + 0.4 * load, t, 0.03);
        low.frequency.setTargetAtTime(420 + tone.cut * (0.25 + 0.95 * load) * (0.35 + rpm), t, 0.04);
        out.gain.setTargetAtTime(level * (0.45 + 0.55 * load) * shift, t, shift < 1 ? 0.006 : 0.03);
        pan.pan.setTargetAtTime(side, t, 0.05);
      },
      stop() { for (const o of [a, b, sub]) o.stop(); },
    };
  }
  const mine = motor(1234), other = motor(991), third = motor(4021);
  const box = new Gearbox(k), box2 = [new Gearbox(k), new Gearbox(k)];
  const wind = hiss('bandpass', 700, 0.4), tyre = hiss('bandpass', k ? 760 : 980, 5), rough = hiss('lowpass', 170, 0.6), intake = hiss('bandpass', 2400, 1.6), rain = hiss('highpass', 2600, 0.3), crowd = hiss('bandpass', 620, 0.7);
  const spool = ctx.createOscillator(), spoolGain = ctx.createGain();
  spoolGain.gain.value = 0; spool.connect(spoolGain).connect(master); spool.start();
  const api = {
    mute: false,
    update(dt: number, gas: number, boxes: Gearbox) {
      if (ctx.state === 'suspended') void ctx.resume();
      const t = ctx.currentTime, a = h.you, v = a.v, set = (g: AudioParam, x: number) => g.setTargetAtTime(x, t, 0.05);
      set(master.gain, api.mute ? 0 : volume * 0.62);
      mine.set(boxes.rpm, a.lane === 2 ? 0 : gas, 0.34, 0, boxes.shift > 0 ? 0.25 : 1);
      const near = h.field.filter((r) => r !== a && !r.done && !r.parked).map((r) => ({ r, d: r.s - a.s })).sort((p, q) => Math.abs(p.d) - Math.abs(q.d)).slice(0, 2);
      [other, third].forEach((m, i) => {
        const n = near[i];
        if (!n) return m.set(0.2, 0, 0);
        const g = box2[i];
        g.update(n.r.v, Math.max(0, n.r.pedal), dt);
        const far = Math.hypot(n.d, n.r.t - a.t);
        m.set(g.rpm * (1 + (a.v - n.r.v) * Math.sign(n.d) * 0.0028), Math.max(0.1, n.r.pedal), 0.3 / (1 + (far / 7) ** 1.5), Math.max(-0.8, Math.min(0.8, (n.r.t - a.t) / 5)));
      });
      set(wind.g.gain, Math.min(0.2, (v / 90) ** 2 * 0.22)); wind.f.frequency.setTargetAtTime(400 + v * 11, t, 0.1);
      const dry = h.surface === 'road' || h.surface === 'kerb';
      set(tyre.g.gain, dry && !h.wet ? Math.max(0, h.slide - 0.12) * 0.55 : 0); tyre.f.frequency.setTargetAtTime((k ? 640 : 900) + v * 4 + h.slide * 160, t, 0.05);
      set(rough.g.gain, h.surface === 'road' ? 0.02 : Math.min(1, v / 25) * (h.surface === 'kerb' ? 0.5 + 0.4 * Math.sin(t * v * 3) : h.surface === 'gravel' ? 1.1 : 0.55));
      set(intake.g.gain, gas * boxes.rpm * 0.03); set(rain.g.gain, h.wet ? 0.05 + v * 0.0007 : 0);
      const d = Math.min(Math.abs(a.s % h.road.L), h.road.L - (a.s % h.road.L)); set(crowd.g.gain, h.racing ? 0.05 * Math.exp(-((d / 140) ** 2)) * (v < 30 ? 1 : 0.4) : 0);
      spool.frequency.setTargetAtTime(k >= 3 ? 3600 + 5200 * boxes.rpm : a.v * 40 + 200, t, 0.12);
      set(spoolGain.gain, k >= 3 ? 0.006 + 0.012 * gas : 0);
    },
    beep(freq: number, long = 0.12, level = 0.12) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.value = freq; g.gain.setValueAtTime(level, t); g.gain.setTargetAtTime(0, t + long, 0.02);
      o.connect(g).connect(master); o.start(); o.stop(t + long + 0.2);
    },
    thump(power: number) {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
      src.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(90, t + 0.3);
      g.gain.setValueAtTime(Math.min(1.4, 0.25 + power * 0.12), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      src.connect(f).connect(g).connect(master); src.start(0, Math.random()); src.stop(t + 0.5);
    },
    stop() { void ctx.close(); },
  };
  void box;
  return api;
}
