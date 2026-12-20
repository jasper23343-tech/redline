from pathlib import Path
import json
def edit(file,*changes):
 p=Path('src/'+file)
 s=p.read_text(encoding='utf8')
 for a,b in changes:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_bytes(s.encode())
edit('gfx/TyreFx.ts',('if (wasOn && amount > 0) return;', 'if (wasOn && amount > 0) { this.clear(); return; }' if '  clear(' in Path('src/gfx/TyreFx.ts').read_text(encoding='utf8') else 'if (wasOn && amount > 0) return;'),
('26 * scale * k','18 * scale * k'),('1.0 + (2.0 + 4.0 * rnd()) * sprayK','0.4 + (0.6 + 1.8 * rnd()) * sprayK'),
('0.8 + 0.6 * rnd(), (0.6 + 0.5 * sprayK) * (0.8 + 0.5 * rnd()), 2.6 + 1.2 * rnd(),','0.36 + 0.33 * rnd(), (0.32 + 0.29 * sprayK) * (0.8 + 0.5 * rnd()), (1.2 + 0.85 * rnd()) * (0.65 + 0.35 * scale),'),
('0.55 + 0.45 * sprayK);','(0.21 + 0.25 * sprayK) * (0.25 + 0.75 * scale));'))
edit('world/env/index.ts',('rainAmount = weather.rain * (s.quality','rainAmount = weather.rain * (0.24 + 0.76 * s.particles) * (s.quality'))
edit('game/Setup.ts',(" | 'hard';"," | 'hard' | 'wet';"),("'medium', 'hard'];","'medium', 'hard', 'wet'];"),('  hard: { grip:', '  wet: { grip: 0.88, wear: 1.3 },\n  hard: { grip:'),('export const FUEL',"""export const tyreGrip = (c: Compound, wetness: number) => c === 'wet' ? .88 + .25 * wetness : COMPOUND[c].grip;

export const FUEL"""),('v.gripScale = COMPOUND[s.compound].grip;', 'v.gripScale = tyreGrip(s.compound, v.wetness);'))
edit('game/RaceDirector.ts',('import { COMPOUND,','import { tyreGrip, COMPOUND,'),('  private fitting:',"""  manual = false;
  recommendation: Compound = 'medium';
  choose(c: Compound) {
    this.fitting = c;
    this.service = 6;
  }
  private fitting:"""),('const next: Compound = remaining','const next: Compound = this.recommendation = car.wetness > .65 ? \'wet\' : remaining'),('const boxSoon = (','const boxSoon = car.blownCount > 0 || (car.wetness > .65 && this.compound !== \'wet\') || ('),('if (this.hold >=','if (!this.manual && this.hold >='),('this.compound = this.fitting;','car.repair(); this.compound = this.fitting;'),('COMPOUND[this.compound].grip','tyreGrip(this.compound, car.wetness)'))
edit('game/Session.ts',('import { applyDriftSetup','import { tyreGrip, type Compound, applyDriftSetup'),('  private setup!:','''  fit(c: Compound) {
    this.setup.compound = c;
    this.vehicle.gripScale = tyreGrip(c, this.vehicle.wetness);
    this.vehicle.repair();
    this.wear = 0;
  }
  requestFuel = false;
  private setup!:'''),('this.setup = setup;', 'this.setup = {...setup}; this.requestFuel = false;'),('COMPOUND[this.setup.compound].grip','tyreGrip(this.setup.compound, this.vehicle.wetness)'),('e.inBox && v < 1 && (this.fuelL < this.setup.fuel - 1 || this.wear > 0.05)','e.inBox && v < 1 && this.requestFuel'),('if (this.pitHold > ENDURO.pitHold) {','if (this.requestFuel) {\n        this.requestFuel = false;'))
edit('game/Radio.ts',("m.startsWith('Box for') ?", "m.startsWith('Box for wet') ? 'wet' : m.startsWith('Box for') ?"))
links=json.load(open('work/fleet/logoLinks.json'))
with open('README.md','a',encoding='utf8') as f:
 print('\n## Pit lane credits\n\n[C esiumMan](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMan) by Cesium, 2017, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Recoloured, animated and fitted with helmets. Team marks remain the property of their respective owners. Historical and modern team pairings, custom liveries and fictional drivers.\n'.replace('C esium','Cesium'),file=f)
 for k,url in links.items(): print('- ['+k+']('+url+')',file=f)
