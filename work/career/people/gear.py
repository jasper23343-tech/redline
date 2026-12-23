from dress import *
from head import bump
# ---------------------------------------------------------------- helmet and cap, in head centimetres
@njit(**FM)
def dome(x, y, z):
    x = abs(x)
    p = 2.25; a = ((x / 12.3) ** p + (abs(y - 2.4) / 13.4) ** p + (abs(z + .6) / 14.8) ** p) ** (1 / p); d = (a - 1) * 12.6
    c = ((x / 10.6) ** 2.3 + (abs(y + 5.6) / 7.4) ** 2.3 + (abs(z - 3.2) / 13.2) ** 2.3) ** (1 / 2.3); d = smin(d, (c - 1) * 9.5, 4.2)
    return d
@njit(**FM)
def port(x, y, z):
    """visor opening: below zero inside"""
    a = math.degrees(math.atan2(abs(x), z)); up = 4.7 - .000105 * a * a * 1.6; lo = -3.9 + .00024 * a * a
    return max(max(y - up, lo - y), (a - 79.) * .2)
@njit(**FM)
def shell(x, y, z):
    d = dome(x, y, z); q = port(x, y, z); ax = abs(x)
    d = smax(d, -max(q - .10, -.55 - d), .10)                                          # recess for the visor
    a = math.degrees(math.atan2(ax, z)); 
    d = smax(d, -max(max(abs(y + 7.3) - .5 + .012 * a, a - 15.), -.8 - d), .15)   # chin vent
    d = smax(d, -max(math.sqrt(((ax - 3.1) / .75) ** 2 + ((z - 7.6) / 1.5) ** 2) - 1, max(-.7 - d, 5 - y)), .15) # brow vents
    # rear lip
    r = max(abs(y - (6.4 - .10 * ax)) - .24, max(d - 1.2 * max(0., 1 - (ax / 9.) ** 2), z + 5)); d = smin(d, r, .9)
    # visor pivots
    c = math.sqrt((y - .5) ** 2 + (z - 1.2) ** 2); d = smin(d, max(c - 1.5, dome(x, y, z) - .28), .12); d = smax(d, -max(abs(c - 1.0) - .06, -.05 - dome(x, y, z) + 0.), .05)
    d = smax(d, -10.6 + .10 * (z + 13) * -.0 - y + .055 * max(0., -z), .7)                # lower edge
    return smax(d, -ell(x, y + 12.5, z - .4, 8.4, 9., 10.4), .5)
@njit(**FM)
def visor(x, y, z):
    d = dome(x, y, z); return smax(abs(d + .02) - .13, port(x, y, z) + .06, .12)
@njit(**FM)
def brimh(x, z): return 5.35 - .032 * x * x - .13 * (z - 8.) + .004 * (z - 8.) ** 2
@njit(**FM)
def cap(x, y, z):
    ax = abs(x); d = ell(x, y - 3.6, z + .5, 8.75, 9.0, 10.75); d = min(d, ell(x, y - 6.2, z - 1.6, 7.7, 6.4, 8.9) + .1)
    edge = 3.0 + .20 * z; d = smax(d, edge - y, .25)
    d = smax(d, -ell(x, y - 3.2, z + .5, 8.45, 8.7, 10.45) , .1) if y < 4.5 else d
    a = math.atan2(ax, z); s = min(abs(a), min(abs(a - 1.047), min(abs(a - 2.094), abs(a - 3.1416)))); w = s * math.sqrt(x * x + z * z); d += .05 * math.exp(-(w / .10) ** 2)
    d = smin(d, ell(x, y - 12.65, z + .5, .75, .35, .75), .15)
    e = max(abs(y - brimh(x, z)) - .16, max(math.sqrt((x / 7.7) ** 2 + ((z - 7.) / 10.2) ** 2) * 7.7 - 7.7, 4.5 - z)); e = max(e, -ell(x, y - 3.4, z + .5, 8.4, 9.2, 10.3)); return min(d, e)
@njit(parallel=True, **FM)
def gearat(which, p):
    o = np.empty(len(p))
    for i in prange(len(p)):
        x, y, z = p[i, 0], p[i, 1], p[i, 2]; o[i] = shell(x, y, z) if which == 0 else visor(x, y, z) if which == 1 else cap(x, y, z)
    return o
def gear(which, faces, step=.17):
    lo, hi = np.array([-13.4, -12.2, -16.6]), np.array([13.4, 17., 18.6]); ax = [np.arange(lo[i], hi[i], step) for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); f = np.stack([gearat(which, g.reshape(-1, 3)).reshape(g.shape[:2]) for g in G]).astype(np.float32); del G
    p, t, _, _ = marching_cubes(f, 0., spacing=(step,) * 3); p = p.astype(float) + lo
    def g_(p, e=.03): return unit(np.stack([gearat(which, p + e * np.eye(3)[a]) - gearat(which, p - e * np.eye(3)[a]) for a in range(3)], 1))
    c = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); t = t[:, ::-1] if (c * g_(p)[t[:, 0]]).sum(1).mean() < 0 else t
    def fit(p, k):
        for _ in range(k): p = p - g_(p) * np.clip(gearat(which, p), -.05, .05)[:, None]
        return p
    p, t = reduce(fit(p, 3), t, faces); p = fit(p, 2); return p, g_(p, .02), t
def split(p, n, t, u):
    """copy the vertices that cross the seam at the back"""
    t = t.copy(); w = u[t]; bad = np.where(w.max(1) - w.min(1) > .5)[0]; ex = {}
    for i in bad:
        for j in range(3):
            o = t[i, j]
            if u[o] < .5: t[i, j] = ex.setdefault(o, len(p) + len(ex))
    o = np.array(list(ex), int); return np.r_[p, p[o]], np.r_[n, n[o]], t, np.r_[u, u[o] + 1]
def helmet_and_cap():
    out = {}; p, n, t = gear(0, 15000); u = np.arctan2(p[:, 0], p[:, 2]) / 2 / np.pi + .5; p, n, t, u = split(p, n, t, u); v = (15.8 - p[:, 1]) / 27.
    inside = (np.array([dome(*q) for q in p]) < -.18) | (p[:, 1] < -10.3); 
    out['Shell'] = dict(p=p, n=n, t=t, uv=np.c_[u * .8, v], c=np.c_[np.where(inside, .25, 1), inside, np.zeros((len(p), 2))])
    p, n, t = gear(1, 2600); u = np.arctan2(p[:, 0], p[:, 2]) / 2 / np.pi + .5; out['Visor'] = dict(p=p, n=n, t=t, uv=np.c_[u, (p[:, 1] + 5) / 12], c=np.tile([1., 0, 0, 0], (len(p), 1)))
    p, n, t = gear(2, 8000); b = (np.abs(p[:, 1] - brimh(p[:, 0], p[:, 2])) < .3) & (p[:, 2] > 4) & (np.array([ell(q[0], q[1] - 3.6, q[2] + .5, 8.75, 9.35, 10.75) for q in p]) > -.35)
    out['Cap'] = dict(p=p, n=n, t=t, uv=np.c_[.5 + p[:, 0] / 24, np.clip(1 - (p[:, 1] - 2) / 12, 0, 1)], c=np.c_[np.where((n[:, 1] < -.3) | (p[:, 1] < 3.0 + .2 * p[:, 2] + .02), .4, 1), b, np.clip(p[:, 2] / 10, 0, 1), np.zeros(len(p))]); return out
if __name__ == '__main__':
    import pickle; from look3d import render; o = helmet_and_cap(); pickle.dump(o, open('../out/people/gear.pkl', 'wb'))
    for k, m in o.items(): print(k, len(m['p']), len(m['t']))
    import cv2; z = np.load('../out/people/head.npz'); hd = dict(p=z['p'], n=z['n'], t=z['t'], uv=np.zeros((len(z['p']), 2)), c=np.c_[z['ao'], np.zeros((len(z['p']), 3))]); ims = []
    for ms, cols in (([o['Shell'], o['Visor'], hd], ([.8, .8, .82], [.08, .1, .14], [.8, .6, .5])), ([o['Cap'], hd], ([.3, .4, .7], [.8, .6, .5]))):
        g = merge(ms); C = np.concatenate([np.tile(c, (len(m['p']), 1)) for m, c in zip(ms, cols)]) * g['c'][:, :1]; render(g['p'], g['t'], g['n'], C, [(0, 0), (.7, .05), (1.57, 0), (2.6, .2)], (480, 520), 14, np.array([0, 1., 0]), '../out/people/x.jpg'); ims.append(cv2.imread('../out/people/x.jpg'))
    cv2.imwrite('../out/people/gear.jpg', np.vstack(ims))
