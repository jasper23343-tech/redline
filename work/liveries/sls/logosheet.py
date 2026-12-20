# Renders every logo in a folder (svg via cairosvg-free path: sharp through node) into one contact sheet.
import sys, os, subprocess
from PIL import Image, ImageDraw
folder, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
tmp = os.path.join(os.path.dirname(out), '_ls')
os.makedirs(tmp, exist_ok=True)
fs = sorted(f for f in os.listdir(folder) if f.lower().endswith(('.svg', '.png', '.jpg', '.webp')))
ims = []
for f in fs:
    p = os.path.join(folder, f)
    if f.endswith('.svg'):
        o = os.path.join(tmp, f + '.png')
        subprocess.run(['node', '-e', "require('sharp')(process.argv[1],{density:150}).resize(600,300,{fit:'inside'}).flatten({background:'#bbbbbb'}).png().toFile(process.argv[2]).catch(e=>console.error(e.message))", p, o], cwd='C:/Users/soups/Documents/redline')
        p = o
    try:
        im = Image.open(p).convert('RGB'); im.thumbnail((380, 180)); ims.append((f, im))
    except Exception as e:
        print(f, e)
cols = 4; W, H = 400, 210
sh = Image.new('RGB', (W * cols, H * ((len(ims) + cols - 1) // cols)), '#bbbbbb'); d = ImageDraw.Draw(sh)
for k, (f, im) in enumerate(ims):
    x, y = (k % cols) * W, (k // cols) * H
    sh.paste(im, (x + 10, y + 20)); d.text((x + 4, y + 2), f, fill='black')
sh.save(out)
