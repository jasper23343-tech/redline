import * as THREE from 'three';
import { hazeUniforms, installAtmosphere } from './Atmosphere';
import { type HdriInfo, sampleHdri } from './Hdri';
import { SkyDome } from './Sky';
import { SkyModel, sunDirection } from './SkyModel';
import { gfxState } from './state';

/** Look constants (scene-referred, linear). */
const LOOK = {
  sunIntensity: 7.4,         // multiplies the sun's atmospheric transmittance
  hemiIntensity: 0.32,       // fill on top of the PMREM environment
  envIntensity: 1.0,
  hazeWarmth: 0.42,          // pulls the horizon haze toward the sun's color (golden Eifel haze)
  hazeTowardMax: 1.4,        // cap of the toward-sun haze relative to the side haze (keeps backlit forest readable)
  fogDensity: 0.00041,       // extinction per meter at fogRefHeight (warm aerial perspective)
  fogRefHeight: 430,
  fogFalloff: 1 / 750,
  exposure: 1.05,
  exposureAdapt: 0.45,       // 0 = fixed exposure, 1 = full auto exposure across the day
  cloudCover: 0.34,
  hdriHours: [14.5, 20.2],   // the photographed evening sky is used inside this window, else the analytic one
  hdriGain: 1.0,             // photographed sky radiance relative to the analytic sky's mean
};

const DEG = Math.PI / 180;

export class SunLighting {
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly sky: SkyDome;
  readonly fog: THREE.FogExp2;
  /** world unit vector toward the sun (shared with materials that need it) */
  readonly sunDirW = new THREE.Vector3(0, 1, 0);
  /** sun color * intensity (linear), shared with the foliage translucency */
  readonly sunLight = new THREE.Vector3(1, 1, 1);
  private readonly model = new SkyModel();
  private readonly pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private hour = NaN;
  private shadowRange = 90;
  private refIrradiance = 1;
  private hdri: HdriInfo | null = null;
  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer, noise: THREE.Texture) {
    installAtmosphere();
    this.scene = scene;
    this.renderer = renderer;
    this.pmrem = new THREE.PMREMGenerator(renderer);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.name = 'sun';
    this.sun.castShadow = true;
    const sh = this.sun.shadow;
    sh.bias = -0.00035;
    sh.normalBias = 0.05;
    sh.radius = 2.2;
    sh.camera.near = 1;
    sh.camera.far = 1500;
    scene.add(this.sun, this.sun.target);

    this.hemi = new THREE.HemisphereLight(0x9fb4d0, 0x3a4024, LOOK.hemiIntensity);
    this.hemi.name = 'sky-fill';
    scene.add(this.hemi);

    this.fog = new THREE.FogExp2(0xb9c3c8, LOOK.fogDensity);
    scene.fog = this.fog;
    hazeUniforms.fogParams.x = LOOK.fogFalloff;
    hazeUniforms.fogParams.y = LOOK.fogRefHeight;
    hazeUniforms.fogParams.z = 7.0; // narrow sun lobe in the haze

    this.sky = new SkyDome(noise);
    this.sky.setCloudCover(LOOK.cloudCover);
    scene.add(this.sky.mesh);
    scene.environmentIntensity = LOOK.envIntensity;

    // reference irradiance (default golden hour) for the auto exposure
    this.refIrradiance = this.irradianceAt(17.5);
  }

  /** use a photographed sky (visible + IBL + haze colors) for evening hours; null = analytic sky only */
  setHdri(h: HdriInfo | null) {
    this.hdri = h;
    const hour = this.hour;
    this.hour = NaN;
    if (!Number.isNaN(hour)) this.setTime(hour);
  }

  /** sun + sky irradiance on flat ground (luminance) for a time of day; drives the exposure */
  private irradianceAt(hour: number): number {
    const m = new SkyModel();
    const d = sunDirection(hour);
    m.setSun(d);
    const fex = m.extinction(d, new THREE.Vector3());
    const sunLum = LOOK.sunIntensity * (0.2126 * fex.x + 0.7152 * fex.y + 0.0722 * fex.z) * Math.max(0, d.y);
    const z = m.radiance(new THREE.Vector3(0, 1, 0), new THREE.Vector3());
    const hz = m.radiance(new THREE.Vector3(1, 0.06, 0).normalize(), new THREE.Vector3());
    const skyLum = Math.PI * (0.5 * lum(z) + 0.5 * lum(hz));
    return Math.max(1e-3, sunLum + skyLum);
  }

  setTime(hour: number) {
    hour = THREE.MathUtils.clamp(hour, 4, 21);
    if (hour === this.hour) return;
    this.hour = hour;
    const m = this.model;
    sunDirection(hour, this.sunDirW);
    m.setSun(this.sunDirW);

    // sun: atmospheric transmittance along the sun ray
    const fex = m.extinction(this.sunDirW, new THREE.Vector3());
    const peak = Math.max(fex.x, fex.y, fex.z, 1e-4);
    const horizonFade = THREE.MathUtils.smoothstep(this.sunDirW.y, -0.02, 0.05);
    const intensity = LOOK.sunIntensity * peak * horizonFade;
    const sunColor = new THREE.Color(fex.x / peak, fex.y / peak, fex.z / peak);
    this.sun.color.copy(sunColor);
    this.sun.intensity = intensity;
    this.sunLight.set(sunColor.r * intensity, sunColor.g * intensity, sunColor.b * intensity);

    // sky radiance source: the photographed sky (rotated so its sun sits at the light's azimuth,
    // scaled to the analytic sky's mean so exposure stays continuous) or the analytic model
    const h = this.hdri;
    const useHdri = !!h && hour >= LOOK.hdriHours[0] && hour <= LOOK.hdriHours[1];
    let rot = 0, scale = 1;
    if (useHdri && h) {
      rot = h.sunAzimuth - Math.atan2(this.sunDirW.z, this.sunDirW.x);
      scale = LOOK.hdriGain * meanSkyLum(m) / h.meanLum;
    }
    const rad = (d: THREE.Vector3) => (useHdri && h ? sampleHdri(h, d, rot, d).multiplyScalar(scale) : m.radiance(d, d));
    this.sky.setHdri(useHdri && h ? h.texture : null, rot, scale);
    this.sky.setCloudCover(useHdri ? 0 : LOOK.cloudCover);

    // horizon haze from the sky, 2 degrees up, away / side / toward the sun
    const sh = new THREE.Vector2(this.sunDirW.x, this.sunDirW.z);
    if (sh.lengthSq() < 1e-6) sh.set(1, 0);
    sh.normalize();
    const el = 2 * DEG, ce = Math.cos(el), se = Math.sin(el);
    const away = rad(new THREE.Vector3(-sh.x * ce, se, -sh.y * ce));
    const side = rad(new THREE.Vector3(-sh.y * ce, se, sh.x * ce));
    const toward = rad(new THREE.Vector3(sh.x * ce, se, sh.y * ce));
    const warm = (v: THREE.Vector3) => {
      const l = lum(v);
      const tl = 0.2126 * sunColor.r + 0.7152 * sunColor.g + 0.0722 * sunColor.b;
      return v.lerp(new THREE.Vector3(sunColor.r, sunColor.g, sunColor.b).multiplyScalar(l / Math.max(tl, 1e-4)), LOOK.hazeWarmth);
    };
    warm(away); warm(side); warm(toward);
    const tMax = lum(side) * LOOK.hazeTowardMax;
    if (lum(toward) > tMax) toward.multiplyScalar(tMax / lum(toward));
    const hazeSide = new THREE.Color(side.x, side.y, side.z);
    this.fog.color.copy(hazeSide);
    hazeUniforms.fogAway.x = away.x - side.x; hazeUniforms.fogAway.y = away.y - side.y; hazeUniforms.fogAway.z = away.z - side.z;
    hazeUniforms.fogToward.x = toward.x - side.x; hazeUniforms.fogToward.y = toward.y - side.y; hazeUniforms.fogToward.z = toward.z - side.z;
    gfxState.sunDir.copy(this.sunDirW);
    gfxState.sunColor.copy(sunColor);
    hazeUniforms.fogSunDir.x = this.sunDirW.x; hazeUniforms.fogSunDir.y = this.sunDirW.y; hazeUniforms.fogSunDir.z = this.sunDirW.z;

    // hemisphere fill: sky above, sunlit-meadow bounce below
    const zenith = rad(new THREE.Vector3(0, 1, 0));
    const skyAvg = zenith.clone().multiplyScalar(0.45).add(side.clone().multiplyScalar(0.55));
    const sl = Math.max(lum(skyAvg), 1e-4);
    this.hemi.color.setRGB(skyAvg.x / sl, skyAvg.y / sl, skyAvg.z / sl);
    const groundIrr = intensity * Math.max(0, this.sunDirW.y) + Math.PI * sl;
    const ground = new THREE.Color(0.11, 0.15, 0.05).multiplyScalar(groundIrr / Math.PI);
    const gl = Math.max(0.2126 * ground.r + 0.7152 * ground.g + 0.0722 * ground.b, 1e-4);
    this.hemi.groundColor.setRGB(ground.r / gl * 0.6, ground.g / gl * 0.6, ground.b / gl * 0.6);
    this.hemi.intensity = LOOK.hemiIntensity * Math.min(sl, 1.5);

    this.sky.setSun(m, sunColor, intensity, hazeSide, zenith, ground);

    // exposure follows the light partially, so dusk still reads darker
    const irr = this.irradianceAt(hour);
    gfxState.exposure = LOOK.exposure * Math.pow(this.refIrradiance / irr, LOOK.exposureAdapt);
    gfxState.exposure = THREE.MathUtils.clamp(gfxState.exposure, 0.7, 1.6);

    // image-based lighting from this sky
    const rt = this.sky.capture(this.pmrem);
    this.scene.environment = rt.texture;
    this.envRT?.dispose();
    this.envRT = rt;
  }

  setShadows(enabled: boolean, mapSize: number, range: number) {
    this.sun.castShadow = enabled;
    this.shadowRange = range;
    const sh = this.sun.shadow;
    if (sh.mapSize.x !== mapSize) {
      sh.mapSize.set(mapSize, mapSize);
      if (sh.map) { sh.map.dispose(); sh.map = null as unknown as THREE.WebGLRenderTarget; }
    }
    const cam = sh.camera;
    cam.left = -range; cam.right = range; cam.top = range; cam.bottom = -range;
    cam.updateProjectionMatrix();
    // keep the normal offset about one texel
    sh.normalBias = Math.max(0.03, (2 * range / mapSize) * 0.6);
  }

  update(dt: number, camera: THREE.PerspectiveCamera, focus: THREE.Vector3) {
    this.sky.update(dt, camera);

    // shadow box follows the focus, biased ahead of the view, snapped to whole texels
    const r = this.shadowRange;
    camera.getWorldDirection(_fwd);
    _fwd.y = 0;
    if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, -1);
    _fwd.normalize();
    _center.copy(focus).addScaledVector(_fwd, r * 0.45);
    _z.copy(this.sunDirW);
    if (_z.y > 0.999) _z.set(0.01, 1, 0).normalize();
    _x.crossVectors(_up, _z).normalize();
    _y.crossVectors(_z, _x);
    const texel = (2 * r) / this.sun.shadow.mapSize.x;
    const a = _center.dot(_x), b = _center.dot(_y);
    _center.addScaledVector(_x, Math.round(a / texel) * texel - a);
    _center.addScaledVector(_y, Math.round(b / texel) * texel - b);
    this.sun.target.position.copy(_center);
    this.sun.position.copy(_center).addScaledVector(_z, 650);
    this.sun.target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }
}

/** solid-angle mean luminance of the analytic sky's upper hemisphere */
function meanSkyLum(m: SkyModel): number {
  const d = new THREE.Vector3(), r = new THREE.Vector3();
  let sum = 0, n = 0;
  for (let i = 0; i < 8; i++) {
    const y = (i + 0.5) / 8, ce = Math.sqrt(1 - y * y);
    for (let j = 0; j < 16; j++) {
      const a = (j / 16) * Math.PI * 2;
      d.set(Math.cos(a) * ce, y, Math.sin(a) * ce);
      sum += lum(m.radiance(d, r)); n++;
    }
  }
  return Math.max(1e-4, sum / n);
}

function lum(v: THREE.Vector3) { return 0.2126 * v.x + 0.7152 * v.y + 0.0722 * v.z; }

const _fwd = new THREE.Vector3(), _center = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
