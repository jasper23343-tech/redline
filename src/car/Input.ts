import type { DriverInput } from '../core/types';

export type CarAction = 'pause' | 'camera' | 'reset' | 'hud' | 'lights' | 'door';

const THROTTLE = ['KeyW', 'ArrowUp'];
const BRAKE = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const ACTIONS: Record<string, CarAction> = { KeyF: 'door', KeyC: 'camera', KeyR: 'reset', KeyH: 'hud', KeyL: 'lights' };
const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

/** full-travel times (s) of the keyboard ramps: [press, release] (exported for the headless tests) */
export const RAMP = {
  throttle: [0.16, 0.09],
  brake: [0.1, 0.07],
  steer: [0.34, 0.16],
} as const;

function isTyping(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  if (!el || !el.tagName) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

/**
 * Keyboard driver. Keys become ramped analogue values (the car adds its own speed-sensitive
 * steering filter on top when the steering assist is on). Escape always reports 'pause',
 * even while disabled; every other action and control is ignored while disabled.
 */
export class KeyboardInput {
  enabled = true;
  private readonly held = new Set<string>();
  private steerOrder: Array<-1 | 1> = [];
  private upEdge = false;
  private downEdge = false;
  private readonly listeners: Array<(a: CarAction) => void> = [];
  private readonly out: DriverInput = {
    throttle: 0, brake: 0, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false,
  };
  private readonly target: Window;

  constructor(target: Window = window) {
    this.target = target;
    target.addEventListener('keydown', this.onDown);
    target.addEventListener('keyup', this.onUp);
    target.addEventListener('blur', this.releaseAll);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  /** register an action listener; returns an unsubscribe function */
  onAction(cb: (a: CarAction) => void): () => void {
    this.listeners.push(cb);
    return () => {
      const i = this.listeners.indexOf(cb);
      if (i >= 0) this.listeners.splice(i, 1);
    };
  }

  /** ramped controls for this frame; shift flags are true for exactly one poll after the key press */
  poll(dt: number): DriverInput {
    const o = this.out;
    const on = (keys: readonly string[]) => this.enabled && keys.some((k) => this.held.has(k));
    const ramp = (cur: number, tgt: number, [up, down]: readonly [number, number]) =>
      tgt > cur ? Math.min(tgt, cur + dt / up) : Math.max(tgt, cur - dt / down);

    o.throttle = ramp(o.throttle, on(THROTTLE) ? 1 : 0, RAMP.throttle);
    o.brake = ramp(o.brake, on(BRAKE) ? 1 : 0, RAMP.brake);

    const dir = this.enabled && this.steerOrder.length ? this.steerOrder[this.steerOrder.length - 1] : 0;
    // moving toward the centre (or across it) uses the faster release rate
    const back = dir === 0 || (o.steer !== 0 && Math.sign(o.steer) !== dir);
    const st = back ? RAMP.steer[1] : RAMP.steer[0];
    o.steer = dir > o.steer ? Math.min(dir, o.steer + dt / st) : Math.max(dir, o.steer - dt / st);

    o.shiftUp = this.enabled && this.upEdge;
    o.shiftDown = this.enabled && this.downEdge;
    this.upEdge = this.downEdge = false;
    o.lookBack = on(['KeyB']);
    o.lookLeft = on(['KeyZ']);
    o.lookRight = on(['KeyX']);
    return o;
  }

  dispose() {
    this.target.removeEventListener('keydown', this.onDown);
    this.target.removeEventListener('keyup', this.onUp);
    this.target.removeEventListener('blur', this.releaseAll);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.listeners.length = 0;
  }

  private emit(a: CarAction) {
    for (const cb of this.listeners.slice()) cb(a);
  }

  private readonly onDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape') {
      if (!e.repeat) this.emit('pause');
      return;
    }
    if (isTyping(e)) return;
    if (PREVENT.has(e.code)) e.preventDefault();
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    this.held.add(e.code);
    if (LEFT.includes(e.code)) this.pushSteer(-1);
    else if (RIGHT.includes(e.code)) this.pushSteer(1);
    if (!this.enabled) return;
    if (e.code === 'KeyE') this.upEdge = true;
    else if (e.code === 'KeyQ') this.downEdge = true;
    const a = ACTIONS[e.code];
    if (a) this.emit(a);
  };

  private readonly onUp = (e: KeyboardEvent) => {
    if (PREVENT.has(e.code)) e.preventDefault();
    this.held.delete(e.code);
    if (LEFT.includes(e.code) && !LEFT.some((k) => this.held.has(k))) this.dropSteer(-1);
    if (RIGHT.includes(e.code) && !RIGHT.some((k) => this.held.has(k))) this.dropSteer(1);
  };

  /** the most recently pressed steering direction wins while both are held */
  private pushSteer(d: -1 | 1) {
    this.dropSteer(d);
    this.steerOrder.push(d);
  }

  private dropSteer(d: -1 | 1) {
    this.steerOrder = this.steerOrder.filter((x) => x !== d);
  }

  down(code: string) { return this.enabled && this.held.has(code); }

  readonly releaseAll = () => {
    this.out.throttle = this.out.brake = this.out.steer = 0;
    this.held.clear();
    this.steerOrder = [];
    this.upEdge = this.downEdge = false;
  };

  private readonly onVisibility = () => {
    if (document.hidden) this.releaseAll();
  };
}
