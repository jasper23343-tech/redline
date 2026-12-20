exec(open('work/ai/config.py',encoding='utf-8-sig').read().split("edit('ui/front.ts'")[0])
edit('game/Race.ts',('      const split = this.splits.get(Math.floor(this.progress[i]/10));',"""      const marker = this.progress[i]/5, lower = Math.floor(marker);
      const a = this.splits.get(lower), b = this.splits.get(lower+1);
      const split = a === undefined || b === undefined ? null : a+(b-a)*(marker-lower);"""),("const interval = split == null ? '+' + Math.round(gap) + 'm' : '+' + Math.max(0,this.view.clock-split).toFixed(2);", """const interval = this.view.clock < 6 ? '+' + Math.round(gap) + 'm'
        : '+' + (split === null ? gap/Math.max(10,r.vehicle.telemetry.speed) : Math.max(0,this.view.clock-split)).toFixed(2);"""),('    const marker = Math.floor(this.progress[order[0]]/10);', '    const marker = Math.floor(this.progress[order[0]]/5);'),('this.splits.delete(marker - Math.ceil(L/10) - 5);','this.splits.delete(marker - Math.ceil(L/5) - 5);'))
edit('world/track/materials.ts',('mix(0.657, 0.552, uPuddle)','mix(0.668, 0.567, uPuddle)'),('smoothstep(pthr, pthr + 0.05, pmask)','smoothstep(pthr - 0.028, pthr + 0.094, pmask)'),('0.36 * rlPud + 0.115','0.28 * rlPud + 0.125'))
edit('game/Racecraft.ts',('entry > 260 || remaining', 'entry > 260 || entry < 150 || remaining'))
edit('game/RaceDirector.ts',("this.due && remaining < track.length * 1.65", "this.due && remaining < track.length * 1.65 && remaining > track.length * .75"),("else if (boxSoon && pit)", "else if (boxSoon && pit && entry < 2500)"))
edit('ui/front.ts',('Radio on', 'Voice on'),('Radio off','Voice off'))
