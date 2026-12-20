exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
def between(file,a,b):
 s=Path('src/'+file).read_text(encoding='utf8')
 return s[s.index(a):s.index(b,s.index(a))]
edit('game/Teams.ts',('import { carById','import { CARS, carById'),('const BY_ID =',"""// Two original club liveries per chassis. Keeping the underlying car ID
// preserves setup, physics, and lap records across paint changes.
const accents = [0xbafd26,0xf65235,0x65d5ff,0xffc441,0xdb80ff,0x12d8ae,0xff5982,0x4896ff];
for(const [i,c] of CARS.entries()){
  for(const dark of [true,false]){
    const chip=accents[(i+(dark?0:3))%accents.length];
    const name=dark?'Night Shift':'Polar Sport', short=dark?'NSR':'PLR';
    const n=10+i+(dark?0:50);
    TEAMS.push({
      id:'edition-'+c.id+'-'+short,car:c.id,name,short,chip,pace:1,
      numbers:[String(n),String(n+1)],drivers:['R. Hill','M. Ito'],
      colors:{base:dark?0x11182a:0xf2f2ed,primary:chip,band:dark?0x373d5e:0x19304a,accent:chip,pin:dark?0xf0f2fd:chip,lower:0x121827},
      look:{sweep:dark?sweep(2.7,1.12,.27,true):sweep(1.2,.28,.54,false),roof:!dark,metalness:dark?.61:.31},
      words:{brand:name.toUpperCase(),door:short,quarter:'APEX'},
    });
  }
}

const BY_ID ="""))
f='ui/front.ts'
edit(f,('import { fleet }',"import { hangarMenu } from './hangarMenu';\nimport { fleet }"),('badge, GT_ENTRIES,','badge,'),
('  private page = 0;',"""  private byTeam = false;
  get inHangar(){ return this.layer==='cars'; }"""),
('    this.page = Math.floor(CARS.findIndex(c => c.id === this.car.id)/8);','    this.byTeam = false;'),
(between(f,'    const pages = Math.ceil(CARS','  get currentScreen'),"""    return hangarMenu(this.car,this.byTeam,title+' / '+this.circuit.short,
      !target?'Garage':target.mode==='race'?'Race setup':'Drive',this.loadingCar);
  }

"""),
(between(f,'  private carPicker()', '  private garage('),''),
("'.ax-cars .on'", "'.makes .on'"),
("    const teams = teamsFor(this.car.id).map", "    const teams = teamsFor(this.car.id).filter(t=>!t.id.startsWith('edition-')||o.team===t.id).map"),
(between(f,'    const page = t.closest','    if (t.closest(\'[data-confirm]'),"""    const browse=t.closest<HTMLElement>('[data-browse]')?.dataset.browse;
    if(browse){this.byTeam=browse==='1';this.focus=null;this.render();return;}
    const entry=teamById(t.closest<HTMLElement>('[data-entry]')?.dataset.entry);
    const skin=t.closest<HTMLElement>('[data-skin]')?.dataset.skin;
    if(entry || skin){
      if(this.loadingCar)return;
      const id=entry?.car ?? this.car.id;
      saveTeam(id,entry?.id ?? skin!);
      if(id!==this.car.id) this.emit({type:'car',id}); else this.render();
      return;
    }
"""),
(between(f,"      eat(); this.el.querySelector<HTMLButtonElement>(e.key==='PageDown'","    switch (e.key)"),"""      eat(); const i=CARS.indexOf(this.car);
      this.emit({type:'car',id:CARS[(i+(e.key==='PageDown'?1:-1)+CARS.length)%CARS.length].id}); return;
    }
"""),
("    const home = t.closest", "    const home = t.closest"),
("    if (home) return this.showMenu(home as Screen);","    if (home==='garage') return this.selectCar();\n    if (home) return this.showMenu(home as Screen);"))
