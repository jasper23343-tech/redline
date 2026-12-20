exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
edit('game/Teams.ts',('export const TEAMS: Team[] = [',"""// Cross-season GT3 entries. Numbers, drivers and paint schemes are game-specific.
export const GT_ENTRIES: Team[] = ([
  ['audi','Sainteloc Racing','SLR',0x288bff,'25'],
  ['mustang','HRT Ford Racing','HRT',0x2647cc,'64'],
  ['bmw','Team WRT','WRT',0xf33647,'32'],
  ['porsche','Manthey Racing','MNT',0xc0ec21,'911'],
  ['amg','GetSpeed','GSP',0x00c5aa,'9'],
  ['sls','Black Falcon','BLF',0xba81fa,'4'],
  ['bentley','Bentley Team M-Sport','MSP',0x20985b,'7'],
  ['corvette','Corvette Racing','COR',0xffc400,'3'],
  ['gtr','KCMG','KCM',0x79d4ff,'18'],
  ['ferrari','AF Corse','AFC',0xe43320,'50'],
  ['huracan','Grasser Racing Team','GRT',0x64ce35,'63'],
  ['mclaren','Garage 59','G59',0xff7829,'59'],
] as const).map(([car,name,short,chip,num]) => ({
  id:'gt-'+car, car, name, short, chip, pace:1, numbers:[num,String(+num+1)],
  drivers:['J. Okafor','L. Moretti'], words:{brand:name.toUpperCase(),door:short,quarter:'APEX'},
  colors:{base:chip,primary:0x10131a,band:0xffffff,accent:chip,pin:0xffffff,lower:0x12151a},
}));
export function badge(t?: Team | null) {
  if (!t?.id.startsWith('gt-')) return '';
  return import.meta.env.BASE_URL+'assets/teams/'+t.car+(['gtr','ferrari','huracan','mclaren'].includes(t.car)?'.svg':'.png');
}

export const TEAMS: Team[] = [
  ...GT_ENTRIES,"""))
for k,word,col in [('gtr','KCMG','005b9e'),('ferrari','AF','cb1728'),('huracan','GRT','488d14'),('mclaren','59','ef5c11')]:
 Path('public/assets/teams/'+k+'.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 54"><path fill="#{col}" d="M0 52 9 2H80L71 52Z"/><text x="39" y="39" text-anchor="middle" font-family="Arial" font-weight="900" font-style="italic" font-size="34" textLength="61" lengthAdjust="spacingAndGlyphs" fill="white">{word}</text></svg>')
p=Path('src/game/Race.ts')
s=p.read_text(encoding='utf8')
edit('game/Race.ts',("import { CARS, type Car }", "import { badge, GT_ENTRIES, playerEntry, teamEntry, type Entry } from './Teams';\nimport { type Car }"),
('export interface RaceOptions {','export interface RaceOptions {\n  team?: string; damage?: boolean;'),
('  readonly racers:', '  readonly entries: Entry[];\n  readonly racers:'),
("color: '#' + r.car.model.paint.toString(16).padStart(6,'0'),","color: this.entries[i].color, short:this.entries[i].short, logo:badge(this.entries[i].team), teamName:this.entries[i].team?.name,"),
('    const pool = CARS.filter(c => c.id !== player.car.id);',"""    this.director.manual = true;
    const owner = playerEntry(player.car,o.team);
    const pool = GT_ENTRIES.filter(t => t.car !== player.car.id);"""),
('const skill = o.skill',"""const field = rivals.map(t => teamEntry(t,0));
    const skill = o.skill"""),
('this.drivers = rivals.map((c, i) => new AiDriver(c, track,','this.drivers = field.map((e, i) => new AiDriver(e.car, track,'),
('    this.fault = new Float32Array(n);',"""    this.entries = [...field.slice(0,this.slot), owner, ...field.slice(this.slot)];
    for (const r of this.racers) r.vehicle.damageOn = o.damage ?? true;
    this.fault = new Float32Array(n);"""))
edit('game/AiCars.ts',("import * as THREE", """import { LIVERIES } from '../car/livery';
import { GT_ENTRIES, teamEntry } from './Teams';
import * as THREE"""),('      const object = new THREE.Group();',"""      const team = GT_ENTRIES.find(t=>t.car===d.car.id);
      if (team) {
        const e = teamEntry(team,0);
        model.repaint(e.paint,LIVERIES[e.livery]);
      }
      const object = new THREE.Group();"""))
edit('ui/index.ts',('short?: string;', 'logo?: string; teamName?: string; short?: string;'),
("el.style.setProperty('--team', r.color);","""el.style.setProperty('--team', r.color);
        const mark = el.children[1] as HTMLElement;
        mark.style.backgroundImage = r.logo ? 'url("'+r.logo+'")' : '';
        mark.title = r.teamName ?? 'Privateer';
        mark.classList.toggle('team-logo',!!r.logo);"""),
("write(el.children[1], r.short ?? '');","write(el.children[1], r.logo ? '' : r.short ?? '');"))
edit('ui/front.ts',('import { PRIVATEER,','import { badge, GT_ENTRIES, teamById, PRIVATEER,'),
('Select car</h1>',"Select car &amp; team</h1>"),
('<i></i><b>${code}',"""<i></i>${badge(teamById(id))?'<img width="28" height="18" style="object-fit:contain;vertical-align:middle" src="'+badge(teamById(id))+'"> ':''}<b>${code}"""),
("' · team-mate ' + t.drivers[1]", " ' · ' + this.car.name"),('Own livery · no team-mate','Own livery'),
('<span class="ly">${c.layout}</span>',"""<span class="ly">${GT_ENTRIES.find(t=>t.car===c.id)?.name ?? c.layout}</span>"""),
('data-id="credits-back"', 'data-id="credits-back"'))
edit('car/cars.ts', *[(f"name: '{a}'",f"name: '{b}'") for a,b in zip(['Kestrel R6','Granite V8','Taurox V10','Vortex 9R','Sidewinder 8R','Nordwerk 6T','Fiamma 6T'],['Porsche 911 GT3 R','Mercedes-AMG GT3','Lamborghini Huracán GT3','McLaren 720S GT3','Corvette C8.R GT3','BMW M4 GT3','Ferrari 296 GT3'])])
