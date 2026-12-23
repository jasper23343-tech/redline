import cv2,numpy as np,os,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
S=4096
mask=cv2.imread('../templates/mustang/mask.png',0)
paint=(mask==255)
atlas=np.full((S,S,3),(120,45,16),np.uint8)  # BGR deep blue fallback (#102d78)

def nearest_fill(img,valid):
    _,lab=cv2.distanceTransformWithLabels((~valid).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    zy,zx=np.nonzero(valid); l=lab[zy,zx]
    ly=np.zeros(lab.max()+1,np.int32); lx=np.zeros(lab.max()+1,np.int32); ly[l]=zy; lx[l]=zx
    ey,ex=np.nonzero(~valid); ll=lab[ey,ex]
    out=img.copy(); out[ey,ex]=img[ly[ll],lx[ll]]; return out

# ---- left side from photo
left=cv2.imread('left_warp.png')
bg=cv2.imread('left_bg.png',0)>0
pl=paint[1024:2048]
nonpaint=(~pl).astype(np.uint8)
near=cv2.dilate(nonpaint,np.ones((13,13),np.uint8))>0
valid=(~bg)&(~near)
valid[470:640,300:680]=False  # photo headlight cluster
_h=cv2.cvtColor(left,cv2.COLOR_BGR2HSV)
valid[:460,:1450]&=~((_h[:460,:1450,1]<95)&(_h[:460,:1450,2]>110))   # pale sheen on hood side
valid=cv2.erode(valid.astype(np.uint8),np.ones((5,5),np.uint8))>0
left_f=nearest_fill(left,valid)
# remove baked reflections inside blue paint: normalised blur restricted to blue pixels
hsv=cv2.cvtColor(left_f,cv2.COLOR_BGR2HSV).astype(np.float32)
bl=((hsv[...,0]>100)&(hsv[...,0]<135)&(hsv[...,1]>110)).astype(np.float32)
bl=cv2.erode(bl,np.ones((5,5),np.uint8))
num=cv2.GaussianBlur(left_f.astype(np.float32)*bl[...,None],(0,0),14)
den=cv2.GaussianBlur(bl,(0,0),14)[...,None]+1e-4
sm=num/den
a=cv2.GaussianBlur(bl,(0,0),2)[...,None]
left_f=(left_f*(1-a)+sm*a).astype(np.uint8)
atlas[1024:2048]=left_f
cv2.imwrite('left_final.png',left_f)

# ---- right side: mirror, re-flip text boxes
right=left_f[:,::-1].copy()
# text boxes in left atlas px (x0,y0,x1,y1); pasted un-mirrored at mirrored location
boxes=[(1555,450,1865,760),(1880,480,2410,650),(1880,650,2400,750),(1570,775,2230,835),(1195,455,1370,560),(2200,345,2550,385),
       (3440,500,3790,790),(1215,600,1445,820),(370,650,520,700),(370,745,520,820),(3800,590,3850,670)]
for (x0,y0,x1,y1) in boxes:
    crop=left_f[y0:y1,x0:x1]
    nx0=S-x1
    right[y0:y1,nx0:nx0+(x1-x0)]=crop
atlas[0:1024]=right

BLUE=np.array((105,38,18),np.uint8)  # BGR of (18,38,105)
# ---- top: blue base, hood from photo homography
top=np.zeros((1536,S,3),np.uint8); top[:]=BLUE
hw=cv2.imread('top_hood_clean.png')
hm=np.zeros((1536,S),np.uint8)
poly=np.array([[2770,2255-2048],[2770,3335-2048],[3870,3275-2048],[3995,2900-2048],[3870,2315-2048]],np.int32)
cv2.fillPoly(hm,[poly],255)
hm=cv2.erode(hm,np.ones((9,9),np.uint8))
top=np.where(hm[...,None]>0,hw,top)
top=cv2.GaussianBlur(top,(0,0),0.8)
top=np.where(hm[...,None]>0,top,np.full_like(top,BLUE))
atlas[2048:3584]=top

# ---- front / rear (vector)
from PIL import Image,ImageDraw
fr=Image.new('RGB',(2048,512),(20,40,110)); d=ImageDraw.Draw(fr)
CARB=(22,24,30)
# lower bumper carbon
d.rectangle([0,395,2048,512],fill=CARB)
# dazzle stripe band hugging the carbon edge, fading upward
import random
random.seed(3)
for i in range(30,2020,30):
    x=i
    hh=int(40+18*np.cos((x-1024)/1024*1.1))
    d.polygon([(x,395),(x+11,395),(x+11+16,395-hh),(x+16,395-hh)],fill=(255,255,255))
d.rectangle([0,380,2048,396],fill=(20,40,110))
d.rectangle([0,395,2048,402],fill=(255,255,255))
fr=np.array(fr)[:,:,::-1]
atlas[3584:4096,0:2048]=fr
rr=Image.new('RGB',(2048,512),(20,40,110)); d=ImageDraw.Draw(rr)
d.rectangle([0,330,2048,512],fill=(24,26,32))
rr=np.array(rr)[:,:,::-1]
atlas[3584:4096,2048:4096]=rr
tone=(255*(np.arange(256)/255.0)**1.3).astype(np.uint8)
out=cv2.LUT(atlas,tone)
cv2.imwrite('livery.png',out)
cv2.imwrite('atlas_sides.png',atlas)
