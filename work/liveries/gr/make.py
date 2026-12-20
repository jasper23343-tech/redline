# gr: Rookie Racing #32 ENEOS X PRIME GR GT3 (Super GT, Motegi, Nov 2026).
# Sides: the left-profile photo (refs/cw_012.jpg) is warped onto the atlas (warp.py), its sponsor text erased,
# and the paint quantised to flat livery colours; the right side is its mirror image. Top, front and rear are
# drawn here from the front/rear photos. Logos are real vector marks (logos/) or set in system fonts.
#   python -I warp.py left && python -I make.py
import os, sys, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, 'build'); os.makedirs(os.path.join(BUILD, 'logos'), exist_ok=True)
T = os.path.join(HERE, '..', 'templates', 'gr')
FONTS = 'C:/Windows/Fonts/'
L, HY, HX = 2.3, 1.3, 1.15

ORANGE = (236, 66, 0); RED = (212, 4, 4); DKRED = (150, 8, 10); GOLD = (150, 116, 30)
BLACK = (12, 12, 13); WHITE = (246, 246, 244); YELLOW = (250, 214, 26); NAVY = (20, 40, 110)
PAL = {'orange': ORANGE, 'red': RED, 'black': BLACK, 'white': WHITE, 'gold': GOLD, 'yellow': YELLOW}
PROTO = {'orange': [(235, 75, 15), (255, 115, 40), (200, 55, 15), (255, 150, 90), (225, 95, 50)],
         'red': [(200, 25, 25), (160, 20, 20), (225, 45, 35)],
         'black': [(18, 18, 22), (45, 45, 50), (70, 72, 80), (30, 30, 40)],
         'white': [(240, 240, 240), (205, 205, 215), (180, 180, 190)],
         'gold': [(150, 120, 35), (110, 90, 30), (185, 150, 45), (130, 100, 40)],
         'yellow': [(250, 220, 40), (235, 200, 60)]}
NAMES = list(PAL)


# ---------------------------------------------------------------- colour quantising
def to_lab(rgb):
    return cv2.cvtColor(np.uint8([[rgb[::-1]]]), cv2.COLOR_BGR2LAB)[0, 0].astype(float)


def quantise(bgr, mode_k=5):
    f = cv2.bilateralFilter(bgr, 9, 40, 7)
    protos, lab = [], []
    for i, n in enumerate(NAMES):
        for c in PROTO[n]:
            protos.append(to_lab(c)); lab.append(i)
    protos = np.array(protos); lab = np.array(lab)
    X = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
    X[:, 0] *= 0.5; pp = protos.astype(np.float32).copy(); pp[:, 0] *= 0.5
    arg = np.empty(len(X), np.uint8)
    for s in range(0, len(X), 1 << 20):
        d = ((X[s:s + (1 << 20), None] - pp[None]) ** 2).sum(2)
        arg[s:s + (1 << 20)] = lab[d.argmin(1)]
    arg = arg.reshape(bgr.shape[:2])
    return mode(arg, mode_k)


def mode(arg, k):
    votes = np.stack([cv2.blur((arg == i).astype(np.float32), (k, k)) for i in range(len(NAMES))])
    return votes.argmax(0).astype(np.uint8)


def flat(arg):
    return np.array([PAL[n] for n in NAMES], np.float32)[arg]


def nearest_label(rgb):
    P = np.array([PAL[n] for n in NAMES], np.float32)
    d = ((rgb[..., None, :] - P) ** 2).sum(-1)
    return d.argmin(-1).astype(np.uint8)


# ---------------------------------------------------------------- logo sources
def svg(name, width=3000):
    out = os.path.join(BUILD, 'logos', f'{name}_{width}.png')
    if not os.path.exists(out):
        subprocess.run(['node', os.path.join(HERE, 'raster.mjs'), os.path.join(HERE, 'logos', name + '.svg'), out, str(width)], check=True)
    im = np.array(Image.open(out).convert('RGBA')).astype(np.float32) / 255.0
    return crop(im)


def crop(im, pad=2):
    a = im[..., 3] > 0.02
    ys, xs = np.nonzero(a)
    return im[max(0, ys.min() - pad):ys.max() + pad + 1, max(0, xs.min() - pad):xs.max() + pad + 1]


def recolour(im, rgb, where=None):
    out = im.copy()
    sel = np.ones(im.shape[:2], bool) if where is None else where
    out[sel, :3] = np.array(rgb, np.float32) / 255.0
    return out


def text(s, font, size, rgb, stroke=0, track=0, variation=None, italic=0.0):
    f = ImageFont.truetype(FONTS + font, size)
    if variation:
        f.set_variation_by_name(variation)
    w = int(f.getlength(s) + track * len(s) + size * 2); h = int(size * 2)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    x = size // 2
    for ch in s:
        d.text((x, size // 4), ch, font=f, fill=tuple(rgb) + (255,), stroke_width=stroke, stroke_fill=tuple(rgb) + (255,))
        x += f.getlength(ch) + track
    a = np.array(im).astype(np.float32) / 255.0
    if italic:
        H = a.shape[0]
        M = np.float32([[1, -italic, italic * H], [0, 1, 0]])
        a = cv2.warpAffine(a, M, (a.shape[1] + int(italic * H), H), flags=cv2.INTER_CUBIC)
    return crop(a)


def eneos(rgb=WHITE):
    im = svg('c_ENEOS_logo', 4000)
    # emblem (orange square) at the left, wordmark (dark) to the right
    dark = (im[..., 3] > 0.5) & (im[..., :3].max(-1) < 0.35)
    cols = np.nonzero(dark.any(0))[0]
    emb = (im[..., 3] > 0.5) & (im[..., 0] > 0.6) & (im[..., 2] < 0.3)
    ecol = np.nonzero(emb.any(0))[0].max()
    word = im[:, ecol + 10:].copy()
    word[..., 3] *= (word[..., :3].max(-1) < 0.5)
    return crop(recolour(word, rgb))


def bridgestone(rgb=WHITE, red=True):
    im = svg('c_Bridgestone_logo', 3000)
    isred = (im[..., 0] > 0.5) & (im[..., 1] < 0.35)
    out = recolour(im, rgb)
    if red:
        out[isred, :3] = np.array((220, 16, 30)) / 255.0
    return out


def bmark(rgb=WHITE):
    im = bridgestone(rgb)
    # the stylised B is the first glyph: cut at the first empty column after it
    a = (im[..., 3] > 0.2).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(a)
    keep = [i for i in range(1, n) if st[i, 0] < 0.11 * im.shape[1]]
    out = im.copy(); out[..., 3] *= np.isin(lab, keep)
    return crop(out)


def aisin(rgb=WHITE):
    return recolour(svg('c_Aisin_Seiki_logo', 2400), rgb)


def autobacs(rgb=WHITE):
    return recolour(svg('c_Autobacs_Seven_logo', 2400), rgb)


def x_mark(rgb=WHITE, cut=ORANGE):
    S = 600; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    t = 0.21 * S  # stroke width
    d.polygon([(0, 0), (t, 0), (S, S), (S - t, S)], fill=tuple(rgb) + (255,))
    d.polygon([(S - t, 0), (S, 0), (t, S), (0, S)], fill=tuple(rgb) + (255,))
    a = np.array(im).astype(np.float32) / 255.0
    # two thin cuts along the upper-right arm, as on the car
    c = Image.new('L', (S, S), 0); dc = ImageDraw.Draw(c)
    for off in (-0.055, 0.055):
        o = off * S
        dc.line([(S * 0.55 + o, S * 0.45 + o), (S + o, 0 + o)], fill=255, width=int(0.022 * S))
    m = np.array(c).astype(np.float32) / 255.0
    a[..., 3] *= 1 - m
    a = cv2.resize(a, (S // 2, S // 2), interpolation=cv2.INTER_AREA)
    return crop(a)


def plate():
    W, H = 1000, 960
    im = np.zeros((H, W, 4), np.float32)
    def band(y0, y1, rgb):
        im[y0:y1, :, :3] = np.array(rgb) / 255.0; im[y0:y1, :, 3] = 1
    band(0, 185, (210, 16, 22)); band(185, 560, YELLOW); band(560, 760, WHITE); band(760, H, YELLOW)
    paste(im, autobacs(WHITE), (60, 40, W - 60, 150))
    paste(im, text('32', 'arialbd.ttf', 600, BLACK, track=-20), (150, 215, W - 150, 540))
    paste(im, text('PONOS', 'arialbd.ttf', 300, (240, 120, 30), track=10), (120, 590, W - 120, 730))
    return im


def sticker(label, font, rgb, bg, pad=0.25, size=200, variation=None):
    t = text(label, font, size, rgb, variation=variation)
    h, w = t.shape[:2]; p = int(h * pad)
    im = np.zeros((h + 2 * p, w + 2 * p, 4), np.float32); im[..., :3] = np.array(bg) / 255.0; im[..., 3] = 1
    paste(im, t, (p, p, p + w, p + h))
    return im


def paste(dst, src, box):
    """fit src into box (x0,y0,x1,y1) keeping aspect, centred; dst RGBA float."""
    x0, y0, x1, y1 = box
    h, w = src.shape[:2]
    s = min((x1 - x0) / w, (y1 - y0) / h)
    nw, nh = max(1, int(w * s)), max(1, int(h * s))
    r = cv2.resize(src, (nw, nh), interpolation=cv2.INTER_AREA)
    ox, oy = x0 + ((x1 - x0) - nw) // 2, y0 + ((y1 - y0) - nh) // 2
    a = r[..., 3:4]; sub = dst[oy:oy + nh, ox:ox + nw]
    sub[..., :3] = sub[..., :3] * (1 - a) + r[..., :3] * a
    sub[..., 3:4] = sub[..., 3:4] * (1 - a) + a


# ---------------------------------------------------------------- placing on the atlas
def place(atlas, logo, quad):
    """quad: atlas px TL, TR, BR, BL for the logo image corners. atlas is float RGB 0..255."""
    h, w = logo.shape[:2]
    src = np.float32([[0, 0], [w, 0], [w, h], [0, h]]); dst = np.float32(quad)
    H = cv2.getPerspectiveTransform(src, dst)
    x0, y0 = np.floor(dst.min(0)).astype(int) - 2; x1, y1 = np.ceil(dst.max(0)).astype(int) + 2
    x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(4096, x1), min(4096, y1)
    Tm = np.array([[1, 0, -x0], [0, 1, -y0], [0, 0, 1]]) @ H
    pm = np.dstack([logo[..., :3] * logo[..., 3:4], logo[..., 3:4]])
    shrink = (x1 - x0) * (y1 - y0) < w * h
    wpm = cv2.warpPerspective(pm, Tm, (x1 - x0, y1 - y0), flags=cv2.INTER_AREA if shrink else cv2.INTER_CUBIC,
                              borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    a = np.clip(wpm[..., 3:4], 0, 1)
    col = np.clip(wpm[..., :3] / np.maximum(a, 1e-6), 0, 1) * 255
    atlas[y0:y1, x0:x1] = atlas[y0:y1, x0:x1] * (1 - a) + col * a


def fitbox(logo, box, align='c'):
    """quad for a logo fitted into an axis-aligned box (keeps aspect)."""
    x0, y0, x1, y1 = box; h, w = logo.shape[:2]
    s = min((x1 - x0) / w, (y1 - y0) / h); nw, nh = w * s, h * s
    ox = x0 if align == 'l' else (x1 - nw if align == 'r' else x0 + ((x1 - x0) - nw) / 2)
    oy = y0 + ((y1 - y0) - nh) / 2
    return [(ox, oy), (ox + nw, oy), (ox + nw, oy + nh), (ox, oy + nh)]


def stretch(box):
    x0, y0, x1, y1 = box
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def mirror_box(b):
    """left-view box -> the same spot on the right view (nose at the other end)."""
    x0, y0, x1, y1 = b
    return (4096 - x1, y0 - 1024, 4096 - x0, y1 - 1024)


# ---------------------------------------------------------------- side views
# atlas boxes on the LEFT view (x0, y0, x1, y1) of the photo's sponsor marks, erased before quantising
ERASE_TEXT = [  # only light/dark text pixels inside these boxes
    (1945, 1565, 2405, 1660), (2450, 1445, 2670, 1628), (2415, 1618, 2705, 1692), (2045, 1440, 2392, 1480),
    (190, 1696, 342, 1736), (242, 1738, 355, 1788), (2745, 1165, 2905, 1210), (2190, 1172, 2490, 1210),
]
ERASE_ALL = [  # the whole box
    (1660, 1514, 1930, 1772), (1430, 1482, 1650, 1548), (1500, 1700, 1678, 1792), (1252, 1716, 1412, 1802),
    (2036, 1842, 2362, 1918), (370, 1650, 450, 1720), (2780, 1418, 2950, 1538), (3425, 1695, 3585, 1825),
    (3862, 1505, 3930, 1575), (1440, 1265, 1520, 1320),
]


def side_base(mask):
    warp = cv2.imread(os.path.join(BUILD, 'warp_left.png'))
    arg = quantise(warp)
    # the bonnet edge seen from the side is full of reflections: smooth it harder
    sub = (slice(330, 560), slice(100, 1350))
    arg[sub] = mode(arg[sub], 15)
    a = arg[sub]; a[a == NAMES.index('white')] = NAMES.index('orange'); a[a == NAMES.index('black')] = NAMES.index('red')
    img = flat(arg)
    m = np.zeros(arg.shape, np.uint8)
    lab_white, lab_yellow, lab_black = NAMES.index('white'), NAMES.index('yellow'), NAMES.index('black')
    for x0, y0, x1, y1 in ERASE_TEXT:
        y0 -= 1024; y1 -= 1024
        a = arg[y0:y1, x0:x1]
        m[y0:y1, x0:x1] |= ((a == lab_white) | (a == lab_yellow) | (a == lab_black)).astype(np.uint8)
    for x0, y0, x1, y1 in ERASE_ALL:
        m[y0 - 1024:y1 - 1024, x0:x1] = 1
    m = cv2.dilate(m, np.ones((7, 7), np.uint8))
    img8 = np.clip(img, 0, 255).astype(np.uint8)
    inp = cv2.inpaint(img8[..., ::-1].copy(), m * 255, 9, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32)
    arg2 = nearest_label(inp)
    arg = np.where(m > 0, arg2, arg)
    arg = np.where(m > 0, mode(arg, 9), arg)
    # the olive swoosh is lit unevenly in the photo, so part of it quantised as orange: thicken it over orange
    g = (arg == NAMES.index('gold')).astype(np.uint8)
    zone = np.zeros_like(g); zone[440:740, 600:2800] = 1
    grown = cv2.dilate(g, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) & zone
    arg[(grown > 0) & (arg == NAMES.index('orange'))] = NAMES.index('gold')
    arg[(zone > 0) & (arg == NAMES.index('yellow'))] = NAMES.index('gold')
    # top edge of the body: photo background bleeds in for a few px; take the colour from just inside
    mm = mask[1024:2048] > 200
    top = np.argmax(mm, 0)
    for c in range(4096):
        if not mm[:, c].any():
            continue
        t = top[c]
        arg[max(0, t - 40):t + 14, c] = arg[min(1023, t + 18), c]
    return flat(arg)


def side_logos(atlas, side):
    """side: 'left' (boxes as listed) or 'right' (mirrored spots; text still reads normally)."""
    def B(b):
        return b if side == 'left' else mirror_box(b)
    E = eneos(); X = x_mark(); PR = text('PRIME', 'arialbd.ttf', 300, WHITE, track=12)
    PL = plate()
    # door: number plate, then ENEOS X PRIME
    place(atlas, PL, stretch(B((1668, 1521, 1922, 1765))))
    if side == 'left':
        place(atlas, E, fitbox(E, (1955, 1572, 2398, 1650), 'l'))
        place(atlas, X, fitbox(X, (2468, 1455, 2652, 1622)))
        place(atlas, PR, fitbox(PR, (2428, 1628, 2688, 1684)))
    else:  # the right side reads ENEOS (rear) - X PRIME (front), the plate ahead of it
        place(atlas, E, fitbox(E, (1405, 1572 - 1024, 1848, 1650 - 1024), 'l'))
        place(atlas, X, fitbox(X, (1918, 1455 - 1024, 2102, 1622 - 1024)))
        place(atlas, PR, fitbox(PR, (1878, 1628 - 1024, 2138, 1684 - 1024)))
    DOC = text('docomo Business', 'segoeuib.ttf', 200, WHITE)
    place(atlas, DOC, fitbox(DOC, B((2060, 1448, 2380, 1474))))
    MI = sticker('&三井不動産', 'msgothic.ttc', NAVY, WHITE, pad=0.2)
    place(atlas, MI, fitbox(MI, B((1438, 1488, 1644, 1542))))
    TD = text('TGR-D', 'arialbi.ttf', 200, WHITE); TDC = text('TGR-DC', 'arialbi.ttf', 200, WHITE)
    place(atlas, TD, fitbox(TD, B((1508, 1708, 1668, 1742))))
    place(atlas, TDC, fitbox(TDC, B((1508, 1750, 1668, 1782))))
    VT = sticker('VTEC', 'arialbd.ttf', WHITE, BLACK, pad=0.15)
    place(atlas, VT, fitbox(VT, B((1262, 1722, 1370, 1762))))
    BS = bridgestone(BLACK)
    lo = B((2036, 1846, 2362, 1890))
    cv2.fillPoly(atlas, [np.int32([(lo[0] + 10, lo[1]), (lo[2], lo[1]), (lo[2] - 10, lo[3]), (lo[0], lo[3])])], WHITE, cv2.LINE_AA)
    place(atlas, BS, fitbox(BS, (lo[0] + 14, lo[1] + 6, lo[2] - 14, lo[3] - 6)))
    TB = sticker('ThreeBond', 'arialbd.ttf', WHITE, (200, 16, 30), pad=0.15)
    place(atlas, TB, fitbox(TB, B((2790, 1428, 2940, 1462))))
    NS = text('NSK', 'arialbd.ttf', 200, (200, 0, 30))
    place(atlas, NS, fitbox(NS, B((2795, 1466, 2870, 1494))))
    SM = sticker('SMBC', 'arialbd.ttf', WHITE, (0, 120, 80), pad=0.2)
    place(atlas, SM, fitbox(SM, B((2795, 1500, 2885, 1530))))
    KI = text('KINTO', 'segoeuib.ttf', 200, WHITE, track=30)
    place(atlas, KI, fitbox(KI, B((2752, 1176, 2895, 1204))))
    # nose: B mark, BRIDGESTONE, AISIN
    BM = bmark(WHITE)
    place(atlas, BM, fitbox(BM, B((378, 1656, 444, 1714))))
    BW = bridgestone(WHITE)
    place(atlas, BW, fitbox(BW, B((196, 1702, 338, 1732))))
    AI = aisin(WHITE)
    place(atlas, AI, fitbox(AI, B((250, 1744, 350, 1782))))
    # tail: B mark
    place(atlas, BM, fitbox(BM, B((3868, 1512, 3924, 1568))))


# ---------------------------------------------------------------- top view
def side_top_colour(atlas, mask):
    """per atlas column: the colour of the topmost painted band of each side view (car's left, right)."""
    out = {}
    for name, y0 in (('right', 0), ('left', 1024)):
        mm = mask[y0:y0 + 1024] > 200
        top = np.argmax(mm, 0)
        cols = np.zeros((4096, 3), np.float32)
        for c in range(4096):
            if mm[:, c].any():
                t = top[c]
                cols[c] = np.median(atlas[y0 + t + 6:y0 + t + 30, c], 0)
        out[name] = cv2.medianBlur(np.clip(cols, 0, 255).astype(np.uint8)[None], 31)[0].astype(np.float32)
    # left view column for top-view column u is 4096-u (same z); right view is the same column
    return out['left'][::-1], out['right']


def top_view(atlas, mask):
    Y0 = 2048
    u = np.arange(4096, dtype=np.float32)[None, :]
    v = np.arange(1536, dtype=np.float32)[:, None]
    xm = v / 1536 * 2 * HX - HX               # metres, + = car's right (image bottom)
    z = L - u / 4096 * 2 * L                 # metres, nose at -L (image right)
    img = np.zeros((1536, 4096, 3), np.float32); img[:] = BLACK
    front = u > 2300
    img[np.broadcast_to(front, img.shape[:2])] = ORANGE
    # bonnet: red centre panel from the windscreen to just ahead of the vent, stepped like the real car
    def poly(pts_zx, col):
        p = np.array([[(L - zz) / (2 * L) * 4096, (xx + HX) / (2 * HX) * 1536] for zz, xx in pts_zx], np.float32)
        cv2.fillPoly(img, [np.round(p * 4).astype(np.int32)], col, cv2.LINE_AA, shift=2)
    for s in (1, -1):
        # outer dark-red and red diagonal bands from the A-pillar base toward the headlights
        poly([(-0.50, s * 0.58), (-0.50, s * 0.66), (-1.66, s * 0.80), (-1.74, s * 0.72)], DKRED)
        poly([(-0.50, s * 0.46), (-0.50, s * 0.58), (-1.74, s * 0.72), (-1.82, s * 0.62)], RED)
    poly([(-0.40, -0.46), (-0.40, 0.46), (-1.50, 0.44), (-1.76, 0.24), (-1.76, -0.24), (-1.50, -0.44)], RED)
    poly([(-1.50, 0.44), (-1.76, 0.24), (-1.80, 0.26), (-1.55, 0.49)], DKRED)
    poly([(-1.50, -0.44), (-1.76, -0.24), (-1.80, -0.26), (-1.55, -0.49)], DKRED)
    # gold sawtooth along each front-wing crest, from the headlight back toward the A-pillar
    for s in (1, -1):
        za, zb_, n = -1.95, -0.95, 6
        poly([(za, s * 0.86), (zb_, s * 0.74), (zb_, s * 0.71), (za, s * 0.83)], GOLD)
        for k in range(n):
            z0 = za + (zb_ - za) * k / n; z1 = za + (zb_ - za) * (k + 0.55) / n
            xo = 0.86 + (0.74 - 0.86) * k / n
            poly([(z0, s * (xo - 0.02)), (z1, s * (xo - 0.03)), (z0 + 0.02, s * (xo - 0.11))], GOLD)
    # fender tops and haunches take the side views' upper colours, blended over the outer part of the body
    sl, sr = side_top_colour(atlas, mask)
    for sc in (sl, sr):   # highlights on the front wings read as white in the photo; the paint there is orange
        fw = (nearest_label(sc) == NAMES.index('white')) & (np.arange(4096) > 2300)
        sc[fw] = ORANGE
    m = mask[Y0:Y0 + 1536] > 200
    rows = np.arange(1536)
    for c in range(4096):
        col = m[:, c]
        if not col.any():
            continue
        if c < 400 or c > 3850:
            continue
        r0, r1 = rows[col].min(), rows[col].max(); half = (r1 - r0) / 2; mid = (r0 + r1) / 2
        d = np.abs(rows - mid) / max(half, 1)
        zc = L - c / 4096 * 2 * L
        lo = 0.86
        w = np.clip((d - lo) / 0.06, 0, 1)
        sidecol = np.where((rows < mid)[:, None], sl[c][None], sr[c][None])
        img[:, c] = img[:, c] * (1 - w[:, None]) + sidecol * w[:, None]
    atlas[Y0:Y0 + 1536] = img
    # ENEOS across the bonnet nose, read from in front of the car
    E = eneos()
    zt, zb = -1.80, -1.97      # letter tops toward the windscreen, baseline toward the nose
    xr, xl = 0.50, -0.50       # starts on the car's right
    ut, ub = (L - zt) / (2 * L) * 4096, (L - zb) / (2 * L) * 4096
    vr, vl = (xr + HX) / (2 * HX) * 1536 + Y0, (xl + HX) / (2 * HX) * 1536 + Y0
    h, w = E.shape[:2]; asp = w / h
    span = vr - vl; hh = ub - ut
    # keep the aspect: letter height (u) * aspect = width (v)
    wv = min(span, hh * asp * 1.0); vc = (vr + vl) / 2
    place(atlas, E, [(ut, vc + wv / 2), (ut, vc - wv / 2), (ub, vc - wv / 2), (ub, vc + wv / 2)])


# ---------------------------------------------------------------- front and rear views
def row_profile(atlas, y0, cols):
    return np.median(atlas[y0:y0 + 1024, cols[0]:cols[1]], axis=1)


def front_rear(atlas, mask):
    def edge(y0):
        m = mask[y0:y0 + 1024] > 200
        cols = np.nonzero(m.any(0))[0]
        return cols.min(), cols.max()
    rmin, rmax = edge(0); lmin, lmax = edge(1024)
    d0, d1 = 40, 110
    def prof(y0, cols, base, no_white):
        p = row_profile(atlas, y0, cols)
        inside = (mask[y0:y0 + 1024, cols[0]:cols[1]] > 200).mean(1) > 0.5
        p[~inside] = base
        if no_white:
            p[nearest_label(p) == NAMES.index('white')] = base
        return p[::2][:512]
    rn = prof(0, (rmax - d1, rmax - d0), ORANGE, True)
    rt = prof(0, (rmin + d0, rmin + d1), BLACK, False)
    ln = prof(1024, (lmin + d0, lmin + d1), ORANGE, True)
    lt = prof(1024, (lmax - d1, lmax - d0), BLACK, False)
    xs = np.arange(2048)
    F = np.zeros((512, 2048, 3), np.float32); F[:] = ORANGE
    wR = np.clip((420 - xs) / 160.0, 0, 1)[None, :, None]; wL = np.clip((xs - 1628) / 160.0, 0, 1)[None, :, None]
    F = F * (1 - wR) + rn[:, None] * wR; F = F * (1 - wL) + ln[:, None] * wL
    atlas[3584:4096, 0:2048] = F
    R = np.zeros((512, 2048, 3), np.float32); R[:] = BLACK
    wL = np.clip((420 - xs) / 160.0, 0, 1)[None, :, None]; wR = np.clip((xs - 1628) / 160.0, 0, 1)[None, :, None]
    R = R * (1 - wL) + lt[:, None] * wL; R = R * (1 - wR) + rt[:, None] * wR
    atlas[3584:4096, 2048:4096] = R
    project_top(atlas, mask)
    # front bumper: BRIDGESTONE over AISIN on both corners, below the lamps
    BW = bridgestone(WHITE); AI = aisin(WHITE); BM = bmark(WHITE)
    for x0 in (120, 1928 - 300):
        place(atlas, BW, fitbox(BW, (x0, 3968, x0 + 300, 3998)))
        place(atlas, AI, fitbox(AI, (x0 + 60, 4004, x0 + 240, 4034)))
    # rear: ENEOS X PRIME in gold across the deck lip, 32 + BRIDGESTONE on the car's left of the bumper
    E = eneos(GOLD); X = x_mark(GOLD, cut=BLACK); PR = text('PRIME', 'arialbd.ttf', 300, GOLD, track=12)
    yc0, yc1 = 3770, 3815
    place(atlas, E, fitbox(E, (2700, yc0, 2960, yc1), 'r'))
    place(atlas, X, fitbox(X, (2975, yc0 - 6, 3030, yc1 + 6)))
    place(atlas, PR, fitbox(PR, (3045, yc0 + 4, 3260, yc1 - 4), 'l'))
    NP = sticker('32', 'arialbd.ttf', BLACK, YELLOW, pad=0.12)
    place(atlas, NP, fitbox(NP, (2330, 3905, 2395, 3965)))
    BW2 = bridgestone(WHITE)
    place(atlas, BW2, fitbox(BW2, (2400, 3915, 2640, 3955), 'l'))
    place(atlas, BM, fitbox(BM, (3500, 3920, 3550, 3965)))


def project_top(atlas, mask):
    """front/rear rows at bonnet and deck height take the top view's colour where the surface reaches that height."""
    m = mask[1024:2048] > 200
    top = np.array([np.argmax(m[:, c]) if m[:, c].any() else 1024 for c in range(4096)])
    height = (1 - top / 1024.0) * HY
    zc = (np.arange(4096) / 4096.0) * 2 * L - L
    cols = np.nonzero(m.any(0))[0]; c0, c1 = cols.min(), cols.max()
    xs = np.arange(2048)
    xlat = HX - xs / 2048.0 * 2 * HX; xlat_r = xs / 2048.0 * 2 * HX - HX
    for name, rng, rx0, xl in [('front', range(c0, c0 + 1250), 0, xlat), ('rear', range(c1, c1 - 650, -1), 2048, xlat_r)]:
        hh = np.maximum.accumulate(height[list(rng)]); zz = zc[list(rng)]
        hmin = hh[0] + 0.02
        for r in range(512):
            y = (1 - r / 512.0) * HY
            if y < hmin:
                continue
            i = min(np.searchsorted(hh, y), len(hh) - 1); z = zz[i]
            if name == 'rear' and z > 1.88:
                continue
            u = (L - z) / (2 * L) * 4096
            v = (xl + HX) / (2 * HX) * 1536 + 2048
            row = cv2.remap(atlas, np.full((1, 2048), u, np.float32), v.astype(np.float32)[None], cv2.INTER_LINEAR)[0]
            w = np.clip((y - hmin) / 0.03, 0, 1)
            atlas[3584 + r, rx0:rx0 + 2048] = atlas[3584 + r, rx0:rx0 + 2048] * (1 - w) + row * w


if __name__ == '__main__':
    mask = cv2.imread(os.path.join(T, 'mask.png'), 0)
    atlas = np.zeros((4096, 4096, 3), np.float32); atlas[:] = ORANGE
    left = side_base(mask)
    atlas[1024:2048] = left
    atlas[0:1024] = left[:, ::-1]
    cv2.imwrite(os.path.join(BUILD, 'base_sides.png'), atlas[:2048, :, ::-1].clip(0, 255).astype(np.uint8))
    side_logos(atlas, 'left'); side_logos(atlas, 'right')
    top_view(atlas, mask)
    front_rear(atlas, mask)
    cv2.imwrite(os.path.join(HERE, 'livery.png'), atlas[..., ::-1].clip(0, 255).astype(np.uint8))
    print('wrote livery.png')
