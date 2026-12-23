import * as T from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/** The hangar camera's view offset moves its window sideways; the mirror view is widened to cover either side. */
const WIDEN = 1.3;
const BIAS = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
const _f = new T.Vector3();

export interface FloorReflection { tRefl: { value: T.Texture | null }, uReflM: { value: T.Matrix4 }, uReflOn: { value: number } }

/** One hangar frame: a half-resolution mirror pass for the floor, the scene in HDR with 4x MSAA, then glow,
 * ACES and a vignette to the canvas. The glow reads the scene target's own mip chain, so it costs no blur passes. */
export class HangarFrame {
  private hdr: T.WebGLRenderTarget;
  private refl: T.WebGLRenderTarget;
  private mirror = new T.PerspectiveCamera();
  private quad: FullScreenQuad;
  private out: T.ShaderMaterial;
  private size = new T.Vector2();

  constructor(private renderer: T.WebGLRenderer) {
    const mips = { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true };
    this.hdr = new T.WebGLRenderTarget(1, 1, { ...mips, samples: Math.min(4, renderer.capabilities.maxSamples) });
    this.refl = new T.WebGLRenderTarget(1, 1, mips);
    this.out = new T.ShaderMaterial({
      uniforms: { tHdr: { value: this.hdr.texture }, uTexel: { value: new T.Vector2() } },
      depthTest: false, depthWrite: false,
      vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tHdr; uniform vec2 uTexel; varying vec2 vUv;
        vec3 tap(float l){
          vec2 o = uTexel * exp2(l) * .7;
          return .25 * (textureLod(tHdr, vUv + o, l).rgb + textureLod(tHdr, vUv - o, l).rgb
            + textureLod(tHdr, vUv + vec2(o.x, -o.y), l).rgb + textureLod(tHdr, vUv + vec2(-o.x, o.y), l).rgb);
        }
        void main(){
          vec3 c = textureLod(tHdr, vUv, 0.).rgb;
          vec3 g = tap(1.5) * .2 + tap(3.) * .3 + tap(4.5) * .3 + tap(6.) * .2;
          float k = max(max(g.r, g.g), g.b);
          c += g * (max(k - 3., 0.) / max(k, 1e-4)) * .16 + g * .02;
          vec2 q = (vUv - vec2(.58, .5)) * vec2(1.25, 1.);
          c *= mix(1., .7, smoothstep(.3, 1.05, length(q)));
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 160.;
        }`,
    });
    this.quad = new FullScreenQuad(this.out);
  }

  get reflection() { return this.refl.texture; }

  render(scene: T.Scene, cam: T.PerspectiveCamera, floor: FloorReflection, hideInMirror: T.Object3D[], exposure: number) {
    const r = this.renderer, { x: w, y: h } = r.getDrawingBufferSize(this.size);
    if (this.hdr.width !== w || this.hdr.height !== h) {
      this.hdr.setSize(w, h);
      this.refl.setSize(Math.max(1, Math.round(w * .5 * WIDEN)), Math.max(1, Math.round(h * .5)));
      (this.out.uniforms.uTexel.value as T.Vector2).set(1 / w, 1 / h);
    }
    cam.updateMatrixWorld();
    const m = this.mirror;
    m.fov = cam.fov; m.aspect = cam.aspect * WIDEN; m.near = cam.near; m.far = cam.far; m.updateProjectionMatrix();
    const p = cam.position;
    cam.getWorldDirection(_f);
    m.position.set(p.x, -p.y, p.z); m.up.set(0, 1, 0);
    m.lookAt(p.x + _f.x, -p.y - _f.y, p.z + _f.z);
    m.updateMatrixWorld();
    floor.uReflM.value.multiplyMatrices(BIAS, m.projectionMatrix).multiply(m.matrixWorldInverse);

    const auto = r.shadowMap.autoUpdate, shown = hideInMirror.map((o) => o.visible);
    for (const o of hideInMirror) o.visible = false;
    floor.uReflOn.value = 0;
    r.setRenderTarget(this.refl); r.clear(); r.render(scene, m);
    hideInMirror.forEach((o, i) => { o.visible = shown[i]; });
    floor.uReflOn.value = 1;
    r.shadowMap.autoUpdate = false; // the mirror pass drew this frame's shadow map
    r.setRenderTarget(this.hdr); r.clear(); r.render(scene, cam);
    r.shadowMap.autoUpdate = auto;

    const tm = r.toneMapping, ex = r.toneMappingExposure;
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = exposure;
    r.setRenderTarget(null);
    this.quad.render(r);
    r.toneMapping = tm; r.toneMappingExposure = ex;
  }
}
