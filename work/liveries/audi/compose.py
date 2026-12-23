import cv2,numpy as np,os
from PIL import Image,ImageDraw
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from warp import warp
S=4096
BLUE=(20,80,220); BLK=(10,11,15)
atlas=np.zeros((S,S,3),np.uint8); atlas[:]=BLUE[::-1]   # BGR
def rgb(c): return c[::-1]
def feather(m,r):
    return cv2.GaussianBlur(m.astype(np.float32),(0,0),r)
def put(dst,src,mask):
    a=mask.astype(np.float32)[...,None]
    dst[:]=(dst*(1-a)+src*a).astype(np.uint8)

def nearest_fill(img,valid):
    _,lab=cv2.distanceTransformWithLabels((~valid).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    zy,zx=np.nonzero(valid); l=lab[zy,zx]
    ly=np.zeros(lab.max()+1,np.int32); lx=np.zeros(lab.max()+1,np.int32); ly[l]=zy; lx[l]=zx
    ey,ex=np.nonzero(~valid); ll=lab[ey,ex]
    out=img.copy(); out[ey,ex]=img[ly[ll],lx[ll]]; return out
# -------- left side: door homography
side=warp([(1058,598),(1377,517),(1360,663),(1067,790)],[(1330,1024+420),(2490,1024+400),(2250,1024+880),(1330,1024+950)],(0,1024,4096,1024),'side_door')
hsv=cv2.cvtColor(side,cv2.COLOR_BGR2HSV)
bad=np.zeros((1024,S),bool)
bad[:460,1300:3000]|=(hsv[:460,1300:3000,1]<95)&(hsv[:460,1300:3000,2]>70)   # window glass / grey sheen above door line
bad[600:790,370:610]|=(hsv[600:790,370:610,1]<110)&(hsv[600:790,370:610,2]>110) # photo headlight
bad=cv2.dilate(bad.astype(np.uint8),np.ones((9,9),np.uint8))>0
side=nearest_fill(side,~bad)
L=np.zeros((1024,S,3),np.uint8); L[:]=rgb(BLK)
m=np.zeros((1024,S),np.float32); m[:,:2900]=1; m=feather(m,40); m[:, :]=np.where(np.arange(S)[None,:]<2900,1,m)
m=np.zeros((1024,S),np.float32); m[:,40:2800]=1; m=cv2.GaussianBlur(m,(0,0),45)
put(L,side,m)
# black roof rail above window
rail=np.zeros((1024,S),np.float32); rail[:150,:]=1; rail=cv2.GaussianBlur(rail,(0,0),10)
put(L,np.full_like(L,rgb(BLK)),rail)
# blue tail strip behind rear wheel (pattern-less)
tail=np.zeros((1024,S),np.float32); tail[520:960,3640:4096]=1; tail=cv2.GaussianBlur(tail,(0,0),25)
put(L,np.full_like(L,rgb(BLUE)),tail*0.9)
atlas[1024:2048]=L

# -------- right side: mirror, un-flip door text block
R=L[:,::-1].copy()
for (x0,y0,x1,y1) in [(1300,470,1640,920),(1650,550,2300,860),(2400,540,2900,780),(1650,930,2520,1020)]:
    R[y0:y1,S-x1:S-x0]=L[y0:y1,x0:x1]
atlas[0:1024]=R

# -------- top
T=np.zeros((1536,S,3),np.uint8); T[:]=rgb(BLUE)
# rear deck + engine cover area + roof: black
blk_m=np.zeros((1536,S),np.float32); blk_m[:,300:2480]=1; blk_m=cv2.GaussianBlur(blk_m,(0,0),30)
put(T,np.full_like(T,rgb(BLK)),blk_m)
# hood from photo
hw=warp([(1000,575),(606,453),(300,700),(750,762)],[(2840,2290),(2840,3345),(3900,3150),(3920,2470)],(0,2048,S,1536),'hood')
hm=np.zeros((1536,S),np.float32)
poly=np.array([[2860,2300-2048],[2860,3345-2048],[3880,3160-2048],[3990,2800-2048],[3920,2470-2048]],np.int32)
cv2.fillPoly(hm,[poly],1)
hm=cv2.GaussianBlur(cv2.erode(hm,np.ones((9,9),np.uint8)),(0,0),6)
put(T,hw,hm)
atlas[2048:3584]=T

# wing top + roof rings + front/rear via PIL
img=Image.fromarray(atlas[:,:,::-1].copy()); d=ImageDraw.Draw(img)
def rings(cx,cy,w,col=(255,255,255),lw=None,vertical=False):
    h=w*0.27; lw=lw or max(3,int(w*0.04)); r=h/2
    step=(w-2*r*1.0)/3.0
    for i in range(4):
        x=cx-w/2+r+i*(w-2*r)/3
        bbox=[x-r*1.0,cy-r,x+r*1.0,cy+r] if not vertical else None
        d.ellipse([x-r*1.0,cy-r,x+r*1.0,cy+r],outline=col,width=lw)
# wing (top view): blue with white rings
d.rectangle([40,2190,350,3436],fill=BLUE)
atlas2=np.array(img)[:,:,::-1]
img=Image.fromarray(atlas2[:,:,::-1].copy()); d=ImageDraw.Draw(img)
# roof rings (rotated: draw upright then rotate 90 for nose-right view)
def ring_patch(w,h=None):
    h=h or int(w*0.30); p=Image.new('RGBA',(w,h),(0,0,0,0)); dd=ImageDraw.Draw(p)
    r=h/2; lw=max(3,w//45)
    for i in range(4):
        x=r+i*(w-2*r)/3
        dd.ellipse([x-r,0,x+r,h-1],outline=(255,255,255,255),width=lw)
    return p
rp=ring_patch(380).rotate(90,expand=True)   # reads bottom->top, tops toward rear
img.paste(rp,(2330,2808-rp.height//2),rp)
wp=ring_patch(420).rotate(90,expand=True)
img.paste(wp,(150,2808-wp.height//2),wp)
atlas=np.array(img)[:,:,::-1].copy()

# front
F=Image.new('RGB',(2048,512),BLUE); d=ImageDraw.Draw(F)
d.rectangle([0,455,2048,512],fill=BLK)
rp2=ring_patch(300).convert('RGBA'); F.paste(rp2,(1024-150,250),rp2)
atlas[3584:4096,0:2048]=np.array(F)[:,:,::-1]
# rear
Rr=Image.new('RGB',(2048,512),BLK); d=ImageDraw.Draw(Rr)
d.rectangle([200,60,1850,125],fill=BLUE)
d.rectangle([560,300,1500,440],fill=BLUE)
rp3=ring_patch(380).convert('RGBA'); Rr.paste(rp3,(1024-190,72),rp3)
d.rectangle([0,300,230,512],fill=BLUE); d.rectangle([1818,300,2048,512],fill=BLUE)
atlas[3584:4096,2048:4096]=np.array(Rr)[:,:,::-1]
tone=(255*(np.arange(256)/255.0)**1.3).astype(np.uint8)
cv2.imwrite('livery.png',cv2.LUT(atlas,tone))
