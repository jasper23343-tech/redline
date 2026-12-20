import json,gzip,re
paths=json.load(gzip.open('work/fleet/paths.gz'))
a={l[:32]:l[33:].strip() for l in open('work/fleet/captions.csv',encoding='utf8') if l[:32] in paths and re.search(r'gt.?3\b|gt3rs|r8 lms|vantage race|vantage racing|911 rsr|911 cup|911 race|911 racing|race car.*porsche|racing car.*porsche|gt.r race car',l[33:],re.I)}
json.dump(a,open('work/fleet/choices.json','w'))
print(len(a))
for i,(k,v) in enumerate(a.items()):
 if not re.search('porsche|p1 gt3|gt-?350',v,re.I):print(i,v[:64])
