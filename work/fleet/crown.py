src=open('work/fleet/skies.py',encoding='utf-8-sig').read()
exec(src[:src.index("edit('gfx/Weather")].replace('p.read_bytes().decode()', "p.read_text(encoding='utf8')"))
edit('world/env/Forest.ts',("import { hash2, rng }","import { getNoiseTexture, hash2, rng }"),
('varying vec3 vTint;', 'varying vec2 vCrown;\nvarying vec3 vTint;'),
('float tR = fract( iSize.w', 'vCrown = vec2(position.x, iSize.w);\nfloat tR = fract( iSize.w'),
('uniform sampler2D uImpN0;', 'uniform sampler2D uCanopyDetail;\nvarying vec2 vCrown;\nuniform sampler2D uImpN0;'),
('        uImpGrid: {','        uCanopyDetail: { value: getNoiseTexture() },\n        uImpGrid: {'),
('diffuseColor.rgb *= vTint * mix( vec3(.32,.38,.33)', '''// Tree-local branching detail survives the change between atlas views.
vec2 canopyUV = vec2(vCrown.x,vImpB.z) + vec2(vCrown.y*9.,vCrown.y*13.);
vec4 canopy = texture2D(uCanopyDetail,canopyUV * vec2(.29,.62));
float bough = smoothstep(.28,.72,.76*canopy.r+.24*canopy.a);
diffuseColor.rgb *= mix(.55,1.22,bough);
diffuseColor.rgb *= vTint * mix( vec3(.32,.38,.33)'''),
('wN = normalize( normalize( wN ) * 0.68 + toCam * 0.21 + vec3( 0.0, 0.26, 0.0 ) );','''// Bend the lighting normal around the silhouette and down under each bough.
    float arc = clamp(vCrown.x * 2.6, -.96, .96);
    vec3 side = vec3(toCam.z,0.,-toCam.x);
    vec3 crown = toCam * sqrt(1.-arc*arc) + side * arc;
    wN = normalize( normalize(wN)*.5 + crown*.55 + vec3(0.,.07+.34*bough,0.) );'''))
edit('gfx/Sky.ts',('    deck += uCloudSun', '''    float dusk = 1. - smoothstep(.05,.43,abs(uSunDir.y));
    deck *= mix(vec3(1.),vec3(.66,.79,1.34),dusk);
    deck += uCloudSun'''),
('    col = mix(col,deck,oc * (1.-.64*gap));','''    float shade = horizon * dusk * uOvercast * (1.-gap);
    col = mix(col,deck,clamp(oc * (1.-.64*gap) + .54*shade,0.,1.));'''))
