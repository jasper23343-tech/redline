"""Bentley Continental GT3 #7, Bathurst 12 Hour 2020 (Bentley Team M-Sport). Writes livery.png (4096^2 atlas).
Body colour is a function of 3D livery-space position so all views agree. Run: python -I make.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LG = os.path.join(HERE, 'logos')
S = 4096
L, HY, HX = 2.3, 1.3, 1.15
PXM, PYM = 890.43, 787.69
R = dict(right=(0, 0, 4096, 1024), left=(0, 1024, 4096, 1024), top=(0, 2048, 4096, 1536),
         front=(0, 3584, 2048, 512), rear=(2048, 3584, 2048, 512))

def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def hash2(i, j, seed=0):
    h = (i * 374761393 + j * 668265263 + seed * 2147483647) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    h = h ^ (h >> 16)
    return (h & 0xFFFF) / 65535.0

def coords(view):
    x0, y0, w, h = R[view]
    u = (np.arange(w) + .5) / w
    v = (np.arange(h) + .5) / h
    U, V = np.meshgrid(u, v)
    if view == 'right':   return np.full_like(U, .95), HY * (1 - V), L - 2 * L * U
    if view == 'left':    return np.full_like(U, -.95), HY * (1 - V), -L + 2 * L * U
    if view == 'top':     return -HX + 2 * HX * V, np.full_like(U, 1.1), L - 2 * L * U
    if view == 'front':   return HX - 2 * HX * U, HY * (1 - V), np.full_like(U, -2.1)
    return -HX + 2 * HX * U, HY * (1 - V), np.full_like(U, 2.2)

GREEN = np.array([62, 190, 34], float)
LIME = np.array([120, 215, 40], float)
BRIGHT = np.array([88, 214, 44], float)
DARK = np.array([40, 54, 56], float)
DGREEN = np.array([24, 58, 34], float)

def body(view):
    x, y, z = coords(view)
    ax = np.abs(x)
    # unwrapped height parameter t: up the side, then across the roof/bonnet
    if view in ('right', 'left'):
        t = y
    elif view == 'top':
        t = 1.05 + (0.95 - ax)
    else:  # front / rear: sides of the nose/tail
        t = np.where(y > 0.0, np.minimum(y, 1.05), 0) + np.where(y > 1.0, 0, 0)
        t = y
    s = z
    # transition centre moves forward over the roof / bonnet
    over = sstep(1.0, 1.35, t)
    zc = -0.05 - over * 1.0
    # side lower sill goes dark earlier
    zc = zc - sstep(0.30, 0.0, y) * (1 - over) * 0.9
    w = 1.25
    D = sstep(zc - w, zc + w, s - 0.3 * (t - 0.5) * (1 - over))
    sill = sstep(0.33, 0.12, y) * sstep(-0.95, -0.5, s) * (1 - over)
    D = np.maximum(D, sill)
    if view in ('right', 'left'):
        D = np.minimum(D, 1 - 0.10 * sstep(0.35, 0.8, y) * (1 - sstep(1.5, 2.2, s)))
    if view == 'top':
        D = np.minimum(D, 1 - 0.07 * (1 - sstep(0.4, 2.2, s)))
    # nose and tail ends
    D = np.where(view == 'front', 0.0, D) if view == 'front' else D
    if view == 'rear':
        D = np.ones_like(D)
    # diamonds: 45 degree cells
    out = np.zeros(x.shape + (3,))
    def layer(c, seed, Dloc, inner):
        a = (s + t) / c
        b = (s - t) / c
        ia, ib = np.floor(a), np.floor(b)
        fa, fb = a - ia, b - ib
        hv = hash2(ia.astype(np.int64), ib.astype(np.int64), seed)
        dark = hv < Dloc
        inside = (np.abs(fa - .5) < inner) & (np.abs(fb - .5) < inner)
        return dark, inside, hv
    c1 = 0.075
    dark1, in1, hv1 = layer(c1, 1, D, 0.43)
    # finer layer near the extremes
    dark2, in2, hv2 = layer(c1 / 2, 7, D, 0.40)
    fine = (D < 0.28) | (D > 0.72)
    dark = np.where(fine, dark2, dark1)
    inside = np.where(fine, in2, in1)
    hv = np.where(fine, hv2, hv1)
    maj_dark = D > 0.5
    # base colours
    gcol = GREEN[None, None, :] * np.ones(x.shape + (1,))
    # lighter lime across nose & bonnet front, deeper on the doors
    lm = sstep(-0.2, -1.9, s) * 0.55
    gcol = gcol * (1 - lm[..., None]) + BRIGHT * lm[..., None]
    shade = (0.92 + 0.16 * hv)[..., None]
    dcol = DARK[None, None, :] * (0.96 + 0.08 * hv2[..., None])
    dgc = DGREEN[None, None, :] * (0.8 + 0.5 * hv[..., None])
    greenspeck = BRIGHT[None, None, :] * (0.9 + 0.2 * hv[..., None])
    base = np.where(maj_dark[..., None], dcol, gcol)
    cell_dark = np.where(maj_dark[..., None], dcol, dgc)
    cell_green = np.where(maj_dark[..., None], greenspeck, gcol)
    cell = np.where(dark[..., None], cell_dark, cell_green)
    out = np.where(inside[..., None], cell, base)
    # fade green specks away on the dark rear half
    return out, D

def side_arr(view):
    img, D = body(view)
    return img

def build_body():
    A = np.zeros((S, S, 3), np.uint8)
    for v in R:
        x0, y0, w, h = R[v]
        c, _ = body(v)
        A[y0:y0 + h, x0:x0 + w] = np.clip(c, 0, 255).astype(np.uint8)
    return Image.fromarray(A)

# ---- decals --------------------------------------------------------------
def font(name, size):
    return ImageFont.truetype('C:/Windows/Fonts/' + name, int(size))

def mk_text(text, fnt, fill, pad=0):
    d = ImageDraw.Draw(Image.new('RGBA', (8, 8)))
    bb = d.textbbox((0, 0), text, font=fnt)
    im = Image.new('RGBA', (bb[2] - bb[0] + 2 * pad, bb[3] - bb[1] + 2 * pad), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((pad - bb[0], pad - bb[1]), text, font=fnt, fill=fill)
    return im

def place(atlas, view, im, cz, cy, wm, hm=None, rot=0, cx=None, flipx=False):
    """Place RGBA decal with physical width wm (m) (height from aspect or hm) centred at (z=cz, y=cy)
    on a side view; for top view use cx (x) instead of cy."""
    x0, y0, w, h = R[view]
    if view in ('right', 'left'):
        pw, ph = PXM, PYM
        px = x0 + ((L - cz) / (2 * L) if view == 'right' else (L + cz) / (2 * L)) * w
        py = y0 + (1 - cy / HY) * h
    elif view == 'top':
        pw, ph = PXM, 668.0
        px = x0 + (L - cz) / (2 * L) * w
        py = y0 + (cx + HX) / (2 * HX) * h
    elif view == 'front':
        pw, ph = 394.0 * 1.0, 394.0
        px = x0 + (HX - cz) / (2 * HX) * w   # cz is x here
        py = y0 + (1 - cy / HY) * h
    else:
        pw, ph = 394.0, 394.0
        px = x0 + (cz + HX) / (2 * HX) * w
        py = y0 + (1 - cy / HY) * h
    ow, oh = im.size
    aspect = oh / ow
    Wp = wm * pw
    if hm is None: hm = wm * aspect
    Hp = hm * ph
    d = im.resize((max(1, int(Wp)), max(1, int(Hp))), Image.LANCZOS)
    if flipx: d = d.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: d = d.rotate(rot, expand=True, resample=Image.BICUBIC)
    layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    layer.paste(d, (int(px - d.size[0] / 2), int(py - d.size[1] / 2)))
    # clip to view rect
    clip = Image.new('L', (S, S), 0)
    ImageDraw.Draw(clip).rectangle([x0, y0, x0 + w - 1, y0 + h - 1], fill=255)
    a = layer.getchannel('A')
    from PIL import ImageChops
    layer.putalpha(ImageChops.multiply(a, clip))
    atlas.alpha_composite(layer)

def logo(name, tint=None):
    im = Image.open(os.path.join(LG, name)).convert('RGBA')
    bb = im.getbbox(); im = im.crop(bb)
    return im

def rrect(w, h, r, fill, outline=None, ow=0):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=fill, outline=outline, width=ow)
    return im

WHITE = (255, 255, 255, 255)
BLACK = (14, 14, 14, 255)

def number_panel(num='7', pro=True):
    W, H = 600, 700
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, W - 1, H - 1], 26, fill=WHITE)
    f = font('ariblk.ttf', 560)
    bb = d.textbbox((0, 0), num, font=f)
    d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], 20 - bb[1]), num, font=f, fill=BLACK)
    if pro:
        f2 = font('arialbd.ttf', 120)
        bb = d.textbbox((0, 0), 'PRO', font=f2)
        d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], 560 - bb[1]), 'PRO', font=f2, fill=BLACK)
    return im

def meguiars():
    W, H = 700, 150
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, W - 1, H - 1], 14, fill=(250, 200, 0, 255))
    f = font('ariblk.ttf', 96)
    t = "MEGUIAR'S"
    bb = d.textbbox((0, 0), t, font=f)
    d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], (H - (bb[3] - bb[1])) / 2 - bb[1]), t, font=f, fill=(10, 10, 10, 255))
    return im

def mobil1():
    m = logo('mobil_white.png')
    h = m.size[1]
    f = font('ariblk.ttf', int(h * 1.45))
    one = mk_text('1', f, WHITE)
    # outline box around the 1 like the real logo: simple white numeral
    W = m.size[0] + one.size[0] + int(h * 0.25)
    im = Image.new('RGBA', (W, max(h, one.size[1])), (0, 0, 0, 0))
    im.alpha_composite(m, (0, (im.size[1] - h) // 2))
    im.alpha_composite(one, (m.size[0] + int(h * 0.25), (im.size[1] - one.size[1]) // 2))
    return im

def pirelli_decal():
    p = logo('pirelli.png')
    W = 900
    im = Image.new('RGBA', (W, 230), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, W - 1, 229], 10, fill=(255, 215, 0, 255))
    pr = p.resize((760, int(760 * p.size[1] / p.size[0])), Image.LANCZOS)
    # logo is black on transparent
    im.alpha_composite(pr, ((W - pr.size[0]) // 2, (230 - pr.size[1]) // 2))
    return im

def bp_logo():
    S2 = 400
    im = Image.new('RGBA', (S2, S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([0, 0, S2 - 1, S2 - 1], fill=WHITE)
    cx = cy = S2 / 2
    import math
    # helios: concentric green/yellow rays
    cols = [(0, 153, 0), (140, 198, 63), (255, 221, 0), (140, 198, 63), (0, 153, 0)]
    for k in range(14):
        a = 2 * math.pi * k / 14
        for r, col in ((170, (0, 140, 40)), (115, (150, 200, 40)), (60, (255, 220, 0))):
            d.pieslice([cx - r, cy - r, cx + r, cy + r], math.degrees(a) - 8, math.degrees(a) + 8, fill=col)
    d.ellipse([cx - 40, cy - 40, cx + 40, cy + 40], fill=(255, 235, 20))
    f = font('ariblk.ttf', 70)
    t = 'bp'
    bb = d.textbbox((0, 0), t, font=f)
    d.text((cx - (bb[2] - bb[0]) / 2 - bb[0], cy - (bb[3] - bb[1]) / 2 - bb[1]), t, font=f, fill=(255, 255, 255))
    return im

def decals(A):
    z_num = -0.12
    for view in ('right', 'left'):
        sg = 1
        # door number panel
        place(A, view, number_panel(), z_num, 0.52, 0.34)
        place(A, view, meguiars(), z_num, 0.745, 0.48)
        # Mobil 1 along lower door
        place(A, view, mobil1(), 0.0, 0.27, 0.60)
        # IGTC badge in front of the number
        b = Image.new('RGBA', (300, 300), (0, 0, 0, 0))
        d = ImageDraw.Draw(b)
        d.ellipse([0, 0, 299, 299], fill=WHITE)
        d.ellipse([22, 22, 277, 277], outline=(20, 30, 90, 255), width=14)
        d.text((150, 130), 'GT', font=font('ariblk.ttf', 110), fill=(200, 10, 30, 255), anchor='mm')
        d.text((150, 215), 'CHALLENGE', font=font('arialbd.ttf', 30), fill=(20, 30, 90, 255), anchor='mm')
        place(A, view, b, -0.50, 0.60, 0.16)
        # Pirelli decal behind the rear wheel arch
        place(A, view, pirelli_decal(), 1.72, 0.50, 0.36)
        # bp on rear quarter
        place(A, view, bp_logo(), 1.0, 0.80, 0.15)
        # sponsor text, rear quarter
        small = font('arialbd.ttf', 80)
        place(A, view, mk_text('PAGID', font('ariblk.ttf', 90), WHITE), 1.50, 0.36, 0.20)
        place(A, view, mk_text('RACING', font('arialbd.ttf', 60), WHITE), 1.50, 0.30, 0.17)
        place(A, view, mk_text('PENSKE', font('arialbd.ttf', 80), WHITE), 1.50, 0.62, 0.20)
        place(A, view, mk_text('R53', font('ariblk.ttf', 80), WHITE), 1.72, 0.66, 0.10)
        # driver names on the upper door sill / pillar
        place(A, view, mk_text('M. Soulet    J. Gounon    J. Pepper', font('arialbd.ttf', 80), WHITE), -0.05, 0.87, 0.78)
        # GT3 Continental, rear sill
        place(A, view, mk_text('GT3', font('ariblk.ttf', 140), (110, 225, 50, 255)), 1.25, 0.20, 0.22)
        place(A, view, mk_text('CONTINENTAL', font('arialbd.ttf', 50), (230, 230, 230, 255)), 1.25, 0.145, 0.22)
        # white fender lip line at nose arch handled by body
    # rear wing endplates: carbon with green panel and CREWE
    for view in ('right', 'left'):
        x0, y0, w, h = R[view]
        d = ImageDraw.Draw(A)
        def px(z, y):
            u = (L - z) / (2 * L) if view == 'right' else (L + z) / (2 * L)
            return x0 + u * w, y0 + (1 - y / HY) * h
        a = px(1.68, 1.30) if view == 'right' else px(1.68, 1.30)
        b = px(2.3, 1.02)
        d.rectangle([min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])], fill=(26, 28, 30, 255))
        a = px(1.80, 1.28); b = px(2.28, 1.12)
        d.rounded_rectangle([min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])], 14, fill=(70, 200, 40, 255))
        place(A, view, mk_text('CREWE', font('ariblk.ttf', 120), WHITE), 2.04, 1.20, 0.38)
    # bonnet: union flag at the nose, Mobil 1 either side
    uk = logo('uk.png')
    place(A, 'top', uk, -1.5, 0, 0.30, hm=0.20, cx=0.0, rot=0)
    place(A, 'top', mobil1(), -1.0, 0, 0.40, cx=0.5, rot=0)
    place(A, 'top', mobil1(), -1.0, 0, 0.40, cx=-0.5, rot=180)
    # roof number
    return A

def wing(A):
    # rear wing: carbon black with BENTLEY (read along the span), endplates green
    x0, y0, w, h = R['top']
    d = ImageDraw.Draw(A)
    wx0, wx1 = int(x0 + 70 / 1932 * 4096), int(x0 + 222 / 1932 * 4096)
    wy0 = int(y0 + (1000 - 982) / 1932 * 4096) - 12
    d.rectangle([wx0, y0 + 20, wx1, y0 + h - 20], fill=(24, 26, 28, 255))
    t = mk_text('BENTLEY', font('arialbd.ttf', 280), WHITE).rotate(90, expand=True)
    cx, cy = (wx0 + wx1) // 2, y0 + h // 2
    t = t.resize((int(t.size[0] * 0.8), int(t.size[1] * 1.9)))
    A.alpha_composite(t, (cx - t.size[0] // 2, cy - t.size[1] // 2))
    return A

if __name__ == '__main__':
    A = build_body().convert('RGBA')
    A = wing(A)
    A = decals(A)
    A.convert('RGB').save(os.path.join(HERE, 'livery.png'))
    print('ok')
