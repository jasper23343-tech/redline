# Classifies a circuit's OSM buildings into believable trackside scenery and writes buildings.json.
# Usage: python tools/buildings.py [track id]   (after build_world.py: it reads the built track.json)
#        OUT=<dir> writes elsewhere; --list prints the grandstands and what was dropped near the track.
#
# OSM gives footprints and a few tags; heights are mostly guessed. This picks, per footprint:
#   k   class: house apartments shed industrial commercial farm church grandstand
#   h   eave height above the ground (m)          r   roof: gabled hipped flat shed
#   w   wall material  (see WALL below)           rm  roof material (see ROOF below)
#   c   wall tint (sRGB)                          rc  roof tint (grandstands: seat colour)
#   f   grandstands only: [fx, fz] unit vector from the stand toward the track
# and drops what real circuits don't have: anything but a grandstand within CLEAR m of the asphalt
# (OSM maps marshal posts as buildings: the game draws its own), stands on the run-off are moved back,
# anything over the pit building, slivers, and footprints that would extrude into towers.
import json, math, os, sys
import numpy as np
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(__file__))
from tracks import config

CLEAR = 25.0          # default: no generic building closer than this to the asphalt edge (m); tracks.py 'bld_clear' overrides
PIT_DEPTH = 40.0      # the procedural pit building (src/world/track/pit.ts) owns this band beside the pit lane

# wall materials: 0 render, 1 brick, 2 half-timber, 3 stone, 4 metal cladding, 5 concrete, 6 glazed office, 7 timber boards
# roof materials: 0 clay tile, 1 slate, 2 metal sheet, 3 flat (bitumen / gravel)
STYLE = {   # per region: weighted wall / pitched-roof choices for houses
    'nordschleife': {'wall': [(0, .58), (3, .12), (2, .12), (1, .08), (7, .10)], 'roof': [(1, .72), (0, .28)]},
    'spa':          {'wall': [(0, .45), (3, .22), (1, .20), (7, .08), (2, .05)], 'roof': [(1, .70), (0, .30)]},
    'monza':        {'wall': [(0, .85), (1, .15)], 'roof': [(0, .92), (1, .08)]},
}
TINT = {   # sRGB wall tints per wall material (index = WALL id); render and stone per region
    'render': {'monza': [0xe8c98f, 0xdcb27a, 0xe6b89c, 0xd99f7e, 0xefdcb4, 0xe9e1cf, 0xc98f6a, 0xf0d7a8],
               '*': [0xe9e6dd, 0xe4dccb, 0xd8d3c6, 0xefe9da, 0xcfcac0, 0xe2d6bd, 0xf2efe8, 0xdcd8cf]},
    'stone': {'spa': [0x7d776c, 0x8a8378, 0x6d6a63, 0x9a9184, 0x6a6e70], '*': [0x8a8070, 0x7a7264, 0x9a8f7c]},
    1: [0x8e4a35, 0x9a5a3f, 0x7a3e2e, 0xa86a4b, 0x6f4a3a], 4: [0x8d9399, 0x6f7a72, 0x56636b, 0xa9adb0, 0x7b4a3c, 0x3f4a44, 0xc9cbc8],
    5: [0xb9b6ad, 0xa8a59c, 0xc4c0b5, 0x9d9a92], 6: [0x4a5a66, 0x3d4b55, 0x56656e], 7: [0x6b4c34, 0x5a4030, 0x7a5a3c, 0x4a3a2e, 0x8a6a4a],
}
ROOF_TINT = {0: [0x9a4a30, 0x8a4028, 0xa85a3a, 0x7a3a28, 0x6b3a2a], 1: [0x3a3d42, 0x2f3236, 0x44474c], 2: [0x5a5f63, 0x3e4a44, 0x6b3b30, 0x7d8286, 0x2e3236],
             3: [0x5a5c5f, 0x4a4c4e, 0x6a6862]}
SEATS = [0xc8302c, 0x2a5aa8, 0xd8b020, 0x2f7d4a, 0x8a8f96, 0x1f3f7a]


def wall_tint(tid, wall, u):
    if wall in (0, 2): pal = TINT['render'].get(tid, TINT['render']['*'])
    elif wall == 3: pal = TINT['stone'].get(tid, TINT['stone']['*'])
    else: pal = TINT[wall]
    return pal[int(u * len(pal)) % len(pal)]


SHED_KINDS = {'shed', 'garage', 'garages', 'hut', 'cabin', 'carport', 'roof', 'kiosk', 'toilets', 'container', 'greenhouse', 'bunker', 'transformer_tower', 'service'}
HOUSE_KINDS = {'house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'farmhouse', 'residential', 'yes', 'hotel', 'chalet'}
FLAT_KINDS = {'apartments', 'residential'}
IND_KINDS = {'industrial', 'warehouse', 'manufacture', 'hangar', 'storage_tank', 'factory'}
COM_KINDS = {'commercial', 'retail', 'office', 'supermarket', 'public', 'school', 'hospital', 'sports_hall', 'stadium', 'train_station', 'transportation', 'civic', 'government', 'university', 'college', 'kindergarten', 'sports_centre', 'pavilion'}
FARM_KINDS = {'barn', 'farm_auxiliary', 'farm', 'stable', 'cowshed', 'sty'}
CHURCH_KINDS = {'church', 'chapel', 'cathedral', 'religious'}


def h01(*a):
    """deterministic 0..1 hash of a few ints (stable across runs, unlike Python's hash())"""
    x = 2166136261
    for v in a:
        x = ((x ^ (int(v) & 0xffffffff)) * 16777619) & 0xffffffff
    x ^= x >> 13; x = (x * 0x5bd1e995) & 0xffffffff; x ^= x >> 15
    return x / 4294967296.0


def pick(weighted, u):
    acc = 0.0
    for v, w in weighted:
        acc += w
        if u < acc: return v
    return weighted[-1][0]


def obb(p):
    """minimum-area rectangle of a ring: (long, short, angle of the long axis)"""
    best = None
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        c, s = math.cos(ang), math.sin(ang)
        u = p[:, 0] * c + p[:, 1] * s; v = -p[:, 0] * s + p[:, 1] * c
        du, dv = u.max() - u.min(), v.max() - v.min()
        if best is None or du * dv < best[0]:
            best = (du * dv, max(du, dv), min(du, dv), ang if du >= dv else ang + math.pi / 2)
    return best[1], best[2], best[3]


def num(v):
    try: return float(str(v).split()[0].replace(',', '.'))
    except (ValueError, TypeError, IndexError): return None


def clip_slab(p, u, lo, hi):
    """polygon p clipped to lo <= p.u <= hi (Sutherland-Hodgman on two half-planes)"""
    def clip(poly, sign, c):
        out = []
        for i in range(len(poly)):
            a, b = poly[i], poly[(i + 1) % len(poly)]
            da, db = sign * (a @ u - c), sign * (b @ u - c)
            if da >= 0: out.append(a)
            if (da >= 0) != (db >= 0): out.append(a + (b - a) * (da / (da - db)))
        return out
    q = clip(list(p), 1, lo)
    q = clip(q, -1, hi) if q else q
    return np.array(q)


def build(C, OUT, verbose=False):
    tid = C['id']
    osm = json.load(open(f"{C['raw']}/osm.json", encoding='utf-8'))
    T = json.load(open(f'{OUT}/track.json', encoding='utf-8'))
    LAT0, LON0, R = C['lat0'], C['lon0'], 6378137.0
    kx = math.radians(1) * R * math.cos(math.radians(LAT0)); kz = math.radians(1) * R
    nodes = osm['nodes']

    tx, tz, W = np.array(T['x']), np.array(T['z']), np.array(T['width'])
    n = len(tx)
    fx = np.roll(tx, -1) - np.roll(tx, 1); fz = np.roll(tz, -1) - np.roll(tz, 1)
    fl = np.hypot(fx, fz); fx /= fl; fz /= fl
    tree = cKDTree(np.c_[tx, tz])
    step, L = T['step'], T['length']
    pit = T.get('pit')
    style = STYLE.get(tid, STYLE['nordschleife'])
    clear = C.get('bld_clear', CLEAR)
    V = np.array(T['verge']) if 'verge' in T else np.zeros(n)
    # per-side barrier distance where the track has one (tools/xsec.py), else the symmetric verge
    VL = np.array(T['vergeL']) if 'vergeL' in T else V
    VR = np.array(T['vergeR']) if 'vergeR' in T else V

    def in_pit(s):
        if not pit: return False
        d = (s - pit['s1']) % L
        return d <= (pit['s2'] - pit['s1']) % L

    def stand_rect(p, area, f, u, side, u1):
        """the outline's rectangle with rows parallel to the track, front toward it, moved back until every part is
        behind that side's barrier (+ fence) with at least 8 m of run-off; None when no 5 m deep stand fits"""
        VS = VL if side < 0 else VR
        pa, pd = p @ u, p @ f
        a0, a1, d0, d1 = pa.min(), pa.max(), pd.min(), pd.max()
        depth = min(d1 - d0, area / max(a1 - a0, 1) * 1.15, 30.0)
        back_d = d1 - depth

        def corners(front):
            return np.array([u * a0 + f * back_d, u * a1 + f * back_d, u * a1 + f * front, u * a0 + f * front])

        def clearance(front):   # 4 m grid over the rectangle: distance behind the local barrier requirement
            g = [u * aa + f * dd for aa in np.linspace(a0, a1, max(2, int((a1 - a0) / 4) + 1))
                 for dd in np.linspace(back_d, front, max(2, int((front - back_d) / 4) + 1))]
            dd_, jj_ = tree.query(np.array(g))
            need = np.maximum(VS[jj_] + 1.5, 8.0) if 'vergeL' in T else 8.0   # tracks without per-side data: as before
            return float((dd_ - W[jj_] / 2 - need).min())

        front = d1
        for _ in range(12):
            if front - back_d < 5.0: return None
            me = clearance(front)
            if me >= 0: break
            front -= 0.5 - me
        if front - back_d < 5.0: return None
        h = 2.6 + (front - back_d) * 0.5      # ~0.8 m per row, ~0.42 m rise: the deeper, the higher the back
        return {'p': [[round(float(x), 2), round(float(z), 2)] for x, z in corners(front)], 'h': round(h, 1), 'k': 'grandstand', 'r': 'flat',
                'w': 5, 'rm': 3, 'c': 0xb4b1a8, 'rc': SEATS[int(u1 * len(SEATS))], 'f': [round(float(f[0]), 3), round(float(f[1]), 3)]}

    out, dropped, stands, far_stands = [], [], [], []
    for w in osm['ways']:
        t = w['tags']
        if 'building' not in t or w['nodes'][0] != w['nodes'][-1]: continue
        pts = [nodes[str(i)] if str(i) in nodes else nodes.get(i) for i in w['nodes'][:-1]]
        if any(q is None for q in pts) or len(pts) < 3: continue
        p = np.array([[(q[1] - LON0) * kx, -(q[0] - LAT0) * kz] for q in pts]) if isinstance(pts[0], (list, tuple)) else \
            np.array([[(q['lon'] - LON0) * kx, -(q['lat'] - LAT0) * kz] for q in pts])
        cen = p.mean(axis=0)
        if tree.query(cen)[0] > 3200: continue
        area = 0.5 * abs(np.dot(p[:, 0], np.roll(p[:, 1], 1)) - np.dot(p[:, 1], np.roll(p[:, 0], 1)))
        along, across, ang = obb(p)
        kind = t.get('building', 'yes')
        name = (t.get('name') or '')
        wid = int(w['id'])
        u1, u2, u3, u4 = (h01(wid, k) for k in range(4))

        # nearest track sample over the densified outline -> edge distance, side, s
        dense = []
        for i in range(len(p)):
            a, b = p[i], p[(i + 1) % len(p)]
            m = max(1, int(math.hypot(*(b - a)) / 2))
            dense += [a + (b - a) * k / m for k in range(m)]
        dense = np.array(dense)
        dd, jj = tree.query(dense)
        e = dd - W[jj] / 2
        k = int(np.argmin(e)); edge = float(e[k]); j = int(jj[k])
        s = j * step
        rx, rz = -fz[j], fx[j]
        side = 1 if (cen[0] - tx[j]) * rx + (cen[1] - tz[j]) * rz > 0 else -1

        is_stand = kind == 'grandstand' or any(x in name.lower() for x in ('tribune', 'tribuna', 'grandstand', 'stand '))
        if pit and in_pit(s) and side == pit['side'] and edge < pit['width'] + PIT_DEPTH:
            dropped.append((round(edge, 1), round(s), kind, name, 'pit building')); continue
        if is_stand:
            if edge < 3.0 or across < 4:
                dropped.append((round(edge, 1), round(s), kind, name, 'stand too close/thin')); continue
            if area > 18000: continue   # a whole complex mapped as one outline
            # the stand is the outline's rectangle with its rows parallel to the track and its front toward it;
            # stands far from this circuit (another layout's) face along their short axis, toward the others
            if edge > 150:
                far_stands.append((p, area, wid, name)); continue
            # long stands on a bend (Raidillon) are cut into ~40 m pieces, each facing the track where it stands
            f0 = np.array([-side * rx, -side * rz]); u0 = np.array([-f0[1], f0[0]])
            pa0 = p @ u0
            ends = [int(tree.query(p[np.argmin(pa0)])[1]), int(tree.query(p[np.argmax(pa0)])[1])]
            bend = math.degrees(math.acos(max(-1.0, min(1.0, fx[ends[0]] * fx[ends[1]] + fz[ends[0]] * fz[ends[1]]))))
            npc = max(1, int(math.ceil((pa0.max() - pa0.min()) / 45.0))) if bend > 8 and 'vergeL' in T else 1
            cuts = np.linspace(pa0.min(), pa0.max(), npc + 1)
            placed = 0
            for ci in range(npc):
                piece = clip_slab(p, u0, cuts[ci], cuts[ci + 1])
                if len(piece) < 3: continue
                pc = piece.mean(axis=0); jc = int(tree.query(pc)[1])
                f = np.array([-side * -fz[jc], -side * fx[jc]]) if npc > 1 else f0; u = np.array([-f[1], f[0]])
                parea = 0.5 * abs(np.dot(piece[:, 0], np.roll(piece[:, 1], 1)) - np.dot(piece[:, 1], np.roll(piece[:, 0], 1)))
                rec = stand_rect(piece, parea, f, u, side, u1)
                if rec is None: continue
                out.append(rec); placed += 1
            if not placed:
                dropped.append((round(edge, 1), round(s), kind, name, 'no room for a stand')); continue
            stands.append((round(edge, 1), round(s), side, round(area), npc, name)); continue
        # never on the verge or against the barrier (which stands at the verge's outer edge), whatever the clearance
        if edge < max(clear, float((VL if side < 0 else VR)[j]) + 3.0):
            dropped.append((round(edge, 1), round(s), kind, name, 'near track')); continue
        if across < 2.2 or area < 6:
            dropped.append((round(edge, 1), round(s), kind, name, 'sliver')); continue

        # ---- class
        if kind in CHURCH_KINDS or t.get('amenity') == 'place_of_worship': cls = 'church'
        elif kind in IND_KINDS: cls = 'industrial'
        elif kind in COM_KINDS or t.get('shop') or t.get('amenity') in ('restaurant', 'fast_food', 'cafe', 'bar', 'pub'): cls = 'commercial'
        elif kind in FARM_KINDS: cls = 'farm'
        elif kind in SHED_KINDS or area < 28: cls = 'shed'
        elif kind == 'apartments' or (kind == 'residential' and area > 260): cls = 'apartments'
        elif kind in HOUSE_KINDS:
            if kind == 'yes' and area > 900: cls = 'industrial' if u1 < 0.6 else 'commercial'
            elif kind == 'yes' and area > 420: cls = 'farm' if (tid != 'monza' and u1 < 0.55) else 'commercial'
            else: cls = 'house'
        else: cls = 'house' if area < 300 else 'commercial'

        # ---- height (eave above ground)
        lv = num(t.get('building:levels')); ht = num(t.get('height'))
        if cls == 'shed': eave = 2.3 + 0.5 * u2
        elif cls == 'house':
            levels = lv or (1 if area < 55 else (2 if u2 < 0.7 else 1) if area < 160 else 2)
            if tid == 'monza' and not lv: levels = 2 if u2 < 0.6 else 3
            eave = levels * 2.8 + 0.5
        elif cls == 'apartments': eave = (lv or (3 + int(u2 * 3))) * 2.95 + 0.6
        elif cls == 'industrial': eave = 5.5 + 3.5 * u2
        elif cls == 'commercial': eave = (lv or (1 if area > 1500 else 2)) * 3.4 + 0.8
        elif cls == 'farm': eave = 4.2 + 2.0 * u2
        else: eave = 9.0 + 3.0 * u2      # church nave
        if ht and not lv: eave = ht * (0.66 if cls in ('house', 'farm', 'church') else 1.0)
        # no towers: a footprint can't stand much taller than it is wide (churches get their nave, not the spire)
        eave = min(eave, max(2.6, across * 1.15 + 1.0))
        if cls == 'church': eave = min(eave, 12.0)

        # ---- roof
        rs = t.get('roof:shape')
        if rs in ('flat', 'gabled', 'hipped', 'skillion'): roof = {'skillion': 'shed'}.get(rs, rs)
        elif cls in ('house', 'farm', 'church'): roof = 'hipped' if (u3 < (0.45 if tid == 'monza' else 0.18) and along < across * 3) else 'gabled'
        elif cls == 'apartments': roof = 'hipped' if (tid == 'monza' and u3 < 0.5) else 'flat'
        elif cls == 'shed': roof = 'shed' if u3 < 0.4 else 'gabled'
        elif cls == 'industrial': roof = 'flat' if (area > 2500 or u3 < 0.5) else 'gabled'
        else: roof = 'flat'

        # ---- materials
        if cls == 'house': wall = pick(style['wall'], u4); rm = pick(style['roof'], h01(wid, 9))
        elif cls == 'apartments': wall = 0 if u4 < 0.8 else 1; rm = 0 if tid == 'monza' else 1
        elif cls == 'church': wall = 3; rm = 1 if tid != 'monza' else 0
        elif cls == 'shed': wall = pick([(4, .45), (7, .35), (1, .20)], u4); rm = 2
        elif cls == 'farm': wall = pick([(7, .35), (3, .30), (4, .20), (1, .15)], u4); rm = pick([(2, .5), (1, .3), (0, .2)], h01(wid, 9))
        elif cls == 'industrial': wall = 4 if u4 < 0.72 else 5; rm = 2
        else: wall = pick([(0, .4), (5, .3), (6, .3)], u4); rm = 3
        if roof == 'flat': rm = 3

        rt = ROOF_TINT[rm]
        out.append({'p': [[round(a, 2), round(b, 2)] for a, b in p], 'h': round(eave, 1), 'k': cls, 'r': roof, 'w': wall, 'rm': rm,
                    'c': wall_tint(tid, wall, h01(wid, 5)), 'rc': rt[int(h01(wid, 6) * len(rt)) % len(rt)]})

    if far_stands:
        hub = np.mean([q.mean(axis=0) for q, *_ in far_stands], axis=0)
        for q, area, wid, name in far_stands:
            along, across, ang = obb(q)
            f = np.array([-math.sin(ang), math.cos(ang)])
            if np.dot(hub - q.mean(axis=0), f) < 0: f = -f
            depth = min(across, 30.0)
            out.append({'p': [[round(float(x), 2), round(float(z), 2)] for x, z in q], 'h': round(2.6 + depth * 0.5, 1), 'k': 'grandstand',
                        'r': 'flat', 'w': 5, 'rm': 3, 'c': 0xb4b1a8, 'rc': SEATS[int(h01(wid, 0) * len(SEATS))], 'f': [round(float(f[0]), 3), round(float(f[1]), 3)]})
            stands.append(('far', name, round(area)))
    json.dump(out, open(f'{OUT}/buildings.json', 'w'), separators=(',', ':'))
    from collections import Counter
    print('buildings', len(out), dict(Counter(b['k'] for b in out)), 'dropped', len(dropped))
    if verbose:
        print('grandstands (edge m, s, side, area, h, name):')
        for g in sorted(stands, key=lambda x: x[1]): print('  ', g)
        print('dropped near the track:')
        for d in sorted(dropped)[:80]: print('  ', d)
    return out


if __name__ == '__main__':
    C = config()
    build(C, os.environ.get('OUT', C['out']), '--list' in sys.argv)
