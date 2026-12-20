import json,requests,concurrent.futures
def fetch(uid):
 try:
  r=requests.get('https://api.sketchfab.com/v3/models/'+uid,timeout=12)
  if r.ok:return r.json()
 except: pass
 return {}
a=list(concurrent.futures.ThreadPoolExecutor(5).map(fetch,json.load(open('work/fleet/choices.json'))))
json.dump(a,open('work/fleet/verify.json','w'))
for i,x in enumerate(a):
 if x and x.get('license'):print(i,x['name'][:40].encode('ascii','ignore').decode(),x['faceCount']//1000,x['user']['username'])
