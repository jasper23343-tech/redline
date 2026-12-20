import * as THREE from 'three';

/*
 * Aerial perspective for EVERY fogged material in the scene (ours and the other modules'):
 * three's fog chunks are replaced with an exponential height fog whose in-scatter color depends on
 * the view direction relative to the sun (warm glow toward the sun, cooler haze away from it). The
 * sky dome uses the very same function at its horizon, so distant terrain melts into the sky.
 *
 * scene.fog must be a THREE.FogExp2: fogColor = haze color 90 degrees from the sun, fogDensity = extinction
 * per meter at the reference height. The extra uniforms below are shared by reference through
 * ShaderLib, so built-in materials pick them up without per-material code. A custom ShaderMaterial
 * that includes the fog chunks but not these uniforms gets zeros, which degrade to plain exponential fog.
 */

type V3 = { x: number; y: number; z: number };
type V4 = { x: number; y: number; z: number; w: number };

/** plain objects on purpose: UniformsUtils.clone copies Vector/Color values but keeps plain objects by reference */
export const hazeUniforms = {
  /** unit vector toward the sun (world) */
  fogSunDir: { x: 0, y: 1, z: 0 } as V3,
  /** haze color directly away from the sun, minus fogColor */
  fogAway: { x: 0, y: 0, z: 0 } as V3,
  /** haze color toward the sun, minus fogColor */
  fogToward: { x: 0, y: 0, z: 0 } as V3,
  /** x: height falloff (1/m), y: reference height (m), z: sun-lobe exponent, w: unused */
  fogParams: { x: 0, y: 0, z: 4, w: 0 } as V4,
};

export const HAZE_GLSL = /* glsl */ `
uniform vec3 fogSunDir;
uniform vec3 fogAway;
uniform vec3 fogToward;
uniform vec4 fogParams;
vec3 redlineHaze( vec3 dir, vec3 side ) {
	vec2 sh = fogSunDir.xz;
	float sl = length( sh );
	float dl = length( dir.xz );
	float c = ( sl > 1e-4 && dl > 1e-4 ) ? dot( dir.xz / dl, sh / sl ) : 0.0;
	float e = fogParams.z > 0.0 ? fogParams.z : 4.0;
	return side + fogAway * clamp( - c, 0.0, 1.0 ) + fogToward * pow( clamp( c, 0.0, 1.0 ), e );
}
float redlineFogAmount( vec3 ray, float len, float density ) {
	float k = fogParams.x * ray.y;
	float integ = abs( k ) > 1e-4 ? ( 1.0 - exp( - k ) ) / k : 1.0 - 0.5 * k;
	float od = density * len * exp( - clamp( fogParams.x * ( cameraPosition.y - fogParams.y ), - 4.0, 20.0 ) ) * integ;
	return 1.0 - exp( - max( od, 0.0 ) );
}
`;

let installed = false;

export function installAtmosphere() {
  if (installed) return;
  installed = true;
  const chunks = THREE.ShaderChunk as unknown as Record<string, string>;

  // Headlights are wide sources. Soften inverse-square falloff inside
  // eight metres, preserving the beam's reach without a near-field hotspot.
  chunks.lights_pars_begin = chunks.lights_pars_begin.replace(
    'getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay )',
    'getDistanceAttenuation( sqrt(lightDistance * lightDistance + 64.0), spotLight.distance, spotLight.decay )'
  );
  // Bound local-light glints before temporal accumulation and bloom. The
  // sun and environment are evaluated separately and keep their HDR range.
  const sun = '#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )';
  chunks.lights_fragment_begin = chunks.lights_fragment_begin.replace(sun, /* glsl */ `
#if ( NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
  reflectedLight.directSpecular = rlSoftPeak(reflectedLight.directSpecular, 1.25);
  reflectedLight.directDiffuse = rlSoftPeak(reflectedLight.directDiffuse, 1.55);
  #ifdef USE_CLEARCOAT
    clearcoatSpecularDirect = rlSoftPeak(clearcoatSpecularDirect, 1.25);
  #endif
#endif
` + sun);
  chunks.lights_pars_begin += /* glsl */ `
vec3 rlSoftPeak(vec3 rgb, float ceiling) {
  float peak = max(rgb.r, max(rgb.g, rgb.b));
  return rgb * (ceiling / (ceiling + peak));
}
`;

  chunks.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
	varying float vFogDepth;
	varying vec3 vFogWorld;
#endif
`;
  chunks.fog_vertex = /* glsl */ `
#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
	vFogWorld = transpose( mat3( viewMatrix ) ) * ( mvPosition.xyz - viewMatrix[ 3 ].xyz );
#endif
`;
  chunks.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	varying vec3 vFogWorld;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
	${HAZE_GLSL}
#endif
`;
  chunks.fog_fragment = /* glsl */ `
#ifdef USE_FOG
	vec3 fogRay = vFogWorld - cameraPosition;
	float fogLen = max( length( fogRay ), 1e-3 );
	#ifdef FOG_EXP2
		float fogFactor = redlineFogAmount( fogRay, fogLen, fogDensity );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, redlineHaze( fogRay / fogLen, fogColor ), fogFactor );
#endif
`;

  // shadows fade out toward the edge of the (camera-following) shadow frustum instead of ending in a line
  const sp = chunks.shadowmap_pars_fragment;
  const re = /(\)\s*\*\s*0\.2;\s*\n)(\s*\}\s*\n\s*return mix\( 1\.0, shadow, shadowIntensity \);)/;
  if (re.test(sp)) {
    chunks.shadowmap_pars_fragment = sp.replace(re, `$1
				float shadowEdge = min( min( shadowCoord.x, 1.0 - shadowCoord.x ), min( shadowCoord.y, 1.0 - shadowCoord.y ) );
				shadow = mix( 1.0, shadow, smoothstep( 0.0, 0.12, shadowEdge ) );
$2`);
  }

  // share the extra uniforms with every built-in material that has fog
  const extra = () => ({
    fogSunDir: { value: hazeUniforms.fogSunDir },
    fogAway: { value: hazeUniforms.fogAway },
    fogToward: { value: hazeUniforms.fogToward },
    fogParams: { value: hazeUniforms.fogParams },
  });
  const libs = THREE.ShaderLib as unknown as Record<string, { uniforms: Record<string, THREE.IUniform> }>;
  for (const key of Object.keys(libs)) {
    const u = libs[key].uniforms;
    if (u && 'fogColor' in u) Object.assign(u, extra());
  }
  Object.assign(THREE.UniformsLib.fog as unknown as Record<string, THREE.IUniform>, extra());
}
