from hair import *
import cv2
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
if __name__ == '__main__':
    import os, sys; o = sys.argv[1] if len(sys.argv) > 1 else '../../../public/career/'
    skin(o + 'driver-skin.webp'); pores(o + 'driver-detail.webp'); strands(o + 'driver-strands.webp')
    ims = [cv2.imread(o + f) for f in ('driver-skin.webp', 'driver-detail.webp', 'driver-strands.webp')]
    cv2.imwrite('../out/people/maps.jpg', np.vstack([cv2.resize(ims[0], (1400, 700)), np.hstack([cv2.resize(ims[1], (500, 500)), cv2.resize(ims[2], (900, 500))])])); print([os.path.getsize(o + f) for f in ('driver-skin.webp', 'driver-detail.webp', 'driver-strands.webp')])
