import fs from 'node:fs';
import { Road, specs } from '../../../src/career/road.ts';
import { calendars } from '../../../src/career/state.ts';
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8')), cars = [10, 12, 20, 22, 22], top = [48, 88, 105, 115, 125];
const cals = [['k1','k2','k3','k4'], ['it-1972','it-1951','it-1922','it-1953','it-1914'], calendars[2], calendars[3], calendars[4]];
const lines = cals.map((list, tier) => {
  const t = list.map((id) => { const r = new Road(id, routes), car = specs[tier], v = r.speeds(car, r.lineCurve, 1, tier ? 97 : 37); return `'${id}': [${r.L.toFixed(1)}, ${r.lapTime(car, v).toFixed(1)}]`; });
  return `  { cars: ${cars[tier]}, top: ${top[tier]}, tracks: { ${t.join(', ')} } },`;
});
const p = 'tools/career-room.mjs', s = fs.readFileSync(p, 'utf8'), nl = s.includes('\r\n') ? '\r\n' : '\n', a = s.indexOf('export const classes = ['), b = s.indexOf('];', a);
fs.writeFileSync(p, s.slice(0, a) + 'export const classes = [' + nl + lines.join(nl) + nl + s.slice(b));
