exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
sub('src/career/race/hud.ts',[("${h.racing ? `<span class=\"r-back\">","${h.racing && !h.online ? `<span class=\"r-back\">"),
("radio(pos <= aim(c) ?","radio(h.online ? `P${pos} after the start.` : pos <= aim(c) ?")])
sub('src/career/drive.ts',[("'italic 800 20px \"Barlow Semi Condensed\"'","'800 20px \"Saira Variable\"'")])
sub('package.json',[('"club": "node tools/serve-club.mjs"','"club": "vite build && node tools/serve-club.mjs"')])
i=open('src/career/index.ts').read()
k=i.rindex("  mount();\n}")
open('src/career/index.ts','w').write(i[:k]+"  mount();\n  // a reload during an online race goes straight back to the car\n  if (!step && ticket()) action('online');\n}"+i[k+len("  mount();\n}"):])
sub('src/career/index.ts',[("import { changeLook }","import { ticket } from './net/client';\nimport { changeLook }")])
