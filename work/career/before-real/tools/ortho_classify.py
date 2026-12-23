"""
Classify the unrolled orthophoto strip (tools/ortho_strip.py) into trackside surface classes.

    python tools/ortho_classify.py spa     # -> data/raw/<id>/ortho/classes.npy + preview pieces (photo over classes)

Classes (uint8):
  0 unknown (deep shadow, trees, roofs)   1 asphalt / grey run-off   2 grass   3 gravel   4 green paint
  5 red paint                             6 yellow paint (pale on the photo)  7 white paint   8 dark (forest, shade)
Colour rules are in HSV, calibrated on k-means clusters of the Spa ORTHO 2023 corridor (work/spa/kmeans.png).
Unknown pixels then take the most common known class around them (iterated 3x3 mode), and a 3x3 mode filter
removes single-pixel noise. Columns are s (DS m), rows are t from -E (left) to +E (right).
"""
import json, os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from tracks import TRACKS

NAMES = ['unknown', 'asphalt', 'grass', 'gravel', 'green', 'red', 'yellow', 'white', 'dark']
PREVIEW = np.array([[255, 0, 255], [110, 110, 118], [70, 140, 60], [225, 215, 190], [40, 190, 160],
                    [220, 40, 40], [245, 205, 40], [250, 250, 250], [20, 40, 25]], np.uint8)


def hsv(rgb):
    r, g, b = [rgb[..., i] / 255.0 for i in range(3)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx - mn
    h = np.zeros_like(mx)
    m = d > 1e-6
    rm = m & (mx == r); gm = m & (mx == g) & ~rm; bm = m & ~rm & ~gm
    h[rm] = ((g - b)[rm] / d[rm]) % 6
    h[gm] = (b - r)[gm] / d[gm] + 2
    h[bm] = (r - g)[bm] / d[bm] + 4
    h *= 60
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    return h, s, mx


def classify(rgb, tune=None):
    P = dict(sat_paint=0.25, v_white=0.88, v_gravel=0.73, s_grey=0.09, v_dark=0.26, pale_yellow=True, beige_gravel=False)
    if tune: P.update(tune)
    h, s, v = hsv(rgb.astype(np.float32))
    c = np.zeros(h.shape, np.uint8)
    grey = s < P['s_grey']
    c[grey & (v >= 0.27)] = 1
    c[grey & (v >= P['v_gravel'])] = 3
    c[grey & (v >= P['v_white'])] = 7
    c[(h >= 60) & (h < 150) & (s >= 0.05) & (v < 0.7)] = 2                      # grass (green-olive)
    c[(h >= 15) & (h < 60) & (s >= 0.09) & (s < 0.32) & (v < 0.72)] = 2          # dry / brown grass
    c[(h >= 150) & (h < 195) & (s >= 0.3) & (v >= 0.4)] = 4                      # teal-green paint
    c[((h >= 335) | (h < 22)) & (s >= P['sat_paint']) & (v >= 0.45)] = 5         # red (also faded, pinkish)
    c[(h >= 35) & (h < 70) & (s >= 0.3) & (v >= 0.55)] = 6                       # yellow
    if P['pale_yellow']:
        c[(h >= 22) & (h < 70) & (s >= 0.09) & (s < 0.3) & (v >= 0.78)] = 6      # pale (sun-bleached) yellow
    if P['beige_gravel']:
        c[(h >= 20) & (h < 60) & (s >= 0.06) & (s < 0.3) & (v >= 0.68)] = 3      # beige gravel (Eifel)
    c[v < P['v_dark']] = 8
    return c


def mode3(c, K=9):
    """3x3 majority over classes 1..K-1 (0 ignored); returns (mode, count)"""
    H, W = c.shape
    pad = np.pad(c, 1, mode='edge')
    cnt = np.zeros((K, H, W), np.uint8)
    for dy in range(3):
        for dx in range(3):
            v = pad[dy:dy + H, dx:dx + W]
            for k in range(1, K):
                cnt[k] += v == k
    m = cnt.argmax(0).astype(np.uint8)
    return m, cnt.max(0)


def main():
    tid = sys.argv[1]
    C = TRACKS[tid]
    out = f"{C['raw']}/ortho"
    S = np.load(f'{out}/strip.npy')
    meta = json.load(open(f'{out}/strip.json'))
    c = classify(S, C.get('ortho_tune'))
    for _ in range(6):                     # fill unknowns from their neighbours
        if not (c == 0).any(): break
        m, n = mode3(c)
        c = np.where((c == 0) & (n > 0), m, c)
    m, n = mode3(c)
    c = np.where(n >= 4, m, c)             # despeckle
    np.save(f'{out}/classes.npy', c)
    cols = c.shape[1]
    w = int(400 / meta['ds'])
    os.makedirs(f'{out}/classes', exist_ok=True)
    for a in range(0, cols, w):
        top = S[:, a:a + w]; bot = PREVIEW[c[:, a:a + w]]
        Image.fromarray(np.concatenate([top, bot], 0)).save(f"{out}/classes/s{int(a * meta['ds']):05d}.jpg", quality=85)
    hist = np.bincount(c.ravel(), minlength=len(NAMES)) / c.size
    print(' '.join(f'{n}:{p * 100:.1f}%' for n, p in zip(NAMES, hist)))
    if '--export' in sys.argv:
        export(C, c, meta)


EXPORT_E = 36.0      # metres each side of the centreline in the game's paint map
SEG_COLS = 8192      # the map is cut into SEG_COLS-wide segments stacked vertically (WebGL texture size limit)


def export(C, c, meta):
    """public/data/<id>/paint.png (8-bit grey, class per texel) + paint.json. Texel for (s, t):
    col = floor(s / ds) wrapped to cols, row = round((t + E) / de); seg = col // segCols;
    image x = col - seg * segCols, image y = seg * rows + row"""
    de, ds = meta['de'], meta['ds']
    mid = c.shape[0] // 2
    k = int(round(EXPORT_E / de))
    m = c[mid - k:mid + k + 1]
    rows, cols = m.shape
    nseg = -(-cols // SEG_COLS)
    img = np.zeros((nseg * rows, min(cols, SEG_COLS)), np.uint8)
    for g in range(nseg):
        part = m[:, g * SEG_COLS:(g + 1) * SEG_COLS]
        img[g * rows:(g + 1) * rows, :part.shape[1]] = part
    Image.fromarray(img, 'L').save(f"{os.environ.get('OUT', C['out'])}/paint.png", optimize=True)
    json.dump({'ds': ds, 'de': de, 'E': EXPORT_E, 'rows': rows, 'cols': cols, 'segCols': SEG_COLS,
               'classes': NAMES, 'source': 'orthophoto, tools/ortho_classify.py'},
              open(f"{os.environ.get('OUT', C['out'])}/paint.json", 'w'), indent=1)
    print('paint map', img.shape, os.path.getsize(f"{os.environ.get('OUT', C['out'])}/paint.png") // 1024, 'KB')


if __name__ == '__main__':
    main()
