exec(open('work/ai/config.py',encoding='utf-8-sig').read().split("edit('ui/front.ts'")[0])
edit('game/Race.ts',("import * as THREE", """import { RaceDirector } from './RaceDirector';
import * as THREE"""),("export interface RaceOptions {","""export interface RaceOptions {
  realistic?: boolean;
  engineer?: boolean;
  compound?: import('./Setup').Compound;"""),("  readonly racers:", """  readonly director: RaceDirector;
  get classifiedIn() { return Math.max(0, (this.finish[this.slot] ?? 0) - this.view.clock); }

  board() {
    const order = this.order();
    return order.map((i, rank) => {
      const gap = this.progress[order[0]] - this.progress[i];
      const time = this.finish[i];
      return { name: this.racers[i].name, you: i === this.slot,
        gap: time !== null ? 'FIN' : !rank ? 'Leader' : gap >= this.track.length ? '+' + Math.floor(gap / this.track.length) + 'L' : '+' + Math.max(0, Math.round(gap)) + ' m' };
    });
  }

  readonly racers:"""),('    this.track = track;',"""    this.track = track;
    this.director = new RaceDirector(player.vehicle, o);"""),('    return this.green ? di',"""    if (this.director.service || this.classifiedIn) {
      this.player.vehicle.stopArmed = false;
      return HOLD;
    }
    return this.green ? di"""),('    this.tally();',"""    if (this.green && this.finish[this.slot] === null) {
      const here = this.player.vehicle.telemetry.s;
      const hazard = this.racers.some((r, i) => {
        const t = r.vehicle.telemetry;
        return r.ai && this.track.wrap(t.s - here) < 160 &&
          (this.contact[i] > 4 || t.impact > 4 || !t.onTrack || (v.clock > 6 && t.speed < 3));
      });
      this.director.update(dt, v, this.laps * track.length - this.progress[this.slot], this.contact[this.slot], hazard);
    }
    this.tally();"""),("this.finish[i] = v.clock;", "this.finish[i] = v.clock + (i === this.slot ? this.director.penalty : 0);"),("if (this.finish[this.slot] !== null && !v.finished)", "if (this.finish[this.slot] !== null && !this.classifiedIn && !v.finished)"))
edit('main.ts',("if (race?.director.service) return;", "if (race?.director.service || race?.classifiedIn) return;"))
edit('game/Session.ts',("result.title = 'Race · ' + this.variant", "result.title = (race.director.realistic ? 'Realistic' : 'Arcade') + ' · ' + this.variant"),("r.name + ' · ' + r.car, r.gap", "r.name + ' · ' + r.car + (r.you && race.director.penalty ? ' (+' + race.director.penalty + 's)' : ''), r.gap"))
edit('ui/index.ts',('<div class="start-lights plate"',"""<aside class="race-tower plate" data-k="tower" hidden></aside>
        <aside class="race-radio plate" data-k="radio" hidden><b data-k="flag"></b><span data-k="advice"></span></aside>
        <div class="start-lights plate\""""),("    this.h.race.hidden = !race;", """    this.h.race.hidden = !race;
    this.h.tower.hidden = !race;
    this.h.radio.hidden = true;
    this.h.tower.replaceChildren();
    if (race) {
      for (const row of race.board()) {
        const item = document.createElement('div');
        item.innerHTML = '<b></b><span></span><em></em>';
        this.h.tower.append(item);
      }
      this.h.tower.append(document.createElement('footer'));
    }"""),("    const v = this.race.view;", """    const v = this.race.view;
    const d = this.race.director, tower = this.h.tower;
    const write = (el: Element, s: string) => { if (el.textContent !== s) el.textContent = s; };
    this.race.board().forEach((r, i) => {
      const el = tower.children[i];
      el.classList.toggle('player', r.you);
      write(el.children[0], String(i + 1));
      write(el.children[1], r.name);
      write(el.children[2], r.gap);
    });
    write(tower.lastElementChild!, d.compound + ' · ' + Math.round((1 - d.wear) * 100) + '% left' + (d.penalty ? '  +' + d.penalty + 's' : ''));
    const pending = this.race.classifiedIn;
    const flag = pending ? 'Finish' : d.flag;
    const msg = pending ? 'Time penalty · ' + pending.toFixed(1) + 's remaining' : d.message;
    this.h.radio.hidden = !flag && !msg;
    this.h.radio.dataset.flag = flag;
    this.setText('flag', flag || (d.service ? 'Pit crew' : 'Engineer'));
    this.setText('advice', msg);"""))
