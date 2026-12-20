exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
f='ui/front.ts'
s=Path('src/'+f).read_text(encoding='utf8')
edit(f,('CARS, carStats, recordKey, type Car, type CarId, type CarStats','CARS, recordKey, type Car, type CarId'),(s[s.index('/** car picker stats'):s.index('const fmtTime')],''),('    this.el.querySelector(`.ax-cars [data-car=', '    this.el.querySelector(`.hangar [data-car='))
edit('car/index.ts',('  private model: CarModel;', '  private model: CarModel;\n  get exterior(){return this.model;}'))
p=Path('src/main.ts');s=p.read_text(encoding='utf8')
edit('main.ts',("import { LIVERIES }","import { Hangar } from './gfx/Hangar';\nimport { DEFAULT_LIVERY, LIVERIES }"),
(s[s.index("  /**\n   * The player's car in its race"):s.index('  const startSession')],"""  let hangar: Hangar | undefined;
  let previousModel: CarModel | undefined, previousTeam='';
  function showLivery(id:string) {
    const model=car.exterior;
    if(previousModel===model && id===previousTeam)return;
    previousModel=model; previousTeam=id;
    const e=playerEntry(car.car,id);
    const base=car.car.model.livery ?? DEFAULT_LIVERY;
    model.repaint(e.paint,LIVERIES[e.team ? e.livery : base] ?? LIVERIES[DEFAULT_LIVERY]);
  }
  let undress: (() => void) | null = null;
  const dressForRace = () => {
    showLivery(front.raceSetup.team);
    const v=car.vehicle, damage=v.damageOn;
    undress=()=>{v.damageOn=damage;undress=null;};
  };

"""),
('    } else car.reset(START_S);', '    } else { showLivery(savedTeam(car.car.id)); car.reset(START_S); }'),
("case 'orbit': orbit.angle", "case 'orbit': if(front.inHangar){hangar?.rotate(e.dx);break;} orbit.angle"),
("      if (front.inLobby) {","""      if (front.inHangar) {
        showLivery(savedTeam(car.car.id));
        hangar ??= new Hangar(renderer);
        hangar.render(car.exterior,dt);
        return;
      }
      if (front.inLobby) {"""))
