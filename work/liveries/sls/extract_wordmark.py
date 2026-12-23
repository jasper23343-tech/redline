# Rectifies the BLACK FALCON nose wordmark from refs/technoclassica2014-front.jpg into art/bf_wordmark.png
# (black ink, alpha = ink). The text sits on a curved nose and is seen at an angle, so we fit the cap top and
# bottom as curves, resample between them, and even out the horizontal scale with the local cap height.
import numpy as np
from PIL import Image
im = np.array(Image.open('refs/technoclassica2014-front.jpg').convert('L')).astype(np.float32)
OX, OY = 360, 980  # crop origin used for measurements
pts_x = np.array([60, 360, 650, 755, 885, 1020, 1180, 1345], float)
top = np.array([102, 100, 112, 120, 128, 135, 145, 168], float)
bot = np.array([158, 165, 178, 192, 200, 212, 225, 245], float)
pt = np.polyfit(pts_x, top, 2); pb = np.polyfit(pts_x, bot, 2)
X0, X1 = 0, 1430
xs = np.linspace(X0, X1, 4000)
h = np.polyval(pb, xs) - np.polyval(pt, xs)
u = np.concatenate([[0], np.cumsum((xs[1:] - xs[:-1]) / ((h[1:] + h[:-1]) / 2))])  # in cap heights
H = 200  # output cap height px
W = int(u[-1] * H)
uo = np.arange(W) / H
xsrc = np.interp(uo, u, xs)
vt = np.polyval(pt, xsrc); vb = np.polyval(pb, xsrc)
ABOVE, BELOW = 1.25, 0.25  # extra (in cap heights) for the falcon wings and tail
rows = np.arange(int(-ABOVE * H), int((1 + BELOW) * H))
f = rows[:, None] / H
ysrc = vt[None, :] + f * (vb - vt)[None, :]
import sys
SH = float(sys.argv[1]) if len(sys.argv) > 1 else 0.5
SHL = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
SH = SH + SHL * np.clip(1 - xsrc / 900, 0, 1)[None, :]
xs2 = xsrc[None, :] + (f - 1) * SH * (vb - vt)[None, :] * -1
import cv2
out = cv2.remap(im, (xs2 + OX).astype(np.float32), (ysrc + OY).astype(np.float32), cv2.INTER_CUBIC)
# ink: dark letters on light paint; local background via large blur to cancel the gradient/reflection
bg = cv2.GaussianBlur(out, (0, 0), 25)
d = np.clip((bg - out - 18) / 40, 0, 1)
# drop the grille below the letters and the Mercedes roundel above-right of the falcon
d[int((1 + BELOW) * H) - int(ABOVE * H) - 5:] = 0
a = (d * 255).astype(np.uint8)
a = cv2.GaussianBlur(a, (0, 0), 0.8)
rgba = np.zeros(a.shape + (4,), np.uint8); rgba[..., 0:3] = (24, 26, 34); rgba[..., 3] = a
Image.fromarray(rgba).save(sys.argv[2] if len(sys.argv) > 2 else 'art/bf_wordmark_raw.png')
print(rgba.shape)

# ---- clean-up: crisp letters, falcon from the team's own falcon mark, drop noise and the roundel ----
if len(sys.argv) > 4 and sys.argv[4] == 'clean':
    A = d.copy()
    capTop = int(ABOVE * H); capBot = capTop + H
    m = (A > 0.2).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros(m.shape, np.float32)
    cols = A.shape[1]
    fx0, fx1 = int(0.30 * cols), int(0.445 * cols)
    for i in range(1, n):
        x, y, w, h_, area = st[i]
        if area < 150: continue
        cx = x + w / 2
        if fx0 < cx < fx1: continue  # falcon + roundel: replaced below
        if y >= capTop - 0.15 * H and y + h_ <= capBot + 0.2 * H and h_ > 0.3 * H and x > 0.006 * cols:
            keep[lab == i] = 1
    keep = cv2.dilate(keep, np.ones((5, 5), np.uint8))
    soft = np.clip(A * 1.6, 0, 1) * keep
    big = cv2.resize(soft, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    big = cv2.GaussianBlur(big, (0, 0), 2.2)
    big = np.clip((big - 0.42) * 5, 0, 1)
    fin = cv2.resize(big, (A.shape[1], A.shape[0]), interpolation=cv2.INTER_AREA)
    fin = cv2.morphologyEx(fin, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))  # fill specks
    # falcon from logos/bf-favicon-114.png (white bird on dark tile): bird = bright pixels
    fav = np.array(Image.open('logos/bf-favicon-114.png').convert('L')).astype(np.float32) / 255
    bird = np.clip((fav - 0.45) * 4, 0, 1)
    bird[:8] = 0; bird[-8:] = 0; bird[:, :8] = 0; bird[:, -8:] = 0
    ys, xs_ = np.where(bird > 0.5); bird = bird[ys.min():ys.max() + 1, xs_.min():xs_.max() + 1]
    bh = int(1.55 * H); bw = int(bird.shape[1] * bh / bird.shape[0])
    bb = cv2.resize(bird, (bw * 2, bh * 2), interpolation=cv2.INTER_CUBIC)
    bb = np.clip((cv2.GaussianBlur(bb, (0, 0), 2.5) - 0.5) * 5, 0, 1)
    bb = cv2.resize(bb, (bw, bh), interpolation=cv2.INTER_AREA)
    # place: feet on the baseline, centred in the gap between K and F
    gapc = (np.where(fin[capTop:capBot, :int(0.37 * cols)].max(0) > 0.5)[0].max() + int(0.37 * cols) + np.where(fin[capTop:capBot, int(0.37 * cols):].max(0) > 0.5)[0].min()) // 2
    y1 = capBot + int(0.05 * H); y0 = y1 - bh; x0 = gapc - bw // 2 + int(0.05 * bw)
    fin[max(0, y0):y1, x0:x0 + bw] = np.maximum(fin[max(0, y0):y1, x0:x0 + bw], bb[max(0, -y0):])
    ys, xs_ = np.where(fin > 0.05)
    fin = fin[ys.min():ys.max() + 1, xs_.min():xs_.max() + 1]
    rgba = np.zeros(fin.shape + (4,), np.uint8); rgba[..., 0:3] = (22, 24, 32); rgba[..., 3] = (fin * 255).astype(np.uint8)
    Image.fromarray(rgba).save('art/bf_wordmark.png'); print('clean', rgba.shape)
