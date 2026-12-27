# Version 14: the temples and monasteries of the three faiths (2026-12-27).
# Run it once in globe/build, on the files of version 13: python3 v14.py
# It adds the places, a path from the next road or footpath to those that stand away from it, and moves one inn to the crossing of Famashon and Salcassen.
import heapq,json,math,re
import numpy as np
from PIL import Image
import patois
Z=json.load(open('places.json'));P={patois.say(p['n']):p for p in Z['places']}
im=np.asarray(Image.open('../page/height.png')).astype(int);h=im[...,0]*256+im[...,1]-4000;wet=np.isin(im[...,2]>>3,(4,5,6,13));H,W=h.shape
km=lambda a,b:20000/360*math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])
cell=lambda q:(int((90-q[1])*H/180),int((q[0]+180)*W/360))
ll=lambda n:[-180+(n[1]+.5)*360/W,90-(n[0]+.5)*180/H]
PLACES=json.load(open('faith.json'))
WAY={'Molpane':'People give up food','Rommola':'People give up goods','Pelmora':'People give up their comfort, and take pain','All three':'Prayer'}
for n,g,t,x,y,why,today in PLACES:
    k=('Temple' if t=='temple' else 'Monastery')+(' of all three faiths' if g=='All three' else ' of '+g)
    if n=='Tarras': P[n]['g']=g;P[n]['k']='Temple of Molpane in a ruin of Estevarre';P[n]['l']=['Temple of Molpane in a burned city',why,today];continue
    Z['places'].append(dict(n=n,t=t,g=g,k=k,o='',x=x,y=y,h=int(round(h[cell((x,y))],-1)),l=[WAY[g],why,today]))
inn=min((v for v in Z['vil'] if v[2]==0),key=lambda v:km(v,(-30.93,-28.47)));inn[:2]=[-31.5,-29.22]
road=[(a[0]+(b[0]-a[0])*i/30,a[1]+(b[1]-a[1])*i/30) for r in Z['roads'] if r['k'] in 'rmc' for a,b in zip(r['p'],r['p'][1:]) if abs(a[0]-b[0])<90 for i in range(31)]+[tuple(q) for p in Z['fp'] for q in p]
def way(a,b):
    """the easiest ground from a to b: a climb of 10 m costs as much as 1 km"""
    s,e=cell(a),cell(b);D={s:0};pr={};Q=[(0,s)];seen=set()
    while Q:
        d,n=heapq.heappop(Q)
        if n in seen: continue
        seen.add(n)
        if n==e: break
        for i in(-1,0,1):
            for j in(-1,0,1):
                q=(n[0]+i,n[1]+j)
                if q==n or wet[q]: continue
                t=d+km(ll(n),ll(q))+abs(int(h[q])-int(h[n]))/10
                if t<D.get(q,1e9): D[q]=t;pr[q]=n;heapq.heappush(Q,(t,q))
    p=[e]
    while p[-1]!=s: p.append(pr[p[-1]])
    g=np.array([ll(n) for n in p[::-1]]);g[0]=a;g[-1]=b
    if len(g)>3: g[1:-1]=np.stack([np.convolve(g[:,i],(.25,.5,.25),'valid') for i in(0,1)],1)
    return [[round(float(x),2),round(float(y),2)] for x,y in g]
for n,g,t,x,y,*_ in PLACES:
    if wet[cell((x,y))]: print(n,'on the mud');continue
    q=min(road,key=lambda q:km(q,(x,y)));d=km(q,(x,y))
    if d>12: Z['fp'].append(way(q,(x,y)))
    print(n,'next way',round(d),'km')
json.dump(Z,open('places.json','w'),ensure_ascii=False)
def steps(p):
    q=[(round(x*100),round(y*100)) for x,y in p];o=list(q[0])
    for a,b in zip(q,q[1:]): o+=[(b[0]-a[0]+18000)%36000-18000,b[1]-a[1]]
    return o
J=lambda o:patois.say(json.dumps(o,ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read()
for k,v in dict(PLACES=J(Z['places']),VILLAGES=J([[round(x*20),round(y*20),t] for x,y,t in Z['vil']]),PATHS=J([steps(p) for p in Z['fp']])).items():
    s,n=re.subn(rf'const {k}=.*?;\n',lambda m:f'const {k}={v};\n',s,count=1,flags=re.S);assert n
open('../page/data.js','w').write(s)
