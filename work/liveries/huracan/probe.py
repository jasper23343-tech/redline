# Probe atlas: each view tinted (top blue, front pink, sides yellow, rear green) with metre lines and labels,
# to see which view paints which surface. Writes public/liveries/huracan-probe.webp (delete after use).
import numpy as np
from PIL import Image, ImageDraw, ImageFont
L, HY, HX, S = 2.3, 1.3, 1.15, 4096
im = Image.new('RGB', (S, S)); d = ImageDraw.Draw(im)
d.rectangle((0, 0, S, 2048), fill=(250, 235, 120)); d.rectangle((0, 2048, S, 3584), fill=(150, 200, 250))
d.rectangle((0, 3584, 2048, S), fill=(250, 170, 200)); d.rectangle((2048, 3584, S, S), fill=(160, 230, 160))
f = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 36); fs = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 20)
for z in np.arange(-2.3, 2.31, 0.1):
    u = (L - z) / (2 * L) * S; c = (200, 0, 0) if round(z * 10) % 5 == 0 else (0, 0, 160)
    d.rectangle((u - 3, 2048, u + 3, 3584), fill=c)
    for xx in np.arange(-1.0, 1.01, 0.2):
        v = 2048 + (xx + HX) / (2 * HX) * 1536; d.text((u + 5, v), f'{z:.1f}', font=fs, fill=c)
for xx in np.arange(-1.0, 1.01, 0.1):
    v = 2048 + (xx + HX) / (2 * HX) * 1536; d.rectangle((0, v - 1, S, v + 1), fill=(90, 90, 90))
for y in np.arange(0.1, 1.25, 0.05):
    v = 3584 + (1 - y / HY) * 512; c = (200, 0, 0) if round(y * 100) % 10 == 0 else (0, 0, 160)
    d.rectangle((0, v - 2, S, v + 2), fill=c)
    for xx in np.arange(-1.0, 1.01, 0.2):
        u = (HX - xx) / (2 * HX) * 2048; d.text((u, v - 20), f'{y:.2f}', font=fs, fill=(0, 0, 0)); d.text((u + 2048, v - 20), f'{y:.2f}', font=fs, fill=(0, 0, 0))
for xx in np.arange(-1.0, 1.01, 0.1):
    u = (HX - xx) / (2 * HX) * 2048; d.rectangle((u - 1, 3584, u + 1, S), fill=(90, 90, 90)); d.rectangle((S - u - 1, 3584, S - u + 1, S), fill=(90, 90, 90))
im.save('C:/Users/soups/Documents/redline/public/liveries/huracan-probe.webp', quality=92)
