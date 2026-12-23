// Logo files that Wikidata lists (P154) for each name.
import { readFileSync, writeFileSync } from 'node:fs';
const root = 'work/career/downloads/logos', names = [...new Set(readFileSync('work/career/logos/names.txt', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('|')[0]))];
const out = {};
for (let k = 0; k < names.length; k += 60) {
  const q = `SELECT ?l ?item ?logo ?links WHERE { VALUES ?l { ${names.slice(k, k + 60).map((n) => JSON.stringify(n) + '@en').join(' ')} } { ?item rdfs:label ?l } UNION { ?item skos:altLabel ?l } ?item wdt:P154 ?logo ; wikibase:sitelinks ?links . }`;
  const r = await fetch('https://query.wikidata.org/sparql?format=json', { method: 'POST', headers: { 'user-agent': 'logo-fetch/1.0 (personal, low volume)', 'content-type': 'application/x-www-form-urlencoded', accept: 'application/sparql-results+json' }, body: 'query=' + encodeURIComponent(q) });
  console.log(k, r.status, r.headers.get('retry-after')); if (!r.ok) { console.log((await r.text()).slice(0, 300)); continue; }
  for (const b of (await r.json()).results.bindings) { const f = decodeURIComponent(b.logo.value.split('FilePath/')[1]); (out[b.l.value] ??= []).push([+b.links.value, f]); }
  await new Promise((r) => setTimeout(r, 3000));
}
for (const n in out) out[n].sort((a, b) => b[0] - a[0]);
writeFileSync(root + '/meta/wikidata.json', JSON.stringify(out, null, 0));
for (const n of names) console.log(n + ': ' + (out[n] ?? []).slice(0, 4).map((x) => x.join(' ')).join(' | '));
