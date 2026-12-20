# Mosaic terrarium tiles and sample heights at lat/lon.
import numpy as np, math, glob, os
from PIL import Image
Z = 14
def load_mosaic(folder='data/raw/dem'):
    fs = glob.glob(os.path.join(folder, f'{Z}_*.png'))
    xs = sorted({int(os.path.basename(f).split('_')[1]) for f in fs}); ys = sorted({int(os.path.basename(f).split('_')[2][:-4]) for f in fs})
    H = np.zeros((len(ys) * 256, len(xs) * 256), np.float64)
    for f in fs:
        _, x, y = os.path.basename(f)[:-4].split('_'); x, y = int(x), int(y)
        a = np.asarray(Image.open(f).convert('RGB')).astype(np.float64)
        h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        H[(y - ys[0]) * 256:(y - ys[0] + 1) * 256, (x - xs[0]) * 256:(x - xs[0] + 1) * 256] = h
    return H, xs[0], ys[0]
import sys; sys.path.insert(0, os.path.dirname(__file__))
from tracks import config as _config
H, X0, Y0 = load_mosaic(os.path.join(_config()['raw'], 'dem'))
def pix(lat, lon):
    n = 2 ** Z; x = (lon + 180) / 360 * n; r = math.radians(lat)
    y = (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n
    return (x - X0) * 256 - 0.5, (y - Y0) * 256 - 0.5
def sample(lat, lon):
    lat = np.asarray(lat, float); lon = np.asarray(lon, float)
    n = 2 ** Z; x = (lon + 180) / 360 * n; r = np.radians(lat)
    y = (1 - np.log(np.tan(r) + 1 / np.cos(r)) / np.pi) / 2 * n
    px = (x - X0) * 256 - 0.5; py = (y - Y0) * 256 - 0.5
    from scipy.ndimage import map_coordinates
    return map_coordinates(H, [py, px], order=3, mode='nearest')
