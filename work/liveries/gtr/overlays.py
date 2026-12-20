# Real logos over the cleaned sheet art. Each logo is placed by the sheet-pixel quad it covers on the
# official livery sheet (TL, TR, BR, BL of the logo's upright frame), mapped into the atlas through the
# same thin-plate warp as the paint (warp.py), so every logo lands exactly where the team drew it.
import os, subprocess
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, 'build')
LOGOS = os.path.join(HERE, 'logos')
REGION = {'right': (0, 0, 4096, 1024), 'left': (0, 1024, 4096, 1024), 'top': (0, 2048, 4096, 1536)}
RED = (214, 12, 26); YELLOW = (246, 200, 30); WHITE = (244, 244, 242); BLUE = (10, 38, 142)


# ---------- logo rasters (RGBA float 0..1, plus the content rect inside the canvas) ----------
def svg(name, width=2400):
    out = os.path.join(BUILD, 'logos', f'{name}_{width}.png')
    if not os.path.exists(out):
        os.makedirs(os.path.dirname(out), exist_ok=True)
        subprocess.run(['node', os.path.join(HERE, 'raster.mjs'), os.path.join(LOGOS, name + '.svg'), out, str(width)], check=True, capture_output=True)
    im = cv2.imread(out, cv2.IMREAD_UNCHANGED)
    rgba = np.dstack([im[..., 2], im[..., 1], im[..., 0], im[..., 3]]).astype(np.float32) / 255
    ys, xs = np.nonzero(rgba[..., 3] > 0.05)
    return rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def solid(alpha, rgb):
    out = np.zeros(alpha.shape + (4,), np.float32)
    out[..., :3] = np.array(rgb, np.float32) / 255; out[..., 3] = alpha
    return out


def over(dst, src):
    a = src[..., 3:4]
    rgb = src[..., :3] * a + dst[..., :3] * dst[..., 3:4] * (1 - a)
    al = a + dst[..., 3:4] * (1 - a)
    return np.dstack([rgb / np.maximum(al, 1e-6), al])


def pad(img, px):
    return np.pad(img, ((px, px), (px, px), (0, 0)))


def pirelli_box():
    p = svg('c_Pirelli_logo')
    h, w = p.shape[:2]
    mx, my = int(w * 0.07), int(h * 0.30)
    box = np.zeros((h + 2 * my, w + 2 * mx, 4), np.float32); box[..., :3] = np.array(YELLOW) / 255; box[..., 3] = 1
    box[my:my + h, mx:mx + w] = over(box[my:my + h, mx:mx + w], solid(p[..., 3], RED))
    return box, (0, 0, box.shape[1], box.shape[0])


def motul():
    m = svg('c_Motul_logo')
    return m, (0, 0, m.shape[1], m.shape[0])


def nismo(white_o=False):
    n = svg('c_Nismo_logo')
    red = (n[..., 0] > 0.5) & (n[..., 1] < 0.35)
    rgb = np.where(red[..., None] & (not white_o), np.array(RED, np.float32) / 255, np.array(WHITE, np.float32) / 255)
    out = np.dstack([rgb, n[..., 3]]).astype(np.float32)
    return out, (0, 0, out.shape[1], out.shape[0])


def evisu(outline=0.14):
    e = svg('wvl_evisu-1', 3000)
    h, w = e.shape[:2]
    o = int(h * outline)
    a = pad(e, o + 4)[..., 3]
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * o + 1, 2 * o + 1))
    ring = cv2.dilate(a, k)
    img = solid(ring, WHITE)
    img = over(img, solid(a, RED))
    return img, (o + 4, o + 4, w, h)


def kcmg(white=True, scale=8):
    im = cv2.imread(os.path.join(LOGOS, 'kcmg_logo.png'), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    im = cv2.resize(im, None, fx=scale, fy=scale, interpolation=cv2.INTER_LANCZOS4).clip(0, 1)
    rgba = np.dstack([im[..., 2], im[..., 1], im[..., 0], im[..., 3]])
    # crisp edges after the upscale
    rgba[..., 3] = np.clip((rgba[..., 3] - 0.5) * 2.2 + 0.5, 0, 1)
    if white:
        r, g, b = rgba[..., 0], rgba[..., 1], rgba[..., 2]
        grey = (np.abs(r - g) < 0.08) & (np.abs(g - b) < 0.1) & (r > 0.25) & (r < 0.8)
        dark = (r + g + b) < 0.6
        rgba[grey, :3] = 0.96
        bar = np.zeros(rgba.shape[:2], bool); bar[int(50 * scale):int(60 * scale), int(38 * scale):] = True
        rgba[dark & bar, 3] = 0          # the black subtitle bar goes, its white text stays
    ys, xs = np.nonzero(rgba[..., 3] > 0.05)
    rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return rgba, (0, 0, rgba.shape[1], rgba.shape[0])


# ---------- placement ----------
_maps = {}


def fwd(view, pts):
    """sheet px -> atlas px (full atlas) by searching the view's inverse map."""
    if view not in _maps:
        p = os.path.join(BUILD, f'map_{view}.npy')
        _maps[view] = np.load(p)
    mx, my = _maps[view]
    x0, y0 = REGION[view][:2]
    out = []
    for sx, sy in pts:
        st = 8
        d = (mx[::st, ::st] - sx) ** 2 + (my[::st, ::st] - sy) ** 2
        j, i = np.unravel_index(d.argmin(), d.shape)
        j, i = j * st, i * st
        ya, yb, xa, xb = max(0, j - 2 * st), j + 2 * st + 1, max(0, i - 2 * st), i + 2 * st + 1
        d = (mx[ya:yb, xa:xb] - sx) ** 2 + (my[ya:yb, xa:xb] - sy) ** 2
        jj, ii = np.unravel_index(d.argmin(), d.shape)
        # sub-pixel: local affine from the map's gradient
        J, I = ya + jj, xa + ii
        J1, I1 = min(J + 1, mx.shape[0] - 1), min(I + 1, mx.shape[1] - 1)
        A = np.array([[mx[J, I1] - mx[J, I], mx[J1, I] - mx[J, I]], [my[J, I1] - my[J, I], my[J1, I] - my[J, I]]])
        r = np.array([sx - mx[J, I], sy - my[J, I]])
        try:
            dI, dJ = np.linalg.solve(A, r)
        except np.linalg.LinAlgError:
            dI = dJ = 0
        out.append((x0 + I + dI, y0 + J + dJ))
    return np.array(out, np.float32)


def place(atlas, view, quad, logo, clip=None):
    """quad: sheet px TL, TR, BR, BL of the logo content rect."""
    img, (cx, cy, cw, ch) = logo
    dst = fwd(view, quad)
    src = np.array([[cx, cy], [cx + cw, cy], [cx + cw, cy + ch], [cx, cy + ch]], np.float32)
    H = cv2.getPerspectiveTransform(src, dst)
    h, w = img.shape[:2]
    corners = cv2.perspectiveTransform(np.array([[[0, 0], [w, 0], [w, h], [0, h]]], np.float32), H)[0]
    x0, y0 = np.floor(corners.min(0)).astype(int) - 2
    x1, y1 = np.ceil(corners.max(0)).astype(int) + 2
    rx, ry, rw, rh = REGION[view]
    x0, y0 = max(x0, rx), max(y0, ry); x1, y1 = min(x1, rx + rw), min(y1, ry + rh)
    T = np.array([[1, 0, -x0], [0, 1, -y0], [0, 0, 1]], np.float64) @ H
    # premultiplied warp keeps edges clean
    pm = np.dstack([img[..., :3] * img[..., 3:4], img[..., 3:4]])
    wpm = cv2.warpPerspective(pm, T, (x1 - x0, y1 - y0), flags=cv2.INTER_AREA if np.abs(np.linalg.det(H[:2, :2])) < 1 else cv2.INTER_CUBIC,
                              borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    if wpm.ndim == 2:
        return
    a = np.clip(wpm[..., 3:4], 0, 1)
    col = wpm[..., :3] / np.maximum(a, 1e-6) * 255
    sub = atlas[y0:y1, x0:x1]
    atlas[y0:y1, x0:x1] = sub * (1 - a) + np.clip(col, 0, 255) * a


def fill(atlas, view, quad, rgb, grow=0.0):
    dst = fwd(view, quad)
    c = dst.mean(0); dst = c + (dst - c) * (1 + grow)
    cv2.fillPoly(atlas, [np.round(dst).astype(np.int32)], tuple(float(v) for v in rgb), lineType=cv2.LINE_AA)


def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def rot_cw(x0, y0, x1, y1):
    """text lying on the top view, read from the car's nose (letter tops point to the tail, +x in the sheet)."""
    return [(x1, y0), (x1, y1), (x0, y1), (x0, y0)]


def apply(atlas):
    P = pirelli_box(); M = motul(); N = nismo(white_o=True); NB = nismo(); E = evisu()
    KW = kcmg(white=True); KO = kcmg(white=False)
    # ---- left view (nose at sheet left) ----
    place(atlas, 'left', box(558.9, 754.7, 701.9, 788.0), E)
    fill(atlas, 'left', box(482, 799, 548, 812), RED); place(atlas, 'left', box(483.9, 800.6, 546.4, 810.3), N)
    place(atlas, 'left', box(174, 772, 222, 788), P)
    place(atlas, 'left', box(458, 769, 504, 783), P)
    place(atlas, 'left', [(950, 780), (1005, 774), (1006, 788), (953, 793)], P)
    place(atlas, 'left', box(715.8, 833.9, 778.3, 850.6), M)
    fill(atlas, 'left', box(654, 685, 701, 696), BLUE); place(atlas, 'left', box(656, 686.7, 699, 694.4), KW)
    fill(atlas, 'left', box(137, 776, 168, 789), BLUE); place(atlas, 'left', box(138.75, 777, 166.25, 788), KW)
    # ---- right view (nose at sheet right) ----
    place(atlas, 'right', box(527, 1089.2, 668.3, 1122.5), E)
    fill(atlas, 'right', box(652, 1135, 720, 1148), RED); place(atlas, 'right', box(654.4, 1136.4, 718.3, 1146.7), N)
    place(atlas, 'right', box(982, 1107, 1029, 1125), P)
    place(atlas, 'right', box(698, 1106, 744, 1120), P)
    place(atlas, 'right', [(198.8, 1110.3), (253, 1115.3), (251.3, 1129.5), (196.3, 1125.3)], P)
    place(atlas, 'right', box(422.5, 1170, 486.3, 1187), M)
    fill(atlas, 'right', box(620, 1027, 669, 1040), BLUE); place(atlas, 'right', box(622.5, 1028, 667, 1039), KW)
    fill(atlas, 'right', box(1037, 1111, 1069, 1124), BLUE); place(atlas, 'right', box(1038.6, 1112.9, 1067, 1122.9), KW)
    # ---- top view (nose at sheet left) ----
    fill(atlas, 'top', rot_cw(161, 272, 195, 388), BLUE)
    place(atlas, 'top', rot_cw(163.8, 276.2, 191.9, 383.8), E)
    fill(atlas, 'top', rot_cw(150, 307, 164, 362), BLUE); place(atlas, 'top', rot_cw(151.5, 308.8, 162.3, 360.8), NB)
    place(atlas, 'top', rot_cw(341.9, 245.4, 374.6, 418.5), KO)
    return atlas
