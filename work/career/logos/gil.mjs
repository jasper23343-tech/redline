import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
const D = 'work/career/downloads/logos/gilbarbara/'; mkdirSync(D, { recursive: true });
const g = await (await fetch('https://data.jsdelivr.com/v1/packages/gh/gilbarbara/logos@main?structure=flat')).json();
const have = new Set(g.files.map((x) => x.name).filter((x) => x.startsWith('/logos/')).map((x) => x.slice(7, -4)));
if (!process.argv[2]) console.log([...have].filter((x) => x > 'safari').join(' '));
for (const n of process.argv.slice(2)) { if (!have.has(n)) { console.log('no', n); continue; } const r = await fetch(`https://cdn.jsdelivr.net/gh/gilbarbara/logos@main/logos/${n}.svg`); if (r.ok) writeFileSync(D + n + '.svg', await r.text()); else console.log(r.status, n); }
