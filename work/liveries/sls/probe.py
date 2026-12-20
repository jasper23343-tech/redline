# Probe atlas: top view striped by z, front view striped by y, to see which view the nose shows and where.
# Writes public/liveries/sls-probe.webp (render with &img=liveries/sls-probe or similar).
import numpy as np
from PIL import Image, ImageDraw, ImageFont
L, HY, HX, S = 2.3, 1.3, 1.15, 4096
im = Image.new('RGB', (S, S), (240, 240, 240)); d = ImageDraw.Draw(im)
f = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 40)
cols = [(230, 30, 30), (30, 140, 30), (30, 60, 220), (200, 140, 0)]
for i, z in enumerate(np.arange(-2.30, -1.40, 0.05).tolist() + np.arange(1.50, 2.31, 0.05).tolist()):
    u = (L - z) / (2 * L) * S
    d.rectangle((u - 4, 2048, u + 4, 3584), fill=cols[i % 4])
    for xx in (-0.9, -0.3, 0.3, 0.9):
        v = 2048 + (xx + HX) / (2 * HX) * 1536
        d.text((u - 30, v), f'{z:.2f}', font=f, fill=cols[i % 4])
for i, y in enumerate(np.arange(0.10, 1.0, 0.04)):
    v = 3584 + (1 - y / HY) * 512
    d.rectangle((0, v - 2, 4096, v + 2), fill=(120, 0, 160) if i % 2 else (0, 150, 150))
    for xx in (-0.8, -0.2, 0.4):
        u = (HX - xx) / (2 * HX) * 2048
        d.text((u + 2048, v - 14), f'{y:.2f}', font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 22), fill=(0, 0, 0))
        d.text((u, v - 14), f'{y:.2f}', font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 22), fill=(0, 0, 0))
im.save('C:/Users/soups/Documents/redline/public/liveries/sls-probe.webp', quality=90)
