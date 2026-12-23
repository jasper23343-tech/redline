import sys,json
from PIL import Image,ImageDraw
out=sys.argv[1];names=sys.argv[2:]
base='C:/Users/soups/Documents/redline/work/career/out/models/raw/'
im=Image.new('RGB',(4*480,len(names)*270),'black');d=ImageDraw.Draw(im)
for j,n in enumerate(names):
    for i,v in enumerate(['front34','side','rear34','top']):
        im.paste(Image.open(base+f'{n}-{v}.png').convert('RGB').resize((480,270)),(i*480,j*270))
    s=json.load(open(base+n+'.json'))
    d.rectangle((0,j*270,470,j*270+16),fill='black')
    d.text((4,j*270+2),f"{n}  size {s['size']} tris {s['tris']} objs {s['objects']}",fill='white')
im.save(out,quality=88)
