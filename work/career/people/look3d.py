import numpy as np, cv2
def render(P, T, N, C, views, size, scale, centre, path):
    """small z-buffer renderer for judging shape: smooth normals, key light, no shadows"""
    from numba import njit
    ims = []
    for yaw, pitch in views:
        ca, sa, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch)
        r, u, f = np.array([ca, 0, -sa]), np.array([-sa * sp, cp, -ca * sp]), np.array([sa * cp, sp, ca * cp]); q = P - centre
        v = np.c_[q @ r * scale + size[0] / 2, size[1] / 2 - q @ u * scale, q @ f]; n = np.c_[N @ r, N @ u, N @ f]
        ims.append(_ras(v, n, T, C, size[0], size[1]))
    cv2.imwrite(path, (np.concatenate(ims, 1)[:, :, ::-1] * 255).astype(np.uint8), [1, 90])
from numba import njit
@njit(fastmath=True)
def _ras(v, n, T, C, w, h):
    z = np.full((h, w), -1e9); im = np.full((h, w, 3), .13)
    for t in range(len(T)):
        a, b, c = T[t]; x0, y0, x1, y1, x2, y2 = v[a, 0], v[a, 1], v[b, 0], v[b, 1], v[c, 0], v[c, 1]; A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(A) < 1e-9: continue
        for j in range(max(0, int(min(y0, y1, y2))), min(h - 1, int(max(y0, y1, y2)) + 1) + 1):
            for i in range(max(0, int(min(x0, x1, x2))), min(w - 1, int(max(x0, x1, x2)) + 1) + 1):
                l1 = ((i - x0) * (y2 - y0) - (x2 - x0) * (j - y0)) / A; l2 = ((x1 - x0) * (j - y0) - (i - x0) * (y1 - y0)) / A; l0 = 1 - l1 - l2
                if l0 < 0 or l1 < 0 or l2 < 0: continue
                d = l0 * v[a, 2] + l1 * v[b, 2] + l2 * v[c, 2]
                if d <= z[j, i]: continue
                m = n[a] * l0 + n[b] * l1 + n[c] * l2; m = m / (np.sqrt((m * m).sum()) + 1e-9); z[j, i] = d
                k = max(0., -.6 * m[0] + .5 * m[1] + .62 * m[2]); q = .16 + .95 * k + .1 * max(0., m[0]); col = C[a]
                for e in range(3): im[j, i, e] = min(1., q * col[e]) ** (1 / 2.2)
    return im
