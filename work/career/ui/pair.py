# python work/career/ui/pair.py <ref n> <ours.png> <out.png>: reference above, ours below
import sys
from PIL import Image
r = Image.open(f'work/career/out/ui/ref{sys.argv[1]}.png').convert('RGB'); o = Image.open(sys.argv[2]).convert('RGB')
w = 1600; f = lambda i: i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
r, o = f(r), f(o); c = Image.new('RGB', (w, r.height + o.height)); c.paste(r, (0, 0)); c.paste(o, (0, r.height)); c.save(sys.argv[3])
