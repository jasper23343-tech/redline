exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
def between(file,a,b):
 s=Path('src/'+file).read_text(encoding='utf8')
 return s[s.index(a):s.index(b,s.index(a))]
edit('car/Input.ts',('steer: [0.30, 0.15]','steer: [0.34, 0.16]'),(between('car/Input.ts','/** Quicker in hairpins','function isTyping'),''),('poll(dt: number, speed = 0): DriverInput','poll(dt: number): DriverInput'),('const st = steeringRamp(back,speed);','const st = back ? RAMP.steer[1] : RAMP.steer[0];'))
edit('car/sim-test.mjs',('import { RAMP, steeringRamp }','import { RAMP }'),('function ramp(state, target, dt, speed)','function ramp(state, target, dt)'),('const st = steeringRamp(back,speed);','const st = back ? RAMP.steer[1] : RAMP.steer[0];'),('ramp(kb, i, DT, v.telemetry.speed)','ramp(kb, i, DT)'))
edit('car/Vehicle.ts',('rate = (2.2 + .34 * (1 - smooth01((V - 17) / 18))) / (1 + V / 14);','rate = 2.2 / (1 + V / 14);'),(between('car/Vehicle.ts','    // Extra lock for tight bends','Math.max(lock * this.lockScale'),'    return Math.min(lock, '))
edit('game/Setup.ts',('export const tyreGrip',"""export function recommendedTyre(wetness:number, metres:number):Compound {
  if(wetness>.65)return 'wet';
  return metres<16000?'soft':metres<30000?'medium':'hard';
}

export const tyreGrip"""))
edit('game/RaceDirector.ts',('import { tyreGrip,','import { recommendedTyre, tyreGrip,'),("car.wetness > .65 ? 'wet' : remaining < 16000 ? 'soft' : remaining < 30000 ? 'medium' : 'hard';","recommendedTyre(car.wetness,remaining);"))
edit('game/Race.ts',("import { RaceDirector }", "import { recommendedTyre, tyreGrip } from './Setup';\nimport { RaceDirector }"),('        r.ai.setWetness(wet);',"""        r.ai.setWetness(wet);
        const compound = recommendedTyre(wet,this.laps*this.track.length);
        this.crews[i].compound = compound;
        r.vehicle.gripScale = tyreGrip(compound,wet);"""))
edit('main.ts',('input.poll(dt,car.telemetry.speed)','input.poll(dt)'),("    if (id === 'race') {", """    const sessionSetup = id==='race' ? {...setup,compound:front.startTyre} : setup;
    if (id === 'race') {"""),('skill, compound: setup.compound','skill, compound: sessionSetup.compound'),('session.start(m, variant, setup, timer.state);','session.start(m, variant, sessionSetup, timer.state);'),('savedTeam(car.car.id),setup.compound,car.object','savedTeam(car.car.id),sessionSetup.compound,car.object'))
edit('ui/front.ts',('import { COMPOUNDS,','import { recommendedTyre, type Compound, COMPOUNDS,'),('  private raceMenu() {',"""  private tyreOverride: Compound | null = null;
  private weatherPick?: Settings['weather'];
  private get recommendation(){
    return recommendedTyre(WEATHER[this.weatherPick ?? this.settings.weather].wet,this.raceSetup.laps*this.circuit.km*1000);
  }
  get startTyre(){return this.tyreOverride ?? this.recommendation;}

  private raceMenu() {"""),('    this.fromLobby = this.inLobby;',"""    this.fromLobby = this.inLobby;
    if(mode==='race'){this.weatherPick=undefined;this.tyreOverride=null;}"""),
('      <div class="formats">',"""      <section class="race-panes"><section>
      <div class="formats">"""),
('      ${this.teamRow()}',''),
('      <footer>${button(\'back\', \'Back\')}<button class="ax-cta" data-nav data-id="race-start"',"""      </section>
      <section class="race-conditions">
        <label>Weather</label>
        <div class="weather-picks">${WEATHER_IDS.map(w=>button('weather-'+w,WEATHER[w].label,w===(this.weatherPick??this.settings.weather))).join('')}</div>
        <label>Starting tyres</label>
        <div class="compound-picks">${COMPOUNDS.map(c=>button('tyre-'+c,c,c===this.startTyre)).join('')}</div>
        <div class="recommend">${button('auto-tyres',this.tyreOverride?'Use recommended':'Auto ✓',!this.tyreOverride)}
          <span>Engineer recommends <b>${this.recommendation}s</b><small>${this.recommendation==='wet'?'Standing water':(this.raceSetup.laps*this.circuit.km).toFixed(1)+' km · '+(this.recommendation==='hard'?'Long race':this.recommendation==='medium'?'Balanced stint':'Short race')}</small></span>
        </div>
        ${this.teamRow()}
      </section></section>
      <footer>${button('back', 'Back')}<small>${WEATHER[this.weatherPick??this.settings.weather].label} &nbsp; / &nbsp; ${this.startTyre} tyres</small><button class="ax-cta" data-nav data-id="race-start" """),
("    if (key === 'start') { o.team", """    if(key.startsWith('weather-')){
      this.weatherPick=WEATHER_IDS.find(w=>'weather-'+w===key);
      this.render();return;
    }
    if(key==='auto-tyres'||key.startsWith('tyre-')){
      this.tyreOverride=COMPOUNDS.find(c=>'tyre-'+c===key)??null;
      this.render();return;
    }
    if (key === 'start') {
      if(this.weatherPick && this.weatherPick!==this.settings.weather){
        this.settings.weather=this.weatherPick;
        this.emit({type:'settings',settings:{...this.settings}});
      }
      this.weatherPick=undefined;
      o.team"""))
