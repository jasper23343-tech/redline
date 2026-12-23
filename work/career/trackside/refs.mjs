import { writeFileSync } from 'node:fs';
const out = 'work/career/downloads/trackside/refs', H = { 'User-Agent': 'trackside-reference-lookup/1.0' };
const nap = (s) => new Promise((f) => setTimeout(f, s * 1000));
async function get(u) {
  for (let k = 0; k < 4; k++) {
    const r = await fetch(u, { headers: H });
    if (r.status !== 429 && r.ok) return r;
    await nap(Math.max(60 * (k + 1), Number(r.headers.get('retry-after')) || 0));
  }
  return null;
}
for (const a of process.argv.slice(2)) {
  const [key, q] = a.split('=');
  const u = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrsearch: q + ' filetype:bitmap', gsrnamespace: 6, gsrlimit: 2, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: 960 });
  await nap(20);
  const res = await get(u), d = res ? await res.json() : {};
  for (const [i, p] of Object.values(d.query?.pages ?? {}).sort((x, y) => x.index - y.index).entries()) {
    const ii = p.imageinfo[0], r = await get(ii.thumburl);
    if (!r) { console.log(key, i, 'gave up'); continue; }
    writeFileSync(`${out}/${key}${i}.jpg`, Buffer.from(await r.arrayBuffer())); console.log(key, i, p.title, ii.extmetadata.LicenseShortName?.value);
    await nap(5);
  }
}
