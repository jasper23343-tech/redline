# Finishes livery.png from build/base_sides_top.png (compose.py): paints the front and rear views and places
# the real logos (overlays.py).   python -I finish.py
import os, sys
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
BUILD = os.path.join(HERE, 'build')
T = os.path.join(HERE, '..', 'templates', 'gtr')

BLUE = (12, 44, 150); RED = (214, 12, 26); WHITE = (244, 244, 242); BLACK = (16, 16, 18)


def row_profile(atlas, region_y0, cols, rows=1024):
    """Colour per side-view row, the median over a few columns near the nose or tail."""
    strip = atlas[region_y0:region_y0 + rows, cols[0]:cols[1]]
    return np.median(strip, axis=1)


def paint_front_rear(atlas, mask):
    # paint extents per side view row band
    def edge(y0, side):
        m = mask[y0:y0 + 1024] > 200
        cols = np.nonzero(m.any(0))[0]
        return cols.min(), cols.max()
    rmin, rmax = edge(0, 'right'); lmin, lmax = edge(1024, 'left')
    d0, d1 = 40, 110
    prof = {
        'right_nose': row_profile(atlas, 0, (rmax - d1, rmax - d0)),
        'right_tail': row_profile(atlas, 0, (rmin + d0, rmin + d1)),
        'left_nose': row_profile(atlas, 1024, (lmin + d0, lmin + d1)),
        'left_tail': row_profile(atlas, 1024, (lmax - d1, lmax - d0)),
    }
    def column_fill(prof_side, n=512):
        p = prof_side[::2][:n]  # side rows are twice as dense as front/rear rows
        return p

    # FRONT (x 0..2048, y 3584..4096): car's right at image left
    F = np.zeros((512, 2048, 3), np.float32); F[:] = BLUE
    pr = column_fill(prof['right_nose']); pl = column_fill(prof['left_nose'])
    xs = np.arange(2048)
    # outer bumper corners take the side colours row by row; centre stays blue
    wR = np.clip((520 - xs) / 200.0, 0, 1)[None, :, None]
    wL = np.clip((xs - 1528) / 200.0, 0, 1)[None, :, None]
    F = F * (1 - wR) + pr[:, None, :] * wR
    F = F * (1 - wL) + pl[:, None, :] * wL
    atlas[3584:4096, 0:2048] = F

    # REAR (x 2048..4096): car's right at image right
    R = np.zeros((512, 2048, 3), np.float32); R[:] = BLUE
    pr = column_fill(prof['right_tail']); pl = column_fill(prof['left_tail'])
    wL = np.clip((520 - xs) / 200.0, 0, 1)[None, :, None]
    wR = np.clip((xs - 1528) / 200.0, 0, 1)[None, :, None]
    R = R * (1 - wL) + pl[:, None, :] * wL
    R = R * (1 - wR) + pr[:, None, :] * wR
    atlas[3584:4096, 2048:4096] = R
    project_top(atlas, mask)
    return atlas


L, HY, HX = 2.3, 1.3, 1.15


def project_top(atlas, mask):
    """Front/rear rows at bonnet and boot-lid height take the top view's colour at the same x and the z
    where the bonnet (or deck) reaches that height, so vents and lips facing forward/back match the top."""
    m = mask[1024:2048] > 200
    top = np.array([np.argmax(m[:, c]) if m[:, c].any() else 1024 for c in range(4096)])
    height = (1 - top / 1024.0) * HY
    zc = (np.arange(4096) / 4096.0) * 2 * L - L          # left view column -> z
    cols = np.nonzero(m.any(0))[0]; c0, c1 = cols.min(), cols.max()
    xs = np.arange(2048)
    xlat = HX - xs / 2048.0 * 2 * HX                       # front view column -> x (car's right at left)
    xlat_r = xs / 2048.0 * 2 * HX - HX                     # rear view column -> x
    for name, rng, rx0, xl in [('front', range(c0, c0 + 1250), 0, xlat), ('rear', range(c1, c1 - 650, -1), 2048, xlat_r)]:
        hh = np.maximum.accumulate(height[list(rng)]); zz = zc[list(rng)]
        hmin, hmax = hh[0] + 0.02, hh[-1]
        for r in range(512):
            y = (1 - r / 512.0) * HY
            if y < hmin:
                continue
            i = min(np.searchsorted(hh, y), len(hh) - 1)
            z = zz[i]
            if name == 'rear' and z > 1.88:   # the top view shows the wing there, not the deck
                continue
            u = (L - z) / (2 * L) * 4096
            v = (xl + HX) / (2 * HX) * 1536 + 2048
            row = cv2.remap(atlas, np.full((1, 2048), u, np.float32), v.astype(np.float32)[None], cv2.INTER_LINEAR)[0]
            w = np.clip((y - hmin) / 0.03, 0, 1)
            atlas[3584 + r, rx0:rx0 + 2048] = atlas[3584 + r, rx0:rx0 + 2048] * (1 - w) + row * w


if __name__ == '__main__':
    base = cv2.imread(os.path.join(BUILD, 'base_sides_top.png'))[..., ::-1].astype(np.float32)
    mask = cv2.imread(os.path.join(T, 'mask.png'), 0)
    import overlays
    atlas = overlays.apply(base)
    atlas = paint_front_rear(atlas, mask)
    cv2.imwrite(os.path.join(HERE, 'livery.png'), atlas[..., ::-1].clip(0, 255).astype(np.uint8))
    print('wrote livery.png')
