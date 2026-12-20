exec(open('work/fleet/badges.py',encoding='utf-8-sig').read().split('with concurrent')[0])
sites=dict(ferrari='afcorse.it/en',huracan='www.grasser-racing.com/',mclaren='www.garage59.co.uk/',gtr='kcmg.com.hk')
def scan(k):
 try:
  r=requests.get('https://'+sites[k],timeout=6)
  soup=BeautifulSoup(r.content,'html.parser')
  urls=list(dict.fromkeys(urllib.parse.urljoin(r.url,i.get('src') or i.get('href')) for i in soup.select('img[src],link[rel*=icon]') if i.get('src') or i.get('href')))
  print(k,r.status_code,[(i,u.split('/')[-1][:33]) for i,u in enumerate(urls[:7])])
  return k,urls
 except: return k,[]
with concurrent.futures.ThreadPoolExecutor(4) as pool:json.dump(dict(pool.map(scan,sites)),open('work/fleet/sources2.json','w'))
