import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const D = 'work/career/downloads/logos/', n = (x) => x.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();
const s = JSON.parse(readFileSync(D + 'meta/simple-icons.json')), m = new Map(s.map((i) => [n(i.title), i]));
const slugOf = (i) => i.slug ?? i.title.toLowerCase().replace(/\+/g, 'plus').replace(/\./g, 'dot').replace(/&/g, 'and').normalize('NFD').replace(/[^a-z0-9]/g, '');
for (const l of readFileSync('work/career/logos/names.txt', 'utf8').split(/\r?\n/).filter(Boolean)) { const i = m.get(n(l.split('|')[0])); if (!i) continue; const f = D + 'simple-icons/' + slugOf(i) + '.svg'; if (existsSync(f)) continue;
  const r = await fetch('https://cdn.jsdelivr.net/npm/simple-icons@16.41.0/icons/' + slugOf(i) + '.svg'); if (r.ok) writeFileSync(f, await r.text()); else console.log('miss', i.title, r.status); }
const g = await (await fetch('https://data.jsdelivr.com/v1/packages/gh/gilbarbara/logos@main?structure=flat')).json(); console.log(g.message ?? '', (g.files ?? []).map((x) => x.name).filter((x) => x.startsWith('/logos/')).map((x) => x.slice(7, -4)).join(' '));
