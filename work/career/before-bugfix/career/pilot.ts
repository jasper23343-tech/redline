import { limit, wrap } from './road';
import type { Controls, Heat } from './sim';

/**
 * Drives the player's car through the ordinary controls. Used by the tests and by ?bot=1.
 * `keys` limits it to what a keyboard can do; `nerve` scales the speed it dares to carry.
 */
export function pilot(h: Heat, nerve = 0.97, keys = false): Controls {
  const a = h.you, rd = h.road, v = a.v, car = h.car;
  const ahead = a.s + 1.5 + v * (keys ? 0.2 : 0.13);
  let lane = rd.sample(rd.line, a.s);
  // go round whoever is in the way
  for (const b of h.field) {
    if (b === a || b.done || b.lane) continue;
    const d = wrap(b.s - a.s, rd.L);
    if (d < car.length + 2 + v * 0.45 && Math.abs(b.t - lane) < car.width + 0.5 && b.v < v + 1) {
      const side = b.t > 0 ? -1 : 1;
      lane = Math.max(-rd.w + 1.2, Math.min(rd.w - 1.2, b.t + side * (car.width + 0.7)));
    }
  }
  // and leave a car's width to anyone alongside
  for (const b of h.field) {
    if (b === a || b.done || b.lane) continue;
    const d = wrap(b.s - a.s + rd.L / 2, rd.L) - rd.L / 2;
    if (Math.abs(d) > car.length + 1) continue;
    const side = b.t >= a.t ? 1 : -1, keep = b.t - side * (car.width + 0.6);
    lane = side > 0 ? Math.min(lane, keep) : Math.max(lane, keep);
  }
  lane = Math.max(-rd.w + 0.8, Math.min(rd.w - 0.8, lane));
  const slope = (rd.sample(rd.line, a.s + 3) - rd.sample(rd.line, a.s - 1)) / 4;
  const k = rd.sample(rd.lineCurve, ahead);
  const across = slope * v + Math.max(-3, Math.min(3, (lane - a.t) * (rd.kart ? 2 : 1.5)));
  const want = k * v * v + (across / Math.max(6, v) - h.heading) * v * (rd.kart ? 4.6 : 3.8) - (h.yawRate - k * v) * v * 0.1;
  const cap = limit(car.lat, v) * h.grip * (h.wet ? 0.74 : 1);
  let steer = Math.max(-1, Math.min(1, (want / cap) * 0.92));
  if (keys) steer = Math.abs(steer) < 0.12 ? 0 : Math.abs(steer - h.steer) < 0.1 ? h.steer : Math.sign(steer - h.steer) === Math.sign(steer) ? Math.sign(steer) : 0;
  let ref = h.recommended(a.s + v * 0.07) * nerve;
  for (const b of h.field) {
    if (b === a || b.done || b.lane) continue;
    const d = wrap(b.s - a.s, rd.L) - car.length;
    if (d < 40 && Math.abs(b.t - a.t) < car.width + 0.1) ref = Math.min(ref, Math.sqrt(b.v * b.v + 2 * 7 * Math.max(0, d - 0.6 - v * 0.03)));
  }
  if (h.vsc > 0) ref = Math.min(ref, h.plan.ideal[rd.index(a.s)] * 0.6);
  return { gas: v < ref ? 1 : 0, stop: v > ref * 1.012 ? Math.min(1, keys ? 1 : (v - ref) / (ref * 0.04)) : 0, steer, boost: h.wingReady && a.soc > 0.25, wing: true };
}
