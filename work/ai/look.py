exec(open('work/ai/config.py',encoding='utf-8-sig').read().split("edit('ui/front.ts'")[0])
edit('gfx/Taa.ts',('uniform float uHistory;', 'uniform float uHistory, uShutter;'),('  gl_FragColor = vec4(mix(old, keep > 0.0 ? now : smoothNow, fresh), 1.0);',"""  vec3 resolved = mix(old, keep > 0.0 ? now : smoothNow, fresh);
  // Reproject opaque scenery only. Cap exposure in pixels, reject nearer silhouettes.
  if (!body && keep > 0.0 && uShutter > 0.0 && z < 1.0) {
    vec2 flow = (was - vUv) * uShutter;
    float pixels = length(flow / uTexel);
    if (pixels > 1.25) {
      flow *= min(1.0, 13.0 / pixels);
      vec3 accum = resolved * 2.0;
      float weight = 2.0;
      for (int j = -2; j <= 2; ++j) {
        if (j == 0) continue;
        vec2 tap = src + flow * (float(j) * 0.25);
        float tz = texture2D(tDepth, tap).x;
        float w = 1.0 - smoothstep(0.08,0.45,abs(tz-z)/max(0.00001,1.0-z));
        accum += scene(tap)*w;
        weight += w;
      }
      resolved = mix(resolved, accum/weight, smoothstep(1.25,4.0,pixels));
    }
  }
  gl_FragColor = vec4(resolved, 1.0);"""),('  strength = 0.94;', '  strength = 0.94;\n  shutter = 0;'),('uHistory: { value: 0 },', 'uHistory: { value: 0 }, uShutter: { value: 0 },'),('    u.uHistory.value =', '    u.uShutter.value = this.shutter;\n    u.uHistory.value ='))
edit('main.ts',('    post.render(dt);',"""    post.taa.shutter = state === 'driving' && !foot.active && settings.quality !== 'low'
      ? 0.46 * THREE.MathUtils.smoothstep(car.telemetry.speed, 13, 48) * Math.min(1, 1 / (60 * Math.max(dt,0.001))) : 0;
    post.render(dt);"""))
edit('world/track/materials.ts',('mix(0.72, 0.62, uPuddle)', 'mix(0.657, 0.552, uPuddle)'),('pmask += 0.07 * edge', 'pmask += 0.085 * edge + 0.045 * (texture2D(tMacro,pw * 1.5).b - 0.5)'),('0.25 * rlPud + 0.097', '0.36 * rlPud + 0.115'),('diffuseColor.rgb *= col;',"""// Fine aggregate catches the light between the rubbered strips.
float aggregate = (dd.r - .5) * rlNear;
col *= 1.0 + .26 * aggregate;
rough += .11 * aggregate;
diffuseColor.rgb *= col;"""),('diffuseColor.rgb *= rc;',"""// Long brushed zinc streaks and bright lips above the shadow of each fold.
float zinc = texture2D(tMacro,vec2(rs*.32,rh*7.5)).r-.5;
float ridge = cos(40.54*rh);
rc *= 1.0 + .24*zinc + .075*ridge;
rr = clamp(rr + zinc*.12 - .09*max(0.,ridge),.18,.93);
diffuseColor.rgb *= rc;"""),('diffuseColor.rgb *= vc;',"""vc *= mix(vec3(.78,.82,.71),vec3(1.16,1.1,.97),smoothstep(.25,.75,vm8.r));
diffuseColor.rgb *= vc;"""),('diffuseColor.rgb *= vc;\n','diffuseColor.rgb *= vc;\n'),('0.62 + 0.5 * vGH','0.43 + 0.82 * vGH'))
p=Path('src/world/track/materials.ts')
s=p.read_text('utf8')
i=s.rindex('diffuseColor.rgb *= vc;')
s=s[:i]+"""vc *= mix(vec3(.78,.82,.71),vec3(1.16,1.1,.97),smoothstep(.25,.75,vm8.r));
vNxy *= 1.24;
"""+s[i:]
p.write_text(s,'utf8')
edit('world/env/Forest.ts',('vTransl * 0.45','vTransl * 0.62'),('0.82 + 0.3 * tL','0.76 + 0.39 * tL'),('vTint * mix( 0.5, 1.0, smoothstep( 0.0, 0.45, vImpB.z ) )','vTint * mix( vec3(.32,.38,.33), vec3(1.08,1.04,.93), smoothstep( 0.0, 0.82, vImpB.z ) )'),('0.84 + 0.26 * fract','0.76 + 0.38 * fract'),('diffuseColor.rgb *= vTint;', 'diffuseColor.rgb *= vTint * mix(vec3(.52,.6,.52),vec3(1.09,1.05,.94),smoothstep(.0,.6,vTransl));'))
