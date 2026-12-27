# Version 26: two hidden paths from Grassaut through the crevices, to Permol and to Luscet (2026-12-27).
# Run it once in globe/build, on the files of version 22 (23 to 25 change no data): python3 v26.py
# roads26.json holds the two lines. The path to Luscet goes around the miner camps and then from lake to lake, because nobody may know that Grassaut lives.
import heapq,json,math,re
import numba as nb,numpy as np
from PIL import Image,ImageDraw
from scipy.spatial import cKDTree
import patois
Z=json.load(open('places.json'));R=Z['roads'];say=patois.say;DEG=20000/360
v19,v20=open('v19.py').read(),open('v20b.py').read()
exec(v19[v19.index('dx=lambda'):v19.index('dist=lambda')])   # dx, km, L, r10, uv, near, thick
N=json.load(open('roads26.json'))
# near Grassaut, the paths to Permol and to Fincrev are one: both get the same points, and globe.js draws the piece once
permol=N[0]['p'];o=next(r['p'] for r in R if (say(r['a']),say(r['b']))==('Fincrev','Grassaut'))[::-1];t=cKDTree(uv(thick(o)));i=next(i for i,q in enumerate(permol) if t.query(uv(q))[0][0]>6)
N[0]['p']=permol=o[:near(o,permol[i])+1]+permol[i:]
for r in N: l=r10(L(r['p']));R.append(dict(n='',o='',k='c',km=l,a=r['a'],b=r['b'],v=[],s=[l],p=r['p']));print(say(r['a']),say(r['b']),l)
# the villages of Grassaut take the new path when it is nearer
d=cKDTree(uv(thick(permol)));lost=[p for p in Z['fp'] if d.query(uv(p[0]))[0][0]<40]
while True:   # and the paths that ended on these paths
    t=cKDTree(uv([q for p in lost for q in thick(p)]));more=[p for p in Z['fp'] if p not in lost and t.query(uv(p[-1]))[0][0]<2.5]
    if not more: break
    lost+=more
Z['fp']=[p for p in Z['fp'] if p not in lost];print('paths to draw again',lost)
s6=v19[v19.index('W,H=8192,4096'):v19.index('net=np.zeros((H,W),bool);spot={}')];exec(s6);C_+=wet*60;exec(v20[v20.index('def grow('):v20.index('at=lambda *k')])
Z['fp']+=grow([p[0] for p in lost],[r['p'] for r in R if r['k'] in 'rwomcfp']+Z['fp'],600.)
json.dump(Z,open('places.json','w'),ensure_ascii=False)
VIL,fp=Z['vil'],Z['fp'];exec(v19[v19.index('def steps(p):'):])   # page/data.js
