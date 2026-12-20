import numpy as np, cv2
# (observed photo colour, albedo to paint) RGB
PAL=[
 ((13,13,14),(14,14,17)),        # black
 ((37,39,52),(17,19,34)),        # deep shade/black-navy
 ((14,18,85),(22,30,128)),       # navy
 ((94,174,233),(98,178,238)),    # light blue
 ((66,136,208),(58,128,212)),    # mid blue
 ((35,95,173),(34,88,176)),      # deep blue lines
 ((242,114,74),(244,104,30)),    # orange (sun)
 ((145,49,37),(214,74,22)),      # orange (shade)
 ((176,185,199),(236,239,243)),  # white
 ((225,230,236),(240,243,246)),  # white sun
 ((71,75,81),(90,98,112)),       # shaded white / grey
]
def quantise(bgr,keep=0.35,blur=1.2):
    rgb=cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB)
    s=cv2.GaussianBlur(rgb,(0,0),blur)
    lab=cv2.cvtColor(s,cv2.COLOR_RGB2LAB).astype(np.float32)
    po=np.array([p[0] for p in PAL],np.uint8).reshape(1,-1,3)
    pl=cv2.cvtColor(po,cv2.COLOR_RGB2LAB).reshape(-1,3).astype(np.float32)
    h,w=lab.shape[:2]
    d=((lab.reshape(-1,1,3)-pl[None])**2).sum(-1)
    idx=d.argmin(1).reshape(h,w)
    alb=np.array([p[1] for p in PAL],np.float32)[idx]
    obs=np.array([p[0] for p in PAL],np.float32)[idx]
    # keep a fraction of local tone variation
    ratio=np.clip((s.astype(np.float32)+8)/(obs+8),0.75,1.25)
    out=alb*(1-keep+keep*ratio)
    # sharp detail from original luminance
    g=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY).astype(np.float32);gb=cv2.GaussianBlur(g,(0,0),2.5)
    det=np.clip((g-gb)*0.6,-40,40)[...,None]
    return np.clip(out+det,0,255).astype(np.uint8),idx
