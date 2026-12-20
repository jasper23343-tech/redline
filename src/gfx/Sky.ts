import * as THREE from 'three';
import { HAZE_GLSL, hazeUniforms } from './Atmosphere';
import type { SkyModel } from './SkyModel';
import { SKY_PARAMS } from './SkyModel';

/*
 * Sky dome: analytic daylight (Preetham, after three's Sky shader), a drifting procedural cloud
 * layer, a sun disc, and a horizon band that converges to the exact haze color the fog uses.
 * The same material is drawn into a PMREM (sun disc off, ground below the horizon) for scene.environment.
 */

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
	vec4 wp = modelMatrix * vec4( position, 1.0 );
	vDir = wp.xyz - cameraPosition;
	gl_Position = projectionMatrix * viewMatrix * wp;
	gl_Position.z = gl_Position.w; // on the far plane
}
`;

const FRAG = /* glsl */ `
uniform vec3 uSunDir;
uniform float uSunE;
uniform vec3 uBetaR;
uniform vec3 uBetaM;
uniform float uMieG;
uniform float uSkyScale;
uniform float uSunDisc;
uniform vec3 uSunDiscColor;
uniform float uGround;
uniform vec3 uGroundColor;
uniform vec3 uHazeSide;
uniform sampler2D uNoise;
uniform vec2 uCloudOffset;
uniform float uCloudCover;
uniform float uOvercast;
uniform vec3 uNightSky;
uniform float uStars;
uniform vec3 uMoonDir;
uniform vec3 uOvercastCol;
uniform vec3 uCloudSun;
uniform vec3 uCloudAmb;
uniform sampler2D uHdri;
uniform float uHdriOn;
uniform float uHdriRot;
uniform float uHdriScale;
varying vec3 vDir;
${HAZE_GLSL}

vec3 preetham( vec3 dir ) {
	float za = acos( max( 0.0, dir.y ) );
	float inv = 1.0 / ( cos( za ) + 0.15 * pow( 93.885 - za * 57.29577951, - 1.253 ) );
	vec3 Fex = exp( - ( uBetaR * ( 8.4e3 * inv ) + uBetaM * ( 1.25e3 * inv ) ) );
	float cosT = dot( dir, uSunDir );
	float rP = 0.05968310365946075 * ( 1.0 + pow( cosT * 0.5 + 0.5, 2.0 ) );
	float g2 = uMieG * uMieG;
	float mP = 0.07957747154594767 * ( 1.0 - g2 ) / pow( 1.0 - 2.0 * uMieG * cosT + g2, 1.5 );
	vec3 ratio = ( uBetaR * rP + uBetaM * mP ) / ( uBetaR + uBetaM );
	vec3 Lin = pow( uSunE * ratio * ( 1.0 - Fex ), vec3( 1.5 ) );
	Lin *= mix( vec3( 1.0 ), pow( uSunE * ratio * Fex, vec3( 0.5 ) ), clamp( pow( 1.0 - uSunDir.y, 5.0 ), 0.0, 1.0 ) );
	return ( Lin + 0.1 * Fex ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );
}

void main() {
	vec3 dir = normalize( vDir );
	vec3 haze = redlineHaze( dir, uHazeSide );
	vec3 sd = normalize( vec3( dir.x, max( dir.y, 0.0 ), dir.z ) );
	vec3 sky;
	float hb;
	if ( uHdriOn > 0.5 ) {
		// photographed sky, rotated about the vertical so its sun glow sits under the light
		float rc = cos( uHdriRot ), rs = sin( uHdriRot );
		vec3 r = vec3( rc * sd.x - rs * sd.z, sd.y, rs * sd.x + rc * sd.z );
		vec2 euv = vec2( atan( r.z, r.x ) * 0.15915494 + 0.5, asin( clamp( r.y, - 1.0, 1.0 ) ) * 0.31830989 + 0.5 );
		sky = texture2D( uHdri, euv ).rgb * uHdriScale;
		hb = smoothstep( 0.0, 0.07, dir.y );
	} else {
		sky = preetham( sd ) * uSkyScale;
		hb = smoothstep( 0.0, 0.15, dir.y );
	}
	// night: a moonlit blue floor under the (by then black) daylight model; the haze already carries it
	sky += uNightSky * ( 0.55 + 0.45 * sd.y );
	vec3 col = mix( haze, sky, hb );
	float cosT = dot( dir, uSunDir );
	float cmask = 0.0;
 float deckNoise = 0.5;

	// clouds on a plane ~1.8 km up, dissolving into the haze with distance
	if ( uCloudCover > 0.001 ) {
	float up = max( dir.y, 0.0 );
	vec2 cp = dir.xz / ( up + 0.035 ) * 1800.0 + uCloudOffset;
	float n = texture2D( uNoise, cp * ( 1.0 / 15000.0 ) ).r * 0.52
		+ texture2D( uNoise, cp * ( 1.0 / 5300.0 ) + vec2( 0.31, 0.77 ) ).r * 0.31
		+ texture2D( uNoise, cp * ( 1.0 / 1650.0 ) + vec2( 0.53, 0.19 ) ).a * 0.17;
	// A lower deck moves across the high cloud sheet. Long wind-sheared
    // structures stay legible at the shallow angles seen from the car.
    vec2 low = dir.xz / (up + 0.085) * vec2(.075,.143) + uCloudOffset * .00013;
    float scud = texture2D(uNoise, low + vec2(.43,.29)).r;
    deckNoise = smoothstep(.29,.71, n*.58 + scud*.42);
    n = mix(n,scud,.27);
    float thr = 1.0 - uCloudCover + .17 * uOvercast;
	float dens = smoothstep( thr, thr + 0.2, n );
	float thick = smoothstep( thr, thr + 0.42, n );
	float silver = pow( max( cosT, 0.0 ), 9.0 ) * ( 1.0 - thick );
	vec3 cloud = uCloudAmb * ( 1.0 - 0.3 * thick ) + uCloudSun * ( 0.62 - 0.32 * thick + silver * 2.4 );
	cloud = mix( cloud, haze, 1.0 - exp( - ( 1800.0 / ( up + 0.035 ) ) * 0.000055 ) );
	cmask = dens * smoothstep( 0.015, 0.16, dir.y ) * 0.9;
	col = mix( col, cloud, cmask );
	}

	// Cool rain shadows, sunlit edges and a break beneath the cloud base.
    float horizon = smoothstep(-.018,.105,dir.y);
    float sunward = pow(max(cosT,0.),8.);
    float gap = sunward * (1.-smoothstep(.025,.34,dir.y)) * (1.-smoothstep(.55,.94,uOvercast));
    float oc = uOvercast * horizon;
    vec3 deck = uOvercastCol * mix(vec3(1.17,1.23,1.38),vec3(.28,.34,.51),deckNoise);
    float dusk = 1. - smoothstep(.05,.43,abs(uSunDir.y));
    deck *= mix(vec3(1.),vec3(.66,.79,1.34),dusk);
    deck += uCloudSun * (1.-deckNoise) * (.38 + 2.1*sunward);
    float shade = horizon * dusk * uOvercast * (1.-gap);
    col = mix(col,deck,clamp(oc * (1.-.64*gap) + .54*shade,0.,1.));
    cmask = max(cmask,oc) * (1.-gap*uOvercast);
    col += uSunDiscColor * uOvercast * (1.-cmask) * (.018*sunward + .09*pow(max(cosT,0.),190.));

	// stars and the moon through the gaps in the cloud
	if ( uStars > 0.001 && dir.y > 0.0 ) {
		vec3 sp = dir * 420.0;
		vec3 cell = floor( sp );
		float h = fract( sin( dot( cell, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 );
		float st = step( 0.988, h ) * smoothstep( 0.32, 0.0, length( fract( sp ) - 0.5 ) ) * ( h - 0.988 ) * 80.0;
		float clear = ( 1.0 - cmask ) * smoothstep( 0.03, 0.25, dir.y );
		col += vec3( 0.7, 0.78, 1.0 ) * st * uStars * 0.06 * clear;
		float md = dot( dir, uMoonDir );
		col += vec3( 0.86, 0.9, 1.0 ) * uStars * ( smoothstep( 0.99985, 0.99993, md ) * 0.9 + pow( max( md, 0.0 ), 900.0 ) * 0.02 ) * ( 1.0 - 0.85 * cmask );
	}

	// sun disc (bloom turns it into a glow)
	float disc = smoothstep( 0.99995, 0.999985, cosT ) * uSunDisc * ( 1.0 - cmask );
	col += uSunDiscColor * disc;

	// environment capture: darker ground bounce below the horizon
	col = mix( col, uGroundColor, uGround * smoothstep( - 0.01, - 0.25, dir.y ) );
	gl_FragColor = vec4( col, 1.0 );
}
`;

export class SkyDome {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  /** mesh drawn into the PMREM capture scene */
  readonly envScene = new THREE.Scene();
  readonly uniforms: Record<string, THREE.IUniform>;
  private cloudOffset = new THREE.Vector2(0, 0);
  private readonly wind = new THREE.Vector2(6.5, 2.2); // m/s at cloud height

  constructor(noise: THREE.Texture) {
    this.uniforms = {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunE: { value: 0 },
      uBetaR: { value: new THREE.Vector3() },
      uBetaM: { value: new THREE.Vector3() },
      uMieG: { value: SKY_PARAMS.mieDirectionalG },
      uSkyScale: { value: SKY_PARAMS.skyScale },
      uSunDisc: { value: 1 },
      uSunDiscColor: { value: new THREE.Vector3(40, 36, 30) },
      uGround: { value: 0 },
      uGroundColor: { value: new THREE.Vector3(0.05, 0.06, 0.03) },
      uHazeSide: { value: new THREE.Vector3(0.6, 0.65, 0.7) },
      uNoise: { value: noise },
      uCloudOffset: { value: this.cloudOffset },
      uCloudCover: { value: 0.36 },
      uOvercast: { value: 0 },
      uOvercastCol: { value: new THREE.Vector3(1, 1, 1) },
      uNightSky: { value: new THREE.Vector3() },
      uStars: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
      uCloudSun: { value: new THREE.Vector3(1, 1, 1) },
      uCloudAmb: { value: new THREE.Vector3(0.3, 0.35, 0.4) },
      uHdri: { value: null },
      uHdriOn: { value: 0 },
      uHdriRot: { value: 0 },
      uHdriScale: { value: 1 },
      fogSunDir: { value: hazeUniforms.fogSunDir },
      fogAway: { value: hazeUniforms.fogAway },
      fogToward: { value: hazeUniforms.fogToward },
      fogParams: { value: hazeUniforms.fogParams },
    };
    this.material = new THREE.ShaderMaterial({
      name: 'redline-sky',
      uniforms: this.uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      lights: false,
    });
    const geo = new THREE.SphereGeometry(1, 48, 24);
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.name = 'sky';
    this.mesh.scale.setScalar(9000);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10000; // after opaque geometry: only uncovered pixels are shaded
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    const envMesh = new THREE.Mesh(geo, this.material);
    envMesh.scale.setScalar(50);
    envMesh.frustumCulled = false;
    this.envScene.add(envMesh);
  }

  setSun(model: SkyModel, sunColor: THREE.Color, sunIntensity: number, hazeSide: THREE.Color, zenith: THREE.Vector3, ground: THREE.Color) {
    const u = this.uniforms;
    (u.uSunDir.value as THREE.Vector3).copy(model.sunDir);
    u.uSunE.value = model.sunE;
    (u.uBetaR.value as THREE.Vector3).copy(model.betaR);
    (u.uBetaM.value as THREE.Vector3).copy(model.betaM);
    (u.uHazeSide.value as THREE.Vector3).set(hazeSide.r, hazeSide.g, hazeSide.b);
    const disc = 2.4 * sunIntensity * Math.max(0.15, Math.min(1, model.sunDir.y * 6 + 0.3));
    (u.uSunDiscColor.value as THREE.Vector3).set(sunColor.r * disc, sunColor.g * disc, sunColor.b * disc);
    // cloud lighting: lit tops in sun color, shaded undersides from the sky
    const cs = 0.105 * sunIntensity;
    (u.uCloudSun.value as THREE.Vector3).set(sunColor.r * cs, sunColor.g * cs, sunColor.b * cs);
    (u.uCloudAmb.value as THREE.Vector3).set(
      zenith.x * 0.6 + hazeSide.r * 0.5, zenith.y * 0.6 + hazeSide.g * 0.5, zenith.z * 0.6 + hazeSide.b * 0.5);
    (u.uGroundColor.value as THREE.Vector3).set(ground.r, ground.g, ground.b);
  }

  setCloudCover(c: number) { this.uniforms.uCloudCover.value = c; }

  /** grey cloud deck over the whole sky: amount 0..1, color in the sky's radiance units */
  setOvercast(amount: number, color: THREE.Vector3) {
    this.uniforms.uOvercast.value = amount;
    (this.uniforms.uOvercastCol.value as THREE.Vector3).copy(color);
  }

  /** photographed sky instead of the analytic one (null = analytic); rot/scale as in sampleHdri */
  setHdri(tex: THREE.Texture | null, rot = 0, scale = 1) {
    const u = this.uniforms;
    u.uHdri.value = tex;
    u.uHdriOn.value = tex ? 1 : 0;
    u.uHdriRot.value = rot;
    u.uHdriScale.value = scale;
  }

  update(dt: number, camera: THREE.Camera) {
    this.mesh.position.copy(camera.position);
    this.cloudOffset.x += this.wind.x * dt;
    this.cloudOffset.y += this.wind.y * dt;
  }

  /** renders the sky (no sun disc, ground below) into a PMREM; caller disposes the previous target */
  capture(pmrem: THREE.PMREMGenerator): THREE.WebGLRenderTarget {
    const u = this.uniforms;
    u.uSunDisc.value = 0; u.uGround.value = 1;
    const rt = pmrem.fromScene(this.envScene, 0, 0.1, 200);
    u.uSunDisc.value = 1; u.uGround.value = 0;
    return rt;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
