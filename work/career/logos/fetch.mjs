// Downloads the chosen Commons files and notes licence and author. node work/career/logos/fetch.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { api } from './probe.mjs';
const D = 'work/career/downloads/logos/', M = D + 'meta/commons.json', meta = existsSync(M) ? JSON.parse(readFileSync(M, 'utf8')) : {};
export const fileOf = (t) => t.normalize('NFD').replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/-svg$/, '.svg');
import { picks } from './picks.mjs';
const skip = new Set(picks.filter((p) => p.off || (p.t && !p.c) || p.s || p.g).map((p) => p.n));
const want = [...new Set(readFileSync('work/career/logos/want.txt', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('|')).filter((l) => !skip.has(l[0]) || /Mobil logo|MSC Logo|Chrome icon/.test(l[1])).map((l) => l[1]))].filter((t) => !meta[t] || !existsSync(D + 'commons/' + fileOf(t)));
const strip = (s) => (s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 100);
for (let k = 0; k < want.length; k += 50) {
  const r = await api({ action: 'query', redirects: 1, titles: want.slice(k, k + 50).map((t) => 'File:' + t).join('|'), prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiextmetadatafilter: 'LicenseShortName|Artist|Restrictions' });
  const alias = new Map([...(r.query.normalized ?? []), ...(r.query.redirects ?? [])].map((x) => [x.from, x.to]));
  const by = new Map(Object.values(r.query.pages).map((p) => [p.title, p]));
  for (const t of want.slice(k, k + 50)) { let key = 'File:' + t; while (alias.has(key)) key = alias.get(key); const p = by.get(key); if (!p?.imageinfo) { console.log('MISSING', t); continue; } const i = p.imageinfo[0];
    meta[t] = { title: p.title.slice(5), page: i.descriptionurl, url: i.url, licence: i.extmetadata.LicenseShortName?.value, author: strip(i.extmetadata.Artist?.value), bytes: i.size }; }
  writeFileSync(M, JSON.stringify(meta, null, 1));
}
await new Promise((q) => setTimeout(q, 1000 * (process.argv[2] ?? 0)));
for (const t of want) { if (!meta[t] || meta[t].bytes > 1500000) { console.log('skip', t); continue; }
  for (let i = 0; i < 6; i++) { const r = await fetch(meta[t].url, { headers: { 'user-agent': 'logo-fetch/1.0 (personal, low volume)' } }); if (r.ok) { console.log('got', t); const s = await r.text(); writeFileSync(D + 'commons/' + fileOf(t), s); break; } const w = +(r.headers.get('retry-after') ?? 10); console.log(r.status, w, t); await new Promise((q) => setTimeout(q, (w + 1) * 1000)); }
  await new Promise((q) => setTimeout(q, 30000)); }
console.log('done', Object.keys(meta).length, [...new Set(Object.values(meta).map((m) => m.licence))].join(', '));
