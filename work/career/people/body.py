from head import njit, prange, FM, smin, smax, seg, ell, step01, sphere, np, math
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
# ---------------------------------------------------------------- suit, in metres. y up, z forward, his left is +x
LOFT = np.array([(.86,.170,.120,-.006),(.93,.177,.124,-.006),(1.0,.170,.118,-.004),(1.08,.156,.110,0),(1.16,.155,.111,.002),(1.25,.167,.119,.002),(1.33,.176,.124,-.002),(1.375,.172,.117,-.008),(1.415,.156,.103,-.014),(1.45,.124,.089,-.016),(1.485,.088,.080,-.014),(1.53,.062,.066,-.011)])
SHO = np.array([.168, 1.392, -.014]); UA, FA = .285, .252
HIP, KNEE, ANK = np.array([.092, .93, -.004]), np.array([.112, .50, .012]), np.array([.122, .11, -.018])
@njit(**FM)
def loft(T, y):
    if y <= T[0, 0]: return T[0, 1], T[0, 2], T[0, 3]
    for i in range(len(T) - 1):
        if y <= T[i + 1, 0]:
            t = (y - T[i, 0]) / (T[i + 1, 0] - T[i, 0]); a = max(0, i - 1); b = min(len(T) - 1, i + 2); r = [0., 0., 0.]
            for k in range(3):
                p0, p1, p2, p3 = T[a, k + 1], T[i, k + 1], T[i + 1, k + 1], T[b, k + 1]
                r[k] = .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)
            return r[0], r[1], r[2]
    n = len(T) - 1; return T[n, 1], T[n, 2], T[n, 3]
@njit(**FM)
def torso(T, x, y, z):
    a, b, c = loft(T, y); X, Z = abs(x) / a, abs(z - c) / b
    d = ((X ** 2.35 + Z ** 2.35) ** (1 / 2.35) - 1) * min(a, b)
    x = abs(x)
    d -= .010 * math.exp(-((x - .078) / .06) ** 2 - ((y - 1.33) / .055) ** 2) * (z > 0) + .009 * math.exp(-((x - .08) / .06) ** 2 - ((y - 1.36) / .08) ** 2) * (z < 0)
    d += .006 * math.exp(-(x / .03) ** 2) * (z < 0) * step01(1.5, 1.35, y)
    return smax(d, y - 1.53, .02)
@njit(**FM)
def arm(J, k, x, y, z):
    s, e, w = J[k, 0], J[k, 1], J[k, 2]
    d = seg(x, y, z, s[0], s[1], s[2], e[0], e[1], e[2], .070, .054)
    return smin(d, seg(x, y, z, e[0], e[1], e[2], w[0], w[1], w[2], .053, .040), .02)
@njit(**FM)
def legs(x, y, z):
    x = abs(x)
    d = smin(seg(x, y, z, .092, .93, -.004, .112, .5, .012, .094, .066), seg(x, y, z, .112, .5, .012, .122, .11, -.018, .066, .057), .03)
    d = smin(d, ell(x - .114, y - .36, z + .022, .052, .13, .05), .04)
    return d
@njit(**FM)
def suit(T, J, x, y, z):
    d = torso(T, x, y, z)
    if y < 1.1:
        l = legs(x, y, z); d = smin(smax(d, .875 - y - .25 * abs(x), .07), l, .05 * step01(.78, .93, y) + .006)
        # the seat and the fork
    for k in range(2):
        a = arm(J, k, x, y, z); s, e = J[k, 0], J[k, 1]
        # soft at the shoulder, only touching further down the arm
        t = ((x - s[0]) * (e[0] - s[0]) + (y - s[1]) * (e[1] - s[1]) + (z - s[2]) * (e[2] - s[2])) / ((e[0] - s[0]) ** 2 + (e[1] - s[1]) ** 2 + (e[2] - s[2]) ** 2)
        near = math.sqrt((x - s[0]) ** 2 + (y - s[1]) ** 2 + (z - s[2]) ** 2)
        d = smin(d, a, .004 + .075 * step01(.19, .06, near) * step01(.75, .3, t))
    return d
@njit(parallel=True, **FM)
def suitgrid(T, J, xs, ys, zs, o):
    out = np.empty((len(xs), len(ys), len(zs)), np.float32)
    for i in prange(len(xs)):
        for j in range(len(ys)):
            for k in range(len(zs)): out[i, j, k] = suit(T, J, xs[i], ys[j], zs[k]) - o
    return out
@njit(**FM)
def slope(T, J, x, y, z):
    e = .002; a = suit(T, J, x + e, y, z) - suit(T, J, x - e, y, z); b = suit(T, J, x, y + e, z) - suit(T, J, x, y - e, z); c = suit(T, J, x, y, z + e) - suit(T, J, x, y, z - e)
    l = math.sqrt(a * a + b * b + c * c) + 1e-12; return a / l, b / l, c / l, l / (2 * e)
@njit(parallel=True, **FM)
def project(T, J, p, o, it):
    p = p.copy(); n = np.empty_like(p)
    for i in prange(len(p)):
        for _ in range(it):
            a, b, c, g = slope(T, J, p[i, 0], p[i, 1], p[i, 2]); d = max(-.01, min(.01, (suit(T, J, p[i, 0], p[i, 1], p[i, 2]) - o) / max(.6, g)))
            p[i, 0] -= a * d; p[i, 1] -= b * d; p[i, 2] -= c * d
        a, b, c, g = slope(T, J, p[i, 0], p[i, 1], p[i, 2]); n[i, 0] = a; n[i, 1] = b; n[i, 2] = c
    return p, n
@njit(parallel=True, **FM)
def bounds(T, J, p, lo, hi):
    """keep the cloth between the body and the most it can hang away"""
    for i in prange(len(p)):
        d = suit(T, J, p[i, 0], p[i, 1], p[i, 2])
        if d < lo[i] or d > hi[i]:
            a, b, c, g = slope(T, J, p[i, 0], p[i, 1], p[i, 2]); q = (lo[i] - d) if d < lo[i] else (hi[i] - d) * .5; q = max(-.004, min(.004, q / max(.6, g)))
            p[i, 0] += a * q; p[i, 1] += b * q; p[i, 2] += c * q
@njit(**FM)
def stretch(p, e, L, order, pin, stiff):
    for q in range(len(e)):
        k = order[q]; i, j = e[k, 0], e[k, 1]; a = pin[i]; b = pin[j]
        if a + b == 0: continue
        dx, dy, dz = p[j, 0] - p[i, 0], p[j, 1] - p[i, 1], p[j, 2] - p[i, 2]; l = math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9
        c = (l - L[k]) / l / (a + b) * stiff
        p[i, 0] += dx * c * a; p[i, 1] += dy * c * a; p[i, 2] += dz * c * a; p[j, 0] -= dx * c * b; p[j, 1] -= dy * c * b; p[j, 2] -= dz * c * b
def edges(t):
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); return np.unique(e, axis=0)
def smooth(p, e, k, pin):
    n = len(p); c = np.bincount(e.ravel(), minlength=n)[:, None]; s = np.stack([np.bincount(e[:, 0], p[e[:, 1], a], n) + np.bincount(e[:, 1], p[e[:, 0], a], n) for a in range(3)], 1)
    return p + (s / np.maximum(c, 1) - p) * k * pin[:, None]
def normals(p, t):
    c = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); return unit(np.stack([np.bincount(t.ravel(), np.repeat(c[:, a], 3), len(p)) for a in range(3)], 1))
def along(p, a, b):
    d = b - a; t = np.clip((p - a) @ d / (d @ d), 0, 1); return t, np.linalg.norm(p - a - t[:, None] * d, axis=1)
def bones(J, p):
    """bone direction, position along the limb and which limb: 0 torso, 1 and 2 arms, 3 and 4 legs"""
    n = len(p); axis = np.tile([0., 1, 0], (n, 1)); s = np.zeros(n); limb = np.zeros(n, int)
    dt = np.array([torso(LOFT, *q) for q in p]) if n < 1 else tors(p)
    for k in range(2):
        a, b, c = J[k]; t1, d1 = along(p, a, b); t2, d2 = along(p, b, c); d1 = d1 - (.070 - .016 * t1); d2 = d2 - (.053 - .013 * t2); d = np.minimum(d1, d2)
        first = d1 < d2; m = (d < dt - .0) & (np.linalg.norm(p - a, axis=1) > .035); q = np.where(first, t1 * UA, UA + t2 * FA) / (UA + FA)
        axis[m] = np.where(first[:, None], unit(b - a), unit(c - b))[m]; s[m] = q[m]; limb[m] = 1 + k; dt = np.where(m, d, dt)
    low = (p[:, 1] < .90) & (limb == 0); limb[low] = np.where(p[low, 0] > 0, 3, 4); s[low] = (.93 - p[low, 1]) / .84
    return axis, s, limb
@njit(parallel=True, **FM)
def torsos(T, p):
    o = np.empty(len(p))
    for i in prange(len(p)): o[i] = torso(T, p[i, 0], p[i, 1], p[i, 2])
    return o
tors = lambda p: torsos(LOFT, p)
def cloth(J, seed=1, step=.0085, rounds=420, off=.006):
    from skimage.measure import marching_cubes
    lo, hi = np.array([-.62, .075, -.25]), np.array([.62, 2.05, .36]); ax = [np.arange(lo[i], hi[i], step) for i in range(3)]
    f = suitgrid(LOFT, J, *ax, off); p, t, _, _ = marching_cubes(f, 0., spacing=(step,) * 3); del f; p = p.astype(float) + lo
    c = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); n = normals(p, t); _, g = project(LOFT, J, p, off, 1)
    if (n * g).sum(1).mean() < 0: t = t[:, ::-1]
    e = edges(t); one = np.ones(len(p))
    for _ in range(10): p, _ = project(LOFT, J, smooth(p, e, .6, one), off, 1)
    axis, s, limb = bones(J, p); r = np.random.default_rng(seed); near = lambda v, m, w: np.exp(-((v - m) / w) ** 2); y = p[:, 1]
    el = UA / (UA + FA); arm_ = (limb == 1) | (limb == 2); leg = limb > 2
    # spare length: cloth gathers inside the elbow, above the cuffs, behind the knee, over the boots and at the waist
    more = np.where(arm_, .075 + .14 * near(s, el, .15) + .07 * near(s, .93, .12), np.where(leg, .035 + .08 * near(s, .52, .12) + .15 * near(s, .93, .13) + .05 * near(s, .04, .1), .055 + .10 * near(y, 1.13, .08) + .05 * near(y, .95, .05) + .03 * near(np.abs(p[:, 0]), .16, .03)))
    wide = np.where(arm_, .035, np.where(leg, .035, .034))
    d = p[e[:, 1]] - p[e[:, 0]]; a = axis[e].mean(1); a = unit(a); u = (d * a).sum(1, keepdims=True); m = more[e].mean(1)[:, None]; w = wide[e].mean(1)[:, None]
    tw = np.where(arm_, .12, np.where(leg, .07, .04))[e].mean(1)[:, None] * np.sin(p[e[:, 0]] @ np.array([9., 14, 7]))[:, None]; v = np.cross(a, unit(normals(p, t)[e].mean(1)))
    L = np.linalg.norm(u * a * (1 + m) + (d - u * a) * (1 + w) + v * u * tw, axis=1)
    pin = np.ones(len(p)); pin[(y > .985) & (y < 1.04) & (limb == 0)] = 0; pin[y > 1.505] = np.where(limb[y > 1.505] == 0, 0, 1); pin[(s > .985) & arm_] = .2; pin[y < .09] = .2
    room = np.where(arm_, .021 + .010 * near(s, el, .16), np.where(leg, .021 + .016 * near(s, .9, .15) + .008 * near(s, .52, .1), .020 + .012 * near(y, 1.13, .07))); room[pin == 0] = .008
    # a gentle push with long soft waves decides where the folds start
    q = p.copy(); wave = np.zeros(len(p))
    for i in range(7):
        k = r.normal(size=3) * 17; k = k + 0; ph = r.random() * 7; wave += np.sin((p - (p * axis).sum(1, keepdims=True) * axis * .0) @ k + (p * axis).sum(1) * r.normal(0, 26) + ph)
    nn = normals(p, t); p = p + nn * (wave * .0022 * pin)[:, None]
    for i in range(rounds):
        o = r.permutation(len(e)) if i % 20 == 0 else o
        p[:, 1] -= .00006 * pin
        stretch(p, e, L, o, pin, .9)
        p = smooth(p, e, .42 if i < rounds * .45 else .26 if i < rounds * .8 else .13, pin)
        bounds(LOFT, J, p, np.full(len(p), .001), room)
    return p, t, limb, s, axis
# ---------------------------------------------------------------- arm targets
def reach(s, w, hint):
    """elbow from the shoulder, the wrist and the way the elbow points"""
    s, w = np.array(s, float), np.array(w, float); d = w - s; l = np.linalg.norm(d); l2 = min(l, UA + FA - .004); d /= l; w = s + d * l2
    a = (UA ** 2 - FA ** 2 + l2 ** 2) / (2 * l2); h = math.sqrt(max(0, UA ** 2 - a * a)); v = np.array(hint, float); v = v - d * (v @ d); v /= np.linalg.norm(v); return np.array([s, s + d * a + v * h, w])
def mirror(v): return np.array(v, float) * [-1, 1, 1]
def side(k, w, hint, lift=0.):
    s = SHO * [1 if k == 0 else -1, 1, 1] + [0, lift, 0]; return reach(s, w, hint)
POSES = {
    'Stand': (side(0, (.262, .925, .035), (.35, 0, -1)), side(1, (-.258, .925, .055), (-.35, 0, -1))),
    'Arms': (side(0, (-.075, 1.235, .190), (.50, -1, .10)), side(1, (.060, 1.150, .138), (-.60, -1, -.10))),
    'Hips': (side(0, (.212, 1.045, .005), (1, 0, -.35)), side(1, (-.212, 1.045, .005), (-1, 0, -.35))),
    'Chin': (side(0, (.060, 1.450, .158), (.30, -1, .15)), side(1, (.030, 1.165, .180), (-.6, -1, -.2))),
    'Fist': (side(0, (.262, .925, .035), (.35, 0, -1)), side(1, (-.325, 1.655, .11), (-.8, -.6, .1), .02)),
    'Trophy': (side(0, (.105, 1.845, .115), (1, 0, .25), .035), side(1, (-.105, 1.845, .115), (-1, 0, .25), .035)),
}
