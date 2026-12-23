import pickle, sys
from pack import *
g = Glb(); O = '../out/people/'
z = np.load(O + 'head.npz'); g.mesh('Head', z['p'], z['n'], z['t'], dict(_AO=np.repeat(np.round(z['ao'][:, None] * 255), 4, 1).astype(np.uint8)))
for k, d in pickle.load(open(O + 'hair.pkl', 'rb')).items():
    for n, v in d.items(): g.cards(k, n, v)
if os.path.exists(O + 'body.pkl'):
    b = pickle.load(open(O + 'body.pkl', 'rb')); g.j['extras']['poses'] = b['poses']
    for n, m in b['mesh'].items(): g.mesh(n, m['p'], m['n'], m['t'], m['x'], 10000., 1.)
if os.path.exists(O + 'gear.pkl'):
    from dress import packed
    for n, m in pickle.load(open(O + 'gear.pkl', 'rb')).items(): q = packed(m); g.mesh(n, q['p'], q['n'], q['t'], q['x'])
g.write(sys.argv[1] if len(sys.argv) > 1 else O + 'driver.glb')
