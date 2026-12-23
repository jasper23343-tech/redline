import cv2, numpy as np, sys
sys.path.insert(0,'work')
from tps import warp
src=cv2.imread('refs/crr_right_b.jpg')
src=src[:800]
pairs=[((305,597),(989,743)),((1062,655),(3361,743)),((790,498),(2430,270)),((900,520),(2760,420)),((905,690),(2760,790)),
((462,548),(1415,505)),((525,640),(1495,740)),((1250,575),(3900,540)),((155,505),(180,400)),
((305,700),(989,1011)),((1062,765),(3361,1011))]
# boundary anchors by affine from wheels: x: 3.13/px
sxa=(3361-989)/(1062-305.0)
def aff(p): return (989+(p[0]-305)*sxa, 743+(p[1]-597)*sxa*0.95)
for p in [(40,380),(40,780),(600,300),(1000,300),(1400,300),(1400,780),(700,780)]:
    pairs.append((p,aff(p)))
out=warp(src,pairs,4096,1024,lam=50)
cv2.imwrite('work/right_warp.png',out)
lines=cv2.imread('../templates/bmw/lines.png',cv2.IMREAD_UNCHANGED)[:1024]
ov=out.copy(); ov[lines[:,:,3]>60]=(0,255,255)
cv2.imwrite('work/right_overlay.jpg',cv2.resize(ov,(2048,512)))
