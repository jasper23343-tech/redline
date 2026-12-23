import { loadSettings } from '../../core/settings';
import type { Heat, Runner } from '../sim';
import { Gearbox } from './gears';
import { clips, decode, loops, type Loops } from './sound/bank';
import { track } from './sound/clips';
import { Motor } from './sound/motor';

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
type Clips = Record<keyof typeof track, AudioBuffer>;
type Shot = { gain?: number; rate?: number; pan?: number; at?: number; tone?: number };

/** What each camera hears. `top` is where the engine gets muffled, `body` the boom through the seat in dB. */
const mixes = [
  { engine: 1, top: 8500, body: 1, wind: 0.8, crowd: 0.8, heli: 0.5, others: 1, echo: 0.3, gears: 0.25 },
  { engine: 0.66, top: 5000, body: -2, wind: 0.45, crowd: 1.3, heli: 1, others: 1.15, echo: 0.6, gears: 0 },
  { engine: 0.95, top: 3300, body: 5, wind: 0.75, crowd: 0.25, heli: 0, others: 0.6, echo: 0, gears: 1 },
  { engine: 0.62, top: 6000, body: 0, wind: 1.3, crowd: 0.5, heli: 0.2, others: 0.9, echo: 0.12, gears: 0.4 },
];
/** Loudness, turbo whistle, overrun crackle and shift bang per class: kart, F4, F3, F2, F1. */
const classes = [
  { level: 0.8, turbo: 0, crackle: 0, bang: 0 }, { level: 0.95, turbo: 0.8, crackle: 0.12, bang: 0.1 }, { level: 0.9, turbo: 0, crackle: 0.45, bang: 0.35 },
  { level: 0.95, turbo: 0.7, crackle: 0.6, bang: 0.4 }, { level: 0.95, turbo: 1, crackle: 0.5, bang: 0.3 },
];
const voices = 3;

export function sound(h: Heat, on?: BaseAudioContext) {
  let ctx: BaseAudioContext;
  // nothing here reaches 16 kHz, and 32 kHz takes a third off the work
  try { ctx = on ?? new AudioContext({ latencyHint: 'interactive', sampleRate: 32000 }); } catch { return { update() {}, beep() {}, thump() {}, stop() {}, mute: false, camera: undefined as number | undefined }; }
  const live = ctx instanceof AudioContext ? ctx : null, volume = clamp(loadSettings().volume), k = h.k, kind = classes[k], L = h.road.L;
  const node = (gain: number, to?: AudioNode) => { const g = ctx.createGain(); g.gain.value = gain; if (to) g.connect(to); return g; };
  const filter = (type: BiquadFilterType, freq: number, q = 0.7, gain = 0) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.automationRate = f.gain.automationRate = 'k-rate'; f.frequency.value = freq; f.Q.value = q; f.gain.value = gain; return f; };
  // changes too small to hear are skipped: a parameter in motion costs far more than one at rest
  const sent = new WeakMap<AudioParam, number>();
  const set = (p: AudioParam, x: number, slow = 0.05) => {
    const old = sent.get(p);
    if (old !== undefined && (x === old || (x && Math.abs(x - old) < Math.abs(old) * 0.012))) return;
    sent.set(p, x);
    p.setTargetAtTime(x, ctx.currentTime, slow);
  };

  // ---- out: gentle levelling, then a curve that cannot pass 0.86
  const master = node(0), level = ctx.createDynamicsCompressor(), ceiling = ctx.createWaveShaper(), curve = new Float32Array(4097);
  level.threshold.value = -16; level.knee.value = 14; level.ratio.value = 3; level.attack.value = 0.006; level.release.value = 0.22;
  for (let i = 0; i < 4097; i++) { const x = (i - 2048) / 2048, a = Math.abs(x) * 1.6; curve[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.26 * Math.tanh((a - 0.6) / 0.26)); }
  ceiling.curve = curve;
  const loud = node(volume * 0.85);
  master.connect(level).connect(node(1 / 1.6, ceiling)); ceiling.connect(loud).connect(ctx.destination);

  // ---- own engine: loops, ignition cut, limiter stutter, body, camera filter, echo off the walls
  const smooth = filter('lowpass', 140), gate = node(1), stutter = ctx.createOscillator(), depth = node(0), body = filter('lowshelf', 190), top = filter('lowpass', 8500, 0.5), mine = node(1, master);
  stutter.type = 'square'; stutter.frequency.value = k ? 17 : 23; stutter.connect(smooth).connect(depth).connect(gate.gain); stutter.start();
  gate.connect(body).connect(top).connect(mine);
  const echo = node(0, master), dull = filter('lowpass', 1700);
  for (const [time, pan] of [[0.083, -0.7], [0.127, 0.75]]) { const d = ctx.createDelay(0.2), p = ctx.createStereoPanner(); d.delayTime.value = time; p.pan.value = pan; mine.connect(d).connect(p).connect(dull); }
  dull.connect(echo);
  const tone = (type: OscillatorType, to: AudioNode) => { const o = ctx.createOscillator(), g = node(0, to); o.type = type; o.frequency.automationRate = 'k-rate'; o.connect(g); o.start(); return { o, g }; };
  const turbo = kind.turbo ? [tone('sine', mine), tone('triangle', mine)] : null, charge = k === 4 ? [tone('sine', mine), tone('sine', mine)] : null, gears = tone('triangle', top);

  let bank: Clips | null = null, engine: Motor | null = null, pack: Loops | null = null, closed = false;
  /** a looping background sound, which only runs while it can be heard */
  type Bed = { g: GainNode; buffer: AudioBuffer; src: AudioBufferSourceNode | null; f: BiquadFilterNode; since: number };
  const beds: Partial<Record<'rain' | 'roof' | 'wind' | 'spray' | 'squeal' | 'scrub' | 'gravel' | 'crowd' | 'cheer' | 'heli' | 'kerb', Bed>> = {};
  type Voice = { m: Motor; far: BiquadFilterNode; pan: StereoPannerNode; run: Runner | null; id: number; box: Gearbox; free: number; d: number };
  const rivals: Voice[] = [];
  const bed = (name: keyof typeof beds, buffer: AudioBuffer, cut = 15000) => {
    const f = filter('lowpass', cut, 0.3), g = node(0, master);
    f.connect(g);
    beds[name] = { buffer, src: null, f, g, since: 0 };
  };
  function run(name: keyof typeof beds, gain: number, rate = 1, slow = 0.05) {
    const b = beds[name], t = ctx.currentTime;
    if (!b) return;
    if (gain < 0.001) {
      gain = 0;
      if (b.src && t - b.since > 0.2 + slow * 8) { b.src.stop(); b.src.disconnect(); b.src = null; }
    } else {
      b.since = t;
      if (!b.src) { b.src = ctx.createBufferSource(); b.src.buffer = b.buffer; b.src.loop = true; b.src.playbackRate.value = rate; b.src.connect(b.f); b.src.start(t, Math.random() * b.buffer.duration); }
      else set(b.src.playbackRate, rate, 0.04);
    }
    set(b.g.gain, gain, slow);
  }
  /** eight strips of a kerb, passed at 30 m/s */
  function strips() {
    const r = ctx.sampleRate, gap = Math.round(r * 0.03), b = ctx.createBuffer(1, gap * 8, r), x = b.getChannelData(0);
    for (let i = 0, soft = 0; i < x.length; i++) {
      const at = (i % gap) / r, hard = 0.8 + 0.2 * Math.sin(Math.floor(i / gap) * 2.4);
      soft += (Math.random() * 2 - 1 - soft) * 0.16;
      x[i] = hard * Math.min(1, at / 0.0015) * Math.exp(-at / 0.0075) * (0.55 * Math.sin(at * 2 * Math.PI * 95) + 0.9 * soft);
    }
    return b;
  }
  const ready = Promise.all([loops(ctx, k), clips(ctx, 'track', track)]).then(([l, c]) => {
    if (closed) return;
    pack = l; bank = c;
    engine = new Motor(ctx, l, true); engine.out.connect(gate);
    for (const name of ['wind', 'squeal', 'scrub', 'gravel', 'crowd', 'cheer'] as const) bed(name, c[name]);
    if (k >= 2 && h.racing) bed('heli', c.heli, 2600);
    if (h.wet) for (const name of ['rain', 'roof', 'spray'] as const) bed(name, c[name]);
    bed('kerb', strips(), 900);
    for (let i = 0; i < Math.min(voices, h.field.length - 1); i++) {
      const m = new Motor(ctx, l, false), far = filter('lowpass', 6000, 0.4), pan = ctx.createStereoPanner();
      pan.pan.automationRate = 'k-rate';
      m.out.connect(far).connect(pan).connect(master);
      rivals.push({ m, far, pan, run: null, id: -1, box: new Gearbox(k), free: 0, d: 0 });
    }
  }).catch((e) => console.warn('Career sound did not load', e));

  function play(name: keyof Clips, { gain = 1, rate = 1, pan = 0, at = 0, tone = 0 }: Shot = {}) {
    if (!bank || api.mute) return;
    const src = ctx.createBufferSource(), g = node(gain), p = ctx.createStereoPanner(), t = ctx.currentTime + at;
    src.buffer = bank[name]; src.playbackRate.value = rate; p.pan.value = clamp(pan, -1, 1);
    (tone ? src.connect(filter('lowpass', tone)) : src).connect(g).connect(p).connect(master);
    if (track[name][2]) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.03); g.gain.setTargetAtTime(0, t + 0.12, 0.12); src.start(t, Math.random()); src.stop(t + 0.9); } else src.start(t);
  }

  // ---- radio: the team's voice lines of the main game, which already carry the radio tone. Karts have no radio.
  const lines = k ? ['grid', 'green', 'yellow', 'clear', 'last', 'ahead', 'behind', 'tow', 'soft', 'medium', 'hard', 'wet', 'service', 'exit', 'finish'] : [];
  const said = new Map<string, AudioBuffer>(), heard = new Map<string, number>();
  let talking = 0, speaker: AudioBufferSourceNode | null = null;
  void ready.then(async () => { for (const l of h.racing ? lines : []) { if (closed) return; try { said.set(l, await decode(ctx, `radio/${l}.mp3`)); } catch { /* the message is on screen too */ } } });
  function say(line: string, urgent = true, again = 8) {
    const t = ctx.currentTime, clip = said.get(line);
    if (!clip || t - (heard.get(line) ?? -1e3) < again || (!urgent && t < talking + 12)) return;
    if (t < talking) { if (!urgent) return; try { speaker?.stop(); } catch { /* already over */ } }
    speaker = ctx.createBufferSource(); speaker.buffer = clip; speaker.connect(node(0.5, master)); speaker.start(t);
    heard.set(line, t); talking = t + clip.duration;
  }

  // ---- places with people: the main stand and the hardest stops, as the scenery builds them
  const stands = [{ s: 0, reach: k ? 170 : 45, size: 1 }, ...h.bends.map((b) => ({ s: b.s, drop: h.road.sample(h.plan.ideal, b.entry) - b.speed })).sort((p, q) => q.drop - p.drop).slice(0, k ? 8 : 3).map((b) => ({ s: b.s + 12, reach: k ? 80 : 30, size: 0.6 }))];
  const between = (a: number, b: number) => { const d = (((a - b) % L) + L) % L; return d > L / 2 ? d - L : d; };

  const was = { gear: 1, shift: 0, gas: 0, clock: h.clock, v: 0, damage: h.damage, lane: 0, lap: 0, vsc: 0, box: -1, boxAt: 0, wing: false, surface: 'road', ahead: null as Runner | null };
  let view = 0, look = 0, spool = 0, crackle = 0, nextPop = 0, blow = 0, joy = 0, blows = 0, limped = 1, shock = 0, asleep = 0, asked = 0, started = false;
  const boxOf = (r: Runner) => { const b = new Gearbox(k); for (let i = 0; i < 16; i++) b.update(r.v, 0.6, 0.06); return b; };

  const wake = () => { if (!live || closed || document.hidden || api.mute || live.state !== 'suspended') return; void live.resume().catch(() => {}); };
  const seen = () => { if (live && !closed) { if (document.hidden) void live.suspend(); else wake(); } };
  if (live) { for (const e of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(e, wake); document.addEventListener('visibilitychange', seen); }

  const api = {
    mute: false,
    /** camera in use, 0 chase, 1 far, 2 helmet or T-cam, 3 nose; read from the saved choice when left unset */
    camera: undefined as number | undefined,
    ready,
    update(dt: number, gas: number, boxes: Gearbox) {
      const t = ctx.currentTime, a = h.you, v = a.v;
      if (live && !api.mute && live.state === 'suspended' && performance.now() - asked > 1000) { asked = performance.now(); wake(); }
      set(master.gain, api.mute ? 0 : 1, api.mute ? 0.03 : 0.12);
      if (live) {
        clearTimeout(asleep);
        if (api.mute) { asleep = window.setTimeout(() => { if (api.mute && !closed) void live.suspend(); }, 250); return; }
      }
      if (!bank || !engine || !pack) return;
      if ((look -= dt) <= 0) { look = 0.25; view = clamp(api.camera ?? Number(live ? localStorage.getItem('apex.career.camera') ?? 0 : 0), 0, 3); }
      const mix = mixes[view], u = boxes.rpm, jumped = h.clock < was.clock - 0.5 || h.clock > was.clock + 2;
      if (jumped) Object.assign(was, { v, damage: h.damage, lane: a.lane, lap: Math.floor(a.s / L), vsc: h.vsc, box: a.box, ahead: null, gear: boxes.gear });
      const duck = (t < talking ? 0.72 : 1) * (1 - 0.6 * shock), grid = h.clock < 0, stopped = a.lane === 2;

      shock = Math.max(0, shock - dt * 1.3);
      // ---- own engine
      const load = stopped ? 0.1 : clamp(gas), limit = a.lane === 1 || a.lane === 3 ? v < 24.5 && v > 15 : u >= 0.998 || (grid && gas > 0.4 && u > 0.6);
      limped += ((a.lane ? 0.62 : 1) - limped) * Math.min(1, dt * 5);
      engine.set(stopped ? 0.27 + 0.02 * Math.sin(t * 9) : u * limped, load, kind.level * mix.engine * duck * (0.5 + 0.5 * u) * (0.62 + 0.38 * load));
      set(depth.gain, limit ? 0.24 : 0, 0.02);
      set(top.frequency, mix.top * (0.6 + 0.4 * load) * (0.72 + 0.28 * u), 0.05); set(body.gain, mix.body, 0.1); set(echo.gain, mix.echo * (h.road.street ? 1.5 : 0.8) * 0.5, 0.2);
      if (boxes.gear !== was.gear && !jumped && !a.lane && k) {
        const up = boxes.gear > was.gear;
        gate.gain.cancelScheduledValues(t);
        if (up) {
          gate.gain.setTargetAtTime(0.14, t, 0.005); gate.gain.setTargetAtTime(1, t + 0.042, 0.011);
          if (kind.bang && load > 0.6) play('pop', { gain: kind.bang * mix.engine * 0.5, rate: 0.75 + Math.random() * 0.15, at: 0.04, tone: 2600 });
          if (mix.gears) play('hit1', { gain: 0.05 * mix.gears, rate: 2.2, tone: 1800 });
        } else { gate.gain.setTargetAtTime(0.5, t, 0.006); gate.gain.setTargetAtTime(1.22, t + 0.03, 0.012); gate.gain.setTargetAtTime(1, t + 0.1, 0.04); if (Math.random() < kind.crackle) crackle = Math.max(crackle, 0.18); }
      }
      if (was.gas > 0.6 && gas < 0.25 && u > 0.5 && !jumped) { crackle = kind.crackle * (0.5 + u * 0.7); if (kind.turbo) blow = spool; }
      if (gas > 0.4) crackle = 0;
      if (crackle > 0) {
        crackle -= dt;
        if (t > nextPop) { nextPop = t + 0.03 + Math.random() ** 2 * 0.16; play('pop', { gain: (0.05 + 0.15 * Math.random() ** 2) * mix.engine, rate: 0.8 + Math.random() * 0.6, tone: 1500 + Math.random() * 2200 }); }
      }
      // turbo: spins up behind the throttle, breathes out when it shuts
      spool += ((stopped ? 0.05 : load * (0.12 + 0.78 * u * u) + 0.1) - spool) * Math.min(1, dt * (load > 0.5 ? 3.2 : 2));
      blow = Math.max(0, blow - dt * 3);
      if (turbo) {
        const loudness = kind.turbo * mix.engine * duck, f = (1300 + 3000 * spool + (k === 4 ? 900 : 0)) * (1 + 0.008 * Math.sin(t * 5.1) + 0.006 * Math.sin(t * 12.7 + 1) + (Math.random() - 0.5) * 0.012);
        set(turbo[0].o.frequency, f); set(turbo[1].o.frequency, f * 1.006);
        set(turbo[0].g.gain, loudness * (0.008 * spool ** 2 + 0.01 * blow * (0.6 + 0.4 * Math.sin(t * 160)))); set(turbo[1].g.gain, loudness * 0.0045 * spool ** 2);
      }
      // battery: the motor sings while it pushes, and lower while it brakes the car
      if (charge) {
        const push = a.lane || grid ? 0 : a.boost ? 1 : a.pedal < -0.15 && v > 20 ? 0.7 * -a.pedal : 0, hum = 900 + 1500 * u;
        set(charge[0].o.frequency, hum, 0.03); set(charge[1].o.frequency, hum * 2.01, 0.03);
        set(charge[0].g.gain, push * 0.017 * mix.engine * duck, 0.08); set(charge[1].g.gain, push * 0.007 * mix.engine * duck, 0.08);
      }
      set(gears.o.frequency, 120 + v * (k ? 19 : 34), 0.03); set(gears.g.gain, mix.gears * (k ? 0.016 : 0.01) * clamp(v / 40) * (0.5 + 0.5 * load));

      // ---- air, tyres, ground
      let ahead: Runner | null = null, gap = 1e9, wash = 0;
      for (const r of h.field) {
        if (r === a || r.done || r.parked) continue;
        const d = between(r.s, a.s);
        if (d > 0 && d < gap) { gap = d; ahead = r; }
        if (d > 1 && d < (k ? 48 : 16) && Math.abs(r.t - a.t) < 1.9) wash = Math.max(wash, 1 - d / (k ? 48 : 16));
      }
      const fast = clamp(v / 88), B = beds;
      run('wind', mix.wind * (k ? 1.25 : 2) * fast ** 1.7 * (1 - 0.3 * wash + 0.35 * wash * Math.sin(t * 23) * Math.sin(t * 7.3)), 0.8 + 0.8 * fast, 0.08);
      if (B.wind) { set(B.wind.f.frequency, (view === 2 ? 700 : 1100) + 3800 * fast); }
      const dry = !h.wet && (h.surface === 'road' || h.surface === 'kerb'), slide = clamp((h.slide - 0.12) / 0.75), locked = a.pedal < -0.6 && v > 6 ? slide : 0, muffle = view === 2 ? 0.6 : 1;
      run('squeal', dry ? (0.5 * locked + 0.22 * slide * slide) * clamp(v / 12) * muffle : 0, 0.92 + 0.2 * fast + 0.12 * slide, 0.04);
      run('scrub', dry ? 0.75 * slide * clamp(v / 14) * muffle : 0, 0.85 + 0.35 * fast);
      const off = h.surface === 'gravel' ? 1 : h.surface === 'grass' ? 0.5 : 0;
      run('gravel', off * clamp(v / 18) * 1.1, 0.75 + 0.5 * clamp(v / 50), 0.04);
      if (B.gravel && off) { set(B.gravel.f.frequency, h.surface === 'grass' ? 750 : 9000); }
      run('kerb', h.surface === 'kerb' ? 0.62 * clamp(v / 14) : 0, clamp(v / 30, 0.25, 2.6), 0.02);
      if (was.surface === 'road' && h.surface !== 'road' && v > 12 && !jumped) play('tyres', { gain: 0.12, rate: 1.7, tone: 380 });
      if (h.wet) {
        run('rain', view === 2 ? 0.1 : 0.2);
        run('roof', view >= 2 ? 0.35 : 0);
        run('spray', 0.2 * clamp(v / 45) + 0.3 * wash * clamp(v / 30), 0.8 + 0.5 * fast, 0.1);
      }

      // ---- people and the television helicopter
      let near = 0;
      for (const p of stands) near = Math.max(near, p.size * Math.exp(-((between(a.s, p.s) / p.reach) ** 2)));
      joy = Math.max(0, joy - dt * 0.4);
      const busy = h.racing ? 1 : 0.35, hush = grid ? 1 : 1 - 0.55 * fast;
      run('crowd', busy * mix.crowd * hush * 0.4 * near, 1, 0.25);
      run('cheer', busy * mix.crowd * (0.3 * near * joy + (grid ? 0.12 * near : 0)), 1, 0.3);
      run('heli', mix.heli * 0.12 * clamp(0.5 + 0.7 * Math.sin(h.clock * 0.11 + 1.2)) * (1 - 0.4 * fast), 1, 0.5);

      // ---- the cars around you
      const close = h.field.filter((r) => r !== a && !r.done && !r.parked).map((r) => ({ r, d: between(r.s, a.s) })).filter((q) => Math.abs(q.d) < (k ? 130 : 70)).sort((p, q) => Math.abs(p.d) - Math.abs(q.d)).slice(0, rivals.length);
      for (const c of rivals) {
        const now = close.find((q) => q.r.id === c.id);
        if (now) c.run = now.r;
        else if (c.run) { c.run = null; c.id = -1; c.free = t + 0.12; c.m.out.gain.setTargetAtTime(0, t, 0.025); }
      }
      for (const q of close) if (!rivals.some((c) => c.id === q.r.id)) {
        const c = rivals.find((x) => !x.run && t >= x.free);
        if (c) { c.run = q.r; c.id = q.r.id; c.box = boxOf(q.r); c.d = q.d; }
      }
      for (const c of rivals) {
        const r = c.run;
        if (!r) continue;
        const d = between(r.s, a.s), side = r.t - a.t, far = Math.hypot(d, side), pedal = clamp(r.pedal), rev = grid && r.v < 1;
        c.box.update(r.v, rev ? 0.5 : pedal, dt);
        const doppler = 1 + ((a.v - r.v) * d) / Math.max(4, far) / 343, near = 1 / (1 + 1.15 * Math.max(0, far / (k ? 5 : 3) - 1)), spin = rev ? 0.42 + 0.14 * Math.sin(h.clock * 5.5 + r.id * 2.1) : r.lane === 2 ? 0.27 : c.box.rpm * (r.lane ? 0.62 : 1);
        c.m.set(spin * doppler * (1 + ((r.id * 7) % 5 - 2) * 0.004), 1, near * mix.others * duck * 0.8 * (0.4 + 0.6 * pedal) * (0.5 + 0.5 * spin) * (c.box.shift > 0 ? 0.3 : 1), 0.03);
        set(c.far.frequency, (view === 2 ? 2600 : 6200) * (0.45 + 0.55 * pedal) * (d < -2 ? 0.75 : 1) / (1 + far / 70));
        c.pan.pan.setTargetAtTime(clamp((side / Math.max(2.5, far)) * 0.85, -0.85, 0.85), t, 0.04);
        // the rush of air as two cars go past each other
        if (Math.sign(d) !== Math.sign(c.d) && Math.abs(d) < 8 && Math.abs(c.d) < 8 && Math.abs(side) < 7 && !jumped && t > blows && v > 15) { blows = t + 0.5; play('spray', { gain: 0.1 + 0.25 * clamp(Math.abs(a.v - r.v) / 12), rate: 0.6, pan: Math.sign(side) * 0.7, tone: 1500 }); if (h.racing && c.d > 0) joy = 1; }
        c.d = d;
      }

      // ---- pit stop: jacks, then four guns off and on
      if (a.lane !== was.lane && !jumped && h.racing) {
        if (a.lane === 2) {
          play('jack', { gain: 0.45, rate: 0.9, at: 0.1 }); say('service');
          for (const at of [0.3, Math.max(1.2, a.hold - 0.95)]) for (let i = 0; i < 4; i++) play('gun', { gain: 0.3, rate: 0.95 + 0.14 * Math.random(), pan: [-0.8, 0.8, -0.55, 0.55][i], at: at + 0.12 * Math.random() });
          play('jack', { gain: 0.4, rate: 0.7, at: Math.max(1.6, a.hold - 0.12) });
        }
        if (was.lane === 2) say('exit');
      }
      if ((h.wantWing && h.wingReady) !== was.wing && k > 1 && !grid) play('hit1', { gain: 0.05 + 0.05 * mix.gears, rate: 2.6, tone: 2400 });

      // ---- team radio
      if (h.racing && k && !jumped) {
        const lap = Math.floor(a.s / L);
        if (!started) { started = true; if (h.clock < -4) say('grid'); }
        if (was.clock < 0 && h.clock >= 0) say('green');
        if (h.vsc > was.vsc + 1) say('yellow', true, 20);
        if (was.vsc > 0 && h.vsc <= 0) say('clear');
        if (lap > was.lap && a.s >= h.target - L && a.s < h.target && h.target > L * 1.5) say('last', true, 1e3);
        if (a.box !== was.box) was.boxAt = h.clock;
        if (a.box >= 0 && was.boxAt && h.clock - was.boxAt > 1.1) { was.boxAt = 0; say(['soft', 'hard', 'wet', 'medium', ''][a.box], true, 20); }
        if (h.clock > 25 && !a.lane && !h.vsc) {
          if (ahead && gap < v * 0.95 && gap > 14) say(wash > 0.5 && fast > 0.7 ? 'tow' : 'ahead', false, 75);
          else if (rivals.some((c) => c.run && c.d < -4 && c.d > -v * 0.5)) say('behind', false, 75);
        }
        was.lap = lap;
      }
      hurt = Math.max(hurt * Math.max(0, 1 - dt * 6), jumped ? 0 : clamp((was.v - v) / 14) * Number(was.v - v > dt * 60) + clamp((h.damage - was.damage) / 25));
      Object.assign(was, { gear: boxes.gear, gas, clock: h.clock, v, damage: h.damage, lane: a.lane, vsc: h.vsc, box: a.box, wing: h.wantWing && h.wingReady, surface: h.surface });
    },
    beep(freq: number, long = 0.12, level = 0.12) {
      if (api.mute) return;
      const t = ctx.currentTime, g = node(0, master);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * 1.5, t + 0.004); g.gain.setTargetAtTime(0, t + long, 0.025);
      for (const [m, a] of [[1, 1], [2, 0.22], [3, 0.08]]) { const o = ctx.createOscillator(); o.frequency.value = freq * m; o.connect(node(a, g)); o.start(t); o.stop(t + long + 0.25); }
    },
    thump(power: number) {
      const s = clamp(Math.max(hurt, 0.12) * (power / 6)), hit = (['hit0', 'hit1', 'hit2'] as const)[Math.floor(Math.random() * 3)];
      play(hit, { gain: 0.35 + 0.6 * s, rate: (k ? 0.85 : 1.15) + 0.2 * Math.random(), tone: 1800 + 6000 * s });
      shock = Math.max(shock, s);
      if (s > 0.35) play(h.surface === 'road' || h.surface === 'kerb' ? 'crash' : 'tyres', { gain: 0.5 + 0.9 * s, rate: k ? 0.95 : 1.2 });
      else play('scrape', { gain: 0.25, rate: 1.1 });
    },
    stop() {
      if (closed) return;
      closed = true;
      clearTimeout(asleep);
      for (const e of ['pointerdown', 'keydown', 'touchend']) window.removeEventListener(e, wake);
      document.removeEventListener('visibilitychange', seen);
      const won = h.racing && h.you.done && !h.you.dnf && !api.mute && live?.state === 'running', t = ctx.currentTime;
      gate.gain.cancelScheduledValues(t); gate.gain.setTargetAtTime(0, t, 0.05);
      for (const c of rivals) c.m.out.gain.setTargetAtTime(0, t, 0.05);
      for (const o of [...turbo ?? [], ...charge ?? [], gears]) set(o.g.gain, 0);
      for (const name of Object.keys(beds) as (keyof typeof beds)[]) run(name, won && (name === 'cheer' || name === 'crowd') ? 0.35 : 0, 1, won ? 0.15 : 0.04);
      if (won) { say('finish'); master.gain.setTargetAtTime(0, t + 2.6, 0.45); } else set(master.gain, 0, 0.05);
      window.setTimeout(() => { engine?.stop(); for (const c of rivals) c.m.stop(); void live?.close(); }, won ? 4800 : 350);
    },
  };
  let hurt = 0;
  return api;
}
