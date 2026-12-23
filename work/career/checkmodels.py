import json,struct,glob
for f in sorted(glob.glob('public/career/class[1-4].glb')):
 d=open(f,'rb').read()
 g=json.loads(d[20:20+struct.unpack_from('<I',d,12)[0]])
 ps=[p for m in g['meshes'] for p in m['primitives']]
 print(f,len(d),len(ps),sum(g['accessors'][p['indices']]['count']//3 for p in ps),[m['name'] for m in g['materials']],[n['name'] for n in g['nodes']][:12])
