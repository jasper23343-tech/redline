import sys,json,subprocess,urllib.parse
UA='audio-asset-search/1.0'
def get(u): return subprocess.run(['curl','-sL','--max-time','40','-A',UA,u],capture_output=True).stdout
def commons(q,n=20):
    d=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',generator='search',gsrsearch='filetype:audio '+q,gsrnamespace=6,gsrlimit=n,prop='imageinfo',iiprop='url|size|extmetadata|mime'))))
    for p in sorted(d.get('query',{}).get('pages',{}).values(),key=lambda p:p['index']):
        i=p['imageinfo'][0];m=i.get('extmetadata',{})
        print(p['title'][5:],'|',m.get('LicenseShortName',{}).get('value'),'|',round(i.get('duration',0) or 0,1),'s',i['size']//1024,'KB')
def archive(q,n=25):
    d=json.loads(get('https://archive.org/advancedsearch.php?'+urllib.parse.urlencode([('q',q+' AND mediatype:audio AND licenseurl:*'),('fl[]','identifier'),('fl[]','title'),('fl[]','licenseurl'),('rows',n),('output','json')])))
    for x in d['response']['docs']: print(x['identifier'],'|',x.get('title'),'|',x.get('licenseurl'))
f={'c':commons,'a':archive}[sys.argv[1]]
for q in sys.argv[2:]:
    print('##',q)
    try: f(q)
    except Exception as e: print('ERR',e)
