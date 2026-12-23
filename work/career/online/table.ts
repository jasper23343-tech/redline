import fs from 'node:fs';
import * as S from '../../../src/career/state.ts';
import { Road, specs } from '../../../src/career/road.ts';
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
S.calendars.forEach((list, k) => {
  const o = list.map((id) => { const r = new Road(id, routes), car = specs[k], ideal = r.speeds(car, r.lineCurve, 1, [40, 74, 90, 98, 100][k]);
    return `'${id}': [${r.L.toFixed(1)}, ${r.lapTime(car, ideal, 1, k === 4 ? 0.92 : 1, 1).toFixed(1)}]`; });
  console.log(`  { cars: ${[10,12,16,20,22][k]}, tracks: { ${o.join(', ')} } },`);
});
console.log(S.teams.map((_, i) => S.power(i)).join(', '));
