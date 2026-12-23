# GRT Grasser Racing Team #63 Lamborghini Huracan GT3 Evo, ORANGE1 livery, Blancpain GT Series 2019
# (as raced at the Paul Ricard 1000 km, 1 June 2019). Writes livery.png (4096 atlas).
# Run from anywhere: python -I make_livery.py. Sources and measurements: notes.md.
import os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
L, HY, HX, S = 2.3, 1.3, 1.15, 4096
RECT = {'right': (0, 0, 4096, 1024), 'left': (0, 1024, 4096, 1024), 'top': (0, 2048, 4096, 1536),
        'front': (0, 3584, 2048, 512), 'rear': (2048, 3584, 2048, 512)}
PPM = {'right': (890.43, 787.69), 'left': (890.43, 787.69), 'top': (890.43, 667.83),
       'front': (890.43, 393.85), 'rear': (890.43, 393.85)}  # (across, down) px per metre


GREEN = (28, 166, 6)
ORANGE = (238, 78, 0)
ORANGE_D = (206, 58, 0)      # tone-on-tone lettering on the engine cover
BLUE = (22, 90, 162)
DARK = (34, 36, 40)
GREY = (66, 68, 74)
WHITE = (250, 250, 248)
YEL = (255, 205, 0)
RED = (205, 22, 30)

FONT = 'C:/Windows/Fonts/'
def font(name, px): return ImageFont.truetype(FONT + name, int(px))

mask = np.array(Image.open('../templates/huracan/mask.png').convert('L'))
paint = mask == 255
# ---------- coordinates of every atlas pixel, per view ----------
def coords(view):
    x0, y0, w, h = RECT[view]
    u = (np.arange(w) + 0.5) / w
    v = (np.arange(h) + 0.5) / h
    U, V = np.meshgrid(u, v)
    if view == 'right': return {'z': L - 2 * L * U, 'y': HY * (1 - V)}
    if view == 'left': return {'z': -L + 2 * L * U, 'y': HY * (1 - V)}
    if view == 'top': return {'z': L - 2 * L * U, 'x': -HX + 2 * HX * V}
    if view == 'front': return {'x': HX - 2 * HX * U, 'y': HY * (1 - V)}
    if view == 'rear': return {'x': -HX + 2 * HX * U, 'y': HY * (1 - V)}

def to_px(view, a, b):
    """metres -> atlas px. side: (z, y); top: (z, x); front/rear: (x, y)."""
    x0, y0, w, h = RECT[view]
    if view == 'right': u, v = (L - a) / (2 * L), 1 - b / HY
    elif view == 'left': u, v = (L + a) / (2 * L), 1 - b / HY
    elif view == 'top': u, v = (L - a) / (2 * L), (b + HX) / (2 * HX)
    elif view == 'front': u, v = (HX - a) / (2 * HX), 1 - b / HY
    else: u, v = (a + HX) / (2 * HX), 1 - b / HY
    return x0 + u * w, y0 + v * h

# paint half-width per z (top view) and body top per z (side view)
zs = np.linspace(-L, L, 921)
def half_width(z):
    out = []
    for zz in np.atleast_1d(z):
        px = int(np.clip((L - zz) / (2 * L) * S, 0, S - 1))
        col = paint[2048:3584, px]
        ys = np.where(col)[0]
        out.append(max(abs(ys.min() / 1536 * 2 * HX - HX), abs(ys.max() / 1536 * 2 * HX - HX)) if len(ys) else 0)
    return np.array(out)
WP = half_width(zs)
def wp(z): return np.interp(z, zs, WP)

def interp_poly(pts, t):
    pts = np.array(sorted(pts), float)        # np.interp needs increasing x
    return np.interp(t, pts[:, 0], pts[:, 1])

def body_top(z):
    out = []
    for zz in np.atleast_1d(z):
        px = int(np.clip((L - zz) / (2 * L) * S, 0, S - 1))
        ys = np.where(paint[0:1024, px])[0]
        out.append((1 - ys.min() / 1024) * HY if len(ys) else 0)
    return np.array(out)
HS = body_top(zs)
def hs(z): return np.interp(z, zs, HS)


atlas = np.zeros((S, S, 3), np.float32)
atlas[:] = GREEN

def fill(view, region, colour):
    x0, y0, w, h = RECT[view]
    sub = atlas[y0:y0 + h, x0:x0 + w]
    sub[region] = colour

def load(p):
    return Image.open(p).convert('RGBA')

def recolour(im, rgb):
    a = np.array(im); a[..., 0:3] = rgb; return Image.fromarray(a)

def trim(im):
    bb = im.getbbox(); return im.crop(bb) if bb else im

def place(view, im, ca, cb, width_m=None, height_m=None, rot=0, slope=1.0):
    """Paste RGBA decal centred at (ca, cb) metres in a view. width/height in metres along the view's
    across/down axes before rotation; rot: PIL rotate degrees (applied first, sizes refer to the result)."""
    if rot: im = im.rotate(rot, expand=True, resample=Image.BICUBIC)
    ar = im.width / im.height
    if width_m is None: width_m = height_m * ar
    if height_m is None: height_m = width_m / ar
    pa, pd = PPM[view]
    wpx, hpx = max(1, int(round(width_m * pa))), max(1, int(round(height_m * pd * slope)))
    im = im.resize((wpx, hpx), Image.LANCZOS)
    cx, cy = to_px(view, ca, cb)
    x0, y0 = int(round(cx - wpx / 2)), int(round(cy - hpx / 2))
    arr = np.array(im).astype(np.float32)
    a = arr[..., 3:4] / 255
    ys0, xs0 = max(0, y0), max(0, x0)
    ys1, xs1 = min(S, y0 + hpx), min(S, x0 + wpx)
    sub = atlas[ys0:ys1, xs0:xs1]
    src = arr[ys0 - y0:ys1 - y0, xs0 - x0:xs1 - x0]
    aa = a[ys0 - y0:ys1 - y0, xs0 - x0:xs1 - x0]
    sub[:] = sub * (1 - aa) + src[..., :3] * aa

def text_img(s, fnt, rgb, pad=4, stroke=0):
    f = fnt
    bb = f.getbbox(s, stroke_width=stroke)
    im = Image.new('RGBA', (bb[2] - bb[0] + 2 * pad, bb[3] - bb[1] + 2 * pad), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((pad - bb[0], pad - bb[1]), s, font=f, fill=rgb + (255,), stroke_width=stroke, stroke_fill=rgb + (255,))
    return im


# ======================= base colour blocks =======================
FW = (-1.179, 0.352); RW = (1.359, 0.352)   # wheel centres (z, y) in livery space
def off_arch(z, y, r=0.44):
    return ((z - FW[0]) ** 2 + (y - FW[1]) ** 2 > r * r) & ((z - RW[0]) ** 2 + (y - RW[1]) ** 2 > r * r)

# orange cabin band: below the side windows from the door front edge, rising to the engine cover
ORANGE_LOW = [(-0.80, 0.600), (-0.2, 0.650), (0.4, 0.705), (0.75, 0.775), (0.95, 0.875), (1.3, 0.92), (1.7, 0.95), (2.3, 1.0)]
for view in ('right', 'left'):
    c = coords(view); z, y = c['z'], c['y']
    front_edge = -0.80 + (y - 0.60) * 0.35            # door front edge leans back slightly
    fill(view, (z >= front_edge) & (z < 1.72) & (y >= interp_poly(ORANGE_LOW, z)), ORANGE)
    # blue rear haunch: from just behind the side intake to the rear arch
    intake = 0.53 + (y - 0.20) * 0.63
    fill(view, (z >= intake) & (z <= 1.45) & (y >= 0.275) & (y <= interp_poly([(0.5, 0.645), (1.3, 0.675)], z)) & off_arch(z, y, 0.43), BLUE)
    # black lower rear quarter and side skirt
    fill(view, (z >= intake - 0.02) & (z <= 1.0) & (y < 0.275) & off_arch(z, y, 0.43), DARK)
    fill(view, (z > -0.80) & (z < 0.60) & (y < 0.185) & off_arch(z, y, 0.40), DARK)
    # blue lower front bumper from the nose to the front arch
    fill(view, (z < -1.56) & (y >= 0.20) & (y <= interp_poly([(-2.3, 0.45), (-1.56, 0.41)], z)) & off_arch(z, y, 0.43), BLUE)
    fill(view, (z < -1.95) & (y < 0.20), DARK)                                  # splitter lip
    fill(view, (z > 1.85) & (y < 0.30), DARK)                                   # diffuser sides

c = coords('top'); z, x = c['z'], c['x']; ax = np.abs(x); w = wp(z)
# roof + engine cover orange; rear fender crests stay green
edge = np.where(z < 0.55, w + 1, interp_poly([(0.55, 0.80), (0.95, 0.70), (2.3, 0.66)], z))
fill('top', (z > -0.47) & (z < 1.85) & (ax < edge), ORANGE)   # the tail's top edge stays green
# dark centre panel on the engine cover, between the louvre banks, down to the rear deck
fill('top', (z > 0.62) & (z < 1.97) & (ax < interp_poly([(0.62, 0.17), (1.55, 0.21), (2.3, 0.23)], z)), GREY)
# orange V stripes on the hood
SC = [(-0.93, 0.70), (-1.20, 0.615), (-1.45, 0.535), (-1.70, 0.445), (-1.90, 0.36), (-2.05, 0.30), (-2.40, 0.22)]
d = np.abs(ax - interp_poly(SC, z))
fill('top', (z < -0.90) & (d < 0.075), ORANGE)

fill('top', (z > 1.97), DARK)                                  # rear wing (black) and the deck under it
for view in ('right', 'left'):
    c = coords(view); z, y = c['z'], c['y']
    fill(view, (z > 1.55) & (y > 0.99), DARK)                     # swan-neck wing mounts
    fill(view, (z > 1.93) & (y > 0.97), GREEN)                    # wing end plates

c = coords('front'); x, y = c['x'], c['y']; ax = np.abs(x)
fill('front', (ax > interp_poly([(0.12, 0.42), (0.40, 0.40)], y)) & (y >= 0.11) & (y <= interp_poly([(0.40, 0.36), (0.95, 0.44)], ax)), BLUE)
fill('front', (y < 0.11), DARK)
cl = interp_poly([(0.30, 0.20), (0.47, 0.29)], y)
fill('front', (np.abs(ax - cl) < 0.072) & (y > 0.30) & (y < 0.47), ORANGE)
fill('front', (y > 0.44) & (y < 0.76) & (ax > 0.06) & (ax < 0.47), DARK)        # inner faces of the hood vents

c = coords('rear'); x, y = c['x'], c['y']; ax = np.abs(x)
fill('rear', (y < 0.33), DARK)
fill('rear', (y > 1.02), DARK)                              # wing

# ======================= decals =======================
def key_white(im):
    """White-on-anything logo -> white RGBA, alpha from whiteness."""
    a = np.array(im.convert('RGB')).astype(np.float32)
    m = np.clip((a.min(-1) - 150) / 90, 0, 1)
    out = np.zeros(a.shape[:2] + (4,), np.uint8); out[..., :3] = 255; out[..., 3] = (m * 255).astype(np.uint8)
    return trim(Image.fromarray(out))

zf = key_white(Image.open('art/zf.png'))
brose = trim(load('logos/brose.png'))
brose = trim(brose.crop((0, 0, brose.width, int(brose.height * 0.68))))       # word only
brose_w = recolour(brose, (255, 255, 255))
blancpain = trim(load('logos/blancpain.png'))
pirelli_k = trim(load('logos/pirelli.png'))
lambo = trim(load('logos/lambo.png'))
lambo = trim(lambo.crop((0, 0, lambo.width, int(lambo.height * 0.70))))

def boxed(im, bg, fg, pad=0.12, ar=None):
    im = recolour(im, fg); w, h = im.size
    bw, bh = int(w * (1 + 2 * pad)), int(h + 2 * pad * w * 0.5)
    if ar: bw = max(bw, int(bh * ar))
    out = Image.new('RGBA', (bw, bh), bg + (255,)); out.alpha_composite(im, ((bw - w) // 2, (bh - h) // 2)); return out
pirelli = boxed(pirelli_k, YEL, RED, 0.08)
omp = boxed(text_img('OMP', font('ariblk.ttf', 200), (0, 0, 0)), YEL, (20, 20, 20), 0.15)

def brose_tag(sub='Excellence in Mechatronics'):
    t = text_img(sub, font('arial.ttf', 70), (255, 255, 255))
    bw = brose_w.resize((1000, int(1000 * brose_w.height / brose_w.width)), Image.LANCZOS)
    t = t.resize((int(1000 * 0.86), int(t.height * 1000 * 0.86 / t.width)), Image.LANCZOS)
    out = Image.new('RGBA', (1000, bw.height + t.height + 20), (0, 0, 0, 0))
    out.alpha_composite(bw, (0, 0)); out.alpha_composite(t, (0, bw.height + 20)); return out
brose_t = brose_tag()

def number_board(num='63'):
    W, H = 900, 980
    im = Image.new('RGBA', (W, H), (255, 255, 255, 255)); d = ImageDraw.Draw(im)
    d.rectangle((6, 6, W - 7, H - 7), outline=(30, 30, 30, 255), width=8)
    bp = recolour(blancpain, (25, 25, 30)).resize((640, int(640 * blancpain.height / blancpain.width)), Image.LANCZOS)
    im.alpha_composite(bp, ((W - bp.width) // 2, 40))
    t = text_img(num, font('arialbd.ttf', 600), (18, 18, 20))
    t = t.resize((760, int(t.height * 760 / t.width * 1.05)), Image.LANCZOS)
    im.alpha_composite(t, ((W - t.width) // 2, 200))
    d.rectangle((40, H - 190, 300, H - 60), fill=(200, 20, 30, 255))
    s = text_img('SRO', font('arialbd.ttf', 100), (255, 255, 255)); im.alpha_composite(s, (170 - s.width // 2, H - 125 - s.height // 2))
    p = text_img('PRO', font('arialbd.ttf', 170), (18, 18, 20)); im.alpha_composite(p, (W - 60 - p.width, H - 125 - p.height // 2))
    return im
board = number_board()

def bio_circle(rgb=(255, 255, 255)):
    W, H = 1400, 760
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    box = (330, 20, 1070, 740); col = rgb + (255,)
    d.arc(box, 200, 335, fill=col, width=46)      # upper arrow
    d.arc(box, 20, 155, fill=col, width=46)       # lower arrow
    import math
    cx, cy, rx, ry = 700, 380, 370, 360
    for ang, sgn in ((335, 1), (155, 1)):
        a = math.radians(ang); px, py = cx + rx * math.cos(a), cy + ry * math.sin(a)
        tx, ty = -math.sin(a), math.cos(a)        # tangent (direction of increasing angle)
        nx, ny = math.cos(a), math.sin(a)
        L1 = 90
        d.polygon([(px + tx * L1, py + ty * L1), (px + nx * 70 - tx * 10, py + ny * 70 - ty * 10), (px - nx * 70 - tx * 10, py - ny * 70 - ty * 10)], fill=col)
    t = text_img('BIO-CIRCLE', font('ariblk.ttf', 230), rgb)
    t = t.resize((W - 20, int(t.height * (W - 20) / t.width)), Image.LANCZOS)
    im.alpha_composite(t, (10, H // 2 - t.height // 2))
    return trim(im)
bioc = bio_circle()

def orange1(rgb=(70, 22, 8), ring=(225, 50, 20), sub=True):
    f = font('arialbd.ttf', 300)
    t = text_img('RANGE1', f, rgb)
    hgt = t.height
    r = Image.new('RGBA', (hgt, hgt), (0, 0, 0, 0)); ImageDraw.Draw(r).ellipse((8, 8, hgt - 8, hgt - 8), outline=ring + (255,), width=int(hgt * 0.17))
    W = r.width + t.width + 10
    im = Image.new('RGBA', (W, int(hgt * 1.45) if sub else hgt), (0, 0, 0, 0))
    im.alpha_composite(r, (0, 0)); im.alpha_composite(t, (r.width + 10, 0))
    if sub:
        s = text_img('ELECTRIC MOTORS', font('arialbd.ttf', 90), rgb); s = s.resize((int(W * 0.62), int(s.height * W * 0.62 / s.width)), Image.LANCZOS)
        im.alpha_composite(s, (W - s.width - 10, hgt + 8))
    return trim(im)
o1 = orange1()
o1_w = orange1((255, 255, 255), (255, 255, 255), False)

fastron = text_img('Fastron', font('arialbi.ttf', 300), (255, 255, 255))
grasser = text_img('GRASSER-RACING.COM', font('arialbd.ttf', 200), (255, 255, 255))
labio = text_img('LA BIOSTHETIQUE', font('arialbd.ttf', 120), (255, 255, 255))

def grt_emblem():
    W, H = 1600, 700
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cx, cy = W // 2, H // 2
    d.ellipse((cx - 330, cy - 250, cx + 330, cy + 250), outline=(255, 255, 255, 255), width=48)
    d.ellipse((cx - 250, cy - 180, cx + 250, cy + 180), outline=(30, 26, 24, 255), width=46)
    for s in (-1, 1):                                  # feathered wings
        for i in range(7):
            x0 = cx + s * (370 + i * 52); yy = cy - 120 + i * 22
            d.polygon([(x0, yy), (x0 + s * 40, yy - 150 + i * 14), (x0 + s * 62, yy - 140 + i * 14), (x0 + s * 22, yy + 40)], fill=(30, 26, 24, 255))
    return trim(im)
grt = grt_emblem()

# ---- sides ----
for view in ('right', 'left'):
    place(view, board, -0.40, 0.415, width_m=0.40, height_m=0.44)
    place(view, bioc, 0.16, 0.48, width_m=0.64)
    place(view, o1, -0.08 if view == 'right' else -0.10, 0.715, width_m=0.42)
    place(view, fastron, 1.34, 0.80, width_m=0.54)
    place(view, zf, 0.90, 0.47, width_m=0.25)
    place(view, brose_t, 0.80, 0.205, width_m=0.36)
    place(view, grasser, -0.20, 0.135, width_m=0.82)
    place(view, zf, -2.02, 0.31, width_m=0.17)
    place(view, brose_w, -1.98, 0.48, width_m=0.22)
    place(view, omp, -1.62, 0.245, width_m=0.13)
    place(view, pirelli, -1.80, 0.14, width_m=0.22)
    place(view, labio, -1.20, 0.73, width_m=0.38)
    place(view, omp, 1.95, 0.52, width_m=0.12)
    place(view, pirelli, 1.95, 0.41, width_m=0.20)

# ---- top ----
place('top', grt, 0.12, 0.0, width_m=0.62, rot=90)
place('top', bioc.rotate(90, expand=True), -1.88, 0.0, width_m=0.115, height_m=0.34)
place('top', board.rotate(90 - 18, expand=True, resample=Image.BICUBIC), -1.83, 0.47, width_m=0.36)
# ORANGE1 running down the car-left stripe, read from the front
place('top', o1_w.rotate(90 + 17, expand=True, resample=Image.BICUBIC), -1.40, -0.555, height_m=0.40)
# tone-on-tone ORANGE1 on the engine cover sides, read from the sides
big = orange1(ORANGE_D, ORANGE_D, False)
place('top', big, 1.30, 0.42, width_m=0.95)
place('top', big.rotate(180), 1.30, -0.42, width_m=0.95)

pert = text_img('PERTAMINA', font('ariblk.ttf', 300), (255, 255, 255))
place('top', pert.rotate(-90, expand=True), 2.205, 0.0, width_m=0.075, height_m=1.30)   # rear half of the wing chord: clear of the bumper (paint ends z 2.15)
end = text_img('HURACAN GT3 EVO', font('arialbd.ttf', 160), (255, 255, 255))
for view in ('right', 'left'): place(view, end, 2.10, 1.10, width_m=0.30)

# ---- front ----
place('front', zf, 0.70, 0.27, width_m=0.19)
place('front', zf, -0.70, 0.27, width_m=0.19)
place('front', brose_t, 0.62, 0.465, width_m=0.25)
place('front', brose_t, -0.62, 0.465, width_m=0.25)
place('front', pirelli, 0.80, 0.14, width_m=0.22)
place('front', pirelli, -0.80, 0.14, width_m=0.22)

# ---- rear ----
place('rear', brose_t, -0.70, 0.48, width_m=0.28)
place('rear', brose_t, 0.70, 0.48, width_m=0.28)
place('rear', pirelli, -0.80, 0.385, width_m=0.20)
place('rear', pirelli, 0.80, 0.385, width_m=0.20)
place('rear', text_img('63', font('arialbd.ttf', 300), YEL), -0.30, 0.875, height_m=0.08)
place('rear', recolour(lambo, (15, 15, 15)), 0.06, 0.875, width_m=0.26)
place('rear', boxed(text_img('PRO', font('arialbd.ttf', 200), (0, 0, 0)), (255, 255, 255), (15, 15, 15), 0.10), 0.36, 0.875, height_m=0.065)

out = Image.fromarray(np.clip(atlas, 0, 255).astype(np.uint8))
out.save('livery.png')
print('wrote livery.png')
