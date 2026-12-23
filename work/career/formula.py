import requests,json,gzip,concurrent.futures
d=json.load(gzip.open('work/fleet/paths.gz'))
def find(q):
 out={}
 for i in range(3):
  r=requests.get('https://api.sketchfab.com/v3/search',params={'type':'models','q':q,'downloadable':'true','cursor':i*24,'count':24},timeout=8)
  if not r.ok:break
  for x in r.json()['results']:
   if x['uid'] in d and x['license']['label'] in ['CC Attribution','CC0','CC Attribution-ShareAlike'] and x['faceCount']in range(3000,50000):out[x['uid']]=x
  if not r.json()['next']:break
 return out
o={}
for a in concurrent.futures.ThreadPoolExecutor(4).map(find,['formula 4','formula 3','formula 2','F1 2022','F1 2021','Dallara F3','F1 low poly']):o.update(a)
json.dump(list(o.values()),open('work/career/formula.json','w'))
for i,x in enumerate(o.values()):print(i,x['name'][:50],x['faceCount'],x['license']['label'])
