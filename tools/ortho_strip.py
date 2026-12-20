"""
Unroll the orthophotos along the track: a straight strip image, the centreline horizontal.

    python tools/ortho_strip.py spa            # writes data/raw/<id>/ortho/strip.npy (+ strip PNG pieces)

The strip has one column per DS m along the lap (from the start line, in the track's s) and one row per DE m
across it, from E (right of travel, t > 0) at the top... no: row 0 is t = -E (left), the last row t = +E
(right), so "up" in the image is the driver's left. Bilinear samples of the mosaic; pixels outside the
fetched tiles are black.
"""
import json, math, os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from tracks import TRACKS

TID = sys.argv[1]
C = TRACKS[TID]
DS = float(os.environ.get('DS', 0.5))
DE = float(os.environ.get('DE', 0.25))
E = float(os.environ.get('E', 60))
PIECE = float(os.environ.get('PIECE', 400))

Image.MAX_IMAGE_PIXELS = None


class Mosaic:
    def __init__(self, folder):
        idx = json.load(open(f'{folder}/index.json'))
        self.tile, self.px, self.pw = idx['tile'], idx['px'], idx.get('pw', idx['px'])
        self.rx, self.rz = self.tile / self.pw, self.tile / self.px     # metres per pixel east-west, north-south
        self.folder = folder
        self.tiles = {}
        for t in idx['tiles']:
            self.tiles[(t['i'], t['j'])] = None

    def img(self, i, j):
        if (i, j) not in self.tiles:
            return None
        if self.tiles[(i, j)] is None:
            self.tiles[(i, j)] = np.asarray(Image.open(f'{self.folder}/{i}_{j}.jpg').convert('RGB'), np.float32)
        return self.tiles[(i, j)]

    def sample(self, x, z):
        """bilinear RGB at local points (arrays); x east, z south; tile rows go north->south = z increasing"""
        out = np.zeros(x.shape + (3,), np.float32)
        ti = np.floor(x / self.tile).astype(int)
        tj = np.floor(z / self.tile).astype(int)
        for key in set(zip(ti.ravel().tolist(), tj.ravel().tolist())):
            im = self.img(*key)
            if im is None:
                continue
            m = (ti == key[0]) & (tj == key[1])
            u = (x[m] - key[0] * self.tile) / self.rx - 0.5
            v = (z[m] - key[1] * self.tile) / self.rz - 0.5
            u = np.clip(u, 0, self.pw - 1.001); v = np.clip(v, 0, self.px - 1.001)
            u0 = u.astype(int); v0 = v.astype(int); fu = (u - u0)[:, None]; fv = (v - v0)[:, None]
            a = im[v0, u0]; b = im[v0, u0 + 1]; c = im[v0 + 1, u0]; d = im[v0 + 1, u0 + 1]
            out[m] = (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv
        return out


def frame(T):
    x = np.asarray(T['x']); z = np.asarray(T['z'])
    n = len(x)
    tx = np.roll(x, -1) - np.roll(x, 1); tz = np.roll(z, -1) - np.roll(z, 1)
    l = np.hypot(tx, tz); tx /= l; tz /= l
    return x, z, -tz, tx     # right = (-tz, tx)


def main():
    T = json.load(open(f"{os.environ.get('OUT', C['out'])}/track.json"))
    L, step = T['length'], T['step']
    x, z, rx, rz = frame(T)
    n = len(x)
    s = np.arange(0, L, DS)
    k = s / step
    i0 = np.floor(k).astype(int) % n; i1 = (i0 + 1) % n; f = k - np.floor(k)
    cx = x[i0] + (x[i1] - x[i0]) * f; cz = z[i0] + (z[i1] - z[i0]) * f
    nx = rx[i0] + (rx[i1] - rx[i0]) * f; nz = rz[i0] + (rz[i1] - rz[i0]) * f
    nl = np.hypot(nx, nz); nx /= nl; nz /= nl
    e = np.arange(-E, E + 1e-6, DE)
    M = Mosaic(f"{C['raw']}/ortho")
    X = cx[None, :] + e[:, None] * nx[None, :]
    Z = cz[None, :] + e[:, None] * nz[None, :]
    strip = M.sample(X, Z).clip(0, 255).astype(np.uint8)
    out = f"{C['raw']}/ortho"
    np.save(f'{out}/strip.npy', strip)
    json.dump({'ds': DS, 'de': DE, 'E': E, 'length': L, 'rows': len(e), 'cols': len(s)}, open(f'{out}/strip.json', 'w'))
    os.makedirs(f'{out}/strip', exist_ok=True)
    w = int(PIECE / DS)
    for a in range(0, len(s), w):
        Image.fromarray(strip[:, a:a + w]).save(f'{out}/strip/s{int(a * DS):05d}.jpg', quality=88)
    print('strip', strip.shape, 'pieces', math.ceil(len(s) / w))


if __name__ == '__main__':
    main()
