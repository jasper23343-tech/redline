import sys,glob,os
from PIL import Image,ImageDraw
out,cols,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);fs=sys.argv[5:]
rows=-(-len(fs)//cols);s=Image.new('RGB',(cols*w,rows*h),(90,90,95))
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGBA');im.thumbnail((w,h));x,y=i%cols*w,i//cols*h
    s.paste(im,(x+(w-im.width)//2,y),im);ImageDraw.Draw(s).text((x+4,y+4),os.path.basename(f)[:40],fill=(255,255,0))
s.save(out,quality=88)
