import cv2,numpy as np,sys
sx=float(sys.argv[1]) if len(sys.argv)>1 else 1.799
sy=float(sys.argv[2]) if len(sys.argv)>2 else 1.759
fx,fy=590,1017
M=np.float32([[sx,0,909-fx*sx],[0,sy,(1768-1024)-fy*sy]])
im=cv2.imread('refs/hrt-07.jpg')
w=cv2.warpAffine(im,M,(4096,1024),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite('left_warp.png',w)
lines=cv2.imread('../templates/mustang/lines.png',cv2.IMREAD_UNCHANGED)[1024:2048]
a=lines[...,3:4]/255.0 if lines.shape[2]==4 else 0
ov=(w*(1-a)+ (0,0,255)*a).astype(np.uint8) if lines.shape[2]==4 else w
cv2.imwrite('left_overlay.png',cv2.resize(ov,(2048,512)))
