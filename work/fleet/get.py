import requests,concurrent.futures,json,gzip,struct,pathlib
d=json.load(gzip.open('work/fleet/paths.gz'))
cat=json.load(open('work/fleet/catalog.json'))
def get(pair):
 f,i=pair;x=cat[i];p=pathlib.Path('data/raw/cars')/f/'scene.glb';p.parent.mkdir(exist_ok=True)
 r=requests.get('https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+d[x['uid']]);r.raise_for_status();p.write_bytes(r.content)
 n=struct.unpack('<I',r.content[12:16])[0];j=json.loads(r.content[20:20+n])
 names=[m.get('name','') for m in j.get('materials',[])];nodes=[m.get('name','') for m in j['nodes']]
 print(f,len(j['meshes']),' '.join(names)[:300],' '.join(nodes[:7])[:125])
 pathlib.Path('work/fleet/'+f+'.txt').write_text('\n'.join(names+['---']+nodes),encoding='utf8')
 return f,dict(title=x['name'],author=x['user']['displayName'],authorUrl=x['user']['profileUrl'],license=x['license']['label'],source='https://sketchfab.com/3d-models/'+x['uid'])
if __name__=='__main__':
 o=json.load(open('work/fleet/credits.json'))
 o.update(concurrent.futures.ThreadPoolExecutor(4).map(get,[('audi',7),('z4',135),('gt911',27),('hgt',198)]))
 json.dump(o,open('work/fleet/credits.json','w'))
