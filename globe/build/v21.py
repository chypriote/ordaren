# Version 21: a bridge where the river of Falsariva meets the Sarn, and one road from there to Foscar (2026-12-27).
# Run it once in globe/build, on the files of version 20: python3 v21.py
# Pashon Shon does not go around the north bend of the Sarn anymore. It crosses the river on a wooden bridge just below the meeting, and joins Sarshon. The plain in the north has no village and no inn, so nobody needs a second road there.
import heapq,json,math,re
import numba as nb,numpy as np
from PIL import Image,ImageDraw
from scipy.spatial import cKDTree
import patois
Z=json.load(open('places.json'));R=Z['roads'];say=patois.say;DEG=20000/360;P={p['n']:(p['x'],p['y']) for p in Z['places']}
v19,v20=open('v19.py').read(),open('v20b.py').read()
exec(v19[v19.index('dx=lambda'):v19.index('dist=lambda')])   # dx, km, L, r10, uv, near, thick
road=lambda n,a,b:next(r for r in R if (say(r['n']),say(r['a']),say(r['b']))==(n,a,b))
north,south=road('Pashon Shon','Falsariva','Foscar'),road('Sarshon','Dobeve','Foscar')
LAST,BRIDGE,JOIN=[-38.84,9.62],[-38.43,9.01],[-38.29,8.74]   # Pashon Shon comes down the side river; the Sarn; Sarshon
i,j=north['p'].index(LAST),south['p'].index(JOIN);old=cKDTree(uv(thick(north['p'][i+3:-1])))
north['p']=north['p'][:i+1]+[[-38.67,9.46],[-38.54,9.3],[-38.47,9.15],BRIDGE,[-38.36,8.87]]+south['p'][j:]
north['km']=r10(L(north['p']));north['s']=[north['km']];print('Pashon Shon to Foscar',north['km'],'one road',round(L(south['p'][j:])))
# the inns of the old line go away: the south bank has its own. One inn stands at the bridge
new=cKDTree(uv([q for r in R if r['k'] in 'rwomcfp' for q in thick(r['p'])]));far=lambda q:new.query(uv(q))[0][0]
gone=[v for v in Z['vil'] if v[2]==0 and old.query(uv(v[:2]))[0][0]<8 and far(v[:2])>8];print('inns gone',gone)
Z['vil']=[v for v in Z['vil'] if v not in gone]+[JOIN+[0],BRIDGE+[17]]
# the arm to Valmor starts on the road to Valmor, not beside it
road('Sarshon','Dobeve','Valmor')['p']=[[-32.61,6.44],[-32.78,6.38]]
# footpaths that ended on the old line get a new end: people of the other bank cross the Sarn to the one road
lost=[p for p in Z['fp'] if any(old.query(uv(q))[0][0]<4 and far(q)>4 for q in(p[0],p[-1]))]
while True:   # and the paths that ended on these paths
    t=cKDTree(uv([q for p in lost for q in thick(p)]));more=[p for p in Z['fp'] if p not in lost and t.query(uv(p[-1]))[0][0]<2.5 and far(p[-1])>4]
    if not more: break
    lost+=more
Z['fp']=[p for p in Z['fp'] if p not in lost];print('paths to draw again',lost)
s6=v19[v19.index('W,H=8192,4096'):v19.index('net=np.zeros((H,W),bool);spot={}')];exec(s6);C_+=wet*60;exec(v20[v20.index('def grow('):v20.index('at=lambda *k')])
Z['fp']+=grow([p[0] for p in lost],[r['p'] for r in R if r['k'] in 'rwomcfp']+Z['fp'],600.)
json.dump(Z,open('places.json','w'),ensure_ascii=False)
VIL,fp=Z['vil'],Z['fp'];exec(v19[v19.index('def steps(p):'):])   # page/data.js
