# Landmark pairs for warp.py: ((atlas x, atlas y), (sheet x, sheet y)), full-atlas and full-sheet pixels.
def aff(view):
    # base affine from wheel hubs (x) and hub height / roof top (y)
    if view == 'left':
        kx = (3171 - 883) / (856 - 306); ky = (1771 - 1024) / (800 - 605)
        f = lambda sx, sy: (883 + (sx - 306) * kx, 1771 + (sy - 800) * ky)
        pts = [(306, 800), (856, 799), (306, 640), (856, 640), (150, 760), (1030, 760), (580, 860)]
    else:
        kx = (3213 - 925) / (896 - 343); ky = (747 - 0) / (1136 - 941)
        f = lambda sx, sy: (925 + (sx - 343) * kx, 747 + (sy - 1136) * ky)
        pts = [(343, 1136), (896, 1136), (343, 980), (896, 980), (160, 1100), (1060, 1100), (600, 1195)]
    return [(f(*p), p) for p in pts]

LM = {'reg': 0.0, 'left': aff('left'), 'right': aff('right')}

# top view: atlas top-region coords (+2048 for full) <-> sheet; sheet top view has the nose at left, car's right at top
_top = [
    ((349, 767), (1000, 334)), ((667, 767), (928, 334)), ((1245, 767), (782, 334)), ((2209, 767), (549, 334)),
    ((2373, 767), (507, 334)), ((2809, 767), (387, 334)),
    ((2118, 364), (572, 449)), ((2264, 364), (530, 449)), ((2118, 1170), (572, 219)), ((2264, 1170), (530, 219)), ((4061, 767), (102, 334)),
    ((925, 28), (862, 541)), ((925, 1507), (862, 125)), ((3213, 15), (277, 537)), ((3213, 1522), (277, 129)),
    ((2000, 35), (577, 540)), ((2000, 1500), (577, 127)),
    ((956, 388), (855, 438)), ((956, 1147), (855, 234)), ((2520, 252), (448, 480)), ((2520, 1284), (448, 186)),
    ((3900, 166), (104, 440)), ((3900, 1369), (104, 226)), ((400, 85), (988, 520)), ((400, 1450), (988, 146)),
]
LM['top'] = [((a[0], a[1] + 2048), b) for a, b in _top]


def _roofline():
    # extra pairs along the roof: the game body's roofline (template mask) <- the sheet's roofline
    import os, cv2, numpy as np
    here = os.path.dirname(os.path.abspath(__file__))
    m = cv2.imread(os.path.join(here, '..', 'templates', 'gtr', 'mask.png'), 0)
    s = cv2.imread(os.path.join(here, 'refs', 'kcmg_GTR_GT3Evisu18_D4f.jpg')).astype(int).sum(2) < 700
    out = {'left': [], 'right': []}
    for view, y0, sy0, sy1, xs, f in [
        ('left', 1024, 585, 700, [560, 590, 720, 750, 780, 820, 860, 900, 930],
         lambda sx: 883 + (sx - 306) * (3171 - 883) / (856 - 306)),
        ('right', 0, 925, 1040, [390, 420, 450, 480, 510, 690, 720],
         lambda sx: 925 + (sx - 343) * (3213 - 925) / (896 - 343)),
    ]:
        for sx in xs:
            ax = int(round(f(sx)))
            col = np.nonzero(m[y0:y0 + 1024, ax] > 200)[0]
            scol = np.nonzero(s[sy0:sy1, sx])[0]
            if len(col) == 0 or len(scol) == 0 or col[0] < 6:
                continue
            out[view].append(((ax, y0 + col[0]), (sx, sy0 + scol[0])))
    return out


_r = _roofline()
LM['left'] += _r['left']; LM['right'] += _r['right']
