# Version 22: Brascalon joins Grancausse before Zommar, and a guard house stands where Sarshon meets Pashon Shon (2026-12-27).
# Run it once in globe/build, on the files of version 21: python3 v22.py
import heapq,json,math,re
import numba as nb,numpy as np
from PIL import Image,ImageDraw
from scipy.spatial import cKDTree
import patois
Z=json.load(open('places.json'));R=Z['roads'];say=patois.say;DEG=20000/360;P={p['n']:(p['x'],p['y']) for p in Z['places']}
v19,v20,v21=(open(f).read() for f in('v19.py','v20b.py','v21.py'))
exec(v19[v19.index('dx=lambda'):v19.index('dist=lambda')])   # dx, km, L, r10, uv, near, thick
road=lambda n,a,b:next(r for r in R if (say(r['n']),say(r['a']),say(r['b']))==(n,a,b))
# the last 260 km of Brascalon ran beside Grancausse, on the other bank of a small river
bras,gran=road('Brascalon','Picendre','Zommar'),road('Grancausse','Zommar','Colsass')
i,j=bras['p'].index([80.28,-17.42]),gran['p'].index([80.78,-17.54]);old=cKDTree(uv(thick(bras['p'][i+3:-1])))
bras['p']=bras['p'][:i+1]+[[80.53,-17.45]]+gran['p'][j::-1];bras['km']=r10(L(bras['p']));bras['s']=[bras['km']];print('Brascalon',bras['km'],'on Grancausse',round(L(gran['p'][:j+1])))
new=cKDTree(uv([q for r in R if r['k'] in 'rwomcfp' for q in thick(r['p'])]));far=lambda q:new.query(uv(q))[0][0]
gone=[v for v in Z['vil'] if v[2]==0 and old.query(uv(v[:2]))[0][0]<8 and far(v[:2])>8]
# the guard house takes the place of the outpost beside it
MEET=[-61.93,-4.39];gone+=[v for v in Z['vil'] if v[2]==11 and km(v,MEET)<35];print('inns and outposts gone',gone)
Z['vil']=[v for v in Z['vil'] if v not in gone]+[MEET+[18]]
exec(v21[v21.index('lost=[p for p'):v21.index("json.dump(Z,open")])   # footpaths that ended on the old line
# the globe gives a shared line the name of the first road in the list. Along the Sarn, this is the road of the Sarn
a,b=(R.index(road(n,c,'Foscar')) for n,c in(('Pashon Shon','Falsariva'),('Sarshon','Dobeve')));R[a],R[b]=R[b],R[a]
json.dump(Z,open('places.json','w'),ensure_ascii=False)
VIL,fp=Z['vil'],Z['fp'];exec(v19[v19.index('def steps(p):'):])   # page/data.js
