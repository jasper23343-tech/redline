import requests,concurrent.futures,json
def search(q):
 r=requests.get('https://api.sketchfab.com/v3/search',params={'type':'models','q':q,'downloadable':'true','count':24})
 if r.status_code!=200: print(r.status_code,r.text[:100]);return []
 return r.json()['results']
qs=['audi r8 lms','gt3','gt3 racing','nissan gt3','bentley gt3','aston martin gt3','mustang gt3','lexus gt3','viper gt3','gt3 low poly','gt3 rsr','gt3 m6','gt3 mclaren','gt3 lamborghini','gt3 ferrari','gt3 mercedes','gt3 porsche','audi r8']
a={x['uid']:x for row in concurrent.futures.ThreadPoolExecutor(4).map(search,qs) for x in row}
json.dump(list(a.values()),open('work/fleet/catalog.json','w'))
