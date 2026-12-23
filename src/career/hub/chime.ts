import { loadSettings } from '../../core/settings';
import { clips } from '../race/sound/bank';
import { ui } from '../race/sound/clips';

type Name = keyof typeof ui;
const sounds: Record<string, Name> = { back: 'back', return: 'back', skip: 'back', sign: 'good', build: 'good', research: 'good', run: 'good', erase: 'no' };
let ctx: AudioContext | undefined, bank: Promise<Record<Name, AudioBuffer>> | undefined;

/** Plays one menu sound. The browser allows sound after the first click or key press, so nothing is created before that. */
export function chime(name: Name, level = 1) {
  const volume = loadSettings().volume;
  if (!volume || document.hidden || !navigator.userActivation?.hasBeenActive) return;
  try { ctx ??= new AudioContext(); } catch { return; }
  const c = ctx, asked = performance.now();
  void c.resume();
  bank ??= clips(c, 'ui', ui);
  bank.then((b) => {
    if (performance.now() - asked > 400) return;
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = b[name]; g.gain.value = volume * level;
    src.connect(g).connect(c.destination); src.start();
  }, () => { bank = undefined; });
}

/** Menu sounds for everything with a data-do code under `root`. */
export function chimes(root: HTMLElement, signal: AbortSignal) {
  let over: Element | null = null, at = 0;
  const target = (e: Event) => (e.target as Element).closest?.<HTMLElement>('[data-do]') ?? null;
  const move = (e: Event) => {
    const el = target(e), now = performance.now();
    if (el === over) return;
    over = el;
    if (el && now - at > 45) { at = now; chime('move', 0.6); }
  };
  root.addEventListener('pointerover', move, { signal });
  root.addEventListener('focusin', move, { signal });
  root.addEventListener('click', (e) => {
    const el = target(e);
    if (!el) return;
    at = performance.now();
    chime(el.matches(':disabled,[aria-disabled=true]') ? 'no' : sounds[el.dataset.do!.split(':')[0]] ?? 'pick');
  }, { signal, capture: true });
  signal.addEventListener('abort', () => { void ctx?.suspend(); }, { once: true });
}
