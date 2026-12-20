# Overlay a labelled metre grid on a template view, for measuring. usage: python grid.py <template.png> <view> <out> [scale]
import sys
from PIL import Image, ImageDraw
L, HY, HX = 2.3, 1.3, 1.15
R = {'right': (0, 0, 4096, 1024), 'left': (0, 1024, 4096, 1024), 'top': (0, 2048, 4096, 1536), 'front': (0, 3584, 2048, 512), 'rear': (2048, 3584, 2048, 512)}
src, view, out = sys.argv[1:4]
sc = float(sys.argv[4]) if len(sys.argv) > 4 else 0.5
x0, y0, w, h = R[view]
im = Image.open(src).convert('RGB').crop((x0, y0, x0 + w, y0 + h))
im = im.resize((int(w * sc), int(h * sc)), Image.LANCZOS)
d = ImageDraw.Draw(im)
def hline(v, lab):
    y = v * h * sc; d.line((0, y, im.width, y), fill=(255, 0, 0), width=1); d.text((2, y + 1), lab, fill=(255, 0, 0))
def vline(u, lab):
    x = u * w * sc; d.line((x, 0, x, im.height), fill=(255, 0, 0), width=1); d.text((x + 2, 2), lab, fill=(255, 0, 0))
if view in ('right', 'left', 'top'):
    for i in range(-23, 24, 1):
        z = i / 10
        u = (L - z) / (2 * L) if view in ('right', 'top') else (L + z) / (2 * L)
        if i % 5 == 0: vline(u, f'z{z:+.1f}')
        else:
            x = u * w * sc; d.line((x, 0, x, 8), fill=(255, 0, 0))
if view in ('right', 'left', 'front', 'rear'):
    for i in range(0, 14):
        y = i / 10; hline(1 - y / HY, f'y{y:.1f}')
if view == 'top':
    for i in range(-11, 12):
        x = i / 10; v = (x + HX) / (2 * HX); hline(v, f'x{x:+.1f}')
if view in ('front', 'rear'):
    for i in range(-11, 12):
        x = i / 10; u = (HX - x) / (2 * HX) if view == 'front' else (x + HX) / (2 * HX)
        if i % 2 == 0: vline(u, f'x{x:+.1f}')
im.save(out)
