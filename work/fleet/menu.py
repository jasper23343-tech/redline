exec(open('work/ai/config.py',encoding='utf-8-sig').read().split("edit('ui/front.ts'")[0])
p=Path('src/ui/front.ts')
s=p.read_text('utf8')
s="import { fleet } from '../car/fleet';\n"+s.replace("type Layer = 'race'", "type Layer = 'lobby' | 'credits' | 'cars' | 'race'")
s=s.replace('  private layer: Layer',"""  private page = 0;
  private choosing: {mode:ModeId;variant:string} | null = null;
  private loadingCar = false;
  private layer: Layer""")
s=s.replace("    if (this.layer === 'menu') this.render();","""    this.loadingCar = false;
    if (this.layer === 'menu' || this.layer === 'cars') this.render();""")
s=s.replace('  setCarLoading(id: CarId) {',"""  setCarLoading(id: CarId) {
    this.loadingCar = true;
    const confirm = this.el.querySelector<HTMLButtonElement>('[data-confirm]');
    if (confirm) { confirm.disabled = true; confirm.textContent = 'Loading car…'; }""")
s=s.replace("  get currentScreen()", """  get inLobby() { return this.layer === 'lobby'; }
  showLobby() {
    this.flush();
    this.layer = 'lobby';
    this.el.classList.add('on');
    this.render();
  }

  private selectCar(mode?:ModeId, variant = '') {
    this.choosing = mode ? { mode, variant } : null;
    this.page = Math.floor(CARS.findIndex(c => c.id === this.car.id)/8);
    this.layer = 'cars';
    this.render();
  }

  private lobby() {
    return `<section class="grid-home">
      <div class="home-brand">APEX<i></i>CIRCUIT</div>
      <nav>${['play','garage','records','settings','credits'].map(k=>`<button data-id="home-${k}" data-nav data-home="${k}">${k}${icon('arrow')}</button>`).join('')}</nav>
      <footer><b>${this.car.name}</b> <span>${this.circuit.short} &nbsp; / &nbsp; GT3</span></footer>
    </section>`;
  }

  private credits() {
    return `<section class="grid-credits"><h1>APEX CIRCUIT <i>/</i> Credits</h1>
      <p>Three.js · OpenStreetMap contributors · Poly Haven · Inter · Barlow Semi Condensed</p>
      <h2>Vehicle artists</h2>
      <p>Original grid · Dave Love, Ddiaz Design, vecarz and the Three.js Ferrari example</p>
      <p>Additional Sketchfab models · CC BY 4.0 · Simplified, recoloured and fitted with race liveries and wheel rigs</p>
      ${fleet.map(f=>`<a data-nav data-id="artist-${f.id}" href="${f.credit.source}" target="_blank" rel="noopener"><b>${f.name}</b> ${f.credit.author} ↗</a>`).join('')}
      <button data-nav data-id="credits-back" data-lobby class="ax-cta">Back</button></section>`;
  }

  private picker() {
    const target = this.choosing;
    const title = target ? modeById(target.mode).title : 'Garage';
    const pages = Math.ceil(CARS.length/8);
    return `<section class="fleet">
      <div class="ax-head"><h1><i>/</i> Select car</h1><b>${title} &nbsp; / &nbsp; ${this.circuit.short}</b></div>
      ${this.carPicker()}
      <footer><button data-nav data-id="picker-back" data-picker-back>‹ Back</button>
      <section><button data-nav data-id="fleet-prev" data-page="-1" aria-label="Previous cars">‹</button>
      ${this.page+1} / ${pages}
      <button data-nav data-id="fleet-next" data-page="1" aria-label="Next cars">›</button></section>
      <strong>${this.car.name}</strong><button data-nav data-id="confirm" data-confirm class="ax-cta" ${this.loadingCar?'disabled':''}>${this.loadingCar?'Loading car…':target?.mode==='race'?'Race setup':target?'Drive':'Garage'}${icon('arrow')}</button></footer>
    </section>`;
  }

  get currentScreen()""")
s=s.replace("    if (this.layer === 'race') html", """    if (this.layer === 'lobby') html = this.lobby();
    else if (this.layer === 'credits') html = this.credits();
    else if (this.layer === 'cars') html = this.picker();
    else if (this.layer === 'race') html""")
s=s.replace('    const pick = this.layer',"""    if (this.layer === 'cars') return this.el.querySelector('.ax-cars .on') ?? this.el.querySelector('[data-car]');
    if (this.layer === 'credits') return this.el.querySelector('[data-lobby]');
    const pick = this.layer""")
s=s.replace("if (key === 'back') return this.showMenu();","if (key === 'back') { this.layer = 'cars'; this.render(); return; }")
s=s.replace('<header class="ax-top">${wordmark()}', '<header class="ax-top"><button data-nav data-id="lobby" data-lobby aria-label="Lobby">${wordmark()}</button>')
s=s.replace('      ${this.carPicker()}\n      <div class="ax-grid">','      <div class="ax-grid">')
s=s.replace('CARS.map(card)', 'CARS.slice(this.page*8, this.page*8+8).map(card)').replace('data-id="garage:car" data-screen="play"','data-id="garage:car" data-garage-picker').replace('All cars on Play','Choose car')
a=s.index("    if (start) { const [mode")
b=s.index('    const circ =',a)
s=s[:a]+"""    if (t.closest('[data-lobby]')) return this.showLobby();
    const home = t.closest<HTMLElement>('[data-home]')?.dataset.home;
    if (home === 'credits') { this.layer = 'credits'; this.render(); return; }
    if (home) return this.showMenu(home as Screen);
    if (t.closest('[data-garage-picker]')) return this.selectCar();
    if (t.closest('[data-picker-back]')) return this.showMenu(this.choosing ? 'play' : 'garage');
    const page = t.closest<HTMLElement>('[data-page]')?.dataset.page;
    if (page) {
      const n = Math.ceil(CARS.length/8);
      this.page = (this.page + Number(page) + n)%n;
      this.focus = null; this.render(); return;
    }
    if (t.closest('[data-confirm]')) {
      if (this.loadingCar) return;
      if (!this.choosing) return this.showMenu('garage');
      if (this.choosing.mode === 'race') { this.layer='race'; this.render(); return; }
      return this.emit({type:'start', ...this.choosing});
    }
    if (start) {
      const [mode,variant] = start.dataset.start!.split(':');
      if (start.dataset.id === 'go:practice') return this.emit({type:'start',mode:'gt3',variant});
      return this.selectCar(mode as ModeId,variant);
    }
"""+s[b:]
a=s.index("      if (m.id === 'race')")
b=s.index('    }\n    const p = t.closest',a)
s=s[:a]+'      return this.selectCar(m.id,v.id);\n'+s[b:]
s=s.replace("if (this.layer === 'race') { eat(); if (!e.repeat) this.showMenu(); return; }","""if (this.layer === 'race') { eat(); if (!e.repeat) this.raceOption('back'); return; }
        if (this.layer === 'cars') { eat(); if (!e.repeat) this.showMenu(this.choosing?'play':'garage'); return; }
        if (this.layer === 'credits' || this.layer === 'menu') { eat(); if (!e.repeat) this.showLobby(); return; }""")
s=s.replace("        if (this.layer === 'menu' && this.screen !== 'play') { eat(); if (!e.repeat) { this.flush(); this.go('play'); } }","")
s=s.replace("    const f = this.focus;\n    switch", """    const f = this.focus;
    if (this.layer === 'cars' && (e.key === 'PageDown' || e.key === 'PageUp')) {
      eat(); this.el.querySelector<HTMLButtonElement>(e.key==='PageDown'?'[data-page="1"]':'[data-page="-1"]')?.click(); return;
    }
    switch""")
p.write_text(s,'utf8')
edit('main.ts',('  front.showMenu();','  front.showLobby();'),("if (front.currentScreen === 'garage') garageCamera(dt); else attract(dt);","""if (front.inLobby) {
        const p = car.object.position;
        _right.set(1,0,0).applyQuaternion(car.object.quaternion);
        camera.position.set(-4.6,1.52,-4.85).applyQuaternion(car.object.quaternion).add(p);
        _target.copy(p).addScaledVector(_right,1.55);
        _target.y += .62;
        camera.lookAt(_target);
      } else if (front.currentScreen === 'garage') garageCamera(dt); else attract(dt);"""))
