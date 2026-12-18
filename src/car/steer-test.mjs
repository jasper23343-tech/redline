globalThis.document = { addEventListener() {}, removeEventListener() {} };
import fs from 'node:fs';
import { TrackData } from '../world/TrackData.ts';
import { Vehicle } from './Vehicle.ts';
import { KeyboardInput } from './Input.ts';
import { GT3_SPEC, FERRARI_PLACEHOLDER } from './config.ts';
const track = new TrackData(JSON.parse(fs.readFileSync('public/data/nordschleife/track.json', 'utf8')));
const DT = 1 / 60;
const inp = (o) => ({ throttle: 0, brake: 0, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false, ...o });
// keyboard ramp model, read from Input's RAMP via a fake window
const listeners = {}; const fakeWin = { addEventListener: (t, f) => { (listeners[t] ||= []).push(f); }, removeEventListener() {} };
for (const kmh of [60, 120, 200]) {
  const v = new Vehicle(GT3_SPEC, track, FERRARI_PLACEHOLDER.hull);
  Object.assign(v.assists, { transmission: 'auto', abs: true, tc: true, steeringAssist: true });
  v.reset(track.length - 60);
  // launch to target speed on the straight start
  let t = 0; while (v.telemetry.speed * 3.6 < kmh && t < 30) { v.step(DT, inp({ throttle: 1 })); t += DT; }
  const kb = new KeyboardInput(fakeWin); kb.enabled = true;
  (listeners.keydown || []).forEach((f) => f({ code: 'KeyD', key: 'd', repeat: false, preventDefault() {} }));
  const row = [];
  for (let i = 1; i <= 36; i++) {
    const di = kb.poll(DT); v.step(DT, inp({ throttle: 0.35, steer: di.steer }));
    if (i % 6 === 0) { const T = v.telemetry; row.push(`${(i * DT).toFixed(1)}s ${(T.steerAngle * 57.3).toFixed(1)}° ${T.gLat.toFixed(2)}g ${(T.yawRate * 57.3).toFixed(0)}°/s`); }
  }
  console.log(kmh + ' km/h | ' + row.join(' | '));
}
