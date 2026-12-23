# Builds work/liveries/ferrari/livery.png: AF Corse - Francorchamps Motors #51 Ferrari 296 GT3 (GT World Challenge Europe 2025/Spa).
# Shapes are drawn in "left-view half-res" coords (hx,hy) measured on a photo warped onto the template, then
# mapped to every view so they agree across views.
import numpy as np, cv2, os
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(H, 'logos')
RED = (150, 0, 8); YEL = (236, 176, 0); BLK = (16, 16, 18); WHT = (244, 244, 240)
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
    if rot: im = im.rotate(rot, expand=True, resample=Image.BICUBIC)
    global A
    base = Image.fromarray(A).convert('RGBA')
    base.alpha_composite(im.convert('RGBA'), (int(cx - im.width / 2), int(cy - im.height / 2)))
    A = np.array(base.convert('RGB'))
def put_side(im, hx, hy, whx, rot=0):
    """put decal on left view at half-res centre (hx,hy) width whx (half-res), and mirrored on right view"""
    put(im, *Lp(hx, hy), whx * 2, rot); put(im, *Rp(hx, hy), whx * 2, -rot)

# =================================================================================================
# 1. SIDE: yellow door panel, pinstripe, front fender line, rear line
def C(x): return 297 - 0.052 * (x - 700)          # centre of thin yellow pinstripe
top = [(690, 189), (760, 180), (860, 177), (960, 168), (1060, 153), (1130, 143), (1195, 134), (1260, 132), (1300, 136), (1318, 170), (1330, 240)]
bot = [(1330, C(1330) - 14), (1200, C(1200) - 14), (1000, C(1000) - 14), (800, C(800) - 14), (700, C(700) - 14)]
side(top + bot + [(690, 189)], YEL, True)
ps = [(630, C(630) + 1), (700, C(700)), (850, C(850)), (1000, C(1000)), (1150, C(1150)), (1300, C(1300)), (1400, 252), (1500, 228), (1600, 217), (1700, 201), (1760, 188), (1840, 175), (1885, 166)]
for f in (Lp, Rp):
    pp = (np.array([f(*p) for p in smooth(ps)]) * 16).round().astype(np.int32)
    cv2.polylines(A, [pp], False, YEL, thickness=17, lineType=cv2.LINE_AA, shift=4)
band([(0, 266), (40, 238), (110, 205), (200, 180), (300, 160), (380, 146)], 5, YEL)
band([(0, 334), (120, 326), (240, 316), (360, 300)], 6, YEL)
side([(0, 215), (90, 208), (125, 226), (110, 262), (0, 268)], YEL)
band([(560, 176), (620, 182), (690, 189)], 5, YEL)

# 2. TOP
poly([Tp(8, -0.40), Tp(168, -0.32), Tp(168, 0.32), Tp(8, 0.40)], YEL)
for sg in (1, -1):
    poly([Tp(30, sg * 0.50), Tp(450, sg * 0.40), Tp(450, sg * 0.37), Tp(30, sg * 0.47)], YEL)
arc = [(440, 175), (530, 190), (640, 235), (730, 310), (790, 420), (806, 500), (790, 590), (730, 720), (650, 800), (540, 840), (450, 850)]
arc = [(2000 + sx * 1.497, 2048 + sy * 1.497) for sx, sy in arc]
pp = (np.array(smooth(arc)) * 16).round().astype(np.int32)
cv2.polylines(A, [pp], False, YEL, thickness=30, lineType=cv2.LINE_AA, shift=4)
for sg in (1, -1):
    poly([Tp(1865, 0), Tp(1888, 0), Tp(1896, sg * 0.88), Tp(1873, sg * 0.88)], YEL)
# 3. FRONT
for sg in (1, -1):
    poly([Fp(0, 0.80), Fp(sg * 0.35, 0.80), Fp(sg * 0.35, 0.16), Fp(0, 0.16)], YEL)
    poly([Fp(sg * 0.41, 0.80), Fp(sg * 0.445, 0.80), Fp(sg * 0.445, 0.20), Fp(sg * 0.41, 0.20)], YEL)
# 4. REAR
poly([Bp(-1.0, 0.92), Bp(1.0, 0.92), Bp(1.0, 0.88), Bp(-1.0, 0.88)], YEL)
# 5. WING + mirrors
side([(1790, 0), (2048, 0), (2048, 190), (1790, 190)], BLK)
poly([(0, 2048), (350, 2048), (350, 3584), (0, 3584)], BLK)
poly([(150, 2048), (215, 2048), (215, 3584), (150, 3584)], YEL)
poly([(230, 3640), (1820, 3640), (1820, 3690), (230, 3690)], BLK)
poly([(2290, 3640), (3870, 3640), (3870, 3690), (2290, 3690)], BLK)
for box in [(2430, 2050, 2620, 2250), (2430, 3380, 2620, 3580), (1480, 1380, 1620, 1560), (2470, 340, 2640, 530), (50, 3750, 160, 3810), (1860, 3750, 2040, 3810), (2060, 3750, 2200, 3810), (3900, 3750, 4040, 3810)]:
    poly([(box[0], box[1]), (box[2], box[1]), (box[2], box[3]), (box[0], box[3])], YEL)

# 6. DECALS ---------------------------------------------------------------------------------
def rr(w, h, r, col):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); ImageDraw.Draw(im).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=col); return im
def rayban():
    im = Image.open(os.path.join(LOGO, 'rayban.png')).convert('RGBA'); a = np.array(im)[..., 3]
    t = np.zeros(a.shape + (4,), np.uint8); t[..., :3] = 250; t[..., 3] = 255 - a
    im = Image.fromarray(t); return im.crop(im.getbbox())
RB = Image.open(os.path.join(LOGO, 'rayban.png')).convert('RGBA')
def num_panel():
    P = 600; HH = 620; im = rr(P, HH, 40, (246, 246, 244, 255)); d = ImageDraw.Draw(im)
    d.text((P / 2, 48), 'CROWDSTRIKE', font=font('arialbd.ttf', 34), fill=(30, 30, 40), anchor='mm')
    d.text((P / 2, 92), '24H SPA', font=font('ariblk.ttf', 48), fill=(30, 30, 40), anchor='mm')
    d.text((P / 2, 270), '51', font=font('bahnschrift.ttf', 340), fill=(44, 44, 52), anchor='mm', stroke_width=10, stroke_fill=(44, 44, 52))
    d.text((P / 2, 470), 'ROWE', font=font('framdit.ttf', 130), fill=(200, 16, 36), anchor='mm', stroke_width=3, stroke_fill=(200, 16, 36))
    d.text((P / 2, 560), 'MOTOR OIL', font=font('arialbd.ttf', 56), fill=(20, 40, 120), anchor='mm')
    return im
put_side(num_panel(), 1402, 262, 150)           # door number panel
put_side(rayban(), 870, 355, 245)                # Ray-Ban
put_side(text_img('GMS', font('arial.ttf', 200), (250, 250, 250), 40), 1162, 362, 125)
put_side(text_img('LIVING MOBILITY', font('arial.ttf', 60), (250, 250, 250), 6), 1162, 391, 125)
# Francorchamps Motors on the yellow panel (serif bold)
put_side(text_img('Francorchamps Motors', font('timesbd.ttf', 180), (38, 26, 8)), 998, 216, 365, 1.3)
# GT challenge badge
bd = Image.new('RGBA', (400, 400), (0, 0, 0, 0)); d = ImageDraw.Draw(bd); d.ellipse([0, 0, 399, 399], fill=(246, 246, 244, 255))
d.text((200, 190), 'GT', font=font('ariblk.ttf', 190), fill=(40, 40, 48), anchor='mm'); d.text((200, 330), 'CHALLENGE', font=font('arialbd.ttf', 46), fill=(40, 40, 48), anchor='mm')
put_side(bd, 1262, 318, 74)
# Orifarm + Ginion near the rear wheel
def orifarm():
    im = Image.new('RGBA', (1500, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([20, 70, 120, 170], fill=(250, 250, 250, 255)); d.polygon([(70, 10), (20, 120), (120, 120)], fill=(250, 250, 250, 255))
    d.text((170, 150), 'ORIFARM', font=font('arialbd.ttf', 230), fill=(250, 250, 250), anchor='lm', stroke_width=3, stroke_fill=(250, 250, 250))
    return im.crop(im.getbbox())
def gshield(col=(250, 250, 250, 255)):
    im = Image.new('RGBA', (400, 440), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    pts = [(200, 10), (385, 90), (370, 300), (200, 430), (30, 300), (15, 90)]
    d.polygon(pts, outline=col, width=26); d.text((205, 235), 'G', font=font('arialbd.ttf', 250), fill=col, anchor='mm', stroke_width=6, stroke_fill=col)
    return im
put_side(orifarm(), 1412, 350, 118)
put_side(gshield(), 1408, 398, 46)
put_side(text_img('GINION GROUP', font('arialbd.ttf', 100), (250, 250, 250), 3), 1408, 438, 110)
# Pirelli patches on the pinstripe
def pirelli_patch():
    im = Image.new('RGBA', (1000, 360), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.polygon([(70, 0), (1000, 0), (930, 360), (0, 360)], fill=YEL + (255,))
    lg = logo('pirelli.png', (10, 10, 10)); s = 760 / lg.width; lg = lg.resize((760, int(lg.height * s)), Image.LANCZOS)
    im.alpha_composite(lg, (120, (360 - lg.height) // 2)); return im
put_side(pirelli_patch(), 1795, 190, 100, 13)
put_side(pirelli_patch(), 135, 308, 120, 10)
put_side(text_img('Cetilar', font('arialbd.ttf', 120), (250, 250, 250)), 305, 278, 88, 6)
# lower sill
sab = logo('sabelt.png'); put_side(sab, 1077, 466, 85)
put_side(text_img('Cetilar', font('arialbd.ttf', 120), (250, 250, 250)), 925, 462, 120)
put_side(text_img('nordmeccanica', font('arial.ttf', 100), (250, 250, 250)), 1232, 452, 100)
# Ferrari shield on the fender
sh = Image.new('RGBA', (300, 380), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
d.polygon([(10, 10), (290, 10), (290, 200), (150, 370), (10, 200)], fill=YEL + (255,), outline=BLK + (255,), width=10)
d.rectangle([10, 10, 290, 70], fill=(0, 0, 0, 0)); d.polygon([(10, 10), (290, 10), (290, 60), (10, 60)], fill=(40, 120, 60, 255))
d.text((150, 215), 'F', font=font('timesbd.ttf', 170), fill=BLK, anchor='mm')
put_side(sh, 690, 260, 36)
# Bburago
bb = Image.new('RGBA', (400, 150), (0, 0, 0, 0)); d = ImageDraw.Draw(bb); d.rounded_rectangle([0, 0, 399, 149], 20, fill=(24, 24, 26, 255), outline=(240, 200, 20, 255), width=8)
d.text((200, 75), 'burago', font=font('arialbd.ttf', 100), fill=(240, 240, 240), anchor='mm'); put_side(bb, 1800, 345, 56)
# Wing: aws (white text, orange smile) on the end plates
aw = Image.open(os.path.join(LOGO, 'aws.png')).convert('RGBA'); a = np.array(aw); dark = (a[..., 0] < 90) & (a[..., 3] > 0); a[dark, :3] = 250; aw = Image.fromarray(a); aw = aw.crop(aw.getbbox())
put(aw, 262, 215, 230); put(aw, 4096 - 262, 1024 + 215, 230)
# top: hood text and Ginion shields, roof number
put(text_img('Francorchamps', font('timesbd.ttf', 200), (38, 26, 8)), *Tp(100, 0), 150 * 2 / 1.0 * 0.5 * 2, 90)
put(text_img('Motors', font('timesbd.ttf', 200), (38, 26, 8)), *Tp(60, 0), 110 * 1.0 * 1.0, 90)
for sg in (1, -1):
    put(gshield(), *Tp(335, sg * 0.64), 80, 90)
    put(orifarm(), *Tp(115, sg * 0.66), 200, 90 + sg * 18)
roof = rr(330, 200, 24, (246, 246, 244, 255)); ImageDraw.Draw(roof).text((165, 108), '51', font=font('bahnschrift.ttf', 230), fill=(44, 44, 52), anchor='mm', stroke_width=8, stroke_fill=(44, 44, 52))
put(roof, 2330, 2816, 330, 90)

Image.fromarray(A).save(os.path.join(H, 'livery.png'))
print('ok')
