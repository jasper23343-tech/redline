import * as THREE from 'three';
import { getNoiseTexture, hash2, rng } from '../../gfx/noise';
import { FOREST } from '../../core/palette';
import type { Heightfield, Landcover } from './data';
import { ATLAS_H, ATLAS_W, CELL_ASPECT, type TreeAtlas } from './TreeAtlas';

/*
 * Instanced forest, one draw call per 256 m chunk for every species, distance-culled at
 * budget.treeDistance and frustum-culled by three. Two renderers share placement and chunking:
 *
 *  - impostors (default): one camera-facing quad per tree showing a view baked from a photo-scanned
 *    tree (8 views around, several variants per species). The two nearest views are cross-faded
 *    (dithered on low), lit with the baked normals + sun, translucent when back-lit, alpha-to-coverage
 *    with coverage kept through the mips, and a matching depth material so the shadows are leafy.
 *  - cards (fallback when the impostor atlases fail to load): three crossed procedural cards.
 */

const CHUNK = 256;
const KIND_SPRUCE = 0, KIND_BEECH = 1, KIND_BUSH = 2, KIND_YOUNG = 3;
const SP_FIR = 0, SP_BROAD = 1, SP_SAPLING = 2;

export interface ImpostorMeta {
  views: number; tileW: number; tileH: number; atlasW: number; atlasH: number;
  variants: { radius: number; yMin: number; height: number }[];
}
export interface ImpostorSpecies { albedo: THREE.Texture; normal: THREE.Texture; meta: ImpostorMeta }
/** fir (spruce stands), broadleaf (beech), sapling (bushes and the forest-edge wall) */
export type ImpostorSet = [ImpostorSpecies, ImpostorSpecies, ImpostorSpecies];

// ---------------------------------------------------------------------------------------------
// shared GLSL

const COMMON_VERT = /* glsl */ `
attribute vec4 iPos;   // x, y, z (chunk local), yaw
attribute vec4 iSize;  // width, height, code, seed
uniform float uTime;
uniform vec2 uWind;
uniform vec2 uFade;
uniform vec3 uViewPos;
uniform vec3 uFirTint;
uniform vec3 uBroadTint;
#ifdef TREE_LIT
varying vec2 vCrown;
varying vec3 vTint;
varying float vTransl;
varying vec3 vTreeW;
#endif
`;

const TRANSLUCENT = /* glsl */ `#include <lights_fragment_end>
	{
		vec3 tView = normalize( vTreeW - cameraPosition );
		float tBack = pow( clamp( dot( tView, uSunDirW ), 0.0, 1.0 ), 4.0 );
		reflectedLight.indirectDiffuse += diffuseColor.rgb * uSunLight * ( tBack * vTransl * 0.24 );
	}`;

// ---------------------------------------------------------------------------------------------
// impostor GLSL

const IMP_VERT = COMMON_VERT + /* glsl */ `
uniform vec4 uImpGrid[ 3 ]; // views, rows, 1/views, 1/rows
varying vec4 vImpUV;        // atlas uv in view k0 (xy) and k1 (zw)
varying vec4 vImpFrame;     // cos/sin of the world angle of view k0 (xy) and k1 (zw)
varying vec3 vImpB;         // x = weight of view k1, y = species, z = height fraction
`;

// computed first in main(): billboard axis toward the camera (the light camera in the shadow pass)
const IMP_AXIS = /* glsl */ `
vec3 tRoot = ( modelMatrix * vec4( iPos.xyz, 1.0 ) ).xyz;
vec2 tToC = cameraPosition.xz - tRoot.xz;
float tToL = length( tToC );
tToC = tToL > 1e-3 ? tToC / tToL : vec2( 0.0, 1.0 );
`;

const IMP_NORMAL = IMP_AXIS + /* glsl */ `
vec3 objectNormal = vec3( tToC.x, 0.0, tToC.y );
`;

const IMP_BEGIN = /* glsl */ `
#ifndef TREE_LIT
${IMP_AXIS}
#endif
float tFade = 1.0 - smoothstep( uFade.x, uFade.y, distance( tRoot.xz, uViewPos.xz ) );
vec3 tRight = vec3( tToC.y, 0.0, - tToC.x );
vec3 transformed = iPos.xyz + tRight * ( position.x * iSize.x ) + vec3( 0.0, position.y * iSize.y * tFade, 0.0 );
float tPh = iSize.w * 6.2831853;
transformed.xz += uWind * ( position.y * position.y * iSize.y * 0.009 )
	* ( sin( uTime * 1.07 + tPh ) * 0.62 + sin( uTime * 2.31 + tPh * 3.1 ) * 0.24 + 0.35 );

float tSp = floor( iSize.z * 0.25 + 0.01 );
float tVar = iSize.z - tSp * 4.0;
vec4 tG = uImpGrid[ int( tSp ) ];
// camera direction in the tree's own (yawed) frame -> the two nearest baked views
float tF = mod( ( atan( tToC.x, tToC.y ) - iPos.w ) * 0.15915494 * tG.x, tG.x );
float tK0 = floor( tF );
float tK1 = mod( tK0 + 1.0, tG.x );
vec2 tQ = vec2( position.x + 0.5, position.y );
float tRow = ( tVar + 1.0 - tQ.y ) * tG.w;
vImpUV = vec4( ( tK0 + tQ.x ) * tG.z, tRow, ( tK1 + tQ.x ) * tG.z, tRow );
float tA0 = tK0 * 6.2831853 * tG.z + iPos.w, tA1 = tK1 * 6.2831853 * tG.z + iPos.w;
vImpFrame = vec4( cos( tA0 ), sin( tA0 ), cos( tA1 ), sin( tA1 ) );
vImpB = vec3( smoothstep( 0.2, 0.8, tF - tK0 ), tSp, tQ.y );
#ifdef TREE_LIT
vCrown = vec2(position.x, iSize.w);
float tR = fract( iSize.w * 7.31 ), tL = fract( iSize.w * 3.17 );
vec3 tA = tSp < 0.5 ? vec3( 0.62, 0.74, 0.86 ) : tSp < 1.5 ? vec3( 0.57, 0.76, 0.78 ) : vec3( 0.86, 0.95, 0.9 );
vec3 tB = tSp < 0.5 ? vec3( 0.8, 0.88, 0.9 ) : tSp < 1.5 ? vec3( 0.82, 0.94, 0.88 ) : vec3( 1.05, 1.08, 0.92 );
vTint = mix( tA, tB, tR ) * ( 0.72 + 0.31 * tL ) * ( tSp < 0.5 ? uFirTint : tSp < 1.5 ? uBroadTint : vec3( 1.0 ) );
vTransl = ( tSp < 0.5 ? 0.3 : tSp < 1.5 ? 0.65 : 0.45 ) * ( 0.3 + 0.7 * position.y );
vTreeW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
#endif
`;

const IMP_FRAG_PRE = /* glsl */ `
uniform sampler2D uImpA0;
uniform sampler2D uImpA1;
uniform sampler2D uImpA2;
varying vec4 vImpUV;
varying vec4 vImpFrame;
varying vec3 vImpB;
vec4 impAlbedo( float sp, vec2 uv, vec2 dx, vec2 dy ) {
	if ( sp < 0.5 ) return textureGrad( uImpA0, uv, dx, dy );
	if ( sp < 1.5 ) return textureGrad( uImpA1, uv, dx, dy );
	return textureGrad( uImpA2, uv, dx, dy );
}
vec2 impSize( float sp ) {
	if ( sp < 0.5 ) return vec2( textureSize( uImpA0, 0 ) );
	if ( sp < 1.5 ) return vec2( textureSize( uImpA1, 0 ) );
	return vec2( textureSize( uImpA2, 0 ) );
}
float impDither( vec2 p ) {
	vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
	p3 += dot( p3, p3.yzx + 33.33 );
	return fract( ( p3.x + p3.y ) * p3.z );
}
`;

const IMP_FRAG_LIT_PRE = /* glsl */ `
uniform sampler2D uCanopyDetail;
varying vec2 vCrown;
uniform sampler2D uImpN0;
uniform sampler2D uImpN1;
uniform sampler2D uImpN2;
uniform vec3 uSunDirW;
uniform vec3 uSunLight;
varying vec3 vTint;
varying float vTransl;
varying vec3 vTreeW;
vec3 impNormalW( float sp, vec2 uv, vec2 dx, vec2 dy, vec2 cs ) {
	vec4 packedNormal = ( sp < 0.5 ? textureGrad( uImpN0, uv, dx, dy ) : sp < 1.5 ? textureGrad( uImpN1, uv, dx, dy ) : textureGrad( uImpN2, uv, dx, dy ) );
	// Atlas backgrounds are transparent black. Decode after dividing by coverage,
	// otherwise filtered silhouettes acquire downward-facing normals.
	vec3 n = clamp(packedNormal.xyz / max(.05,packedNormal.a),0.,1.) * 2.0 - 1.0;
	// baked in that view's camera frame: right = ( cos a, 0, -sin a ), up, toward camera = ( sin a, 0, cos a )
	return n.x * vec3( cs.x, 0.0, - cs.y ) + vec3( 0.0, n.y, 0.0 ) + n.z * vec3( cs.y, 0.0, cs.x );
}
`;

// sample (shared by the lit and depth materials); sets diffuseColor and iPick / iDx / iDy
const IMP_SAMPLE = /* glsl */ `
vec2 iDx = dFdx( vImpUV.xy ), iDy = dFdy( vImpUV.xy );
float iW = vImpB.x;
#ifdef IMP_DITHER
	float iPick = step( impDither( gl_FragCoord.xy ), iW );
	vec4 iAl = impAlbedo( vImpB.y, iPick > 0.5 ? vImpUV.zw : vImpUV.xy, iDx, iDy );
#else
	float iPick = iW;
	vec4 iAl = impAlbedo( vImpB.y, vImpUV.xy, iDx, iDy );
	if ( iW > 0.002 ) iAl = mix( iAl, impAlbedo( vImpB.y, vImpUV.zw, iDx, iDy ), iW );
#endif
{
	// keep the coverage of thin needles and twigs in the small mips
	vec2 iTs = impSize( vImpB.y );
	vec2 a = iDx * iTs, b = iDy * iTs;
	float iMip = max( 0.0, 0.5 * log2( max( dot( a, a ), dot( b, b ) ) ) );
	// Empty atlas texels are black. Undo the loss of light as the GPU averages
    // them into branch edges, and keep some gaps between distant boughs.
    // Limit compensation at the silhouette to avoid a glowing yellow rim.
    iAl.rgb /= max(.53, mix(1., iAl.a, .66));
    iAl.a *= 1.0 + min(iMip,4.) * .135;
}
diffuseColor = vec4( iAl.rgb, iAl.a );
`;

const IMP_LIT_COLOR = IMP_SAMPLE + /* glsl */ `
// Tree-local branching detail survives the change between atlas views.
vec2 canopyUV = vec2(vCrown.x,vImpB.z) + vec2(vCrown.y*9.,vCrown.y*13.);
vec4 canopy = texture2D(uCanopyDetail,canopyUV * vec2(.29,.62));
float bough = smoothstep(.28,.72,.76*canopy.r+.24*canopy.a);
diffuseColor.rgb *= mix(.55,1.22,bough);
diffuseColor.rgb *= vTint * mix( vec3(.32,.38,.33), vec3(.79,.93,.94), smoothstep( 0.0, 0.82, vImpB.z ) );
`;

const IMP_LIT_NORMAL = /* glsl */ `#include <normal_fragment_begin>
{
#ifdef IMP_DITHER
	vec3 wN = iPick > 0.5 ? impNormalW( vImpB.y, vImpUV.zw, iDx, iDy, vImpFrame.zw ) : impNormalW( vImpB.y, vImpUV.xy, iDx, iDy, vImpFrame.xy );
#else
	vec3 wN = impNormalW( vImpB.y, vImpUV.xy, iDx, iDy, vImpFrame.xy );
	if ( iW > 0.002 ) wN = mix( wN, impNormalW( vImpB.y, vImpUV.zw, iDx, iDy, vImpFrame.zw ), iW );
#endif
	// a little rounded-crown volume under the baked detail, so the far side is not flat black
	vec3 toCam = normalize( vec3( cameraPosition.x - vTreeW.x, 0.0, cameraPosition.z - vTreeW.z ) );
	// Bend the lighting normal around the silhouette and down under each bough.
    float arc = clamp(vCrown.x * 2.6, -.96, .96);
    vec3 side = vec3(toCam.z,0.,-toCam.x);
    vec3 crown = toCam * sqrt(1.-arc*arc) + side * arc;
    wN = normalize( normalize(wN)*.5 + crown*.55 + vec3(0.,.07+.34*bough,0.) );
	normal = normalize( ( viewMatrix * vec4( wN, 0.0 ) ).xyz );
	nonPerturbedNormal = normal;
}`;

// ---------------------------------------------------------------------------------------------
// card GLSL (fallback)

const CARD_VERT = COMMON_VERT + /* glsl */ `
uniform vec4 uAtlas[ 4 ];
`;

const CARD_UV = /* glsl */ `
#include <uv_vertex>
vec4 tAtlas = uAtlas[ int( iSize.z + 0.5 ) ];
vMapUv = tAtlas.xy + uv * tAtlas.zw;
`;

const CARD_NORMAL = /* glsl */ `
float tc0 = cos( iPos.w ), ts0 = sin( iPos.w );
vec3 tbn = vec3( position.x * 1.8, ( position.y - 0.36 ) * 1.1 + 0.28, position.z * 1.8 );
vec3 objectNormal = normalize( vec3( tc0 * tbn.x - ts0 * tbn.z, tbn.y, ts0 * tbn.x + tc0 * tbn.z ) );
`;

const CARD_BEGIN = /* glsl */ `
float tc = cos( iPos.w ), ts = sin( iPos.w );
vec3 tRoot = ( modelMatrix * vec4( iPos.xyz, 1.0 ) ).xyz;
float tFade = 1.0 - smoothstep( uFade.x, uFade.y, distance( tRoot.xz, uViewPos.xz ) );
vec3 tp = position;
tp.xz *= iSize.x;
tp.y *= iSize.y * tFade;
tp.xz = vec2( tc * tp.x - ts * tp.z, ts * tp.x + tc * tp.z );
float tPh = iSize.w * 6.2831853;
float tSw = position.y * position.y * iSize.y * 0.014;
tp.xz += uWind * tSw * ( sin( uTime * 1.07 + tPh ) * 0.62 + sin( uTime * 2.31 + tPh * 3.1 ) * 0.24 + 0.35 );
vec3 transformed = tp + iPos.xyz;
#ifdef TREE_LIT
int tKind = int( iSize.z + 0.5 );
vec3 tA = tKind == 0 ? vec3( 0.8, 0.88, 0.92 ) : tKind == 1 ? vec3( 0.86, 0.94, 0.72 ) : vec3( 0.84, 0.9, 0.74 );
vec3 tB = tKind == 0 ? vec3( 1.04, 1.08, 1.02 ) : tKind == 1 ? vec3( 1.18, 1.12, 0.86 ) : vec3( 1.16, 1.1, 0.84 );
vTint = mix( tA, tB, fract( iSize.w * 7.31 ) ) * ( 0.76 + 0.38 * fract( iSize.w * 3.17 ) );
vTransl = ( tKind == 0 ? 0.22 : 0.6 ) * ( 0.25 + 0.75 * position.y );
vTreeW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
#endif
`;

const CARD_ALPHA_MIP = /* glsl */ `
#include <map_fragment>
{
	vec2 tdx = dFdx( vMapUv * uAtlasSize ), tdy = dFdy( vMapUv * uAtlasSize );
	float tMip = max( 0.0, 0.5 * log2( max( dot( tdx, tdx ), dot( tdy, tdy ) ) ) );
	diffuseColor.a *= 1.0 + tMip * 0.3;
}
`;

const CARD_FRAG_PRE = /* glsl */ `
uniform vec2 uAtlasSize;
uniform vec3 uSunDirW;
uniform vec3 uSunLight;
varying vec3 vTint;
varying float vTransl;
varying vec3 vTreeW;
`;

// ---------------------------------------------------------------------------------------------

export interface ForestOptions {
  inClub: (x:number,z:number)=>boolean;
  hf: Heightfield;
  lc: Landcover;
  trees: Float32Array;
  /** procedural card atlas (fallback) */
  atlas: TreeAtlas | null;
  /** baked impostors; when set they replace the cards */
  impostors: ImpostorSet | null;
  sunDirW: THREE.Vector3;
  sunLight: THREE.Vector3;
}

interface Chunk { mesh: THREE.Mesh; minX: number; maxX: number; minZ: number; maxZ: number; count: number }

export class Forest {
  readonly group = new THREE.Group();
  readonly material: THREE.MeshStandardMaterial;
  readonly depthMaterial: THREE.MeshDepthMaterial;
  readonly uniforms: Record<string, THREE.IUniform>;
  readonly chunks: Chunk[] = [];
  readonly mode: 'impostor' | 'cards';
  instanceCount = 0;
  private treeDistance = 2000;
  private dither = false;
  private readonly base: THREE.BufferGeometry;

  constructor(o: ForestOptions) {
    this.group.name = 'forest';
    const imp = o.impostors;
    this.mode = imp ? 'impostor' : 'cards';
    this.uniforms = {
      uTime: { value: 0 },
      uWind: { value: new THREE.Vector2(0.85, 0.45) },
      uFade: { value: new THREE.Vector2(1700, 2000) },
      uViewPos: { value: new THREE.Vector3() },
      uSunDirW: { value: o.sunDirW },
      uSunLight: { value: o.sunLight },
      uFirTint: { value: new THREE.Vector3(...FOREST.fir) },
      uBroadTint: { value: new THREE.Vector3(...FOREST.broad) },
    };
    const U = this.uniforms;

    if (imp) {
      Object.assign(U, {
        uCanopyDetail: { value: getNoiseTexture() },
        uImpGrid: { value: imp.map((s) => new THREE.Vector4(s.meta.views, s.meta.variants.length, 1 / s.meta.views, 1 / s.meta.variants.length)) },
        uImpA0: { value: imp[0].albedo }, uImpA1: { value: imp[1].albedo }, uImpA2: { value: imp[2].albedo },
        uImpN0: { value: imp[0].normal }, uImpN1: { value: imp[1].normal }, uImpN2: { value: imp[2].normal },
      });
      this.material = new THREE.MeshStandardMaterial({
        alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.82, metalness: 0, envMapIntensity: 0.8,
      });
      this.material.name = 'forest-impostor';
      this.material.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        const dither = this.dither ? '#define IMP_DITHER\n' : '';
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\n#define TREE_LIT\n' + IMP_VERT)
          .replace('#include <beginnormal_vertex>', IMP_NORMAL)
          .replace('#include <begin_vertex>', IMP_BEGIN);
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\n' + dither + IMP_FRAG_PRE + IMP_FRAG_LIT_PRE)
          .replace('#include <map_fragment>', IMP_LIT_COLOR)
          .replace('#include <normal_fragment_begin>', IMP_LIT_NORMAL)
          .replace('#include <lights_fragment_end>', TRANSLUCENT);
      };
      this.material.customProgramCacheKey = () => 'redline-forest-imp-1' + (this.dither ? 'd' : 'a');

      this.depthMaterial = new THREE.MeshDepthMaterial({ alphaTest: 0.38, side: THREE.DoubleSide });
      this.depthMaterial.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\n' + IMP_VERT)
          .replace('#include <begin_vertex>', IMP_BEGIN);
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\n#define IMP_DITHER\n' + IMP_FRAG_PRE)
          .replace('#include <map_fragment>', IMP_SAMPLE);
      };
      this.depthMaterial.customProgramCacheKey = () => 'redline-forest-imp-depth-1';

      // one quad, x in [-0.5, 0.5], base on the ground
      this.base = new THREE.BufferGeometry();
      this.base.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
      this.base.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
      this.base.setIndex([0, 1, 2, 2, 1, 3]);
    } else {
      const atlas = o.atlas;
      if (!atlas) throw new Error('forest needs impostors or a card atlas');
      Object.assign(U, {
        uAtlas: { value: atlas.rects },
        uAtlasSize: { value: new THREE.Vector2(ATLAS_W, ATLAS_H) },
      });
      this.material = new THREE.MeshStandardMaterial({
        map: atlas.texture, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.86, metalness: 0, envMapIntensity: 0.85,
      });
      this.material.name = 'forest';
      this.material.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\n#define TREE_LIT\n' + CARD_VERT)
          .replace('#include <uv_vertex>', CARD_UV)
          .replace('#include <beginnormal_vertex>', CARD_NORMAL)
          .replace('#include <begin_vertex>', CARD_BEGIN);
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\n' + CARD_FRAG_PRE)
          .replace('#include <map_fragment>', CARD_ALPHA_MIP + '\ndiffuseColor.rgb *= vTint * mix(vec3(.52,.6,.52),vec3(1.09,1.05,.94),smoothstep(.0,.6,vTransl));')
          // cards are double sided but the bent normal must not flip on back faces
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n\tnormal = normalize( vNormal );\n\tnonPerturbedNormal = normal;')
          .replace('#include <lights_fragment_end>', TRANSLUCENT);
      };
      this.material.customProgramCacheKey = () => 'redline-forest-1';

      this.depthMaterial = new THREE.MeshDepthMaterial({ map: atlas.texture, alphaTest: 0.42, side: THREE.DoubleSide });
      this.depthMaterial.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\n' + CARD_VERT)
          .replace('#include <uv_vertex>', CARD_UV)
          .replace('#include <begin_vertex>', CARD_BEGIN);
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform vec2 uAtlasSize;')
          .replace('#include <map_fragment>', CARD_ALPHA_MIP);
      };
      this.depthMaterial.customProgramCacheKey = () => 'redline-forest-depth-1';

      // three vertical cards at 60 degrees, base at y = 0, unit size
      const pos: number[] = [], uv: number[] = [], nrm: number[] = [], idx: number[] = [];
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5;
        const b = pos.length / 3;
        pos.push(-c, 0, -s, c, 0, s, -c, 1, -s, c, 1, s);
        uv.push(0, 0, 1, 0, 0, 1, 1, 1);
        nrm.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
        idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
      }
      this.base = new THREE.BufferGeometry();
      this.base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      this.base.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      this.base.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      this.base.setIndex(idx);
    }
  }

  /**
   * Alpha-to-coverage needs MSAA. `dither` picks one impostor view per pixel instead of blending two: cheaper,
   * but a tree half way between two views turns into a stipple, which temporal AA smears into a ghost.
   */
  setMSAA(on: boolean, dither = !on) {
    dither = this.mode === 'impostor' && dither;
    if (this.material.alphaToCoverage !== on || this.dither !== dither) {
      this.material.alphaToCoverage = on;
      this.dither = dither;
      this.material.needsUpdate = true;
    }
  }

  setDistance(d: number) {
    this.treeDistance = d;
    (this.uniforms.uFade.value as THREE.Vector2).set(d * 0.84, d);
  }

  addChunk(cx: number, cz: number, x0: number, z0: number, iPos: Float32Array, iSize: Float32Array, count: number) {
    const g = new THREE.InstancedBufferGeometry();
    for (const k of ['position', 'uv', 'normal']) {
      const a = this.base.getAttribute(k);
      if (a) g.setAttribute(k, a);
    }
    g.setIndex(this.base.getIndex());
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 4));
    g.setAttribute('iSize', new THREE.InstancedBufferAttribute(iSize, 4));
    g.instanceCount = count;
    let lo = Infinity, hi = -Infinity, rmax = 0;
    for (let i = 0; i < count; i++) {
      const y = iPos[i * 4 + 1];
      lo = Math.min(lo, y); hi = Math.max(hi, y + iSize[i * 4 + 1]);
      rmax = Math.max(rmax, iSize[i * 4] * 0.5);
    }
    const half = CHUNK / 2 + rmax + 2;
    const box = new THREE.Box3(new THREE.Vector3(-half, lo, -half), new THREE.Vector3(half, hi + 2, half));
    g.boundingBox = box;
    g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(g, this.material);
    mesh.name = `forest-${cx}-${cz}`;
    mesh.position.set(x0, 0, z0);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.customDepthMaterial = this.depthMaterial;
    mesh.renderOrder = -2; // forest walls first: the expensive terrain shader behind them is depth-rejected
    this.group.add(mesh);
    this.chunks.push({ mesh, minX: x0 - CHUNK / 2, maxX: x0 + CHUNK / 2, minZ: z0 - CHUNK / 2, maxZ: z0 + CHUNK / 2, count });
    this.instanceCount += count;
  }

  update(dt: number, camera: THREE.Camera) {
    this.uniforms.uTime.value += dt;
    (this.uniforms.uViewPos.value as THREE.Vector3).copy(camera.position);
    const px = camera.position.x, pz = camera.position.z, D = this.treeDistance;
    for (const c of this.chunks) {
      const dx = Math.max(c.minX - px, 0, px - c.maxX), dz = Math.max(c.minZ - pz, 0, pz - c.maxZ);
      c.mesh.visible = dx * dx + dz * dz < D * D;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// placement

/** per-tree record before chunking; `code` = card kind, or species * 4 + variant for impostors */
interface TreeInst { x: number; z: number; y: number; w: number; h: number; code: number; rot: number; seed: number }

type Placer = (x: number, z: number, kind: number, scale: number, seed: number) => TreeInst | null;

function canopyCovers(hf: Heightfield, x: number, z: number, h: number): boolean {
  const k = Math.round((z - hf.z0) / hf.cell) * hf.nx + Math.round((x - hf.x0) / hf.cell);
  const ground = hf.h[k], disp = hf.hd[k];
  return ground !== undefined && disp !== undefined && disp - ground > h * 0.8; // inside the far canopy surface
}

function cardPlacer(hf: Heightfield, lc: Landcover): Placer {
  return (x, z, kind, scale, seed) => {
    let h: number, w: number;
    const j = 0.82 + 0.36 * hash2(Math.floor(x * 10), Math.floor(z * 10), 5);
    if (kind === KIND_SPRUCE) { h = 25 * scale * j; w = h * 0.38; }
    else if (kind === KIND_BEECH) { h = 19.5 * scale * j; w = h * 0.62; }
    else if (kind === KIND_BUSH) { h = 2.2 * scale * j; w = h * CELL_ASPECT[2] * (0.8 + 0.4 * seed); }
    else { h = 6.5 * scale * j; w = h * CELL_ASPECT[3] * (0.85 + 0.3 * seed); }
    // never overhang the barrier by more than a meter: narrow first, then shrink
    const maxHalf = lc.distBeyondBarrier(x, z) + 1.0;
    if (w * 0.5 > maxHalf) {
      const f = maxHalf / (w * 0.5);
      if (f >= 0.6) w *= f;
      else { w *= f; h *= f / 0.6; }
      if (h < 1.2) return null;
    }
    if (canopyCovers(hf, x, z, h)) return null;
    return { x, z, y: hf.heightAt(x, z) - 0.3, w, h, code: kind, rot: seed * Math.PI * 2, seed };
  };
}

function impostorPlacer(hf: Heightfield, lc: Landcover, imp: ImpostorSet): Placer {
  return (x, z, kind, scale, seed) => {
    const j = 0.92 + 0.16 * hash2(Math.floor(x * 10), Math.floor(z * 10), 5);
    const r2 = hash2(Math.floor(x * 7), Math.floor(z * 7), 9);
    let sp: number, variant: number, h: number, squash: number;
    if (kind === KIND_SPRUCE) {
      sp = SP_FIR; variant = r2 < 0.1 ? 0 : r2 < 0.55 ? 1 : 2;
      h = THREE.MathUtils.clamp(25 * scale * j, 16, 34); squash = 0.72 + 0.25 * seed;
    } else if (kind === KIND_BEECH) {
      sp = SP_BROAD; variant = 0;
      h = THREE.MathUtils.clamp(19.5 * scale * j, 13, 26); squash = 0.73 + 0.26 * seed;
    } else if (kind === KIND_BUSH) {
      sp = SP_SAPLING; variant = Math.floor(r2 * 3);
      h = 1.5 + 2.5 * THREE.MathUtils.clamp((scale - 0.6) / 0.8, 0, 1) * j; squash = 1.15;
    } else { // young trees of the forest edge: any height given by `scale` (m)
      sp = SP_SAPLING; variant = Math.floor(r2 * 3);
      h = scale; squash = 1.05;
    }
    const m = imp[sp].meta, v = m.variants[Math.min(variant, m.variants.length - 1)];
    let w = h * (m.tileW / m.tileH) * squash;
    // crown half-width; never overhang the barrier by more than a meter
    const crown = (v.radius / v.height) * h * squash;
    const maxHalf = lc.distBeyondBarrier(x, z) + 1.0;
    if (crown > maxHalf) {
      const f = maxHalf / crown;
      if (f >= 0.55) w *= f;
      else { w *= 0.55; h *= f / 0.55; w *= f / 0.55; }
      if (h < 1.2) return null;
    }
    if (canopyCovers(hf, x, z, h)) return null;
    return { x, z, y: hf.heightAt(x, z) - Math.max(.32, h * .042), w, h, code: sp * 4 + Math.min(variant, m.variants.length - 1), rot: seed * Math.PI * 2, seed };
  };
}

/** saplings, young trees and shrubs where the forest faces the circuit, so the wall is dense to the ground */
function edgeUndergrowth(lc: Landcover, place: Placer, impostors: boolean, out: TreeInst[]) {
  const R = rng(1234);
  const d = lc.data;
  for (let py = 0; py < lc.h; py++) {
    for (let px = 0; px < lc.w; px++) {
      const k = (py * lc.w + px) * 4;
      const a = d[k + 3];
      if (a < 1 || a > 11 || d[k] < 150 || d[k + 2] > 100) continue;
      const bx = lc.x0 + px * lc.cell, bz = lc.z0 + py * lc.cell;
      const n = impostors ? (a <= 5 ? 3 : 2) : (a <= 5 ? 2 : 1);
      for (let m = 0; m < n; m++) {
        const x = bx + R() * lc.cell, z = bz + R() * lc.cell;
        const r = R();
        let t: TreeInst | null;
        if (impostors) {
          if (lc.distBeyondBarrier(x, z) < 4) continue;
          if (r < 0.55) t = place(x, z, KIND_YOUNG, 1.6 + R() * 2.9, R());
          else if (r < 0.85) t = place(x, z, KIND_YOUNG, 4.5 + R() * 3.5, R());
          else t = place(x, z, R() < 0.6 ? KIND_SPRUCE : KIND_BEECH, 0.42 + R() * 0.2, R());
        } else {
          if (r < 0.55) t = place(x, z, KIND_BUSH, 0.7 + R() * 0.75, R());
          else if (r < 0.85) t = place(x, z, KIND_YOUNG, 0.6 + R() * 0.7, R());
          else t = place(x, z, R() < 0.55 ? KIND_SPRUCE : KIND_BEECH, 0.28 + R() * 0.25, R());
        }
        if (t) out.push(t);
      }
    }
  }
}

export async function buildForest(o: ForestOptions, progress: (f: number) => void): Promise<Forest> {
  const forest = new Forest(o);
  const { hf, lc, trees } = o;
  const imp = forest.mode === 'impostor' && o.impostors;
  const makeTree = imp ? impostorPlacer(hf, lc, imp) : cardPlacer(hf, lc);
  const place: Placer = (x,z,kind,scale,seed) => o.inClub(x,z) ? null : makeTree(x,z,kind,scale,seed);
  const insts: TreeInst[] = [];
  const n = trees.length >> 2;
  for (let i = 0; i < n; i++) {
    const x = trees[i * 4], z = trees[i * 4 + 1], s = trees[i * 4 + 2], kind = trees[i * 4 + 3] | 0;
    const t = place(x, z, kind === 2 ? KIND_BUSH : kind === 1 ? KIND_BEECH : KIND_SPRUCE, s, hash2(i, 77, 1));
    if (t) insts.push(t);
    if ((i & 32767) === 32767) { progress(0.4 * i / n); await yieldFrame(); }
  }
  edgeUndergrowth(lc, place, !!imp, insts);
  progress(0.5);
  await yieldFrame();

  // bucket by chunk
  const ncx = Math.ceil(hf.width / CHUNK), ncz = Math.ceil(hf.depth / CHUNK);
  const counts = new Uint32Array(ncx * ncz);
  const cell = new Uint32Array(insts.length);
  for (let i = 0; i < insts.length; i++) {
    const t = insts[i];
    const cx = Math.max(0, Math.min(ncx - 1, Math.floor((t.x - hf.x0) / CHUNK)));
    const cz = Math.max(0, Math.min(ncz - 1, Math.floor((t.z - hf.z0) / CHUNK)));
    cell[i] = cz * ncx + cx;
    counts[cell[i]]++;
  }
  const starts = new Uint32Array(ncx * ncz + 1);
  for (let c = 0; c < ncx * ncz; c++) starts[c + 1] = starts[c] + counts[c];
  const order = new Uint32Array(insts.length);
  const fill = starts.slice(0, ncx * ncz);
  for (let i = 0; i < insts.length; i++) order[fill[cell[i]]++] = i;

  let done = 0;
  for (let c = 0; c < ncx * ncz; c++) {
    const cnt = counts[c];
    if (!cnt) continue;
    const cx = c % ncx, cz = (c / ncx) | 0;
    const ox = hf.x0 + (cx + 0.5) * CHUNK, oz = hf.z0 + (cz + 0.5) * CHUNK;
    const iPos = new Float32Array(cnt * 4), iSize = new Float32Array(cnt * 4);
    for (let k = 0; k < cnt; k++) {
      const t = insts[order[starts[c] + k]];
      iPos[k * 4] = t.x - ox; iPos[k * 4 + 1] = t.y; iPos[k * 4 + 2] = t.z - oz; iPos[k * 4 + 3] = t.rot;
      iSize[k * 4] = t.w; iSize[k * 4 + 1] = t.h; iSize[k * 4 + 2] = t.code; iSize[k * 4 + 3] = t.seed;
    }
    forest.addChunk(cx, cz, ox, oz, iPos, iSize, cnt);
    done += cnt;
    if (forest.chunks.length % 48 === 0) { progress(0.5 + 0.5 * done / insts.length); await yieldFrame(); }
  }
  progress(1);
  return forest;
}

export function yieldFrame(): Promise<void> {
  return new Promise((r) => setTimeout(r, 0));
}
