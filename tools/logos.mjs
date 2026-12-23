// Packs the partner logos: node work/career/turn.mjs logos node tools/logos.mjs [contact-sheet folder]
// Sources and choices: work/career/logos/{want.txt,picks.mjs}. Output: public/career/logos/brands.json and work/career/logos/SOURCES.md
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { picks } from '../work/career/logos/picks.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.USERPROFILE + '/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const D = 'work/career/downloads/logos/', L = 'work/career/logos/', out = process.argv[2];
const meta = existsSync(D + 'meta/commons.json') ? JSON.parse(readFileSync(D + 'meta/commons.json', 'utf8')) : {};
const fileOf = (t) => t.normalize('NFD').replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/-svg$/, '.svg');
const list = new Map(readFileSync(L + 'want.txt', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('|')).map(([n, c]) => [n, { n, c }]));
for (const p of picks) { if (p.off) { list.delete(p.n); continue; } const was = list.get(p.n); const real = p.c && existsSync(D + 'commons/' + fileOf(p.c)); list.set(p.n, real ? { ...p, t: undefined, under: undefined, over: undefined, box: undefined, ink: undefined, mark: undefined, back: p.rback, colour: undefined } : p.t || p.s || p.g ? { ...p, c: undefined } : { ...was, ...p }); }
const type = Object.fromEntries([...list.values()].filter((p) => p.t).map((p) => [p.n, p.t]));
const letters = JSON.parse(execFileSync('python', [L + 'letters.py'], { input: JSON.stringify(type), encoding: 'utf8', maxBuffer: 1e8 }));
const missing = [], jobs = [];
for (const p of list.values()) {
  const o = { ...p.o, fill: p.fill, recolour: p.recolour, box: p.box };
  if (p.t) { const parts = [...(p.under ?? []), ...letters[p.n], ...(p.over ?? [])]; let mark; if (p.mark) { const f = p.mark.s ? `${D}simple-icons/${p.mark.s}.svg` : D + 'commons/' + fileOf(p.mark.c); if (!existsSync(f)) { missing.push(p.n + ' (mark)'); continue; } mark = { ...p.mark, svg: readFileSync(f, 'utf8') }; } jobs.push({ p, o, mark, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">${parts.map((s) => `<path ${s.st ? `fill="none" stroke-width="${s.st}" stroke-linejoin="${s.rd ? 'round' : 'miter'}" stroke-linecap="${s.rd ? 'round' : 'butt'}" stroke` : 'fill'}="${s.fill ?? p.ink ?? '#111111'}" ${s.eo ? 'fill-rule="evenodd"' : ''} ${s.st && s.skip ? 'data-skip="1"' : ''} transform="translate(${s.dx ?? 0} ${s.dy ?? 0})" d="${s.d}"/>`).join('')}</svg>` }); continue; }
  const f = p.s ? `${D}simple-icons/${p.s}.svg` : p.g ? `${D}gilbarbara/${p.g}.svg` : D + 'commons/' + fileOf(p.c ?? '');
  if (!p.c && !p.s && !p.g || !existsSync(f)) { missing.push(p.n); continue; }
  jobs.push({ p, o, svg: readFileSync(f, 'utf8') });
}
const b = await chromium.launch({ channel: 'msedge', headless: true, timeout: 60000 });
const all = [], report = [];
try {
  const page = await b.newPage({ viewport: { width: 1600, height: 1000 }, offline: true });
  page.on('pageerror', (e) => console.log('PAGE', e.message));
  await page.setContent('<!doctype html><body></body>'); await page.addScriptTag({ path: L + 'flatten.js' });
  for (const { p, o, svg, mark } of jobs) {
    const r = await page.evaluate(([svg, o, mark]) => { try { const f = flatten(svg, o); if (mark) f.shapes.unshift(...place(flatten(mark.svg).shapes, mark)); let s = f.shapes; if (o.area) s = area(s, o.area); if (o.recolour) for (const q of s) if (typeof q.fill === 'string') q.fill = o.recolour[q.fill] ?? q.fill; if (o.fill) for (const q of s) q.fill = o.fill; return { warn: f.warn, n: s.length, dump: o.dump && s.map((q) => (typeof q.fill === 'string' ? q.fill : 'ramp') + (q.stroke ? ' line' : '')), ...(s.length ? pack(s, o) : {}) }; } catch (e) { return { warn: [e.stack.slice(0, 300)] }; } }, [svg, o, mark]);
    if (!r.s?.length) { console.log('EMPTY', p.n, r.warn); continue; }
    if (r.dump) console.log(p.n, r.dump.map((x, i) => i + ' ' + x).join(', '));
    if (r.warn.length) console.log('look at', p.n, r.warn.join(', '));
    const e = { n: p.n, w: r.w, h: r.h, c: p.colour ?? r.c, b: p.back ?? '#ffffff', s: r.s, ...(p.a ? { a: p.a } : {}) }; all.push(e);
    const m = p.c && meta[p.c], q = (s) => String(s ?? '').replace(/\|/g, '/');
    report.push(p.t ? `| ${p.n} | lettering | drawn here with ${[...new Set(p.t.flatMap((l) => l.runs.map((x) => ({ saira: 'Saira', barlow: 'Barlow Semi Condensed', stix: 'STIX' }[x.f] ?? 'Inter'))))].join(', ')}${p.mark ? ', with the mark from ' + (p.mark.s ? 'simple-icons ' + p.mark.s + ' (CC0)' : `[${meta[p.mark.c]?.title}](${meta[p.mark.c]?.page}) (${meta[p.mark.c]?.licence})`) : ''} (fonts OFL 1.1) | |` : p.s ? `| ${p.n} | vector | [simple-icons 16.41.0, ${p.s}](https://github.com/simple-icons/simple-icons/blob/16.41.0/icons/${p.s}.svg) | CC0 1.0 |` : p.g ? `| ${p.n} | vector | [gilbarbara/logos, ${p.g}](https://github.com/gilbarbara/logos/blob/main/logos/${p.g}.svg) | CC0 1.0 |` : `| ${p.n} | vector | [${q(m?.title)}](${m?.page}) by ${q(m?.author) || 'unknown'} | ${q(m?.licence)} |`);
  }
  const text = JSON.stringify(all); mkdirSync('public/career/logos', { recursive: true }); writeFileSync('public/career/logos/brands.json', text);
  const names = new Map(); for (const e of all) for (const x of [e.n, ...(e.a ?? [])]) { const k = x.normalize('NFD').toLowerCase().replace(/&/g, 'and').replace(/\+/g, 'plus').replace(/[^a-z0-9]/g, ''); if (names.has(k)) console.log('TWICE', x, 'in', e.n, 'and', names.get(k)); names.set(k, e.n); }
  const vectors = report.filter((r) => r.includes('| vector |')).length;
  writeFileSync(L + 'SOURCES.md', `# Logo sources\n\n${all.length} logos: ${vectors} real vectors, ${all.length - vectors} drawn as lettering. The marks belong to their owners; the licence column covers the drawing files only. Vector files were cleaned, flattened and scaled by tools/logos.mjs.\n\n| Logo | Kind | Source | Licence |\n|---|---|---|---|\n${report.sort().join('\n')}\n`);
  console.log(all.length, 'logos,', vectors, 'vectors,', (text.length / 1024).toFixed(0), 'KB. Not downloaded:', missing.join(', '));
  console.log('largest', all.map((e) => [JSON.stringify(e).length, e.n]).sort((x, y) => y[0] - x[0]).slice(0, 12).map((x) => x[1] + ' ' + (x[0] / 1024).toFixed(0)).join(', '));
} finally { await b.close(); }
