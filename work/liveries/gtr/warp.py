# Warps the KCMG design sheet (refs/kcmg_GTR_GT3Evisu18_D4f.jpg) onto the atlas views with a thin-plate spline
# fitted on landmark pairs (atlas px -> sheet px). Writes build/warp_<view>.png (atlas-region size, raw colours)
# and build/ov_<view>.png (half size, template lines over the warp) for checking.
#   python -I warp.py [view ...]
import sys, json, os
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__))
T = os.path.join(HERE, '..', 'templates', 'gtr')
OUT = os.path.join(HERE, 'build')
os.makedirs(OUT, exist_ok=True)
REGION = {'right': (0, 0, 4096, 1024), 'left': (0, 1024, 4096, 1024), 'top': (0, 2048, 4096, 1536)}

# landmark pairs: (atlas x, atlas y) -> (sheet x, sheet y); atlas coords are full-atlas px
sys.path.insert(0, HERE)
from landmarks import LM


def tps_fit(src, dst, reg=0.0):
    src = np.asarray(src, float); dst = np.asarray(dst, float); n = len(src)
    d = np.linalg.norm(src[:, None] - src[None], axis=2)
    K = np.where(d > 0, d * d * np.log(d + 1e-12), 0.0) + reg * np.eye(n)
    P = np.hstack([np.ones((n, 1)), src])
    A = np.zeros((n + 3, n + 3)); A[:n, :n] = K; A[:n, n:] = P; A[n:, :n] = P.T
    b = np.zeros((n + 3, 2)); b[:n] = dst
    w = np.linalg.solve(A, b)
    return src, w


def tps_eval(model, pts):
    src, w = model; n = len(src)
    d = np.linalg.norm(pts[:, None] - src[None], axis=2)
    U = np.where(d > 0, d * d * np.log(d + 1e-12), 0.0)
    return U @ w[:n] + w[n] + pts @ w[n + 1:]


def warp_view(view, sheet):
    x0, y0, w, h = REGION[view]
    pairs = LM[view]
    a = np.array([[p[0] - x0, p[1] - y0] for p, _ in pairs], float)
    s = np.array([q for _, q in pairs], float)
    model = tps_fit(a, s, reg=float(LM.get('reg', 0.0)))
    mx = np.empty((h, w), np.float32); my = np.empty((h, w), np.float32)
    xs = np.arange(w, dtype=float)
    for r0 in range(0, h, 64):
        rows = np.arange(r0, min(h, r0 + 64), dtype=float)
        gx, gy = np.meshgrid(xs, rows)
        m = tps_eval(model, np.stack([gx.ravel(), gy.ravel()], 1))
        mx[r0:r0 + len(rows)] = m[:, 0].reshape(gx.shape); my[r0:r0 + len(rows)] = m[:, 1].reshape(gx.shape)
    return mx, my


if __name__ == '__main__':
    sheet = cv2.imread(os.path.join(HERE, 'refs', 'kcmg_GTR_GT3Evisu18_D4f.jpg'))
    lines = cv2.imread(os.path.join(T, 'lines.png'), cv2.IMREAD_UNCHANGED)
    views = sys.argv[1:] or ['left', 'right', 'top']
    for v in views:
        mx, my = warp_view(v, sheet)
        np.save(os.path.join(OUT, f'map_{v}.npy'), np.stack([mx, my]))
        img = cv2.remap(sheet, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 0, 255))
        cv2.imwrite(os.path.join(OUT, f'warp_{v}.png'), img)
        x0, y0, w, h = REGION[v]
        L = lines[y0:y0 + h, x0:x0 + w]
        al = (L[:, :, 3:4] / 255.0)
        ov = (img * (1 - al) + np.array([0, 255, 0]) * al).astype(np.uint8)
        for (p, q) in LM[v]:
            cv2.circle(ov, (int(p[0] - x0), int(p[1] - y0)), 10, (0, 255, 255), 3)
        cv2.imwrite(os.path.join(OUT, f'ov_{v}.jpg'), cv2.resize(ov, (w * 2 // 5, h * 2 // 5), interpolation=cv2.INTER_AREA))
        print('warped', v)
