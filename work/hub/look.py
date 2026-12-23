from bridge import Page
from pathlib import Path
from PIL import Image, ImageDraw
import sys
folder=Path('work/hub')/sys.argv[1]
folder.mkdir(exist_ok=True)
if True:
 p=b=Page()
 try:
  url='http://localhost:5188/?career=1'
  p.goto(url,wait_until='networkidle')
  def press(k):p.keyboard.press(k)
  def click(a):p.click('[data-do="'+a+'"]')
  def ready():
   p.wait_for_selector('.h-stage[data-model]')
   print('stage',p.get_attribute('.h-stage','data-model'),flush=True)
  def seed(tier=0,races=0,grid=0,finish=False):
   p.evaluate("""async ([tier,races,grid,finish])=>{
   const S=await import('/src/career/state.ts')
   const c=S.start('Alex Reed','United States',2,1)
   c.tier=tier;c.seed=33;c.rp=1280
   for(let i=0;i<(finish?S.calendars[tier].length:races);i++){
     c.active=true;c.grid=6
     let ids=S.gridList(c);ids.splice(ids.indexOf(S.me(c)),1);ids.unshift(S.me(c))
     S.classify(c,ids.map((id,j)=>({id,time:400+j*1.5,best:78+j*.21,dnf:false,penalty:0})),0,0)
   }
   if(!finish){S.decide(c,1);S.finishPractice(c,'track',3);S.research(c,'c1');c.grid=grid}
   localStorage.setItem('apex.career.1',JSON.stringify({c}))
   }""",[tier,races,grid,finish])
   p.reload(wait_until='domcontentloaded');ready()
  for w,h in [(int(x),{1280:720,1920:1080,1024:640,390:844,2560:1440}[int(x)]) for x in sys.argv[2:]]:
   p.set_viewport_size(dict(width=w,height=h))
   p.evaluate('localStorage.clear()');p.reload(wait_until='domcontentloaded');ready()
   files=[]
   def shot(n):
    path=folder/f'{w}-{n}.jpg'
    p.wait_for_timeout(260)
    p.screenshot(path=str(path),quality=88)
    files.append(path)
    print(w,n,p.evaluate("""()=>[...document.querySelectorAll('.h-page,main,section,aside,button,header,.h-calendar,.h-flow')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+3).map(e=>[e.className||e.tagName,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])"""),flush=True)
   shot('identity');p.fill('[name=driver]','Alex Reed');press('Enter');click('team:1');p.wait_for_selector('[data-model="0-1"]');shot('team')
   click('next');shot('preset');click('next');shot('home')
   press('Enter');shot('call');press('Enter');shot('programmes');press('Enter')
   p.wait_for_selector('.h-center [role=status]',timeout=9000);ready()
   print('keyboard',p.inner_text('.h-center'),flush=True)
   seed();shot('practice');click('tab:3');shot('kart-rnd')
   click('tab:0');click('open:quali');click('skip');shot('grid');click('open:race');shot('tyres')
   seed(4,1,4);shot('sprint')
   for j,n in [(1,'calendar'),(2,'standings'),(4,'driver'),(5,'paddock'),(6,'settings')]:
    click('tab:'+str(j));shot(n)
   click('tab:4');click('report:0');shot('results')
   seed(4,1);click('tab:3');shot('rnd')
   seed(0,0,0,True);shot('season')
   seed(4,0,0,True);shot('champion')
   sheet=Image.new('RGB',(3*520,((len(files)+2)//3)*310))
   for i,f in enumerate(files):
    im=Image.open(f);im.thumbnail((518,308));sheet.paste(im,(i%3*520,i//3*310))
   sheet.save(folder/f'{w}.jpg',quality=92)
  def saved():
   return p.evaluate("JSON.parse(localStorage.getItem('apex.career.1'))")
  p.set_viewport_size(dict(width=1280,height=720))
  seed(4,1)
  press('e');assert p.inner_text('nav .h-current')=='Calendar'
  press('q');assert p.inner_text('nav .h-current')=='Weekend'
  click('tab:3');click('research:a1')
  assert len(saved()['c']['jobs'])==2
  click('rush:a1');assert 'a1' in saved()['c']['tech']
  click('repair');assert saved()['c']['wear']==0
  click('tab:6');p.fill('[name=ai]','106');assert saved()['c']['ai']==106
  click('tab:0');click('open:quali');click('skip');click('open:sprint');click('tyre:3')
  assert saved()['c']['tyre']==3
  press('Escape');click('tab:3');assert p.evaluate("document.querySelector('[data-do=repair]').disabled")
  seed(0,0,0,True);click('sign:0');assert saved()['c']['tier']==1
  p.evaluate("""()=>{const k='apex.career.1',d=JSON.parse(localStorage.getItem(k));delete d.c.v;d.checkpoint={clock:42};localStorage.setItem(k,JSON.stringify(d))}""")
  p.reload();ready()
  assert 'checkpoint' not in saved() and saved()['c']['v']==2
  print('PASS: tab keys, research, rush, repair, AI change, sprint tyres, lock, promotion, migration')
 finally:b.close()
