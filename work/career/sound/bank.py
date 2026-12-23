"""Shared by fx.py and engines.py: clips in, one Ogg Opus file with an index out."""
import subprocess, numpy as np, pathlib
SR=48000
ROOT=pathlib.Path(__file__).resolve().parents[3]
OUT=ROOT/'public'/'career'/'audio'
SRC=ROOT/'work'/'career'/'downloads'/'sound'
def load(p,s=0,d=None):
    c=['ffmpeg','-v','error','-ss',str(s)]+(['-t',str(d)] if d else [])+['-i',str(p),'-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,'<f4').astype(float).copy()
def grid(n): return int(round(n/160))*160          # whole samples at both 44.1 and 48 kHz
def loop(x,sec,fade=0.35):
    """a stretch of sound joined to itself with an equal power crossfade"""
    n,f=grid(sec*SR),int(fade*SR); assert len(x)>=n+f,(len(x)/SR,sec)
    a=np.sin(np.linspace(0,np.pi/2,f)); y=x[:n].copy(); y[:f]=x[:f]*a+x[n:n+f]*a[::-1]; return y
def level(x,win=0.5,amount=0.85):
    """takes slow loudness swings out, so a loop does not pump"""
    from scipy.ndimage import uniform_filter1d
    e=x*x
    for _ in range(3): e=uniform_filter1d(e,int(win*SR),mode='reflect')
    e=np.sqrt(np.maximum(e,0)+1e-9); return x*(e.mean()/e)**amount
def rms(x): return float(np.sqrt(np.mean(x*x)))
def write(name,clips,kbps):
    """clips: name -> (samples, loops?). Loops get a run-in and run-out of themselves, so the codec never sees an edge."""
    pad=9600; out=[np.zeros(960*5)]; at=960*5; index={}
    for k,(x,looped) in clips.items():
        x=np.asarray(x); n=len(x) if looped else grid(len(x)+80)
        if looped: assert n%160==0; body=np.concatenate([np.take(x,np.arange(-pad,0),mode='wrap'),x,np.take(x,np.arange(0,pad),mode='wrap')])
        else: x=np.resize(np.concatenate([x,np.zeros(n)]),n); body=np.concatenate([np.zeros(480*4),x,np.zeros(480*4)])
        lead=pad if looped else 480*4
        index[k]=[(at+lead)//160,n//160,1 if looped else 0]; out.append(body); at+=len(body)
    y=np.concatenate(out).astype('<f4'); assert np.abs(y).max()<0.98,(name,np.abs(y).max())
    OUT.mkdir(parents=True,exist_ok=True); f=OUT/(name+'.ogg')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libopus','-b:a',f'{kbps}k','-vbr','on','-application','audio','-map_metadata','-1',str(f)],input=y.tobytes(),check=True)
    print(name,round(len(y)/SR,1),'s',f.stat().st_size//1024,'KB'); return index
