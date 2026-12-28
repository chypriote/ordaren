# Version 28: Falsariva, Lacaten, Montrem, Nocant and Dobeve move to water (2026-12-28).
# Run it once in globe/build, on the files of version 27: python3 v28.py
# Each place goes along one of its roads. All its other roads and paths reach it over the same line, so no new line appears.
import heapq,json,math,re
import numba as nb
import numpy as np
from PIL import Image,ImageDraw
from scipy.spatial import cKDTree
import patois
Z=json.load(open('places.json'));R=Z['roads'];say=patois.say;DEG=20000/360
v19=open('v19.py').read()
exec(v19[v19.index('dx=lambda'):v19.index('dist=lambda')])   # dx, km, L, r10, uv, near, thick
# the place, its new point, and the road that goes there
NEW=[('Falsariva',(-49.14,9.87),('Pashon Shon','Falsariva','Foscar')),
     ('Lacaten',(53.69,-21.77),('Orshon','Colsass','Lacaten')),
     ('Montrem',(-45.49,24.81),('Nova Shon','Montrem','Foscar')),
     ('Nocant',(-41.57,-17.07),('Ducashon','Nocant','Catrovie')),
     ('Dobeve',(-43.34,5.11),('Sarshon','Dobeve','Foscar'))]
h=np.asarray(Image.open('../page/height.png')).astype(int);h=h[...,0]*256+h[...,1]-4000
P={say(p['n']):p for p in Z['places']}
name=lambda r:(say(r['n']),say(r['a']),say(r['b']))
DELTA={};OLD=[[list(q) for q in r['p']] for r in R]
for n,to,host in NEW:
    p=P[n];old=(p['x'],p['y']);H=next(r for r in R if name(r)==host)
    line=H['p'] if say(H['a'])==n else H['p'][::-1]                     # from the old place
    i=near(line,to);to=list(line[i]);piece=[list(q) for q in line[:i+1]]  # from the old place to the new one
    print(f'{n}: {km(old,to):.0f} km, {p["h"]} m',end=' ')
    p.update(x=to[0],y=to[1],h=int(h[int((90-to[1])*h.shape[0]/180),int((to[0]+180)*h.shape[1]/360)]));print('->',p['h'],'m')
    for r in R:
        a,b=say(r['a'])==n,say(r['b'])==n
        if not(a or b): continue
        e=-1 if b else 0;s=list(r['s']);was=r['km']
        if km(r['p'][e],old)<30:                                           # the line ends at the place
            l=[list(q) for q in (r['p'] if b else r['p'][::-1])];j=near(l,to)
            if km(l[j],to)<30: l=l[:j+1]+([to] if km(l[j],to)>1 else [])   # it passes the new place: it ends there
            else:
                l=l[:near(l,piece[0])+1]
                while len(l)>1 and min(km(l[-1],q) for q in piece)<6: l.pop()   # it came along the same line
                l+=piece[near(piece,l[-1]) if min(km(l[-1],q) for q in piece)<20 else 0:]
            old_km=r10(L(r['p']));r['p']=l if b else l[::-1];d=r10(L(r['p']))-old_km
            st=[P[say(x)] for x in r['v'] if say(x) in P]
            if r['v'] and len(st)==len(r['v']):
                k=[0]+[near(r['p'],(x['x'],x['y'])) for x in st]+[len(r['p'])-1];r['s']=[r10(L(r['p'][u:v+1])) for u,v in zip(k,k[1:])]
            else: s[e]+=d;r['s']=s if r['v'] else [r10(L(r['p']))]
        else:                                                              # an arm that starts at a fork: its part on the host road changes
            s[e]=r10(s[e]+DELTA[n]);r['s']=s
        r['km']=sum(r['s'])
        if name(r)==host: DELTA[n]=r['km']-was
        print('  ',r['k'],*name(r),was,'->',r['km'],r['s'])
# three lines of Dobeve went over its old hill, 1,300 m up and down again: they take their own valley now
import sys
sys.path.insert(0,'..');import check
G=check.Globe('..')                                                        # the globe of version 27
# the valley line runs beside the Sarn: it stays on the east bank, and near Cambarca it is the road from Rocaud
EAST={9:[-45.03,3.66],10:[-45.08,3.38],11:[-45.16,3.02],12:[-45.4,2.68],13:[-45.68,2.48],14:[-45.91,2.36]}
road=lambda a,b:next(r for r in R if (say(r['a']),say(r['b']))==(a,b))
at=lambda n:(P[n]['x'],P[n]['y'])
rc=road('Rocaud','Cambarca')['p']
def valley(a,b):
    l=[list(q) for q in G.best(at(a),at(b))]
    for i,q in EAST.items():
        if len(l)>i and km(l[i],q)<45: l[i]=q
    return l
for a,b,via in (('Falsariva','Dobeve',None),('Dobeve','Campouvre','Cambarca'),('Dobeve','Trepass',None)):
    r=road(a,b)
    if via:
        l=valley(a,via);i=next(i for i,q in enumerate(l) if min(km(q,x) for x in rc)<14);l=l[:i]+rc[near(rc,l[i]):]
        j=near(r['p'],at(via));r['s']=[r10(L(l)),r10(L(r['p'][j:]))];l+=r['p'][j+1:]
    else:
        l=[list(q) for q in G.best(at(a),at(b))]
        if a=='Dobeve':                                                    # it leaves the road to Cambarca where that road turns west
            main=road('Dobeve','Campouvre')['p'];k=max(i for i,q in enumerate(l) if min(km(q,x) for x in main)<8)
            l=main[:near(main,l[k])+1]+l[k+1:]
        r['s']=[r10(L(l))]
    was=r['km'];r['p'],r['km']=l,sum(r['s']);print('  ',r['k'],a,b,was,'->',r['km'],r['s'],'(valley)')
# an inn that stands where a place is now goes to the place that was left
VIL=Z['vil']
for n,to,_ in NEW:
    p=P[n]
    for v in VIL:
        if v[2]==0 and km(v,(p['x'],p['y']))<25: print(n,'inn',v[:2],'is in the town now');VIL.remove(v)
# inns that lost their road go to the nearest point of the new one, and the shore village there steps off the road
new=thick([list(q) for q in road('Dobeve','Campouvre')['p']],2.)
every=cKDTree(uv([q for r in R for q in thick(r['p'],2.)]));far=lambda q:every.query(uv(q))[0][0]
old=cKDTree(uv([q for l in OLD for q in thick(l,2.) if far(q)>8]))
for v in VIL:
    if v[2]==0 and far(v[:2])>8 and old.query(uv(v[:2]))[0][0]<8: q=new[near(new,v[:2])];print('inn',v[:2],'->',q);v[0],v[1]=round(q[0],2),round(q[1],2)
    if v[2]==2 and km(v,(-46.9,-2.0))<8: print('shore village',v[:2],'-> south west');SHORE=v[:2];v[0],v[1]=-46.9,-2.45
# footpaths that ended on an old line, or cross a new one, are drawn again
CROSS=[(-45.6,-4.0),(-41.7,-6.7)]
lost=[p for p in Z['fp'] if any(old.query(uv(q))[0][0]<4 and far(q)>4 for q in(p[0],p[-1])) or any(km(p[0],c)<8 for c in CROSS)]
while True:   # and the paths that ended on these paths
    t=cKDTree(uv([q for p in lost for q in thick(p)]));more=[p for p in Z['fp'] if p not in lost and t.query(uv(p[-1]))[0][0]<2.5 and far(p[-1])>4]
    if not more: break
    lost+=more
lost+=[p for p in Z['fp'] if km(p[0],SHORE)<3 and p not in lost]
Z['fp']=[p for p in Z['fp'] if p not in lost];print('paths to draw again',len(lost))
v20=open('v20b.py').read()
exec(v19[v19.index('W,H=8192,4096'):v19.index('net=np.zeros((H,W),bool);spot={}')]);C_+=wet*60;exec(v20[v20.index('def grow('):v20.index('at=lambda *k')])
Z['fp']+=grow([(-46.9,-2.45) if km(p[0],SHORE)<3 else p[0] for p in lost]+[(-46.9,-2.45)],[r['p'] for r in R if r['k'] in 'rwomcfp']+Z['fp'],600.)
json.dump(Z,open('places.json','w'),ensure_ascii=False)
fp=Z['fp'];exec(v19[v19.index('def steps(p):'):])   # page/data.js
