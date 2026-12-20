"""Per-section summary of a built cross-section: python tools/xsec_stats.py <track.json>"""
import json, sys
import numpy as np
t = json.load(open(sys.argv[1], encoding='utf-8')); st = t['step']; n = t['n']
A = {k: np.array(t[k]) for k in t if isinstance(t[k], list) and len(t[k]) == n}
print(f"{'section':14s} {'w':>4s} | {'L verge':>7s} {'pave':>5s} {'grav':>9s} kerb wall | {'R verge':>7s} {'pave':>5s} {'grav':>9s} kerb wall")
for s in t['sections']:
    a, b = int(s['s0'] / st), int(s['s1'] / st)
    ks = np.arange(a, b if b > a else b + n) % n
    row = f"{s['name'][:14]:14s} {A['width'][ks].mean():4.1f} |"
    for tag in 'LR':
        g = A['grav1' + tag][ks] - A['grav0' + tag][ks]
        gs = f"{A['grav0'+tag][ks][g>0].mean():3.0f}-{A['grav1'+tag][ks][g>0].mean():3.0f}{(g>0).mean()*100:3.0f}%" if (g > 0).any() else '-'
        row += f" {A['verge'+tag][ks].mean():5.1f}±{A['verge'+tag][ks].std():<3.0f} {A['pave'+tag][ks].mean():4.1f} {gs:>10s} {A['kerb'+tag][ks].mean()*100:3.0f}% {A['wall'+tag][ks].mean()*100:3.0f}% |"
    print(row)
