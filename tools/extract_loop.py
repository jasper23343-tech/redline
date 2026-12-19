# Chain a circuit's OSM ways (a relation's members, or a listed way order) into an ordered loop of
# (lat, lon) with per-node attributes. Usage: python tools/extract_loop.py [track id]  (see tools/tracks.py)
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from tracks import config
C = config()
d = json.load(open(f"{C['raw']}/osm.json", encoding='utf-8'))
W = {w['id']: w for w in d['ways']}; N = d['nodes']
if 'relation' in C:
    refs = [m['ref'] for m in [r for r in d['relations'] if r['id'] == C['relation']][0]['members']]
else:
    refs = C['ways']
names = C.get('way_names', {})
pts = []
for ref in refs:
    w = W[ref]; ns = w['nodes']
    if pts and pts[-1]['id'] != ns[0]:
        if pts[-1]['id'] == ns[-1]: ns = ns[::-1]
        else: raise SystemExit('break at ' + ref)
    t = w['tags']
    for k, nid in enumerate(ns):
        if pts and k == 0: continue
        lat, lon = N[nid]
        nm = names.get(ref, t.get('name'))
        wd = t.get('width') or C.get('widths', {}).get(nm, C['default_width'])   # OSM tag, else per-section table
        pts.append({'id': nid, 'lat': lat, 'lon': lon, 'name': nm,
                    'width': float(wd), 'bridge': t.get('bridge') == 'yes'})
assert pts[0]['id'] == pts[-1]['id'], 'not closed'
pts.pop()
lats = [p['lat'] for p in pts]; lons = [p['lon'] for p in pts]
print(C['id'], len(pts), 'pts bbox', min(lats), max(lats), min(lons), max(lons))
json.dump(pts, open(f"{C['raw']}/loop.json", 'w', encoding='utf-8'), ensure_ascii=False)
