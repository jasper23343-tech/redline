import numpy as np
from PIL import Image,ImageDraw
d='C:/Users/soups/Documents/redline/work/career/'
P=np.load(d+'models/f1/work/points.npz')
names=sorted(P.files,key=lambda n:-np.prod(np.ptp(P[n],axis=0)+.02))
allp=np.vstack([P[n] for n in names])
def proj(a,v):
    y=((a[:,1]+5.2)*94).astype(int)
    return np.stack([y,(110-(a[:,2]+.4)*94 if v==0 else 190+a[:,0]*94).astype(int)],1)
def cell(n):
    im=np.full((290,480,3),25,np.uint8)
    for v in (0,1):
        for a,col in ((allp,(80,80,85)),(P[n],(255,80,60))):
            q=proj(a,v);ok=(q[:,0]>=0)&(q[:,0]<480)&(q[:,1]>=0)&(q[:,1]<290)
            im[q[ok,1],q[ok,0]]=col
    return Image.fromarray(im)
for page in range((len(names)+23)//24):
    sh=Image.new('RGB',(4*480,6*290),'black');dr=ImageDraw.Draw(sh)
    for i,n in enumerate(names[page*24:page*24+24]):
        x,y=i%4*480,i//4*290;sh.paste(cell(n),(x,y));dr.text((x+4,y+2),n.replace('Carbon Fiber - ','CF ')[:60],fill='white')
    sh.save(d+f'out/models/f1new/parts{page}.png')
print(len(names))
