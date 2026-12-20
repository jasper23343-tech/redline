import requests, json, pathlib,concurrent.futures
d=json.load(open('work/fleet/badges.json'))
out=pathlib.Path('public/assets/teams')
out.mkdir(exist_ok=True)
def get(p):
 k,i=p
 url=d[k][i]
 b=requests.get(url,timeout=12).content
 if b.startswith(b'\x89PNG'):
  (out/(k+'.png')).write_bytes(b)
  return k,url
 print(k,len(b))
pairs=dict(audi=2,mustang=8,bmw=8,amg=0,porsche=3,bentley=0,sls=3,corvette=9)
with concurrent.futures.ThreadPoolExecutor(8) as pool:
 src=dict(i for i in pool.map(get,pairs.items()) if i)
 print(src.keys())
 json.dump(src,open('work/fleet/logoLinks.json','w'))
