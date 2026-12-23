import json,subprocess
class Page:
 def __init__(self):
  self.proc=subprocess.Popen(['node','work/hub/edge.cjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,encoding='utf8')
  self.keyboard=self
 def __getattr__(self,name):
  def run(*args,**kw):
   cmd=name.split('_')[0]+''.join(x.title() for x in name.split('_')[1:])
   if name=='screenshot':args=[kw['path']]
   print(json.dumps([cmd,*args]),file=self.proc.stdin,flush=True)
   return json.loads(self.proc.stdout.readline())
  return run
 def close(self):
  self.proc.stdin.close()
  self.proc.wait()
