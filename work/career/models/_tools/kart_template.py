import json,sys
from PIL import Image,ImageDraw,ImageFont
d='C:/Users/soups/Documents/redline/work/career/models/kart/'
u=json.load(open(d+'uv.json'))
for team,faces in u.items():
    im=Image.new('RGB',(2048,1024),(24,25,28));p=ImageDraw.Draw(im)
    # islands: faces that share a uv corner
    par=list(range(len(faces)))
    def find(i):
        while par[i]!=i:par[i]=par[par[i]];i=par[i]
        return i
    seen={}
    for i,f in enumerate(faces):
        for q in f[2]:
            k=tuple(q)
            if k in seen:par[find(i)]=find(seen[k])
            else:seen[k]=i
    isl={}
    for i,f in enumerate(faces):
        p.polygon([tuple(q) for q in f[2]],fill=(205,205,205),outline=(70,70,76))
        isl.setdefault(find(i),[]).append(f)
    font=ImageFont.truetype('arialbd.ttf',22)
    # sheet areas as tools/kart_shells.py lays them out
    for text,x,y in [('FRONT BUMPER FACE',625,100),('FRONT BUMPER TOP',625,322),('SIDE POD RIGHT (nose end to the right)',365,614),('SIDE POD LEFT (nose end to the left)',1088,614),
        ('BUMPER BLADE RIGHT',225,930),('BUMPER BLADE LEFT',655,930),('FRONT NUMBER PLATE',1490,195),('FRONT PANEL / NOSE',1660,640),('REAR NUMBER PLATE',1882,82),('REAR BUMPER PADS',1882,227)]:
        p.text((x,y),text,font=font,anchor='mm',fill=(200,20,20),stroke_width=3,stroke_fill=(255,255,255))
    im.save(d+f'uv-template-{team}.png')
    print(team,len(faces),len(isl),sorted({f[0] for f in faces}))
