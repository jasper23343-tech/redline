"""
Fit the circuit's centreline and width to the orthophoto (build_world.py calls fit() when C['ortho'] is set).

Along every sample a ray goes out each side from the OSM centreline; the photo is classified on it
(ortho_classify.classify) and the road edge is the first stretch of kerb, paint, grass or gravel (>= 0.5 m)
between MIN_E and MAX_E. Where both edges are found, the true centre is offset (eR - eL) / 2 to the right and the
width is eL + eR. Both are cleaned (median over 30 m, gaps filled, gaussian ~10-16 m) and blended back to the
tagged width / zero offset where the photo gives nothing (trees overhead, bridges, the pit straight's pit lane).
The shifted line is resampled to uniform spacing; returns (cx, cz, width, STEP, remap) where remap[k] is the old
fractional sample index of new sample k (for names and other per-sample arrays).
"""
import os
import numpy as np
from scipy.ndimage import median_filter, gaussian_filter1d

from ortho_strip import Mosaic
from ortho_classify import classify

DE = 0.25
MIN_E, MAX_E = 3.2, 10.0
EDGE = (2, 3, 4, 5, 6)        # grass, gravel, green / red / yellow paint
TUNE = [None]


def _edges(M, cx, cz, rx, rz, side):
    e = np.arange(0, MAX_E, DE)
    X = cx[:, None] + side * rx[:, None] * e[None, :]
    Z = cz[:, None] + side * rz[:, None] * e[None, :]
    rgb = M.sample(X, Z)
    c = classify(rgb, TUNE[0])
    hit = np.isin(c, EDGE) & (e[None, :] >= MIN_E)
    run = hit & np.roll(hit, -1, axis=1)          # two pixels in a row (0.5 m)
    run[:, -1] = False
    first = np.where(run.any(1), run.argmax(1), -1)
    out = np.where(first >= 0, e[np.maximum(first, 0)], np.nan)
    # an edge that the photo has no data for (black outside the tiles) is not an edge
    out[(rgb.sum(-1) < 1).all(1)] = np.nan
    return out


def _clean(v, ok, size, sigma):
    n = len(v)
    idx = np.arange(n)
    if ok.sum() < n * 0.2:
        return None, np.zeros(n)
    filled = np.interp(idx, idx[ok], v[ok], period=n)
    filled = median_filter(filled, size=size, mode='wrap')
    w = gaussian_filter1d(ok.astype(float), sigma * 2, mode='wrap')      # confidence: share of good samples nearby
    return gaussian_filter1d(filled, sigma, mode='wrap'), np.clip(w * 1.6 - 0.3, 0, 1)


def fit(C, cx, cz, width, STEP):
    M = Mosaic(f"{C['raw']}/ortho")
    TUNE[0] = C.get('ortho_tune')
    n = len(cx)
    tx = np.roll(cx, -1) - np.roll(cx, 1); tz = np.roll(cz, -1) - np.roll(cz, 1)
    tl = np.hypot(tx, tz); tx /= tl; tz /= tl
    rx, rz = -tz, tx
    eL = _edges(M, cx, cz, rx, rz, -1)
    eR = _edges(M, cx, cz, rx, rz, 1)
    ok = np.isfinite(eL) & np.isfinite(eR)
    W = np.where(ok, eL + eR, np.nan)
    lo, hi = C.get('width_clip', (8.5, 18.0))
    ok &= (W > lo - 0.5) & (W < 19.0)
    off = np.where(ok, (eR - eL) / 2, 0)
    # reject single outliers against the local median
    med = median_filter(np.where(ok, W, np.nanmedian(W[ok])), size=15, mode='wrap')
    ok &= np.abs(np.where(ok, W, med) - med) < 1.5
    Ws, wconf = _clean(np.where(ok, W, 0), ok, 15, 5)
    Os, oconf = _clean(off, ok, 21, 8)
    if Ws is None:
        print('ortho_fit: too few edges found, keeping OSM centreline and widths')
        return cx, cz, width, STEP, np.arange(n, dtype=float)
    Os = np.clip(Os, -2.5, 2.5) * oconf
    newW = width + (np.clip(Ws, lo, min(hi + 2.0, 18.0)) - width) * wconf
    print(f'ortho_fit: edges found on {ok.mean() * 100:.0f}% of samples; width {np.median(width):.1f} -> {np.median(newW):.1f} m '
          f'(min {newW.min():.1f}, max {newW.max():.1f}); centre shift median {np.median(np.abs(Os)):.2f} m, max {np.abs(Os).max():.2f} m')
    px, pz = cx + rx * Os, cz + rz * Os
    # resample to uniform spacing (the shift stretches the line by up to a few % through corners)
    seg = np.hypot(np.diff(px, append=px[0]), np.diff(pz, append=pz[0]))
    cum = np.concatenate([[0], np.cumsum(seg)])
    L = cum[-1]
    s = np.arange(n) * (L / n)
    k = np.interp(s, cum, np.arange(n + 1))
    k0 = np.floor(k).astype(int); f = k - k0
    a, b = k0 % n, (k0 + 1) % n
    lerp = lambda v: v[a] + (v[b] - v[a]) * f
    return lerp(px), lerp(pz), lerp(newW), L / n, k
