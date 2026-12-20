# preview the raw / cleaned paint map for an s range, masked to the asphalt edge .. barrier band
import sys, json, numpy as np
from PIL import Image
sp, s0, s1, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
J = json.load(open('public/data/spa/track.json')); M = json.load(open('public/data/spa/paint.json'))
W, H = 8192, 578
raw = np.fromfile(sp + '/paint-raw.bin', np.uint8).reshape(H, W)
cln = np.fromfile(sp + '/paint-clean.bin', np.uint8).reshape(H, W)
ref = np.array(Image.open('public/data/spa/paint.png'))
assert (ref == raw).all(), 'decoder mismatch'
P = np.array([[150,0,150],[110,110,115],[70,140,50],[215,205,170],[40,170,140],[200,40,40],[230,190,40],[250,250,250],[20,50,20]], np.uint8)
ds, de, E, rows, seg = M['ds'], M['de'], M['E'], M['rows'], M['segCols']
cols = np.arange(int(s0 / ds), int(s1 / ds))
def strip(a):
    o = np.zeros((rows, len(cols), 3), np.uint8)
    for j, c in enumerate(cols):
        sg = c // seg; x = c - sg * seg
        o[:, j] = P[a[sg * rows:(sg + 1) * rows, x]]
    # mask: inside the asphalt and beyond the barrier -> dim
    step = J['step']; n = J['n']
    for j, c in enumerate(cols):
        k = int(round(c * ds / step)) % n
        hw = J['width'][k] / 2
        for r in range(rows):
            t = r * de - E; e = abs(t) - hw
            v = J['vergeL' if t < 0 else 'vergeR'][k]
            if e < 0 or e > v: o[r, j] = o[r, j] // 3
    return o
img = np.concatenate([strip(raw), np.full((4, len(cols), 3), 255, np.uint8), strip(cln)], 0)
Image.fromarray(img).resize((img.shape[1] * 2, img.shape[0] * 2), Image.NEAREST).save(out)
