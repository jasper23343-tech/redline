# python work/career/ui/grid.py <out.png> <four images...>
import sys
from PIL import Image
c = Image.new('RGB', (1920, 1080))
for i, n in enumerate(sys.argv[2:6]):
    a = Image.open(n).convert('RGB'); a.thumbnail((960, 540), Image.LANCZOS); c.paste(a, ((i % 2) * 960, (i // 2) * 540))
c.save(sys.argv[1])
