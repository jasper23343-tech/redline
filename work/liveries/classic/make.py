"""Bentley Team M-Sport Continental GT3 2016 (Blancpain GT Series), white/green. Writes livery.png.
Side art is rectified from the studio side photo refs/gtwce.jpg (affine on wheel centres), classified into
white / dark green / lime / carbon, smoothed and flat-filled; text and logos are typeset on top.
python -I make.py"""
import numpy as np, cv2, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
BLG = os.path.join(ROOT, 'work', 'liveries', 'bentley')
S = 4096; L, HY, HX = 2.3, 1.3, 1.15
PXM, PYM = 890.43, 787.69
R = dict(right=(0, 0, 4096, 1024), left=(0, 1024, 4096, 1024), top=(0, 2048, 4096, 1536),
         front=(0, 3584, 2048, 512), rear=(2048, 3584, 2048, 512))
WHITE = np.array([246, 247, 245], float)
LIME = np.array([110, 200, 40], float)
DKG = np.array([10, 74, 40], float)
CARB = np.array([28, 29, 31], float)
mask = np.array(Image.open(os.path.join(ROOT, 'work/liveries/templates/bentley/mask.png')).convert('L'))

ph = cv2.imread(os.path.join(HERE, 'refs', 'gtwce.jpg'))
# photo wheel centres (front, rear) -> atlas right view (3223,728) (935,728)
PFX, PRX, PCY = 968.0, 410.0, 349.0
sx = (3223 - 935) / (PFX - PRX); sy = 3.68

def side_classes(flip):
    img = ph[:, ::-1].copy() if flip else ph
    w = img.shape[1]
    fx, rx = (w - PFX, w - PRX) if flip else (PFX, PRX)
    if flip:   # nose at image left: front wheel at atlas x=873, rear 3161
        ax_f, ax_r = 873, 3161
    else:
        ax_f, ax_r = 3223, 935
    s = (ax_f - ax_r) / (fx - rx)
    M = np.float32([[s, 0, ax_r - rx * s], [0, sy, 728 - PCY * sy]])
    wr = cv2.warpAffine(img, M, (4096, 1024), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return wr, M

def classify(wr):
    hsv = cv2.cvtColor(wr, cv2.COLOR_BGR2HSV).astype(float)
    H, Sa, V = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    lime = (H > 62) & (H < 110) & (Sa > 0.38) & (V > 0.55)
    dkg = (H > 120) & (H < 172) & (Sa > 0.42) & (V < 0.55) & (V > 0.08)
    return lime, dkg, V, Sa

def smooth(m, sg=3.0):
    f = cv2.GaussianBlur(m.astype(np.float32), (0, 0), sg)
    return f

def compose_side(flip):
    wr, M = side_classes(flip)
    lime, dkg, V, Sa = classify(wr)
    # clean: close small holes (text, highlights)
    k = np.ones((9, 9), np.uint8)
    lime = cv2.morphologyEx(lime.astype(np.uint8), cv2.MORPH_CLOSE, k)
    dkg = cv2.morphologyEx(dkg.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)))
    dkg = cv2.morphologyEx(dkg, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    lime = cv2.morphologyEx(lime, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    # hand-added: upper rear quarter is dark green in the photo but hidden by glass/cage reflections
    poly = np.float32([[337, 228], [407, 205], [480, 252], [510, 263], [510, 297], [377, 283], [347, 257]])
    if flip: poly[:, 0] = ph.shape[1] - poly[:, 0]
    pp = cv2.transform(poly[None], M)[0].astype(np.int32)
    extra = np.zeros(dkg.shape, np.uint8); cv2.fillPoly(extra, [pp], 1)
    dkg = dkg | extra
    def fill_big(m, amin, fill):
        n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
        o = np.zeros_like(m, np.uint8)
        for i in range(1, n):
            if st[i, cv2.CC_STAT_AREA] < amin: continue
            comp = (lab == i).astype(np.uint8)
            if fill:
                cs, _ = cv2.findContours(comp, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
                cv2.drawContours(o, cs, -1, 1, -1)
            else:
                o |= comp
        return o
    dkg = fill_big(dkg, 6000, True)
    lime = fill_big(lime, 1200, False)
    fl, fd = smooth(lime), smooth(dkg, 7.0)
    # carbon sill strip between the wheels
    carb = np.zeros_like(fl)
    yy, xx = np.mgrid[0:1024, 0:4096]
    lo, hi = (1330, 2980) if not flip else (1180, 2830)
    band = (yy > 815) & (yy < 935) & (xx > lo) & (xx < hi)
    cm = ((V < 0.30) & band).astype(np.uint8)
    cm = cv2.morphologyEx(cm, cv2.MORPH_CLOSE, np.ones((41, 41), np.uint8))
    cm = fill_big(cm, 20000, True)
    carb = smooth(cm, 2.0)
    out = np.ones((1024, 4096, 3)) * WHITE
    for f, c in ((fd, DKG), (fl, LIME), (carb, CARB)):
        a = np.clip((f - 0.5) * 6 + 0.5, 0, 1)[..., None]
        out = out * (1 - a) + c * a
    return out

def top_edge_extend(A):
    """top view: near the shoulder take the side view's roofline colour"""
    for side, (y0, sign) in (('right', (0, +1)), ('left', (1024, -1))):
        sm = mask[y0:y0 + 1024]
        for_cols = np.arange(0, 4096, 1)
        top_row = np.argmax(sm > 200, axis=0)  # first paint row per column
        cols = A[y0:y0 + 1024]
        # colour at 12 px below roofline start
        rr = np.clip(top_row + 14, 0, 1023)
        col = cols[rr, for_cols].astype(float)
        tm = mask[2048:3584]
        # lateral edge in top view per column
        if side == 'right':   # right side at image bottom
            rows = np.arange(1535, -1, -1)
        else:
            rows = np.arange(0, 1536)
        band = 150
        for x in range(0, 4096, 1):
            colm = tm[rows, x] > 200
            if not colm.any(): continue
            e = np.argmax(colm)
            for d in range(band):
                r = rows[min(e + d, 1535)]
                a = (1 - d / band) ** 1.5
                A[2048 + r, x] = (A[2048 + r, x] * (1 - a) + col[x] * a)
    return A

def build():
    A = np.ones((S, S, 3)) * WHITE
    A[0:1024] = compose_side(False)
    A[1024:2048] = compose_side(True)
    # top: white, wing plane light grey (wing spans the left of the top view)
    wx0, wx1 = int(70 / 1932 * 4096), int(222 / 1932 * 4096)
    A[2048 + 20:2048 + 1536 - 20, wx0:wx1] = (214, 217, 219)
    # mirrors lime (top view, both edges; side views above the belt line)
    for z0, z1 in ((-0.78, -0.28),):
        u0, u1 = int((L - z1) / (2 * L) * 4096), int((L - z0) / (2 * L) * 4096)
        A[2048 + 0:2048 + 70, u0:u1] = LIME
        A[2048 + 1466:2048 + 1536, u0:u1] = LIME
    A = top_edge_extend(A)
    # front/rear: white; thin lime boot-lip is skipped (mostly unpainted trim)
    return Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).convert('RGBA')

sys.path.insert(0, BLG)
import importlib.util
spec = importlib.util.spec_from_file_location('bmake', os.path.join(BLG, 'make.py'))
bm = importlib.util.module_from_spec(spec); spec.loader.exec_module(bm)
bm.LG = os.path.join(BLG, 'logos')

def fnt(n, s): return ImageFont.truetype('C:/Windows/Fonts/' + n, int(s))
BLK = (12, 12, 12, 255); WH = (255, 255, 255, 255)

def decals(A):
    for view in ('right', 'left'):
        bm.place(A, view, bm.mk_text('BLANCPAIN', fnt('times.ttf', 150), BLK), -0.47, 0.585, 0.34)
        bm.place(A, view, bm.mk_text('7', fnt('ariblk.ttf', 420), BLK), -0.47, 0.42, 0.105, hm=0.20)
        bm.place(A, view, bm.mk_text('@BentleyRacing', fnt('arialbd.ttf', 100), WH), -0.47, 0.16, 0.40)
        g = Image.new('RGBA', (400, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
        d.text((10, 80), 'GT', font=fnt('ariblk.ttf', 150), fill=(120, 120, 120, 255), anchor='lm')
        d.text((200, 80), '3', font=fnt('ariblk.ttf', 150), fill=(110, 200, 40, 255), anchor='lm')
        bm.place(A, view, g, -0.84, 0.515, 0.19)
        bm.place(A, view, bm.mk_text('naim', fnt('arial.ttf', 150), WH), 0.71, 0.385, 0.14)
        bm.place(A, view, bm.mobil1(), 0.60, 0.315, 0.26)
        bm.place(A, view, bm.pirelli_decal(), 1.71, 0.68, 0.175)
        bm.place(A, view, bm.pirelli_decal(), -2.07, 0.47, 0.13)
        bm.place(A, view, bm.mk_text('MULLINER', fnt('arialbd.ttf', 120), WH), 2.04, 1.20, 0.27)
    return A

if __name__ == '__main__':
    A = build()
    A = decals(A)
    A.convert('RGB').save(os.path.join(HERE, 'livery.png'))
    print('ok')
