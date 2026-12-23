// Course report: lap times, tightest corner, clearance, gradients. Run with node tools/run-ts.mjs tools/check-tracks.ts [ids]
import fs from 'node:fs';
import { Road, specs } from '../src/career/road.ts';
import { calendars } from '../src/career/state.ts';
const routes = JSON.parse(fs.readFileSync('public/career/routes.json', 'utf8'));
const only = process.argv.slice(3);
const jobs: [string, number][] = [];
calendars.forEach((list, tier) => list.forEach((id) => { if ((!only.length || only.includes(id)) && (tier === 0 || tier === 4 || !calendars[4].includes(id) && !jobs.some((j) => j[0] === id))) jobs.push([id, tier || 4]); }));
if (only.length === 0 || only[0].startsWith('k')) for (const j of jobs) if (j[0].startsWith('k')) j[1] = 0;
const tiles: string[] = [];
for (const [id, tier] of jobs) {
  const t0 = performance.now(), r = new Road(id, routes), ms = performance.now() - t0, car = specs[tier];
  const v = r.speeds(car, r.lineCurve, 1, tier ? 97 : 37), bends = r.bends(v), zones = r.zones(v);
  const turn = r.curve.reduce((a, k) => a + k * r.step, 0);
  const tight = 1 / Math.max(...r.curve.map(Math.abs)), lineTight = 1 / Math.max(...Array.from(r.lineCurve, Math.abs));
  const ys = r.path.map((p) => p.y);
  console.log(id.padEnd(8), 'km', (r.L / 1000).toFixed(2), 'lap', r.lapTime(car, v).toFixed(1).padStart(5), 'turns', String(bends.length).padStart(2), turn > 0 ? 'cw ' : 'ccw',
    'minR', tight.toFixed(1).padStart(5), 'line', lineTight.toFixed(1).padStart(5), 'vmin', (Math.min(...v) * 3.6).toFixed(0).padStart(3), 'climb', (Math.max(...ys) - Math.min(...ys)).toFixed(0).padStart(3),
    'grade', (Math.max(...r.grade.map(Math.abs)) * 100).toFixed(0).padStart(2) + '%', 'wall', Math.min(...r.wall[0], ...r.wall[1]).toFixed(1), 'zones', zones.map((z) => Math.round(z.length)).join('/'), Math.round(ms) + 'ms');
  const xs = r.path.map((p) => p.x), zs = r.path.map((p) => p.z), x0 = Math.min(...xs) - 30, z0 = Math.min(...zs) - 30, size = Math.max(Math.max(...xs) - x0, Math.max(...zs) - z0) + 30;
  const poly = (f: (i: number) => number) => r.path.map((p, i) => (p.x - Math.sin(r.yaw[i]) * f(i)).toFixed(1) + ',' + (p.z + Math.cos(r.yaw[i]) * f(i)).toFixed(1)).join(' ');
  tiles.push(`<div><svg width=420 height=420 viewBox="${x0} ${z0} ${size} ${size}"><polygon points="${poly(() => 0)}" fill="none" stroke="#555" stroke-width="${r.w * 2}"/><polygon points="${poly((i) => r.line[i])}" fill="none" stroke="#f33" stroke-width="${size / 420}"/><polygon points="${poly((i) => -r.wall[0][i])}" fill="none" stroke="#28f" stroke-width="${size / 420}"/><polygon points="${poly((i) => r.wall[1][i])}" fill="none" stroke="#2a4" stroke-width="${size / 420}"/><circle cx="0" cy="0" r="${size / 90}" fill="orange"/></svg><br>${id}</div>`);
}
fs.writeFileSync(`work/tracks/${only[0] ?? 'all'}.html`, '<body style="background:#fff;display:flex;flex-wrap:wrap;margin:0;font:14px sans-serif">' + tiles.join('') + '</body>');
