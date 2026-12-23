"""Top-down check of a built cross-section: python tools/xsec_plot.py <track.json> <out.png> [osm.json]"""
import json, sys, math
import numpy as np
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection, LineCollection
t = json.load(open(sys.argv[1], encoding='utf-8'))
X, Z, n, st = np.array(t['x']), np.array(t['z']), t['n'], t['step']
tx = np.gradient(np.r_[X[-1], X, X[0]])[1:-1]; tz = np.gradient(np.r_[Z[-1], Z, Z[0]])[1:-1]
l = np.hypot(tx, tz); rx, rz = -tz / l, tx / l
hw = np.array(t['width']) / 2
def P(side, e):   # world points at e beyond the edge (array per sample)
    d = side * (hw + e); return X + rx * d, -(Z + rz * d)
def band(side, e0, e1, color, mask=None):
    ax0, az0 = P(side, e0); ax1, az1 = P(side, e1); polys = []
    for k in range(n):
        j = (k + 1) % n
        if mask is not None and not (mask[k] and mask[j]): continue
        polys.append([(ax0[k], az0[k]), (ax0[j], az0[j]), (ax1[j], az1[j]), (ax1[k], az1[k])])
    return PolyCollection(polys, facecolors=color, edgecolors='none')
spots = {s['name']: s for s in t['sections']}
names = [s['name'] for s in t['sections']]
import os
if os.environ.get('ONLY'): names = os.environ['ONLY'].split(',')
nc = min(6, len(names) + 1); nr = -(-(len(names) + 1) // nc)
fig, axs = plt.subplots(nr, nc, figsize=(6 * nc, 6 * nr)); axs = np.array(axs).ravel()
for ai, nm in enumerate(names + ['overview']):
    ax = axs[ai]
    for side, tag in ((-1, 'L'), (1, 'R')):
        V = np.array(t.get('verge' + tag, t['verge'])); pv = np.array(t.get('pave' + tag, np.zeros(n)))
        g0 = np.array(t.get('grav0' + tag, np.zeros(n))); g1 = np.array(t.get('grav1' + tag, np.zeros(n)))
        ax.add_collection(band(side, 0, V, '#7fb36a'))
        ax.add_collection(band(side, 0, pv, '#555a60', pv > 0.1))
        ax.add_collection(band(side, g0, g1, '#d8c79a', g1 - g0 > 0.1))
        kb = np.array(t.get('kerb' + tag, t['kerb'])) > 0
        ax.add_collection(band(side, 0, 1.1, '#e03030', kb))
        bx, bz = P(side, V); wall = np.array(t.get('wall' + tag, np.zeros(n)))
        segs = [[(bx[k], bz[k]), (bx[(k + 1) % n], bz[(k + 1) % n])] for k in range(n)]
        ax.add_collection(LineCollection(segs, colors=np.where(wall[:, None] > 0, [[0.6, 0, 0.7, 1]], [[0.1, 0.2, 0.9, 1]]), linewidths=1.2))
    ax.add_collection(band(1, -2 * hw, 0, '#2b2d30'))
    if nm == 'overview':
        ax.set_xlim(X.min() - 50, X.max() + 50); ax.set_ylim(-Z.max() - 50, -Z.min() + 50)
    else:
        s = spots[nm]; s0, s1 = s['s0'], s['s1'] if s['s1'] > s['s0'] else s['s1'] + t['length']
        ks = (np.arange(int(s0 / st), int(s1 / st)) % n)
        cxm, czm = X[ks].mean(), -Z[ks].mean(); r = max(np.ptp(X[ks]), np.ptp(Z[ks])) / 2 + 60
        ax.set_xlim(cxm - r, cxm + r); ax.set_ylim(czm - r, czm + r)
        ax.annotate('start', (X[ks[0]], -Z[ks[0]]), color='k')
    ax.set_aspect('equal'); ax.set_title(nm); ax.set_facecolor('#c9d9b8')
plt.tight_layout(); plt.savefig(sys.argv[2], dpi=55)
