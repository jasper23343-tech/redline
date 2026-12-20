"""Fills every pixel outside the car's silhouette with the colour of the nearest car pixel, per atlas region,
so texture filtering at the silhouette never pulls in background.  python -I bleed.py <in.png> <mask.png> <out.png>"""
import sys
import cv2
import numpy as np

src, mask_path, out = sys.argv[1:4]
img = cv2.imread(src, cv2.IMREAD_COLOR)
mask = cv2.imread(mask_path, cv2.IMREAD_GRAYSCALE)
S = img.shape[0]
regions = [(0, 0, S, S // 4), (0, S // 4, S, S // 4), (0, S // 2, S, S * 3 // 8), (0, S * 7 // 8, S // 2, S // 8), (S // 2, S * 7 // 8, S // 2, S // 8)]
for x, y, w, h in regions:
    car = mask[y:y + h, x:x + w] > 0
    if not car.any():
        continue
    # labels of the nearest car pixel for every empty pixel
    _, labels = cv2.distanceTransformWithLabels((~car).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    lut_y = np.zeros(labels.max() + 1, np.int32)
    lut_x = np.zeros(labels.max() + 1, np.int32)
    zero = ~car
    zy, zx = np.nonzero(car)
    lab = labels[zy, zx]
    lut_y[lab] = zy
    lut_x[lab] = zx
    sub = img[y:y + h, x:x + w]
    ey, ex = np.nonzero(zero)
    l = labels[ey, ex]
    sub[ey, ex] = sub[lut_y[l], lut_x[l]]
cv2.imwrite(out, img)
