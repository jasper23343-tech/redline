import sys
sys.argv.append('rain')
src=open('work/look.py').read().split(" shot('hq')")[0].replace("print(m.text[:600])","print(m.location,m.text[:600])")
exec(src+"""
 p.set_default_timeout(20000)
 for tier in [4]:
  p.evaluate('''tier=>{let k='apex.career.1',d=JSON.parse(localStorage.getItem(k));delete d.checkpoint;Object.assign(d.c,{tier,seed:3,tyre:2,season:tier+1,decision:0,grid:6,active:false,round:tier==2?1:0});localStorage.setItem(k,JSON.stringify(d))}''',tier)
  p.reload(wait_until='networkidle')
  p.click('[data-do=race]')
  p.wait_for_function("document.querySelector('#speed')?.innerText.length>0")
  shot(str(tier))
  print(tier,ascii(p.locator('body').inner_text()[:50]))
  p.keyboard.down('w')
  p.wait_for_function("parseInt(document.querySelector('#speed').innerText)>35")
  p.keyboard.up('w')
  shot(str(tier)+'race')
  p.keyboard.press('Escape')
  p.wait_for_selector('#resume')
  p.click('#back')
  p.wait_for_selector('[data-do=race]')
 b.close()
""")

