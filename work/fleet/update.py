from pathlib import Path
p=Path('src/game/Teams.ts')
s=p.read_text(encoding='utf8').replace("if (!t?.id.startsWith('gt-') || t.car==='gr')","if (!t?.id.startsWith('gt-'))").replace("t.car==='gtr'?'.svg'","t.car==='gtr'||t.car==='gr'?'.svg'")
p.write_text(s,encoding='utf8')
p=Path('src/car/livery.ts')
s=p.read_text(encoding='utf8').replace('p.z-p.y)*8.0','p.z-p.y)*14.0').replace('classic?-.51:-.43,.615','classic?-.51:grasser?-.33:-.43,grasser?.536:.615').replace("decal(g,side,.22,.605","decal(g,side,.166,.56").replace("'ORANGE1',WORD,14,76,dark","'ORANGE1',WORD,12,54,dark").replace("'ELECTRIC MOTORS',WORD,5,61,dark","'ELECTRIC MOTORS',WORD,4,48,dark").replace('float hood = ax - .68 - .33*(p.z+1.28);','float hood = max(ax - .68 - .33*(p.z+1.28),p.z+.87);').replace('lvStep(-1.25,p.z)*(1.-lvStep(.58,ax))','lvStep(-1.25,p.z)*(1.-lvStep(.58,ax))*(1.-lvStep(1.74,p.z))').replace('lvStep(.68,rear)*(1.-lvStep(1.62,rear))','lvStep(.93,rear)*(1.-lvStep(1.62,rear))').replace("decal(g,'top',-1.72,0,Math.PI/2,gg=>fitText(gg,l.text.bonnet,WORD,grasser?11:19,79,grasser?dark:white));","decal(g,'top',-1.58,0,-Math.PI/2,gg=>fitText(gg,l.text.bonnet,WORD,grasser?11:19,79,grasser?dark:white));")
p.write_text(s,encoding='utf8')
