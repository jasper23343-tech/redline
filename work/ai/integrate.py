from pathlib import Path
def edit(file,*pairs):
 p=Path('src/'+file)
 s=p.read_text(encoding='utf8')
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_text(s,encoding='utf8')
edit('game/modes.ts',("ModeId = 'gt3'", "ModeId = 'race' | 'gt3'"),("MODES: ModeDef[] = [","""MODES: ModeDef[] = [
  {
    id: 'race', title: 'Race', tag: '5 AI rivals · 3 laps', playable: true, art: 'gt3',
    variants: [{ id: 'club', label: 'Club' }, { id: 'sport', label: 'Sport' }, { id: 'pro', label: 'Pro' }],
    rules: { lapTimer: false },
  },"""))
edit('ui/front.ts',("{ id: 'gt3', size: 'l' }, { id: 'endurance', size: 'l' }","{ id: 'race', size: 'm' }, { id: 'gt3', size: 'm' }, { id: 'endurance', size: 'm' }"))
edit('main.ts',('import { modeById',"""import { Race, placeAcross } from './game/Race';
import { AiCars } from './game/AiCars';
import { modeById"""),('let session = newSession();',"""let session = newSession();
  const rivals = new AiCars(ctx);
  let race: Race | null = null;"""),('    if (session.active && session.mode.rules.drift)',"""    race?.setWetness(car.vehicle.wetness);
    if (session.active && session.mode.rules.drift)"""),('const startSession = (','const startSession = async ('),('if (!m.playable) return;',"""if (!m.playable || swapping || state === 'loading') return;
    race = null;
    rivals.hide();
    ui.setRace(null);"""),('    car.reset(START_S); timer.reset();',"""    if (id === 'race') {
      state = 'loading';
      front.hide();
      ui.setHudVisible(false);
      ui.setLoading('Preparing starting grid', 0.25);
      audio.resume();
      try {
        const skill = variant === 'pro' ? 0.98 : variant === 'sport' ? 0.82 : 0.65;
        race = new Race(track, car, { laps: 3, skill });
        await rivals.load(race.drivers);
        race.placeGrid(car.vehicle.wetness);
        const slot = race.playerSlot;
        car.reset(slot.s);
        placeAcross(car.vehicle, slot.s, slot.t);
        rivals.show(race.drivers);
        race.begin();
        ui.setRace(race);
      } catch (err) {
        console.error(err);
        toMenu();
        ui.toast('Could not load rivals. Retry Race.');
        return;
      } finally {
        ui.hideLoading();
      }
    } else car.reset(START_S);
    timer.reset();"""),('const toMenu = () => {',"""const toMenu = () => {
    race = null;
    rivals.hide();
    ui.setRace(null);"""),("if (a === 'door') {","""if (race && a === 'door') { ui.toast('Stay in the car during a race'); return; }
    if (race && !race.green && a === 'reset') return;
    if (a === 'door') {"""),('get timer() {','get race() { return race; }, get timer() {'),('      car.step(dt, di);',"""      if (race) {
        // Keep steering decisions and contact resolution stable even on slow frames.
        const steps = Math.max(1, Math.ceil(dt * 60));
        for (let i = 0; i < steps && !race.view.finished; i++) {
          car.step(dt / steps, race.filter(di));
          race.step(dt / steps);
        }
        rivals.update(dt);
        ui.updateRace();
      } else car.step(dt, di);"""),('      if (session.result) {',"""      if (race?.view.finished) {
        session.finishRace(race);
        ui.setHudVisible(false);
      }
      if (session.result) {"""))
edit('game/Session.ts',('  /** ends the session',"""  finishRace(race: import('./Race').Race) {
    this.lapsDone = race.laps;
    this.xp += XP.lap * race.laps;
    const result = this.finish();
    result.title = 'Race · ' + this.variant + ' · ' + race.laps + ' laps';
    result.headline = ['Finish position', 'P' + race.view.position + ' / ' + race.view.total];
    result.lines = race.standings().map(r => [r.pos + '   ' + r.name + ' · ' + r.car, r.gap]);
  }

  /** ends the session"""))
edit('game/Race.ts',('if (k1 > k0 &&', 'if (this.finish[i] === null && k1 > k0 &&'),('const idx = this.racers.map((_, i) => i).sort((a, b) => est[a] - est[b]);','const idx = this.order();'),('this.progress[lead] - this.progress[i]', 'total - this.progress[i]'),('gap, best: this.best[i]',"gap: this.finish[i] === null && down < 1 ? '≈ ' + gap : gap, best: this.best[i]"),('throttle: 0, brake: 1','throttle: 0, brake: 1, shiftDown: false, shiftUp: false'))
edit('ui/index.ts',('<div class="hud-loc plate">','''<div class="hud-race plate" data-k="race" hidden>
          <div><strong data-k="pos"></strong><span data-k="rlap"></span></div>
          <div class="num"><span data-k="rclock"></span><span data-k="interval"></span></div>
        </div>
        <div class="start-lights plate" data-k="lights" hidden><i></i><i></i><i></i><i></i><i></i><b>GO</b></div>
        <div class="hud-loc plate">'''),('  updateSession(s:',"""  private race: import('../game/Race').Race | null = null;
  setRace(race: import('../game/Race').Race | null) {
    this.race = race;
    this.h.race.hidden = !race;
    this.h.lights.hidden = !race;
    this.updateRace();
  }

  updateRace() {
    if (!this.race) return;
    const v = this.race.view;
    this.setText('pos', 'P' + v.position + ' / ' + v.total);
    this.setText('rlap', 'Lap ' + v.lap + ' / ' + v.laps);
    this.setText('rclock', fmtTime(v.clock, 1));
    const gap = v.position === 1 ? v.behind : v.ahead;
    this.setText('interval', gap === null ? '' : (v.position === 1 ? 'Lead ' : 'Ahead ') + gap.toFixed(1) + 's');
    const lights = this.h.lights;
    lights.hidden = v.clock > 1;
    if (!lights.hidden) {
      lights.classList.toggle('go', this.race.green);
      for (let i = 0; i < 5; i++) lights.children[i].classList.toggle('lit', i < v.lights);
    }
  }

  updateSession(s:"""),('    ctx.restore();\n    ctx.save(); ctx.translate(R, R);',"""    if (this.race) for (const d of this.race.drivers) {
      const pos = d.vehicle.telemetry.position;
      ctx.beginPath(); ctx.arc(pos.x, pos.z, 3.5 / k, 0, Math.PI * 2);
      ctx.fillStyle = '#b6fb49'; ctx.strokeStyle = '#12161c'; ctx.lineWidth = 1.4 / k;
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    ctx.save(); ctx.translate(R, R);"""))
