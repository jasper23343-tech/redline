# Builds the Nordschleife world data for the game from OSM + terrain tiles.
# Outputs to public/data/nordschleife/:
#   track.json      centerline samples (2 m) with width, bank, profile flags, sections, bridges
#   terrain.bin     Float32 heightmap (carved to fit the road), see terrain.json for the grid
#   terrain.json    grid metadata
#   landcover.png   RGBA 4 m/px: R forest, G farmland/meadow-ness, B paved, A distance-to-track/2 m
#   trees.bin       Float32 x,z,scale,kind per tree
#   buildings.json  footprints in local meters with heights
import json, math, os, sys
import numpy as np
from scipy.interpolate import splprep, splev
from scipy.ndimage import gaussian_filter1d, gaussian_filter, distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from dem import sample as dem_sample

OUT = 'public/data/nordschleife'
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1927)

LAT0, LON0 = 50.3590, 6.9630
R_EARTH = 6378137.0
def to_local(lat, lon):
    lat = np.asarray(lat, float); lon = np.asarray(lon, float)
    x = np.radians(lon - LON0) * R_EARTH * math.cos(math.radians(LAT0))
    z = -np.radians(lat - LAT0) * R_EARTH          # z points south (three.js: x east, y up, z south)
    return x, z
def to_latlon(x, z):
    lon = LON0 + np.degrees(np.asarray(x) / (R_EARTH * math.cos(math.radians(LAT0))))
    lat = LAT0 - np.degrees(np.asarray(z) / R_EARTH)
    return lat, lon

osm = json.load(open('data/raw/osm.json', encoding='utf-8'))
NODES = osm['nodes']
WAYS = {w['id']: w for w in osm['ways']}
loop = json.load(open('data/raw/loop.json', encoding='utf-8'))

# ---------------------------------------------------------------- centerline
lx, lz = to_local([p['lat'] for p in loop], [p['lon'] for p in loop])
# densify the raw polyline to <=6 m so the spline cannot overshoot long straight segments
dx, dz, didx = [], [], []
for i in range(len(lx)):
    j = (i + 1) % len(lx)
    seg = math.hypot(lx[j] - lx[i], lz[j] - lz[i]); n = max(1, int(seg / 6))
    for k in range(n):
        t = k / n
        dx.append(lx[i] + (lx[j] - lx[i]) * t); dz.append(lz[i] + (lz[j] - lz[i]) * t); didx.append(i + t)
dx, dz, didx = np.array(dx), np.array(dz), np.array(didx)
tck, u = splprep([dx, dz], s=len(dx) * 0.35, per=1)
uu = np.linspace(0, 1, 60000, endpoint=False)
fx, fz = splev(uu, tck)
seg = np.hypot(np.diff(fx, append=fx[0]), np.diff(fz, append=fz[0]))
cum = np.concatenate([[0], np.cumsum(seg)])
LENGTH = cum[-1]
STEP = 2.0
NS = int(round(LENGTH / STEP))
STEP = LENGTH / NS
s = np.arange(NS) * STEP
uS = np.interp(s, cum, np.append(uu, 1.0))
cx, cz = splev(uS, tck)
cx, cz = np.array(cx), np.array(cz)
print(f'length {LENGTH:.0f} m, {NS} samples')

# map every sample back to the OSM node it came from (for names / widths / bridges)
tree_raw = cKDTree(np.c_[lx, lz])
_, near_raw = tree_raw.query(np.c_[cx, cz])
# better: use spline parameter -> densified index -> raw index, which follows order
raw_at = np.interp(uS, u, didx)
raw_i = np.floor(raw_at).astype(int) % len(loop)
names = [loop[i]['name'] for i in raw_i]
width = np.array([loop[i]['width'] for i in raw_i], float)

def circ_smooth(a, sigma):
    return gaussian_filter1d(a, sigma, mode='wrap')
width = circ_smooth(width, 12)            # 24 m blend between tagged widths
width = np.clip(width, 7.0, 12.5)

# tangent / normal / curvature (2D)
tx = np.gradient(np.concatenate([cx[-3:], cx, cx[:3]]))[3:-3]
tz = np.gradient(np.concatenate([cz[-3:], cz, cz[:3]]))[3:-3]
tl = np.hypot(tx, tz); tx /= tl; tz /= tl
heading = np.unwrap(np.arctan2(tz, tx))
curv = np.gradient(np.concatenate([heading[-3:] - (heading[-1] - heading[0] + (heading[1] - heading[0])), heading, heading[:3] + (heading[-1] - heading[0] + (heading[1] - heading[0]))]))[3:-3] / STEP
curv = circ_smooth(curv, 2)
# right-hand normal (x east, z south, y up): right of travel = (-tz, tx)? travel (tx,tz); up=(0,1,0)
# right = travel x up = (tx,0,tz)x(0,1,0) = (0*0-tz*1, tz*0-tx*0, tx*1-0) = (-tz, 0, tx)
rx, rz = -tz, tx

# ---------------------------------------------------------------- crossings with other OSM ways
def seg_intersect(p1, p2, q1, q2):
    d = (p2[0]-p1[0])*(q2[1]-q1[1]) - (p2[1]-p1[1])*(q2[0]-q1[0])
    if abs(d) < 1e-9: return None
    t = ((q1[0]-p1[0])*(q2[1]-q1[1]) - (q1[1]-p1[1])*(q2[0]-q1[0])) / d
    v = ((q1[0]-p1[0])*(p2[1]-p1[1]) - (q1[1]-p1[1])*(p2[0]-p1[0])) / d
    if 0 <= t <= 1 and 0 <= v <= 1: return t
    return None
ctree = cKDTree(np.c_[cx, cz])
def crossings(w):
    try: pts = np.array([to_local(*NODES[n]) for n in w['nodes']])
    except KeyError: return []
    if len(pts) < 2 or ctree.query(pts)[0].min() > 80: return []
    out = []
    for a in range(len(pts) - 1):
        i0 = ctree.query((pts[a] + pts[a + 1]) / 2)[1]
        for i in range(i0 - 60, i0 + 60):
            i %= NS; j = (i + 1) % NS
            tt = seg_intersect((cx[i], cz[i]), (cx[j], cz[j]), pts[a], pts[a + 1])
            if tt is not None:
                out.append(((i + tt) * STEP, math.atan2(pts[a+1][1]-pts[a][1], pts[a+1][0]-pts[a][0]))); break
    return out
# the track's own bridges: man_made=bridge outlines crossed twice by the centerline
bridge = np.zeros(NS, bool)
track_bridges = []
for w in osm['ways']:
    if w['tags'].get('man_made') != 'bridge': continue
    cs = sorted(c[0] for c in crossings(w))
    if len(cs) >= 2 and cs[-1] - cs[0] < 120:
        a, b = cs[0] - 1.0, cs[-1] + 1.0
        track_bridges.append([a, b])
        bridge[int(a // STEP):int(b // STEP) + 1] = True
# roads crossing over the track
over = []
for w in osm['ways']:
    t = w['tags']
    if t.get('highway') == 'raceway' or t.get('bridge') not in ('yes', 'viaduct'): continue
    if not (t.get('highway') or t.get('railway')): continue
    for sv, ang in crossings(w):
        wd = float(t.get('width', {'primary': 9, 'secondary': 8, 'tertiary': 7, 'footway': 3, 'path': 3, 'service': 5}.get(t.get('highway'), 6)))
        over.append({'s': float(sv), 'angle': ang, 'width': wd, 'kind': t.get('highway') or 'rail', 'name': t.get('name') or t.get('ref') or ''})
over.sort(key=lambda b: b['s'])
dedup = []
for b in over:
    if dedup and abs(dedup[-1]['s'] - b['s']) < 12: continue
    dedup.append(b)
over = dedup
# man_made=bridge outlines also exist for the bridges that cross OVER the track: drop those
track_bridges = [r for r in track_bridges if not any(r[0] - 3 <= b['s'] <= r[1] + 3 for b in over)]
bridge[:] = False
for a, b in track_bridges: bridge[int(a // STEP):int(b // STEP) + 1] = True
print('track bridges', [(round(a), round(b)) for a, b in track_bridges])
print('over bridges', [(round(b['s']), b['kind'], b['name']) for b in over])

# ---------------------------------------------------------------- elevation
lat, lon = to_latlon(cx, cz)
h_raw = dem_sample(lat, lon)
# DEM is ~25 m effective; sample a small lateral cross to reduce single-pixel tree bias, then smooth
hl = dem_sample(*to_latlon(cx + rx * 6, cz + rz * 6)); hr = dem_sample(*to_latlon(cx - rx * 6, cz - rz * 6))
h0 = np.minimum(h_raw, (hl + hr) * 0.5 + 1.0)
h = circ_smooth(h0, 14)            # sigma 28 m
# bridges carry the road over low ground: hold the height across them
for _ in range(2):
    h = np.where(bridge, circ_smooth(h, 30), h)
h = circ_smooth(h, 4)
# limit grades to the real circuit's range (+17 % / -11 % quoted; allow a little more) with
# an iterative projection that keeps the profile shape and closes the loop
UP, DN = 0.175, 0.135
for it in range(3000):
    dh = np.roll(h, -1) - h
    lim = np.clip(dh, -DN * STEP, UP * STEP)
    ex = dh - lim
    if np.abs(ex).max() < 1e-4: break
    h = h + 0.5 * ex - 0.5 * np.roll(ex, 1)
    if it % 25 == 24 and it < 2000: h = circ_smooth(h, 1.2)
grade = np.gradient(h) / STEP
print(f'elev {h.min():.0f}..{h.max():.0f}  max grade {grade.max()*100:.1f}% min {grade.min()*100:.1f}%')

# ---------------------------------------------------------------- cross-section: bank, kerbs, run-off
# positive curvature here = turning toward +heading = turning right in screen space? decide via cross product
# turning right means the travel vector rotates toward the right-hand normal.
turn_right = curv > 0  # with z south, increasing atan2(z,x) heading rotates from east toward south = clockwise from above = right turn
ksm = circ_smooth(curv, 6)
bank = np.clip(np.abs(ksm) * 120, 0, 3.5) * np.sign(ksm)   # degrees; + means right side lower (banked into right turn)
names_arr = np.array([n or '' for n in names])
# Karussell: banked concrete bowl on the inside of the long left-hander
kar = names_arr == 'Karussell'
bowl = np.zeros(NS)
if kar.any():
    idx = np.where(kar)[0]
    core = np.zeros(NS); core[idx] = 1
    core = circ_smooth(core, 10)
    bowl = np.clip(core * 1.4 - 0.2, 0, 1)
minik = names_arr == 'Mini-Karussell'
if minik.any():
    core = np.zeros(NS); core[np.where(minik)[0]] = 1
    core = circ_smooth(core, 8)
    bowl = np.maximum(bowl, np.clip(core * 1.2 - 0.3, 0, 1) * 0.5)
bowl = bowl * np.sign(ksm)   # + means the dished concrete is on the right-hand side (inside of a right turn)

# kerbs where corners are tight: inside of corner (apex) and a little on exits
absk = np.abs(ksm)
kerb_in = (absk > 1 / 260).astype(float)
kerb_in = (circ_smooth(kerb_in, 3) > 0.35)
# verge (distance from road edge to armco). Wider in fast sections, narrower in villages/forest
verge = 2.2 + 3.0 * rng.random(NS)
verge = circ_smooth(verge, 40) * 1.0 + np.clip(absk * 400, 0, 2.5)
verge = circ_smooth(verge, 6)

# ---------------------------------------------------------------- sections and bridges
sections = []
cur = None
for i in range(NS):
    nm = names[i] or None
    if nm is None:
        continue
    if cur is None or cur['name'] != nm:
        if cur: cur['s1'] = float(s[i])
        cur = {'name': nm, 's0': float(s[i]), 's1': float(LENGTH)}
        sections.append(cur)
# merge split sections with identical names (e.g., Breidscheid x3 with an unnamed bridge between)
merged = []
for sec in sections:
    if merged and merged[-1]['name'] == sec['name'] and sec['s0'] - merged[-1]['s1'] < 120:
        merged[-1]['s1'] = sec['s1']
    else:
        merged.append(dict(sec))
sections = merged

# start/finish on the T13 straight: middle of the "T13" way
t13 = [x for x in sections if x['name'] == 'T13']
start_s = (t13[0]['s0'] + t13[0]['s1']) * 0.5 if t13 else 0.0
# rotate arrays so s=0 is the start line
shift = int(round(start_s / STEP))
def roll(a): return np.roll(a, -shift, axis=0)
cx, cz, h, width, bank, bowl, verge, curv = map(roll, (cx, cz, h, width, bank, bowl, verge, curv))
kerb_in = roll(kerb_in); bridge = roll(bridge); names = list(roll(np.array(names, dtype=object)))
rx, rz, tx, tz = map(roll, (rx, rz, tx, tz))
for sec in sections:
    sec['s0'] = (sec['s0'] - shift * STEP) % LENGTH; sec['s1'] = (sec['s1'] - shift * STEP) % LENGTH
sections.sort(key=lambda a: a['s0'])

# shift bridge ranges with the start line
track_bridges = [[(a_ - shift * STEP) % LENGTH, (b_ - shift * STEP) % LENGTH] for a_, b_ in track_bridges]
for b_ in over: b_['s'] = (b_['s'] - shift * STEP) % LENGTH
over.sort(key=lambda b_: b_['s'])
ctree = cKDTree(np.c_[cx, cz])

# ---------------------------------------------------------------- terrain grid (carved)
MARGIN = 1400.0
x0, x1 = cx.min() - MARGIN, cx.max() + MARGIN
z0, z1 = cz.min() - MARGIN, cz.max() + MARGIN
CELL = 8.0
nx = int(math.ceil((x1 - x0) / CELL)) + 1; nz = int(math.ceil((z1 - z0) / CELL)) + 1
gx = x0 + np.arange(nx) * CELL; gz = z0 + np.arange(nz) * CELL
GX, GZ = np.meshgrid(gx, gz)
glat, glon = to_latlon(GX, GZ)
H = dem_sample(glat.ravel(), glon.ravel()).reshape(nz, nx)
H = gaussian_filter(H, 0.8)
print('terrain grid', nx, nz)

# nearest centerline sample for each grid point
d, ni = ctree.query(np.c_[GX.ravel(), GZ.ravel()])
d = d.reshape(nz, nx); ni = ni.reshape(nz, nx)
lat_t = (GX - cx[ni]) * rx[ni] + (GZ - cz[ni]) * rz[ni]       # signed lateral distance (+ right)
hw = width[ni] * 0.5
def road_height(i, t):
    # surface height of the road cross-section at lateral offset t (matches runtime TrackSurface)
    b = np.radians(bank[i])
    y = h[i] - np.tan(b) * t                                  # + bank lowers the right side
    y = y - 0.015 * np.minimum(np.abs(t), width[i] * 0.5)     # crown
    # Karussell / Mini-Karussell dish (matches TrackData.surfaceHeight)
    bw = bowl[i]; hw_ = width[i] * 0.5
    on = (bw != 0) & (np.sign(t) == np.sign(bw))
    u = np.maximum(0, np.minimum(np.abs(t), hw_ + 1.5) - hw_ * 0.15)
    y = y - np.where(on, np.abs(bw) * 0.24 * u, 0)
    return y
edge = hw + verge[ni]
yr = road_height(ni, np.clip(lat_t, -edge, edge))
# outside the barrier the ground continues from the verge level, then blends into the DEM
dout = np.maximum(0, np.abs(lat_t) - edge)
blend = np.clip(dout / 45.0, 0, 1); blend = blend * blend * (3 - 2 * blend)
Hc = yr - 0.04 * np.minimum(dout, 6) + (H - yr) * blend
# under the road/verge ribbon: push down so it never pokes through the road mesh
under = np.abs(lat_t) < edge + 3.0
Hc = np.where(under, yr - 0.8, Hc)
H = np.where(d < 300, Hc, H)
# smooth the seam a touch outside the ribbon only
Hs = gaussian_filter(H, 0.7)
H = np.where(under, H, np.where(d < 80, Hs, H))
H.astype('<f4').tofile(f'{OUT}/terrain.bin')
json.dump({'x0': x0, 'z0': z0, 'cell': CELL, 'nx': nx, 'nz': nz, 'hmin': float(H.min()), 'hmax': float(H.max())}, open(f'{OUT}/terrain.json', 'w'))

# ---------------------------------------------------------------- landcover raster
LC = 4.0
lw = int(math.ceil((x1 - x0) / LC)); lh = int(math.ceil((z1 - z0) / LC))
def to_px(pts): return [((p[0] - x0) / LC, (p[1] - z0) / LC) for p in pts]
img_forest = Image.new('L', (lw, lh), 0); img_farm = Image.new('L', (lw, lh), 0); img_paved = Image.new('L', (lw, lh), 0)
img_scrub = Image.new('L', (lw, lh), 0); img_water = Image.new('L', (lw, lh), 0)
dF, dA, dP, dS, dW = (ImageDraw.Draw(i) for i in (img_forest, img_farm, img_paved, img_scrub, img_water))
def way_pts(w):
    out = []
    for n in w['nodes']:
        if n in NODES: out.append(to_local(*NODES[n]))
    return [(float(a), float(b)) for a, b in out]
def cls(t):
    lu, na = t.get('landuse'), t.get('natural')
    if lu == 'forest' or na == 'wood': return 'forest'
    if lu in ('farmland',): return 'farm'
    if lu in ('meadow', 'grass', 'orchard') or na in ('grassland',): return 'meadow'
    if na in ('scrub', 'heath'): return 'scrub'
    if na == 'water' or lu in ('reservoir', 'basin'): return 'water'
    if t.get('amenity') == 'parking' or lu in ('residential', 'commercial', 'industrial', 'retail', 'farmyard', 'construction'): return 'paved'
    return None
def fill(kind, poly, val=255):
    if len(poly) < 3: return
    p = to_px(poly)
    {'forest': dF, 'farm': dA, 'meadow': dA, 'scrub': dS, 'water': dW, 'paved': dP}[kind].polygon(p, fill=val if kind != 'meadow' else 90)
# relations (multipolygons): join member ways into rings
def rings_from(members):
    segs = []
    for m in members:
        if m['type'] != 'way' or m['ref'] not in WAYS: continue
        segs.append((m['role'], [n for n in WAYS[m['ref']]['nodes'] if n in NODES]))
    out = {'outer': [], 'inner': []}
    for role in ('outer', 'inner'):
        pool = [sg for r, sg in segs if (r or 'outer') == role and len(sg) > 1]
        while pool:
            ring = pool.pop(0)
            changed = True
            while ring[0] != ring[-1] and changed:
                changed = False
                for k, sg in enumerate(pool):
                    if sg[0] == ring[-1]: ring = ring + sg[1:]
                    elif sg[-1] == ring[-1]: ring = ring + sg[::-1][1:]
                    elif sg[-1] == ring[0]: ring = sg + ring[1:]
                    elif sg[0] == ring[0]: ring = sg[::-1] + ring[1:]
                    else: continue
                    pool.pop(k); changed = True; break
            out[role].append([(float(a), float(b)) for a, b in (to_local(*NODES[n]) for n in ring)])
    return out
order = ['meadow', 'farm', 'forest', 'scrub', 'water', 'paved']
polys = {k: [] for k in order}; holes = {k: [] for k in order}
for w in osm['ways']:
    c = cls(w['tags'])
    if c and len(w['nodes']) > 3 and w['nodes'][0] == w['nodes'][-1]: polys[c].append(way_pts(w))
for r in osm['relations']:
    if r['tags'].get('type') != 'multipolygon': continue
    c = cls(r['tags'])
    if not c: continue
    rg = rings_from(r['members'])
    polys[c] += rg['outer']; holes[c] += rg['inner']
for k in order:
    for p in polys[k]: fill(k, p)
    for p in holes[k]:
        if len(p) > 2:
            {'forest': dF, 'farm': dA, 'meadow': dA, 'scrub': dS, 'water': dW, 'paved': dP}[k].polygon(to_px(p), fill=0)
# roads and tracks painted as paved lines
road_w = {'motorway': 12, 'primary': 8, 'primary_link': 6, 'secondary': 7, 'secondary_link': 6, 'tertiary': 6.5, 'unclassified': 5, 'residential': 5.5, 'living_street': 5,
          'service': 4, 'track': 3, 'raceway': 10}
road_lines = []
for w in osm['ways']:
    hw_ = w['tags'].get('highway')
    if hw_ in road_w and not w['tags'].get('tunnel'):
        p = way_pts(w)
        if len(p) > 1:
            wd = road_w[hw_]
            dP.line(to_px(p), fill=255 if hw_ != 'track' else 150, width=max(1, int(round(wd / LC))))
            if hw_ not in ('track', 'raceway'):
                road_lines.append({'w': wd, 'p': [[round(a, 1), round(b, 1)] for a, b in p]})
A_forest = np.asarray(img_forest, float) / 255
A_farm = np.asarray(img_farm, float) / 255
A_paved = np.asarray(img_paved, float) / 255
A_scrub = np.asarray(img_scrub, float) / 255
A_water = np.asarray(img_water, float) / 255
# buildings: also mark as paved-ish ground and clear forest
bld_out = []
for w in osm['ways']:
    t = w['tags']
    if 'building' not in t or w['nodes'][0] != w['nodes'][-1]: continue
    p = way_pts(w)
    if len(p) < 4: continue
    pc = np.mean(np.array(p), axis=0)
    dd, _ = ctree.query(pc)
    if dd > 3200: continue
    lv = t.get('building:levels'); hh = t.get('height')
    try: height = float(hh.split()[0]) if hh else (float(lv) * 3.0 + 1.5 if lv else None)
    except ValueError: height = None
    kind = t.get('building')
    if height is None:
        height = {'garage': 3.0, 'garages': 3.0, 'shed': 3.0, 'roof': 4.0, 'grandstand': 14.0, 'church': 12.0, 'industrial': 9.0, 'commercial': 9.0, 'hotel': 13.0, 'barn': 7.0, 'farm_auxiliary': 6.5}.get(kind, 6.0 + float(rng.random()) * 2.5)
    bld_out.append({'p': [[round(a, 2), round(b, 2)] for a, b in p[:-1]], 'h': round(height, 1), 'k': kind, 'r': t.get('roof:shape')})
# distance to track centerline (in landcover pixels -> meters)
LX = x0 + (np.arange(lw) + 0.5) * LC; LZ = z0 + (np.arange(lh) + 0.5) * LC
LXX, LZZ = np.meshgrid(LX, LZ)
dl, li = ctree.query(np.c_[LXX.ravel(), LZZ.ravel()])
dl = dl.reshape(lh, lw)
lat_l = ((LXX.ravel() - cx[li]) * rx[li] + (LZZ.ravel() - cz[li]) * rz[li]).reshape(lh, lw)
edge_l = (width[li] * 0.5 + verge[li]).reshape(lh, lw)
dedge = np.abs(lat_l) - edge_l
# around the track the forest is cut back behind the barrier
A_forest = np.where(dedge < 4, 0, A_forest)
A_scrub = np.where(dedge < 2, 0, A_scrub)
A_paved = np.where(dedge < 3, 0, A_paved)    # the track itself is a mesh
rgba = np.zeros((lh, lw, 4), np.uint8)
rgba[..., 0] = np.clip(A_forest * 255, 0, 255)
rgba[..., 1] = np.clip(np.maximum(A_farm * 255, A_scrub * 140), 0, 255)
rgba[..., 2] = np.clip(np.maximum(A_paved, A_water * 0.5) * 255, 0, 255)
rgba[..., 3] = np.clip(np.maximum(dedge, 0) / 2.0, 0, 255).astype(np.uint8)
Image.fromarray(rgba, 'RGBA').save(f'{OUT}/landcover.png', optimize=True)
json.dump({'x0': x0, 'z0': z0, 'cell': LC, 'w': lw, 'h': lh}, open(f'{OUT}/landcover.json', 'w'))

# ---------------------------------------------------------------- trees
# jittered grid inside forest within a band from the barrier outward; bushes in scrub and forest edges
def lc_at(arr, x, z):
    i = np.clip(((z - z0) / LC).astype(int), 0, lh - 1); j = np.clip(((x - x0) / LC).astype(int), 0, lw - 1)
    return arr[i, j]
SP = 4.6
tx_ = np.arange(x0, x1, SP); tz_ = np.arange(z0, z1, SP)
TX, TZ = np.meshgrid(tx_, tz_)
TX = TX.ravel() + (rng.random(TX.size) - 0.5) * SP * 0.95
TZ = TZ.ravel() + (rng.random(TZ.size) - 0.5) * SP * 0.95
de = lc_at(dedge, TX, TZ)
band = (de > 2.5) & (de < 260)
TX, TZ, de = TX[band], TZ[band], de[band]
fo = lc_at(A_forest, TX, TZ); sc = lc_at(A_scrub, TX, TZ); pv = lc_at(A_paved, TX, TZ); fa = lc_at(A_farm, TX, TZ); wa = lc_at(A_water, TX, TZ)
r = rng.random(TX.size)
# conifer vs broadleaf patches (Eifel: spruce stands mixed with beech)
def vnoise(x, z, sc_, seed):
    g = np.random.default_rng(seed).random((64, 64))
    u = x / sc_; v = z / sc_
    i = np.floor(u).astype(int); j = np.floor(v).astype(int); fu = u - i; fv = v - j
    fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv)
    a = g[i % 64, j % 64]; b = g[(i + 1) % 64, j % 64]; c = g[i % 64, (j + 1) % 64]; d_ = g[(i + 1) % 64, (j + 1) % 64]
    return a + (b - a) * fu + (c - a) * fv + (a - b - c + d_) * fu * fv
patch = vnoise(TX, TZ, 160, 3) * 0.7 + vnoise(TX, TZ, 45, 4) * 0.3
is_tree = (fo > 0.5) & (r < 0.86) & (pv < 0.3)
is_solo = (fo < 0.5) & (fa < 0.5) & (pv < 0.2) & (wa < 0.2) & (r < 0.012)
is_bush = (~is_tree) & (((sc > 0.5) & (r < 0.5)) | ((fo > 0.5) & (de < 14) & (r < 0.95)))
kind = np.full(TX.size, -1)
kind[is_bush] = 2
kind[is_tree | is_solo] = np.where(patch[is_tree | is_solo] > 0.47, 0, 1)   # 0 spruce, 1 beech
keep = kind >= 0
TX, TZ, kind = TX[keep], TZ[keep], kind[keep]
scale = np.where(kind == 2, 0.6 + rng.random(TX.size) * 0.8, 0.75 + rng.random(TX.size) * 0.5)
trees = np.c_[TX, TZ, scale, kind].astype('<f4')
trees.tofile(f'{OUT}/trees.bin')
print('trees', len(trees), 'spruce', int((kind == 0).sum()), 'beech', int((kind == 1).sum()), 'bush', int((kind == 2).sum()))

json.dump(bld_out, open(f'{OUT}/buildings.json', 'w'), separators=(',', ':'))
print('buildings', len(bld_out))
# other roads near the track, drawn as draped ribbons at runtime
near_roads = []
for rd in road_lines:
    p = np.array(rd['p'])
    dd, _ = ctree.query(p)
    if dd.min() < 900: near_roads.append(rd)
json.dump(near_roads, open(f'{OUT}/roads.json', 'w'), separators=(',', ':'))
print('roads', len(near_roads))

# ---------------------------------------------------------------- track.json
# racing line (visual rubber + later AI): inside at apex, wide on entry/exit
ks = circ_smooth(curv, 18)
line = -np.tanh(ks * 70) * (width * 0.5 - 1.4)
lead = np.roll(line, -25); lag = np.roll(line, 25)
line = np.clip(line - 0.35 * (lead + lag) * (np.sign(line) != np.sign(lead + lag)), -width * 0.5 + 1.2, width * 0.5 - 1.2)
line = circ_smooth(line, 10)
track = {
    'name': 'Nürburgring Nordschleife', 'length': LENGTH, 'step': STEP, 'n': NS,
    'origin': {'lat': LAT0, 'lon': LON0},
    'x': np.round(cx, 3).tolist(), 'z': np.round(cz, 3).tolist(), 'y': np.round(h, 3).tolist(),
    'width': np.round(width, 2).tolist(), 'bank': np.round(bank, 2).tolist(), 'bowl': np.round(bowl, 3).tolist(),
    'verge': np.round(verge, 2).tolist(), 'kerb': kerb_in.astype(int).tolist(), 'curv': np.round(curv, 5).tolist(),
    'bridge': bridge.astype(int).tolist(), 'line': np.round(line, 2).tolist(),
    'sections': sections, 'overBridges': over, 'trackBridges': track_bridges,
}
json.dump(track, open(f'{OUT}/track.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('sections', len(sections), 'start at', sections[0]['name'] if sections else None)
for f in os.listdir(OUT): print(f, os.path.getsize(f'{OUT}/{f}') // 1024, 'KB')
