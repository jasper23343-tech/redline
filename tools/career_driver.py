"""The driver of the career menus: head, hair, suit in six poses, hands, boots, helmet and cap. All original geometry.
Run from the redline root with Python 3.11 (numpy, scipy, numba, opencv, scikit-image, fast_simplification):
python tools/career_driver.py
Writes public/career/driver.glb and driver-skin.webp, driver-detail.webp, driver-strands.webp. Shapes are distance
fields turned into meshes; faces, colours and prints are applied in src/career/hub/figure.ts."""
import json, math, os, struct
import cv2, numpy as np
import fast_simplification as fs
from numba import njit, prange
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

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

@njit(parallel=True, **FM)
def cast(R, H, A, A2, th, ys):
    out = np.empty((len(ys), len(th), 3), np.float32)
    for j in prange(len(ys)):
        for i in range(len(th)):
            s, c, r = math.sin(th[i]), math.cos(th[i]), 16.
            for _ in range(60):
                d = head(R, H, A, A2, s * r, ys[j], c * r - 1.)
                if d < .01 or r < .3: break
                r -= max(.01, d * .6)
            out[j, i, 0] = s * r; out[j, i, 1] = ys[j]; out[j, i, 2] = c * r - 1.
    return out
def save(name, rgb, q=88):
    # sharp is not here, so OpenCV writes the webp
    cv2.imwrite(name, np.clip(rgb[:, :, ::-1] * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
def noise(h, w, cells, seed, wrap=True):
    r = np.random.default_rng(seed); g = r.random((cells, cells)).astype(np.float32); g = np.pad(g, 2, mode='wrap')
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); return cv2.remap(g, x / w * cells + 1.5, y / h * cells + 1.5, cv2.INTER_CUBIC)
def skin(path):
    W, H = 1024, 1024; u = (np.arange(W) + .5) / W * 2 - 1
    # inverse of u = 1.5a - .5a^3, a = angle / pi
    a = np.interp(u, 1.5 * np.linspace(-1, 1, 4001) - .5 * np.linspace(-1, 1, 4001) ** 3, np.linspace(-1, 1, 4001)); y = 12 - (np.arange(H) + .5) / H * 31.2
    P = cast(*SH, a * np.pi, y); x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; f = P.reshape(-1, 3).astype(float)
    b = lambda cx, cy, rx, ry: np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2) * (z > 1)
    mott = noise(H, W, 40, 1) * .5 + noise(H, W, 90, 2) * .3 + noise(H, W, 220, 3) * .2
    eye = np.sqrt(((x - 3.15) / 1.55) ** 2 + (y / .75) ** 2)
    blood = .30 + .26 * b(4.6, -3.2, 2.0, 1.7) + .38 * b(0, -3.9, 1.7, 1.1) + .12 * b(0, -10, 2, 1.2) + .4 * ss(6.75, 7.4, x) * (y < 3) * (y > -6) + .22 * ss(1.5, .95, eye) * (z > 4) + .10 * b(0, 1, 1.2, 1.6) - .10 * b(0, 5, 5, 2.4) + (mott - .5) * .38
    t = np.minimum(1, x / 2.5); g = np.maximum(0, 1 - t ** 2.4); line = -7.18 - .10 * np.exp(-(x / .8) ** 2) + .36 * t * t
    top = line + (.15 + .62 * g) + .10 * np.exp(-((x - .62) / .45) ** 2) - .10 * np.exp(-(x / .3) ** 2); low = line - .06 - 1.0 * np.sqrt(np.maximum(0, 1 - t * t)) ** 1.1
    lips = ss(-.10, .10, top - y) * ss(-.12, .14, y - low) * ss(2.62, 2.35, x) * (z > 5)
    crack = np.exp(-(np.abs(y - line) / .07) ** 2) * ss(2.75, 2.4, x) * (z > 5)
    beard = beard_mask(f).reshape(H, W) * (.85 + .3 * noise(H, W, 60, 5)); hl = hairline(f).reshape(H, W); scalp = ss(-.35, .55, hl + (noise(H, W, 120, 6) - .5) * .8)
    r = np.random.default_rng(4); fine = np.full((H, W), .5)
    for k, amp in ((4.2, .10), (5.2, .12), (6.1, .08)): fine -= amp * np.exp(-((y - k - .12 * np.sin(x * 1.1 + k)) / .07) ** 2) * ss(5, 2.5, x) * (z > 4)
    for k in range(4): fine -= .12 * np.exp(-((y - .15 + .28 * (k - 1.6) - (x - 5) * (.5 - k * .32)) / .05) ** 2) * ss(4.9, 5.2, x) * ss(6.3, 5.6, x) * (z > 3)
    fine += lips * .16 * np.sin(x * 34 + np.sin(y * 9) * .8) + (noise(H, W, 300, 8) - .5) * .12
    dark = .12 * np.exp(-((x - 2.75) / 1.25) ** 2 - ((y + 1.25) / .42) ** 2) * (z > 4) + .12 * np.exp(-((x - 3.1) / 1.6) ** 2 - ((y - 1.0) / .35) ** 2) * (z > 4) + .6 * crack
    # nostrils, moles
    dark += .7 * np.exp(-((x - .66) / .36) ** 2 - ((y + 4.75) / .22) ** 2) * (z > 8)
    X = P[..., 0]
    for mx, my, s in ((-3.6, -5.1, .10), (4.9, -7.9, .08), (2.1, -9.6, .07), (-5.3, 1.1, .07), (1.4, -13.8, .11)): dark += .6 * np.exp(-((X - mx) ** 2 + (y - my) ** 2) / s ** 2) * (z > 0)
    save(path, np.concatenate([np.stack([blood, lips, beard], -1), np.stack([scalp, fine, dark], -1)], 1), 90)
def pores(path):
    n = 512; r = np.random.default_rng(3); k = 5200; q = r.random((k, 2)) * n
    tree = cKDTree(q, boxsize=n); g = np.stack(np.mgrid[0:n, 0:n], -1).reshape(-1, 2).astype(float); d, i = tree.query(g, 2)
    pit = np.exp(-(d[:, 0] / 1.7) ** 2) * (.4 + .6 * r.random(k))[i[:, 0]]; cell = np.clip((d[:, 1] - d[:, 0]) / 3.5, 0, 1)
    h = (.62 - .5 * pit + .26 * (cell - .5)).reshape(n, n) + (noise(n, n, 60, 2) - .5) * .25
    # hairs for stubble, in green; fabric weave in blue
    s = np.zeros((n * 2, n * 2), np.float32)
    for x, y in r.random((2600, 2)) * n * 2:
        a = r.normal(0, .5) + 1.57; l = 9 + 10 * r.random()
        for ox in (-2 * n, 0, 2 * n):
            for oy in (-2 * n, 0, 2 * n): cv2.line(s, (int((x + ox) * 16), int((y + oy) * 16)), (int((x + ox + l * np.cos(a)) * 16), int((y + oy + l * np.sin(a)) * 16)), .75 + .25 * r.random(), 2, cv2.LINE_AA, 4)
    s = cv2.resize(s, (n, n), interpolation=cv2.INTER_AREA)
    y, x = np.mgrid[0:n, 0:n] / n * 2 * np.pi; tw = np.sin(x * 64 + y * 64) * .5 + np.sin(x * 64 - y * 64) * .28; weave = .5 + .3 * tw + (noise(n, n, 200, 9) - .5) * .4
    save(path, np.stack([h, s, weave], -1), 90)
def strands(path):
    r = np.random.default_rng(5); W, H, S = 256, 512, 3; tiles = []
    for tile, (num, wid, short, gap) in enumerate([(62, 4.6, .34, .25), (44, 4.2, .42, .55), (26, 4.0, .5, .8), (7, 15., .4, 0)]):
        a = np.zeros((H * S, W * S), np.float32); g = np.full_like(a, .5); order = np.linspace(0, 1, num)
        locks = np.sort(r.random(5))
        for i in range(num):
            x0 = .06 + .88 * (i + r.random()) / num
            if gap: x0 = x0 + (locks[np.argmin(abs(locks - x0))] - x0) * .45 * gap
            if tile == 3: x0 = .12 + .76 * (i + .5) / num
            end = 1 - short * r.random() ** (.7 if tile < 3 else 1.5); x1 = x0 + (.5 - x0) * .22 + r.normal() * (.05 if tile < 3 else .03); bow = r.normal() * .03
            t = np.linspace(0, end, 26); xs = x0 + (x1 - x0) * t ** 1.3 + bow * np.sin(t * 3.1) * (1 if tile < 3 else .4); shade_ = np.clip(.5 + r.normal() * .22, 0, 1)
            for j in range(25):
                th = wid * S * .5 * (1 - (t[j] / end) ** (3 if tile < 3 else 1.6) * .85); p0, p1 = [(int(xs[q] * W * S * 16), int((1 - t[q]) * (H * S - 1) * 16)) for q in (j, j + 1)]
                cv2.line(a, p0, p1, 1., max(1, int(round(th))), cv2.LINE_AA, 4); cv2.line(g, p0, p1, float(shade_), max(1, int(round(th))), cv2.LINE_AA, 4)
        a, g = [cv2.resize(v, (W, H), interpolation=cv2.INTER_AREA) for v in (a, g)]
        edge = np.minimum(1, np.minimum(np.arange(W), np.arange(W)[::-1]) / 6)[None]; tiles.append(np.stack([a * edge, g, np.zeros_like(a)], -1))
    save(path, np.concatenate(tiles, 1), 92)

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
def build(names, clothes):
    out = {}
    for name in names:
        z = clothes[name]; J = np.array(POSES[name]); p, t, l, n = finish(J, z['p'], z['t'], z['limb'], 32000); keep = np.ones(len(t), bool); c = p[t].mean(1); vote = np.sort(l[t], 1)[:, 1]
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
def seam(p, n, t, u):
    """copy the vertices that cross the seam at the back"""
    t = t.copy(); w = u[t]; bad = np.where(w.max(1) - w.min(1) > .5)[0]; ex = {}
    for i in bad:
        for j in range(3):
            o = t[i, j]
            if u[o] < .5: t[i, j] = ex.setdefault(o, len(p) + len(ex))
    o = np.array(list(ex), int); return np.r_[p, p[o]], np.r_[n, n[o]], t, np.r_[u, u[o] + 1]
def helmet_and_cap():
    out = {}; p, n, t = gear(0, 15000); u = np.arctan2(p[:, 0], p[:, 2]) / 2 / np.pi + .5; p, n, t, u = seam(p, n, t, u); v = (15.8 - p[:, 1]) / 27.
    inside = (np.array([dome(*q) for q in p]) < -.18) | (p[:, 1] < -10.3); 
    out['Shell'] = dict(p=p, n=n, t=t, uv=np.c_[u * .8, v], c=np.c_[np.where(inside, .25, 1), inside, np.zeros((len(p), 2))])
    p, n, t = gear(1, 2600); u = np.arctan2(p[:, 0], p[:, 2]) / 2 / np.pi + .5; out['Visor'] = dict(p=p, n=n, t=t, uv=np.c_[u, (p[:, 1] + 5) / 12], c=np.tile([1., 0, 0, 0], (len(p), 1)))
    p, n, t = gear(2, 8000); b = (np.abs(p[:, 1] - brimh(p[:, 0], p[:, 2])) < .3) & (p[:, 2] > 4) & (np.array([ell(q[0], q[1] - 3.6, q[2] + .5, 8.75, 9.35, 10.75) for q in p]) > -.35)
    out['Cap'] = dict(p=p, n=n, t=t, uv=np.c_[.5 + p[:, 0] / 24, np.clip(1 - (p[:, 1] - 2) / 12, 0, 1)], c=np.c_[np.where((n[:, 1] < -.3) | (p[:, 1] < 3.0 + .2 * p[:, 2] + .02), .4, 1), b, np.clip(p[:, 2] / 10, 0, 1), np.zeros(len(p))]); return out

class Glb:
    """just enough glTF for quantised meshes and loose arrays"""
    def __init__(s): s.b = bytearray(); s.j = dict(asset=dict(version='2.0', generator='tools/career_driver.py'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], extras={})
    def add(s, a, kind, norm=False, target=None):
        a = np.ascontiguousarray(a)
        while len(s.b) % 4: s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=a.nbytes)
        if target: v['target'] = target
        if target == 34962: v['byteStride'] = a.strides[0]
        s.b += a.tobytes(); s.j['bufferViews'].append(v)
        c = {'int8': 5120, 'uint8': 5121, 'int16': 5122, 'uint16': 5123, 'uint32': 5125, 'float32': 5126}[a.dtype.name]
        o = dict(bufferView=len(s.j['bufferViews']) - 1, componentType=c, count=len(a), type=kind)
        if norm: o['normalized'] = True
        if kind == 'VEC3' and target: o['min'], o['max'] = a[:, :3].min(0).tolist(), a[:, :3].max(0).tolist()
        s.j['accessors'].append(o); return len(s.j['accessors']) - 1
    def mesh(s, name, p, n, t, extra={}, unit=1000., scale=.01):
        """unit: integer steps per model unit, scale: model units to metres"""
        pad = lambda a, d: np.c_[a, np.zeros(len(a), a.dtype)].astype(d)
        at = dict(POSITION=s.add(pad(np.round(p * unit), np.int16), 'VEC3', target=34962), NORMAL=s.add(pad(np.round(n * 127), np.int8), 'VEC3', True, 34962))
        for k, v in extra.items(): at[k] = s.add(v, {1: 'SCALAR', 2: 'VEC2', 4: 'VEC4'}[v.shape[1]], True, 34962)
        i = s.add(t.astype(np.uint16 if len(p) < 65535 else np.uint32).reshape(-1), 'SCALAR', target=34963)
        s.j['meshes'].append(dict(name=name, primitives=[dict(attributes=at, indices=i)])); s.j['nodes'].append(dict(name=name, mesh=len(s.j['meshes']) - 1, scale=[scale / unit] * 3)); s.j['scenes'][0]['nodes'].append(len(s.j['nodes']) - 1)
    def cards(s, group, name, v):
        P, G, W, S, T = (v[k] for k in 'PGWST'); n, k = P.shape[:2]; seed = np.random.default_rng(1).integers(0, 255, n)
        e = dict(n=n, k=k, p=s.add(np.round(P.reshape(-1, 3) * 1000).astype(np.int16), 'VEC3'), g=s.add(np.c_[np.round(np.nan_to_num(G).reshape(-1, 3) * 127), np.round(np.nan_to_num(S).reshape(-1) * 127)].astype(np.int8), 'VEC4'),
                 w=s.add(np.c_[np.clip(np.round(W.reshape(-1) * 120), 0, 255), np.repeat(T, k), np.repeat(seed, k), np.zeros(n * k)].astype(np.uint8), 'VEC4'))
        s.j['extras'].setdefault(group, {})[name] = e
    def write(s, path):
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'] = [dict(byteLength=len(s.b))]
        if not s.j['materials']: del s.j['materials']
        j = json.dumps(s.j, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546c67, 2, 28 + len(j) + len(s.b)) + struct.pack('<II', len(j), 0x4e4f534a) + j + struct.pack('<II', len(s.b), 0x4e4942) + s.b)
        print(path, os.path.getsize(path))

def main(folder='public/career/'):
    g = Glb(); p, n, ao, t = build_head(); g.mesh('Head', p, n, t, dict(_AO=np.repeat(np.round(ao[:, None] * 255), 4, 1).astype(np.uint8)))
    for group, sets in (('hair', styles(p, n, t)), ('beard', beards(p, n, t)), ('face', face_hair())):
        for name, v in sets.items(): g.cards(group, name, v)
    clothes = {}
    for name, J in POSES.items(): q, u, limb, _, _ = cloth(np.array(J)); clothes[name] = dict(p=q, t=u, limb=limb)
    for name, m in build(list(POSES), clothes).items(): m = packed(m); g.mesh(name, m['p'], m['n'], m['t'], m['x'], 10000., 1.)
    for name, m in helmet_and_cap().items(): m = packed(m); g.mesh(name, m['p'], m['n'], m['t'], m['x'])
    g.write(folder + 'driver.glb'); skin(folder + 'driver-skin.webp'); pores(folder + 'driver-detail.webp'); strands(folder + 'driver-strands.webp')
if __name__ == '__main__': main()
