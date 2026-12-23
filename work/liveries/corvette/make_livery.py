# Builds work/liveries/corvette/livery.png: Corvette Racing / Pratt Miller #3 Chevrolet Corvette Z06 GT3.R (IMSA GTD PRO 2025, Watkins Glen photos).
# Shapes are in right-view half-res coords (hx,hy), measured on a photo warped onto the template; mapped to every view.
import numpy as np, cv2, os
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); LOGO = os.path.join(H, 'logos')
ROOT = os.path.abspath(os.path.join(H, '..', '..', '..'))
YEL = (224, 162, 0); BLK = (14, 14, 16); RED = (200, 16, 30); WHT = (244, 244, 240)
A = np.zeros((4096, 4096, 3), np.uint8); A[:] = YEL
MASK = np.array(Image.open(os.path.join(H, '..', 'templates', 'corvette', 'mask.png')).convert('L'))

def Rp(hx, hy): return (hx * 2, hy * 2)
def Lp(hx, hy): return (4096 - hx * 2, 1024 + hy * 2)
def Tp(hx, xm): return (hx * 2, 2816 + xm * 667.83)
def Fp(xm, ym): return ((1.15 - xm) / 2.3 * 2048, 3584 + (1 - ym / 1.3) * 512)
def Bp(xm, ym): return (2048 + (xm + 1.15) / 2.3 * 2048, 3584 + (1 - ym / 1.3) * 512)

def poly(pts, col):
    p = (np.array(pts, np.float64) * 16).round().astype(np.int32); cv2.fillPoly(A, [p], col, lineType=cv2.LINE_AA, shift=4)
def smooth(pts, n=12):
    P = np.array(pts, float); out = []; P = np.vstack([P[0], P, P[-1]])
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * P[i]) + (-P[i-1] + P[i+1]) * t + (2*P[i-1] - 5*P[i] + 4*P[i+1] - P[i+2]) * t*t + (-P[i-1] + 3*P[i] - 3*P[i+1] + P[i+2]) * t**3))
    out.append(P[-2]); return [tuple(o) for o in out]
def side(pts, col, sm=False):
    if sm: pts = smooth(pts)
    poly([Rp(*p) for p in pts], col); poly([Lp(*p) for p in pts], col)
def stroke(path, w, col, f=None):
    for g in ([f] if f else [Rp, Lp]):
        pp = (np.array([g(*p) for p in smooth(path)]) * 16).round().astype(np.int32)
        cv2.polylines(A, [pp], False, col, thickness=int(w), lineType=cv2.LINE_AA, shift=4)

def font(n, s): return ImageFont.truetype('C:/Windows/Fonts/' + n, s)
def text_img(txt, fnt, fill, spacing=0):
    w = int(sum(fnt.getlength(c) + spacing for c in txt)) + 8; h = int(fnt.size * 1.5)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 4
    for c in txt:
        d.text((x, h * 0.15), c, font=fnt, fill=fill); x += fnt.getlength(c) + spacing
    return im.crop(im.getbbox())
def rr(w, h, r, col):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); ImageDraw.Draw(im).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=col); return im
def logo(n, tint=None):
    im = Image.open(os.path.join(LOGO, n)).convert('RGBA')
    if tint: a = np.array(im); a[..., :3] = tint; im = Image.fromarray(a)
    return im.crop(im.getbbox())
def put(im, cx, cy, wpx, rot=0):
    global A
    s = wpx / im.width; im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    if rot: im = im.rotate(rot, expand=True, resample=Image.BICUBIC)
    base = Image.fromarray(A).convert('RGBA'); base.alpha_composite(im.convert('RGBA'), (int(cx - im.width / 2), int(cy - im.height / 2))); A = np.array(base.convert('RGB'))
def put_side(im, hx, hy, whx, rot=0):
    put(im, *Rp(hx, hy), whx * 2, rot); put(im, *Lp(hx, hy), whx * 2, -rot)

# ---- 1. SIDES ------------------------------------------------------------------------------
# black rear fascia / tail
side([(0, 140), (168, 140), (172, 210), (186, 262), (196, 300), (196, 508), (0, 508)], BLK, True)
# black sill band with a red line on its top edge
sill = [(575, 372), (700, 376), (800, 386), (900, 404), (1000, 428), (1150, 440), (1330, 446)]
side(sill + [(1345, 508), (575, 508)], BLK)
stroke([(p[0], p[1] - 3) for p in sill], 9, RED)
# black duct swoosh behind the door
side([(582, 224), (700, 217), (850, 208), (992, 192), (940, 222), (850, 240), (790, 255), (800, 288), (840, 345), (872, 396), (838, 396), (782, 332), (742, 276), (660, 246), (582, 238)], BLK, True)
# roof: black band along the roofline of the side views
def topline(x):
    col = MASK[0:1024, x]; ys = np.nonzero(col > 200)[0]; return ys[0] if len(ys) else None
for sgn, off in ((1, 0), (-1, 1024)):
    pts_top = []; pts_bot = []
    for hx in range(560, 1350, 20):
        x = hx * 2 if sgn == 1 else 4096 - hx * 2
        y = topline(x if sgn == 1 else 4096 - hx * 2)
        y = topline(hx * 2)
        if y is None: continue
        dy = 52
        pts_top.append((hx * 2, y)); pts_bot.append((hx * 2, y + dy))
    P = pts_top + pts_bot[::-1]
    poly([(x, y) for x, y in P], BLK)
    poly([(4096 - x, y + 1024) for x, y in P], BLK)
# red mirror caps and wing endplates
side([(1162, 125), (1292, 125), (1292, 186), (1162, 186)], RED)
side([(0, 0), (300, 0), (300, 40), (0, 40)], BLK)
side([(60, 40), (300, 40), (300, 150), (60, 150)], BLK)
side([(24, 48), (244, 48), (236, 145), (60, 138)], RED)
# black wing (top view)
poly([(40, 2200), (330, 2200), (330, 3430), (40, 3430)], BLK)
for sg in (1, -1):
    poly([(40, 2816 + sg * 640), (330, 2816 + sg * 640), (330, 2816 + sg * 740), (40, 2816 + sg * 740)], BLK)

# ---- 2. TOP ---------------------------------------------------------------------------------
poly([Tp(760, -0.56), Tp(1240, -0.50), Tp(1240, 0.50), Tp(760, 0.56)], BLK)          # roof
hood = [Tp(1560, -0.40), Tp(1700, -0.36), Tp(1790, -0.30), Tp(1835, 0), Tp(1790, 0.30), Tp(1700, 0.36), Tp(1560, 0.40)]
poly(hood, BLK)
stroke([Tp(1700, -0.36), Tp(1790, -0.30), Tp(1835, 0), Tp(1790, 0.30), Tp(1700, 0.36)], 14, RED, f=lambda x, y: (x, y))
for sg in (1, -1):
    poly([Tp(1135, sg * 0.30), Tp(1200, sg * 0.30), Tp(1200, sg * 0.50), Tp(1135, sg * 0.50)], BLK) if False else None
# red mirror caps (top / front / rear)
for box in [(2406, 2079, 2560, 2227), (2406, 3366, 2560, 3494), (20, 3745, 130, 3790), (1910, 3745, 2030, 3790), (2070, 3745, 2180, 3790), (3965, 3745, 4075, 3790)]:
    poly([(box[0], box[1]), (box[2], box[1]), (box[2], box[3]), (box[0], box[3])], RED)
poly([(230, 3660), (1820, 3660), (1820, 3730), (230, 3730)], BLK); poly([(2290, 3660), (3870, 3660), (3870, 3730), (2290, 3730)], BLK)
# ---- 3. FRONT / REAR -------------------------------------------------------------------------
poly([Bp(-1.2, 0.76), Bp(1.2, 0.76), Bp(1.2, 0.0), Bp(-1.2, 0.0)], BLK)

# ---- 4. DECALS --------------------------------------------------------------------------------
def mobil1():
    m = logo('mobil.png', (12, 12, 14)); im = Image.new('RGBA', (1500, 400), (0, 0, 0, 0)); im.alpha_composite(m.resize((1050, int(m.height * 1050 / m.width))), (0, 20))
    d = ImageDraw.Draw(im); d.rectangle([1130, 10, 1480, 390], fill=(14, 14, 16, 255)); d.text((1305, 205), '1', font=font('arialbd.ttf', 330), fill=(250, 250, 250), anchor='mm', stroke_width=4, stroke_fill=(250, 250, 250))
    return im.crop(im.getbbox())
put_side(mobil1(), 425, 206, 150)
def hexicon(col=(14, 14, 16, 255)):
    im = Image.new('RGBA', (300, 360), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.polygon([(150, 0), (290, 70), (290, 200), (180, 360), (150, 360), (150, 270), (20, 200), (10, 70)], fill=col); d.polygon([(150, 70), (210, 100), (210, 190), (150, 240), (90, 190), (90, 100)], fill=YEL + (255,)); return im
put_side(hexicon(), 940, 282, 44)
put_side(text_img('OSHKOSH', font('bahnschrift.ttf', 200), (14, 14, 16), 14), 935, 356, 160)
# number panel + led box
P = Image.new('RGBA', (600, 660), (0, 0, 0, 0)); d = ImageDraw.Draw(P)
d.rounded_rectangle([0, 0, 599, 659], 24, fill=(246, 246, 244, 255)); d.rectangle([0, 0, 599, 120], fill=(244, 244, 242, 255))
d.text((300, 62), 'WeatherTech', font=font('arialbd.ttf', 78), fill=(14, 14, 16), anchor='mm')
d.rectangle([0, 124, 599, 400], fill=(204, 22, 36, 255)); d.text((300, 270), '3', font=font('bahnschrift.ttf', 340), fill=(238, 238, 236), anchor='mm', stroke_width=6, stroke_fill=(238, 238, 236))
d.text((300, 480), 'IMSA', font=font('ariblk.ttf', 70), fill=(20, 30, 90), anchor='mm'); d.text((300, 570), 'WeatherTech', font=font('arialbd.ttf', 44), fill=(20, 30, 90), anchor='mm')
put_side(P, 1119, 320, 152)
led = rr(280, 340, 14, (20, 20, 22, 255)); dd = ImageDraw.Draw(led); dd.text((140, 175), '88', font=font('bahnschrift.ttf', 190), fill=(60, 14, 16), anchor='mm'); put_side(led, 1251, 310, 92)
gtd = rr(520, 90, 10, (246, 246, 244, 255)); dd = ImageDraw.Draw(gtd); dd.polygon([(14, 12), (60, 12), (40, 78), (14, 78)], fill=(14, 14, 16, 255)); dd.text((290, 46), 'GTD PRO', font=font('ariblk.ttf', 66), fill=(14, 14, 16), anchor='mm'); put_side(gtd, 1272, 384, 145)
put_side(text_img('SiriusXM', font('arialbd.ttf', 110), (250, 250, 250)), 758, 397, 125)
put_side(text_img('FORGELINE', font('arialbd.ttf', 110), (250, 250, 250), 4), 748, 460, 128)
put_side(text_img('Z06 GT3.R', font('arialbd.ttf', 80), (200, 130, 20)), 735, 359, 100)
put_side(text_img('HAAS', font('ariblk.ttf', 100), (210, 20, 30)), 1047, 455, 50)
put_side(text_img('GATEWAY', font('arialbd.ttf', 80), (250, 250, 250)), 1122, 455, 70)
put_side(text_img('MATADOR', font('arialbd.ttf', 80), (250, 250, 250)), 1202, 457, 66)
# VP Racing oval + Michelin man
vp = Image.new('RGBA', (400, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(vp); d.ellipse([0, 0, 399, 299], fill=(230, 230, 230, 255)); d.ellipse([20, 20, 379, 279], fill=(24, 50, 150, 255)); d.text((200, 150), 'VP', font=font('ariblk.ttf', 190), fill=(250, 250, 250), anchor='mm'); put_side(vp, 255, 238, 56)
mi = Image.new('RGBA', (200, 330), (0, 0, 0, 0)); d = ImageDraw.Draw(mi)
for i, y in enumerate(range(60, 290, 42)): d.ellipse([30 + (i % 2) * 8, y, 170 - (i % 2) * 8, y + 56], fill=(232, 236, 240, 255), outline=(150, 160, 170, 255), width=4)
d.ellipse([60, 0, 140, 80], fill=(232, 236, 240, 255), outline=(150, 160, 170, 255), width=4); put_side(mi, 213, 292, 36)
# Motul + Pratt Miller on the nose
mo = logo('motul.png'); put_side(mo, 1775, 430, 84)
put_side(text_img('PRATT MILLER', font('arialbd.ttf', 70), (250, 250, 250)), 1870, 362, 54, 80)
# hood: OSHKOSH on the black vent, red 3 plates on the front fenders
put(text_img('OSHKOSH', font('bahnschrift.ttf', 200), (250, 250, 250), 14), *Tp(1690, 0), 270, 90)
plate = Image.new('RGBA', (500, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(plate); d.polygon([(0, 40), (500, 0), (500, 300), (40, 300)], fill=(246, 246, 244, 255)); d.polygon([(60, 70), (330, 40), (330, 260), (90, 260)], fill=(204, 22, 36, 255))
d.text((205, 160), '3', font=font('bahnschrift.ttf', 190), fill=(250, 250, 250), anchor='mm')
for sg in (1, -1): put(plate, *Tp(1860, sg * 0.64), 190, 90 + sg * 12)
# red stripe patches near the headlights
st = Image.new('RGBA', (400, 100), (0, 0, 0, 0)); d = ImageDraw.Draw(st)
for i in range(8): d.polygon([(i * 50 + 12, 0), (i * 50 + 38, 0), (i * 50 + 26, 100), (i * 50, 100)], fill=(210, 30, 40, 255))
put_side(st, 1370, 213, 70)
# wing endplate lettering
put_side(text_img('CORVETTE', font('arialbd.ttf', 100), (250, 250, 250), 6), 120, 92, 120)
Image.fromarray(A).save(os.path.join(H, 'livery.png')); print('ok')
