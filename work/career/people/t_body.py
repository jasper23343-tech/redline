import sys, time
from body import *; from look3d import render
names = sys.argv[1].split(','); t0 = time.time(); ims = []
import cv2
for n in names:
    J = np.array(POSES[n]); p, t, limb, s, ax = cloth(J); N = normals(p, t); print(n, len(p), len(t), round(time.time() - t0, 1))
    C = np.array([[.85,.85,.85],[.6,.7,.95],[.95,.7,.6],[.8,.9,.7],[.7,.9,.85]])[limb]
    render(p, t, N, C, [(.35, .05), (-.5, .05)] if len(names) > 1 else [(0, 0), (.6, 0), (3.14, 0)], (420 if len(names) > 1 else 600, 900), 480 if len(names) > 1 else 640, np.array([0, 1.05 if len(names) > 1 else 1.1, 0]), f'../out/people/b{n}.jpg'); ims.append(cv2.imread(f'../out/people/b{n}.jpg'))
    np.savez(f'../out/people/cloth_{n}.npz', p=p, t=t, limb=limb, s=s, ax=ax)
cv2.imwrite('../out/people/body.jpg', np.concatenate(ims, 1))
