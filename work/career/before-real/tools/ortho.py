"""
Fetch open aerial photos (orthophotos) along a circuit for tracing the trackside layout.

    python tools/ortho.py spa              # tiles within MARGIN m of the track + pit lane
    MARGIN=90 RES=0.25 python tools/ortho.py spa

Tiles are TILE m squares in the circuit's local frame (x east, z south, metres from lat0/lon0), requested in
EPSG:4326 so a pixel maps linearly to local x/z (build_world's to_local is linear in lat/lon). Each tile is
saved as data/raw/<id>/ortho/<i>_<j>.jpg with index.json listing its local bounds.

Sources (open data, credit in the README):
  spa           Wallonia ORTHO 2023 summer, 25 cm, geoservices.wallonie.be, CC BY 4.0 (SPW)
  nordschleife  Rheinland-Pfalz DOP, geo4.service24.rlp.de WMS, dl-de/by-2.0 (GeoBasis-DE / LVermGeoRP)
"""
import json, math, os, sys, time, urllib.parse, urllib.request
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from tracks import TRACKS

TID = sys.argv[1]
C = TRACKS[TID]
MARGIN = float(os.environ.get('MARGIN', 80))
RES = float(os.environ.get('RES', 0.25))
TILE = float(os.environ.get('TILE', 256))
R_EARTH = 6378137.0
LAT0, LON0 = C['lat0'], C['lon0']
COS0 = math.cos(math.radians(LAT0))

SOURCES = {
    'spa': ('arcgis', 'https://geoservices.wallonie.be/arcgis/rest/services/IMAGERIE/ORTHO_2023_ETE/MapServer/export'),
    'nordschleife': ('wms', os.environ.get('WMS', 'https://geo4.service24.rlp.de/wms/rp_dop20.fcgi'), os.environ.get('LAYER', 'rp_dop20')),
}


def to_latlon(x, z):
    return LAT0 - math.degrees(z / R_EARTH), LON0 + math.degrees(x / (R_EARTH * COS0))


def url_for(x0, z0, x1, z1, px, pw):
    lat_n, lon_w = to_latlon(x0, z0)
    lat_s, lon_e = to_latlon(x1, z1)
    src = SOURCES[TID]
    if src[0] == 'arcgis':
        # ArcGIS keeps pixels square in degrees (it would widen the extent otherwise): pw = px / cos(lat)
        q = dict(bbox=f'{lon_w},{lat_s},{lon_e},{lat_n}', bboxSR=4326, imageSR=4326, size=f'{pw},{px}',
                 format='jpg', f='image')
        return src[1] + '?' + urllib.parse.urlencode(q)
    q = dict(SERVICE='WMS', VERSION='1.1.1', REQUEST='GetMap', LAYERS=src[2], STYLES='', SRS='EPSG:4326',
             BBOX=f'{lon_w},{lat_s},{lon_e},{lat_n}', WIDTH=pw, HEIGHT=px, FORMAT='image/jpeg')
    return src[1] + '?' + urllib.parse.urlencode(q)


def main():
    T = json.load(open(f"{C['out']}/track.json"))
    pts = [np.c_[T['x'], T['z']]]
    if T.get('pit') and T['pit'].get('x'):
        pts.append(np.c_[T['pit']['x'], T['pit']['z']])
    P = np.concatenate(pts)
    need = set()
    for x, z in P:
        for i in range(math.floor((x - MARGIN) / TILE), math.floor((x + MARGIN) / TILE) + 1):
            for j in range(math.floor((z - MARGIN) / TILE), math.floor((z + MARGIN) / TILE) + 1):
                need.add((i, j))
    out = f"{C['raw']}/ortho"
    os.makedirs(out, exist_ok=True)
    px = int(round(TILE / RES))
    pw = int(round(px / COS0)) if SOURCES[TID][0] == 'arcgis' else px
    index = {'res': RES, 'tile': TILE, 'px': px, 'pw': pw, 'source': SOURCES[TID][1], 'tiles': []}
    total = 0
    for n, (i, j) in enumerate(sorted(need)):
        x0, z0 = i * TILE, j * TILE
        path = f'{out}/{i}_{j}.jpg'
        if not os.path.exists(path) or os.path.getsize(path) < 2000:
            req = urllib.request.Request(url_for(x0, z0, x0 + TILE, z0 + TILE, px, pw), headers={'User-Agent': 'trackside-research/1.0'})
            for attempt in range(4):
                try:
                    data = urllib.request.urlopen(req, timeout=90).read()
                    if data[:2] != b'\xff\xd8':
                        raise RuntimeError('not a jpeg: ' + data[:200].decode('latin1'))
                    open(path, 'wb').write(data)
                    break
                except Exception as e:
                    print('retry', i, j, e)
                    time.sleep(3 * (attempt + 1))
            else:
                raise SystemExit(f'failed tile {i},{j}')
            time.sleep(0.3)
        total += os.path.getsize(path)
        index['tiles'].append({'i': i, 'j': j, 'x0': x0, 'z0': z0, 'x1': x0 + TILE, 'z1': z0 + TILE})
        print(f'{n + 1}/{len(need)} {i},{j} {total / 1e6:.1f} MB', flush=True)
    json.dump(index, open(f'{out}/index.json', 'w'), indent=1)
    print('done', len(need), 'tiles', f'{total / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
