from pathlib import Path
def edit(file,*pairs):
 p=Path('src/'+file)
 s=p.read_text(encoding='utf8')
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_bytes(s.encode())
edit('car/index.ts',('const HEAD_CANDELA = 4800;', 'const HEAD_CANDELA = 1850;'),('170, 0.36, 0.6, 2','170, 0.35, 0.78, 2'))
edit('car/Model.ts',('1.6 + 12 * L','1.6 + 2.2 * L'))
edit('world/track/lamps.ts',('LAMP_POWER = 900','LAMP_POWER = 420'),('this.heads.emissiveIntensity = 26 * level;', 'this.heads.emissiveIntensity = 3.6 * level;'),('      L.intensity = 260 * level;',"""      // Fade to zero at the boundary with the next excluded mast. Swapping
      // nearest-light slots can otherwise light an entire car in one frame.
      const next = best[this.follow.length];
      const gap = next ? Math.sqrt(next[0]) - Math.sqrt(best[i][0]) : 18;
      L.intensity = 95 * level * THREE.MathUtils.smoothstep(gap, 0, 18);"""))
edit('gfx/Atmosphere.ts',('  chunks.fog_pars_vertex =',"""  // Headlights are wide sources. Soften inverse-square falloff inside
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

  chunks.fog_pars_vertex ="""))
for name in ['materials','runoff']:
 edit('world/track/'+name+'.ts',('  IncidentLight lampL;', '''  ReflectedLight mastLight = ReflectedLight(vec3(0.),vec3(0.),vec3(0.),vec3(0.));
  IncidentLight lampL;'''),('geometryClearcoatNormal, material, reflectedLight );\n  }\n}`;', '''geometryClearcoatNormal, material, mastLight );
  }
  reflectedLight.directDiffuse += mastLight.directDiffuse;
  reflectedLight.directSpecular += rlSoftPeak(mastLight.directSpecular, 1.05);
}`;'''))
