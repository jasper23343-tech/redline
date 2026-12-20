exec(open('work/ai/config.py',encoding='utf-8-sig').read().split("edit('ui/front.ts'")[0])
edit('game/AI.ts',('  out.fill(0);',"""  out.fill(0);
  let playerImpact = 0;"""),('      const jn =',"""      // Attribute hard contact to the car contributing more closing speed along the normal.
      // A slower car struck from behind should not receive the other driver's penalty.
      const intoA = a.vel.x * nx + a.vel.z * nz;
      const intoB = -b.vel.x * nx - b.vel.z * nz;
      if ((!racers[i].ai && intoA > intoB) || (!racers[j].ai && intoB > intoA))
        playerImpact = Math.max(playerImpact, -vn);
      const jn ="""),('out[j] = Math.max(out[j], -vn);\n    }\n  }',"""out[j] = Math.max(out[j], -vn);
    }
  }
  return playerImpact;"""))
edit('game/Race.ts',('    const track = this.track;\n    for (let i',"""    const track = this.track;
    // Once the player takes the flag, the stopped car cannot block rivals while the clock runs out.
    const field = this.classifiedIn ? this.racers.filter(r => r.ai) : this.racers;
    for (let i"""),('racecraft(d, this.racers, track, dt);','racecraft(d, field, track, dt);'),('    collide(this.racers, this.contact);','    const playerImpact = collide(field, this.contact);'),('this.progress[this.slot], this.contact[this.slot], hazard','this.progress[this.slot], playerImpact, hazard'),('      this.player.vehicle.stopArmed = false;',"""      this.player.vehicle.stopArmed = false;
      if (this.player.vehicle.reverseByBrake) {
        this.player.vehicle.reverseByBrake = false;
        this.player.vehicle.gear = 1;
      }"""))
edit('ui/front.ts',("Leaving the track +3s · Heavy impact +5s · Reset +5s","Off track for 1s  +3s · Heavy impact  +5s · Reset  +5s"))
edit('ui/front.css',('.ax-res .btns {',""".ax-res:has(li:nth-child(7)) { gap:var(--u); max-height:96vh; overflow:auto; }
.ax-res:has(li:nth-child(7)) li { padding:calc(var(--u)*.45) 0; }
.ax-res .btns {"""))
