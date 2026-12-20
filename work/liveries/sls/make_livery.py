# Black Falcon #9 Mercedes SLS AMG GT3, winner of the 2013 Nürburgring 24 Hours.
# Writes work/liveries/sls/livery.png (4096 atlas). Run from this folder: python -I make_livery.py
# Sources and measurements: notes.md. Geometry: ../README.md (atlas layout, livery space in metres).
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

WHITE = (244, 244, 241)
RED = (206, 28, 12)
YELLOW = (255, 196, 0)
BLACK = (22, 24, 30)
ZBLUE = (33, 103, 174)
NAVY = (28, 36, 72)

FONT = 'C:/Windows/Fonts/'
def font(name, px): return ImageFont.truetype(FONT + name, int(px))

mask = np.array(Image.open('../templates/sls/mask.png').convert('L'))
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

D_SOLID, D_FADE, DOT = 0.15, 0.11, 0.022  # metres: solid part, fade length, dot pitch
def halftone(a, b, d):
    """True where the band is red: solid for d < D_SOLID, then red dots shrinking to nothing over D_FADE.
    (a, b) are surface coordinates in metres for the dot grid; d is the distance from the band's lower edge."""
    t = np.clip((d - D_SOLID) / D_FADE, 0, 1)
    ga, gb = a / DOT, b / DOT
    fa, fb = ga - np.round(ga), gb - np.round(gb)
    r = np.sqrt(fa * fa + fb * fb)            # 0 at a dot centre, ~0.707 at the cell corner
    cover = 0.75 * (1 - t) ** 0.8            # red dot radius in cells; >0.707 means solid
    return (d < D_SOLID) | ((d <= D_SOLID + D_FADE) & (r < cover))

atlas = np.zeros((S, S, 3), np.float32)
atlas[:] = WHITE

def fill(view, region, colour):
    x0, y0, w, h = RECT[view]
    sub = atlas[y0:y0 + h, x0:x0 + w]
    sub[region] = colour

# ---------- base colour blocks ----------
# Red front band: fender crest -> over and outboard of the headlight -> under the headlight around the fog
# lamp -> red lip across the bottom of the front. Rear band: rear fender crest to the tail light.
FRONT_LOWER = [(-0.40, 0.80), (-0.9, 0.735), (-1.3, 0.69), (-1.55, 0.655), (-1.68, 0.635),
               (-1.80, 0.610), (-1.87, 0.50), (-1.91, 0.32), (-1.94, 0.10)]
REAR_LOWER = [(0.70, 0.812), (1.0, 0.79), (1.4, 0.75), (1.7, 0.71), (2.0, 0.675), (2.2, 0.665)]
REAR_UPPER = [(0.70, 0.845), (0.95, 0.875), (1.4, 0.90), (1.75, 0.90), (2.2, 0.90)]
for view in ('right', 'left'):
    c = coords(view); z, y = c['z'], c['y']
    zl = np.array(FRONT_LOWER)
    # front band: above the lower edge (as a function of z) for z in [-1.80,-0.40]; ahead of the edge below
    low = np.interp(z, zl[:6, 0][::-1], zl[:6, 1][::-1])
    above = (z <= -0.40) & (z >= -1.80) & (y >= low) & (y < 0.93)
    ahead = (z < -1.80) & (z <= np.interp(y, zl[5:, 1][::-1], zl[5:, 0][::-1]))
    taper = (z > -0.55) & (y > 0.86)  # keep the A-pillar foot white
    fade = above & (z > -1.70)
    fill(view, (above | ahead) & ~taper & ~fade, RED)
    fill(view, fade & ~taper & halftone(z, y, y - low), RED)
    rl = (z >= 0.70) & (y >= np.interp(z, *np.array(REAR_LOWER).T)) & (y <= np.interp(z, *np.array(REAR_UPPER).T))
    fill(view, rl, RED)

c = coords('top'); z, x = c['z'], c['x']; ax = np.abs(x)
w = wp(z)
band = interp_poly([(-0.40, 0.04), (-0.55, 0.13), (-0.9, 0.19), (-1.5, 0.22), (-1.75, 0.28), (-1.95, 0.40), (-2.3, 0.45)], z)
front_red = (z <= -0.40) & (ax >= w - band) & ~((z < -1.75) & (ax < interp_poly([(-2.3, 0.86), (-1.95, 0.84), (-1.75, 0.70)], z)))
# along the fender the band is solid at its lower edge and fades to white in a halftone toward the hood
zl = np.array(FRONT_LOWER)
dist = (hs(z) - np.interp(z, zl[:6, 0][::-1], zl[:6, 1][::-1])) + (w - ax)  # surface distance from the lower edge
fender = (z > -1.70) & (z <= -0.40)
front_red = (front_red & ~fender) | (fender & (ax >= w - 0.30) & halftone(z, x, dist))
rear_band = interp_poly([(0.70, 0.02), (1.0, 0.06), (1.5, 0.11), (1.9, 0.15), (2.3, 0.15)], z)
rear_red = (z >= 0.70) & (ax >= w - rear_band)
fill('top', front_red | rear_red, RED)
# yellow centre band: hood (windscreen base to the hood front), roof, rear deck
hood = (z <= -0.40) & (z >= -1.80) & (ax <= interp_poly([(-1.80, 0.27), (-0.40, 0.40)], z))
roof = (z >= -0.05) & (z <= 1.10) & (ax <= 0.30)
deck = (z >= 1.50) & (z <= 2.02) & (ax <= 0.34)
fill('top', hood | roof | deck, YELLOW)

c = coords('front'); x, y = c['x'], c['y']; ax = np.abs(x)
inner = np.interp(y, [0.24, 0.36, 0.60], [0.52, 0.55, 0.63])
fr = ((y >= 0.24) & (y <= 0.605) & (ax >= inner)) | ((ax >= 0.90) & (y <= 0.84) & (y >= 0.24)) | \
     ((ax >= 0.62) & (y >= 0.70) & (y <= 0.84)) | ((y >= 0.215) & (y <= 0.30))
fill('front', fr, RED)

c = coords('rear'); x, y = c['x'], c['y']; ax = np.abs(x)
fill('rear', (ax >= 0.86) & (y >= 0.70) & (y <= 0.86), RED)
fill('rear', (ax <= 0.33) & (y >= 0.86), YELLOW)

# dark sill: grey at the front wheel fading to black ahead of the rear wheel, slanted rear edge
for view in ('right', 'left'):
    c = coords(view); z, y = c['z'], c['y']
    top_edge = np.interp(z, [-0.9, 0.8], [0.285, 0.322])
    rear_edge = np.interp(y, [0.05, 0.33], [0.86, 0.74])
    sill = (z >= -0.92) & (z <= rear_edge) & (y <= top_edge)
    t = np.clip((z + 0.9) / 1.0, 0, 1)[..., None]
    grey = np.array((178, 182, 186), np.float32) * (1 - t) + np.array((20, 20, 22), np.float32) * t
    x0, y0, w, h = RECT[view]
    sub = atlas[y0:y0 + h, x0:x0 + w]
    sub[sill] = np.broadcast_to(grey, sub.shape)[sill]

# mirrors red (side, top, front, rear views; only the mirror shells)
for view in ('right', 'left'):
    c = coords(view); fill(view, (c['z'] > -0.36) & (c['z'] < 0.0) & (c['y'] > 0.875) & (c['y'] < 1.01), RED)
c = coords('top'); fill('top', (np.abs(c['x']) > 0.985) & (c['z'] > -0.40) & (c['z'] < 0.02), RED)
for view in ('front', 'rear'):
    c = coords(view); fill(view, (np.abs(c['x']) > 0.97) & (c['y'] > 0.84) & (c['y'] < 1.0), RED)

# ---------- decals ----------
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

# logos
porta = trim(load('logos/porta_old.png'))
dpost = load('art/dpost.png')
dp = np.array(dpost)
horn = trim(Image.fromarray(dp[:, int(dp.shape[1] * 0.72):]))
horn = recolour(trim(Image.fromarray(np.where((np.array(horn)[..., 0:3].sum(-1, keepdims=True) < 200) & (np.array(horn)[..., 3:4] > 128), np.array(horn), 0).astype(np.uint8))), BLACK)
zur = trim(load('art/zurich.png'))
zur_w = recolour(zur, (255, 255, 255))
dunlop = trim(load('art/dunlop2.png'))
falken = trim(load('art/falken.png'))
bil = trim(load('logos/bilstein.png'))
fu = np.array(load('logos/fuchs_claim.png')); fu[..., 3] = np.clip((765 - fu[..., :3].astype(int).sum(-1)) * 2, 0, 255)  # white background -> transparent
fu = Image.fromarray(fu); fu = trim(fu.crop((int(fu.width * 0.44), 0, fu.width, fu.height)))
fuchs = recolour(fu, BLACK)
bfw = trim(load('art/bf_wordmark.png'))

def number_panel(num='9'):
    """ADAC Zurich 24h-Rennen number board, 0.55 x 0.50 m, at 1000 px/m."""
    W, H = 550, 500
    im = Image.new('RGBA', (W, H), (255, 255, 255, 255)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W - 1, H - 1), outline=ZBLUE + (255,), width=8)
    d.rectangle((0, 0, 78, H), fill=ZBLUE + (255,))           # left strip
    d.rectangle((0, 0, W, 190), fill=ZBLUE + (255,))          # Zurich top
    d.rectangle((96, 14, W - 16, 176), outline=(255, 255, 255, 255), width=3)
    z = zur_w.resize((int(zur_w.width * 150 / zur_w.height), 150), Image.LANCZOS)
    im.alpha_composite(z, (W - 30 - z.width, 22))
    side = text_img('ADAC NORDRHEIN', font('arialbd.ttf', 50), (255, 255, 255)).rotate(-90, expand=True)
    side = side.resize((side.width, min(side.height, H - 30)), Image.LANCZOS)
    im.alpha_composite(side, (39 - side.width // 2, 15))
    d.rectangle((88, 408, W - 12, H - 12), outline=ZBLUE + (255,), width=4)
    for i, s in enumerate(('NÜRBURGRING', 'NORDSCHLEIFE')):
        t = text_img(s, font('arialbd.ttf', 34), ZBLUE)
        t = t.resize((int(t.width * 0.95), t.height), Image.LANCZOS)
        im.alpha_composite(t, (100, 410 + i * 38))
    n = text_img(num, font('arialbd.ttf', 260), (10, 10, 12), pad=0)
    n = n.resize((int(n.width * 0.78), 200), Image.LANCZOS)
    im.alpha_composite(n, (78 + (W - 78 - n.width) // 2, 198))
    return im
panel = number_panel('9')

# ---- sides (same z on both sides; text reads normally on each) ----
for view in ('right', 'left'):
    place(view, panel, -0.525, 0.535, width_m=0.55, height_m=0.50)
    place(view, falken, -0.98, 0.665, width_m=0.36)
    # porta on the door with "möbel & mehr" under it
    place(view, porta, 0.43, 0.675, width_m=0.88)
    mm = text_img('möbel & mehr', font('arialbd.ttf', 120), NAVY)
    place(view, mm, 0.50 if view == 'left' else 0.36, 0.535, width_m=0.48)
    # sill text, white fading to grey toward the front
    st = text_img('BLACK-FALCON.COM', font('times.ttf', 200), (255, 255, 255))
    a = np.array(st).astype(np.float32); g = np.linspace(0.45, 1.0, a.shape[1])
    if view == 'right': g = g[::-1]  # nose is at image right on the right view
    a[..., 0:3] = (np.array((150, 152, 156)) * (1 - g[None, :, None]) + np.array((246, 246, 246)) * g[None, :, None])
    st = Image.fromarray(a.astype(np.uint8))
    place(view, st, 0.06, 0.205, width_m=0.84)
    # Dunlop strip at the sill's rear end
    place(view, dunlop, 0.68, 0.285, width_m=0.30)
    # front bumper side: Fuchs, Bilstein; nose corner Dunlop; rear bumper: Fuchs, Bilstein, Dunlop
    place(view, fuchs, -1.635, 0.505, width_m=0.13)
    place(view, bil, -1.71, 0.425, width_m=0.15)
    place(view, dunlop, -2.0, 0.195, width_m=0.20)
    place(view, fuchs, 1.62, 0.535, width_m=0.12)
    place(view, bil, 1.64, 0.435, width_m=0.15)
    place(view, dunlop, 1.85, 0.57, width_m=0.20)

# ---- top: hood, roof, deck ----
place('top', horn, -1.10, 0.0, width_m=0.30, height_m=0.44, rot=90)  # reads from the front
place('top', panel, -0.86, 0.56, width_m=0.36, height_m=0.48, rot=90)
place('top', porta, -1.915, 0.15, width_m=0.21, rot=90)
# BLACK FALCON wordmark between the hood shut line and the grille (a top-view surface, see probe-front.png)
place('top', bfw, -2.062, -0.14, height_m=1.06, rot=90)  # falcon on the centreline, as on the car
for side, names in ((1, ('B. SCHNEIDER  D', 'J. BLEEKEMOLEN  NL')), (-1, ('N. THIIM  DK', 'S. EDWARDS  GB'))):
    for i, s in enumerate(names):
        t = text_img(s, font('arialbd.ttf', 80), BLACK)
        place('top', t, 0.48, side * (0.40 + 0.07 * i), width_m=0.34, rot=0 if side > 0 else 180)
place('top', horn, 1.75, 0.0, width_m=0.26, height_m=0.38, rot=-90)

# ---- front ----
place('front', bil, 0.33, 0.258, width_m=0.16)
place('front', dunlop, -0.70, 0.28, width_m=0.26)
place('front', dunlop, 0.86, 0.33, width_m=0.16)

# ---- rear ----
place('rear', horn, 0.0, 0.91, width_m=0.22, height_m=0.085)
place('rear', bfw, 0.0, 0.50, width_m=0.80, slope=0.9)
place('rear', dunlop, -0.70, 0.50, width_m=0.26)
place('rear', dunlop, 0.70, 0.50, width_m=0.26)
place('rear', bil, 0.0, 0.40, width_m=0.22)

out = Image.fromarray(np.clip(atlas, 0, 255).astype(np.uint8))
out.save('livery.png')
print('wrote livery.png')
