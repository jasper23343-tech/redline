exec(open('work/ai/config.py',encoding='utf-8-sig').read().split("edit('ui/front.ts'")[0])
edit('game/AI.ts',('    this.bot = makeBot',"""    // The two downhill compressions need more margin than a plan based on horizontal curvature.
    if (/nordschleife/i.test(v.track.name)) {
      for (let i=0; i<this.profile.length; i++) {
        const s = i*v.track.step;
        const dist = Math.min(Math.abs(s-6740), Math.abs(s-12130));
        const margin = Math.max(0,Math.min(1,(340-dist)/210));
        this.profile[i] *= 1 - 0.22*margin;
      }
    }
    this.bot = makeBot"""))
edit('game/RaceDirector.ts',('  private off = 0;', '  private off = 0;\n  private limitsDelay = 0;'),('    this.cooldown -= dt;', '    this.cooldown -= dt;\n    this.limitsDelay -= dt;'),("    if (this.off >= 1 && before < 1) this.charge(3, 'Track limits');","""    if (this.off >= 1 && before < 1 && this.limitsDelay <= 0 && this.cooldown <= 0) {
      this.charge(3, 'Track limits');
      this.limitsDelay = 6;
    }"""),('      this.cooldown = 4;', '      this.cooldown = 6;'))
edit('game/Racecraft.ts',('const stall = ramp(1-Math.abs(this.u-box)/Math.min(26,(end-start)*.28));','const stall = ramp(1-Math.abs(this.u-box)/Math.min(19,(end-start)*.22));'))
