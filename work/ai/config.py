from pathlib import Path
def edit(file,*pairs):
 p=Path('src/'+file)
 s=p.read_text(encoding='utf8')
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_text(s,encoding='utf8')
edit('ui/front.ts',("type Layer = 'menu'", "type Layer = 'race' | 'menu'"),("  private pauseView:", """  readonly raceSetup = { realistic: true, laps: 3, rivals: 5, difficulty: 'club', engineer: true };
  private pauseView:"""),("if (this.layer === 'menu') html", "if (this.layer === 'race') html = this.raceMenu();\n    else if (this.layer === 'menu') html"),("  private shell():", """  private raceMenu() {
    const o = this.raceSetup;
    const button = (key: string, text: string, active = false) =>
      `<button data-nav data-id="race-${key}" data-option="${key}" aria-pressed="${active}">${text}</button>`;
    const count = (key: 'laps' | 'rivals', name: string, max: number) =>
      `<div><label>${name} <small>1–${max}</small></label>${button(key + '-', '−')}<strong>${o[key]}</strong>${button(key + '+', '+')}</div>`;
    return `<section class="race-config">
      <header><span>${this.circuit.short} / ${this.car.name}</span><h1>Race setup</h1></header>
      <div class="formats">
        ${button('realistic', 'Realistic<small>Flags, track limits and time penalties</small>', o.realistic)}
        ${button('arcade', 'Arcade<small>Free racing without penalties</small>', !o.realistic)}
      </div>
      ${count('laps', 'Laps', 99)}${count('rivals', 'AI drivers', CARS.length - 1)}
      <div><label>AI difficulty</label>${modeById('race').variants.map(v => button(v.id, v.label, v.id === o.difficulty)).join('')}</div>
      <div><label>Race engineer</label>${button('engineer', o.engineer ? 'Radio on' : 'Radio off', o.engineer)}</div>
      <p>${o.realistic ? 'Leaving the track +3s · Heavy impact +5s · Reset +5s' : 'Contact and excursions carry no time penalty.'}<br>Stop in your pit box for 6 seconds to fit the recommended tyres.</p>
      <footer>${button('back', 'Back')}<button class="ax-cta" data-nav data-id="race-start" data-option="start">Start race ${icon('arrow')}</button></footer>
    </section>`;
  }

  private raceOption(key: string) {
    const o = this.raceSetup;
    if (key === 'back') return this.showMenu();
    if (key === 'start') return this.emit({ type: 'start', mode: 'race', variant: o.difficulty });
    if (key === 'realistic' || key === 'arcade') o.realistic = key === 'realistic';
    else if (key === 'engineer') o.engineer = !o.engineer;
    else if (key.startsWith('laps') || key.startsWith('rivals')) {
      const k = key.startsWith('laps') ? 'laps' : 'rivals';
      o[k] = Math.max(1, Math.min(k === 'laps' ? 99 : CARS.length - 1, o[k] + (key.endsWith('+') ? 1 : -1)));
    } else o.difficulty = key;
    this.render();
  }

  private shell():"""),("const multi = m.variants.length > 1;", """const multi = m.variants.length > 1 && m.id !== 'race';"""),("const vars = m.variants.map", """const vars = m.id === 'race' ? '<span class="var">Set up race</span>' : m.variants.map"""),("    const start = t.closest", """    const option = t.closest<HTMLElement>('[data-option]')?.dataset.option;
    if (option) return this.raceOption(option);
    const start = t.closest"""),("this.emit({ type: 'start', mode: mode as", "if (mode === 'race') { this.layer = 'race'; this.render(); return; } this.emit({ type: 'start', mode: mode as"),("      this.emit({ type: 'start', mode: m.id", """      if (m.id === 'race') { this.layer = 'race'; this.render(); return; }
      this.emit({ type: 'start', mode: m.id"""),("case 'Escape':","case 'Escape':\n        if (this.layer === 'race') { eat(); if (!e.repeat) this.showMenu(); return; }"))
edit('game/modes.ts',('5 AI rivals · 3 laps','Realistic · Arcade'))
edit('main.ts',('race = new Race(track, car, { laps: 3, skill });',"""race = new Race(track, car, { ...front.raceSetup, skill, compound: setup.compound });"""),("car.reset(car.telemetry.s); timer.invalidate", """if (race?.director.service) return;
      race?.director.resetPenalty();
      car.reset(car.telemetry.s); timer.invalidate"""))
