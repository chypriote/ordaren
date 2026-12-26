# Version 11: a mining town in the west rim, and the road from it to Foscar (2026-12-26). Run in globe/build: python3 v11.py
# It needs only the published page: the heights come from ../page/height.png, and it writes places.json and ../page/data.js.
import json,heapq,math,re
import numpy as np
from PIL import Image
import patois
Z=json.load(open('places.json'));P={p['n']:p for p in Z['places']}
im=np.asarray(Image.open('../page/height.png')).astype(int);h=im[...,0]*256+im[...,1]-4000;wet=np.isin(im[...,2]>>3,(4,5,6,13));H,W=h.shape;DEG=20000/360
R=[-20.93,7.75];F=[P['Tizora']['x'],P['Tizora']['y']]
def km(a,b): return DEG*math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])
cell=lambda q:(int((90-q[1])*H/180),int((q[0]+180)*W/360))
ll=lambda n:[-180+(n[1]+.5)*360/W,90-(n[0]+.5)*180/H]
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
    g=np.array([ll(n) for n in p[::-1]]);k=np.array([.25,.5,.25])
    for _ in range(2): g[1:-1]=np.stack([np.convolve(g[:,i],k,'valid') for i in(0,1)],1)
    g[0]=a;g[-1]=b;return [[round(float(x),2),round(float(y),2)] for x,y in g]
if 'Rialta' not in P:
    Z['places'].append(dict(n='Rialta',t='mine',k='Mining town at the west rim',o='',x=R[0],y=R[1],h=int(round(h[cell(R)],-1)),l=['Mining','The river to Tidora cuts through the crater rim here, and it washed the ore free.','People dig ore, melt it with charcoal from Tizora, and send it down the river on rafts. The duke of Tizora owns the mines.']))
    p=way(F,R);n=round(sum(km(a,b) for a,b in zip(p,p[1:]))/10)*10.
    Z['roads'].append(dict(n='',o='',k='r',km=n,a='Tizora',b='Rialta',v=[],s=[n],p=p));print('road',n,'km',len(p),'points')
json.dump(Z,open('places.json','w'),ensure_ascii=False)
J=lambda x:patois.say(json.dumps(x,ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read()
for k,n in(('places','PLACES'),('roads','ROADS')): s=re.sub(r'const %s=.*?;\n'%n,lambda m:f'const {n}={J(Z[k])};\n',s,count=1,flags=re.S)
open('../page/data.js','w').write(s)
