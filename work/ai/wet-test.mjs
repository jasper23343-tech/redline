// Headless race: the real Race (src/game/Race.ts) with the player's car driven by the bot too. From the repo root:
//   npx rolldown work/ai/race-sim.mjs -o <tmp>/race.mjs -p node && TRACK=monza node <tmp>/race.mjs
// Env: TRACK (folder under public/data), CAR (player's car), LAPS (3), RIVALS (5), SKILL (0.95 AI), PSKILL (player bot 1.0),
// SLOT (player's grid slot, 3). Prints the classification, contacts, AI resets and the per-car physics cost.
import fs from 'node:fs';
import { TrackData } from '../../src/world/TrackData.ts';
import { carById, CARS } from '../../src/car/cars.ts';
import { AiDriver, HOLD, racecraft } from '../../src/game/AI.ts';
import { Race, placeAcross } from '../../src/game/Race.ts';

const track = new TrackData(JSON.parse(fs.readFileSync(`public/data/${process.env.TRACK || 'monza'}/track.json`, 'utf8')));
const car = carById(process.env.CAR || 'redline') ?? CARS[0];
const me = new AiDriver(car, track, +(process.env.PSKILL || 1));
const race = new Race(track, { car, vehicle: me.vehicle }, {
  realistic:true, laps: +(process.env.LAPS || 3), rivals: +(process.env.RIVALS || 5), skill: +(process.env.SKILL || 0.95), playerSlot: +(process.env.SLOT ?? 3),
});
const DT = 1 / 60;
me.setWetness(.9); race.placeGrid(.9);
const g = race.playerSlot;
me.vehicle.reset(g.s);
placeAcross(me.vehicle, g.s, g.t);
me.control.offset = g.t - track.racingLine(g.s);
race.begin();

const n = race.racers.length;
for (const [i,c] of race.crews.entries()) {
 const fn=c.charge.bind(c);c.charge=(n,why)=>{console.log(i,why,Math.round(c.car.telemetry.s));fn(n,why)}
}
let contacts = 0, hardest = 0, resets = 0, t = 0, stepMs = 0, raceMs = 0, frames = 0, offs = 0;
const wasOn = new Array(n).fill(true);
const lastPhase = { p: '' };
const resetCount = () => race.drivers.reduce((a, d) => a + (d._resets || 0), 0);
for (const d of race.drivers) {
  const orig = d.vehicle.reset.bind(d.vehicle);
  d.vehicle.reset = (s) => { d._resets = (d._resets || 0) + 1; return orig(s); };
}
let posLog = '', pStuck = 0, pResets = 0;
for (let k = 0; k < 60 * 60 * 40; k++) {
  t += DT;
  if (race.green) {
    const c0 = performance.now();
    // the "player" runs the same racecraft as the AI
    racecraft(me, race.racers, track, DT);
    me.vehicle.step(DT, race.filter(me.drive()));
    stepMs += performance.now() - c0;
  } else me.vehicle.step(DT, HOLD);
  const c1 = performance.now();
  race.step(DT);
  raceMs += performance.now() - c1; frames++;
  // the player's bot gets sim-test's stuck reset (a human would reverse out or press R)
  if (race.green && !race.classifiedIn && me.vehicle.telemetry.speed < 2) pStuck += DT; else pStuck = 0;
  if (pStuck > 4) { me.vehicle.reset(me.vehicle.telemetry.s); pStuck = 0; pResets++; }
  const ct = race.contact;
  for (let i = 0; i < n; i++) if (ct[i] > 0) { contacts++; hardest = Math.max(hardest, ct[i]); if (process.env.HITS && ct[i] > 6) console.log(`  hit ${ct[i].toFixed(1)} m/s ${race.racers[i].name} s=${race.racers[i].vehicle.telemetry.s.toFixed(0)} t=${race.racers[i].vehicle.telemetry.t.toFixed(1)} v=${(race.racers[i].vehicle.telemetry.speed*3.6).toFixed(0)} clock=${race.view.clock.toFixed(1)}`); }
  race.racers.forEach((r, i) => { const on = r.vehicle.telemetry.onTrack; if (!on && wasOn[i]) { offs++; if (process.env.OFFS) console.log(`  off ${r.name} s=${r.vehicle.telemetry.s.toFixed(0)} t=${r.vehicle.telemetry.t.toFixed(1)} hw=${track.halfWidth(r.vehicle.telemetry.s).toFixed(1)} v=${(r.vehicle.telemetry.speed*3.6).toFixed(0)} surf=${r.vehicle.telemetry.wheelSurface.join(',')}`); } wasOn[i] = on; });
  if (race.view.phase !== lastPhase.p) { console.log(`t=${t.toFixed(1)} phase ${race.view.phase}`); lastPhase.p = race.view.phase; }
  if (race.green && Math.floor(race.view.clock) % 30 === 0 && Math.floor(race.view.clock - DT) % 30 !== 0) posLog += `  ${race.view.clock.toFixed(0)}s P${race.view.position} lap ${race.view.lap} ahead ${race.view.ahead?.toFixed(1)} behind ${race.view.behind?.toFixed(1)}\n`;
  if (process.env.TRACE && race.green && k % 30 === 0 && race.view.clock > +process.env.TRACE && race.view.clock < +process.env.TRACE + 40) console.log('   ' + race.view.clock.toFixed(1) + ' ' + race.racers.map((r, i) => { const tl = r.vehicle.telemetry; return (r.ai ? '' : '*') + 's' + tl.s.toFixed(0) + ' t' + tl.t.toFixed(1) + ' v' + (tl.speed * 3.6).toFixed(0) + (r.ai ? ' o' + r.ai.control.offset.toFixed(1) + ' m' + (isFinite(r.ai.control.vmax) ? (r.ai.control.vmax * 3.6).toFixed(0) : '-') + (r.ai.passing ? ' P' + r.ai.passSide : '') : '') + (ct[i] ? ' X' + ct[i].toFixed(1) : ''); }).join(' | '));
  if (race.view.finished) break;
}
process.stdout.write(posLog);
console.log(`\nfinished=${race.view.finished} after ${race.view.clock.toFixed(1)} s, contact frames ${contacts} (hardest ${hardest.toFixed(1)} m/s), off-track ${offs}, AI resets ${resetCount()}, player resets ${pResets}`);
for (const s of race.standings()) console.log(`P${s.pos} ${s.you ? '*' : ' '} ${s.name.padEnd(13)} ${s.car.padEnd(18)} ${s.gap.padStart(9)}  best ${s.best ? s.best.toFixed(2) : '--'}`);
console.log(`physics+bot ${(stepMs / frames).toFixed(3)} ms/frame for the player car; race.step (${race.drivers.length} AI + contact) ${(raceMs / frames).toFixed(3)} ms/frame`);

console.log(race.crews.map(c=>[c.stops,c.penalty,c.wear.toFixed(2)]));
