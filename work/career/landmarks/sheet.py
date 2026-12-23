import sys,glob
from PIL import Image
d,out,*n=sys.argv[1:]; c=2; w,h=1000,562
im=Image.new('RGB',(c*w,-(-len(n)//c)*h))
for i,k in enumerate(n): im.paste(Image.open(f'{d}/{k}.jpg').resize((w,h)),((i%c)*w,i//c*h))
im.save(out,quality=86)
