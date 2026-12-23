import numpy as np, math
from numba import njit, prange
# ---------------------------------------------------------------- head, in centimetres
# x right, y up, z forward. y = 0 at the pupils, z = 0 at the ear canal.
CORE = np.array([0., -1.5, 1.2])
MID = [(0,11.6,-.5),(0,11.0,3.6),(0,9.4,6.7),(0,7.0,8.75),(0,4.5,9.5),(0,2.3,9.75),(0,.3,8.95),(0,-2.,8.95),(0,-4.8,9.55),(0,-6.3,9.95),(0,-7.4,9.75),(0,-8.8,9.3),(0,-9.9,9.75),(0,-10.95,8.9),(0,-11.2,6.8),(0,-10.9,3.2),
       (0,10.3,-5.2),(0,7,-8.4),(0,3,-9.8),(0,-1,-9.5),(0,-4.5,-8.),(0,-7.5,-6.3)]
SIDE = [(3,6.8,8.),(5,6.2,6.25),(3,3.6,9.),(5.2,3.4,7.3),(6.5,3.8,4.6),(7.0,6.5,.8),(7.55,3.5,-1.5),(5.2,9.6,0),(4.4,9.1,4.0),(5.,8.8,-4),
        (2.3,2.05,9.4),(4.2,2.1,8.55),(5.7,1.4,7.0),(6.5,1.2,5.0),
        (1.75,-.2,8.05),(3.2,.5,7.95),(3.2,-1.2,7.95),(4.9,-.1,7.05),(6.6,-.4,4.0),(7.05,-2.,2.4),(7.0,-2.3,0.),
        (4.9,-2.5,7.75),(6.25,-2.5,5.6),(3.0,-2.6,8.6),(1.9,-3.2,8.9),
        (4.5,-5.,7.8),(5.8,-5.,6.0),(6.35,-5.,3.5),(2.5,-5.2,9.0),(2.75,-7.2,8.85),(4.55,-7.4,7.35),(5.65,-7.4,5.0),(5.75,-7.2,2.4),
        (5.15,-8.7,3.0),(4.35,-9.6,5.0),(3.15,-10.1,7.2),(1.7,-10.65,8.6),(1.75,-9.7,9.3),(2.5,-8.9,8.75),
        (3.0,-10.6,4.6),(1.6,-11.1,6.4),(4.4,-9.0,1.5),
        (5.2,-6.5,-1.),(6.4,-3,-2.6),(6.9,0,-3.4),(5.5,-3.5,-5.5),(4.5,-6.5,-4.5),(6.1,3,-6.4),(6.2,6,-4.8),(4,7,-7.2),(4.2,1.5,-8.6),(3.5,-3,-7.8)]
NU, NV = 512, 256
def radii():
    p = np.array(MID + SIDE + [(-x, y, z) for x, y, z in SIDE], float) - CORE
    r = np.linalg.norm(p, axis=1); d = p / r[:, None]
    k = lambda a, b: np.linalg.norm(a[:, None] - b[None], axis=2) ** 3
    n = len(d); P = np.c_[np.ones(n), d]
    A = np.block([[k(d, d) + np.eye(n) * 2e-3, P], [P.T, np.zeros((4, 4))]])
    w = np.linalg.solve(A, np.r_[r, np.zeros(4)])
    u = (np.arange(NU + 1)) / NU * 2 * math.pi - math.pi; v = np.arange(NV + 1) / NV * math.pi
    U, V = np.meshgrid(u, v, indexing='ij')
    q = np.stack([np.sin(V) * np.sin(U), np.cos(V), np.sin(V) * np.cos(U)], -1).reshape(-1, 3)
    out = np.concatenate([np.c_[k(c, d), np.ones(len(c)), c] @ w for c in np.array_split(q, 40)])
    return out.reshape(NU + 1, NV + 1)
R = radii()
FM = dict(fastmath=True, cache=False)
@njit(**FM)
def smin(a, b, k):
    h = max(k - abs(a - b), 0.) / k
    return min(a, b) - h * h * k * .25
@njit(**FM)
def smax(a, b, k): return -smin(-a, -b, k)
@njit(**FM)
def step01(a, b, x):
    t = min(1., max(0., (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
@njit(**FM)
def seg(x, y, z, ax, ay, az, bx, by, bz, ra, rb):
    dx, dy, dz = bx - ax, by - ay, bz - az
    t = min(1., max(0., ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)))
    return math.sqrt((x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2 + (z - az - t * dz) ** 2) - (ra + (rb - ra) * t)
@njit(**FM)
def ell(x, y, z, rx, ry, rz):
    a = math.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2)
    b = math.sqrt((x / rx ** 2) ** 2 + (y / ry ** 2) ** 2 + (z / rz ** 2) ** 2)
    return a * (a - 1) / max(b, 1e-6)
@njit(**FM)
def bump(x, y, z, a, b, c): return math.exp(-(x / a) ** 2 - (y / b) ** 2 - (z / c) ** 2)
@njit(**FM)
def base(R, x, y, z):
    x, y, z = x, y + 1.5, z - 1.2
    r = math.sqrt(x * x + y * y + z * z) + 1e-9
    u = (math.atan2(x, z) + math.pi) / (2 * math.pi) * 512; v = math.acos(max(-1., min(1., y / r))) / math.pi * 256
    i = min(511, int(u)); j = min(255, int(v)); u -= i; v -= j
    q = (R[i, j] * (1 - u) + R[i + 1, j] * u) * (1 - v) + (R[i, j + 1] * (1 - u) + R[i + 1, j + 1] * u) * v
    return (r - q) * .93
EYE = (3.15, 0., 7.0); ER = 1.27
@njit(**FM)
def lid_up(x):      # upper lid margin over x, inner corner 1.72, outer 4.62
    t = min(1., max(0., (x - 1.72) / 2.9))
    return -.16 + .30 * t + .45 * (max(0., 4 * t * (1 - t))) ** .80 + .05 * math.sin(t * math.pi * 2)
@njit(**FM)
def lid_low(x):
    t = min(1., max(0., (x - 1.72) / 2.9))
    return -.16 + .30 * t - .45 * (max(0., 4 * t * (1 - t))) ** .8 + .07 * math.sin(t * math.pi * 2)
HELIX = np.array([(1.15,.35),(.75,.75),(.72,1.6),(1.0,2.5),(.55,3.1),(-.2,3.3),(-1.0,3.05),(-1.55,2.35),(-1.7,1.4),(-1.5,.4),(-1.1,-.6),(-.65,-1.5),(-.15,-2.2)], float)
ANTI = np.array([(.55,2.2),(-.1,1.95),(-.62,1.3),(-.72,.5),(-.55,-.35),(-.1,-1.0),(.35,-1.2)], float)
ANTI2 = np.array([(.1,2.75),(-.35,2.1),(-.62,1.3)], float)
@njit(**FM)
def chain(p, a, x, y, z, r0, r1, bow):
    d = 1e9; n = len(p) - 1
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        d = min(d, seg(x, y, z, p[i, 0], p[i, 1], a + bow * math.sin(t0 * math.pi), p[i + 1, 0], p[i + 1, 1], a + bow * math.sin(t1 * math.pi), r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1))
    return d
@njit(**FM)
def ear(H, A, A2, x, y, z):
    # ear frame: u forward, v up, w outward. leans back 12 degrees, opens 24 degrees from the head
    px, py, pz = x - 7.05, y + 1.5, z + .75
    c, s = math.cos(.2), math.sin(.2)
    py, pz = py * c - pz * s, py * s + pz * c
    c, s = math.cos(.42), math.sin(.42)
    w = px * c + pz * s; u = pz * c - px * s; v = py
    if u * u + v * v + w * w > 30: return math.sqrt(u * u + v * v + w * w) - 4.2
    w -= .12 * max(0., -u) * 0
    dish = .10 * (u * u + (v * .6) ** 2)
    d = ell(u + .25, v - .55, w - .32 - dish * .22, 1.42, 2.75, .30)           # sheet
    d = smin(d, ell(u - .25, v + 2.35, w - .42, .78, 1.0, .33), .5)            # lobe
    d = smin(d, chain(H, .62, u, v, w, .20, .27, .10), .16)
    d = smin(d, min(chain(A, .66, u, v, w, .20, .20, .08), chain(A2, .55, u, v, w, .12, .2, 0.)), .3)
    d = smax(d, -ell(u - .32, v - .1, w - .85, .80, 1.12, .72), .22)           # bowl
    d = smin(d, ell(u - .98, v + .15, w - .62, .30, .55, .34), .25)            # tragus
    d = smin(d, ell(u - .45, v - .3, w + .25, .9, 1.5, .5), .5)                # root on the skull
    return d
@njit(**FM)
def head(R, H, A, A2, x, y, z):
    X = x; x = abs(x)
    d = base(R, x, y, z)
    if d > 6 and y > -8: return d - 2.5
    if d < 3 and z > -3 and y < 6:
        # bone and soft tissue on the smooth mask
        X = x; x = math.sqrt(x * x + .25)
        d -= .16 * bump(x - 1.5, y - 2.0, z - 9.3, 1.5, .62, 2.) + .20 * bump(x - 3.6, y - 2.35, z - 8.5, 1.7, .62, 2.) + .26 * bump(x - 5.5, y - 1.5, z - 7., .8, .9, 1.4)
        d += .16 * bump(x, y - 2.4, z - 9.6, .55, .7, 2.) + .18 * bump(x - 2.4, y - 4.2, z - 9., 2., .8, 2.)
        d -= .36 * bump(x - 4.9, y + 2.0, z - 7.2, 1.5, .95, 1.8) + .14 * bump(x - 6.6, y + 1.9, z - 4.2, 1., .95, 2.6)
        d -= .16 * bump(x - 4.2, y + 4.7, z - 7.6, 1.8, 1.9, 2.4)
        d += .06 * bump(x - 5.2, y + 5.4, z - 6.2, 1.6, 1.9, 2.4) + .22 * bump(x - 6.3, y - .6, z - 5., 1., 1.3, 1.4)
        d -= .42 * bump(x - 5.6, y + 7.7, z - 2.6, 1.4, 1.1, 1.9) + .25 * bump(x - 4.4, y + 9.2, z - 5.2, 1.4, .8, 1.8)
        d -= .24 * bump(x, y + 10.0, z - 9.8, 1.5, .85, 1.5) + .08 * bump(x - 1.5, y + 10.5, z - 9.0, .8, .6, 1.2)
        d += .14 * bump(x, y + 8.85, z - 9.3, 1.9, .5, 1.5)
        q = seg(x, y, z, 2.05, -4.3, 9.4, 3.25, -7.2, 8.6, 0., 0.); d += .06 * math.exp(-(q / .5) ** 2)
        d -= .20 * bump(x - 3.1, y + 4.2, z - 8.8, 1.1, 1.3, 1.5)
        d += .04 * bump(x - 2.5, y + 1.75, z - 8.2, .9, .42, 1.5)
        x = X
    # neck
    a = (y + 8) * .10 - 1.5
    n = (math.sqrt((x / 5.6) ** 2 + ((z - a) / 5.8) ** 2) - 1) * 5.6
    n = max(n, y + 5.0)
    n = smin(n, seg(x, y, z, 5.7, -5.2, -1.8, 1.2, -19., 1.6, .8, .9), 1.5)
    n = smin(n, seg(x, y, z, 1.9, -4., -5.6, 2.8, -19., -5.6, 1.7, 1.8), 2.)
    n = smin(n, ell(x, y + 13.6, z - 3.2, 1.1, 1.5, 1.0), 1.3)
    n = smax(n, -ell(x, y + 18.8, z - 4.2, 1.3, 1.6, 2.2), 1.2)
    d = smin(d, n, .9)
    if d > 4.5 and x < 5: return d - 3.
    if z > 2:
        # nose
        xx = math.sqrt(x * x + .06)
        q = seg(x, y, z, 0, .9, 8.85, 0, -1.6, 9.95, .48, .50)
        q = smin(q, seg(x, y, z, 0, -1.6, 9.95, 0, -3.5, 10.85, .50, .62), .5)
        q = smin(q, ell(x, y + 3.72, z - 10.95, .92, .74, .78), .55)
        q = smin(q, ell(xx - .5, y + 3.86, z - 11.05, .52, .5, .58), .4)
        q = smin(q, seg(xx, y, z, .45, -.3, 8.6, .85, -3.0, 9.5, .45, .60), 1.0)
        q = smin(q, ell(x - 1.16, y + 4.0, z - 9.95, .50, .60, .95), .7)          # wing
        q = smin(q, ell(x, y + 4.5, z - 10.25, .30, .32, .9), .35)                # septum
        d = smin(d, q, .75)
        # groove round the wing
        d = smax(d, -seg(x, y, z, 1.75, -3.5, 9.6, 1.8, -4.5, 9.4, .04, .07), .3)
        c, s = math.cos(.45), math.sin(.45)
        ux, uz = (x - .64) * c + (z - 10.25) * s, -(x - .64) * s + (z - 10.25) * c
        d = smax(d, -ell(ux, y + 4.86, uz, .26, .50, .52), .14)                   # nostril
        # philtrum
        d = smax(d, -seg(x, y, z, 0, -5.2, 10.45, 0, -6.2, 10.72, .12, .2), .5)
        # lips
        if y < -5 and y > -10:
            t = min(1., x / 2.55); f = math.sqrt(max(0., 1 - t * t)); g = max(0., 1 - t ** 2.4)
            zc = 9.55 - .155 * x * x
            line = -7.18 + .10 * math.exp(-(x / .8) ** 2) * -1 + .36 * t * t
            up = -6.72 + .10 * math.exp(-((x - .62) / .45) ** 2) - .06 * math.exp(-(x / .3) ** 2)
            hu = .10 + .40 * g; hl = .10 + .52 * f
            a1 = ell(x * 0, y - (line + (up - line) * (.25 + .75 * g)), z - zc - .02, 1., hu, .62 * (.45 + .55 * f))
            a2 = ell(x * 0, y - (line - .52 * (.3 + .7 * f)), z - zc + .02, 1., hl, .66 * (.4 + .6 * f))
            a1 = smax(a1, x - 2.5, .3); a2 = smax(a2, x - 2.45, .3)
            lp = smin(a1, a2, .07)
            d = smin(d, lp, .30)
            cut = math.sqrt((y - line) ** 2 + max(0., x - 2.45) ** 2 + max(0., zc - .12 * f - z) ** 2)
            d = smax(d, .008 + .02 * f - cut, .09)
            d += .07 * bump(x - 2.66, y + 6.85, z - 8.9, .42, .34, 1.)    # corners
        # lids
        ex, ey, ez = x - 3.15, y, z - 7.0
        r = math.sqrt(ex * ex + ey * ey + ez * ez)
        if r < 3.5:
            wide = ell(ex - .02, ey, ez, 1.72, 1.43, 1.44)
            lidtop = r - 1.46 - .05 * step01(.2, .8, ey)
            shell = smin(wide, lidtop, .12)
            d = smin(d, shell, .2)
            # crease above the upper lid
            t = min(1., max(0., (x - 1.55) / 3.4)); yc = .12 + .84 * (max(0., 4 * t * (1 - t))) ** .6 + .1 * t
            cr = math.sqrt((y - yc) ** 2 + (max(0., abs(r - 1.52) - .02)) ** 2) - .03
            if x > 1.6 and x < 4.95: d = smax(d, -cr, .26)
            # lower lid fold
            hi, lo = lid_up(x), lid_low(x)
            op = max(max(y - hi, lo - y) * .9, max(1.72 - x, x - 4.62))
            floor = ell(ex + .04, ey, ez, 1.72, 1.24, 1.235)
            cut = max(op, max(-floor, 6.8 - z))
            d = smax(d, -cut, .07)
    if x > 4.5: d = smin(d, ear(H, A, A2, x, y, z), .35)
    return max(d, -19. - y)
@njit(parallel=True, **FM)
def field(R, H, A, A2, xs, ys, zs):
    out = np.empty((len(xs), len(ys), len(zs)), np.float32)
    for i in prange(len(xs)):
        for j in range(len(ys)):
            for k in range(len(zs)): out[i, j, k] = head(R, H, A, A2, xs[i], ys[j], zs[k])
    return out
@njit(parallel=True, **FM)
def grad(R, H, A, A2, p, e):
    out = np.empty_like(p)
    for i in prange(len(p)):
        x, y, z = p[i]
        gx = head(R, H, A, A2, x + e, y, z) - head(R, H, A, A2, x - e, y, z)
        gy = head(R, H, A, A2, x, y + e, z) - head(R, H, A, A2, x, y - e, z)
        gz = head(R, H, A, A2, x, y, z + e) - head(R, H, A, A2, x, y, z - e)
        l = math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-12
        out[i, 0] = gx / l; out[i, 1] = gy / l; out[i, 2] = gz / l
    return out
@njit(parallel=True, **FM)
def shoot(R, H, A, A2, yaw, pitch, w, h, scale, cx, cy, cz):
    img = np.zeros((h, w, 3), np.float32)
    ca, sa, cp, sp = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch)
    f = (sa * cp, sp, ca * cp); r = (ca, 0., -sa); u = (-sa * sp, cp, -ca * sp)
    for j in prange(h):
        for i in range(w):
            a, b = (i - w / 2) / scale, (h / 2 - j) / scale
            # orthographic-ish with a long lens
            ox, oy, oz = cx + f[0] * 90, cy + f[1] * 90, cz + f[2] * 90
            tx, ty, tz = cx + r[0] * a + u[0] * b, cy + r[1] * a + u[1] * b, cz + r[2] * a + u[2] * b
            dx, dy, dz = tx - ox, ty - oy, tz - oz
            l = math.sqrt(dx * dx + dy * dy + dz * dz); dx /= l; dy /= l; dz /= l
            t = 72.; hit = 0
            for _ in range(150):
                x, y, z = ox + dx * t, oy + dy * t, oz + dz * t
                d = head(R, H, A, A2, x, y, z); hit = 1
                for s in (-1, 1):
                    e = math.sqrt((x - s * 3.15) ** 2 + y * y + (z - 7.0) ** 2) - ER
                    if e < d: d = e; hit = 2
                if d < .004: break
                t += d * .7
                if t > 112: hit = 0; break
            if hit == 0: img[j, i] = .13; continue
            e = .012
            if hit == 1:
                nx = head(R, H, A, A2, x + e, y, z) - head(R, H, A, A2, x - e, y, z)
                ny = head(R, H, A, A2, x, y + e, z) - head(R, H, A, A2, x, y - e, z)
                nz = head(R, H, A, A2, x, y, z + e) - head(R, H, A, A2, x, y, z - e)
            else: nx, ny, nz = x - (3.15 if x > 0 else -3.15), y, z - 7.
            l = math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9; nx /= l; ny /= l; nz /= l
            ao = 0.
            for q in range(1, 6): ao += (q * .25 - head(R, H, A, A2, x + nx * q * .25, y + ny * q * .25, z + nz * q * .25)) / 2 ** q
            ao = max(0., 1 - 1.5 * ao)
            # key from the camera's upper left, fill, rim
            def_l = (-.55 * r[0] + .55 * u[0] + .63 * f[0], -.55 * r[1] + .55 * u[1] + .63 * f[1], -.55 * r[2] + .55 * u[2] + .63 * f[2])
            k = max(0., nx * def_l[0] + ny * def_l[1] + nz * def_l[2])
            sh = 1.; tt = .15
            for _ in range(28):
                dd = head(R, H, A, A2, x + def_l[0] * tt, y + def_l[1] * tt, z + def_l[2] * tt)
                sh = min(sh, max(0., 8 * dd / tt)); tt += max(.12, dd)
                if tt > 9 or sh < .01: break
            fl = .5 + .5 * ny; bk = max(0., nx * r[0] + ny * r[1] + nz * r[2])
            c = 1.05 * k * sh + (.22 * fl + .16 * bk) * ao + .05
            if hit == 2:
                ax = x - (3.15 if x > 0 else -3.15); q = math.sqrt(ax * ax + y * y); c *= .25 if q < .25 else .45 if q < .6 else 1.
                img[j, i] = c ** (1 / 2.2) * .92
            else:
                img[j, i, 0] = (c * .85) ** (1 / 2.2); img[j, i, 1] = (c * .72) ** (1 / 2.2); img[j, i, 2] = (c * .62) ** (1 / 2.2)
    return img
@njit(parallel=True, **FM)
def settle(R, H, A, A2, p, n, it):
    out = p.copy()
    for i in prange(len(p)):
        for _ in range(it):
            x, y, z = out[i]; d = head(R, H, A, A2, x, y, z); e = .01
            gx = (head(R, H, A, A2, x + e, y, z) - head(R, H, A, A2, x - e, y, z)) / (2 * e)
            gy = (head(R, H, A, A2, x, y + e, z) - head(R, H, A, A2, x, y - e, z)) / (2 * e)
            gz = (head(R, H, A, A2, x, y, z + e) - head(R, H, A, A2, x, y, z - e)) / (2 * e)
            l = max(.25, gx * gx + gy * gy + gz * gz); d = max(-.06, min(.06, d))
            out[i, 0] -= d * gx / l; out[i, 1] -= d * gy / l; out[i, 2] -= d * gz / l
    return out
@njit(parallel=True, **FM)
def occlude(R, H, A, A2, p, n, dirs, reach):
    out = np.empty(len(p), np.float32)
    for i in prange(len(p)):
        s = 0.; w = 0.
        for q in range(len(dirs)):
            c = dirs[q, 0] * n[i, 0] + dirs[q, 1] * n[i, 1] + dirs[q, 2] * n[i, 2]
            if c < .05: continue
            t = .12; v = 1.
            for _ in range(24):
                x, y, z = p[i, 0] + n[i, 0] * .05 + dirs[q, 0] * t, p[i, 1] + n[i, 1] * .05 + dirs[q, 1] * t, p[i, 2] + n[i, 2] * .05 + dirs[q, 2] * t
                d = head(R, H, A, A2, x, y, z)
                if d < .01: v = min(1., t / reach) ** 2; break
                t += max(.08, d * .9)
                if t > reach: break
            s += v * c; w += c
        out[i] = s / w
    return out
def sphere(n):
    i = np.arange(n) + .5; t = np.pi * (1 + 5 ** .5) * i; c = 1 - 2 * i / n; s = np.sqrt(1 - c * c)
    return np.c_[s * np.cos(t), c, s * np.sin(t)]
SH = (R, HELIX, ANTI, ANTI2)
def build_head(faces=23000, step=.085):
    """p, n, ao, triangles"""
    from skimage.measure import marching_cubes
    import fast_simplification as fs
    lo, hi = np.array([-9.6, -19.4, -10.6]), np.array([9.6, 12.2, 12.6])
    ax = [np.arange(lo[i], hi[i], step) for i in range(3)]
    f = field(*SH, *ax)
    p, t, _, _ = marching_cubes(f, 0., spacing=(step,) * 3); del f
    p = p + lo; p = settle(*SH, p.astype(np.float64), p, 3)
    # keep the front of the face dense: simplify the back harder by scaling the error there
    k = .40 + .60 * np.exp(-((p[:, 2:3] - 10) / 5.5) ** 2 - ((p[:, 1:2] + 2.5) / 9) ** 2); far = np.abs(p[:, 0]) > 6.6; k[far, 0] = np.maximum(k[far, 0], np.where((p[far, 1] > -5) & (p[far, 1] < 3), .8, 0))
    q, t = fs.simplify((p).astype(np.float32), t.astype(np.int32), target_count=faces, agg=4)
    q = settle(*SH, q.astype(np.float64), q, 3)
    n = grad(*SH, q, .012)
    c = np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]); flip = (c * n[t].mean(1)).sum(1) < 0
    if flip.mean() > .5: t = t[:, ::-1]
    keep = ~((q[t][:, :, 1] < -18.9).all(1)); t = t[keep]
    used = np.unique(t); m = np.full(len(q), -1); m[used] = np.arange(len(used)); q, n, t = q[used], n[used], m[t]
    ao = occlude(*SH, q, n, sphere(160), 5.)
    return q, n, ao, t
if __name__ == '__main__':
    import sys, cv2, time
    t = time.time(); S = 30
    views = [(0, 0), (.62, 0), (1.57, 0)] if len(sys.argv) < 2 else eval(sys.argv[1])
    c, s = (0, -2.5, 0), 30.
    if len(sys.argv) > 2: c = eval(sys.argv[2]); s = float(sys.argv[3])
    im = np.concatenate([shoot(R, HELIX, ANTI, ANTI2, a, b, 640 if len(views) < 4 else 480, 860 if len(sys.argv) < 3 else 640, s, *map(float, c)) for a, b in views], 1)
    cv2.imwrite('../out/people/clay.jpg', (np.clip(im, 0, 1)[:, :, ::-1] * 255).astype(np.uint8), [1, 92]); print(round(time.time() - t, 1), 's')
