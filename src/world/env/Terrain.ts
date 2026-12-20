import * as THREE from 'three';
import { PALETTE } from '../../core/palette';
import { valueNoise2 } from '../../gfx/noise';
import type { Heightfield, Landcover } from './data';
import { NOISE_GLSL } from './glsl';
import type { TerrainPhoto } from './photo';

/*
 * GPU-displaced chunked terrain. Every chunk shares one grid template per LOD; heights come from an
 * R32F texture via texelFetch, so all LODs sample the exact grid points (no swimming) and switching
 * LOD is just swapping the geometry. Skirts hide T-junction cracks. Shading is driven by the landcover
 * raster (forest / farmland / meadow / scrub / paved / tracks), slope and multi-scale noise, with
 * per-pixel normals from a full-resolution normal map so even the coarse far LODs stay detailed.
 * Far forest (> ~150 m beyond the barrier) is raised ~17 m as a lumpy canopy.
 */

const CHUNK = 64;                    // cells per chunk side (512 m)
const STRIDES = [1, 2, 4, 8];
const SKIRT = 34;                    // m (canopy steps up to ~22 m between LODs)
const CANOPY_START = 150, CANOPY_FULL = 215;

export interface TerrainTextures {
  height: THREE.DataTexture;
  normal: THREE.DataTexture;
  landcover: THREE.DataTexture;
}

const ss = (e0: number, e1: number, x: number) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** raise the far forest into a canopy surface (hf.hd, hf.canopy) */
export function computeCanopy(hf: Heightfield, lc: Landcover) {
  const { nx, nz, x0, z0, cell } = hf;
  for (let i = 0; i < nz; i++) {
    const z = z0 + i * cell;
    for (let j = 0; j < nx; j++) {
      const x = x0 + j * cell;
      const forest = lc.sample(x, z, 0) / 255;
      if (forest < 0.2) continue;
      const ramp = ss(CANOPY_START, CANOPY_FULL, lc.sample(x, z, 3) * 2);
      if (ramp <= 0) continue;
      let paved = lc.sample(x, z, 2);
      if (paved < 200) paved = Math.max(paved, lc.sample(x + 7, z, 2), lc.sample(x - 7, z, 2), lc.sample(x, z + 7, 2), lc.sample(x, z - 7, 2));
      const open = 1 - ss(190, 240, paved);
      const w = ss(0.3, 0.7, forest) * ramp * open;
      if (w <= 0) continue;
      const k = i * nx + j;
      const ht = 17 + (valueNoise2(x / 45, z / 45, 3) - 0.5) * 9 + (valueNoise2(x / 14, z / 14, 5) - 0.5) * 4;
      hf.hd[k] += w * ht;
      hf.canopy[k] = w;
    }
  }
}

export function makeTerrainTextures(hf: Heightfield, lc: Landcover, anisotropy: number): TerrainTextures {
  const { nx, nz, cell } = hf;
  const height = new THREE.DataTexture(hf.hd, nx, nz, THREE.RedFormat, THREE.FloatType);
  height.minFilter = height.magFilter = THREE.NearestFilter;
  height.generateMipmaps = false;
  height.colorSpace = THREE.NoColorSpace;
  height.needsUpdate = true;

  const nrm = new Uint8Array(nx * nz * 4);
  const a = hf.hd;
  for (let i = 0; i < nz; i++) {
    const iu = Math.max(0, i - 1), id = Math.min(nz - 1, i + 1);
    for (let j = 0; j < nx; j++) {
      const jl = Math.max(0, j - 1), jr = Math.min(nx - 1, j + 1);
      const dx = (a[i * nx + jr] - a[i * nx + jl]) / ((jr - jl) * cell);
      const dz = (a[id * nx + j] - a[iu * nx + j]) / ((id - iu) * cell);
      const il = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
      const k = (i * nx + j) * 4;
      nrm[k] = Math.round((-dx * il * 0.5 + 0.5) * 255);
      nrm[k + 1] = Math.round((il * 0.5 + 0.5) * 255);
      nrm[k + 2] = Math.round((-dz * il * 0.5 + 0.5) * 255);
      nrm[k + 3] = Math.round(hf.canopy[i * nx + j] * 255);
    }
  }
  const normal = new THREE.DataTexture(nrm, nx, nz, THREE.RGBAFormat, THREE.UnsignedByteType);
  normal.minFilter = THREE.LinearMipmapLinearFilter;
  normal.magFilter = THREE.LinearFilter;
  normal.generateMipmaps = true;
  normal.anisotropy = anisotropy;
  normal.colorSpace = THREE.NoColorSpace;
  normal.needsUpdate = true;

  const landcover = new THREE.DataTexture(lc.data, lc.w, lc.h, THREE.RGBAFormat, THREE.UnsignedByteType);
  landcover.minFilter = THREE.LinearMipmapLinearFilter;
  landcover.magFilter = THREE.LinearFilter;
  landcover.generateMipmaps = true;
  landcover.anisotropy = anisotropy;
  landcover.colorSpace = THREE.NoColorSpace;
  landcover.premultiplyAlpha = false;
  landcover.needsUpdate = true;
  return { height, normal, landcover };
}

/** one grid template per LOD: positions (localX, skirtFlag, localZ) in meters */
function makeTemplate(stride: number, cell: number) {
  const n = CHUNK / stride;
  const side = n + 1;
  const pos: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) pos.push(j * stride * cell, 0, i * stride * cell);
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * side + j, b = a + 1, c = a + side, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  // skirts: duplicate the border ring with flag 1 (pushed down in the shader), both windings
  const ring: number[] = [];
  for (let j = 0; j <= n; j++) ring.push(j);
  for (let i = 1; i <= n; i++) ring.push(i * side + n);
  for (let j = n - 1; j >= 0; j--) ring.push(n * side + j);
  for (let i = n - 1; i >= 1; i--) ring.push(i * side);
  const base = pos.length / 3;
  for (const v of ring) pos.push(pos[v * 3], 1, pos[v * 3 + 2]);
  for (let k = 0; k < ring.length; k++) {
    const a = ring[k], b = ring[(k + 1) % ring.length];
    const a2 = base + k, b2 = base + ((k + 1) % ring.length);
    idx.push(a, b, b2, a, b2, a2, a, b2, b, a, a2, b2);
  }
  const position = new THREE.Float32BufferAttribute(pos, 3);
  const normal = new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3);
  const index = new THREE.Uint16BufferAttribute(idx, 1);
  return { position, normal, index };
}

const TERRAIN_VERT_PRE = /* glsl */ `
uniform sampler2D uHeight;
uniform sampler2D uNormalMap;
uniform vec4 uGrid;   // x0, z0, cell, skirt depth
uniform vec2 uGridN;  // nx, nz
#ifdef TERRAIN_LIT
varying vec3 vWPos;
#endif
ivec2 terrainCell( vec3 p ) {
	vec2 w = ( modelMatrix * vec4( p.x, 0.0, p.z, 1.0 ) ).xz;
	vec2 g = clamp( ( w - uGrid.xy ) / uGrid.z + 0.5, vec2( 0.0 ), uGridN - 1.0 );
	return ivec2( g );
}
`;

const TERRAIN_BEGIN = /* glsl */ `
ivec2 tgi = terrainCell( position );
float tHeight = texelFetch( uHeight, tgi, 0 ).r - position.y * uGrid.w;
vec2 tWorld = uGrid.xy + vec2( tgi ) * uGrid.z;
vec3 transformed = vec3( tWorld.x - modelMatrix[ 3 ].x, tHeight, tWorld.y - modelMatrix[ 3 ].z );
#ifdef TERRAIN_LIT
vWPos = vec3( tWorld.x, tHeight, tWorld.y );
#endif
`;

const TERRAIN_NORMAL = /* glsl */ `
vec3 objectNormal = texelFetch( uNormalMap, terrainCell( position ), 0 ).xyz * 2.0 - 1.0;
`;

const TERRAIN_FRAG_PRE = /* glsl */ `
uniform sampler2D uLandcover;
uniform vec4 uLc;          // x0, z0, 1/width(m), 1/height(m)
uniform sampler2D uNormalMap;
uniform vec4 uGrid;
uniform vec2 uGridN;
uniform sampler2D uNoise;
uniform vec3 cGrass;
uniform vec3 cGrassDry;
uniform vec3 cDirt;
uniform vec3 cForest;
uniform vec3 cFarm;
uniform vec3 cAsphalt;
uniform vec3 cCanopy;
uniform vec3 cRock;
uniform float uTreeDist;
varying vec3 vWPos;
${NOISE_GLSL}
`;

const TERRAIN_SHADE = /* glsl */ `
vec2 wxz = vWPos.xz;
vec4 lc = texture2D( uLandcover, ( wxz - uLc.xy ) * uLc.zw );
vec4 nmS = texture2D( uNormalMap, ( ( wxz - uGrid.xy ) / uGrid.z + 0.5 ) / uGridN );
vec3 tN = normalize( nmS.xyz * 2.0 - 1.0 );
float canopyW = smoothstep( 0.05, 0.6, nmS.a );
float camDist = length( vWPos - cameraPosition );

vec4 nA = texture2D( uNoise, wxz * ( 1.0 / 1500.0 ) );
vec4 nB = texture2D( uNoise, rot2( 0.7 ) * wxz * ( 1.0 / 210.0 ) );
vec4 nC = texture2D( uNoise, rot2( 1.9 ) * wxz * ( 1.0 / 33.0 ) );
vec4 nD = texture2D( uNoise, rot2( 2.6 ) * wxz * ( 1.0 / 5.7 ) );
vec4 nE = texture2D( uNoise, rot2( 4.1 ) * wxz * ( 1.0 / 1.13 ) );

float lcDist = lc.a * 510.0;
float forestW = smoothstep( 0.36, 0.64, lc.r + ( nC.r - 0.5 ) * 0.34 + ( nD.r - 0.5 ) * 0.12 );
float lcG = lc.g;
float farmW = smoothstep( 0.78, 0.92, lcG );
float scrubW = smoothstep( 0.46, 0.52, lcG ) * ( 1.0 - smoothstep( 0.6, 0.68, lcG ) );
float meadowW = smoothstep( 0.24, 0.32, lcG ) * ( 1.0 - smoothstep( 0.42, 0.47, lcG ) );
float lcB = lc.b;
float pavedW = smoothstep( 0.8, 0.95, lcB + ( nC.a - 0.5 ) * 0.1 );
float trackW = smoothstep( 0.53, 0.57, lcB ) * ( 1.0 - smoothstep( 0.63, 0.7, lcB ) );
float tSlope = 1.0 - tN.y;

// meadow / pasture (and untagged grassland)
float dry = smoothstep( 0.38, 0.78, nB.r * 0.65 + nC.r * 0.35 );
vec3 meadow = mix( cGrass, cGrassDry, dry * mix( 0.75, 0.45, meadowW ) );
meadow *= 0.84 + 0.32 * nD.r;
meadow *= mix( vec3( 0.94, 1.02, 0.9 ), vec3( 1.06, 1.0, 0.9 ), nA.a );
vec3 scrub = mix( cGrassDry * vec3( 0.8, 0.85, 0.7 ), cForest * 1.25, smoothstep( 0.35, 0.65, nD.a ) );

// farmland: warped field cells, each with a crop and a row direction
vec2 fc = wxz / 150.0 + ( nB.gb - 0.5 ) * 0.9;
vec2 fid = floor( fc );
float fh = hash12( fid );
vec3 crop = fh < 0.3 ? cFarm : fh < 0.55 ? vec3( 0.12, 0.2, 0.045 ) : fh < 0.78 ? cDirt * vec3( 0.95, 0.85, 0.8 ) : cGrassDry * vec3( 1.25, 1.12, 0.85 );
float ang = hash12( fid + 17.3 ) * 3.14159;
float rowC = dot( wxz, vec2( cos( ang ), sin( ang ) ) ) * ( 1.0 / 0.8 );
float rows = 0.5 + 0.5 * cos( rowC * 6.2831853 );
rows = mix( rows, 0.5, smoothstep( 0.2, 0.55, fwidth( rowC ) ) );
vec2 fEdge = abs( fract( fc ) - 0.5 );
float margin = smoothstep( 0.47, 0.495, max( fEdge.x, fEdge.y ) );
vec3 farm = crop * ( 0.84 + 0.22 * rows ) * ( 0.9 + 0.2 * nD.r );
farm = mix( farm, cGrass * 1.05, margin * 0.8 );

// forest floor; beyond the tree draw distance it reads as canopy from afar
vec3 floorC = cForest * ( 0.75 + 0.5 * nD.r ) * mix( vec3( 1.0 ), vec3( 1.18, 1.0, 0.82 ), nC.a );
floorC = mix( floorC, cCanopy * ( 0.7 + 0.6 * nC.r ), smoothstep( uTreeDist * 0.7, uTreeDist, camDist ) * 0.85 );

// car parks, commercial and industrial yards: paving with a few verges (residential land and farmyards are
// 'yards' in the landcover and stay grass); forest tracks
float pGreen = smoothstep( 0.5, 0.62, nC.a ) * 0.6;
// asphalt or gravel by area (210 m noise, so a car park is one or the other rather than 5 m blotches); the
// gravel tone stays near the gravel photo's own mean so the near-field detail does not brighten it
vec3 pave = mix( cAsphalt, vec3( 0.105, 0.088, 0.07 ), smoothstep( 0.45, 0.55, nB.g ) ) * ( 0.9 + 0.12 * nD.a ) * ( 0.92 + 0.16 * nE.r );
vec3 village = mix( pave, meadow * 1.08, pGreen );
vec3 trackC = mix( cDirt, cGrassDry, 0.25 ) * ( 0.8 + 0.3 * nD.r );

// steep ground
vec3 rockC = mix( cRock, cDirt, smoothstep( 0.3, 0.7, nC.r ) ) * ( 0.78 + 0.4 * nE.r );
float rockW = smoothstep( 0.17, 0.32, tSlope + ( nD.r - 0.5 ) * 0.12 ) * ( 1.0 - canopyW ) * ( 1.0 - pavedW )
	* mix( 1.0, 0.45, forestW * smoothstep( 40.0, 90.0, lcDist ) );

vec3 alb = mix( meadow, meadow * vec3( 0.95, 1.03, 0.92 ), meadowW );
alb = mix( alb, scrub, scrubW );
alb = mix( alb, farm, farmW );
alb = mix( alb, floorC, forestW );
alb = mix( alb, village, pavedW );
alb = mix( alb, trackC, trackW * ( 1.0 - forestW * 0.4 ) );
alb = mix( alb, rockC, rockW );
// right behind the barrier the ground matches the track's verge grass
float vergeW = 1.0 - smoothstep( 3.0, 11.0, lcDist + nD.r * 3.0 );
alb = mix( alb, cGrass * ( 0.9 + 0.2 * nD.r ), vergeW );

// far forest canopy: spruce stands darker and bluer, beech lighter
vec3 cTone = mix( cCanopy * vec3( 0.85, 0.95, 1.05 ), cCanopy * vec3( 1.35, 1.3, 0.95 ), smoothstep( 0.4, 0.62, nB.r ) );
vec3 canopyC = cTone * ( 0.55 + 0.75 * nC.r ) * ( 0.8 + 0.4 * nD.r );
alb = mix( alb, canopyC, canopyW );

alb *= 0.93 + 0.14 * nE.r;
diffuseColor.rgb = alb;
float tRough = mix( 0.94, 0.82, pavedW );

// detail normal from the noise gradients (lumpy crowns on the canopy)
vec2 bump = ( nC.gb - 0.5 ) * ( 0.22 + canopyW * 1.1 ) + ( nD.gb - 0.5 ) * ( 0.2 + canopyW * 0.7 ) + ( nE.gb - 0.5 ) * 0.18 * ( 1.0 - canopyW );
bump *= 1.0 - pavedW * 0.6;
vec3 tNd = normalize( tN + vec3( bump.x, 0.0, bump.y ) );
`;

// photo detail over the palette macro tone: texel / layer mean multiplies the procedural albedo, so the
// far field (and the track's verge, which uses the same palette) keeps its color while the near ground
// gets real grass, needles, leaf litter, dirt and rock (tri-planar on steep cuttings)
const PHOTO_PRE = /* glsl */ `
uniform highp sampler2DArray uPhotoA;
uniform highp sampler2DArray uPhotoN;
uniform vec3 uPhotoMean[ 9 ];
uniform float uPhotoTile[ 9 ];
void pChain( inout float w[ 9 ], float m, int L ) {
	for ( int i = 0; i < 9; i ++ ) w[ i ] *= 1.0 - m;
	if ( L >= 0 ) w[ L ] += m;
}
`;

const PHOTO_SHADE = /* glsl */ `
{
	vec2 pGx = dFdx( wxz ), pGy = dFdy( wxz );
	vec3 pGx3 = dFdx( vWPos ), pGy3 = dFdy( vWPos );
	float pNear = 1.0 - smoothstep( 240.0, 400.0, camDist );
	if ( pNear > 0.001 ) {
		float pw[ 9 ];
		for ( int i = 0; i < 9; i ++ ) pw[ i ] = 0.0;
		pw[ 0 ] = 1.0 - dry * 0.75; pw[ 1 ] = dry * 0.75;
		pChain( pw, scrubW, 2 );
		float pBare = ( fh >= 0.55 && fh < 0.78 ) ? 1.0 : 0.0;
		pChain( pw, farmW * ( 1.0 - pBare ), 1 );
		pChain( pw, farmW * pBare, 5 );
		float pLitter = smoothstep( 0.42, 0.62, nB.r );
		pChain( pw, forestW * ( 1.0 - pLitter ), 3 );
		pChain( pw, forestW * pLitter, 4 );
		pChain( pw, pavedW * ( 1.0 - pGreen ), 8 );
		pChain( pw, trackW * ( 1.0 - forestW * 0.4 ), 5 );
		float pMoss = smoothstep( 0.35, 0.65, nC.r + forestW * 0.3 );
		pChain( pw, rockW * ( 1.0 - pMoss ), 6 );
		pChain( pw, rockW * pMoss, 7 );
		pChain( pw, vergeW, 0 );
		pChain( pw, canopyW, - 1 );

		float pFar = smoothstep( 10.0, 60.0, camDist );
		mat2 pR = rot2( 0.61 );
		vec3 pTri = pow( abs( tN ), vec3( 6.0 ) );
		pTri /= dot( pTri, vec3( 1.0 ) );
		vec3 pDet = vec3( 0.0 ), pOff = vec3( 0.0 );
		float pRough = 0.0, pAo = 0.0, pSum = 0.0;
		for ( int i = 0; i < 9; i ++ ) {
			float wi = pw[ i ];
			if ( wi < 0.015 ) continue;
			float sc = 1.0 / uPhotoTile[ i ];
			float L = float( i );
			vec4 a = vec4( 0.0 );
			vec4 n = vec4( 0.5, 0.5, 0.9, 1.0 );
			if ( i == 6 || i == 7 ) {
				// rock: tri-planar, so cuttings are not smeared
				vec3 wp = vWPos * sc, gx = pGx3 * sc, gy = pGy3 * sc;
				vec4 aX = textureGrad( uPhotoA, vec3( wp.z, - wp.y, L ), vec2( gx.z, - gx.y ), vec2( gy.z, - gy.y ) );
				vec4 aY = textureGrad( uPhotoA, vec3( wp.x, wp.z, L ), gx.xz, gy.xz );
				vec4 aZ = textureGrad( uPhotoA, vec3( wp.x, - wp.y, L ), vec2( gx.x, - gx.y ), vec2( gy.x, - gy.y ) );
				a = aX * pTri.x + aY * pTri.y + aZ * pTri.z;
				vec4 nX = textureGrad( uPhotoN, vec3( wp.z, - wp.y, L ), vec2( gx.z, - gx.y ), vec2( gy.z, - gy.y ) );
				vec4 nY = textureGrad( uPhotoN, vec3( wp.x, wp.z, L ), gx.xz, gy.xz );
				vec4 nZ = textureGrad( uPhotoN, vec3( wp.x, - wp.y, L ), vec2( gx.x, - gx.y ), vec2( gy.x, - gy.y ) );
				n = nX * pTri.x + nY * pTri.y + nZ * pTri.z;
				vec2 ox = nX.xy * 2.0 - 1.0, oy = nY.xy * 2.0 - 1.0, oz = nZ.xy * 2.0 - 1.0;
				pOff += wi * 1.3 * ( vec3( 0.0, ox.y, ox.x ) * pTri.x + vec3( oy.x, 0.0, - oy.y ) * pTri.y + vec3( oz.x, oz.y, 0.0 ) * pTri.z );
			} else {
				if ( pFar < 0.99 ) {
					vec2 uv = wxz * sc;
					a += textureGrad( uPhotoA, vec3( uv, L ), pGx * sc, pGy * sc ) * ( 1.0 - pFar );
					vec4 nn = textureGrad( uPhotoN, vec3( uv, L ), pGx * sc, pGy * sc );
					n = mix( nn, n, pFar );
					vec2 o = nn.xy * 2.0 - 1.0;
					pOff += wi * ( 1.0 - pFar ) * vec3( o.x, 0.0, - o.y );
				}
				if ( pFar > 0.01 ) {
					// a second, larger and rotated repeat hides the tiling in the mid distance
					float s2 = sc * 0.29;
					a += textureGrad( uPhotoA, vec3( pR * wxz * s2 + 0.37, L ), pR * pGx * s2, pR * pGy * s2 ) * pFar;
				}
			}
			pDet += wi * a.rgb / uPhotoMean[ i ];
			pRough += wi * n.b;
			pAo += wi * n.a;
			pSum += wi;
		}
		float pRest = 1.0 - pSum;
		float pk = pNear * 0.92;
		diffuseColor.rgb *= mix( vec3( 1.0 ), clamp( pDet + vec3( pRest ), 0.08, 3.0 ), pk );
		diffuseColor.rgb *= mix( 1.0, pAo + pRest, 0.55 * pk );
		tRough = mix( tRough, pRough + pRest * tRough, pk );
		tNd = normalize( tNd + pOff * pNear );
	}
}
`;

export interface TerrainOptions {
  hf: Heightfield;
  lc: Landcover;
  tex: TerrainTextures;
  noise: THREE.Texture;
  /** photo ground layers; null keeps the procedural ground */
  photo?: TerrainPhoto | null;
}

export class Terrain {
  readonly group = new THREE.Group();
  readonly material: THREE.MeshStandardMaterial;
  readonly depthMaterial: THREE.MeshDepthMaterial;
  private readonly chunks: { mesh: THREE.Mesh; geos: THREE.BufferGeometry[]; minX: number; maxX: number; minZ: number; maxZ: number; lod: number }[] = [];
  private lodNear = 1100;
  readonly uniforms: Record<string, THREE.IUniform>;

  constructor(o: TerrainOptions) {
    const { hf, lc, tex } = o;
    this.group.name = 'terrain';
    const col = (hex: number) => new THREE.Color(hex);
    this.uniforms = {
      uHeight: { value: tex.height },
      uNormalMap: { value: tex.normal },
      uGrid: { value: new THREE.Vector4(hf.x0, hf.z0, hf.cell, SKIRT) },
      uGridN: { value: new THREE.Vector2(hf.nx, hf.nz) },
      uLandcover: { value: tex.landcover },
      uLc: { value: new THREE.Vector4(lc.x0, lc.z0, 1 / (lc.w * lc.cell), 1 / (lc.h * lc.cell)) },
      uNoise: { value: o.noise },
      cGrass: { value: col(PALETTE.grass) },
      cGrassDry: { value: col(PALETTE.grassDry) },
      cDirt: { value: col(PALETTE.dirt) },
      cForest: { value: col(PALETTE.forestFloor) },
      cFarm: { value: col(PALETTE.farmland) },
      cAsphalt: { value: col(PALETTE.asphalt) },
      cCanopy: { value: col(PALETTE.canopy) },
      cRock: { value: col(PALETTE.rock) },
      uTreeDist: { value: 2000 },
      uPhotoA: { value: o.photo?.albedo ?? null },
      uPhotoN: { value: o.photo?.detail ?? null },
      uPhotoMean: { value: o.photo?.means ?? [] },
      uPhotoTile: { value: o.photo?.tiles ?? [] },
    };
    const photo = !!o.photo;
    const U = this.uniforms;

    this.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
    this.material.name = 'terrain';
    this.material.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n#define TERRAIN_LIT\n' + TERRAIN_VERT_PRE)
        .replace('#include <beginnormal_vertex>', TERRAIN_NORMAL)
        .replace('#include <begin_vertex>', TERRAIN_BEGIN);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + TERRAIN_FRAG_PRE + (photo ? PHOTO_PRE : ''))
        .replace('#include <map_fragment>', TERRAIN_SHADE + (photo ? PHOTO_SHADE : ''))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n\tnormal = normalize( ( viewMatrix * vec4( tNd, 0.0 ) ).xyz );\n\tnonPerturbedNormal = normal;');
    };
    this.material.customProgramCacheKey = () => 'redline-terrain-2' + (photo ? 'p' : '');

    this.depthMaterial = new THREE.MeshDepthMaterial();
    this.depthMaterial.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + TERRAIN_VERT_PRE)
        .replace('#include <begin_vertex>', TERRAIN_BEGIN);
    };
    this.depthMaterial.customProgramCacheKey = () => 'redline-terrain-depth-1';

    const templates = STRIDES.map((s) => makeTemplate(s, hf.cell));
    const ncx = Math.ceil((hf.nx - 1) / CHUNK), ncz = Math.ceil((hf.nz - 1) / CHUNK);
    const size = CHUNK * hf.cell;
    for (let cz = 0; cz < ncz; cz++) {
      for (let cx = 0; cx < ncx; cx++) {
        const i0 = cz * CHUNK, j0 = cx * CHUNK;
        const [lo, hi] = hf.rangeOf(i0, j0, i0 + CHUNK, j0 + CHUNK);
        const wx = Math.min(size, (hf.nx - 1 - j0) * hf.cell), wz = Math.min(size, (hf.nz - 1 - i0) * hf.cell);
        const box = new THREE.Box3(new THREE.Vector3(0, lo - SKIRT, 0), new THREE.Vector3(wx, hi, wz));
        const sphere = box.getBoundingSphere(new THREE.Sphere());
        const geos = templates.map((t) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', t.position);
          g.setAttribute('normal', t.normal);
          g.setIndex(t.index);
          g.boundingBox = box.clone();
          g.boundingSphere = sphere.clone();
          return g;
        });
        const mesh = new THREE.Mesh(geos[STRIDES.length - 1], this.material);
        mesh.name = `terrain-${cx}-${cz}`;
        mesh.position.set(hf.x0 + j0 * hf.cell, 0, hf.z0 + i0 * hf.cell);
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.customDepthMaterial = this.depthMaterial;
        mesh.renderOrder = -1;
        this.group.add(mesh);
        this.chunks.push({
          mesh, geos, lod: STRIDES.length - 1,
          minX: mesh.position.x, maxX: mesh.position.x + wx, minZ: mesh.position.z, maxZ: mesh.position.z + wz,
        });
      }
    }
  }

  setBudget(lodNear: number, treeDistance: number) {
    this.lodNear = lodNear;
    this.uniforms.uTreeDist.value = treeDistance;
  }

  update(camera: THREE.Camera) {
    const px = camera.position.x, pz = camera.position.z;
    const n = this.lodNear;
    for (const c of this.chunks) {
      const dx = Math.max(c.minX - px, 0, px - c.maxX), dz = Math.max(c.minZ - pz, 0, pz - c.maxZ);
      const d = Math.hypot(dx, dz);
      // hysteresis: a chunk must move 6 % past a threshold before switching
      const want = (dd: number) => (dd < n ? 0 : dd < n * 2.2 ? 1 : dd < n * 4.5 ? 2 : 3);
      let lod = want(d);
      if (lod !== c.lod) {
        const lodH = want(lod > c.lod ? d * 0.94 : d * 1.06);
        if (lodH === c.lod) lod = c.lod;
      }
      if (lod !== c.lod) { c.lod = lod; c.mesh.geometry = c.geos[lod]; }
    }
  }

  get drawCalls() { return this.chunks.length; }
}

/** low-poly apron beyond the data extent so the world never ends in a cliff (fully hazed out) */
export function buildApron(hf: Heightfield): THREE.Mesh {
  const W = hf.width, D = hf.depth;
  const step = 64;
  const border: [number, number, number, number][] = []; // x, z, outward nx, nz
  const push = (x: number, z: number) => {
    const cx = hf.x0 + W / 2, cz = hf.z0 + D / 2;
    let ox = 0, oz = 0;
    if (x <= hf.x0 + 1e-3) ox = -1; else if (x >= hf.x0 + W - 1e-3) ox = 1;
    if (z <= hf.z0 + 1e-3) oz = -1; else if (z >= hf.z0 + D - 1e-3) oz = 1;
    if (ox === 0 && oz === 0) { ox = x - cx; oz = z - cz; }
    const l = Math.hypot(ox, oz);
    border.push([x, z, ox / l, oz / l]);
  };
  for (let x = 0; x < W; x += step) push(hf.x0 + x, hf.z0);
  for (let z = 0; z < D; z += step) push(hf.x0 + W, hf.z0 + z);
  for (let x = W; x > 0; x -= step) push(hf.x0 + x, hf.z0 + D);
  for (let z = D; z > 0; z -= step) push(hf.x0, hf.z0 + z);
  const rings = [0, 120, 300, 650, 1300, 2500, 4500, 7500, 11000];
  const nb = border.length, nr = rings.length;
  const pos = new Float32Array(nb * nr * 3);
  const colors = new Float32Array(nb * nr * 3);
  const forest = new THREE.Color(PALETTE.canopy), field = new THREE.Color(PALETTE.grassDry), meadow = new THREE.Color(PALETTE.grass);
  const tmp = new THREE.Color();
  let avg = 0;
  for (let k = 0; k < nb; k++) avg += hf.heightAt(border[k][0], border[k][1]);
  avg /= nb;
  for (let k = 0; k < nb; k++) {
    const [bx, bz, ox, oz] = border[k];
    const h0 = hf.bilinear(hf.hd, bx - ox * 2, bz - oz * 2);
    for (let r = 0; r < nr; r++) {
      const d = rings[r];
      const x = bx + ox * d, z = bz + oz * d;
      const t = Math.min(1, d / 3000);
      const hills = (valueNoise2(x / 1700, z / 1700, 11) - 0.5) * 260 + (valueNoise2(x / 520, z / 520, 12) - 0.5) * 80;
      const y = r === 0 ? h0 : h0 * (1 - t) + (avg + hills) * t + (valueNoise2(x / 300, z / 300, 13) - 0.5) * 30 * Math.min(1, d / 400) - (d * d) / (2 * 6.371e6);
      const i = (k * nr + r) * 3;
      pos[i] = x; pos[i + 1] = y; pos[i + 2] = z;
      const f = valueNoise2(x / 900, z / 900, 14);
      tmp.copy(f > 0.42 ? forest : f > 0.3 ? meadow : field).multiplyScalar(0.85 + 0.3 * valueNoise2(x / 200, z / 200, 15));
      colors[i] = tmp.r; colors[i + 1] = tmp.g; colors[i + 2] = tmp.b;
    }
  }
  const idx: number[] = [];
  for (let k = 0; k < nb; k++) {
    const k2 = (k + 1) % nb;
    for (let r = 0; r < nr - 1; r++) {
      const a = k * nr + r, b = k2 * nr + r, c = k * nr + r + 1, d = k2 * nr + r + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  mat.name = 'terrain-apron';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terrain-apron';
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  mesh.matrixAutoUpdate = false;
  return mesh;
}
