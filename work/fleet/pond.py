src=open('work/fleet/skies.py',encoding='utf-8-sig').read()
exec(src[:src.index("edit('gfx/Weather")].replace('p.read_bytes().decode()', "p.read_text(encoding='utf8')"))
edit('car/Vehicle.ts',("import * as THREE","import { standingWater } from '../world/water';\nimport * as THREE"),
('      const h0 = this.groundNormal(s, t, w.n)', '''      // A tyre has less time to clear water as speed rises. Apply per wheel
      // so straddling a pool also affects the car's balance.
      if (this.wetness > .7 && w.surface === 'asphalt' && Math.abs(vFwd) > 15) {
        const edge = Math.min(1, Math.abs(t) / Math.max(.5, tr.halfWidth(s)));
        const water = standingWater(w.hard.x, w.hard.z, edge, this.wetness);
        const speed = Math.min(1, (Math.abs(vFwd) - 15) / 44);
        w.grip *= 1 - .17 * speed * speed * water * this.wetness;
      }
      const h0 = this.groundNormal(s, t, w.n)'''))
edit('game/AI.ts',('1 - WET_LOSS * wet','1 - WET_LOSS * wet - (wet > .7 ? .035 * wet : 0)'))
p=Path('src/world/track/materials.ts')
s=p.read_text(encoding='utf8')
edit('world/track/materials.ts',('import * as THREE',"import { waterGLSL } from '../water';\nimport * as THREE"),
('uniform float uPuddle, uMirrorOn','${waterGLSL}\nuniform float uTime, uPuddle, uMirrorOn'),
(s[s.index('  float pmask ='):s.index('\n}',s.index('  float pmask ='))],'''  float basin = basinAt(pw, min(1.,at/max(hw,.5)), uWet);
  float grit = texture2D(tMacro, pw * .83).b - .5;
  rlPud = smoothstep(.73,1.57,basin + .42*grit - .16*rubAmt);'''),
('      rlRefl = min(texture2D', '''      float nearWater = (1.-smoothstep(6.,21.,length(vViewPosition))) * uPuddle;
      vec2 waves = vec2(0.);
      if (nearWater > .001) {
        waves = nearWater * (dropWave(vRlW.xz*1.32,uTime*1.86)
                  + dropWave(vRlW.zx*1.87+.37,uTime*2.25).yx);
        uvR += waves * vec2(.019,.041) * (.34 + rlPud);
      }
      rlRefl = min(texture2D'''),
('vec3(2.0));\n      vec2 ed', 'vec3(4.0));\n      rlRefl *= 1. + (.28 + .56*rlPud)*waves.y;\n      vec2 ed'),
('0.036 * uPuddle + 0.28 * rlPud + 0.125 * glancing * uPuddle','0.075 * uPuddle + 0.41 * rlPud + 0.23 * glancing * uPuddle'))
