import type { Race } from './Race';

/** Short local transmissions. Safety calls can interrupt tactical chatter. */
export class Radio {
  private player = new Audio();
  private race: Race | null = null;
  private last = new Map<string,number>();
  private previous = '';
  private servicing = false;
  private quietUntil = 0;

  stop() {
    this.player.pause();
    this.race = null;
    this.previous = '';
    this.servicing = false;
    this.last.clear();
    this.quietUntil = 0;
  }

  update(race: Race, volume: number) {
    const d = race.director, v = race.view, m = d.message;
    if (!d.engineer) return;
    if (race !== this.race) { this.stop(); this.race = race; }
    const now = v.clock;
    this.player.volume = volume;
    const key = v.finished ? 'finish' : race.classifiedIn ? (d.due ? 'missed' : '')
      : !race.green ? 'grid' : d.service ? 'service' : this.servicing ? 'exit'
      : m.startsWith('Track limits') ? 'limits' : m.startsWith('Heavy') ? 'heavy'
      : m.startsWith('Car reset') ? 'reset' : d.flag === 'Yellow' ? 'yellow'
      : this.previous === 'yellow' ? 'clear' : now < 1 ? 'green'
      : m.startsWith('Box for wet') ? 'wet' : m.startsWith('Box for') ? m.split(' ')[2].slice(0,-1)
      : m.includes('rejoin') ? 'rejoin' : d.flag === 'Final lap' && !this.last.has('last') ? 'last'
      : m.startsWith('In the tow') ? 'tow' : m.startsWith('Within') ? 'ahead'
      : m.startsWith('Car close') ? 'behind' : '';
    this.servicing = !!d.service;
    const tactical = ['behind','ahead','tow','last','rejoin','clear'].includes(key);
    if (key === this.previous || (tactical && (now < this.quietUntil || !this.player.paused))) return;
    this.previous = key;
    if (!key || now - (this.last.get(key) ?? -100) < (tactical ? 30 : key === 'yellow' ? 12 : 5)) return;
    this.last.set(key,now);
    this.quietUntil = now + 8;
    this.player.src = import.meta.env.BASE_URL + 'radio/' + key + '.mp3';
    void this.player.play().catch(() => { /* on-screen call remains visible if muted by browser */ });
  }

  pause() { this.player.pause(); }
}
