import json,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
d=Path(sys.argv[1]);u=json.load(open(d/'uv.json'))
S=u['size'];im=Image.new('RGB',(S,S),(24,25,28));p=ImageDraw.Draw(im)
col={'body':(205,205,205),'frontwing':(230,110,110),'rearwing':(110,150,235),'halo':(110,215,130),'underside':(90,90,90)}
for key,q in u['faces']:p.polygon([tuple(x) for x in q],fill=col.get(key.split()[0],(200,200,200)),outline=(60,60,66))
for c in u['charts'].values():
    x,y,w,h=c['rect'];p.rectangle((x,y,x+w,y+h),outline=(255,200,0))
big=ImageFont.truetype('arialbd.ttf',26);small=ImageFont.truetype('arial.ttf',17)
for text,(x,y) in u['labels']:
    head=text.endswith(' (chart)');f=small if head else big;t=text[:-8] if head else text
    l,tp,r,bt=p.textbbox((x,y),t,font=f,anchor='mm')
    p.rectangle((l-3,tp-2,r+3,bt+2),fill=(255,200,0) if head else (10,10,12))
    p.text((x,y),t,font=f,anchor='mm',fill=(0,0,0) if head else (255,255,255))
p.rectangle((S-8,S-8,S,S),fill=(255,255,255))
im.save(d/'uv-template.png')
