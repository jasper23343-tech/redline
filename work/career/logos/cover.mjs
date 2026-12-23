// Every name used by the career code that has no logo.
import { readFileSync, readdirSync } from 'node:fs';
const k = (n) => n.normalize('NFD').toLowerCase().replace(/&/g, 'and').replace(/\+/g, 'plus').replace(/[^a-z0-9]/g, ''), have = new Set(JSON.parse(readFileSync('public/career/logos/brands.json', 'utf8')).flatMap((e) => [e.n, ...(e.a ?? [])]).map(k)), miss = new Map();
for (const f of ['karts', 'f4', 'f3', 'f2', 'f1']) { const { teams } = await import(`file:///C:/Users/soups/Documents/redline/src/career/data/${f}.ts`); for (const t of teams) for (const n of [t.mark, ...t.sponsors]) if (!have.has(k(n))) miss.set(n, f); }
for (const m of readFileSync('src/career/scene/trackside/partners.ts', 'utf8').matchAll(/\['([^']+)', '#/g)) if (!have.has(k(m[1]))) miss.set(m[1], 'boards');
console.log([...miss].map((x) => x.join(' (') + ')').join(', ') || 'all covered');
