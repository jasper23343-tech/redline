import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { aaMode, budget, type AAMode, type Settings } from '../core/settings';
import { TaaPass } from './Taa';
import { installAtmosphere } from './Atmosphere';
import { gfxState } from './state';
import { CarProbe, probeCentre } from './Probe';
import { ContactPass } from './Contact';

/*
 * Post chain:  scene (HDR, single-sampled, jittered, at `sceneScale`)  ->  TAA (upscales to output)  ->  [UnrealBloom]  ->  Grade+Output
 * The TAA pass (Taa.ts) is the anti-aliasing; `?aa=msaa` (4x MSAA scene target) and `?aa=fxaa` (FXAA after the
 * grade) keep the two older paths reachable for comparison.
 * On high, screen-space god rays: a quarter-res mask of the bright sky around the sun (trees and terrain
 * occlude it simply by being dark), blurred radially toward the sun in two passes and added in the grade.
 * Grade+Output is one full-screen pass: warm white balance, lens vignette, ACES filmic tone mapping
 * (renderer.toneMapping stays NoToneMapping), gentle saturation/contrast, sRGB encode, fine film grain.
 * It replaces OutputPass + a separate grade pass to save a full-screen read/write on the integrated GPU.
 */

const GRADE = {
  white: new THREE.Vector3(1.045, 1.0, 0.93),  // warm white balance
  saturation: 1.06,
  contrast: 0.12,                                // display-space S-curve amount
  // split tone in display space: shadows lifted toward cyan, mids left alone, highlights a touch warm
  shadowTint: new THREE.Vector3(-0.010, 0.006, 0.016),
  highlightTint: new THREE.Vector3(0.014, 0.005, -0.012),
  shoulder: 3.0,        // scene-linear luminance (after exposure) where the soft shoulder starts
  vignette: 0.22,
  grain: 0.018,
  bloomStrength: 0.07,  // tight halo on the sun disc and hot speculars only, no full-screen veil
  bloomRadius: 0.12,
  bloomThreshold: 2.6,  // scene-linear luminance (sunlit paint and armco stay below it)
  rays: 0.24,           // god ray strength: shafts through gaps, not a veil (the low default sun is often in frame)
  rayThreshold: 2.2,    // scene-linear luminance where the sky starts to feed the rays
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tRays: { value: null as THREE.Texture | null },
    uRays: { value: new THREE.Vector3() },
    toneMappingExposure: { value: 1 },
    uWhite: { value: GRADE.white.clone() },
    uSat: { value: GRADE.saturation },
    uContrast: { value: GRADE.contrast },
    uShadowTint: { value: GRADE.shadowTint.clone() },
    uHighTint: { value: GRADE.highlightTint.clone() },
    uShoulder: { value: GRADE.shoulder },
    uVignette: { value: GRADE.vignette },
    uGrain: { value: GRADE.grain },
    uTime: { value: 0 },
    uAspect: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }
  `,
  fragmentShader: /* glsl */ `
    #include <common>
    #include <tonemapping_pars_fragment>
    // colorspace_pars_fragment (sRGBTransferOETF) is already in three's ShaderMaterial prelude
    uniform sampler2D tDiffuse;
    uniform sampler2D tRays;
    uniform vec3 uRays;
    uniform vec3 uWhite;
    uniform float uSat;
    uniform float uContrast;
    uniform vec3 uShadowTint;
    uniform vec3 uHighTint;
    uniform float uShoulder;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uTime;
    uniform float uAspect;
    varying vec2 vUv;
    float gHash( vec2 p ) {
      vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
      p3 += dot( p3, p3.yzx + 33.33 );
      return fract( ( p3.x + p3.y ) * p3.z );
    }
    void main() {
      vec3 c = texture2D( tDiffuse, vUv ).rgb;
      if ( uRays.x + uRays.y + uRays.z > 0.0 ) c += texture2D( tRays, vUv ).rgb * uRays;
      c = max( c, vec3( 0.0 ) ) * uWhite;
      vec2 q = vUv - 0.5; q.x *= uAspect;
      float r2 = dot( q, q );
      c *= 1.0 - uVignette * smoothstep( 0.18, 1.0, r2 );
      // soft shoulder on luminance only (hue kept), so the hottest highlights roll off before ACES and a
      // sunlit red stays red instead of washing to orange-white
      float e = toneMappingExposure;
      float L = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) * e;
      float knee = uShoulder;
      if ( L > knee ) c *= ( knee + ( L - knee ) / ( 1.0 + ( L - knee ) / knee ) ) / L;
      c = ACESFilmicToneMapping( c );
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      c = max( mix( vec3( l ), c, uSat ), 0.0 );
      c = clamp( c, 0.0, 1.0 );
      vec3 s = sRGBTransferOETF( vec4( c, 1.0 ) ).rgb;
      s = mix( s, s * s * ( 3.0 - 2.0 * s ), uContrast );
      float d = dot( s, vec3( 0.2126, 0.7152, 0.0722 ) );
      s += uShadowTint * ( 1.0 - smoothstep( 0.0, 0.42, d ) );
      s += uHighTint * smoothstep( 0.55, 0.95, d );
      float t = fract( uTime * 0.618 ) * 97.0;
      float n = gHash( gl_FragCoord.xy + t ) + gHash( gl_FragCoord.xy * 1.37 + t * 1.9 ) - 1.0;
      s += n * uGrain * ( 0.6 + 0.4 * ( 1.0 - l ) );
      gl_FragColor = vec4( s, 1.0 );
    }
  `,
};

const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }
`;

const RAY_MASK_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uSun;
  uniform vec2 uTexel;
  uniform float uAspect;
  uniform float uThr;
  varying vec2 vUv;
  void main() {
    // 4 bilinear taps = a 4x4 box: stable quarter-res downsample
    vec3 c = texture2D( tDiffuse, vUv + uTexel * vec2( - 1.0, - 1.0 ) ).rgb + texture2D( tDiffuse, vUv + uTexel * vec2( 1.0, - 1.0 ) ).rgb
      + texture2D( tDiffuse, vUv + uTexel * vec2( - 1.0, 1.0 ) ).rgb + texture2D( tDiffuse, vUv + uTexel * vec2( 1.0, 1.0 ) ).rgb;
    c *= 0.25;
    float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
    vec2 d = vUv - uSun; d.x *= uAspect;
    float fall = exp( - dot( d, d ) * 5.0 );
    gl_FragColor = vec4( min( c, vec3( 12.0 ) ) * smoothstep( uThr, uThr * 2.2, l ) * fall, 1.0 );
  }
`;

const RAY_BLUR_FRAG = /* glsl */ `
  uniform sampler2D tInput;
  uniform vec2 uSun;
  uniform float uSpan;
  varying vec2 vUv;
  void main() {
    vec2 st = ( uSun - vUv ) * ( uSpan / 24.0 );
    vec2 uv = vUv;
    vec3 sum = vec3( 0.0 );
    float w = 1.0, ws = 0.0;
    for ( int i = 0; i < 24; i ++ ) {
      sum += texture2D( tInput, uv ).rgb * w;
      ws += w;
      w *= 0.95;
      uv += st;
    }
    gl_FragColor = vec4( sum / ws, 1.0 );
  }
`;

/** renders the god ray texture (quarter res) from the scene color; the grade pass adds it */
class GodRaysPass extends Pass {
  readonly sunUv = new THREE.Vector2(0.5, 0.5);
  private readonly a: THREE.WebGLRenderTarget;
  private readonly b: THREE.WebGLRenderTarget;
  private readonly mask: THREE.ShaderMaterial;
  private readonly blur: THREE.ShaderMaterial;
  private readonly quad = new FullScreenQuad();

  constructor() {
    super();
    this.needsSwap = false;
    const opts = { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false };
    this.a = new THREE.WebGLRenderTarget(1, 1, opts);
    this.b = new THREE.WebGLRenderTarget(1, 1, opts);
    const common = { vertexShader: QUAD_VERT, depthTest: false, depthWrite: false, toneMapped: false };
    this.mask = new THREE.ShaderMaterial({
      ...common, name: 'redline-rays-mask', fragmentShader: RAY_MASK_FRAG,
      uniforms: {
        tDiffuse: { value: null }, uSun: { value: this.sunUv }, uTexel: { value: new THREE.Vector2() },
        uAspect: { value: 1 }, uThr: { value: GRADE.rayThreshold },
      },
    });
    this.blur = new THREE.ShaderMaterial({
      ...common, name: 'redline-rays-blur', fragmentShader: RAY_BLUR_FRAG,
      uniforms: { tInput: { value: null }, uSun: { value: this.sunUv }, uSpan: { value: 0.7 } },
    });
  }

  get texture() { return this.a.texture; }

  setSize(width: number, height: number) {
    const w = Math.max(1, Math.round(width / 4)), h = Math.max(1, Math.round(height / 4));
    this.a.setSize(w, h); this.b.setSize(w, h);
    this.mask.uniforms.uTexel.value.set(1 / width, 1 / height);
    this.mask.uniforms.uAspect.value = width / Math.max(1, height);
  }

  render(renderer: THREE.WebGLRenderer, _w: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    this.mask.uniforms.tDiffuse.value = readBuffer.texture;
    this.quad.material = this.mask;
    renderer.setRenderTarget(this.a); this.quad.render(renderer);
    this.quad.material = this.blur;
    this.blur.uniforms.tInput.value = this.a.texture; this.blur.uniforms.uSpan.value = 0.75;
    renderer.setRenderTarget(this.b); this.quad.render(renderer);
    this.blur.uniforms.tInput.value = this.b.texture; this.blur.uniforms.uSpan.value = 0.28;
    renderer.setRenderTarget(this.a); this.quad.render(renderer);
  }

  dispose() {
    this.a.dispose(); this.b.dispose(); this.mask.dispose(); this.blur.dispose(); this.quad.dispose();
  }
}

/**
 * Draws the scene into its own target, which may be smaller than the output: TAA resolves it up to output
 * resolution (temporal upscaling), so the costly scene pass shades fewer pixels.
 */
class ScenePass extends Pass {
  readonly target: THREE.WebGLRenderTarget;
  scale = 1;

  constructor(private readonly scene: THREE.Scene, private readonly camera: THREE.Camera) {
    super();
    this.needsSwap = false;
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1), stencilBuffer: false,
    });
    this.target.texture.name = 'scene';
  }

  get width() { return this.target.width; }
  get height() { return this.target.height; }

  setSize(width: number, height: number) {
    const w = Math.max(1, Math.round(width * this.scale)), h = Math.max(1, Math.round(height * this.scale));
    if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h);
  }

  render(renderer: THREE.WebGLRenderer) {
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(this.scene, this.camera);
  }

  dispose() { this.target.dispose(); }
}

class GradeOutputPass extends Pass {
  readonly material: THREE.ShaderMaterial;
  private readonly quad: FullScreenQuad;

  constructor() {
    super();
    this.material = new THREE.ShaderMaterial({
      name: 'redline-grade',
      uniforms: THREE.UniformsUtils.clone(GradeShader.uniforms),
      vertexShader: GradeShader.vertexShader,
      fragmentShader: GradeShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  setSize(width: number, height: number) {
    this.material.uniforms.uAspect.value = width / Math.max(1, height);
  }

  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const u = this.material.uniforms;
    u.tDiffuse.value = readBuffer.texture;
    u.toneMappingExposure.value = gfxState.exposure;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose() {
    this.material.dispose();
    this.quad.dispose();
  }
}

export class PostFX {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly scenePass: ScenePass;
  private readonly bloom: UnrealBloomPass;
  private readonly grade: GradeOutputPass;
  private readonly fxaa: FXAAPass;
  private readonly rays: GodRaysPass;
  readonly taa: TaaPass;
  readonly probe: CarProbe;
  readonly contact: ContactPass;
  private body: THREE.Object3D | null = null;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly mode: AAMode = aaMode();
  private time = 0;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, settings: Settings) {
    installAtmosphere();
    this.renderer = renderer;
    this.camera = camera;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.composer = new EffectComposer(renderer, this.makeTarget(size.x, size.y));
    this.renderPass = new RenderPass(scene, camera);
    this.scenePass = new ScenePass(scene, camera);
    this.renderPass.enabled = this.mode !== 'taa';
    this.scenePass.enabled = this.mode === 'taa';
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), GRADE.bloomStrength, GRADE.bloomRadius, GRADE.bloomThreshold);
    this.grade = new GradeOutputPass();
    this.fxaa = new FXAAPass();
    this.rays = new GodRaysPass();
    this.taa = new TaaPass(camera);
    this.taa.enabled = this.mode === 'taa';
    this.taa.source = this.scenePass.target;
    this.probe = new CarProbe(renderer, scene);
    this.contact = new ContactPass(camera, () => this.scenePass.target);
    this.fxaa.enabled = this.mode === 'fxaa';
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.scenePass);
    this.composer.addPass(this.contact);
    this.composer.addPass(this.taa);
    this.composer.addPass(this.rays);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.grade);
    this.composer.addPass(this.fxaa);
    this.applySettings(settings);
    const css = renderer.getSize(new THREE.Vector2());
    this.setSize(css.x, css.y);
  }

  /** under TAA the scene has its own target (ScenePass); the composer's buffers only carry the post passes */
  private makeTarget(w: number, h: number) {
    w = Math.max(1, w); h = Math.max(1, h);
    return new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: this.mode === 'msaa' ? 4 : 0,
      depthBuffer: this.mode !== 'taa',
      stencilBuffer: false,
    });
  }

  /** where the scene is drawn before the post passes: compile scene programs against it (no tone mapping, linear output) */
  get sceneTarget(): THREE.WebGLRenderTarget { return this.mode === 'taa' ? this.scenePass.target : this.composer.readBuffer; }

  /** scene resolution relative to the output (TAA upscales); 1 without TAA */
  get sceneScale() { return this.scenePass.scale; }

  /** the object TAA tracks with its own motion (the player's car) */
  setMotionBody(root: THREE.Object3D | null) { this.body = root; this.taa.setBody(root); }

  setSize(w: number, h: number) {
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
  }

  render(dt: number) {
    this.time += dt;
    this.grade.material.uniforms.uTime.value = this.time;
    this.updateRays();
    if (this.body) this.probe.update(this.renderer, probeCentre(this.body, _v));
    if (!this.taa.enabled) { this.composer.render(dt); return; }
    this.taa.beginFrame(this.scenePass.width, this.scenePass.height);
    try { this.composer.render(dt); } finally { this.taa.endFrame(); }
  }

  /** sun position on screen and ray strength; rays fade out as the sun leaves the view */
  private updateRays() {
    const u = this.grade.material.uniforms;
    const strength = u.uRays.value as THREE.Vector3;
    if (!this.rays.enabled) { strength.set(0, 0, 0); return; }
    const cam = this.camera;
    const sun = gfxState.sunDir;
    cam.getWorldDirection(_v);
    const facing = _v.dot(sun);
    _v.copy(cam.position).addScaledVector(sun, 1000).project(cam);
    const edge = Math.max(Math.abs(_v.x), Math.abs(_v.y));
    const k = THREE.MathUtils.smoothstep(facing, 0.05, 0.4) * (1 - THREE.MathUtils.smoothstep(edge, 1.05, 1.7))
      * THREE.MathUtils.smoothstep(sun.y, -0.02, 0.06);
    this.rays.sunUv.set(_v.x * 0.5 + 0.5, _v.y * 0.5 + 0.5);
    const c = gfxState.sunColor, g = GRADE.rays * k;
    strength.set(c.r * g, c.g * g, c.b * g);
    u.tRays.value = this.rays.texture;
  }

  applySettings(s: Settings) {
    const b = budget(s.quality);
    this.bloom.enabled = s.bloom && b.bloom;
    this.rays.enabled = s.quality === 'high';
    this.scenePass.scale = this.mode === 'taa' ? b.sceneScale : 1;
    // the car's live reflections follow the reflections setting (the planar puddles are the other half of it)
    this.probe.enabled = s.quality !== 'low' && s.reflections !== 'off';
    this.probe.every = s.reflections === 'low' ? 2 : 1;
    // contact shadows + AO need the TAA to average their noise; contact shadows follow the shadows setting
    this.contact.enabled = this.mode === 'taa' && s.quality !== 'low';
    this.contact.contact = s.shadows ? 0.5 : 0;
    this.taa.occlusion = this.contact.enabled ? this.contact.target.texture : null;
  }
}

const _v = new THREE.Vector3();
