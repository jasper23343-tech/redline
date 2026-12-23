p='src/career/drive.ts';s=open(p,newline='',encoding='utf8').read()
crlf='\r\n' in s; s=s.replace('\r\n','\n')
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a)
    s=s.replace(a,b)
r("""export type Ending = 'done' | 'exit' | 'retire';
""","""export type Ending = 'done' | 'exit' | 'retire';
/** What an online race adds to the driving screen. The race never waits for this window. */
export type Net = {
  /** the scenery is built and the car is on the grid */
  ready(): void;
  /** seconds to simulate now, so that every computer runs on the same race clock */
  step(h: Heat): number;
  sent(h: Heat): void;
  /** a line over the race: who is missing, a lost connection */
  note(): string;
  readonly over: boolean;
  /** called when data arrives, which keeps the race going in a hidden window */
  wake?: () => void;
};
""")
r("keep: () => void, resumed = false): Promise<Ending> {","keep: () => void, resumed = false, net?: Net): Promise<Ending> {")
r("""<div class="r-race"><canvas""","""<div class="r-race${net ? ' o-race' : ''}"><canvas""")
r("""<div class="r-fade"></div>
""","""<div class="r-fade"></div>${net ? '<div class="o-note" role="status"></div>' : ''}
""")
r("<small>${h.racing ? 'Round '","<small>${net ? 'Online race' : h.racing ? 'Round '")
r("...(h.racing ? ['F', 'Flashback', 'B', 'Pit'] : [])","...(net ? ['B', 'Pit'] : h.racing ? ['F', 'Flashback', 'B', 'Pit'] : [])")
r("'Recover', 'Esc', 'Pause']","'Recover', 'Esc', net ? 'Menu' : 'Pause']")
r("""      ctl.abort();
      audio.stop();""","""      ctl.abort();
      if (net) net.wake = undefined;
      audio.stop();""")
r("""      paused = true;
      keys.clear();
      keep();
      audio.mute = true;
      audio.update(0, 0, box);
      panel.hidden = false;
      panel.innerHTML = `""","""      paused = true;
      keys.clear();
      keep();
      if (!net) { audio.mute = true; audio.update(0, 0, box); }
      panel.hidden = false;
      panel.innerHTML = net ? `<section><small>${tracks[venue(c)]}</small><h2>Race menu</h2>${button('resume', 'Resume', 'The race is still running')}
        ${button('retire', 'Retire', 'Counts as a did not finish. You stay in the room')}${button('exit', 'Leave the room', 'Counts as a did not finish')}</section>` : `""")
r("()=>" if False else "window.addEventListener('blur', () => { if (!bot) pause(); }, { signal });","window.addEventListener('blur', () => { if (net) keys.clear(); else if (!bot) pause(); }, { signal });")
r("""    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (now - last < 6) return;
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      const g = pad();
      if (paused) return;
      let input""","""    if (net) net.wake = () => { if (document.hidden) { net.step(h) && h.step(net.step(h), { gas: 0, stop: 0, steer: 0 }); net.sent(h); if (h.you.done || net.over) close('done'); } };

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (now - last < 6) return;
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      const g = pad();
      if (paused && !net) return;
      let input""")
r("""h.wantWing = true; }
      h.step(dt, input);
      const a = h.you; // read again: a flashback replaces the runners
      if (h.finished) return close('done');""","""h.wantWing = true; }
      else if (paused) input = { gas: 0, stop: 0, steer: 0, boost: false, wing: h.wantWing };
      h.step(net ? net.step(h) : dt, input);
      net?.sent(h);
      const a = h.you; // read again: a flashback replaces the runners
      if (h.finished || (net && (a.done || net.over))) return close('done');""")
r("""      board.slow();
      audio.update(dt, gas, box);""","""      board.slow();
      if (net) caption();
      audio.update(dt, gas, box);""")
r("if (h.racing && h.clock - saved > 5)","if (h.racing && !net && h.clock - saved > 5)")
r("""    (window as unknown as { __career?: unknown }).__career = { h,""","""    const note = net && q('.o-note'), of = net && q('[data-of]');
    function caption() {
      const line = net!.note(), cars = 'of ' + h.field.length;
      if (note!.textContent !== line) note!.textContent = line;
      if (of!.textContent !== cars) of!.textContent = cars;
    }
    (window as unknown as { __career?: unknown }).__career = { h, net,""")
r("""    if (resumed) pause();""","""    net?.ready();
    if (resumed) pause();""")
# tidy wake
r("net.wake = () => { if (document.hidden) { net.step(h) && h.step(net.step(h), { gas: 0, stop: 0, steer: 0 }); net.sent(h); if (h.you.done || net.over) close('done'); } };",
"""net.wake = () => {
      if (!document.hidden) return;
      h.step(net.step(h), { gas: 0, stop: 0, steer: 0 });
      net.sent(h);
      if (h.you.done || net.over) close('done');
    };""")
s=s.replace('\n','\r\n') if crlf else s
open(p,'w',newline='',encoding='utf8').write(s)
