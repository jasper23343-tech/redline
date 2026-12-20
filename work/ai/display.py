exec(open('work/ai/config.py',encoding='utf-8-sig').read().split("edit('ui/front.ts'")[0])
edit('main.ts',("import { Race,","import { Radio } from './game/Radio';\nimport { Race,"),("  const rivals =", "  const radio = new Radio();\n  const rivals ="),("const pause = () => {", "const pause = () => { radio.pause();"),("    race = null;","    radio.stop();\n    race = null;"),("const toMenu = () => {","const toMenu = () => {\n    radio.stop();"),('        ui.updateRace();','        ui.updateRace();\n        radio.update(race, settings.volume);'))
edit('game/Race.ts',('  board() {',"""  private readonly splits = new Map<number,number>();
  get tow() { return this.player.vehicle.tow; }

  board() {"""),('      const time = this.finish[i];',"""      const time = this.finish[i];
      const crew = this.crews[i], r = this.racers[i];
      const pit = r.ai && this.pilots[this.drivers.indexOf(r.ai)].active && this.track.pitU(r.vehicle.telemetry.s) >= 0;
      const split = this.splits.get(Math.floor(this.progress[i]/10));
      const interval = split == null ? '+' + Math.round(gap) + 'm' : '+' + Math.max(0,this.view.clock-split).toFixed(2);"""),('      return { name: this.racers[i].name, you: i === this.slot,',"""      return { name: r.name, you: i === this.slot, compound: crew.compound, penalty: time !== null ? crew.totalPenalty : crew.penalty,
        color: '#' + r.car.model.paint.toString(16).padStart(6,'0'),"""),("time !== null ? 'FIN' : !rank ? 'Leader'", "time !== null ? 'FIN' : crew.service ? crew.service.toFixed(1)+'s' : pit || r.vehicle.telemetry.pitLimiter ? 'PIT' : !rank ? 'Leader'"),(" : '+' + Math.max(0, Math.round(gap)) + ' m'", " : interval"),('    const me = order.indexOf(this.slot);',"""    const marker = Math.floor(this.progress[order[0]]/10);
    if (!this.splits.has(marker)) {
      this.splits.set(marker, v.clock);
      this.splits.delete(marker - Math.ceil(L/10) - 5);
    }
    const me = order.indexOf(this.slot);"""),("return v.clock + (total - this.progress[i])", "return v.clock + this.crews[i].penalty + (total - this.progress[i])"))
edit('ui/index.ts',('      for (const row of race.board()) {',"""      const head = document.createElement('header');
      head.innerHTML = '<b>LIVE</b> Race order <span>Gap</span>';
      this.h.tower.append(head);
      for (const row of race.board()) {"""),("'<b></b><span></span><em></em>'", "'<b></b><span></span><small></small><i></i><em></em>'"),('const el = tower.children[i];',"""const el = tower.children[i+1] as HTMLElement;
      if (el.dataset.driver !== r.name) {
        el.dataset.driver = r.name;
        el.style.setProperty('--team', r.color);
      }"""),('      write(el.children[2], r.gap);',"""      write(el.children[2], r.penalty ? '+' + r.penalty + 's' : '');
      write(el.children[3], r.compound[0].toUpperCase());
      el.children[3].className = r.compound;
      write(el.children[4], r.gap);"""),("    const pending = this.race.classifiedIn;", """    tower.lastElementChild!.setAttribute('data-status', this.race.tow > .15 ? 'TOW ' + Math.round(this.race.tow*100)+'%' : d.due ? 'STOP DUE' : d.stops + ' STOP' + (d.stops===1 ? '' : 'S'));
    const pending = this.race.classifiedIn;"""),("'Time penalty · ' + pending", "(d.due ? 'Missed stop · ' : 'Time penalty · ') + pending"))
edit('ui/styles.css',('grid-template-columns:1.7em 1fr auto; align-items:center; padding:.44em .8em;', 'grid-template-columns:1.55em 1fr auto 1.8em 3.55em; align-items:center; padding:.38em .62em;'),('.race-tower .player { color:#111; background:var(--accent); }', '''.race-tower header { display:flex; align-items:center; gap:.8em; padding:.65em .8em; background:#10131af5; font:italic 800 .89em/1 var(--display); letter-spacing:.09em; text-transform:uppercase; }
.race-tower header b { padding:.24em .48em; background:#e22c39; color:white; }
.race-tower header span { margin-left:auto; color:#b9bec8; }
.race-tower div { background:#101219c9; }
.race-tower div span { border-left:3px solid var(--team); padding-left:.5em; text-transform:uppercase; font-size:.85em; }
.race-tower div b { font-style:italic; }
.race-tower div small { color:#ffd46a; font-size:.76em; }
.race-tower div i { border:2px solid #eee; width:1.55em; height:1.55em; font:700 .72em/1 var(--display); justify-self:center; display:grid; place-items:center; border-radius:50%; background:#10131a; color:#fff; }
.race-tower i.soft { border-color:#ff4857; }
.race-tower i.medium { border-color:#ffd545; }
.race-tower em { text-align:right; }
.race-tower .player { color:#111; background:var(--accent); }
.race-tower .player small { color:#8d1b06; }
.race-tower footer:after { content:attr(data-status); float:right; color:var(--accent); font-weight:800; }'''))
