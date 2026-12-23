import json,gzip,urllib.request,urllib.parse,sys,time,os
base='C:/Users/soups/Documents/redline/work/career/downloads/models/_index/'
paths=json.load(gzip.open(base+'object-paths.json.gz'))
res={}
if os.path.exists(base+'search.json'):res=json.load(open(base+'search.json',encoding='utf-8'))
for q in sys.argv[1:]:
    url='https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=24&q='+urllib.parse.quote(q)
    for page in range(3):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'model-search/1.0'}),timeout=60))
        except Exception as e:
            print('ERR',e);time.sleep(5);break
        for m in d['results']:
            u=m['uid']
            res.setdefault(u,dict(name=m['name'],user=m['user']['username'],lic=(m.get('license') or {}).get('label'),faces=m.get('faceCount'),date=m.get('publishedAt','')[:10],url=m['viewerUrl'],q=q,obj=paths.get(u),
              size=((m.get('archives') or {}).get('glb') or {}).get('size'),thumb=max(m['thumbnails']['images'],key=lambda i:i['width'] if i['width']<=720 else 0)['url']))
        url=d.get('next')
        if not url:break
        time.sleep(1)
    time.sleep(1)
json.dump(res,open(base+'search.json','w',encoding='utf-8'),indent=1)
print(len(res))
