from warp import *
Y=2048
w=warp([(1000,575),(606,453),(300,700),(750,762)],[(2840,2290),(2840,3345),(3900,3150),(3920,2470)],(2000,Y,2096,1536),'hood')
a=cv2.imread('hood_ov.png'); cv2.imwrite('hood_ov_s.png',cv2.resize(a,(1400,1026)))
