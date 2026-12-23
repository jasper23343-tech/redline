import json,struct,sys
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n])
print([ (x.get('name'),x.get('mesh'),x.get('translation')) for x in g['nodes']][:90])
for m in g['meshes']:
  for p in m['primitives']:print(m.get('name'),g['materials'][p['material']]['name'],g['accessors'][p['attributes']['POSITION']]['count'],g['accessors'][p['indices']]['count']//3,list(p['attributes']))
print([a['name'] for a in g.get('animations',[])],[ (i.get('name'),i.get('mimeType')) for i in g.get('images',[])],g.get('extensionsUsed'))
