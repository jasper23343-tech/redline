# Download a circuit's raw data: OSM (Overpass, one bbox query) into <raw>/osm/bbox.osm and z14 terrarium DEM
# tiles into <raw>/dem. Then run osm_merge.py, extract_loop.py, build_world.py. Usage:
#   python tools/fetch_track.py spa
#   python tools/osm_merge.py data/raw/spa/osm data/raw/spa/osm.json
#   python tools/extract_loop.py spa && python tools/build_world.py spa && node tools/racing-line.mjs public/data/spa/track.json
import math, os, sys, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from tracks import config
C = config()
s, w, n, e = C['bbox']            # south, west, north, east (track bbox plus the terrain margin)
UA = {'User-Agent': 'track-builder/1.0'}
def get(url, data=None):
    req = urllib.request.Request(url, data=data, headers=UA)
    with urllib.request.urlopen(req, timeout=300) as r: return r.read()
os.makedirs(f"{C['raw']}/osm", exist_ok=True); os.makedirs(f"{C['raw']}/dem", exist_ok=True)
osm = f"{C['raw']}/osm/bbox.osm"
if not os.path.exists(osm):
    q = f'[out:xml][timeout:180];(nwr({s},{w},{n},{e}););(._;>;);out body;'
    open(osm, 'wb').write(get('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': q}).encode()))
def tile(lat, lon, z=14):
    k = 2 ** z; r = math.radians(lat)
    return int((lon + 180) / 360 * k), int((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * k)
(x0, y1), (x1, y0) = tile(s, w), tile(n, e)
for x in range(x0 - 1, x1 + 2):
    for y in range(y0 - 1, y1 + 2):
        f = f"{C['raw']}/dem/14_{x}_{y}.png"
        if not os.path.exists(f): open(f, 'wb').write(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/{x}/{y}.png'))
print('osm', os.path.getsize(osm) // 1024, 'KB;', len(os.listdir(f"{C['raw']}/dem")), 'dem tiles')
