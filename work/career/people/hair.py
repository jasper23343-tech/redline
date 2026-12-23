from head import *
from scipy.spatial import cKDTree
rng = np.random.default_rng(7)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
LINE = np.array([(0,6.3),(10,6.4),(20,6.8),(28,7.2),(35,6.9),(42,5.8),(49,4.6),(54,3.0),(59,1.2),(64,-1.2),(68,-2.6),(77,-2.7),(80,.8),(86,2.9),(98,3.0),(108,1.6),(118,-1.),(127,-4.),(140,-6.6),(155,-7.4),(180,-7.6)], float)
def hairline(p):
    """how far above the hairline, in cm"""
    a = np.degrees(np.arctan2(np.abs(p[..., 0]), p[..., 2] + 1))
    return p[..., 1] - np.interp(a, LINE[:, 0], LINE[:, 1])
def scatter(p, n, t, mask, count):
    w = mask[t].mean(1) * np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1)
    # many candidates, then thin out for an even spread
    f = rng.choice(len(t), count * 5, p=w / w.sum()); a, b = rng.random((2, len(f), 1)); s = a + b > 1; a, b = np.where(s, 1 - a, a), np.where(s, 1 - b, b)
    q = p[t[f, 0]] * (1 - a - b) + p[t[f, 1]] * a + p[t[f, 2]] * b; m = unit(n[t[f, 0]] * (1 - a - b) + n[t[f, 1]] * a + n[t[f, 2]] * b)
    lo, hi = .02, 3.
    order = rng.permutation(len(q)); tree = cKDTree(q)
    for _ in range(12):
        r = (lo + hi) / 2; gone = np.zeros(len(q), bool); keep = []
        for o in order:
            if not gone[o]: keep.append(o); gone[tree.query_ball_point(q[o], r)] = True
            if len(keep) > count * 1.2: break
        if len(keep) > count: lo = r
        else: hi = r
    return q[keep], m[keep]
def wob(p, f, seed):
    """smooth noise vector, so neighbours move together"""
    r = np.random.default_rng(seed); out = np.zeros_like(p)
    for i in range(5):
        k = r.normal(size=(3, 3)) * f; out += np.sin(p @ k + r.random(3) * 7)
    return out / 2.2
def body(p):
    """distance to the head, collar and shoulders with its direction"""
    d, g = dist(*SH, p)
    c = p - [0, 0, -2.2]; c[:, 1] = 0; r = np.linalg.norm(c, axis=1) - 8.2; h = np.maximum(r, p[:, 1] + 13.); m = h < d
    g[m] = np.where((r > p[:, 1] + 13.)[m, None], unit(c)[m], [0, 1, 0]); d = np.minimum(d, h)
    q = p - [0, -24, -3]; q[:, 0] -= np.clip(q[:, 0], -16, 16); h = np.linalg.norm(q, axis=1) - 6.5; m = h < d; g[m] = unit(q)[m]; d = np.minimum(d, h)
    return d, g
@njit(parallel=True, **FM)
def dist(R, H, A, A2, p):
    d = np.empty(len(p)); g = np.empty_like(p); e = .05
    for i in prange(len(p)):
        x, y, z = p[i]; d[i] = head(R, H, A, A2, x, y, z)
        a = head(R, H, A, A2, x + e, y, z) - head(R, H, A, A2, x - e, y, z); b = head(R, H, A, A2, x, y + e, z) - head(R, H, A, A2, x, y - e, z); c = head(R, H, A, A2, x, y, z + e) - head(R, H, A, A2, x, y, z - e)
        l = math.sqrt(a * a + b * b + c * c) + 1e-9; g[i, 0] = a / l; g[i, 1] = b / l; g[i, 2] = c / l
    return d, g
def grow(q, n, L, K, first, steer, off, hug=0., curl=None, sub=3):
    """first: direction at the root. steer(p, d, s): new direction while growing. off: smallest gap to the scalp"""
    d = unit(first); p = q - n * .08; out = [p.copy()]; g0 = [n.copy()]
    N = (K - 1) * sub; ds = (L / N)[:, None]
    for i in range(N):
        s = (i + 1) / N; d = unit(steer(p, d, s)); p = p + d * ds
        h, g = body(p); want = off * min(1., (i + 1) / 3)
        p = p + g * np.maximum(0, want - h)[:, None]
        if hug: p = p - g * (np.maximum(0, h - want) * hug)[:, None]
        if (i + 1) % sub == 0: out.append(p.copy()); g0.append(g.copy())
    P, G = np.stack(out, 1), np.stack(g0, 1)
    if curl is not None:
        rad, turns, ph = curl; T = unit(np.gradient(P, axis=1)); A = unit(np.cross(T, G)); B = np.cross(A, T)
        a = ph[:, None] + turns[:, None] * np.linspace(0, 1, K)[None] * 2 * np.pi; r = rad[:, None] * np.minimum(1, np.linspace(0, 1, K) * 4)[None]
        o = A * np.cos(a)[..., None] + B * np.sin(a)[..., None]; P = P + o * r[..., None]; G = unit(o + G * .6)
    return P, G
def shade(P):
    """darker where other hair lies on the outside"""
    q = P.reshape(-1, 3); _, g = body(q); tree = cKDTree(q); c = np.zeros(len(q))
    for r in (.45, 1.0, 1.7): c += tree.query_ball_point(q + g * r, r * .62, return_length=True) / (4 * r)
    return np.exp(-c / (np.percentile(c, 78) + .05) * .95).reshape(P.shape[:2])
def pack(P, G, W, tex): return dict(P=P, G=G, W=W, S=shade(P), T=np.broadcast_to(tex, len(P)).astype(int))
def join(*a):
    K = max(x['P'].shape[1] for x in a)
    def fit(v):
        k = v.shape[1]
        if k == K: return v
        t = np.linspace(0, k - 1, K); i = np.minimum(t.astype(int), k - 2); f = (t - i).reshape((1, -1) + (1,) * (v.ndim - 2)); return v[:, i] * (1 - f) + v[:, i + 1] * f
    o = {k: np.concatenate([fit(x[k]) if k != 'T' else x[k] for x in a]) for k in a[0]}
    o['S'] = shade(o['P']); return o
UP = np.array([0, 1., 0])
def tang(v, n): return unit(v - (v * n).sum(-1, keepdims=True) * n)
def lying(q, n, L, off, lift, sway=.25, K=4, seed=1):
    """short hair that follows the skull: forward on top, down at the sides and back"""
    top = ss(.35, .85, n[:, 1:2]); f = tang(np.array([0, -1., -.1]) * (1 - top) + np.array([0, 0, 1.]) * top + wob(q, .5, seed) * sway, n)
    a = np.broadcast_to(lift, len(q))[:, None]
    return grow(q, n, L, K, f * np.cos(a) + n * np.sin(a), lambda p, d, s: d + tang(f, body(p)[1]) * .12, off)
def taper(K, w, tip=.35): return w[:, None] * (1 - (1 - tip) * np.linspace(0, 1, K)[None] ** 2)
def styles(p, n, t):
    h = hairline(p); full = ss(-.1, .5, h); out = {}
    # sides, shared by the short styles
    def fade(count, lo=.45, hi=1.5, seed=3):
        q, m = scatter(p, n, t, full * np.where(p[:, 1] < 7.6, 1, .0), count)
        L = lo + (hi - lo) * ss(-3, 6.5, q[:, 1]); P, G = lying(q, m, L, .03 + .05 * rng.random(len(q)), .28, seed=seed, K=3)
        return pack(P, G, taper(3, .42 + .2 * rng.random(len(q))), rng.integers(0, 2, len(q)))
    def top(count, low=6.2): return scatter(p, n, t, full * ss(low - .8, low + .4, p[:, 1]), count)
    # 1 short crop
    q, m = top(1500); L = 1.9 + .9 * ss(-4, 7, q[:, 2]) + rng.random(len(q)) * .7; L *= .55 + .45 * ss(6, 8.5, q[:, 1])
    P, G = lying(q, m, L, .05 + .3 * rng.random(len(q)), .62 + .3 * rng.random(len(q)), sway=.55)
    out['crop'] = join(pack(P, G, taper(4, .6 + .35 * rng.random(len(q))), rng.integers(0, 3, len(q))), fade(2700))
    # 2 textured quiff: up at the front, then back
    q, m = top(1050, 6.6); fr = ss(-5, 7.5, q[:, 2]); L = 3. + 3.4 * fr + rng.random(len(q)) * 1.1; L *= .6 + .4 * ss(6.4, 8.6, q[:, 1]); c = wob(q, .75, 5)
    first = m * .55 + UP * (.5 + .5 * fr[:, None]) + np.array([0, 0, .35]) * fr[:, None] + c * .28
    P, G = grow(q, m, L, 7, first, lambda a, d, s: d + np.array([.018, -.1 * (.05 + .2 * s), -(.05 + .2 * s)]) + c * .05, .1 + .9 * rng.random(len(q)))
    out['quiff'] = join(pack(P, G, taper(7, .75 + .5 * rng.random(len(q)), .3), rng.integers(0, 3, len(q))), fade(2300, hi=1.9))
    # 3 side part, combed over
    q, m = top(1250, 5.2); part = 3.3; over = np.where(q[:, 0] < part, -1., 1.); c = wob(q, .45, 9); edge = np.exp(-((q[:, 0] - part) / 1.4) ** 2)
    f = np.c_[over, np.zeros(len(q)), np.full(len(q), -.33)]; L = np.where(q[:, 0] < part, 4.6 + 3.2 * ss(-6, 3, q[:, 0]), 2.6) + rng.random(len(q)) * .8
    L *= .55 + .45 * ss(5, 8, q[:, 1])
    P, G = grow(q, m, L, 7, tang(f + c * .16, m) + m * (.35 + .75 * edge + .35 * ss(2, 8, q[:, 2]) * ss(part, 0, q[:, 0]))[:, None], lambda a, d, s: d + np.array([0, -.10, 0]) + tang(f, body(a)[1]) * .16, .12 + .75 * rng.random(len(q)) * ss(4.5, 8, q[:, 1]), hug=.05)
    out['part'] = join(pack(P, G, taper(7, .8 + .5 * rng.random(len(q)), .35), rng.integers(0, 2, len(q))), fade(2300, hi=2.2))
    # 4 curly
    q, m = top(780, 5.6); L = 4.6 + 2.2 * rng.random(len(q)); L *= .55 + .45 * ss(5.4, 8.6, q[:, 1]); c = wob(q, .8, 12)
    P, G = grow(q, m, L, 11, m + c * .45 + np.array([0, .2, .25]), lambda a, d, s: d + np.array([0, -.13, .03]) + c * .06, .2 + 1.2 * rng.random(len(q)), curl=(.38 + .2 * rng.random(len(q)), L / 2.1, rng.random(len(q)) * 7))
    out['curly'] = join(pack(P, G, taper(11, .5 + .25 * rng.random(len(q)), .5), rng.integers(0, 3, len(q))), fade(1700, hi=2.0))
    # 5 tight coils: a round crop
    q, m = scatter(p, n, t, full, 1800); L = 2.4 + 2.1 * ss(-2, 8, q[:, 1]) + rng.random(len(q)) * .5; L *= .35 + .65 * ss(-.2, 2.4, hairline(q)); c = wob(q, 1.6, 14)
    P, G = grow(q, m, L, 9, m + c * .35, lambda a, d, s: d + c * .05, np.zeros(len(q)), curl=(.24 + .1 * rng.random(len(q)), L / 1.0, rng.random(len(q)) * 7))
    out['coils'] = pack(P, G, taper(9, .62 + .25 * rng.random(len(q)), .8), rng.integers(1, 3, len(q)))
    # 6 long, tied back
    q, m = scatter(p, n, t, full, 1650); tie = np.array([0, 2.2, -11.3]); c = wob(q, .5, 17); off = .1 + .42 * rng.random(len(q)) ** 1.5
    L = np.linalg.norm(q - tie, axis=1) * (1.12 + .25 * ss(-4, 8, q[:, 2]))
    def back(a, d, s): g = body(a)[1]; v = tie - a; k = np.linalg.norm(v, axis=1, keepdims=True); return d * .5 + np.where(k > 4, tang(v, g), unit(v)) * (1 + 3 * s) + c * .05 * (1 - s)
    P, G = grow(q, m, L, 10, tang(tie - q, m) + m * .4 + c * .1, back, off, hug=.12); s = np.linspace(0, 1, 10)[None, :, None] ** 6; P = P * (1 - s) + (tie + (P[:, -1:] - tie) * .12) * s
    a = pack(P, G, taper(10, .85 + .4 * rng.random(len(q)), .45), rng.integers(0, 2, len(q)))
    k = 260; o = unit(rng.normal(size=(k, 3))) * np.array([1, .8, .7]); r = tie + o * .75; L = 13 + 5 * rng.random(k); sw = np.c_[rng.normal(size=k) * .2, np.zeros(k), rng.normal(size=k) * .12]
    P, G = grow(r, o, L, 10, np.array([0, .5, -1.]) + o * .55, lambda a, d, s: d + np.array([0, -.42, .05]) + sw * .3 * (1 - s) - a * np.array([.05, 0, 0]) * s, np.full(k, .3))
    out['tied'] = join(a, dict(P=P, G=unit(P - P.mean(0, keepdims=True) + [0, 0, -.6]), W=taper(10, 1.0 + .5 * rng.random(k), .25), S=np.ones((k, 10)), T=rng.integers(0, 2, k)))
    # 7 shoulder length
    q, m = scatter(p, n, t, full, 1300); part = -1.4; sg = np.where(q[:, 0] < part, -1., 1.); c = wob(q, .4, 21); hi = ss(2, 9, q[:, 1]); goal = -13.5 - 1.8 * rng.random(len(q))
    L = (q[:, 1] - goal) * 1.02 + 6.2 * hi; edge = np.exp(-((q[:, 0] - part) / 1.6) ** 2) * hi
    away = np.c_[sg, np.full(len(q), -.25), -.55 * ss(-2, 6, q[:, 2])]
    def fall(a, d, s): g = body(a)[1]; low = ss(6, 1, a[:, 1:2]); return d + tang(away, g) * .26 * (1 - low) + np.array([0, -1., 0]) * (.14 + .45 * low) + np.array([0, 0, -.10]) * ss(2, 6, a[:, 2:3]) + c * (.05 + .05 * np.sin(s * 9))
    P, G = grow(q, m, L, 12, tang(away + c * .15, m) + m * (.3 + .55 * edge)[:, None], fall, .15 + .8 * rng.random(len(q)) ** 1.3 * (.4 + .6 * hi) + .1, hug=.11)
    out['long'] = pack(P, G, taper(12, 1.05 + .5 * rng.random(len(q)), .5), rng.integers(0, 2, len(q)))
    return out
def beard_mask(p):
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; a = np.degrees(np.arctan2(x, z + 1))
    top = np.interp(a, [0, 14, 17, 24, 34, 45, 58, 66, 78], [-5.35, -5.5, -5.7, -6.6, -6.6, -5.4, -3.8, -2., -2.])
    low = np.interp(a, [0, 25, 50, 75, 82], [-13.4, -12.8, -11., -8.4, -6.])
    m = ss(-.35, .35, top - y) * ss(-.7, .7, y - low) * ss(82, 74, a)
    lip = ((x / 2.75) ** 2 + ((y + 7.25) / 1.15) ** 2) ** .5; m = m * ss(.95, 1.15, lip)
    return m * (1 - .75 * np.exp(-((x - 1.7) / .7) ** 2 - ((y + 8.75) / .5) ** 2))
def beards(p, n, t):
    m = beard_mask(p) * (n[:, 1] < .75); x, y = np.abs(p[:, 0]), p[:, 1]; out = {}
    goat = m * ss(3.3, 2.7, x + .25 * np.maximum(0, -9 - y)) * ss(-12.6, -11.8, y)
    def make(mask, count, L, lift, K, w):
        q, g = scatter(p, n, t, mask, count); xx = q[:, 0:1]; f = tang(np.c_[np.sign(xx) * .25 * (q[:, 1:2] > -7) * np.minimum(1, np.abs(xx)), -np.ones(len(q)), .15 * np.ones(len(q))] + wob(q, 1.2, 31) * .35, g); l = L(q) * (.75 + .5 * rng.random(len(q)))
        P, G = grow(q, g, l, K, f + g * lift, lambda a, d, s: d + np.array([0, -.1, 0]), .02 + .25 * l * rng.random(len(q)))
        r = pack(P, G, taper(K, w * (.7 + .6 * rng.random(len(q)))), np.full(len(q), 1)); r['S'] = .35 + .65 * r['S']; return r
    out['goatee'] = make(goat, 620, lambda q: .55 + .5 * ss(-9, -11, q[:, 1]), .55, 4, .34)
    out['short'] = make(m, 1500, lambda q: .5 + .25 * ss(-9, -11, q[:, 1]), .5, 3, .34)
    out['full'] = make(m, 1600, lambda q: .9 + 1.7 * ss(-7, -11, q[:, 1]) * ss(5.5, 2, np.abs(q[:, 0])) + .6 * ss(-6, -10, q[:, 1]), .8, 4, .3)
    return out
def face_hair():
    """eyebrows in three weights and eyelashes"""
    out = {}
    X = np.linspace(1.15, 5.45, 12); S_ = (X - 1.2) / 4.2; Y = 1.75 + .48 * np.sin(np.pi * .9 * S_) - .2 * S_ * S_; mirror = np.array([-1, 1, 1])
    def land(v):
        # project a front view point onto the skin
        q = np.c_[v, np.full(len(v), 13.)]
        for _ in range(60): q[:, 2] -= dist(*SH, q)[0] * .8
        return q, dist(*SH, q)[1]
    for name, wide, count, wd in (('brow0', .17, 170, .13), ('brow1', .24, 240, .14), ('brow2', .33, 320, .15)):
        s = np.sort(rng.random(count)); x = 1.15 + 4.2 * s; c = np.interp(x, X, Y); half = wide * np.interp(s, [0, .12, .5, .85, 1], [.7, 1, .9, .55, .15]); v = rng.random(count) * 2 - 1
        q, g = land(np.c_[x, c + v * half]); a = np.interp(x, X, np.gradient(Y, X))
        f = tang(np.c_[np.ones(count), a - v * .45 + np.interp(s, [0, .2, .5], [1.6, .6, 0]), np.zeros(count)], g)
        P, G = grow(q, g, np.interp(s, [0, .3, 1], [.5, .72, .5]), 4, f + g * .12, lambda a_, d_, s_: d_ + tang(f, dist(*SH, a_)[1]) * .3, .015 + .05 * rng.random(count))
        w = taper(4, np.full(count, wd))
        out[name] = dict(P=np.r_[P, P * mirror], G=np.r_[G, G * mirror], W=np.r_[w, w], S=np.ones((2 * count, 4)), T=np.full(2 * count, 3))
    P, G = [], []
    for up, cnt, L in ((1, 34, .52), (0, 14, .2)):
        x = np.linspace(1.95 if up else 2.5, 4.6, cnt); y = np.array([(lid_up if up else lid_low)(v) for v in x]); e = np.array(EYE)
        z = e[2] + np.sqrt(np.maximum(.2, 1.43 ** 2 - (x - e[0]) ** 2 - (y - e[1]) ** 2)); q = np.c_[x, y, z]
        l = L * np.interp(x, [1.9, 2.6, 4.1, 4.7], [.55, .85, 1.1, .95]); d = unit(np.c_[(x - 3.0) * .38, np.full(cnt, .22 if up else -.35), np.ones(cnt)]); path = [q]
        for i in range(3): path.append(path[-1] + d * (l / 3)[:, None]); d = unit(d + np.array([0, .42 if up else -.16, -.1]))
        a = np.stack(path, 1); b = np.tile(unit(np.array([0, 1., .3])), (cnt, 4, 1))
        for s in (1, -1): P.append(a * [s, 1, 1]); G.append(b * [s, 1, 1])
    P, G = np.concatenate(P), np.concatenate(G); out['lashes'] = dict(P=P, G=G, W=np.tile([[.09, .09, .08, .07]], (len(P), 1)), S=np.ones(P.shape[:2]), T=np.full(len(P), 3))
    return out
if __name__ == '__main__':
    import time, pickle; t0 = time.time(); z = np.load('../out/people/head.npz')
    o = {'hair': styles(z['p'], z['n'], z['t'])}; print(time.time() - t0); o['beard'] = beards(z['p'], z['n'], z['t']); o['face'] = face_hair()
    for k in o:
        for s, v in o[k].items(): print(k, s, v['P'].shape, 'tris', len(v['P']) * (v['P'].shape[1] - 1) * 2, np.round(v['P'].reshape(-1, 3).min(0), 1), np.round(v['P'].reshape(-1, 3).max(0), 1), round(float(v['S'].mean()), 2))
    pickle.dump(o, open('../out/people/hair.pkl', 'wb')); print(time.time() - t0)
