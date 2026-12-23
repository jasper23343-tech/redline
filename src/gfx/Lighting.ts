import * as THREE from 'three';
import { hazeUniforms, installAtmosphere } from './Atmosphere';
import { type HdriInfo, sampleHdri } from './Hdri';
import { SkyDome } from './Sky';
import { SkyModel, sunDirection } from './SkyModel';
import { gfxState, lightState } from './state';
import { WEATHER, type WeatherLook } from './Weather';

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
  nightExposure: 2.8,        // the eye's night adaptation cap
  moonIntensity: 0.3,
  nightSky: [0.0042, 0.0068, 0.0135] as const, // moonlit sky radiance at full night
  exposureAdapt: 0.45,       // 0 = fixed exposure, 1 = full auto exposure across the day
  cloudCover: 0.34,
  hdriHours: [14.5, 20.2],   // the photographed evening sky is used inside this window, else the analytic one
  hdriGain: 1.0,             // photographed sky radiance relative to the analytic sky's mean
  lowSunKey: 0.4,            // extra key light when the sun is low: the sky fill stays, so key:fill rises toward 3-4x
  groundWarmth: 0.7,         // how much the sunlit meadow bounce takes the sun's colour (shade stays sky-blue)
};

/** key light gain for a sun this high (y = sin of the elevation): golden hour gets the contrast of a low sun */
function keyBoost(y: number) {
  return 1 + LOOK.lowSunKey * (1 - THREE.MathUtils.smoothstep(y, 0.2, 0.55));
}

const DEG = Math.PI / 180;
const _flashGlow = new THREE.Vector3();

export class SunLighting {
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly sky: SkyDome;
  readonly fog: THREE.FogExp2;
  /** world unit vector toward the sun (shared with materials that need it) */
  readonly sunDirW = new THREE.Vector3(0, 1, 0);
  /** where the key light (and its shadows) comes from: the sun, or the moon once the sun is down */
  readonly keyDirW = new THREE.Vector3(0, 1, 0);
  /** 0 by day .. 1 at full night (sun 11 degrees down) */
  night = 0;
  /** how dark it is for the eye, 0 .. 1: switches the track lamps on (dusk, night, the darkest storms) */
  darkness = 0;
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
  private weather: WeatherLook = WEATHER.clear;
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

    // reference irradiance for the auto exposure (17:30, a little brighter than the golden-hour default)
    this.refIrradiance = this.irradianceAt(17.5);
  }

  /** use a photographed sky (visible + IBL + haze colors) for evening hours; null = analytic sky only */
  setHdri(h: HdriInfo | null) {
    this.hdri = h;
    const hour = this.hour;
    this.hour = NaN;
    if (!Number.isNaN(hour)) this.setTime(hour);
  }

  /** sky, sun, haze and fog for a weather; takes effect at the next setTime (which then always redraws) */
  setWeather(w: WeatherLook) {
    if (w === this.weather) return;
    this.weather = w;
    this.fog.density = LOOK.fogDensity * w.fog;
    this.hour = NaN;
  }

  /** sun + sky irradiance on flat ground (luminance) for a time of day; drives the exposure */
  private irradianceAt(hour: number, w: WeatherLook = WEATHER.clear): number {
    const m = new SkyModel();
    const d = sunDirection(hour);
    m.setSun(d);
    const fex = m.extinction(d, new THREE.Vector3());
    const sunLum = LOOK.sunIntensity * keyBoost(d.y) * (0.2126 * fex.x + 0.7152 * fex.y + 0.0722 * fex.z) * Math.max(0, d.y);
    const z = m.radiance(new THREE.Vector3(0, 1, 0), new THREE.Vector3());
    const hz = m.radiance(new THREE.Vector3(1, 0.06, 0).normalize(), new THREE.Vector3());
    const skyLum = Math.PI * (0.5 * lum(z) + 0.5 * lum(hz)) * (1 - w.overcast + w.overcast * w.deck);
    return Math.max(1e-3, sunLum * w.sun + skyLum);
  }

  setTime(hour: number) {
    hour = THREE.MathUtils.clamp(hour, 4, 23.5);
    if (hour === this.hour) return;
    this.hour = hour;
    const m = this.model;
    sunDirection(hour, this.sunDirW);
    m.setSun(this.sunDirW);

    // sun: atmospheric transmittance along the sun ray
    const fex = m.extinction(this.sunDirW, new THREE.Vector3());
    const peak = Math.max(fex.x, fex.y, fex.z, 1e-4);
    const horizonFade = THREE.MathUtils.smoothstep(this.sunDirW.y, -0.02, 0.05);
    const w = this.weather;
    const intensity = LOOK.sunIntensity * keyBoost(this.sunDirW.y) * peak * horizonFade * w.sun;
    const sunColor = new THREE.Color(fex.x / peak, fex.y / peak, fex.z / peak);
    this.sun.color.copy(sunColor);
    this.sun.intensity = intensity;
    this.sunLight.set(sunColor.r * intensity, sunColor.g * intensity, sunColor.b * intensity);
    // after sunset the key light turns into a cold moon, high in the south-east, dimmed by cloud
    const w0 = this.weather;
    this.night = 1 - THREE.MathUtils.smoothstep(this.sunDirW.y, -0.19, -0.03);
    this.keyDirW.copy(this.sunDirW);
    if (this.sunDirW.y < -0.025) {
      this.keyDirW.set(0.42, 0.66, 0.62).normalize();
      this.sun.color.setRGB(0.58, 0.68, 1.0);
      this.sun.intensity = LOOK.moonIntensity * this.night * (1 - 0.88 * w0.overcast);
    }
    const ns = LOOK.nightSky, nf = this.night;
    const nightSky = new THREE.Vector3(ns[0] * nf, ns[1] * nf, ns[2] * nf);
    this.sky.uniforms.uNightSky.value.copy(nightSky);
    this.sky.uniforms.uStars.value = nf * (1 - w0.overcast);
    this.sky.uniforms.uMoonDir.value.set(0.42, 0.66, 0.62).normalize();

    // sky radiance source: the photographed sky (rotated so its sun sits at the light's azimuth,
    // scaled to the analytic sky's mean so exposure stays continuous) or the analytic model
    const h = this.hdri;
    // the photographed sky is a clear one: under heavier cloud the analytic sky and the cloud layer take over
    const useHdri = !!h && w.cloud < 0.5 && hour >= LOOK.hdriHours[0] && hour <= LOOK.hdriHours[1];
    let rot = 0, scale = 1;
    if (useHdri && h) {
      rot = h.sunAzimuth - Math.atan2(this.sunDirW.z, this.sunDirW.x);
      scale = LOOK.hdriGain * meanSkyLum(m) / h.meanLum;
    }
    // overcast: a flat grey deck, as bright as the clear sky it hides times the weather's deck factor,
    // a little brighter overhead; mixed into every sky sample so haze, fill light and IBL follow it
    const clearZ = m.radiance(new THREE.Vector3(0, 1, 0), new THREE.Vector3());
    const clearH = m.radiance(new THREE.Vector3(1, 0.06, 0).normalize(), new THREE.Vector3());
    const deckLum = (0.55 * lum(clearZ) + 0.45 * lum(clearH)) * w.deck * (0.6 + 0.4 * horizonFade);
    const deck = new THREE.Vector3(0.93, 0.96, 1).multiplyScalar(deckLum / lum(new THREE.Vector3(0.93, 0.96, 1)));
    const clearRad = (d: THREE.Vector3) => {
      const up = Math.max(0, d.y);
      const c = useHdri && h ? sampleHdri(h, d, rot, d).multiplyScalar(scale) : m.radiance(d, d);
      return c.addScaledVector(nightSky, 0.55 + 0.45 * up);
    };
    const rad = (d: THREE.Vector3) => {
      const up = Math.max(0, d.y);
      const c = clearRad(d);
      return w.overcast > 0 ? c.lerp(deck.clone().multiplyScalar(0.85 + 0.3 * up), w.overcast) : c;
    };
    this.sky.setHdri(useHdri && h ? h.texture : null, rot, scale);
    this.sky.setCloudCover(useHdri ? 0 : w.cloud);
    this.sky.setOvercast(w.overcast, deck);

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
    // sunlit meadow bounce: warm where the low sun lights the grass, so shade reads cool against it
    const ground = new THREE.Color(0.11, 0.15, 0.05).lerp(new THREE.Color(0.11, 0.15, 0.05).multiply(sunColor).multiplyScalar(1.25), LOOK.groundWarmth)
      .multiplyScalar(groundIrr / Math.PI);
    const gl = Math.max(0.2126 * ground.r + 0.7152 * ground.g + 0.0722 * ground.b, 1e-4);
    this.hemi.groundColor.setRGB(ground.r / gl * 0.6, ground.g / gl * 0.6, ground.b / gl * 0.6);
    this.hemi.intensity = LOOK.hemiIntensity * Math.min(sl, 1.5);

    this.sky.setSun(m, sunColor, intensity, hazeSide, zenith, ground);

    // exposure follows the light partially, so dusk still reads darker
    // the sky part of the irradiance scales with the deck, the sun part with the weather's sun
    const irr = this.irradianceAt(hour, w);
    gfxState.exposure = LOOK.exposure * Math.pow(this.refIrradiance / irr, LOOK.exposureAdapt);
    // under a cloud deck the eye adapts further than in clear dusk light
    gfxState.exposure = THREE.MathUtils.clamp(gfxState.exposure, 0.7, THREE.MathUtils.lerp(1.6 * (1 + 0.35 * w.overcast), LOOK.nightExposure, this.night));
    gfxState.exposure *= w.gloom;
    this.darkness = THREE.MathUtils.smoothstep(Math.log2(this.refIrradiance / (irr * w.gloom)), 2.5, 6.0);
    lightState.lamps = this.darkness;
    this.flashBase.hemi = this.hemi.intensity;
    this.flashBase.exposure = gfxState.exposure;
    this.flashBase.deck.copy(deck);
    this.flashBase.overcast = w.overcast;

    // image-based lighting from this sky
    const rt = this.sky.capture(this.pmrem);
    this.scene.environment = rt.texture;
    this.envRT?.dispose();
    this.envRT = rt;
  }

  /** GPU state outside the scene graph (the scene's meshes and lights are removed by whoever owns the scene) */
  dispose() {
    if (this.scene.environment === this.envRT?.texture) this.scene.environment = null;
    this.envRT?.dispose(); this.envRT = null;
    this.pmrem.dispose();
    this.sky.dispose();
    this.sun.shadow.map?.dispose();
  }

  private readonly flashBase = { hemi: 0, exposure: 1, deck: new THREE.Vector3(), overcast: 0 };
  private readonly flashDeck = new THREE.Vector3();
  /** lightning: brighten the fill, the cloud deck and the exposure by f (0..1) without rebuilding the sky */
  setFlash(f: number) {
    const b = this.flashBase;
    f *= 0.3 + 0.7 * this.darkness; // a flash by day is a flicker, at night it lights the whole valley
    this.hemi.intensity = b.hemi * (1 + 4 * f);
    gfxState.exposure = b.exposure * (1 + 0.3 * f);
    // the cloud deck lights up from inside, even when it was black
    this.sky.setOvercast(b.overcast, this.flashDeck.copy(b.deck).multiplyScalar(1 + 6 * f).add(_flashGlow.set(0.2, 0.22, 0.3).multiplyScalar(f)));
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
    _z.copy(this.keyDirW);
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
