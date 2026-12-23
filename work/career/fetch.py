import json,gzip,requests,struct,concurrent.futures
a=json.load(open('work/career/formula.json'))
p=json.load(gzip.open('work/fleet/paths.gz'))
def fetch(i):
 x=a[i];print(i,x['viewerUrl'],x['user']['displayName'],x['license'])
 r=requests.get('https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+p[x['uid']],timeout=40);r.raise_for_status()
 d=r.content;open('work/career/f%d.glb'%i,'wb').write(d)
 g=json.loads(d[20:20+struct.unpack_from('<I',d,12)[0]])
 print(i,len(d),len(g['meshes']),[m.get('name') for m in g['materials']][:20],[n.get('name') for n in g['nodes'] if 'mesh' in n][:16])
with concurrent.futures.ThreadPoolExecutor(3) as e:list(e.map(fetch,[6,10,19]))

