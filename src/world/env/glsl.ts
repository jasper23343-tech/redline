/** Small GLSL helpers shared by the environment materials. */
export const NOISE_GLSL = /* glsl */ `
float hash12( vec2 p ) {
	vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
	p3 += dot( p3, p3.yzx + 33.33 );
	return fract( ( p3.x + p3.y ) * p3.z );
}
mat2 rot2( float a ) { float c = cos( a ), s = sin( a ); return mat2( c, s, - s, c ); }
`;
