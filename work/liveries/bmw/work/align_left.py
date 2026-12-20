import cv2, numpy as np, sys
src=cv2.imread('refs/as_asimg_321_5166799b6a53450.jpg')
lines=cv2.imread('../templates/bmw/lines.png',cv2.IMREAD_UNCHANGED)
sx,sy=4.107,3.9
fx,fy=237,380
# affine: dst = M * src
M=np.float32([[sx,0,735-fx*sx],[0,sy,743-fy*sy]])
out=cv2.warpAffine(src,M,(4096,1024),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0))
cv2.imwrite('work/left_warp.png',out)
L=lines[1024:2048]
ov=out.copy()
a=L[:,:,3:4]/255.0
ov=(ov*(1-a)+L[:,:,:3]*a).astype(np.uint8)
# draw red tint for lines
ov[L[:,:,3]>60]=(0,255,255)
cv2.imwrite('work/left_overlay.jpg',cv2.resize(ov,(2048,512)))
print(L.shape)
