import * as THREE from 'three';

/*
 * CPU twin of the sky shader (Preetham/Shirley analytic daylight as used by three's Sky, MIT), so
 * fog colors, sun color, ambient and exposure are derived from exactly what the sky draws.
 */

const DEG = Math.PI / 180;
export const LATITUDE = 50.36;   // Nürburg
const DECLINATION = 23.44;       // midsummer

/** Unit vector toward the sun (x east, y up, z south) for local solar time `hour`, midsummer at the Nürburgring. */
export function sunDirection(hour: number, out = new THREE.Vector3()): THREE.Vector3 {
  const lat = LATITUDE * DEG, dec = DECLINATION * DEG, H = (hour - 12) * 15 * DEG;
  const east = -Math.cos(dec) * Math.sin(H);
  const north = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(H) * Math.sin(lat);
  const up = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(H) * Math.cos(lat);
  return out.set(east, up, -north).normalize();
}

export const SKY_PARAMS = {
  turbidity: 3.4,
  rayleigh: 1.55,
  mieCoefficient: 0.0058,
  mieDirectionalG: 0.8,
  /** scene-referred scale applied to the Preetham radiance (keeps sky and sunlit ground in balance) */
  skyScale: 0.36,
};

const TOTAL_RAYLEIGH = [5.804542996261093e-6, 1.3562911419845635e-5, 3.0265902468824876e-5];
const MIE_CONST = [1.8399918514433978e14, 2.7798023919660528e14, 4.0790479543861094e14];
const CUTOFF = 1.6110731556870734, STEEPNESS = 1.5, EE = 1000;

export class SkyModel {
  readonly sunDir = new THREE.Vector3(0, 1, 0);
  sunE = 0;
  readonly betaR = new THREE.Vector3();
  readonly betaM = new THREE.Vector3();

  setSun(dir: THREE.Vector3) {
    this.sunDir.copy(dir).normalize();
    const zc = THREE.MathUtils.clamp(this.sunDir.y, -1, 1);
    this.sunE = EE * Math.max(0, 1 - Math.exp(-((CUTOFF - Math.acos(zc)) / STEEPNESS)));
    const p = SKY_PARAMS;
    this.betaR.set(TOTAL_RAYLEIGH[0], TOTAL_RAYLEIGH[1], TOTAL_RAYLEIGH[2]).multiplyScalar(p.rayleigh);
    const c = 0.2 * p.turbidity * 10e-18;
    this.betaM.set(MIE_CONST[0], MIE_CONST[1], MIE_CONST[2]).multiplyScalar(0.434 * c * p.mieCoefficient);
  }

  /** extinction along a view direction (also the sun's transmittance when dir = sunDir) */
  extinction(dir: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
    const za = Math.acos(Math.max(0, dir.y));
    const inv = 1 / (Math.cos(za) + 0.15 * Math.pow(93.885 - za / DEG, -1.253));
    const sR = 8.4e3 * inv, sM = 1.25e3 * inv;
    return out.set(
      Math.exp(-(this.betaR.x * sR + this.betaM.x * sM)),
      Math.exp(-(this.betaR.y * sR + this.betaM.y * sM)),
      Math.exp(-(this.betaR.z * sR + this.betaM.z * sM)),
    );
  }

  /** scene-referred sky radiance (no sun disc), identical to the GLSL `preetham(dir) * uSkyScale` */
  radiance(dir: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
    const d = _d.copy(dir); d.y = Math.max(d.y, 0); d.normalize();
    const Fex = this.extinction(d, _f);
    const cosT = d.dot(this.sunDir);
    const rP = 0.05968310365946075 * (1 + Math.pow(cosT * 0.5 + 0.5, 2));
    const g = SKY_PARAMS.mieDirectionalG, g2 = g * g;
    const mP = 0.07957747154594767 * (1 - g2) / Math.pow(1 - 2 * g * cosT + g2, 1.5);
    const k = THREE.MathUtils.clamp(Math.pow(1 - this.sunDir.y, 5), 0, 1);
    const ch = (bR: number, bM: number, fex: number, add: number) => {
      const ratio = (bR * rP + bM * mP) / (bR + bM);
      let lin = Math.pow(this.sunE * ratio * (1 - fex), 1.5);
      lin *= 1 + (Math.pow(this.sunE * ratio * fex, 0.5) - 1) * k;
      return ((lin + 0.1 * fex) * 0.04 + add) * SKY_PARAMS.skyScale;
    };
    return out.set(
      ch(this.betaR.x, this.betaM.x, Fex.x, 0),
      ch(this.betaR.y, this.betaM.y, Fex.y, 0.0003),
      ch(this.betaR.z, this.betaM.z, Fex.z, 0.00075),
    );
  }
}

const _d = new THREE.Vector3(), _f = new THREE.Vector3();
