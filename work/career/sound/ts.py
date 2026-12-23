"""Writes src/career/race/sound/clips.ts from the two indexes. Positions are in 1/300 s."""
import json
from bank import ROOT
D=ROOT/'work/career/sound'; t=json.load(open(D/'track.json')); e=json.load(open(D/'engines.json')); u=json.load(open(D/'ui.json'))
row=lambda d:',\n'.join("  %s: %s"%(k,json.dumps(v)) for k,v in d.items())
body="/** Where each clip sits in public/career/audio, in 1/300 s: start, length, loops. Written by work/career/sound/ts.py. */\nexport type Clip = [from: number, length: number, loop: number];\nexport const track = {\n"+row(t)+",\n} satisfies Record<string, Clip>;\nexport const ui = {\n"+row(u)+",\n} satisfies Record<string, Clip>;\n/** Loops per class: share of the redline they were made at, throttle open (a) and shut (b). */\nexport const engines: { rev: number[]; a: number[][]; b: number[][] }[] = [\n"+',\n'.join('  '+json.dumps(e[str(k)]).replace('"','') for k in range(5))+",\n];\n"
(ROOT/'src/career/race/sound/clips.ts').write_text(body.replace('": ',': '),'utf8',newline='\n')
