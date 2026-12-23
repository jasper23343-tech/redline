# Builds livery.png: Scuderia Corsa #63 Ferrari 458 Italia GT3 (IMSA TUDOR GTD, VIR 2014), painted from the photos in refs/ (see notes.md).
import numpy as np, cv2, os
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(H, 'logos')
RED = (178, 8, 16); YEL = (246, 172, 12); BLU = (30, 132, 206); SKY = (120, 186, 226); BLK = (16, 16, 18); WHT = (244, 244, 240)
A = np.zeros((4096, 4096, 3), np.uint8); A[:] = RED
SS = 16  # fixed-point shift for subpixel polys

# ---- mapping ------------------------------------------------------------------------------
def Lp(hx, hy): return (hx * 2, 1024 + hy * 2)
def Rp(hx, hy): return (4096 - hx * 2, hy * 2)
def Tp(hx, xm): return (4096 - hx * 2, 2816 + xm * 667.83)
def Fp(xm, ym): return ((1.15 - xm) / 2.3 * 2048, 3584 + (1 - ym / 1.3) * 512)
def Bp(xm, ym): return (2048 + (xm + 1.15) / 2.3 * 2048, 3584 + (1 - ym / 1.3) * 512)

def poly(pts, col, buf=None):
    p = (np.array(pts, np.float64) * (1 << 4)).round().astype(np.int32)
    cv2.fillPoly(A if buf is None else buf, [p], col, lineType=cv2.LINE_AA, shift=4)

def smooth(pts, n=12):
    """Catmull-Rom through pts"""
    P = np.array(pts, float); out = []
    P = np.vstack([P[0], P, P[-1]])
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * P[i]) + (-P[i-1] + P[i+1]) * t + (2*P[i-1] - 5*P[i] + 4*P[i+1] - P[i+2]) * t*t + (-P[i-1] + 3*P[i] - 3*P[i+1] + P[i+2]) * t**3))
    out.append(P[-2]); return [tuple(o) for o in out]

def side(pts, col, smooth_it=False):
    """draw a left-view-coords polygon on both side views"""
    if smooth_it: pts = smooth(pts)
    poly([Lp(*p) for p in pts], col)
    poly([Rp(*p) for p in pts], col)

def band(path, w, col, smooth_it=True):
    """a stroke along a left-view path of half-res width w (both side views)"""
    if smooth_it: path = smooth(path)
    for f in (Lp, Rp):
        pp = (np.array([f(*p) for p in path]) * 16).round().astype(np.int32)
        cv2.polylines(A, [pp], False, col, thickness=int(w * 2), lineType=cv2.LINE_AA, shift=4)

# ---- decal helpers ---------------------------------------------------------------------------
def font(name, size): return ImageFont.truetype('C:/Windows/Fonts/' + name, size)
def text_img(txt, fnt, fill, spacing=0):
    w = int(sum(fnt.getlength(c) + spacing for c in txt)) + 8; h = int(fnt.size * 1.5)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 4
    for c in txt:
        d.text((x, h * 0.15), c, font=fnt, fill=fill); x += fnt.getlength(c) + spacing
    return im.crop(im.getbbox())
def logo(name, tint=None):
    im = Image.open(os.path.join(LOGO, name)).convert('RGBA')
    if tint:
        a = np.array(im); a[..., :3] = tint; im = Image.fromarray(a)
    return im.crop(im.getbbox())
def put(im, cx, cy, wpx, rot=0, buf_flip=False):
    """alpha-composite RGBA decal im, scaled to width wpx, centre (cx,cy) in full-res px, rotated rot deg CCW"""
    s = wpx / im.width; im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    im = im.resize((im.width, max(1, int(im.height * (0.885 if cy < 2048 else 1 if rot else 0.75 if cy < 3584 else 0.442)))), Image.LANCZOS)
    if rot: im = im.rotate(rot, expand=True, resample=Image.BICUBIC)
    if rot and 2048 < cy < 3584: im = im.resize((im.width, int(im.height * 0.75)), Image.LANCZOS)
    global A
    base = Image.fromarray(A).convert('RGBA')
    base.alpha_composite(im.convert('RGBA'), (int(cx - im.width / 2), int(cy - im.height / 2)))
    A = np.array(base.convert('RGB'))
def put_side(im, hx, hy, whx, rot=0):
    """put decal on left view at half-res centre (hx,hy) width whx (half-res), and mirrored on right view"""
    put(im, *Lp(hx, hy), whx * 2, rot); put(im, *Rp(hx, hy), whx * 2, -rot)


# Shapes below are given in photo pixels of the #63 side view (nose left) and mapped onto the template's left view.
def S(px, py): return ((481 + (px - 200) * 0.899) * 2.12 / 2, (832 - 483 + (py - 465) * 0.93) * 2.12 / 2)
def at(curve, x):
    xs = [p[0] for p in curve]; return float(np.interp(x, xs, [p[1] for p in curve]))
top = smooth([(340, 352), (385, 350), (700, 328), (870, 315), (1000, 293), (1150, 262), (1300, 243), (1450, 235), (1610, 238)])
gap = smooth([(340, 416), (385, 413), (590, 396), (710, 384), (870, 350), (1000, 322), (1150, 281), (1300, 252), (1450, 238.5), (1610, 239)])
bot = smooth([(340, 474), (390, 470), (590, 440), (720, 415), (865, 383), (1000, 345), (1150, 292), (1300, 259), (1450, 241), (1610, 240)])
X = np.linspace(345, 1600, 90)
side([S(x, at(top, x)) for x in X] + [S(x, at(gap, x) - 3.5 * (1600 - x) / 1255) for x in X[::-1]], WHT)
side([S(x, at(gap, x) + 3.5 * (1600 - x) / 1255) for x in X] + [S(x, at(bot, x)) for x in X[::-1]], WHT)

# twin stripe over the car's centre line: bonnet, roof, deck, nose and tail
def twin(P, a, b, wa, wb, g=0.014):
    for s in (1, -1): poly([P(a, s * g), P(b, s * g), P(b, s * wb), P(a, s * wa)], WHT)
Tz = lambda z, xm: ((2.3 - z) / 4.6 * 4096, 2048 + (xm + 1.15) / 2.3 * 1536)
twin(Tz, -2.3, -0.95, 0.20, 0.145); twin(Tz, -0.22, 0.12, 0.14, 0.14); twin(Tz, 1.45, 2.3, 0.05, 0.05, 0.008)
twin(lambda y, x: Fp(x, y), 0.9, 0.38, 0.17, 0.2); twin(lambda y, x: Bp(x, y), 1.0, 0.5, 0.05, 0.05, 0.008)

# light-blue mirrors and wing end plates
def box(P, a, b, c, d, col): poly([P(a, b), P(c, b), P(c, d), P(a, d)], col)
box(lambda x, y: Tz(y, x), -1.15, -0.62, -0.955, -0.33, SKY); box(lambda x, y: Tz(y, x), 0.955, -0.62, 1.15, -0.33, SKY)
for P in (Fp, Bp):
    for s in (1, -1): box(P, s * 0.93 if P is Fp else s * 0.955, 0.8, s * 1.15, 1.0, SKY); box(P, s * 0.88, 1.0, s * 1.0, 1.3, SKY)
Lz = lambda z, y: ((2.3 + z) / 4.6 * 4096, 1024 + (1 - y / 1.3) * 1024); Rz = lambda z, y: ((2.3 - z) / 4.6 * 4096, (1 - y / 1.3) * 1024)
for P in (Lz, Rz):
    box(P, 1.86, 0.975, 2.3, 1.3, SKY)
    poly([P(z, y) for z, y in ((-.55, .905), (-.5, .925), (-.4, .925), (-.365, .90), (-.365, .86), (-.41, .845), (-.5, .86))], SKY)

# ---- decals -----------------------------------------------------------------------------------
def rr(w, h, r, col, edge=None):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); ImageDraw.Draw(im).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=col, outline=edge, width=8 if edge else 0); return im
def paste(base, im, cx, cy, w):
    im = im.resize((int(w), int(im.height * w / im.width)), Image.LANCZOS); base.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2))); return base
def continental():
    return paste(rr(1000, 190, 14, YEL + (255,)), logo('continental.png'), 500, 95, 880)
def roundel():
    m = Image.open(os.path.join(LOGO, 'motorola.png')).convert('RGBA'); m = m.crop((0, 0, 232, m.height)); m = m.crop(m.getbbox())
    a = np.array(m).astype(float); white = np.clip((a[..., 1] - 20) / 215, 0, 1) * (a[..., 3] / 255)
    k = np.zeros(a.shape, np.uint8); k[..., :3] = (206, 14, 26); k[..., 3] = (white * 255).astype(np.uint8)
    bat = Image.fromarray(k).resize((720, 720), Image.LANCZOS)
    im = Image.new('RGBA', (800, 800), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.ellipse([0, 0, 799, 799], fill=RED + (255,)); d.ellipse([48, 48, 751, 751], fill=WHT + (255,))
    im.alpha_composite(bat, (40, 40)); return im
def digits(txt, h, col): return text_img(txt, font('bahnschrift.ttf', h), col).resize((int(h * .92), h), Image.LANCZOS)
def plate():
    im = rr(620, 640, 26, WHT + (255,)); d = ImageDraw.Draw(im)
    d.rectangle([14, 14, 606, 150], fill=(38, 40, 46)); d.text((310, 56), 'TUDOR', font=font('timesbd.ttf', 66), fill=(240, 240, 240), anchor='mm')
    d.text((310, 116), 'UNITED SPORTSCAR CHAMPIONSHIP', font=font('arialbd.ttf', 28), fill=(225, 60, 60), anchor='mm')
    d.rectangle([14, 160, 606, 545], fill=BLU); paste(im, digits('63', 320, WHT), 310, 352, 400)
    for i in range(3): d.polygon([(150 + i * 26, 622), (174 + i * 26, 562), (190 + i * 26, 562), (166 + i * 26, 622)], fill=(20, 20, 24) if i < 2 else (200, 20, 30))
    d.text((370, 593), 'IMSA', font=font('ariblk.ttf', 66), fill=(20, 20, 24), anchor='mm'); return im
def vp():
    im = Image.new('RGBA', (600, 420), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.ellipse([10, 40, 590, 410], fill=WHT + (255,)); d.ellipse([170, 150, 570, 385], fill=(204, 18, 30, 255))
    d.text((200, 160), 'VP', font=font('ariblk.ttf', 230), fill=(34, 40, 150), anchor='mm', stroke_width=12, stroke_fill=WHT); d.text((390, 285), 'Racing', font=font('timesbi.ttf', 118), fill=WHT, anchor='mm'); return im
def stack(a, b, f, sz):
    x, y = (text_img(t, font(f, sz), WHT) for t in (a, b)); im = Image.new('RGBA', (max(x.width, y.width), x.height + y.height + 14), (0, 0, 0, 0)); im.paste(x, (0, 0)); im.paste(y, (0, x.height + 14)); return im
MOT = stack('MOTEGI', 'RACING', 'ariblk.ttf', 90)
def ic():
    t = text_img('IC720°', font('arialbd.ttf', 170), WHT); im = Image.new('RGBA', (t.width + 210, 200), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for k in range(3): d.arc([18 + k * 14, 18 + k * 12, 150 + k * 10, 150 + k * 10], 100 * k, 100 * k + 230, fill=WHT, width=16)
    im.paste(t, (205, 30)); return im
def gtd():
    im = rr(400, 190, 18, SKY + (255,), WHT + (255,)); ImageDraw.Draw(im).text((200, 95), 'GTD', font=font('ariblk.ttf', 130), fill=WHT, anchor='mm', stroke_width=3, stroke_fill=(30, 100, 170)); return im
def leds():
    im = rr(400, 330, 16, (30, 6, 8, 255), (90, 20, 24, 255)); d = ImageDraw.Draw(im)
    for x in (40, 220):
        for a in ((x, 40, x + 140, 56), (x, 157, x + 140, 173), (x, 274, x + 140, 290), (x, 40, x + 16, 290), (x + 124, 40, x + 140, 290)): d.rectangle(a, fill=(196, 60, 60))
    return im
k = 0.899 * 1.06
def sp(im, px, py, w, rot=0): put_side(im, *S(px, py), w * k, rot)
sp(roundel(), 785, 362, 164)
sp(plate(), 510, 400, 158)
sp(text_img('FERRARI SILICON VALLEY', font('timesbd.ttf', 150), WHT, 8), 676, 487, 425, 2)
sp(leds(), 1110, 432, 88); sp(gtd(), 1110, 497, 84)
sp(continental(), 1437, 284, 150)
sp(continental(), 60, 292, 118, 14)
sp(vp(), 1660, 455, 62); sp(MOT, 1684, 517, 72)

for x in (0.52, -0.52): put(rr(300, 150, 12, WHT + (255,)) if x > 0 else plate().crop((0, 155, 620, 550)), *Tz(-1.33, x), 210 if x < 0 else 200, 90)
put(roundel(), *Tz(-1.36, 0), 330, 90)
put(text_img('A. BALZAN', font('arialbd.ttf', 100), WHT), *Tz(0.16, -0.42), 260, 180); put(text_img('J. WESTPHAL', font('arialbd.ttf', 100), WHT), *Tz(0.16, 0.42), 290)

put(rr(1000, 230, 8, WHT + (255,)), *Fp(0, 0.215), 380); put(continental(), *Fp(0, 0.215), 300)
for s in (1, -1): put(ic(), *Fp(s * 0.72, 0.475), 190); put(MOT, *Fp(s * 0.42, 0.215), 80); put(text_img('Ultratech', font('arialbd.ttf', 90), WHT), *Fp(s * 0.62, 0.225), 100)
put(digits('63', 300, WHT), *Bp(-0.52, 0.6), 190); put(roundel(), *Bp(0.52, 0.6), 140); put(gtd(), *Bp(0.2, 0.52), 90)
put(vp(), *Bp(-0.86, 0.5), 120); put(vp(), *Bp(0.86, 0.5), 120)
Image.fromarray(A).save(os.path.join(H, 'livery.png'))
