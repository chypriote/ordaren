# Version 11b: the road from Rialta to Malfan, along the north bank of the river (2026-12-26).
# Run it once in globe/build, on the files of version 11: python3 v11b.py . It writes places.json and ../page/data.js.
import json,heapq,math,re
import numpy as np
from PIL import Image
import patois
Z=json.load(open('places.json'));P={p['n']:p for p in Z['places']}
im=np.asarray(Image.open('../page/height.png')).astype(int);h=im[...,0]*256+im[...,1]-4000;wet=np.isin(im[...,2]>>3,(4,5,6,13));H,W=h.shape;DEG=20000/360
def km(a,b): return DEG*math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])
cell=lambda q:(int((90-q[1])*H/180),int((q[0]+180)*W/360))
def thick(p,s=2.): return [(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for a,b in zip(p,p[1:]) if abs(a[0]-b[0])<90 for n in[max(1,int(km(a,b)/s))] for i in range(n)]+[tuple(p[-1])]
n=lambda p:sum(km(a,b) for a,b in zip(p,p[1:]))
R,M=([P[k]['x'],P[k]['y']] for k in('Rialta','Tidora'))
g=np.array([q for x,y in json.load(open('rivers.json'))[416][0] for q in[((x+.5)*360/4096-180,90-(y+.5)*360/4096)] if -20.85<q[0]<-18.1 and q[1]>7]);k=np.array([1,2,3,2,1])/9
def soft(g,c):
    for _ in range(c): g[2:-2]=np.stack([np.convolve(g[:,i],k,'valid') for i in(0,1)],1)
    return g
g=soft(g,4);t=np.gradient(g,axis=0);t/=np.hypot(*t.T)[:,None];g=soft(g+np.stack([-t[:,1],t[:,0]],1)*.06,4)
p=[R]+[[round(float(x),2),round(float(y),2)] for x,y in g[::4]]+[[-17.92,7.49],M];l=round(n(p)/10)*10.
Z['roads'].append(dict(n='',o='',k='r',km=l,a='Rialta',b='Tidora',v=[],s=[l],p=p));print('road',l,len(p),'points')
# footpaths of the land around the river: each village takes the easiest way to a road, and uses the paths that are there already
x0,x1,y0,y1=-22.3,-17.6,6.2,8.3;ST=.03;NX,NY=int((x1-x0)/ST)+1,int((y1-y0)/ST)+1
inn=lambda q:x0<q[0]<x1 and y0<q[1]<y1
ce=lambda q:(min(NY-1,max(0,round((q[1]-y0)/ST))),min(NX-1,max(0,round((q[0]-x0)/ST))));xy=lambda c:(x0+c[1]*ST,y0+c[0]*ST)
def hh(q):
    a,b=(90-q[1])*H/180-.5,(q[0]+180)*W/360-.5;i,j=int(a),int(b);a-=i;b-=j
    return (1-a)*((1-b)*h[i,j]+b*h[i,j+1])+a*((1-b)*h[i+1,j]+b*h[i+1,j+1])
HF=np.array([[hh(xy((i,j))) for j in range(NX)] for i in range(NY)]);X=np.zeros((NY,NX))
rs=np.random.RandomState(4);U=np.asarray(Image.fromarray(rs.rand(NY//6,NX//6).astype('f4')).resize((NX,NY),Image.BICUBIC))+np.asarray(Image.fromarray(rs.rand(NY//3,NX//3).astype('f4')).resize((NX,NY),Image.BICUBIC))  # small hills and wet spots that the heights do not show
for i in range(NY):
    for j in range(NX): X[i,j]=30*bool(wet[cell(xy((i,j)))])
for r in json.load(open('rivers.json')):
    l=[((x+.5)*360/4096-180,90-(y+.5)*360/4096) for x,y in r[0]]
    for q in thick(l,1.):
        if inn(q): X[ce(q)]=max(X[ce(q)],2)
net={}
def add(p):
    for q in thick(p,1.):
        if inn(q): net.setdefault(ce(q),q)
for r in Z['roads']:
    if r['k']=='r': add(r['p'])
road=set(net);far_=lambda v:min(km(v,net[c]) for c in road)
todo=sorted((v[:2] for v in Z['vil'] if inn(v) and v[2] not in(0,8)),key=far_)
out=[f for f in Z['fp'] if not(inn(f[0]) and inn(f[-1]))];cut=len(Z['fp'])-len(out)
isle=[]  # a village behind the water keeps its old paths
for v in todo:
    s=ce(v);D={s:0};pr={};Q=[(0,s)];seen=set()
    if s in net: continue
    while Q:
        d,c=heapq.heappop(Q)
        if c in seen: continue
        seen.add(c)
        if c in road: break
        for i in(-1,0,1):
            for j in(-1,0,1):
                e=(c[0]+i,c[1]+j)
                if e==c or not(0<=e[0]<NY and 0<=e[1]<NX): continue
                t=d+(math.hypot(i,j)*ST*DEG*(.4+U[e])+abs(HF[e]-HF[c])/10+X[e])*(.3 if e in net and c in net else 1)
                if t<D.get(e,1e9): D[e]=t;pr[e]=c;heapq.heappush(Q,(t,e))
    p=[c]
    while p[-1]!=s: p.append(pr[p[-1]])
    if sum(X[c]>=30 for c in p)>4: isle.append(v);continue
    p=p[::-1];p=p[:next(i for i,c in enumerate(p) if c in net)+1];g=np.array([xy(c) for c in p]);g[0]=v;g[-1]=net[p[-1]]
    for _ in range(12):
        if len(g)>2: g[1:-1]=(g[:-2]+2*g[1:-1]+g[2:])/4
    m=max(2,int(n(g.tolist())/8)+1);g=g[np.unique(np.linspace(0,len(g)-1,m).round().astype(int))]
    g=[[round(float(a),2),round(float(b),2)] for a,b in g];out.append(g);add(g)
out+=[f for f in Z['fp'] if inn(f[0]) and inn(f[-1]) and all(any(km(q,v)<1 for v in isle) for q in(f[0],f[-1]))];print('behind the water',isle)
print('footpaths there before',cut,'now',len(out)-len(Z['fp'])+cut);Z['fp']=out
json.dump(Z,open('places.json','w'),ensure_ascii=False)
J=lambda x:patois.say(json.dumps(x,ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read()
for k,n in(('places','PLACES'),('roads','ROADS')): s=re.sub(r'const %s=.*?;\n'%n,lambda m:f'const {n}={J(Z[k])};\n',s,count=1,flags=re.S)
s=re.sub(r'const VILLAGES=.*?;\n',lambda m:'const VILLAGES='+J([[round(a*20),round(b*20),t] for a,b,t in Z['vil']])+';\n',s,count=1,flags=re.S)
def steps(p):  # like dl in pack.py: whole steps of 0.01 degree
    q=[[round(a*100),round(b*100)] for a,b in p];o=list(q[0])
    for a,b in zip(q,q[1:]): o+=[(b[0]-a[0]+18000)%36000-18000,b[1]-a[1]]
    return o
s=re.sub(r'const PATHS=.*?;\n',lambda m:'const PATHS='+J([steps(p) for p in Z['fp']])+';\n',s,count=1,flags=re.S)
open('../page/data.js','w').write(s)
