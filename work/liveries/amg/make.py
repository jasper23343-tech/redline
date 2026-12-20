"""GetSpeed Mercedes-AMG GT3 Evo #3 "Beast of the Green Hell" art car (Andrew Mytro),
ADAC TotalEnergies 24h Nuerburgring 2023 (Engel / Gounon / Juncadella).
Writes livery.png (4096^2 atlas, see ../README.md). Run from anywhere: python -I make.py
Art from the reference photos (bonnet beast, roof graffiti) is rectified with OpenCV and re-coloured to flat paint."""
import os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(HERE, 'refs')
LG = os.path.join(HERE, 'logos')
TPL = os.path.join(HERE, '..', 'templates', 'amg')
S = 4096
L, HY, HX = 2.3, 1.3, 1.15
R = dict(right=(0, 0, 4096, 1024), left=(0, 1024, 4096, 1024), top=(0, 2048, 4096, 1536),
         front=(0, 3584, 2048, 512), rear=(2048, 3584, 2048, 512))

# paint (sRGB, as in the photos)
GREEN = (98, 186, 24)
BLACK = (8, 9, 10)
LEAF = (34, 96, 24)
INK = (12, 32, 16)
LIME = (196, 230, 46)
GREY = (138, 150, 156)
GREY_LT = (196, 204, 206)
WHITE = (244, 244, 240)
RED = (222, 22, 18)
FALKEN_BLUE = (0, 70, 160)

FONT_DIR = 'C:/Windows/Fonts/'


def font(name, size):
    return ImageFont.truetype(FONT_DIR + name, size)


# ---------------------------------------------------------------- coordinates
def px(view, x=0.0, y=0.0, z=0.0):
    """3D livery-space point -> absolute atlas px (tools/livery/main.ts toPx)."""
    x0, y0, w, h = R[view]
    if view == 'right':
        u, v = (L - z) / (2 * L), 1 - y / HY
    elif view == 'left':
        u, v = (L + z) / (2 * L), 1 - y / HY
    elif view == 'top':
        u, v = (L - z) / (2 * L), (x + HX) / (2 * HX)
    elif view == 'front':
        u, v = (HX - x) / (2 * HX), 1 - y / HY
    else:
        u, v = (x + HX) / (2 * HX), 1 - y / HY
    return x0 + u * w, y0 + v * h


def grid(view):
    """per-pixel 3D coords of a view (the coordinate along the view axis is unknown -> None)."""
    x0, y0, w, h = R[view]
    u = (np.arange(w) + .5) / w
    v = (np.arange(h) + .5) / h
    U, V = np.meshgrid(u, v)
    if view == 'right':
        return None, HY * (1 - V), L - 2 * L * U
    if view == 'left':
        return None, HY * (1 - V), -L + 2 * L * U
    if view == 'top':
        return -HX + 2 * HX * V, None, L - 2 * L * U
    if view == 'front':
        return HX - 2 * HX * U, HY * (1 - V), None
    return -HX + 2 * HX * U, HY * (1 - V), None


# The side design was traced on the left side photo rectified to the left view (local px, 4096x1024).
# Above the wheel tops the photo also shows top surfaces, so its heights are pulled down to the template.
def fy(Y):
    return Y if Y >= 468 else 468 - (468 - Y) * 0.633


def side_pt(X, Y, view):
    """traced left-view local px -> absolute px in `view` ('left' or 'right'), with the height fix."""
    Y = fy(Y)
    if view == 'left':
        return X, 1024 + Y
    return 4096 - X, Y


def disp(dx, dy):
    """coords read off the 1500x540 traced grid image (lw_grid) -> left local px."""
    return 1300 + dx / 0.6, 100 + dy / 0.6


# ---------------------------------------------------------------- helpers
def load_logo(name, height=None, width=None, color=None, trim=True):
    im = Image.open(os.path.join(LG, name)).convert('RGBA')
    if trim:
        bb = im.getchannel('A').getbbox()
        if bb:
            im = im.crop(bb)
    if color is not None:
        a = im.getchannel('A')
        im = Image.new('RGBA', im.size, color + (255,))
        im.putalpha(a)
    if height or width:
        w, h = im.size
        s = (height / h) if height else (width / w)
        if height and width:
            s = min(height / h, width / w)
        im = im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    return im


def paste_c(canvas, im, cx, cy, angle=0.0):
    """paste RGBA image centred at (cx, cy), rotated by angle degrees (ccw)."""
    if angle:
        im = im.rotate(angle, resample=Image.BICUBIC, expand=True)
    canvas.alpha_composite(im, (int(round(cx - im.width / 2)), int(round(cy - im.height / 2))))


def text_img(txt, fnt, fill, stroke=0, stroke_fill=None, spacing=0):
    d = ImageDraw.Draw(Image.new('RGBA', (8, 8)))
    if spacing:
        ws = [d.textbbox((0, 0), c, font=fnt)[2] for c in txt]
        W = sum(ws) + spacing * (len(txt) - 1) + 2 * stroke + 8
        bb = d.textbbox((0, 0), txt, font=fnt, stroke_width=stroke)
        im = Image.new('RGBA', (int(W), bb[3] + 8), (0, 0, 0, 0))
        dd = ImageDraw.Draw(im)
        x = stroke + 4
        for c, w in zip(txt, ws):
            dd.text((x, 4), c, font=fnt, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
            x += w + spacing
    else:
        bb = d.textbbox((0, 0), txt, font=fnt, stroke_width=stroke)
        im = Image.new('RGBA', (bb[2] - bb[0] + 8, bb[3] - bb[1] + 8), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((4 - bb[0], 4 - bb[1]), txt, font=fnt, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
    bb = im.getchannel('A').getbbox()
    return im.crop(bb) if bb else im


def warp_quad(im, dst_quad):
    """perspective-warp RGBA image so its corners land on dst_quad (TL, TR, BR, BL). Returns (img, x0, y0)."""
    w, h = im.size
    q = np.float32(dst_quad)
    x0, y0 = np.floor(q.min(0)).astype(int)
    x1, y1 = np.ceil(q.max(0)).astype(int)
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), (q - np.float32([x0, y0])).astype(np.float32))
    a = np.asarray(im)
    out = cv2.warpPerspective(a, M, (x1 - x0, y1 - y0), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    return Image.fromarray(out, 'RGBA'), x0, y0


# ---------------------------------------------------------------- bonnet beast (rectified from the front photo)
# ei-1.jpg (4488x2992): bonnet pins and bonnet rear corners -> template top view
BON_SRC = np.float32([[1846, 1691], [2643, 1696], [1756, 1255], [2733, 1266]])
BON_DST = np.float32([[3731, 3174], [3731, 2453], [2426, 3347], [2426, 2275]])


def bonnet_art():
    """returns (class map 4096x1536 for the top region: -1 none, 0 base, 1 leaf, 2 ink, 3 silver; silver luminance)."""
    im = cv2.imread(os.path.join(REF, 'ei-1.jpg'))
    dst = BON_DST.copy()
    dst[:, 1] -= 2048
    H = cv2.getPerspectiveTransform(BON_SRC, dst)
    w = cv2.warpPerspective(im, H, (4096, 1536), flags=cv2.INTER_CUBIC)
    rgb = w[..., ::-1].astype(np.float32)
    lum = rgb @ np.float32([.3, .59, .11])
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))
    bg = cv2.GaussianBlur(cv2.dilate(lum, k), (0, 0), 20)
    ratio = lum / np.maximum(bg, 1)
    rg = rgb[..., 0] / np.maximum(rgb[..., 1], 1)
    sat = (rgb.max(-1) - rgb.min(-1)) / np.maximum(rgb.max(-1), 1)
    cls = np.zeros(lum.shape, np.uint8)
    G = np.maximum(rgb[..., 1], 1)
    bg_ = rgb[..., 2] / G
    # ink is a dark, greyish green (B/G ~0.6); shaded paint stays saturated (B/G ~0.25)
    ink = ((bg_ > 0.40) & (rgb[..., 1] < 95)) | (lum < 38)
    gbg = cv2.GaussianBlur(cv2.dilate(rgb[..., 1], cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (51, 51))), (0, 0), 15)
    leaf = (((rg < 0.50) & (rgb[..., 1] < 165)) | ((rgb[..., 1] < 0.80 * gbg) & (rg < 0.58))) & (bg_ < 0.42) & (rgb[..., 1] > 45)
    cls[leaf] = 1
    cls[ink] = 2
    yy, xx = np.mgrid[0:1536, 0:4096]
    med = ((xx - MED_C[0]) ** 2 + (yy - MED_C[1]) ** 2) < MED_R ** 2
    cls[med & (sat < 0.30) & (lum > 35)] = 3
    # the photo's own number plate (red / white): paint it over, the plate is redrawn on top
    plate = ((rgb[..., 0] > 1.6 * G) & (rgb[..., 0] > 120)) | ((rgb.min(-1) > 150) & (bg_ > 0.6))
    plate = cv2.dilate(plate.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    pm = np.zeros(lum.shape, bool)
    pm[850:1450, 2600:3300] = True
    cls[plate & pm] = 0
    cls = cv2.medianBlur(cls, 7)
    # shading and reflections also read as 'leaf': real leaves are small closed shapes
    n, lab, st, _ = cv2.connectedComponentsWithStats((cls == 1).astype(np.uint8), connectivity=4)
    big = np.where(st[:, cv2.CC_STAT_AREA] > 14000)[0]
    big = big[big > 0]
    cls[np.isin(lab, big)] = 0
    # keep the bonnet only, in front of the windscreen and behind the AMG lettering
    m = np.zeros(lum.shape, np.uint8)
    cv2.fillPoly(m, [np.int32(BON_POLY)], 1)
    cls = np.where(m > 0, cls, 255).astype(np.uint8)
    # near the windscreen the photo is shadowed and has the Evo's bonnet slots: keep only ink that belongs
    # to big shapes (the beast's vines), drop the small dark specks there
    n, lab, st, _ = cv2.connectedComponentsWithStats((cls == 2).astype(np.uint8), connectivity=8)
    xs = st[:, cv2.CC_STAT_LEFT]
    small = np.where((st[:, cv2.CC_STAT_AREA] < 2500) & (xs < 2760))[0]
    small = small[small > 0]
    cls[np.isin(lab, small)] = 0
    for x0, y0, x1, y1 in BON_SLOTS:                        # Evo bonnet slots: not on this body
        sub = cls[y0:y1, x0:x1]
        sub[sub == 2] = 0
    return cls, lum


MED_C, MED_R = (3010, 517), 238
BON_POLY = [(2440, 236), (3200, 268), (3790, 330), (3800, 1200), (3200, 1290), (2440, 1300), (2415, 766)]
BON_SLOTS = [(2545, 330, 2710, 525), (2560, 1005, 2730, 1215)]


def soft_layers(cls, colors, sigma=1.2):
    """class map -> RGB with anti-aliased class edges. colors: {class: rgb}. Unlisted classes -> alpha 0."""
    h, w = cls.shape
    acc = np.zeros((h, w, 3), np.float32)
    wsum = np.zeros((h, w), np.float32)
    for c, col in colors.items():
        m = cv2.GaussianBlur((cls == c).astype(np.float32), (0, 0), sigma)
        acc += m[..., None] * np.float32(col)
        wsum += m
    a = np.clip(wsum, 0, 1)
    rgb = acc / np.maximum(wsum, 1e-6)[..., None]
    return np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)


def bonnet_layer():
    cls, lum = bonnet_art()
    cls = cls.copy()
    cls[:, :2560][cls[:, :2560] != 255] = 0              # cowl / reflections next to the windscreen: plain paint
    rgba = soft_layers(cls, {0: GREEN, 1: LEAF, 2: INK, 3: (150, 152, 156)})
    # medallion: keep the photo's engraving as grey levels
    med = cv2.GaussianBlur((cls == 3).astype(np.float32), (0, 0), 1.0)
    g = np.clip((lum - 60) * 1.25 + 70, 30, 215)
    g = cv2.GaussianBlur(g, (0, 0), 0.7)
    for i in range(3):
        rgba[..., i] = (rgba[..., i] * (1 - med) + g * med).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')


# ---------------------------------------------------------------- roof graffiti (rectified from ei-2, top-down at the roof)
_K = 2.2667
ROOF_SRC = np.float32([[300 * _K, 200 * _K + 200], [870 * _K, 70 * _K + 200], [1270 * _K, 560 * _K + 200], [480 * _K, 850 * _K + 200]])
ROOF_DST = np.float32([[1160, 2432], [1960, 2432], [1960, 3192], [1160, 3192]])
ROOF_POLY = [(1035, 330), (1990, 330), (2030, 1150), (1035, 1170)]   # top-region local px


def roof_art():
    im = cv2.imread(os.path.join(REF, 'ei-2.jpg'))
    dst = ROOF_DST.copy()
    dst[:, 1] -= 2048
    H = cv2.getPerspectiveTransform(ROOF_SRC, dst)
    w = cv2.warpPerspective(im, H, (4096, 1536), flags=cv2.INTER_CUBIC)
    rgb = w[..., ::-1].astype(np.float32)
    lum = rgb @ np.float32([.3, .59, .11])
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (91, 91))
    hi = cv2.GaussianBlur(cv2.dilate(lum, k), (0, 0), 12)
    lo = cv2.GaussianBlur(cv2.erode(lum, k), (0, 0), 12)
    mid = lo + (hi - lo) * 0.5
    yy, xx = np.mgrid[0:1536, 0:4096]
    glare = np.clip(1 - np.hypot(xx - 1890, yy - 680) / 230, 0, 1)   # sun glare on the roof front
    mid = mid + (hi - lo) * 0.3 * glare
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    cls = np.zeros(lum.shape, np.uint8)                   # 0 black
    cls[(lum > mid) & (hi - lo > 45)] = 1                 # white (local threshold: survives the sun glare)
    cls[(r > 1.8 * g) & (r > 1.8 * b) & (r > 60)] = 2     # red track line
    cls = cv2.medianBlur(cls, 5)
    m = np.zeros(lum.shape, np.uint8)
    cv2.fillPoly(m, [np.int32(ROOF_POLY)], 1)
    return np.where(m > 0, cls, 255).astype(np.uint8)


def roof_layer():
    cls = roof_art()
    return Image.fromarray(soft_layers(cls, {0: BLACK, 1: WHITE, 2: RED}), 'RGBA')


# ---------------------------------------------------------------- side design (traced on lw_grid, display coords)
def D(*pts):
    return [disp(x, y) for x, y in pts]


# grey ribbon: sill under the number plate, then over the rear wheel arch to the bumper
RIBBON_TOP = D((40, 398), (250, 382), (400, 372), (560, 360), (700, 346), (790, 330), (860, 296), (925, 228),
               (1000, 182), (1100, 158), (1200, 166), (1280, 204), (1335, 262), (1368, 334))
RIBBON_BOT = D((1322, 338), (1292, 284), (1242, 238), (1170, 210), (1100, 203), (1025, 217), (962, 258),
               (915, 318), (872, 358), (780, 378), (600, 395), (400, 408), (250, 418), (40, 432))
# solid black: behind the chequered fade, above the ribbon, up to the beltline, back to the tail
BLACK_SIDE = D((790, 96), (1050, 102), (1330, 118), (1700, 118), (1700, 295), (1390, 300), (1368, 334)) + RIBBON_TOP[::-1][:9] + D((590, 360), (640, 250), (700, 160))
BELT = D((470, 78), (800, 84), (1100, 90), (1336, 104), (1336, 122), (1100, 110), (800, 104), (470, 98))
ABOVE_BELT = [(2000, -60), disp(1420, -60), disp(1420, 112), disp(1336, 104), disp(1100, 90), disp(800, 84), (2000, 345)]
# chequered fade: front edge A and solid edge B (top -> bottom)
CHK_A = (disp(520, 96), disp(410, 372))
CHK_B = (disp(790, 96), disp(590, 360))


def side_geometry():
    """left-side design in traced coordinates (4096x1024 RGBA)."""
    im = Image.new('RGBA', (4096, 1024), GREEN + (255,))
    d = ImageDraw.Draw(im)
    # chequered fade between A and B
    rng = np.random.default_rng(7)
    cw, ch, slant = 50, 36, 0.55
    (ax0, ay0), (ax1, ay1) = CHK_A
    (bx0, by0), (bx1, by1) = CHK_B
    j = 0
    y = ay0 - ch
    while y < ay1 + ch:
        t = np.clip((y - ay0) / (ay1 - ay0), 0, 1)
        xa = ax0 + (ax1 - ax0) * t
        xb = bx0 + (bx1 - bx0) * t
        i = int((xa - 3 * cw) // cw)
        while i * cw < xb + 2 * cw:
            x = i * cw + slant * (y - ay0) * 0          # cells line up on a slanted lattice
            f = (x - xa) / max(xb - xa, 1)
            col = None
            if f > 0.85:
                col = BLACK
            elif rng.random() < np.clip(0.15 + f * 1.1, 0, 1) and f > -0.05:
                col = BLACK if (i + j) % 2 == 0 else (WHITE if rng.random() < 0.75 - 0.4 * f else BLACK)
            if col:
                q = [(x, y), (x + cw, y), (x + cw - slant * ch, y + ch), (x - slant * ch, y + ch)]
                d.polygon(q, fill=col)
            i += 1
        y += ch
        j += 1
    d.polygon(BLACK_SIDE, fill=BLACK)
    d.polygon(ABOVE_BELT, fill=BLACK)
    d.polygon(BELT, fill=GREEN)
    # ribbon with a light edge
    rib = RIBBON_TOP + RIBBON_BOT
    d.polygon(rib, fill=GREY_LT)
    inner = [(x, y + 7) for x, y in RIBBON_TOP] + [(x, y - 5) for x, y in RIBBON_BOT]
    d.polygon(inner, fill=GREY)
    return im


def fy_remap(im):
    """apply the height fix fy to a traced-space image."""
    a = np.asarray(im)
    Yo = np.arange(1024, dtype=np.float32)
    Yi = np.where(Yo >= 468, Yo, 468 - (468 - Yo) / 0.633)
    mx, my = np.meshgrid(np.arange(4096, dtype=np.float32), Yi)
    out = cv2.remap(a, mx, my.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return Image.fromarray(out, 'RGBA')


# ---------------------------------------------------------------- top / front / rear base
Z_HEADER = 0.04          # windscreen header: black roof and rear deck behind it


def top_base():
    im = Image.new('RGBA', (4096, 1536), GREEN + (255,))
    d = ImageDraw.Draw(im)
    xh = (L - Z_HEADER) / (2 * L) * 4096
    d.rectangle([0, 0, xh, 1536], fill=BLACK)
    return im



FRONT_SQ = 393.85 / 890.4      # front / rear views: 394 px/m down, 890 across


def squash(im, s, axis=1):
    """scale an RGBA image by s along y (axis=1) or x (axis=0) for the atlas' uneven px-per-metre."""
    w, h = im.size
    if axis == 1:
        return im.resize((w, max(1, round(h * s))), Image.LANCZOS)
    return im.resize((max(1, round(w * s)), h), Image.LANCZOS)


def logo(name, **kw):
    return load_logo(os.path.join('png', name), **kw)


def keyed(name, color=(0, 0, 0), height=None, width=None, pad=0.0, panel=None):
    """logo drawn dark on a white square: key the white out. panel=(rgb) keeps a panel colour behind it."""
    a = np.asarray(Image.open(os.path.join(LG, 'png', name)).convert('RGB')).astype(np.float32)
    ink = np.clip((235 - a.min(-1)) / 200, 0, 1)
    ys, xs = np.where(ink > 0.2)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    py, px_ = int((y1 - y0) * pad), int((x1 - x0) * pad)
    y0, x0 = max(0, y0 - py), max(0, x0 - px_)
    y1, x1 = min(a.shape[0], y1 + py), min(a.shape[1], x1 + px_)
    ink = ink[y0:y1, x0:x1]
    h, w = ink.shape
    rgb = np.empty((h, w, 3), np.float32)
    if panel is None:
        rgb[:] = color
        out = np.dstack([rgb, ink * 255])
    else:
        rgb[:] = np.float32(panel) * (1 - ink[..., None]) + np.float32(color) * ink[..., None]
        out = np.dstack([rgb, np.full((h, w), 255, np.float32)])
    im = Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGBA')
    if height or width:
        s = (height / h) if height else (width / w)
        im = im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    return im


def recolor(im, color):
    out = Image.new('RGBA', im.size, color + (255,))
    out.putalpha(im.getchannel('A'))
    return out


def number_plate(w=1100, h=820):
    """ADAC TotalEnergies 24h plate: white, red top band with the TotalEnergies logo, red rear band ADAC NORDRHEIN, black 3."""
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    top, side = int(h * 0.2), int(w * 0.13)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=18, fill=WHITE)
    d.rounded_rectangle([0, 0, w - 1, top], radius=18, fill=RED)
    d.rectangle([0, top // 2, w - 1, top], fill=RED)
    d.rectangle([w - side, 0, w - 1, h - 1], fill=RED)
    te = recolor(logo('w_totalenergies-1.png', height=int(top * 0.72)), WHITE)
    im.alpha_composite(te, ((w - side - te.width) // 2, (top - te.height) // 2))
    ad = text_img('ADAC NORDRHEIN', font('bahnschrift.ttf', int(side * 0.62)), WHITE)
    ad = ad.rotate(90, expand=True, resample=Image.BICUBIC)
    if ad.height > h - top * 0.6:
        ad = ad.resize((ad.width, int(h - top * 0.6)), Image.LANCZOS)
    im.alpha_composite(ad, (w - side + (side - ad.width) // 2, h - ad.height - int(h * 0.05)))
    f = ImageFont.truetype(FONT_DIR + 'bahnschrift.ttf', int(h * 0.78))
    try:
        f.set_variation_by_name('Bold')
    except Exception:
        pass
    n = text_img('3', f, (12, 12, 12))
    n = n.resize((int(n.width * 1.0), int((h - top) * 0.80)), Image.LANCZOS)
    im.alpha_composite(n, ((w - side - n.width) // 2, top + (h - top - n.height) // 2))
    # E1 class box, bottom left
    d.rectangle([int(w * 0.03), int(h * 0.84), int(w * 0.16), int(h * 0.96)], fill=RED)
    e1 = text_img('E1', font('bahnschrift.ttf', int(h * 0.09)), WHITE)
    im.alpha_composite(e1, (int(w * 0.095) - e1.width // 2, int(h * 0.90) - e1.height // 2))
    return im


def side_decals(atlas, view):
    """logos on one side; positions come from the traced left side (mirrored for the right)."""
    oy = 1024 if view == 'left' else 0

    def P(dx, dy):
        X, Y = disp(dx, dy)
        Y = fy(Y)
        X = X if view == 'left' else 4096 - X
        return X, oy + Y

    def put(im, dx, dy, ang=0.0):
        im = squash(im, 787.7 / 890.4)            # side views: 788 px/m down, 890 across
        x, y = P(dx, dy)
        paste_c(atlas, im, x, y, ang if view == 'left' else -ang)

    # door number plate (same plate both sides; quad traced on the left door)
    q = [P(185, 198), P(465, 186), P(372, 376), P(110, 386)]
    if view == 'right':                              # same (unmirrored) plate: swap the mirrored corners back
        q = [q[1], q[0], q[3], q[2]]
        # keep the slant of the rear (ADAC) edge pointing the same way as on the left side
        q = [(q[0][0], q[0][1]), (q[1][0], q[1][1]), (q[2][0], q[2][1]), (q[3][0], q[3][1])]
    pl, x0, y0 = warp_quad(number_plate(), q)
    atlas.alpha_composite(pl, (x0, y0))
    # front wing: FALKEN over the arch, puma + msi above
    put(recolor(logo('c_Falken_Tire_logo.png', width=340), FALKEN_BLUE), -279, 208, 4)
    put(recolor(logo('w_msi-3.png', width=160), (10, 10, 10)), 129, 160)
    put(recolor(logo('w_puma-logo.png', width=100), (10, 10, 10)), 12, 162)
    # bumper corner: Michelin badge + H&R
    put(keyed('w_michelin.png', panel=WHITE, height=44, pad=0.12), -560, 333)
    put(keyed('w_h-r-1.png', panel=WHITE, height=78, pad=0.1), -550, 372, -6)
    # GetSpeed on the sill, Michelin man on the rear quarter, RACE TAXI on the bumper
    put(recolor(logo('gs_logo.png', width=250), (10, 10, 10)), 39, 465)
    bib = keyed('w_michelin-1.png', color=WHITE, height=200)
    bib = bib.crop((0, 0, bib.width, int(bib.height * 0.72)))
    put(bib, 890, 420)
    rt = keyed('gs_partner-logo-racetaxi.png', color=(10, 10, 10), width=150)
    put(rt.crop((0, 0, rt.width, int(rt.height * 0.62))), 1488, 324, 0)
    # red X tag by the tail light
    xs = Image.new('RGBA', (220, 160), (0, 0, 0, 0))
    dx = ImageDraw.Draw(xs)
    dx.polygon([(10, 80), (60, 20), (120, 40), (210, 10), (190, 90), (120, 150), (40, 140)], outline=RED, width=14)
    dx.line([(70, 40), (150, 120)], fill=WHITE, width=16)
    dx.line([(150, 40), (70, 120)], fill=WHITE, width=16)
    put(xs, 1220, 135)


def nose_decals(atlas):
    # AMG wordmark across the nose: top view (z -2.00..-2.08) and front view at the matching height
    amg = recolor(logo('c_AMG_Logo.png'), WHITE)
    wd = 1.0                                      # metres
    # top view: letters read left->right as seen from the front, so in the top view (nose right) rotate
    w_px = wd / (2 * HX) * 1536
    t = amg.resize((int(w_px), int(w_px * amg.height / amg.width * 1.0)), Image.LANCZOS)
    t = t.rotate(90, expand=True, resample=Image.BICUBIC)
    cx, cy = px('top', 0, 0, -2.04)
    paste_c(atlas, t, cx, cy)
    f = amg.resize((int(wd * 890), int(wd * 890 * amg.height / amg.width * FRONT_SQ * 1.0)), Image.LANCZOS)
    cx, cy = px('front', 0, 0.715)
    paste_c(atlas, f, cx, cy)
    # Mercedes star sits on the nose (template badge); GetSpeed under it
    gs = squash(recolor(logo('gs_logo.png', width=230), (10, 10, 10)), FRONT_SQ)
    cx, cy = px('front', 0, 0.60)
    paste_c(atlas, gs, cx, cy)


def bonnet_plate_img(w=1300, h=700):
    """bonnet plate: white, red top band (TotalEnergies), red bottom band (ADAC NORDRHEIN), black 3, E1 box at the left."""
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    tb, bb = int(h * 0.17), int(h * 0.17)
    d.rectangle([0, 0, w - 1, h - 1], fill=WHITE)
    d.rectangle([int(w * 0.30), 0, w - 1, tb], fill=RED)
    d.rectangle([int(w * 0.42), h - bb, w - 1, h - 1], fill=RED)
    d.polygon([(int(w * 0.88), 0), (w, 0), (w, h), (int(w * 0.80), h)], fill=RED)
    te = recolor(logo('w_totalenergies-1.png', height=int(tb * 0.82)), WHITE)
    im.alpha_composite(te, (int(w * 0.40), (tb - te.height) // 2))
    ad = text_img('ADAC NORDRHEIN', font('bahnschrift.ttf', int(bb * 0.7)), WHITE)
    if ad.width > w * 0.40:
        ad = ad.resize((int(w * 0.40), ad.height), Image.LANCZOS)
    im.alpha_composite(ad, (int(w * 0.45), h - bb + (bb - ad.height) // 2))
    f = ImageFont.truetype(FONT_DIR + 'bahnschrift.ttf', int(h * 0.7))
    try:
        f.set_variation_by_name('Bold')
    except Exception:
        pass
    n = text_img('3', f, (12, 12, 12))
    n = n.resize((int(n.width * 1.05), int(h * 0.56)), Image.LANCZOS)
    im.alpha_composite(n, (int(w * 0.30) - n.width // 2, tb + (h - tb - bb - n.height) // 2 + int(h * 0.03)))
    d.rectangle([0, int(h * 0.05), int(w * 0.11), int(h * 0.3)], fill=RED)
    e1 = text_img('E1', font('bahnschrift.ttf', int(h * 0.16)), WHITE)
    im.alpha_composite(e1, (int(w * 0.055) - e1.width // 2, int(h * 0.175) - e1.height // 2))
    return im


def bonnet_plate(top):
    """number plate on the bonnet (car's right). Corners: the photo plate's corners through the bonnet homography."""
    tl, tr = np.array([2890.0, 1371.0]), np.array([2961.0, 842.0])
    tr = tl + (tr - tl) * 0.84
    dm = np.array([(tr - tl)[0] / 890.4, (tr - tl)[1] / 667.8])          # top edge in metres
    n = np.array([-dm[1], dm[0]]) / np.hypot(*dm) * 0.33                 # 0.40 m down the plate, toward the nose
    off = np.array([n[0] * 890.4, n[1] * 667.8])
    if off[0] < 0:
        off = -off
    q = [tuple(tl), tuple(tr), tuple(tr + off), tuple(tl + off)]
    pl, x0, y0 = warp_quad(bonnet_plate_img(), q)
    top.alpha_composite(pl, (x0, y0))


def rear_deck(top):
    """BEAST of the GREEN HELL graffiti across the rear deck (top view, nose right: text reads from the rear)."""
    f = font('segoeprb.ttf', 150)
    lines = [('BEAST', 1.0), ('of the', 0.55), ('GREEN HELL', 1.0)]
    ims = [text_img(t, font('segoeprb.ttf', int(150 * s)), WHITE, stroke=0) for t, s in lines]
    W = max(i.width for i in ims)
    H = sum(i.height for i in ims) + 20
    blk = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    y = 0
    for i in ims:
        blk.alpha_composite(i, ((W - i.width) // 2, y))
        y += i.height + 10
    blk = squash(blk, 667.8 / 890.4, axis=0)
    blk = blk.rotate(-90, expand=True, resample=Image.BICUBIC)     # read standing behind the car
    s = min(1000 / blk.height, 400 / blk.width)            # fit the deck between rear window and tail
    blk = blk.resize((int(blk.width * s), int(blk.height * s)), Image.LANCZOS)
    paste_c(top, blk, px('top', 0, 0, 1.95)[0], 768)
    # lime swoosh over each rear haunch
    d = ImageDraw.Draw(top)
    for sgn in (1, -1):
        pts = []
        for z in np.linspace(0.9, 2.2, 14):
            x = sgn * (0.98 - 0.25 * ((z - 0.9) / 1.3) ** 2)
            pts.append(px('top', x, 0, z))
        pts = [(a, b - 2048) for a, b in pts]
        d.line(pts, fill=GREEN, width=46, joint='curve')


def fender_accents(top):
    """lime dashes on the front wing louvres."""
    d = ImageDraw.Draw(top)
    for sgn in (1, -1):
        for k, z in enumerate((-1.55, -1.62)):
            a = px('top', sgn * 0.93, 0, z - 0.12)
            b = px('top', sgn * 0.80, 0, z + 0.06)
            d.line([(a[0], a[1] - 2048), (b[0], b[1] - 2048)], fill=LIME, width=20)


def compose():
    atlas = Image.new('RGBA', (S, S), GREEN + (255,))
    # sides
    geo = fy_remap(side_geometry())
    atlas.alpha_composite(geo, (0, 1024))
    atlas.alpha_composite(geo.transpose(Image.FLIP_LEFT_RIGHT), (0, 0))
    # top
    top = top_base()
    rear_deck(top)
    top.alpha_composite(roof_layer())
    top.alpha_composite(bonnet_layer())
    bonnet_plate(top)
    fender_accents(top)
    atlas.alpha_composite(top, (0, 2048))
    # rear face: black above the bumper, green bumper
    d = ImageDraw.Draw(atlas)
    x0, y0 = px('rear', -HX, 0.55)
    d.rectangle([2048, 3584, 4095, y0], fill=BLACK)
    star = squash(logo('c_Mercedes-Benz_Star_2022.png', width=120), FRONT_SQ)
    paste_c(atlas, star, *px('rear', 0, 0.86))
    for view in ('left', 'right'):
        side_decals(atlas, view)
    nose_decals(atlas)
    return atlas


if __name__ == '__main__':
    a = compose()
    a.convert('RGB').save(os.path.join(HERE, 'livery.png'))
    print('wrote livery.png')
