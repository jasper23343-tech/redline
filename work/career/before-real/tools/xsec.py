"""
Per-side cross-section of a circuit from OSM: where the barrier is, which part of the run-off is paved, where the
gravel traps are, which sides get kerbs and which barriers are concrete walls. Used by build_world.py when the
track config has 'xsec' (Spa). Everything is measured in metres beyond the asphalt edge ("e"), per 2 m sample.

Sources, by priority: the config's 'xsec_override' list (hand-checked against aerial photos), then OSM:
  barrier=wall|jersey_barrier|guard_rail|retaining_wall lines  -> barrier distance and type
  natural=shingle | surface=gravel areas                        -> gravel trap band
  landuse=grass | natural=grassland areas                       -> grass
  anything between the asphalt edge and the barrier that is neither -> paved run-off
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter1d, median_filter

RAY = 70.0          # longest lateral search (m from the centreline)
DE = 0.5            # lateral sampling step along a ray (m)
RES = 0.5           # polygon raster cell (m)

# OSM barrier lines that are the track barrier. Mappers tag most of Spa's armco as barrier=wall, so the tag says
# nothing about the type: armco by default, concrete only where the config's overrides say so (aerial photos)
WALL_TYPES = {'wall': 0, 'jersey_barrier': 1, 'retaining_wall': 0, 'guard_rail': 0}


def _ray_hits(P, D, segs, seg_tree, tmin, tmax):
    """nearest ray/segment hit distance beyond tmin, and that segment's index (or (None, -1))"""
    best, bi = None, -1
    for si in seg_tree.query_ball_point(P + D * (tmin + tmax) * 0.5, (tmax - tmin) * 0.5 + 60):
        a, b = segs[si, 0:2], segs[si, 2:4]
        e = b - a
        den = D[0] * e[1] - D[1] * e[0]
        if abs(den) < 1e-9: continue
        w = a - P
        t = (w[0] * e[1] - w[1] * e[0]) / den
        u = (w[0] * D[1] - w[1] * D[0]) / den
        if 0 <= u <= 1 and tmin <= t <= tmax and (best is None or t < best):
            best, bi = t, si
    return best, bi


def circ(a, sigma):
    return gaussian_filter1d(a, sigma, mode='wrap')


def runs(mask):
    """[(i0, i1)] runs of True in a 1-D bool array (i1 exclusive)"""
    m = np.r_[False, mask, False].astype(int)
    d = np.diff(m)
    return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))


def fill_gaps(v, ok, max_gap, fallback):
    """circularly interpolate v over invalid stretches no longer than max_gap samples, else use fallback"""
    n = len(v)
    out = np.where(ok, v, np.nan)
    if not ok.any(): return fallback.copy()
    idx = np.where(ok)[0]
    for a, b in zip(idx, np.r_[idx[1:], idx[0] + n]):
        gap = b - a - 1
        if gap <= 0: continue
        for j in range(1, gap + 1):
            k = (a + j) % n
            out[k] = v[a] + (v[b % n] - v[a]) * j / (gap + 1) if gap <= max_gap else fallback[k]
    return out


def build(C, osm, NODES, to_local, cx, cz, rx, rz, width, curv, STEP, fallback_verge, names):
    NS = len(cx)
    hw = width * 0.5
    from scipy.spatial import cKDTree

    # ---------------------------------------------------------------- OSM geometry near the circuit
    ctree = cKDTree(np.c_[cx, cz])
    segs, seg_kind = [], []
    gravel_polys, grass_polys = [], []
    for w in osm['ways']:
        t = w.get('tags', {})
        try: pts = np.array([to_local(*NODES[n]) for n in w['nodes']])
        except KeyError: continue
        if len(pts) < 2 or ctree.query(pts)[0].min() > RAY: continue
        closed = w['nodes'][0] == w['nodes'][-1] and len(pts) > 3
        b = t.get('barrier')
        if b in WALL_TYPES:
            for a_, b_ in zip(pts[:-1], pts[1:]):
                segs.append([*a_, *b_]); seg_kind.append(WALL_TYPES[b])
        if not closed: continue
        if t.get('natural') == 'shingle' or (t.get('surface') in ('gravel', 'fine_gravel', 'pebblestone') and 'highway' not in t):
            gravel_polys.append(pts)
        elif t.get('landuse') in ('grass', 'meadow') or t.get('natural') in ('grassland', 'scrub', 'wood') or t.get('landuse') == 'forest':
            grass_polys.append(pts)
    segs = np.array(segs, float) if segs else np.zeros((0, 4))
    seg_kind = np.array(seg_kind, int)
    seg_tree = cKDTree((segs[:, 0:2] + segs[:, 2:4]) * 0.5) if len(segs) else None

    # polygon rasters around the circuit (RES m cells)
    x0, z0 = cx.min() - RAY - 10, cz.min() - RAY - 10
    W = int((cx.max() + RAY + 10 - x0) / RES) + 1; H = int((cz.max() + RAY + 10 - z0) / RES) + 1
    def raster(polys):
        im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
        for p in polys: d.polygon([((x - x0) / RES, (z - z0) / RES) for x, z in p], fill=1)
        return np.asarray(im, dtype=bool)
    R_gravel, R_grass = raster(gravel_polys), raster(grass_polys)
    def look(R, X, Z):
        ix = np.clip(((X - x0) / RES).astype(int), 0, W - 1); iz = np.clip(((Z - z0) / RES).astype(int), 0, H - 1)
        return R[iz, ix]

    E = np.arange(0, RAY, DE)                      # e = metres beyond the asphalt edge
    out = {}
    ORTHO = None
    if C.get('ortho') and os.path.exists(f"{C['raw']}/ortho/index.json"):
        from ortho_strip import Mosaic
        ORTHO = Mosaic(f"{C['raw']}/ortho")
    for side, tag in ((-1, 'L'), (1, 'R')):
        dx, dz = rx * side, rz * side
        bar = np.full(NS, np.nan); kind = np.zeros(NS, int)
        for k in range(NS):
            if seg_tree is None: break
            P = np.array([cx[k], cz[k]]); D = np.array([dx[k], dz[k]])
            t, si = _ray_hits(P, D, segs, seg_tree, hw[k] + 1.2, RAY)
            if t is not None: bar[k] = t - hw[k]; kind[k] = seg_kind[si]
        if ORTHO is not None and C.get('ortho_barrier'):
            ob = ortho_barrier(ORTHO, cx, cz, dx, dz, hw, C.get('ortho_tune'))
            use = ~np.isfinite(bar) & np.isfinite(ob)
            print(f'  {tag}: OSM barrier on {np.isfinite(bar).mean() * 100:.0f}% of samples, photo adds {use.mean() * 100:.0f}%')
            bar = np.where(use, ob, bar)
        ok = np.isfinite(bar)
        # a lone hit or miss is noise (a gap in the wall, a gate, a wall that belongs to a building)
        v = np.where(ok, bar, 0.0)
        med = median_filter(v, size=9, mode='wrap')
        ok = ok & (np.abs(v - med) < 6.0)
        verge = fill_gaps(np.where(ok, v, 0), ok, int(150 / STEP), fallback_verge)
        verge = np.clip(verge, 2.0, RAY - 8)
        # surfaces along each ray, up to the barrier
        X = cx[:, None] + dx[:, None] * (hw[:, None] + E[None, :]); Z = cz[:, None] + dz[:, None] * (hw[:, None] + E[None, :])
        gv = look(R_gravel, X, Z); gs = look(R_grass, X, Z)
        inside = E[None, :] < verge[:, None] - 0.4
        gv &= inside; gs &= inside & ~gv
        pave = np.zeros(NS); g0 = np.zeros(NS); g1 = np.zeros(NS)
        for k in range(NS):
            nonpaved = np.where(gv[k] | gs[k])[0]
            first = E[nonpaved[0]] if len(nonpaved) else verge[k]
            pave[k] = first if first >= 2.0 else 0.0
            r = runs(gv[k])
            if r:
                a, b = max(r, key=lambda q: q[1] - q[0])
                if (b - a) * DE >= 2.0: g0[k], g1[k] = E[a], min(E[b - 1] + DE, verge[k])
        if ORTHO is not None:
            pave, g0, g1, kind, kerb = ortho_side(ORTHO, X, Z, verge, kind, C.get('ortho_tune'))
            if C.get('ortho_kerbs'): out['kerbO' + tag] = kerb        # painted kerbs (Spa); else by curvature
        out['verge' + tag], out['pave' + tag], out['grav0' + tag], out['grav1' + tag] = verge, pave, g0, g1
        out['wall' + tag] = kind
        out['_hit' + tag] = ok

    apply_overrides(C, out, names, NS, STEP)

    # smoothing: barrier lines taper over ~10 m like real angled barrier ends; bands blend over ~6 m
    for tag in 'LR':
        v = median_filter(out['verge' + tag], size=5, mode='wrap')
        out['verge' + tag] = circ(v, 2.5)
        for f in ('pave', 'grav0', 'grav1'):
            out[f + tag] = circ(median_filter(out[f + tag], size=7, mode='wrap'), 1.5)
        g0, g1 = out['grav0' + tag], out['grav1' + tag]
        none = g1 - g0 < 1.5
        out['grav0' + tag] = np.where(none, 0, np.maximum(g0, 0)); out['grav1' + tag] = np.where(none, 0, np.minimum(g1, out['verge' + tag] - 0.4))
        out['pave' + tag] = np.clip(np.where(out['pave' + tag] < 1.5, 0, out['pave' + tag]), 0, out['verge' + tag] - 0.4)
        w = out['wall' + tag]
        out['wall' + tag] = np.where(median_filter((w == 2).astype(int), size=11, mode='wrap') > 0, 2,
                                     (median_filter((w > 0).astype(int), size=11, mode='wrap') > 0).astype(int))

    # on the inside of a bend the cross-section lines converge at the centre of curvature: past ~80 % of the radius
    # they would fold over each other (Bus Stop, La Source), so cap the inside widths there
    ks = circ(curv, 4)
    for tag, side in (('L', -1), ('R', 1)):
        inside = np.sign(ks) == side
        cap = np.where(inside, np.maximum(2.0, 0.8 / np.maximum(np.abs(ks), 1e-5) - hw), 1e9)
        cap = -median_filter(-cap, size=9, mode='wrap')           # widen the capped stretch a little (running min)
        cap = circ(np.minimum(cap, 500), 2.0)
        for f in ('verge', 'pave', 'grav0', 'grav1'):
            out[f + tag] = np.minimum(out[f + tag], np.where(f == 'verge', cap, cap - 0.4))
        # the cap is a running min: smooth its steps, and gravel never starts inside the paved strip
        for f in ('verge', 'pave', 'grav0', 'grav1'):
            out[f + tag] = circ(out[f + tag], 1.5)
        out['grav0' + tag] = np.maximum(out['grav0' + tag], out['pave' + tag])
        bad = out['grav1' + tag] - out['grav0' + tag] < 1.5
        out['grav0' + tag][bad] = 0; out['grav1' + tag][bad] = 0
        out['pave' + tag] = np.where(out['pave' + tag] < 1.5, 0, out['pave' + tag])

    kerbs(C, out, curv, names, NS, STEP)
    return out


PAVED = (1, 4, 5, 6, 7)        # ortho classes: asphalt, green / red / yellow / white paint


def ortho_barrier(M, cx, cz, dx, dz, hw, tune=None, e_min=1.0, e_max=26.0, de=0.25):
    """armco / wall seen from above: the first thin (<= 1 m) light grey, white or red line past e_min that has
    grass, shade or gravel on both sides (wider grey is a road or run-off). Returns e (m past the edge) or nan."""
    from ortho_classify import classify
    e = np.arange(e_min, e_max, de)
    X = cx[:, None] + dx[:, None] * (hw[:, None] + e[None, :]); Z = cz[:, None] + dz[:, None] * (hw[:, None] + e[None, :])
    c = classify(M.sample(X, Z), tune)
    line = np.isin(c, (1, 5, 7))
    soft = np.isin(c, (2, 3, 8, 0))
    NS, NE = c.shape
    out = np.full(NS, np.nan)
    for k in range(NS):
        r = runs(line[k])
        for a, b in r:
            if b - a > 4 or a < 1 or b >= NE - 1: continue
            if soft[k, a - 1] and soft[k, b]:
                out[k] = e[a] + (b - a) * de * 0.5
                break
    return out


def ortho_side(M, X, Z, verge, kind, tune=None):
    """surfaces along one side's rays from the classified orthophoto (classes as in ortho_classify):
    pave = first metre of grass or gravel past the edge; the longest gravel run; kerbs where red and yellow both
    show within 1 m of the edge; walls painted red / yellow (wall = 2) where those colours line the barrier"""
    from ortho_classify import classify, mode3
    NS, NE = X.shape
    c = classify(M.sample(X, Z), tune)
    for _ in range(6):                                   # shade and treetops take the class around them
        bad = (c == 0) | (c == 8)
        if not bad.any(): break
        m, n = mode3(np.where(bad, 0, c))
        c = np.where(bad & (n > 0), m, c)
    c[(c == 0) | (c == 8)] = 2
    m, n = mode3(c)
    c = np.where(n >= 4, m, c)
    E = np.arange(NE) * DE
    inside = E[None, :] < verge[:, None] - 0.4
    soft = ~np.isin(c, PAVED)
    soft2 = soft & np.roll(soft, -1, axis=1)
    soft2[:, -1] = True
    first = np.where((soft2 & inside).any(1), (soft2 & inside).argmax(1), np.searchsorted(E, verge - 0.4)[...])
    pave = E[np.minimum(first, NE - 1)]
    pave = np.where(pave >= 1.5, pave, 0.0)
    g0 = np.zeros(NS); g1 = np.zeros(NS)
    gv = (c == 3) & inside
    for k in range(NS):
        r = runs(gv[k])
        if r:
            a, b = max(r, key=lambda q: q[1] - q[0])
            if (b - a) * DE >= 2.0: g0[k], g1[k] = E[a], min(E[b - 1] + DE, verge[k])
    # kerbs: red and yellow alternate along the edge (within 1 m), over a ~12 m window
    # (Spa red / yellow, Nordschleife and Monza red / white)
    ry = np.isin(c[:, :3], (5, 6, 7)).mean(1)
    red = (c[:, :3] == 5).any(1).astype(float); yel = np.isin(c[:, :3], (6, 7)).any(1).astype(float)
    win = lambda a: np.convolve(np.r_[a[-3:], a, a[:3]], np.ones(7) / 7, 'same')[3:-3]
    kerb = (win(ry) > 0.3) & (win(red) > 0.15) & (win(yel) > 0.15)
    kerb = median_filter(kerb.astype(int), size=5, mode='wrap') > 0
    # painted wall: red / yellow along the barrier line, the run-off in front of it not painted the same way
    wall = kind.copy()
    for k in range(NS):
        i0 = int(max(0, verge[k] - 1.5) / DE); i1 = int(min(NE - 1, (verge[k] + 1.0) / DE)) + 1
        band = c[k, i0:i1]
        if len(band) and np.isin(band, (5, 6)).mean() >= 0.3:
            front = c[k, max(0, i0 - 6):i0]
            if not len(front) or np.isin(front, (5, 6)).mean() < 0.5:
                wall[k] = 2
    wall = np.where(median_filter((wall == 2).astype(int), size=9, mode='wrap') > 0, 2, np.where(wall == 2, 1, wall))
    return pave, g0, g1, wall, kerb.astype(bool)


def section_mask(names, wanted):
    nm = np.array([n or '' for n in names])
    return np.isin(nm, wanted)


def apply_overrides(C, out, names, NS, STEP):
    """config 'xsec_override': [{'sections': [...] | 's': (a, b) in pre-start-line metres via section+frac,
    'side': 'L'|'R'|'LR', field: value, ...}] where fields are verge, pave, grav (=(g0, g1)), wall"""
    for o in C.get('xsec_override', []):
        m = np.zeros(NS, bool)
        if 'sections' in o: m |= section_mask(names, o['sections'])
        if 'span' in o:                     # (section, frac0, frac1): part of one section
            sec, f0, f1 = o['span']
            idx = np.where(section_mask(names, [sec]))[0]
            if len(idx):
                a, b = idx[0], idx[-1]
                if b - a + 1 != len(idx):   # section wraps the array end
                    gap = np.where(np.diff(idx) > 1)[0][0]
                    seq = np.r_[idx[gap + 1:], idx[:gap + 1]]
                else: seq = idx
                n = len(seq)
                m[seq[int(f0 * n):max(int(f0 * n) + 1, int(f1 * n))]] = True
        for tag in o.get('side', 'LR'):
            if 'verge' in o: out['verge' + tag][m] = o['verge']
            if 'pave' in o: out['pave' + tag][m] = o['pave']
            if 'grav' in o: out['grav0' + tag][m], out['grav1' + tag][m] = o['grav']
            if 'wall' in o: out['wall' + tag][m] = np.maximum(out['wall' + tag][m], o['wall'])   # never unpaints a wall


def kerbs(C, out, curv, names, NS, STEP):
    """kerbs on the inside through the corner and on the outside from the apex to the exit, like a modern GP circuit"""
    k = circ(curv, 6)
    ak = np.abs(k)
    corner = circ((ak > 1 / 300).astype(float), 3) > 0.35
    for tag, side in (('L', -1), ('R', 1)):
        inside = corner & (np.sign(k) == side)          # turning right (+) -> inside is the right side
        # outside kerb: from the apex (curvature peak) to ~40 m past the end of the corner
        outside = np.zeros(NS, bool)
        for a, b in runs(corner & (np.sign(k) == -side)):
            seg = ak[a:b]
            apex = a + int(np.argmax(seg))
            outside[apex:min(NS, b + int(40 / STEP))] = True
        kb = inside | outside
        if 'kerbO' + tag in out:          # seen on the orthophoto
            kb = out['kerbO' + tag]
        # no kerb where the barrier is right at the edge (walls on straights)
        kb &= out['verge' + tag] > 1.6
        out['kerb' + tag] = kb.astype(int)
