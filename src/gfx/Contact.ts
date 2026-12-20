import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { gfxState } from './state';

/*
 * Screen-space contact shadows and ambient occlusion, at half the scene resolution, from the scene depth alone.
 *   - contact shadow: a short ray from each pixel toward the sun, a few depth steps; a surface in front of the ray
 *     means the pixel's sun is blocked by something the shadow map is too coarse to catch (tyres on the road,
 *     armco feet, kerb lips, grass on the verge)
 *   - AO: 8 taps in a disc about the pixel, counting what rises above its tangent plane
 * The sample pattern turns every frame; the TAA resolve multiplies the scene by this factor while it gathers,
 * so its history averages the noise away. Fades out with distance (the pattern would only shimmer far off).
 */

const FRAG = /* glsl */ `
uniform sampler2D tDepth;
uniform mat4 uProj;
uniform mat4 uProjInv;
uniform vec2 uTexel;
uniform vec3 uSunV;
uniform float uFrame;
uniform float uAO;
uniform float uContact;
uniform float uRadius;
varying vec2 vUv;

vec3 viewAt(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return v.xyz / v.w;
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

void main() {
  // a half-res pixel centre sits on a corner of four depth texels: snap to one centre, or nearest sampling
  // flips between neighbours along whole rows and draws lines across the road
  vec2 uv0 = (floor(vUv / uTexel) + 0.5) * uTexel;
  float d = texture2D(tDepth, uv0).x;
  if (d >= 1.0) { gl_FragColor = vec4(1.0); return; }
  vec3 p = viewAt(uv0);
  float dist = -p.z;
  float fade = 1.0 - smoothstep(45.0, 80.0, dist);
  if (fade <= 0.0) { gl_FragColor = vec4(1.0); return; }

  // normal from the depth: the flatter neighbour on each axis, so edges do not smear the normal
  vec3 xa = viewAt(uv0 + vec2(uTexel.x, 0.0)) - p, xb = p - viewAt(uv0 - vec2(uTexel.x, 0.0));
  vec3 ya = viewAt(uv0 + vec2(0.0, uTexel.y)) - p, yb = p - viewAt(uv0 - vec2(0.0, uTexel.y));
  vec3 n = normalize(cross(abs(xa.z) < abs(xb.z) ? xa : xb, abs(ya.z) < abs(yb.z) ? ya : yb));

  float noise = fract(ign(gl_FragCoord.xy) + uFrame * 0.618034);

  // ---- ambient occlusion
  vec2 rUv = vec2(uProj[0][0], uProj[1][1]) * (0.5 * uRadius / dist);
  float occ = 0.0;
  float ang = noise * 6.2831853;
  for (int i = 0; i < 8; i++) {
    float a = ang + float(i) * 2.3999632;
    float r = sqrt((float(i) + 0.5) / 8.0);
    vec3 v = viewAt(uv0 + vec2(cos(a), sin(a)) * rUv * r) - p;
    float l = length(v);
    occ += max(0.0, dot(n, v) / max(l, 1e-4) - 0.15) * (1.0 - smoothstep(uRadius, 2.0 * uRadius, l));
  }
  float ao = 1.0 - uAO * min(1.0, occ / 8.0 * 1.6);

  // ---- contact shadow toward the sun
  float lit = 1.0;
  float ndl = dot(n, uSunV);
  if (uContact > 0.0 && ndl > 0.02) {
    float len = clamp(dist * 0.03, 0.3, 1.2);
    float stepL = len / 10.0;
    vec3 o = p + n * (0.004 * dist + 0.01);
    float t = stepL * (0.5 + noise);
    float tol = 0.006 * dist + 0.02;
    for (int i = 0; i < 10; i++) {
      vec3 q = o + uSunV * t;
      t += stepL;
      vec4 c = uProj * vec4(q, 1.0);
      vec2 uv = c.xy / c.w * 0.5 + 0.5;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
      float dz = viewAt(uv).z - q.z; // > 0: the surface seen there is in front of the ray point
      if (dz > tol && dz < 0.6 + 0.02 * dist) { lit = 0.0; break; }
    }
    lit = mix(1.0, lit, smoothstep(0.02, 0.25, ndl));
  }
  float contact = 1.0 - uContact * (1.0 - lit);

  gl_FragColor = vec4(mix(1.0, ao * contact, fade));
}`;

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const _sun = new THREE.Vector3();

export class ContactPass extends Pass {
  readonly target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.UnsignedByteType, format: THREE.RedFormat, depthBuffer: false, stencilBuffer: false,
  });
  /** darkening at full occlusion */
  ao = 0.55;
  /** sun light removed where the contact ray is blocked */
  contact = 0.55;
  private readonly material: THREE.ShaderMaterial;
  private readonly quad: FullScreenQuad;
  private frame = 0;

  constructor(private readonly camera: THREE.PerspectiveCamera, private readonly depth: () => THREE.WebGLRenderTarget) {
    super();
    this.needsSwap = false;
    this.target.texture.name = 'contact-ao';
    this.material = new THREE.ShaderMaterial({
      name: 'redline-contact-ao', vertexShader: VERT, fragmentShader: FRAG,
      depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: {
        tDepth: { value: null }, uProj: { value: new THREE.Matrix4() }, uProjInv: { value: new THREE.Matrix4() },
        uTexel: { value: new THREE.Vector2() }, uSunV: { value: new THREE.Vector3() }, uFrame: { value: 0 },
        uAO: { value: this.ao }, uContact: { value: this.contact }, uRadius: { value: 0.7 },
      },
    });
    this.quad = new FullScreenQuad(this.material);
  }

  /** sized from the scene target (half of it) */
  setSize() {
    const src = this.depth();
    const w = Math.max(1, Math.round(src.width / 2)), h = Math.max(1, Math.round(src.height / 2));
    if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h);
  }

  render(renderer: THREE.WebGLRenderer) {
    this.setSize();
    const src = this.depth(), u = this.material.uniforms, cam = this.camera;
    u.tDepth.value = src.depthTexture;
    (u.uTexel.value as THREE.Vector2).set(1 / src.width, 1 / src.height);
    (u.uProj.value as THREE.Matrix4).copy(cam.projectionMatrix); // the jittered one the scene was drawn with
    (u.uProjInv.value as THREE.Matrix4).copy(cam.projectionMatrixInverse);
    // contact shadows follow the sun only: the moon's light is too faint to need them
    const sun = gfxState.sunDir;
    _sun.copy(sun).transformDirection(cam.matrixWorldInverse);
    u.uSunV.value.copy(_sun);
    u.uContact.value = this.contact * THREE.MathUtils.smoothstep(sun.y, 0.0, 0.08);
    u.uAO.value = this.ao;
    u.uFrame.value = this.frame++ % 64;
    renderer.setRenderTarget(this.target);
    this.quad.render(renderer);
  }

  dispose() { this.target.dispose(); this.material.dispose(); this.quad.dispose(); }
}
