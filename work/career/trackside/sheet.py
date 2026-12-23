import sys
from PIL import Image
out, cols, w, *f = sys.argv[1:]
cols, w = int(cols), int(w); h = w * 9 // 16
s = Image.new('RGB', (cols * w, -(-len(f) // cols) * h))
for i, n in enumerate(f): s.paste(Image.open(n).resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
s.save(out, quality=88)
