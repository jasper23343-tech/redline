# ovcrop.py <view> x0 y0 x1 y1 out [scale]: template lines (thick, magenta) over build/warp_<view>.png crop (region px)
import sys, os, cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
REGION = {'right': (0, 0, 4096, 1024), 'left': (0, 1024, 4096, 1024), 'top': (0, 2048, 4096, 1536), 'front': (0, 3584, 2048, 512), 'rear': (2048, 3584, 2048, 512)}
v = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); out = sys.argv[6]; sc = float(sys.argv[7]) if len(sys.argv) > 7 else 0.5
src = sys.argv[8] if len(sys.argv) > 8 else os.path.join(HERE, 'build', f'warp_{v}.png')
img = cv2.imread(src)
if img.shape[0] == 4096:
    rx, ry, rw, rh = REGION[v]; img = img[ry:ry + rh, rx:rx + rw]
L = cv2.imread(os.path.join(HERE, '..', 'templates', 'gtr', 'lines.png'), cv2.IMREAD_UNCHANGED)
rx, ry, rw, rh = REGION[v]
a = L[ry:ry + rh, rx:rx + rw, 3]
a = cv2.dilate(a, np.ones((3, 3), np.uint8))[..., None] / 255.0
ov = (img * (1 - a) + np.array([255, 0, 255]) * a).astype(np.uint8)[y0:y1, x0:x1]
cv2.imwrite(out, cv2.resize(ov, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA))
