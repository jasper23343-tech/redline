# Builds livery.png for the KCMG #18 EVISU GT-R (FIA GT World Cup, Macau 2018).
# 1. The team's official livery sheet (refs/kcmg_GTR_GT3Evisu18_D4f.jpg) is cleaned into flat paint colours
#    (palette labels), warped onto the left/right/top views with warp.py's thin-plate splines and upscaled
#    label by label, so edges stay crisp at 4096 px.
# 2. Front and rear views are painted from the photos (refs/kcmg_GTR182.jpeg, refs/dsc_livery_1.jpg).
# 3. Real logos (logos/) are placed over the result (overlays.py).
#   python -I compose.py
import os, sys
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from warp import warp_view, REGION
from landmarks import LM

BUILD = os.path.join(HERE, 'build')
os.makedirs(BUILD, exist_ok=True)

# paint palette (sRGB). Each label lists the sheet colours that belong to it.
PAL = [
    ('blue',   (10, 38, 142),  [(3, 40, 98), (7, 83, 145), (12, 44, 150), (20, 60, 170), (5, 30, 80), (30, 90, 170), (40, 70, 130), (20, 140, 215), (40, 150, 220), (60, 120, 190)]),
    ('red',    (214, 12, 26),  [(224, 8, 21), (188, 9, 19), (214, 12, 26), (240, 40, 40), (217, 60, 50)]),
    ('dkred',  (150, 14, 20),  [(132, 14, 17), (150, 20, 25), (110, 10, 12)]),
    ('white',  (244, 244, 242), [(235, 229, 232), (250, 250, 250), (225, 225, 228)]),
    ('black',  (16, 16, 18),   [(2, 2, 2), (28, 25, 28), (40, 40, 45)]),
    ('grey',   (178, 176, 180), [(193, 183, 188), (170, 170, 175), (160, 160, 165)]),
    ('glass',  (90, 100, 120), [(120, 138, 159), (79, 93, 114), (51, 55, 64), (100, 115, 135), (150, 160, 175)]),
    ('yellow', (246, 200, 30), [(244, 202, 38), (250, 215, 60), (230, 190, 30)]),
]
NAMES = [p[0] for p in PAL]

# sheet px polygons of the headlight units (side views and both top-view lamps)
HEADLIGHTS = [
    [(136, 746), (160, 733), (200, 720), (250, 709), (280, 709), (272, 726), (240, 740), (212, 752), (200, 768), (150, 766), (136, 758)],
    [(932, 1062), (940, 1050), (985, 1057), (1032, 1072), (1050, 1086), (1046, 1102), (1010, 1100), (975, 1090), (948, 1082)],
    [(166, 164), (292, 164), (292, 221), (166, 221)],
    [(166, 447), (292, 447), (292, 503), (166, 503)],
]
COL = np.array([p[1] for p in PAL], np.float32)


def lab(rgb):
    a = np.asarray(rgb, np.uint8).reshape(-1, 1, 3)
    return cv2.cvtColor(a, cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)


def sheet_labels(sheet_bgr):
    img = cv2.bilateralFilter(sheet_bgr, 5, 30, 3)
    L = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    protos, owner = [], []
    for i, (_, _, ps) in enumerate(PAL):
        for p in ps:
            protos.append(p); owner.append(i)
    P = lab(protos); owner = np.array(owner)
    d = ((L[:, :, None, :] - P[None, None]) ** 2).sum(-1)
    lab_ = owner[d.argmin(-1)].astype(np.uint8)
    # background: pure white connected to the image border, filled with the nearest car colour
    bg = (sheet_bgr.astype(int).sum(2) > 738).astype(np.uint8)
    h, w = bg.shape
    ff = np.zeros((h + 2, w + 2), np.uint8)
    seeds = [(0, 0), (w - 1, h - 1), (0, h - 1), (w - 1, 0), (5, 570), (1190, 570), (5, 895), (1190, 895), (1120, 300), (60, 300)]
    flood = bg.copy()
    for sx, sy in seeds:
        if flood[sy, sx] == 1:
            cv2.floodFill(flood, ff, (sx, sy), 2)
    back = flood == 2
    # also treat the drop shadow under the side views as background
    _, idx = cv2.distanceTransformWithLabels((~back).astype(np.uint8) * 255 ^ 255, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    car = ~back
    ys, xs = np.nonzero(car)
    lut = np.zeros(idx.max() + 1, np.int64)
    lut[idx[car]] = np.arange(len(ys))  # each car pixel carries its own label
    near = lut[idx]
    lab2 = lab_.copy()
    lab2[back] = lab_[ys[near[back]], xs[near[back]]]
    # within each view, background above/below the car takes the colour of the column's top/bottom car pixel
    for y0, y1 in [(585, 895), (905, 1235), (85, 575)]:
        c = car[y0:y1]
        for x in range(w):
            cy = np.nonzero(c[:, x])[0]
            if len(cy) == 0:
                continue
            t, b = cy[0], cy[-1]
            lab2[y0:y0 + t, x] = lab_[y0 + min(t + 2, b), x]
            lab2[y0 + b + 1:y1, x] = lab_[y0 + max(b - 2, t), x]
    # mode filter to remove single-pixel speckle from JPEG edges
    k = len(PAL)
    votes = np.stack([cv2.boxFilter((lab2 == i).astype(np.float32), -1, (3, 3)) for i in range(k)], 0)
    keep = votes.max(0) < 0.45
    lab3 = votes.argmax(0).astype(np.uint8)
    lab3[keep] = lab2[keep]
    # headlights (and the black light graphics under them) sit where the game body has paint: make them blue
    blue = NAMES.index('blue'); glass = NAMES.index('glass')
    for poly in HEADLIGHTS:
        cv2.fillPoly(lab3, [np.array(poly, np.int32)], blue)
    # glass in the sheet is replaced by the nearest paint colour (the game draws its own glass)
    g = lab3 == glass
    _, idx = cv2.distanceTransformWithLabels((~g).astype(np.uint8) * 255 ^ 255, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(~g)
    lut = np.zeros(idx.max() + 1, np.int64); lut[idx[~g]] = np.arange(len(ys))
    near = lut[idx]
    lab3[g] = lab3[ys[near[g]], xs[near[g]]]
    return lab3, back


def upscale_view(labels, view, sigma=0.7, sharp=6.0):
    mx, my = warp_view(view, None)
    np.save(os.path.join(BUILD, f'map_{view}.npy'), np.stack([mx, my]))
    k = len(PAL)
    acc = None; tot = None
    for i in range(k):
        m = cv2.GaussianBlur((labels == i).astype(np.float32), (0, 0), sigma)
        w = cv2.remap(m, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        w = np.clip(w, 0, 1) ** sharp
        if acc is None:
            acc = np.zeros(w.shape + (3,), np.float32); tot = np.zeros(w.shape, np.float32); best = np.zeros(w.shape, np.float32); arg = np.zeros(w.shape, np.uint8)
        acc += w[..., None] * COL[i][None, None]; tot += w
        upd = w > best; best[upd] = w[upd]; arg[upd] = i
    rgb = acc / np.maximum(tot, 1e-6)[..., None]
    return rgb, arg


if __name__ == '__main__':
    sheet = cv2.imread(os.path.join(HERE, 'refs', 'kcmg_GTR_GT3Evisu18_D4f.jpg'))
    labels, back = sheet_labels(sheet)
    vis = COL[labels][..., ::-1].astype(np.uint8)
    cv2.imwrite(os.path.join(BUILD, 'sheet_labels.png'), vis)
    atlas = np.full((4096, 4096, 3), 128, np.float32)
    argmaps = {}
    for v in ['right', 'left', 'top']:
        rgb, arg = upscale_view(labels, v)
        x0, y0, w, h = REGION[v]
        atlas[y0:y0 + h, x0:x0 + w] = rgb
        argmaps[v] = arg
        np.save(os.path.join(BUILD, f'arg_{v}.npy'), arg)
        print('view', v)
    cv2.imwrite(os.path.join(BUILD, 'base_sides_top.png'), atlas[..., ::-1].clip(0, 255).astype(np.uint8))
