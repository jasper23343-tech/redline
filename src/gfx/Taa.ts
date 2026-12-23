import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/*
 * Temporal anti-aliasing for the single-sample HDR scene target.
 *
 * Each frame the projection is shifted by a sub-pixel offset, so over 8 frames every pixel is sampled at 8
 * positions. The resolve pass finds where each pixel was last frame and blends it with that history:
 *   - world pixels are reprojected from depth with last frame's view-projection
 *   - pixels inside the car's bounding box follow the car's own motion, so the car does not smear in chase view
 *   - history is clipped to the colour range of the current 3x3 neighbourhood, which drops stale history where
 *     something was uncovered or moved on its own (wheels, foliage sway, transparent surfaces)
 * History is kept in a compressed range so the sun disc and hot speculars cannot dominate the blend. The output
 * pass sharpens it and expands it back to scene-linear HDR for bloom and the grade.
 *
 * Upscaling: the scene may be rendered smaller than the output (`source`). History lives at output resolution.
 * Each output pixel takes this frame's nearest scene sample, weighted by how close that sample's centre (after
 * jitter) lands to the pixel, so over the jitter sequence every output pixel gathers its own sub-pixel detail.
 */

const SEQUENCE = 8;
const BODY_FLOOR = 0.05; // metres of tyre left to the world path, so the road under the car is not tagged as car
const BODY_MARGIN = 0.02;
const SHARPEN = 0.29;

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const RANGE = /* glsl */ `
float peak(vec3 c) { return max(c.r, max(c.g, c.b)); }
vec3 compress(vec3 c) { return c / (1.0 + peak(c)); }
vec3 expand(vec3 c) { return c / max(1.0e-4, 1.0 - peak(c)); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }`;

const RESOLVE_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tHistory;
uniform sampler2D tOcc;
uniform float uOccOn;
uniform mat4 uWorldFlow;
uniform mat4 uBodyFlow;
uniform mat4 uToBody;
uniform vec3 uBodyMin;
uniform vec3 uBodyMax;
uniform float uGround;
uniform int uOthers;
uniform mat4 uOtherTo[8];
uniform mat4 uOtherFlow[8];
uniform vec2 uTexel;
uniform vec2 uSrcTexel;
uniform vec2 uJitter;
uniform float uHistory, uShutter;
varying vec2 vUv;
${RANGE}

// a NaN or infinity from any scene shader would otherwise live in the history forever.
// Contact shadows + AO (Contact.ts, half res, noisy by design) multiply in here, so the history averages them.
vec3 scene(vec2 uv) {
  vec3 c = texture2D(tColor, uv).rgb;
  if (uOccOn > 0.5) c *= texture2D(tOcc, uv).r;
  return c.r + c.g + c.b < 1.0e6 ? compress(max(c, 0.0)) : vec3(0.0);
}

// Catmull-Rom through five bilinear taps (corner terms dropped and renormalised). Bilinear history goes soft
// within a few frames of steady motion, and this camera never stops moving.
vec3 history(vec2 uv) {
  vec2 p = uv / uTexel;
  vec2 base = floor(p - 0.5) + 0.5;
  vec2 f = p - base;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 t0 = (base - 1.0) * uTexel;
  vec2 t3 = (base + 2.0) * uTexel;
  vec2 t12 = (base + w2 / w12) * uTexel;
  vec3 sum = texture2D(tHistory, vec2(t12.x, t0.y)).rgb * (w12.x * w0.y)
           + texture2D(tHistory, vec2(t0.x, t12.y)).rgb * (w0.x * w12.y)
           + texture2D(tHistory, t12).rgb * (w12.x * w12.y)
           + texture2D(tHistory, vec2(t3.x, t12.y)).rgb * (w3.x * w12.y)
           + texture2D(tHistory, vec2(t12.x, t3.y)).rgb * (w12.x * w3.y);
  float weight = w12.x * (w0.y + w12.y + w3.y) + w12.y * (w0.x + w3.x);
  return max(sum / weight, 0.0);
}

void main() {
  // this frame's scene sample nearest to the pixel: content that sits at vUv without jitter shows at vUv + jitter
  vec2 cell = floor((vUv + uJitter) / uSrcTexel);
  vec2 src = (cell + 0.5) * uSrcTexel;
  vec2 off = (vUv - (src - uJitter)) / uSrcTexel;   // pixel centre to sample centre, in scene pixels
  float near = exp(-2.0 * dot(off, off));
  vec3 now = scene(src);
  vec3 m1 = now, m2 = now * now;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      if (x == 0 && y == 0) continue;
      vec3 s = scene(src + vec2(float(x), float(y)) * uSrcTexel);
      m1 += s; m2 += s * s;
    }
  }

  // take the motion of the nearest surface in a cross, so an edge moves with the object in front
  vec2 at = src;
  float z = texture2D(tDepth, src).x;
  vec2 cross4[4];
  cross4[0] = vec2(uSrcTexel.x, 0.0); cross4[1] = vec2(-uSrcTexel.x, 0.0);
  cross4[2] = vec2(0.0, uSrcTexel.y); cross4[3] = vec2(0.0, -uSrcTexel.y);
  for (int i = 0; i < 4; i++) {
    float d = texture2D(tDepth, src + cross4[i]).x;
    if (d < z) { z = d; at = src + cross4[i]; }
  }

  vec2 steady = at - uJitter; // where that surface sits without this frame's jitter
  vec4 clip = vec4(steady * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
  vec4 local = uToBody * clip;
  vec3 lp = local.xyz / local.w;
  bool body = z < 1.0 && all(greaterThan(lp, uBodyMin)) && all(lessThan(lp, uBodyMax));
  // road under and just around a moving car: its shadow travels with the car, so old frames would drag it behind
  vec3 gMin = vec3(uBodyMin.x - 0.7, -0.4, uBodyMin.z - 0.9), gMax = vec3(uBodyMax.x + 0.7, uBodyMin.y + 0.01, uBodyMax.z + 0.9);
  bool shaded = uGround > 0.0 && z < 1.0 && !body && all(greaterThan(lp, gMin)) && all(lessThan(lp, gMax));
  vec4 prev = (body ? uBodyFlow : uWorldFlow) * clip;
  // other cars of the same shape (career grids)
  if (!body && z < 1.0) for (int i = 0; i < 8; i++) {
    if (i >= uOthers) break;
    vec4 l = uOtherTo[i] * clip;
    vec3 q = l.xyz / l.w;
    if (all(greaterThan(q, uBodyMin)) && all(lessThan(q, uBodyMax))) { body = true; prev = uOtherFlow[i] * clip; break; }
    if (uGround > 0.0 && all(greaterThan(q, gMin)) && all(lessThan(q, gMax))) shaded = true;
  }
  vec2 was = vUv - (steady - (prev.xy / prev.w * 0.5 + 0.5));
  // without history, a smooth (bilinear, de-jittered) sample beats the blocky nearest one
  vec3 smoothNow = scene(vUv + uJitter);

  float keep = uHistory * (shaded ? 1.0 - uGround : 1.0);
  if (prev.w <= 0.0 || was.x < 0.0 || was.x > 1.0 || was.y < 0.0 || was.y > 1.0) keep = 0.0;

  vec3 old = history(was);
  vec3 mean = m1 / 9.0;
  vec3 dev = sqrt(max(m2 / 9.0 - mean * mean, 0.0)) * 1.15 + 1.0e-4;
  vec3 offset = old - mean;
  vec3 unit = abs(offset) / dev;
  old = mean + offset / max(1.0, peak(unit));

  // trust history less where it still disagrees with this frame after clipping (flicker stays, ghosts go)
  float a = luma(now), b = luma(old);
  float agree = 1.0 - abs(a - b) / max(a, max(b, 0.05));
  keep *= mix(0.86, 1.0, agree * agree);

  // 1.37 = 1 / mean weight over a scene pixel, so a native-resolution frame blends as before on average
  float fresh = keep > 0.0 ? (1.0 - keep) * min(1.0, near * 1.37) : 1.0;
  vec3 resolved = mix(old, keep > 0.0 ? now : smoothNow, fresh);
  // Reproject opaque scenery only. Cap exposure in pixels, reject nearer silhouettes.
  if (!body && !shaded && keep > 0.0 && uShutter > 0.0 && z < 1.0) {
    vec2 flow = (was - vUv) * uShutter;
    float pixels = length(flow / uTexel);
    if (pixels > 1.25) {
      flow *= min(1.0, 13.0 / pixels);
      vec3 accum = resolved * 2.0;
      float weight = 2.0;
      for (int j = -2; j <= 2; ++j) {
        if (j == 0) continue;
        vec2 tap = src + flow * (float(j) * 0.25);
        float tz = texture2D(tDepth, tap).x;
        float w = 1.0 - smoothstep(0.08,0.45,abs(tz-z)/max(0.00001,1.0-z));
        accum += scene(tap)*w;
        weight += w;
      }
      resolved = mix(resolved, accum/weight, smoothstep(1.25,4.0,pixels));
    }
  }
  gl_FragColor = vec4(resolved, 1.0);
}`;

const OUTPUT_FRAG = /* glsl */ `
uniform sampler2D tHistory;
uniform vec2 uTexel;
uniform float uSharpen;
varying vec2 vUv;
${RANGE}

void main() {
  vec3 c = texture2D(tHistory, vUv).rgb;
  vec3 n = texture2D(tHistory, vUv + vec2(0.0, uTexel.y)).rgb;
  vec3 s = texture2D(tHistory, vUv - vec2(0.0, uTexel.y)).rgb;
  vec3 e = texture2D(tHistory, vUv + vec2(uTexel.x, 0.0)).rgb;
  vec3 w = texture2D(tHistory, vUv - vec2(uTexel.x, 0.0)).rgb;
  vec3 lo = min(c, min(min(n, s), min(e, w)));
  vec3 hi = max(c, max(max(n, s), max(e, w)));
  // staying inside the local range keeps the sharpening from ringing around bright edges
  vec3 sharp = clamp(c + (c - (n + s + e + w) * 0.25) * uSharpen, lo, hi);
  gl_FragColor = vec4(expand(sharp), 1.0);
}`;

function halton(index: number, base: number) {
  let f = 1, r = 0;
  for (let i = index; i > 0; i = Math.floor(i / base)) { f /= base; r += f * (i % base); }
  return r;
}

const JITTER = Array.from({ length: SEQUENCE }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5] as const);

export class TaaPass extends Pass {
  /** highest share of history in the blend; 0 turns the pass into a plain copy */
  strength = 0.94;
  shutter = 0;
  /** 0..1, how much history to drop on the ground next to moving cars; 0 leaves it alone */
  ground = 0;
  /** where the scene was drawn (may be smaller than the output); null = the composer's read buffer */
  source: THREE.WebGLRenderTarget | null = null;
  /** an occlusion factor (red) multiplied into the scene as it is gathered; null = none */
  occlusion: THREE.Texture | null = null;

  private readonly resolve: THREE.ShaderMaterial;
  private readonly output: THREE.ShaderMaterial;
  private readonly quad = new FullScreenQuad();
  private readonly targets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private latest = 0;
  private valid = false;
  private frame = 0;
  private body: THREE.Object3D | null = null;
  /** more moving objects with the body's bounds, nearest first; at most eight are tracked */
  others: THREE.Object3D[] = [];
  private seen = new Map<THREE.Object3D, THREE.Matrix4>();

  private readonly steadyProjection = new THREE.Matrix4();
  private readonly steadyInverse = new THREE.Matrix4();
  private readonly viewProjection = new THREE.Matrix4();
  private readonly lastViewProjection = new THREE.Matrix4();
  private readonly lastBody = new THREE.Matrix4();
  private readonly fromClip = new THREE.Matrix4();
  private readonly toBody = new THREE.Matrix4();

  constructor(private readonly camera: THREE.PerspectiveCamera) {
    super();
    const opts = { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false };
    this.targets = [new THREE.WebGLRenderTarget(1, 1, opts), new THREE.WebGLRenderTarget(1, 1, opts)];
    const common = { vertexShader: VERT, depthTest: false, depthWrite: false, toneMapped: false };
    this.resolve = new THREE.ShaderMaterial({
      ...common, name: 'redline-taa-resolve', fragmentShader: RESOLVE_FRAG,
      uniforms: {
        tColor: { value: null }, tDepth: { value: null }, tHistory: { value: null }, tOcc: { value: null }, uOccOn: { value: 0 },
        uWorldFlow: { value: new THREE.Matrix4() }, uBodyFlow: { value: new THREE.Matrix4() },
        uToBody: { value: this.toBody },
        uGround: { value: 0 }, uOthers: { value: 0 }, uOtherTo: { value: Array.from({ length: 8 }, () => new THREE.Matrix4()) }, uOtherFlow: { value: Array.from({ length: 8 }, () => new THREE.Matrix4()) },
        uBodyMin: { value: new THREE.Vector3(1, 1, 1) }, uBodyMax: { value: new THREE.Vector3(-1, -1, -1) },
        uTexel: { value: new THREE.Vector2(1, 1) }, uSrcTexel: { value: new THREE.Vector2(1, 1) },
        uJitter: { value: new THREE.Vector2() }, uHistory: { value: 0 }, uShutter: { value: 0 },
      },
    });
    this.output = new THREE.ShaderMaterial({
      ...common, name: 'redline-taa-output', fragmentShader: OUTPUT_FRAG,
      uniforms: { tHistory: { value: null }, uTexel: this.resolve.uniforms.uTexel, uSharpen: { value: SHARPEN } },
    });
  }

  /**
   * The object whose pixels follow their own motion instead of the world's. Its bounds are measured once, in
   * its own space, from the meshes that write depth (the resolve pass classifies pixels by depth).
   */
  setBody(root: THREE.Object3D | null) {
    this.body = root;
    const min = this.resolve.uniforms.uBodyMin.value as THREE.Vector3;
    const max = this.resolve.uniforms.uBodyMax.value as THREE.Vector3;
    if (!root) { min.set(1, 1, 1); max.set(-1, -1, -1); return; }
    root.updateWorldMatrix(true, true);
    const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const bounds = new THREE.Box3(), part = new THREE.Box3(), m = new THREE.Matrix4();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (!mats.some((mat) => mat.depthWrite)) return;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      bounds.union(part.copy(mesh.geometry.boundingBox!).applyMatrix4(m.multiplyMatrices(toRoot, mesh.matrixWorld)));
    });
    min.copy(bounds.min).addScalar(-BODY_MARGIN); min.y = bounds.min.y + BODY_FLOOR;
    max.copy(bounds.max).addScalar(BODY_MARGIN);
    this.lastBody.copy(root.matrixWorld);
    this.valid = false;
  }

  /** Measured size of the tagged body in metres, for checking that no stray mesh inflated it. */
  get bodySize() {
    const u = this.resolve.uniforms;
    return (u.uBodyMax.value as THREE.Vector3).clone().sub(u.uBodyMin.value as THREE.Vector3);
  }

  /**
   * Call before the scene renders, with the size the scene is drawn at. Works out how the view and the body moved
   * since the last frame, then shifts the projection by this frame's sub-pixel offset. `endFrame` restores the
   * steady projection.
   */
  beginFrame(width: number, height: number) {
    (this.resolve.uniforms.uSrcTexel.value as THREE.Vector2).set(1 / width, 1 / height);
    const cam = this.camera, u = this.resolve.uniforms;
    cam.updateWorldMatrix(true, false);
    this.steadyProjection.copy(cam.projectionMatrix);
    this.steadyInverse.copy(cam.projectionMatrixInverse);
    this.viewProjection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.fromClip.copy(this.viewProjection).invert();
    (u.uWorldFlow.value as THREE.Matrix4).multiplyMatrices(this.lastViewProjection, this.fromClip);

    if (this.body) {
      this.body.updateWorldMatrix(true, false);
      this.toBody.copy(this.body.matrixWorld).invert().multiply(this.fromClip);
      (u.uBodyFlow.value as THREE.Matrix4).multiplyMatrices(this.lastViewProjection, this.lastBody).multiply(this.toBody);
      this.lastBody.copy(this.body.matrixWorld);
    }
    if (this.others.length || this.seen.size) {
      const now = new Map<THREE.Object3D, THREE.Matrix4>();
      let n = 0;
      for (const o of this.others) {
        o.updateWorldMatrix(true, false);
        const was = this.seen.get(o);
        if (n < 8 && was) {
          const to = (u.uOtherTo.value as THREE.Matrix4[])[n].copy(o.matrixWorld).invert().multiply(this.fromClip);
          (u.uOtherFlow.value as THREE.Matrix4[])[n++].multiplyMatrices(this.lastViewProjection, was).multiply(to);
        }
        now.set(o, (was ?? new THREE.Matrix4()).copy(o.matrixWorld));
      }
      this.seen = now;
      u.uOthers.value = n;
    }
    this.lastViewProjection.copy(this.viewProjection);

    // ndc.x = -(e0 * x) / z - e8, so lowering e8 by d moves the whole image by +d in NDC (same for e9 and y)
    const [jx, jy] = JITTER[this.frame++ % SEQUENCE];
    const e = cam.projectionMatrix.elements;
    e[8] -= (2 * jx) / width;
    e[9] -= (2 * jy) / height;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    (u.uJitter.value as THREE.Vector2).set(jx / width, jy / height);
  }

  endFrame() {
    this.camera.projectionMatrix.copy(this.steadyProjection);
    this.camera.projectionMatrixInverse.copy(this.steadyInverse);
  }

  setSize(width: number, height: number) {
    const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height));
    if (this.targets[0].width === w && this.targets[0].height === h) return;
    for (const t of this.targets) t.setSize(w, h);
    (this.resolve.uniforms.uTexel.value as THREE.Vector2).set(1 / w, 1 / h);
    this.valid = false;
  }

  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const before = this.targets[this.latest], after = this.targets[1 - this.latest];
    const u = this.resolve.uniforms;
    const src = this.source ?? readBuffer;
    u.tColor.value = src.texture;
    u.tDepth.value = src.depthTexture;
    u.tHistory.value = before.texture;
    u.tOcc.value = this.occlusion;
    u.uOccOn.value = this.occlusion ? 1 : 0;
    u.uShutter.value = this.shutter;
    u.uGround.value = this.ground;
    u.uHistory.value = this.valid ? this.strength : 0;
    this.quad.material = this.resolve;
    renderer.setRenderTarget(after);
    this.quad.render(renderer);

    this.output.uniforms.tHistory.value = after.texture;
    this.quad.material = this.output;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);

    this.latest = 1 - this.latest;
    this.valid = true;
  }

  dispose() {
    for (const t of this.targets) t.dispose();
    this.resolve.dispose(); this.output.dispose(); this.quad.dispose();
  }
}
