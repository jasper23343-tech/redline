exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
edit('game/Teams.ts',("import.meta.env.BASE_URL+'assets/teams/'+t.car+(['gtr','ferrari','huracan','mclaren'].includes(t.car)?'.svg':'.png')","(import.meta.env?.BASE_URL ?? '/')+'assets/teams/'+t.car+(t.car==='gtr'?'.svg':'.png')"))
edit('ui/index.ts',("r.logo?.endsWith('bentley.png')","r.logo && /\/(bentley|ferrari)\.png$/.test(r.logo)"))
edit('ui/PitStop.ts',('    this.fitting=id as Compound;',"""    // Centre a slightly crooked stop before the crew approaches. The second
    // sample has zero lateral velocity, so the car faces along the pit lane.
    const tr=this.v.track,p=tr.pit!;
    const s=tr.wrap(p.box), offset=p.side*(tr.halfWidth(s)+p.width-2.2);
    this.v.guidePit(s,offset,0,1/60);
    this.v.guidePit(s,offset,0,1/60);
    this.fitting=id as Compound;"""))
edit('world/PitLane.ts',('const lid = new T.SphereGeometry(.158','const lid = new T.SphereGeometry(.183'),
('helmet.position.y+=.126;helmet.position.z+=.015;', 'helmet.position.y+=.154;helmet.position.z+=.066;'),
('        body.getWorldPosition(pt);\n',''))
edit('game/RaceDirector.ts',('if (lane && pit && this.stops',"""if (parked && this.manual && !this.service && !this.stops) advice = 'Recommend ' + next + 's. Confirm your choice.';
    else if (lane && pit && this.stops"""))
p=Path('README.md')
p.write_bytes(p.read_text(encoding='utf8').replace('- [KCMG](https://www.kcmg.com.hk/wp-content/uploads/2019/06/kcmg-logo-06122019.png)','- KCMG uses a custom text badge.').encode())
