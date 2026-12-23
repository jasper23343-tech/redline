import json,struct,glob
for f in glob.glob('work/career/f*.glb'):
 d=open(f,'rb').read()
 g=json.loads(d[20:20+struct.unpack_from('<I',d,12)[0]])
 print(f)
 for m in g['meshes'][:20]:
  p=m['primitives'][0]
  a=g['accessors'][p['attributes']['POSITION']]
  print(m['name'],g['materials'][p['material']]['name'],[round(x,3) for x in a['min']+a['max']])
