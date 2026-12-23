import sys
from PIL import Image
out,cols,w,*f=sys.argv[1:]
cols=int(cols);w=int(w);ims=[Image.open(x) for x in f]
h=int(w*ims[0].height/ims[0].width);rows=-(-len(ims)//cols)
s=Image.new('RGB',(cols*w,rows*h))
for i,m in enumerate(ims):s.paste(m.resize((w,h)),((i%cols)*w,i//cols*h))
s.save(out,quality=88)
