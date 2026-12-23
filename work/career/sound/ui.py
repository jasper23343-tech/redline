"""Menu sounds: a recorded click with a short soft tone, public/career/audio/ui.ogg"""
import json, numpy as np
from bank import *
from fx import L
click=L['click'][0]; key=L['key'][0]
def mix(sec,parts,ck=None,g=.3):
    t=np.arange(int(sec*SR))/SR; y=np.zeros(len(t))
    for f,at,dur,a in parts:
        s=np.maximum(t-at,0); y+=a*(t>=at)*np.minimum(1,s/.003)*np.exp(-s/dur)*(np.sin(2*np.pi*f*s)+.18*np.sin(4*np.pi*f*s))
    if ck is not None: y[:len(ck)]+=ck*g
    y[-960:]*=np.linspace(1,0,960); return y
U={'move':(mix(.09,[(620,0,.012,.10)],key,.22),0),'pick':(mix(.18,[(520,0,.03,.16),(780,.02,.035,.12)],click,.45),0),'back':(mix(.18,[(520,0,.03,.14),(350,.025,.04,.13)],click,.35),0),
 'good':(mix(.6,[(523,0,.09,.16),(659,.08,.1,.15),(784,.16,.14,.15)],click,.4),0),'no':(mix(.26,[(220,0,.05,.22),(207,.07,.06,.2)],key,.4),0)}
json.dump(write('ui',U,64),open(ROOT/'work/career/sound/ui.json','w'))
