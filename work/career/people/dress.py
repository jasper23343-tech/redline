from body import *
import fast_simplification as fs
from skimage.measure import marching_cubes
# ---------------------------------------------------------------- hands. y along the fingers, x to the thumb, z out of the back of the hand
KNUCK = [(.027, .090, 0), (.0065, .095, .003), (-.0135, .090, .001), (-.0315, .080, -.004)]
BONE = [(.042, .026, .021), (.046, .030, .022), (.043, .027, .021), (.034, .020, .019)]
RAD = [.0092, .0095, .0090, .0080]
def fingers(curl, spread, thumb):
    out = []
    for i in range(4):
        a = 0.; p = np.array(KNUCK[i]); sp = math.radians(spread * (1.4 - i) * .8)
        for j in range(3):
            a += math.radians(curl[i][j]); d = np.array([math.sin(sp) * math.cos(a), math.cos(sp) * math.cos(a), -math.sin(a)]); q = p + d * BONE[i][j]
            out.append([*p, *q, RAD[i] * (1 - .09 * j), RAD[i] * (1 - .09 * (j + 1)) - (.0006 if j == 2 else 0)]); p = q
        out[-1][3:6] = q - d * RAD[i] * .4
    out_, in_, bend = thumb; p = np.array([.020, .020, -.006]); d = unit(np.array([math.sin(out_), math.cos(out_), -math.sin(in_)])); side_ = unit(np.array([-.75, .1, -.65]))
    for j, (l, r0, r1) in enumerate([(.044, .0135, .0115), (.034, .0105, .0100), (.027, .0100, .0084)]):
        q = p + d * l; out.append([*p, *q, r0, r1]); p = q; d = unit(d + side_ * bend)
    return np.array(out)
@njit(parallel=True, **FM)
def handgrid(F, K, xs, ys, zs):
    o = np.empty((len(xs), len(ys), len(zs)), np.float32)
    for i in prange(len(xs)):
        for j in range(len(ys)):
            for k in range(len(zs)): o[i, j, k] = hand(F, K, xs[i], ys[j], zs[k])
    return o
@njit(**FM)
def hand(F, K, x, y, z):
    d = ell(x, y + .012, z, .0275, .055, .0195)
    for i in range(4):
        d = smin(d, seg(x, y, z * 1.12, .55 * K[i, 0], .012, 0., K[i, 0], K[i, 1], K[i, 2] - .001, .0145, .0112), .012)
        # knuckle
        d = smin(d, ell(x - K[i, 0], y - K[i, 1] + .001, z - K[i, 2] - .004, .0075, .0085, .0068), .006)
    d = smin(d, ell(x - .021, y - .040, z + .010, .0145, .027, .0145), .014); d = smin(d, ell(x + .026, y - .040, z + .008, .010, .030, .011), .014)
    d = smax(d, -ell(x + .002, y - .052, z + .0245, .017, .026, .010), .010)
    for i in range(4):
        f = 1e9
        for j in range(3): b = F[i * 3 + j]; f = smin(f, seg(x, y, z, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7]), .0028)
        d = smin(d, f, .005) if y < .1 else min(d, f)
    f = 1e9
    for j in range(3): b = F[12 + j]; f = smin(f, seg(x, y, z, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7]), .004)
    return smin(d, f, .009)
GRIP = {
    'rest': ([(18, 24, 12), (24, 30, 14), (30, 35, 16), (34, 38, 18)], 2, (.30, .62, .16)),
    'lay': ([(16, 26, 16), (18, 28, 16), (21, 30, 18), (24, 32, 18)], 0, (.34, .30, .14)),
    'tuck': ([(12, 20, 10), (14, 24, 10), (16, 26, 12), (20, 28, 12)], 2, (.55, .35, .15)),
    'hip': ([(22, 30, 14), (24, 32, 16), (28, 36, 18), (32, 38, 18)], 5, (.70, .15, .08)),
    'chin': ([(34, 58, 28), (58, 78, 38), (66, 84, 42), (70, 86, 42)], 2, (.60, .55, .22)),
    'fist': ([(78, 98, 58), (82, 100, 58), (84, 100, 58), (84, 98, 56)], 0, (.42, .95, .62)),
    'hold': ([(26, 34, 20), (30, 38, 22), (34, 40, 22), (36, 42, 22)], 6, (.85, .75, .18)),
}
def reduce(p, t, faces):
    q, u = p.astype(np.float32), t.astype(np.int32)
    for agg in (3, 5, 7, 8):
        if len(u) > faces * 1.05: q, u = fs.simplify(q, u.astype(np.int32), target_count=faces, agg=agg)
    u = u.astype(int); used = np.unique(u); m = np.full(len(q), -1); m[used] = np.arange(len(used)); return q[used].astype(float), m[u]
def carry(P, N, p, n):
    from scipy.spatial import cKDTree
    d, i = cKDTree(P).query(p, 6); w = np.exp(-(d / (d[:, 3:4] + 1e-9)) ** 2)[..., None] * ((N[i] * n[:, None]).sum(-1, keepdims=True) > .2); return unit((N[i] * w).sum(1) + n * .01)
def handmesh(grip, faces=2300):
    F = fingers(*GRIP[grip]); K = np.array(KNUCK); step = .0016
    lo, hi = np.array([-.055, -.05, -.095]), np.array([.105, .215, .04]); ax = [np.arange(lo[i], hi[i], step) for i in range(3)]
    p, t, _, _ = marching_cubes(handgrid(F, K, *ax), 0., spacing=(step,) * 3); p = p + lo; e = edges(t)
    for _ in range(3): p = smooth(p, e, .5, np.ones(len(p)))
    n = normals(p, t); 
    if (n * (p - p.mean(0))).sum(1).mean() < 0: t = t[:, ::-1]
    dense = p, normals(p, t); p, t = reduce(p, t, faces); n = carry(*dense, p, normals(p, t)); c = np.zeros((len(p), 4)); c[:, 0] = 1
    # nails sit on the back of each last joint; the red channel of the knuckles and tips
    for i in [2, 5, 8, 11, 14]:
        a, b = F[i, :3], F[i, 3:6]; d = unit(b - a); f = F[i - 1]; pd = unit(f[3:6] - f[:3]); back = unit(np.cross(np.cross(pd, d), d)) if i != 14 else unit(np.array([.75, -.1, .65])); back = -back if i != 14 and back @ np.array([0, .3, 1.]) < 0 and i != 14 and False else back
        q = p - b; u = q @ d; v = q @ np.cross(d, back); w = q @ back
        c[:, 1] = np.maximum(c[:, 1], ((np.abs(u - .001) < .0065) & (np.abs(v) < .0055) & (w > .003)) * 1.); c[:, 2] = np.maximum(c[:, 2], np.exp(-((q ** 2).sum(1)) / .010 ** 2))
    for i in range(12): c[:, 2] = np.maximum(c[:, 2], .7 * np.exp(-((p - F[i, :3]) ** 2).sum(1) / .009 ** 2) * (i % 3 < 2))
    F2 = F
    occ = np.ones(len(p)); dirs = sphere(64)
    for d in dirs:
        o = np.ones(len(p), bool); m = n @ d > .1
        for s in (.004, .009, .016): o &= handat(F2, K, p + n * .001 + d * s) > 0
        occ += np.where(m & ~o, -2.6 / 64 * (n @ d) * 2, 0)
    c[:, 0] = np.clip(occ, .15, 1); return p, n, t, c
@njit(parallel=True, **FM)
def handat(F, K, p):
    o = np.empty(len(p))
    for i in prange(len(p)): o[i] = hand(F, K, p[i, 0], p[i, 1], p[i, 2])
    return o
# grip, way the fingers point, way the thumb points; None keeps the line of the forearm
HANDS = {
    'Stand': (('rest', (-.10, -1, .10), (-.35, .05, 1)), ('rest', (.10, -1, .16), (.35, .05, 1))),
    'Arms': (('lay', (-1, .04, -.72), (-.05, 1, .15)), ('tuck', (1, .02, -.50), (0, 1, .2))),
    'Hips': (('hip', (-.35, -.42, .85), (-.35, .55, -.55)), ('hip', (.35, -.42, .85), (.35, .55, -.55))),
    'Chin': (('chin', (-.35, 1, -.05), (-.15, .15, -1)), ('lay', (1, .10, .02), (.0, 1, .3))),
    'Fist': (('rest', (-.10, -1, .10), (-.35, .05, 1)), ('fist', (.12, 1, .10), (.75, .1, .45))),
    'Trophy': (('hold', (-.20, 1, .05), (-.25, .1, -1)), ('hold', (.20, 1, .05), (.25, .1, -1))),
}
def rot(a, b):
    """smallest turn that takes a to b"""
    v = np.cross(a, b); c = a @ b; k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c + 1e-9)
ARC = None
def torso_u(p):
    global ARC
    if ARC is None:
        a = np.linspace(-np.pi, np.pi, 2001); q = np.c_[np.sin(a) * .168, np.cos(a) * .119]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; ARC = (a, l / l[-1])
    w = np.array([loft(LOFT, y) for y in p[:, 1]]); return np.interp(np.arctan2(p[:, 0] / w[:, 0], (p[:, 2] - w[:, 2]) / w[:, 1]), *ARC)
# charts in the 2048 suit sheet: x, y, width, height
CHART = {0: (0, 0, 1400, 896), 1: (0, 940, 590, 812), 2: (640, 940, 590, 812), 3: (1280, 940, 340, 660), 4: (1664, 940, 340, 660), 5: (1470, 0, 540, 260)}
def limb_uv(J, p, k):
    if k == 0: return torso_u(p), (1.54 - p[:, 1]) / .64
    if k > 2:
        x = 1 if k == 3 else -1; h, n_, a = [q * [x, 1, 1] for q in (HIP, KNEE, ANK)]; t = np.clip((.93 - p[:, 1]) / .43, 0, 1)[:, None]; b = np.clip((.5 - p[:, 1]) / .39, 0, 1)[:, None]; c = np.where(p[:, 1:2] > .5, h + (n_ - h) * t, n_ + (a - n_) * b)
        return np.arctan2((p[:, 2] - c[:, 2]) * -x, (p[:, 0] - c[:, 0]) * x) / 2 / np.pi + .5, (1.04 - p[:, 1]) / .96
    a, b, c = J[k - 1]; sgn = 1 if k == 1 else -1; u1, u2 = unit(b - a), unit(c - b); R1 = rot(np.array([0, -1., 0]), u1); o1 = R1 @ np.array([sgn, 0, 0.]); o2 = rot(u1, u2) @ o1
    t1, d1 = along(p, a, b); t2, d2 = along(p, b, c); first = (d1 - (.070 - .016 * t1) < d2 - (.053 - .013 * t2))
    q1, q2 = p - a, p - b; f = lambda q, u, o: np.arctan2(q @ np.cross(u, o), q @ o)
    ph = np.where(first, f(q1, u1, o1), f(q2, u2, o2)); s = np.where(first, np.minimum(q1 @ u1, UA), UA + np.maximum(q2 @ u2, 0)) / (UA + FA); return ph / 2 / np.pi + .5, np.clip(s, 0, 1)
def chart(J, p, t, limb_of_face, flip={}):
    """split at region and wrap seams, and lay every region in its place on the sheet"""
    P, T, UV, L, base = [], [], [], [], 0
    for k in np.unique(limb_of_face):
        f = t[limb_of_face == k]; used, inv = np.unique(f, return_inverse=True); f = inv.reshape(-1, 3); q = p[used]; u, v = limb_uv(J, q, k)
        w = u[f]; wrap = w.max(1) - w.min(1) > .5; f = f.copy(); extra = {}
        for i in np.where(wrap)[0]:
            for j in range(3):
                if u[f[i, j]] < .5:
                    o = f[i, j]
                    if o not in extra: extra[o] = len(q) + len(extra)
                    f[i, j] = extra[o]
        if extra: o = np.array(list(extra)); q = np.r_[q, q[o]]; v = np.r_[v, v[o]]; u = np.r_[u, u[o] + 1]; used = np.r_[used, used[o]]
        # every chart reads the same way round as seen from outside
        a_, b_, c_ = (np.c_[u, v][f[:, i]] for i in range(3)); area = np.cross(b_ - a_, c_ - a_).sum()
        if area > 0: u = 1 - u
        x, y, w_, h_ = CHART[k]; uv = np.c_[(x + u * w_) / 2048, (y + v * h_) / 2048]
        P.append(used); T.append(f + base); UV.append(uv); L.append(np.full(len(used), k)); base += len(used)
    return np.concatenate(P), np.concatenate(T), np.concatenate(UV), np.concatenate(L)
@njit(parallel=True, **FM)
def shadow(T, J, p, n, dirs):
    o = np.empty(len(p))
    for i in prange(len(p)):
        s = 0.; w = 0.
        for q in range(len(dirs)):
            c = dirs[q, 0] * n[i, 0] + dirs[q, 1] * n[i, 1] + dirs[q, 2] * n[i, 2]
            if c < .05: continue
            t = .03; v = 1.
            for _ in range(16):
                d = suit(T, J, p[i, 0] + n[i, 0] * .012 + dirs[q, 0] * t, p[i, 1] + n[i, 1] * .012 + dirs[q, 1] * t, p[i, 2] + n[i, 2] * .012 + dirs[q, 2] * t)
                if d < .001: v = min(1., t / .22) ** 1.5; break
                t += max(.012, d)
                if t > .22: break
            s += v * c; w += c
        o[i] = s / w
    return o
def finish(J, p, t, limb, faces):
    e = edges(t); p = smooth(p, e, .2, np.ones(len(p))); dense = p, normals(p, t); p, t = reduce(p, t, faces); axis, s, l = bones(J, p); return p, t, l, carry(*dense, p, normals(p, t))
def settle_labels(t, v, n, rounds=8):
    """straighten the line where a sleeve lies on the chest"""
    for _ in range(rounds):
        c = np.stack([np.bincount(t.ravel(), np.repeat(v == k, 3), n) for k in range(5)], 1); s = c[t].sum(1); m = s.argmax(1); v = np.where((v < 3) & (m < 3), m, v)
    return v
def sleeve(J, p):
    """below zero on a sleeve, above zero on the rest of the suit, and the nearer arm"""
    a = []
    for k in range(2):
        s, e, w = J[k]; t1, d1 = along(p, s, e); t2, d2 = along(p, e, w); a.append(np.minimum(d1 - (.070 - .016 * t1), d2 - (.053 - .013 * t2)))
    a = np.array(a); return np.maximum(a.min(0) - tors(p), .035 - np.linalg.norm(p - J[a.argmin(0), 0], axis=1)), a.argmin(0)
def split(J, p, n, t, l):
    """cut the triangles where a sleeve meets the chest, so the colours meet in a clean line"""
    f, _ = sleeve(J, p); f = np.where(np.abs(f) < 1e-5, 1e-5, f); made = {}; P, N, T = list(p), list(n), []
    def cut(i, j):
        k = (min(i, j), max(i, j))
        if k not in made: q = f[i] / (f[i] - f[j]); made[k] = len(P); P.append(p[i] + (p[j] - p[i]) * q); N.append(unit(n[i] + (n[j] - n[i]) * q))
        return made[k]
    for a in t:
        s = f[a] < 0
        if s.all() or not s.any(): T.append(a); continue
        o = [i for i in range(3) if s[i] == (s.sum() == 1)][0]; i, j, k = a[o], a[(o + 1) % 3], a[(o + 2) % 3]; x, y = cut(i, j), cut(i, k); T += [[i, x, y], [x, j, k], [x, k, y]]
    p, n, t = np.array(P), np.array(N), np.array(T); c = p[t].mean(1); g, arm_ = sleeve(J, c); _, _, l = bones(J, p); low = np.sort(l[t], 1)[:, 1]
    return p, n, t, np.where(g < 0, 1 + arm_, np.where(low > 2, low, 0))
def mesh(J, p, n, t, l, extra=None):
    if J[0, 0, 2] > -5: p, n, t, vote = split(J, p, n, t, l)
    else: vote = settle_labels(t, np.sort(l[t], 1)[:, 1], len(p))
    ix, T, UV, L = chart(J, p, t, vote); ao = shadow(LOFT, J, p, n, sphere(96)); e = edges(t); c = ((smooth(p, e, 1., np.ones(len(p))) - p) * n).sum(1); ao = np.clip(ao * np.clip(1 - c * 260, .4, 1.1), 0, 1)
    c4 = np.c_[ao, np.zeros((len(ao), 3))]; return dict(p=p[ix], n=n[ix], t=T, uv=UV, c=c4[ix])
def grid(P, t_flip=False):
    a, b = P.shape[:2]; i = np.arange(a * b).reshape(a, b); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); t = np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]]; return P.reshape(-1, 3), t[:, ::-1] if t_flip else t
def sheet(P, ref, U, V, box):
    """a strip of cloth with its own piece of the suit sheet; ref(p) points outward"""
    p, t = grid(P); n = normals(p, t)
    if (n * ref(p)).sum() < 0: t = t[:, ::-1]; n = -n
    x, y, w, h = box; return dict(p=p, n=n, t=t, uv=np.c_[(x + U.ravel() * w) / 2048, (y + V.ravel() * h) / 2048], c=np.tile([1., 0, 0, 0], (len(p), 1)))
def merge(ms):
    o = {k: np.concatenate([m[k] for m in ms]) for k in ('p', 'n', 'uv', 'c')}; b = np.cumsum([0] + [len(m['p']) for m in ms]); o['t'] = np.concatenate([m['t'] + b[i] for i, m in enumerate(ms)]); return o
def band(rows, cols, prof, U0, U1, V, box, a0=-math.pi, a1=math.pi, z0=0.):
    """prof(a) gives the outline points of the band's section, from inside bottom over the top"""
    A = np.linspace(a0, a1, cols); P = np.stack([prof(a) for a in A], 1); u = np.interp(A, [a0, a1], [U0, U1]); r = P.shape[0]; return P, np.tile(u, (r, 1)), np.tile(np.array(V)[:, None], (1, cols))
def trims():
    ms = []; x, y, w, h = CHART[5]; out = lambda c: lambda p: (p - c) * [1, .0, 1]
    # belt
    def belt(a):
        r = []
        for yy, o in ((.997, .012), (1.000, .0185), (1.021, .020), (1.042, .0185), (1.045, .012)):
            l = loft(LOFT, yy); s, c = math.sin(a), math.cos(a); k = (abs(s) ** 2.35 + abs(c) ** 2.35) ** (-1 / 2.35); r.append([s * k * (l[0] + o), yy, l[2] + c * k * (l[1] + o)])
        return np.array(r)
    P, U, V = band(5, 72, belt, 0, 1, [1, .95, .5, .05, 0], None); ms.append(sheet(P, out([0, 0, 0]), U, V, (x, y, w, 60)))
    # collar: high at the back, dips at the throat
    def ring(a, o, lo_, hi_):
        s, c = math.sin(a), math.cos(a); f = (1 + c) / 2; b, t = lo_ - .022 * f, hi_ - .013 * f; tilt = .010 * f; r = []
        for q, e in ((0., 0.), (.33, .0025), (.66, .003), (.94, .0015), (1.0, -.0015), (.97, -.0045), (.6, -.0055), (.2, -.006)):
            yy = b + (t - b) * q; wide = 1 - .07 * q; r.append([s * (.0775 + o + e) * wide, yy, -.012 + tilt * q * .2 + c * (.0835 + o + e) * wide])
        return np.array(r)
    P, U, V = band(8, 72, lambda a: ring(a, 0., 1.480, 1.548), 0, 1, [1, .7, .4, .08, 0, .05, .3, .5], None); ms.append(sheet(P, out([0, 0, -.012]), U, V, (x, y + 70, w, 70)))
    m = ms[-1]; i = np.arange(len(m['p'])).reshape(8, 72); m['c'][i[5:].ravel(), 0] = .35
    # flap across the throat, with its corner cut
    A = np.linspace(-.52, .62, 20); Q = np.linspace(0, 1, 7); P = np.zeros((7, 20, 3))
    for i, q in enumerate(Q):
        for j, a in enumerate(A):
            cut = .24 * max(0, (j - 15) / 4); qq = .10 + .82 * (cut + (1 - 2 * cut) * q); r = ring(a, .0052 + .0012 * math.sin(math.pi * q), 1.480, 1.548); lo_, hi_ = r[0], r[3]; P[i, j] = lo_ + (hi_ - lo_) * qq; P[i, j, [0, 2]] += (P[i, j, [0, 2]] - [0, -.012]) * .02
            if i in (0, 6) or j in (0, 19): P[i, j, [0, 2]] -= (P[i, j, [0, 2]] - [0, -.012]) * .05
    U, V = np.meshgrid(np.linspace(0, 1, 20), 1 - Q); ms.append(sheet(P, out([0, 0, -.012]), U, V, (x, y + 150, 260, 100))); return merge(ms)
def epaulettes(p):
    top = p[(p[:, 1] > 1.38) & (p[:, 1] < 1.56) & (np.abs(p[:, 0]) < .20)]; ms = []; x, y, w, h = CHART[5]
    for k, s in ((0, 1), (1, -1)):
        A, B = np.linspace(.088, .156, 9), np.linspace(-.021, .021, 7); P = np.zeros((9, 7, 3))
        for i, a in enumerate(A):
            for j, b in enumerate(B):
                nar = 1 - .25 * max(0, (i - 6) / 2); X, Z = s * a, -.014 + b * nar; d = np.exp(-((top[:, 0] - X) ** 2 + (top[:, 2] - Z) ** 2) / .007 ** 2); P[i, j] = X, (top[:, 1] * d).sum() / d.sum() + (.0045 if 0 < i < 8 and 0 < j < 6 else -.002), Z
        U, V = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 9)); ms.append(sheet(P, lambda p: np.tile([0, 1., 0], (len(p), 1)), U, V, (x + 290, y + 150, 100, 100)))
    return merge(ms)
# a hand tucked under the other arm is left out, so nothing pokes through the sleeve
TUCKED = {('Arms', 1)}
def cuffs(J, name):
    ms = []; x, y, w, h = CHART[5]
    for k in range(2):
        if (name, k) in TUCKED: continue
        a, b, c = J[k]; u = unit(c - b); o = unit(np.cross(u, [0.3, .2, 1.])); v = np.cross(u, o); P = np.zeros((6, 24, 3))
        for i, (q, r) in enumerate(((-.030, .040), (-.022, .0425), (-.004, .0395), (.010, .0355), (.013, .033), (.006, .029))):
            for j in range(24): f = j / 23 * 2 * np.pi; P[i, j] = c + u * q + (o * math.cos(f) + v * math.sin(f) * .9) * r
        U, V = np.meshgrid(np.linspace(0, 1, 24), np.linspace(0, 1, 6)); m = sheet(P, lambda p: p - c - np.outer((p - c) @ u, u), U, V, (x + 400, y + 150, 130, 50)); m['c'][-24:, 0] = .3; ms.append(m)
    return merge(ms)
def place(J, name):
    ms = []
    for k in range(2):
        if (name, k) in TUCKED: continue
        grip, way, thumb = HANDS[name][k]; w = J[k, 2]; fore = unit(J[k, 2] - J[k, 1]); Y = unit(np.array(way, float)); X = np.array(thumb, float); X = unit(X - Y * (X @ Y)); Z = np.cross(X, Y) * (1 if k == 0 else -1)
        p, n, t, c = handmesh(grip); p = p * .94; M = np.stack([X, Y, Z]); q = p.copy()
        # the wrist follows the forearm, the palm its own way
        b = np.clip((.022 - p[:, 1]) / .04, 0, 1)[:, None]; P1 = (p @ M); Rw = rot(Y, fore); P2 = P1 @ Rw.T; q = w + fore * .012 + P1 * (1 - b) + P2 * b; nn = unit((n @ M) * (1 - b) + (n @ M) @ Rw.T * b)
        if np.linalg.det(M) < 0: t = t[:, ::-1]
        ms.append(dict(p=q, n=nn, t=t, uv=np.zeros((len(q), 2)), c=c))
    return merge(ms)
@njit(**FM)
def boot(x, y, z):
    x -= .122; c, s = math.cos(.16), math.sin(.16); z += .018; x, z = x * c - z * s, x * s + z * c
    d = seg(x, y, z, 0, .20, -.004, 0, .085, 0., .047, .046)
    d = smin(d, seg(x, y, z, 0, .046, -.018, 0, .044, .01, .040, .044), .03)
    d = smin(d, ell(x - .002, y - .036, z - .115, .047, .036, .062), .035); d = smin(d, seg(x, y, z, 0, .075, .02, .001, .040, .10, .040, .034), .03)
    d = smax(d, .004 - y, .006); sole = max(ell(x, y - .012, z - .055, .049, .4, .136), max(y - .021, .001 - y)); d = min(d, sole)
    return max(d, y - .20)
@njit(parallel=True, **FM)
def bootgrid(xs, ys, zs):
    o = np.empty((len(xs), len(ys), len(zs)), np.float32)
    for i in prange(len(xs)):
        for j in range(len(ys)):
            for k in range(len(zs)): o[i, j, k] = boot(xs[i], ys[j], zs[k])
    return o
def boots():
    st = .0028; lo, hi = np.array([.04, -.006, -.13]), np.array([.24, .206, .20]); p, t, _, _ = marching_cubes(bootgrid(*[np.arange(lo[i], hi[i], st) for i in range(3)]), 0., spacing=(st,) * 3); p = p + lo
    n = normals(p, t); t = t[:, ::-1] if (n * (p - p.mean(0))).sum(1).mean() < 0 else t; e = edges(t); p = smooth(p, e, .5, np.ones(len(p))); p, t = reduce(p, t, 2100); n = normals(p, t)
    c = np.c_[np.clip(.35 + p[:, 1] * 9, .35, 1), np.zeros((len(p), 3))]; m = dict(p=p, n=n, t=t, uv=np.zeros((len(p), 2)), c=c); m2 = dict(m, p=p * [-1, 1, 1], n=n * [-1, 1, 1], t=t[:, ::-1]); return merge([m, m2])
def build(names, folder):
    out = {}
    for name in names:
        z = np.load(f'{folder}cloth_{name}.npz'); J = np.array(POSES[name]); p, t, l, n = finish(J, z['p'], z['t'], z['limb'], 32000); keep = np.ones(len(t), bool); c = p[t].mean(1); vote = np.sort(l[t], 1)[:, 1]
        for k in range(2):
            if (name, k) in TUCKED: continue
            u = unit(J[k, 2] - J[k, 1]); keep &= ~((vote == k + 1) & ((c - J[k, 2]) @ u > -.012) & (np.linalg.norm(c - J[k, 2], axis=1) < .062))
        up = keep & (((vote == 0) & (c[:, 1] > 1.006) & (c[:, 1] < 1.527)) | (vote == 1) | (vote == 2)); low = keep & (((vote == 0) & (c[:, 1] < 1.036)) | (vote > 2)) & (c[:, 1] > .088)
        def cut(m): u, i = np.unique(t[m], return_inverse=True); return p[u], n[u], i.reshape(-1, 3), l[u]
        out[name] = merge([mesh(J, *cut(up)), epaulettes(p), cuffs(J, name)]); out[name + 'Hands'] = place(J, name)
        if name == 'Stand': out['Legs'] = mesh(J - np.array([0, 0, 9.]), *cut(low))
    if 'Stand' in names: out['Trim'] = trims(); out['Boots'] = boots()
    return out
def packed(m):
    return dict(p=m['p'], n=m['n'], t=m['t'], x=dict(TEXCOORD_0=np.clip(np.round(m['uv'] * 65535), 0, 65535).astype(np.uint16), _AO=np.round(np.clip(m['c'], 0, 1) * 255).astype(np.uint8)))
if __name__ == '__main__':
    import pickle, sys, os, time; O = '../out/people/'; t0 = time.time()
    if 'cloth' in sys.argv:
        for n in (sys.argv[2:] or POSES): p, t, limb, s, ax = cloth(np.array(POSES[n])); np.savez(f'{O}cloth_{n}.npz', p=p, t=t, limb=limb)
    b = build(list(POSES), O); pickle.dump(dict(mesh={k: packed(v) for k, v in b.items()}, poses=list(POSES)), open(O + 'body.pkl', 'wb'))
    for k, v in b.items(): print(k, len(v['p']), len(v['t']))
    from look3d import render; import cv2; ims = []
    for n in POSES:
        m = [b[n], b['Legs'], b['Trim'], b['Boots'], b[n + 'Hands']]; g = merge(m); col = np.concatenate([np.tile(c, (len(q['p']), 1)) for q, c in zip(m, ([.8, .82, .85], [.8, .82, .85], [.5, .5, .55], [.35, .35, .38], [.85, .62, .5]))]) * g['c'][:, :1]
        render(g['p'], g['t'], g['n'], col, [(0., .0), (.6, .1)], (460, 760), 640, np.array([0, 1.36, 0]), O + 'x.jpg'); ims.append(cv2.imread(O + 'x.jpg'))
    cv2.imwrite(O + 'dressed.jpg', np.vstack([np.hstack(ims[:3]), np.hstack(ims[3:])])); print(time.time() - t0)
