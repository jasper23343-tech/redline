import sys
src=open('work/look.py').read().replace('&light=1','').split(" shot('hq')")[0].replace("print(m.text[:600])","print(m.location,m.text[:600])").replace("p.goto(", "p.add_init_script(hook)\n p.goto(")
hook="""let draws=0, tris=0, last=0;window.benchFrames=[];
for(const [fn,ix,mult] of [['drawElements',1],['drawArrays',2],['drawElementsInstanced',1,4],['drawArraysInstanced',2,3]]){const proto=WebGL2RenderingContext.prototype,orig=proto[fn];proto[fn]=function(...a){draws++;tris+=a[ix]*(mult?a[mult]:1)/3;return orig.apply(this,a)}}
function collect(t){if(draws&&document.querySelector('#speed')?.innerText)window.benchFrames.push([Math.round(t-last),draws,Math.round(tris)]);draws=tris=0;last=t;requestAnimationFrame(collect)}requestAnimationFrame(collect)"""
exec(src+"""
 p.set_default_timeout(60000)
 for case in sys.argv[2:]:
  tier,rd,wet=map(int,case.split('-'))
  p.evaluate('''([tier,round,wet])=>{let k='apex.career.1',d=JSON.parse(localStorage.getItem(k));delete d.checkpoint;let seed=1;while((Math.sin(seed*.815+(tier+1)*151+round*51+71*72.14)*41993%1+1)%1<.21 != Boolean(wet))seed++;Object.assign(d.c,{tier,seed,tyre:wet?2:0,season:tier+1,decision:0,grid:6,active:false,round});localStorage.setItem(k,JSON.stringify(d))}''',[tier,rd,wet])
  p.reload(wait_until='networkidle')
  p.click('[data-do=race]')
  p.wait_for_function("document.querySelector('#speed')?.innerText.length>0")
  p.keyboard.down('w')
  p.wait_for_function("parseInt(document.querySelector('#speed').innerText)>42")
  shot(case)
  if tier==0:p.keyboard.press('c');p.wait_for_timeout(1300);shot('seat')
  p.keyboard.up('w')
  print(case,p.evaluate('''()=>{let a=window.benchFrames.slice(10),c=document.querySelector('#drive');return [a.length,c.width,c.height,...[0,1,2].map(i=>{let b=a.map(r=>r[i]).sort((x,y)=>x-y);return [b[Math.floor(.5*b.length)],b[Math.floor(.95*b.length)]]})]}'''))
  p.keyboard.press('Escape')
  p.wait_for_selector('#resume')
  p.click('#back')
  p.wait_for_selector('[data-do=race]')
 b.close()
""")


