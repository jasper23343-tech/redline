# Chain the Nordschleife relation into an ordered loop of (lat, lon) with per-node attributes.
import json, sys
d = json.load(open('data/raw/osm.json', encoding='utf-8'))
W = {w['id']: w for w in d['ways']}; N = d['nodes']
r = [r for r in d['relations'] if r['id'] == '38566'][0]
pts = []
for m in r['members']:
    w = W[m['ref']]; ns = w['nodes']
    if pts and pts[-1]['id'] != ns[0]:
        if pts[-1]['id'] == ns[-1]: ns = ns[::-1]
        else: raise SystemExit('break at ' + m['ref'])
    t = w['tags']
    for k, nid in enumerate(ns):
        if pts and k == 0: continue
        lat, lon = N[nid]
        pts.append({'id': nid, 'lat': lat, 'lon': lon, 'name': t.get('name'), 'width': float(t.get('width', 9)), 'bridge': t.get('bridge') == 'yes'})
assert pts[0]['id'] == pts[-1]['id'], 'not closed'
pts.pop()
lats = [p['lat'] for p in pts]; lons = [p['lon'] for p in pts]
print(len(pts), 'pts bbox', min(lats), max(lats), min(lons), max(lons))
json.dump(pts, open('data/raw/loop.json', 'w', encoding='utf-8'), ensure_ascii=False)
