import concurrent.futures,requests,json,gzip
d=json.load(gzip.open('work/fleet/paths.gz'))
def query(q):
 try:return requests.get('https://api.sketchfab.com/v3/search',params={'q':q,'type':'models','count':48,'downloadable':'true','sort_by':'-likeCount'},timeout=15).json()['results']
 except:return []
queries=['gt3','911 gt3','gt3 race','vantage gt3','z4 gt3','race car gt3','continental gt3','gt3 r','gt3 racer','racing car','gt3 m6','mercedes sls','ferrari gt3','porsche cup','aston martin racing','lamborghini gt3','racecar','viper gts','mclaren gt3','gt racing','race car','vantage racing','nismo gt3','racing gt','racing car gt','gt3 low poly','911 rsr','r8 gt3','bmw race car','gt3r']
a={x['uid']:x for row in concurrent.futures.ThreadPoolExecutor(5).map(query,queries) for x in row if x['uid'] in d}
json.dump(list(a.values()),open('work/fleet/obj.json','w'))
