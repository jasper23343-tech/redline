exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
edit('main.ts',("import { pitSigns }","import { PitLane } from './world/PitLane';\nimport { PitStop } from './ui/PitStop';\nimport { pitSigns }"),("import { playerEntry }","import { savedTeam, playerEntry }"),("  pitSigns(track,scene);","  pitSigns(track,scene);\n  const pits = new PitStop(new PitLane(track,scene));"),
('const pause = () => { radio.pause();','const pause = () => { pits.hide(); radio.pause();'),
('    car.vehicle.tow = 0;','    pits.stop();\n    car.vehicle.tow = 0;'),
('    ui.setSession(session);\n    drive();',"""    ui.setSession(session);
    pits.start(race,session,car.vehicle,car.car,savedTeam(car.car.id),setup.compound);
    drive();"""),
('  const toMenu = () => {','  const toMenu = () => {\n    pits.stop();'),("    if (race && a === 'door')", "    if (pits.locked && (a === 'door' || a === 'reset')) return;\n    if (race && a === 'door')"),
('const di = session.filter(input.poll(dt));','const di = pits.filter(session.filter(input.poll(dt)));'),
('      session.update(dt, car.telemetry, timer.state);','      session.update(dt, car.telemetry, timer.state);\n      pits.update(dt);'),
("        state = 'results';", "        pits.hide();\n        state = 'results';"),
('    racingLine.mesh.visible =', "    if (state === 'driving' && pits.left > 0) pits.lane.view(camera,car.vehicle);\n    racingLine.mesh.visible ="))
edit('ui/front.ts',('      <h2>Vehicle artists</h2>',"""      <p>Pit crew adapted from <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMan" target="_blank" rel="noopener">CesiumMan by Cesium, CC BY 4.0</a>. Team marks belong to their owners.</p>
      <h2>Vehicle artists</h2>"""))
edit('gfx/TyreFx.ts',(' // only the rate changed: keep what is already in the air',''))
edit('game/Racecraft.ts',('!(mandatory || worn)', '!(mandatory || worn || v.blownCount > 0 || (v.wetness > .65 && this.crew.compound !== \'wet\' && remaining > tr.length))'))
