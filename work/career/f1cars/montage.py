import sys
from pathlib import Path
from PIL import Image,ImageDraw
d=Path(sys.argv[1]);fs=sorted(d.glob('*.jpg'),key=lambda p:int(p.stem) if p.stem.isdigit() else 99);sel=sys.argv[3].split(',') if len(sys.argv)>3 else None
fs=[f for f in fs if not sel or f.stem in sel]
W=int(sys.argv[4]) if len(sys.argv)>4 else 520;C=int(sys.argv[5]) if len(sys.argv)>5 else 3;H=W*2//3
im=Image.new('RGB',(W*C,H*((len(fs)+C-1)//C)))
for n,f in enumerate(fs):
    a=Image.open(f).convert('RGB');a.thumbnail((W,H));im.paste(a,(n%C*W,n//C*H));ImageDraw.Draw(im).text((n%C*W+4,n//C*H+4),f.stem,fill=(255,0,255))
im.save(sys.argv[2],quality=88)
