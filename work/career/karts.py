import requests,json,gzip,concurrent.futures
d=json.load(gzip.open('work/fleet/paths.gz'))
def find(q):
 out={}
 for i in range(3):
  r=requests.get('https://api.sketchfab.com/v3/search',params={'type':'models','q':q,'downloadable':'true','cursor':i*24,'count':24},timeout=8)
  if not r.ok:break
  for x in r.json()['results']:
   if x['uid'] in d and x['license']['label'] in ['CC Attribution','CC0','CC Attribution-ShareAlike'] and x['faceCount']>=3000:out[x['uid']]=x
  if not r.json()['next']:break
 return out
o={}
for a in concurrent.futures.ThreadPoolExecutor(4).map(find,['go kart','gokart','go-kart','karting','racing kart','kart rotax','shifter kart']):o.update(a)
json.dump(list(o.values()),open('work/career/karts.json','w'))
for i,x in enumerate(o.values()):print(i,x['name'][:50],x['faceCount'],x['license']['label'])