/** Road speed at the redline of each gear, m/s. Karts are direct drive. */
const top: number[][] = [
  [37],
  [21, 30, 39, 48, 57, 68],
  [24, 34, 45, 56, 68, 82],
  [25, 35, 45, 55, 66, 78, 91],
  [22, 32, 42, 52, 62, 72, 83, 98],
];
export const redline = [15000, 7000, 8000, 8750, 13000];
const idle = [2600, 1800, 2600, 3000, 4200];
export class Gearbox {
  gear = 1;
  rpm = 0;
  shift = 0;
  constructor(private k: number) {}
  get count() { return top[this.k].length; }
  update(v: number, gas: number, dt: number) {
    const t = top[this.k];
    this.shift = Math.max(0, this.shift - dt);
    if (this.gear < t.length && v > t[this.gear - 1] * (gas > 0.4 ? 0.985 : 0.9)) { this.gear++; this.shift = 0.05; }
    else if (this.gear > 1 && v < t[this.gear - 2] * (gas > 0.4 ? 0.8 : 0.72)) { this.gear--; this.shift = 0.07; }
    const clutch = this.gear === 1 ? Math.max(0, 1 - v / (t[0] * 0.45)) : 0;
    const want = Math.min(1.01, v / t[this.gear - 1]) * (1 - clutch) + clutch * (0.24 + 0.4 * gas);
    this.rpm += (Math.max(idle[this.k] / redline[this.k], want) - this.rpm) * Math.min(1, dt * 22);
  }
}
