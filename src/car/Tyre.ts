import type { CarSpec } from './config';

/**
 * Slick tyre: normalized Pacejka magic formula with combined slip (normalized slip vector).
 *
 * The tyre state is a pair of transient slips carried as carcass deflections (relaxation-length model):
 *   kappa' = ux / sigmaX,   tan(alpha') = uy / sigmaY
 * At speed they converge to the steady slips in a few millisecond; at standstill they integrate the
 * contact-patch displacement, so the tyre behaves as a damped spring and the car holds still on a grade.
 */

/** normalized MF curve: f(1) = 1 is the peak */
export class MFCurve {
  readonly B: number;
  constructor(readonly C: number, readonly E: number) {
    const target = Math.tan(Math.PI / (2 * C));
    let lo = 0, hi = 50;
    for (let i = 0; i < 80; i++) {
      const y = (lo + hi) / 2;
      if (y - E * (y - Math.atan(y)) < target) lo = y; else hi = y;
    }
    this.B = (lo + hi) / 2;
  }
  at(x: number): number {
    const Bx = this.B * x;
    return Math.sin(this.C * Math.atan(Bx - this.E * (Bx - Math.atan(Bx))));
  }
}

export interface TyreForce { fx: number; fy: number; rho: number }

/**
 * Per-axle variation of the base slick: `mu` scales the peak friction, `slipPeak` scales the slip angle
 * of the lateral peak (a wider tyre has a stiffer carcass and peaks earlier).
 */
export interface TyreScale { mu?: number; slipPeak?: number }

export class TyreModel {
  readonly cx: MFCurve;
  readonly cy: MFCurve;
  readonly kappaPeak: number;
  readonly tanAlphaPeak: number;
  readonly sigmaX: number;
  readonly sigmaY: number;
  readonly mu: number;
  readonly loadSens: number;
  readonly fz0: number;

  constructor(spec: CarSpec['tyre'], scale: TyreScale = {}) {
    this.cx = new MFCurve(spec.Cx, spec.Ex);
    this.cy = new MFCurve(spec.Cy, spec.Ey);
    this.kappaPeak = spec.kappaPeak;
    this.tanAlphaPeak = Math.tan((spec.alphaPeakDeg * (scale.slipPeak ?? 1) * Math.PI) / 180);
    this.sigmaX = spec.sigmaX;
    this.sigmaY = spec.sigmaY;
    this.mu = spec.mu * (scale.mu ?? 1);
    this.loadSens = spec.loadSens;
    this.fz0 = spec.fz0;
  }

  /** peak friction coefficient at a given load (load sensitivity), before the surface factor */
  muAt(fz: number): number {
    const k = 1 - this.loadSens * (fz / this.fz0 - 1);
    return this.mu * Math.min(1.15, Math.max(0.72, k));
  }

  /**
   * Forces from the deflection state. fx along the wheel heading, fy toward the wheel's right.
   * `grip` = surface friction factor.
   */
  force(ux: number, uy: number, fz: number, grip: number, out: TyreForce): TyreForce {
    if (fz <= 0) { out.fx = 0; out.fy = 0; out.rho = 0; return out; }
    const sx = ux / (this.sigmaX * this.kappaPeak);
    const sy = uy / (this.sigmaY * this.tanAlphaPeak);
    const rho2 = sx * sx + sy * sy;
    if (rho2 < 1e-14) { out.fx = 0; out.fy = 0; out.rho = 0; return out; }
    const rho = Math.sqrt(rho2);
    const wx = (sx * sx) / rho2;
    const f = this.cx.at(rho) * wx + this.cy.at(rho) * (1 - wx);
    const peak = this.muAt(fz) * grip * fz;
    const k = (peak * f) / rho;
    out.fx = k * sx;
    out.fy = k * sy;
    out.rho = rho;
    return out;
  }

  /** deflection that corresponds to normalized slip 1 (the peak) in each direction */
  get uxPeak() { return this.sigmaX * this.kappaPeak; }
  get uyPeak() { return this.sigmaY * this.tanAlphaPeak; }
}
