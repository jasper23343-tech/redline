# composite: real onboard frame (top) above the game shot (bottom), both 1280x720 -> work/spa/compare/<name>.jpg
import sys
from PIL import Image, ImageDraw
f, game, name = int(sys.argv[1]), sys.argv[2], sys.argv[3]
crop = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0   # keep the top fraction of both (the view above the dash)
a = Image.open('data/raw/spa/video/frames/f%03d.jpg' % f).resize((1280, 720))
b = Image.open('work/spa/compare/game/%s.jpg' % game).resize((1280, 720))
h = int(720 * crop)
out = Image.new('RGB', (1280, 2 * h + 6), (255, 255, 255))
out.paste(a.crop((0, 0, 1280, h)), (0, 0)); out.paste(b.crop((0, 0, 1280, h)), (0, h + 6))
d = ImageDraw.Draw(out)
d.text((10, 10), 'real f%03d' % f, fill=(255, 255, 0)); d.text((10, h + 16), 'game ' + game, fill=(255, 255, 0))
out.save('work/spa/compare/%s.jpg' % name, quality=88)
