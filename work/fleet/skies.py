from pathlib import Path
def edit(file,*changes):
 p=Path('src/'+file)
 s=p.read_bytes().decode()
 for a,b in changes:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_bytes(s.encode())
edit('gfx/Weather.ts',('cloud: 1, sun: 0, overcast: 0.94, deck: 0.55, fog: 3.2, wet: 1','cloud: 0.79, sun: 0.54, overcast: 0.51, deck: 0.61, fog: 2.15, wet: 0.9'),
('uniform vec3 uWind;', 'uniform vec3 uWind, uMotion;'),
('p += top * vec3( uWind.x * 0.04, ${LEN.toFixed(2)}, uWind.z * 0.04 );','''// Relative drop velocity over a short, varying shutter interval.
	float shutter = mix(0.014, 0.044, fract(id * 127.29));
	p += top * (vec3(-uWind.x, 9.5, -uWind.z) + uMotion) * shutter;'''),
('const LEN = 0.55;    // m: streak length',''),
('vA * 0.5','vA * 0.69'),
('  private readonly uniforms = {','  private readonly delta = new THREE.Vector3();\n  private readonly uniforms = {\n    uMotion: { value: new THREE.Vector3() },'),
('    camera.getWorldPosition(this.uniforms.uCam.value);','''    const u = this.uniforms;
    camera.getWorldPosition(this.delta).sub(u.uCam.value);
    if (dt > 0 && this.delta.lengthSq() < 10000 * dt * dt) {
      u.uMotion.value.lerp(this.delta.multiplyScalar(1 / dt), 1 - Math.exp(-12 * dt));
    } else u.uMotion.value.setScalar(0);
    camera.getWorldPosition(u.uCam.value);'''))
edit('gfx/Sky.ts',('float cmask = 0.0;', 'float cmask = 0.0;\n float deckNoise = 0.5;'),
('float thr = 1.0 - uCloudCover;', '''// A lower deck moves across the high cloud sheet. Long wind-sheared
    // structures stay legible at the shallow angles seen from the car.
    vec2 low = dir.xz / (up + 0.085) * vec2(.075,.143) + uCloudOffset * .00013;
    float scud = texture2D(uNoise, low + vec2(.43,.29)).r;
    deckNoise = smoothstep(.29,.71, n*.58 + scud*.42);
    n = mix(n,scud,.27);
    float thr = 1.0 - uCloudCover + .17 * uOvercast;'''),
('''// overcast deck: flat grey, a little brighter overhead, hiding the sun
	float oc = uOvercast * smoothstep( - 0.02, 0.1, dir.y );
	col = mix( col, uOvercastCol * ( 0.85 + 0.3 * max( dir.y, 0.0 ) ), oc );
	cmask = max( cmask, oc );''','''// Cool rain shadows, sunlit edges and a break beneath the cloud base.
    float horizon = smoothstep(-.018,.105,dir.y);
    float sunward = pow(max(cosT,0.),8.);
    float gap = sunward * (1.-smoothstep(.025,.34,dir.y)) * (1.-smoothstep(.55,.94,uOvercast));
    float oc = uOvercast * horizon;
    vec3 deck = uOvercastCol * mix(vec3(1.17,1.23,1.38),vec3(.28,.34,.51),deckNoise);
    deck += uCloudSun * (1.-deckNoise) * (.38 + 2.1*sunward);
    col = mix(col,deck,oc * (1.-.64*gap));
    cmask = max(cmask,oc) * (1.-gap*uOvercast);
    col += uSunDiscColor * uOvercast * (1.-cmask) * (.018*sunward + .09*pow(max(cosT,0.),190.));'''))
edit('world/env/Forest.ts',('0.38 );','0.24 );'),
('vec3( 0.84, 0.98, 0.72 )','vec3( 0.57, 0.76, 0.78 )'),('vec3( 1.02, 1.1, 0.8 )','vec3( 0.82, 0.94, 0.88 )'),
('0.76 + 0.39 * tL','0.72 + 0.31 * tL'),
('iAl.rgb /= max(.31, mix(1., iAl.a, .84));','''// Limit compensation at the silhouette to avoid a glowing yellow rim.
    iAl.rgb /= max(.53, mix(1., iAl.a, .66));'''),
('0.92 + 0.16 * hash2','0.82 + 0.36 * hash2'),('squash = 0.84;', 'squash = 0.72 + 0.25 * seed;'),('squash = 0.86;', 'squash = 0.73 + 0.26 * seed;'),
('y: hf.heightAt(x, z) - 0.25','y: hf.heightAt(x, z) - Math.max(.32, h * .042)'))
