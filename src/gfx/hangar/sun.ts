import * as T from 'three';

/** The garage's fixed geometry, in metres. The car stands at the origin, facing the camera's side of the room. */
export const ROOM = { x: 11, back: -9.5, front: 13, ceiling: 7, wall: .35 };
/** The window wall: the glazed opening in the back wall, from its sill to its head. */
export const DOOR = { x0: -.55, x1: 10.4, y0: .32, h: 3.62 };

const AZ = .268, EL = .05; // a setting sun, just over the hills on the right
/** unit vector towards the sun */
export const SUN = new T.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL));
export const SUN_COLOR = new T.Color(0xff9a52);
export const SUN_POWER = 6;
/** the window's main columns (x, z, radius, height): their shadows cut the beam into shafts */
export const POLES = [[2.2, -9.7, .1, 9], [4.95, -9.7, .1, 9], [7.7, -9.7, .1, 9], [10.4, -9.7, .1, 9]];

/** The low sun, shadowed by the walls around the door and by the car. Its shadow camera covers the room. */
export function sunLight(): T.DirectionalLight {
  const sun = new T.DirectionalLight(SUN_COLOR, SUN_POWER);
  sun.position.copy(SUN).multiplyScalar(40);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  const s = sun.shadow;
  s.mapSize.set(2048, 2048);
  s.bias = -.0004; s.normalBias = .03; s.radius = 2;
  // fit the orthographic shadow camera to the room's corners, seen from the sun
  const box = new T.Box3(), p = new T.Vector3();
  const inv = new T.Matrix4().lookAt(sun.position, sun.target.position, new T.Vector3(0, 1, 0)).invert();
  for (const x of [-ROOM.x, ROOM.x]) for (const y of [0, ROOM.ceiling]) for (const z of [ROOM.back - ROOM.wall, ROOM.front]) {
    box.expandByPoint(p.set(x, y, z).sub(sun.position).applyMatrix4(inv));
  }
  const c = s.camera;
  c.left = box.min.x; c.right = box.max.x; c.bottom = box.min.y; c.top = box.max.y;
  c.near = .5; c.far = -box.min.z + 1; // from the sun's side of the poles outside to the far corner
  c.updateProjectionMatrix();
  return sun;
}

/** GLSL: the interval of a ray that lies in the sunlit prism behind the door, inside the room */
const PRISM = /* glsl */`
uniform vec3 uSun; uniform vec4 uDoor; uniform vec4 uRoom; uniform mat4 uCar; uniform vec4 uPoles[4];
void clipLin(float a, float b, inout float t0, inout float t1){
  if (abs(b) < 1e-6) { if (a < 0.) t1 = -1.; return; }
  float t = -a / b; if (b > 0.) t0 = max(t0, t); else t1 = min(t1, t);
}
// a point p is lit if p traced back towards the sun leaves through the door rectangle
vec2 prism(vec3 ro, vec3 rd, float tMax){
  float t0 = 0., t1 = tMax;
  clipLin(ro.z - uRoom.y, rd.z, t0, t1);
  clipLin(uRoom.z - ro.z, -rd.z, t0, t1);
  clipLin(ro.y, rd.y, t0, t1);
  clipLin(uRoom.w - ro.y, -rd.y, t0, t1);
  clipLin(uRoom.x - ro.x, -rd.x, t0, t1);
  clipLin(uRoom.x + ro.x, rd.x, t0, t1);
  // q, where p traced towards the sun meets the wall: q.xy = p.xy - (p.z - wall) * sun.xy / sun.z  (sun.z < 0)
  float kx = uSun.x / uSun.z, ky = uSun.y / uSun.z;
  float qa = ro.x + (ro.z - uRoom.y) * (-kx), qb = rd.x + rd.z * (-kx);
  clipLin(qa - uDoor.x, qb, t0, t1); clipLin(uDoor.y - qa, -qb, t0, t1);
  float ya = ro.y + (ro.z - uRoom.y) * (-ky), yb = rd.y + rd.z * (-ky);
  clipLin(ya - uDoor.w, yb, t0, t1); clipLin(uDoor.z - ya, -yb, t0, t1);
  return vec2(t0, t1);
}
// the car as an ellipsoid (uCar maps world to its unit sphere): near hit distance along a ray, or -1
float carHit(vec3 ro, vec3 rd){
  // a box a little inside the body, so the clipped haze never shows as a halo around the car
  vec3 o = (uCar * vec4(ro, 1.)).xyz, d = (uCar * vec4(rd, 0.)).xyz, B = vec3(.8, .62, .85);
  vec3 inv = 1. / (d + sign(d) * 1e-6 + vec3(equal(d, vec3(0.))) * 1e-6);
  vec3 ta = (-B - o) * inv, tb = (B - o) * inv, tn3 = min(ta, tb), tf3 = max(ta, tb);
  float tn = max(max(tn3.x, tn3.y), tn3.z), tf = min(min(tf3.x, tf3.y), tf3.z);
  return tn < tf && tn > 0. ? tn : -1.;
}
// soft sunlight visibility at p past the car
// soft sunlight visibility at p past the poles outside: each is a vertical cylinder
float poleSun(vec3 p){
  vec2 s = normalize(uSun.xz); float rise = uSun.y / length(uSun.xz), v = 1.;
  for (int i = 0; i < 4; i++) {
    vec2 o = p.xz - uPoles[i].xy; float t = -dot(o, s);
    if (t > 0. && p.y + t * rise < uPoles[i].w) v *= smoothstep(uPoles[i].z * .55, uPoles[i].z * 1.5, length(o + t * s));
  }
  return v;
}
float carSun(vec3 p){
  vec3 o = (uCar * vec4(p, 1.)).xyz, d = normalize((uCar * vec4(uSun, 0.)).xyz);
  float tc = -dot(o, d);
  if (tc < 0.) return 1.;
  return smoothstep(.62, 1.25, length(o + tc * d));
}
float hash13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

function uniforms() {
  return {
    uSun: { value: SUN },
    uDoor: { value: new T.Vector4(DOOR.x0, DOOR.x1, DOOR.h, DOOR.y0) },
    uRoom: { value: new T.Vector4(ROOM.x, ROOM.back, ROOM.front, ROOM.ceiling) },
    uCar: { value: new T.Matrix4() },
    uPoles: { value: POLES.map(([x, z, r, h]) => new T.Vector4(x, z, r, h)) },
    uTime: { value: 0 },
    uColor: { value: SUN_COLOR.clone().multiplyScalar(.0032) },
  };
}

/** Haze in the sunbeam: a ray march through the lit prism, with the car's shadow wedge cut out of it. */
export function sunShafts() {
  const u = uniforms();
  const len = 40, d = SUN.clone().negate();
  const basis = new T.Matrix4().makeBasis(new T.Vector3(DOOR.x1 - DOOR.x0, 0, 0), new T.Vector3(0, DOOR.h + 1, 0), d.clone().multiplyScalar(len));
  const geo = new T.BoxGeometry(1, 1, 1).translate(.5, .5, .5).applyMatrix4(basis).translate(DOOR.x0, -1, ROOM.back - .01);
  const mat = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    side: basis.determinant() > 0 ? T.BackSide : T.FrontSide,
    vertexShader: /* glsl */`varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: PRISM + /* glsl */`
      uniform float uTime; uniform vec3 uColor; varying vec3 vWorld;
      void main(){
        vec3 ro = cameraPosition, rd = normalize(vWorld - ro);
        vec2 seg = prism(ro, rd, 60.);
        float hit = carHit(ro, rd); if (hit > 0.) seg.y = min(seg.y, hit);
        if (seg.y <= seg.x) discard;
        const int N = 18;
        float dt = (seg.y - seg.x) / float(N);
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        float sum = 0.;
        vec3 drift = vec3(.11, .02, -.07) * uTime;
        // streaks run along the beam, as if the light came past trees and posts outside
        vec3 ax = normalize(cross(uSun, vec3(0., 1., 0.))), ay = cross(ax, uSun);
        for (int i = 0; i < N; i++) {
          vec3 p = ro + rd * (seg.x + (float(i) + j) * dt);
          float streak = vnoise(vec3(dot(p, ax) * 2.6, dot(p, ay) * 2.6, dot(p, uSun) * .1) + drift * .3);
          float n = vnoise(p * .55 + drift);
          float dens = (.05 + 3.2 * streak * streak * streak + .25 * n) * exp(-p.y * .22);
          sum += dens * mix(1., carSun(p), .55) * poleSun(p);
        }
        float mu = dot(-rd, -uSun), g = .5;
        float phase = (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5) * .12 + .25;
        gl_FragColor = vec4(uColor * sum * dt * phase, 1.);
      }`,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 20;
  return { mesh, uniforms: u };
}

/** Dust motes that glint only inside the beam. */
export function sunDust(count = 90) {
  const u = { ...uniforms(), uScale: { value: 1 } };
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = -4.5 + Math.random() * 11; pos[i * 3 + 1] = .08 + Math.random() * 3.4; pos[i * 3 + 2] = ROOM.back + .2 + Math.random() * 11.5;
    seed[i] = Math.random();
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new T.BufferAttribute(seed, 1));
  const mat = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: PRISM + /* glsl */`
      uniform float uTime, uScale; attribute float seed; varying float vLit;
      void main(){
        float k = seed * 6.2831;
        vec3 p = position + vec3(sin(uTime * .13 + k * 3.) * .35, sin(uTime * .09 + k * 5.) * .22 + uTime * .012 * (seed - .4), cos(uTime * .11 + k * 2.) * .35);
        p.y = mod(p.y, 3.5);
        vec2 seg = prism(p, vec3(0., 1., 0.), 1e-3);
        vLit = seg.y >= seg.x ? carSun(p) * poleSun(p) * (.4 + .6 * fract(seed * 13.7)) : 0.;
        vec4 mv = viewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = vLit > 0. ? uScale * (1.3 + 1.8 * seed) * 5. / -mv.z : 0.;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; varying float vLit;
      void main(){ vec2 c = gl_PointCoord - .5; float a = smoothstep(.25, 0., dot(c, c)); gl_FragColor = vec4(uColor * 200. * vLit * a, 1.); }`,
  });
  const points = new T.Points(geo, mat);
  points.frustumCulled = false; points.renderOrder = 21;
  return { points, uniforms: u };
}
