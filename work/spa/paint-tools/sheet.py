# all composites side by side for a quick review: pairs (real | game) of the view above the dash
import sys
from PIL import Image
fs = [int(x) for x in sys.argv[2].split(',')]
W, H = 640, 220
out = Image.new('RGB', (2 * W + 4, len(fs) * (H + 4)), (255, 255, 255))
for i, f in enumerate(fs):
    a = Image.open('data/raw/spa/video/frames/f%03d.jpg' % f).resize((1280, 720)).crop((0, 0, 1280, 440)).resize((W, H))
    b = Image.open('work/spa/compare/game/g-f%d.jpg' % f).resize((1280, 720)).crop((0, 0, 1280, 440)).resize((W, H))
    out.paste(a, (0, i * (H + 4))); out.paste(b, (W + 4, i * (H + 4)))
out.save(sys.argv[1], quality=85)
