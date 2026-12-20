import requests,concurrent.futures,re,urllib.parse,json
from bs4 import BeautifulSoup
sites=dict(audi='www.sainteloc.com',mustang='www.hauptracingteam.de',bmw='w-racingteam.com',ferrari='www.afcorse.it',huracan='www.grasser-racing.com',amg='www.getspeed.de',porsche='www.manthey-racing.com',mclaren='www.garage-59.com',gtr='www.rjnmotorsport.com',bentley='www.m-sport.co.uk',sls='www.black-falcon.de',gt911='www.herberth-motorsport.de',mp650='www.balfe.co.uk',corvette='www.prattmiller.com')
def check(k):
 try:
  r=requests.get('https://'+sites[k],timeout=9)
  soup=BeautifulSoup(r.content,'html.parser')
  urls=[urllib.parse.urljoin(r.url,i.get('src') or i.get('href')) for i in soup.select('img[src],link[href]') if re.search('logo|apple-touch|favicon',str(i.get('src') or i.get('href')),re.I)]
  return k,list(dict.fromkeys(urls))[:12]
 except: return k,[]
with concurrent.futures.ThreadPoolExecutor(7) as pool:
 d=dict(pool.map(check,sites))
 json.dump(d,open('work/fleet/badges.json','w'))
 for k,ls in d.items():print(k,[s.split('/')[-1][:40] for s in ls])
