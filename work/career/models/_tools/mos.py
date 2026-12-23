import sys
from PIL import Image
out,*a=sys.argv[1:]
s=Image.new('RGB',(2800,800*((len(a)+1)//2)))
for i,k in enumerate(a): s.paste(Image.open(k).convert('RGB').resize((1400,800)),(i%2*1400,i//2*800))
s.save(out)
