from pathlib import Path
p=Path('src/main.ts')
s=p.read_text()
s=s.replace('  const settings: Settings = loadSettings();','''  const settings: Settings = loadSettings();
  const backup = {...settings};
  const light = new URLSearchParams(location.search).has('light') ||
    sessionStorage.getItem('apex.starting') === '1';
  sessionStorage.setItem('apex.starting','1');
  if (light) {
    settings.quality = 'low';
    settings.renderScale = Math.min(.7, settings.renderScale);
    settings.shadows = settings.bloom = false;
    settings.reflections = 'off';
  }
  // Camera and headlight hotkeys should not save temporary recovery settings.
  const rememberControls = () => saveSettings(light
    ? {...backup, camera: settings.camera, headlights: settings.headlights}
    : settings);''')
s=s.replace('  const house=new House(scene,track);','''  let building: House | undefined;
  const clubhouse = () => building ??= new House(scene,track);''')
a=s.index("  progress('Compiling shaders'")
b=s.index('  const setup = loadSetup()',a)
s=s[:a]+'''  // Let Three compile the visible menu view with normal frustum and LOD culling.
  progress('Opening the paddock', .97);
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  let state: State = 'menu';
'''+s[b:]
s=s.replace('    saveSettings(settings);','    Object.assign(backup,settings);\n    saveSettings(settings);').replace('; saveSettings(settings);','; rememberControls();')
s=s.replace('    car.vehicle.garage=undefined;', '    car.vehicle.garage=undefined;',1).replace('new Garage(house,bay)','new Garage(clubhouse(),bay)')
s=s.replace("      case 'club':","      case 'club': {").replace('        club??=new Club(house','        const house=clubhouse();\n        club??=new Club(house').replace("      case 'start': startSession", "      }\n      case 'start': startSession")
s=s.replace('ui, input, house,get club()', 'ui, input, get house(){return building},get club()')
s=s.replace('    pits.stop();\n    car.vehicle.garage=undefined;', '    pits.stop();\n    clubhouse();\n    car.vehicle.garage=undefined;',1)
s=s.replace('  renderer.setAnimationLoop(frame);','''  frame();
  if (renderer.getContext().isContextLost()) throw new Error('Graphics memory exhausted');
  ui.hideLoading();
  sessionStorage.removeItem('apex.starting');
  let last = 0;
  renderer.setAnimationLoop(time => {
    if (document.hidden) return;
    if (!club?.active && state !== 'driving' && time - last < 32) return;
    last = time;
    frame();
  });''')
s=s.replace('  const el = document.createElement(\'pre\');',"""  const retry = document.createElement('a');
  const url = new URL(location.href);
  url.searchParams.set('light','1');
  retry.href = url.href;
  retry.textContent = 'Retry with lighter graphics';
  retry.style.cssText = 'position:fixed;inset:40% auto auto 50%;transform:translateX(-50%);z-index:99999;background:#caf43a;color:#111;padding:16px;font:600 18px sans-serif';
  document.body.appendChild(retry);
  const el = document.createElement('pre');""")
p.write_text(s)
p=Path('src/club/House.ts')
s=p.read_text()
a=s.index('      const model=new CarModel')
b=s.index('    }\n    this.garage.add',a)
s=s[:a]+s[b:]
a=s.index('  repaint(slot:')
s=s[:a]+'''  private loadingCars = false;
  async prepareCars(){
    if(this.loadingCars)return;
    this.loadingCars=true;
    try{
      // Decode one display car at a time, starting at the stair landing.
      for(const slot of [this.cars[1],this.cars[0],this.cars[2]]){
        if(slot.model)continue;
        try{
          const model=new CarModel(carById(slot.id)!.model);
          await model.load(import.meta.env.BASE_URL,false);
          slot.model=model;
          this.repaint(slot);
          model.root.position.set(slot.x,.03,0);
          this.garage.add(model.root);
        }catch(error){console.warn('Club display',error)}
      }
    }finally{this.loadingCars=false}
  }
'''+s[a:]
p.write_text(s)
p=Path('src/club/Club.ts')
s=p.read_text().replace('  enter(){','  enter(){\n    void this.house.prepareCars();')
p.write_text(s)
p=Path('src/world/env/index.ts')
s=p.read_text().replace('  const impP = man ?', '  const impP = man && !low ?').replace('  const hdrP = man?.hdris','  const hdrP = !low && man?.hdris').replace('  const dressP = man ?', '  const dressP = man && !low ?')
p.write_text(s)
