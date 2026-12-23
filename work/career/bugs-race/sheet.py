import sys,glob
from PIL import Image,ImageDraw
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sys.argv[4:]
ims=[]
for f in fs:
    i=Image.open(f).convert('RGB'); i=i.resize((w,int(i.height*w/i.width))); ImageDraw.Draw(i).text((w//2-60,4),f.replace('\\','/').split('/')[-1],fill=(255,0,255)); ims.append(i)
h=max(i.height for i in ims); s=Image.new('RGB',(cols*w,h*((len(ims)+cols-1)//cols)))
for n,i in enumerate(ims): s.paste(i,((n%cols)*w,(n//cols)*h))
s.save(out,quality=88)
