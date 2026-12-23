# Draws the menu backgrounds: python work/career/ui/back.py
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
W, H = 1920, 1080
rng = np.random.default_rng(4)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def shape(points, blur):
    m = Image.new('L', (W + 400, H + 400)); ImageDraw.Draw(m).polygon([(x + 200, y + 200) for x, y in points], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur)), np.float32)[200:-200, 200:-200] / 255
def blob(x, y, rx, ry, p=1.0):
    return np.exp(-(((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2)) ** p
def over(img, colour, mask):
    c = np.array(colour, np.float32); return img + (c - img) * mask[..., None]
def save(img, name):
    img = img + rng.normal(0, 1.1, img.shape[:2])[..., None]
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save('public/career/' + name, quality=86, method=6)
# charcoal to navy
a = np.zeros((H, W, 3), np.float32) + (13, 13, 14)
a = over(a, (30, 29, 33), np.clip((xx - 150) / 700, 0, 1) * 0.85)
a = over(a, (32, 33, 70), blob(1380, 60, 720, 330) * 0.95)
a = over(a, (31, 32, 44), blob(1850, 420, 420, 380) * 0.6)
a = over(a, (58, 56, 68), shape([(560, -40), (1010, -40), (560, 620), (120, 620)], 10) * (1 - np.clip(yy / 640, 0, 1)) * 0.36)
a = over(a, (62, 60, 84), shape([(700, 120), (1190, -60), (1330, 90), (820, 700), (540, 420)], 14) * (1 - np.clip(yy / 620, 0, 1)) * 0.5)
a = over(a, (17, 17, 40), shape([(1190, 30), (1262, -10), (1560, 330), (1500, 420)], 12) * 0.6)
a = over(a, (22, 22, 52), shape([(660, 170), (820, -40), (880, -40), (640, 260)], 12) * 0.5)
a = over(a, (54, 55, 92), shape([(1400, 330), (1660, -40), (2000, -40), (2000, 60), (1560, 520)], 22) * (1 - np.clip(yy / 520, 0, 1)) * 0.32)
a = over(a, (12, 12, 15), shape([(-40, 560), (520, 560), (300, 1200), (-40, 1200)], 60) * 0.4)
floor = np.clip((yy - 690) / 200, 0, 1) * np.clip(1 - (yy - 890) / 330, 0.35, 1)
a = over(a, (39, 35, 41), floor * blob(1050, 900, 900, 420) * 0.75)
save(a, 'ui-back.webp')
# recognition
p = np.zeros((H, W, 3), np.float32) + (24, 20, 56)
p = over(p, (108, 26, 176), blob(420, 300, 560, 420))
p = over(p, (150, 60, 205), blob(170, 130, 300, 260) * 0.55)
p = over(p, (74, 24, 140), blob(500, 820, 620, 360) * 0.75)
p = over(p, (46, 44, 120), blob(980, 560, 560, 420) * 0.6)
p = over(p, (20, 32, 66), blob(1560, 480, 440, 520) * 0.75)
p = over(p, (12, 12, 30), np.clip((xx - 1500) / 520, 0, 1) * 0.8)
p = over(p, (190, 120, 235), shape([(-60, 190), (330, 470), (120, 640), (-60, 520)], 10) * 0.22)
p = over(p, (170, 90, 225), shape([(300, -40), (560, -40), (330, 330), (190, 230)], 12) * 0.2)
p = over(p, (58, 14, 110), shape([(-60, -40), (190, -40), (420, 260), (330, 420), (-60, 100)], 12) * 0.34)
p = over(p, (120, 108, 190), shape([(820, -40), (1200, -40), (760, 520), (560, 320)], 16) * (1 - np.clip(yy / 560, 0, 1)) * 0.28)
p = over(p, (9, 9, 26), np.clip((yy - 760) / 360, 0, 1) * 0.55)
line = Image.new('L', (W, H)); d = ImageDraw.Draw(line)
for x in range(72, W, 154): d.line([(x, 0), (x, H)], fill=255)
for y in range(118, H, 156): d.line([(0, y), (W, y)], fill=255)
p = over(p, (16, 8, 44), np.asarray(line, np.float32) / 255 * 0.22)
dots = Image.new('L', (W * 2, H * 2)); d = ImageDraw.Draw(dots)
for x, y in [(306, 118), (0, 742), (196, 898), (1612, 118), (1846, 430)]: d.ellipse([x * 2 - 11, y * 2 - 11, x * 2 + 11, y * 2 + 11], fill=255)
p = over(p, (12, 6, 34), np.asarray(dots.resize((W, H), Image.LANCZOS), np.float32) / 255 * 0.85)
save(p, 'ui-recognition.webp')
for n in ['ui-back', 'ui-recognition']: Image.open(f'public/career/{n}.webp').save(f'work/career/out/ui/{n}.png')
