exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
edit('ui/hangarMenu.ts',("car.id==='redline'?'Redline':car.name.split(' ')[0]", "car.name.startsWith('Mercedes')?'Mercedes':car.name.split(' ')[0]"),
("import { badge, PRIVATEER, savedTeam, teamById", "import { badge, PRIVATEER, teamById"),
('action:string,loading:boolean','action:string,loading:boolean,pick:string'),
('const pick=savedTeam(car.id), team=teamById(pick);','const team=teamById(pick);'),
('colors:{primary:0x232933}', 'colors:{primary:0x232933,base:car.model.paint}'),
('--base:${hex(t.chip)};--stripe:${hex(t.colors.primary)}','--base:${hex(t.colors.base)};--stripe:${hex(t.colors.primary)}'))
edit('ui/front.ts',('  private byTeam = false;',"""  private byTeam = false;
  previewTeam:string = PRIVATEER;
  private fromLobby = false;
  private exitHangar() {
    if(this.fromLobby) this.showLobby();
    else this.showMenu(this.choosing?'play':'garage');
  }"""),
("    this.choosing = mode ? { mode, variant } : null;", "    this.fromLobby = this.inLobby;\n    this.choosing = mode ? { mode, variant } : null;"),
('    return hangarMenu(this.car,','    this.previewTeam = savedTeam(this.car.id);\n    return hangarMenu(this.car,'),
("'Drive',this.loadingCar);","'Drive',this.loadingCar,this.previewTeam);"),
("return this.showMenu(this.choosing ? 'play' : 'garage');", "return this.exitHangar();"),
("if (!e.repeat) this.showMenu(this.choosing?'play':'garage');","if (!e.repeat) this.exitHangar();"),
('    const keep = this.focus?.dataset.id;',"""    const keep = this.focus?.dataset.id;
    const scroll = this.el.querySelector('.makes')?.scrollTop ?? 0;"""),
('    this.bindRows();',"""    const list=this.el.querySelector('.makes');
    if(list && keep)list.scrollTop=scroll;
    this.bindRows();"""))
edit('main.ts',('        showLivery(savedTeam(car.car.id));','        showLivery(front.previewTeam);'))
edit('game/RacingLine.ts',('float over = clamp( ( uCarSpeed - vSpeed * .94 ) / ( .095 * vSpeed + .7 ), 0.0, 1.0 );',"""float over = clamp( ( uCarSpeed - vSpeed * .94 ) / ( .095 * vSpeed + .7 ), 0.0, 1.0 );
    // The profile ceiling is not a corner. Keep a flat-out straight green.
    over *= 1.0 - smoothstep(77.,80.,vSpeed);"""))
edit('gfx/Hangar.ts',('const dist=Math.max(6.3,12.3/(w/h));','const dist=Math.max(6.55,12.6/(w/h));'))
