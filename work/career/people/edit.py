import sys
def edit(p,rs):
    s=open(p,newline='',encoding='utf8').read(); nl='\r\n' if '\r\n' in s else '\n'
    for a,b in rs:
        a=a.replace('\n',nl); b=b.replace('\n',nl); assert a in s,(p,a[:120]); s=s.replace(a,b)
    open(p,'w',newline='',encoding='utf8').write(s)
