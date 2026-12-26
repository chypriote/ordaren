# Version 8, step 4: brooks and farm villages near Valmor (Nico, 2026-12-26: the first town of the close view needs farm villages near it). Run once after v8b.py and v8c.py.
import json,numpy as np,math;from scipy import ndimage as nd;from v8lib import *
z=np.load('flow8.npz');rec=z['rec'];A=z['A'].ravel();Z=json.load(open('places.json'));R=json.load(open('rivers.json'));V=(-32.,-16.);rs=np.random.RandomState(4)
km=lambda a,b:math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])*55.56
cell=lambda a,b:int((90-b)*H/180)*W+int((a+180)*W/360);ll=lambda x,y:(-180+(x+.5)*360/W,90-(y+.5)*180/H)
seen=set();B=[]
for s in((-32.04,-16.57),(-31.86,-15.86),(-31.51,-15.42),(-31.16,-16.66),(-32.04,-17.01),(-31.77,-14.72)):
    p=[cell(*s)]
    while rec[p[-1]]>=0 and p[-1] not in seen and A[p[-1]]<40000: seen.add(p[-1]);p.append(int(rec[p[-1]]))
    x=np.array([q%W for q in p],float);y=np.array([q//W for q in p],float);k=len(p);e=np.minimum(1,np.minimum(np.arange(k),np.arange(k)[::-1])/2)
    x=nd.gaussian_filter1d(x,1.1,mode='nearest')+nd.gaussian_filter1d(rs.randn(k),1.2)*.9*e;y=nd.gaussian_filter1d(y,1.1,mode='nearest')+nd.gaussian_filter1d(rs.randn(k),1.2)*.9*e;x[-1],y[-1]=p[-1]%W,p[-1]//W
    R.append([np.stack([x,y],1).round(2).tolist(),[.6,1.2],x.min(),x.max(),y.min(),y.max()]);B.append([ll(a,b) for a,b in zip(x,y)])
road=[q for r in Z['roads'] if r['k'] in'rm' for a,b in zip(r['p'],r['p'][1:]) if abs(a[0]+32)<6 and abs(a[1]+16)<6 for q in[(a[0]+(b[0]-a[0])*t/8,a[1]+(b[1]-a[1])*t/8) for t in range(8)]]
new=[]
for p in B:
    for q in p:
        c=(round(q[0]+rs.choice([-1,1])*.05,2),round(q[1]+.03,2))
        if not 14<km(c,V)<125 or min(km(c,r) for r in road)<7 or any(km(c,n)<15+8*rs.rand() for n in new): continue
        new.append(c)
inn=[v for v in Z['vil'] if v[2]==0 and km(v,V)<260];node=[(*n,1) for n in new];Z['vil']+=[list(n) for n in node];Z['fp'];done=set()
def walk(a,b):
    n=max(3,int(km(a,b)/12));q=np.zeros(n+1);q[1:-1]=nd.gaussian_filter1d(rs.randn(n+1),1.)[1:-1]*.3;dx,dy=b[0]-a[0],b[1]-a[1];return [[round(a[0]+dx*i/n-dy*q[i],2),round(a[1]+dy*i/n+dx*q[i],2)] for i in range(n+1)]
for a in node:
    near=sorted([b for b in node if b!=a],key=lambda b:km(a,b))[:2]+sorted(inn+[[*V,0]],key=lambda b:km(a,b))[:1]
    for b in near:
        t=tuple(sorted((tuple(a[:2]),tuple(b[:2]))))
        if t not in done and km(a,b)<70: done.add(t);Z['fp'].append(walk(a,b))
json.dump(R,open('rivers.json','w'));json.dump(Z,open('places.json','w'),ensure_ascii=False);print(len(new),[(n,round(km(n,V))) for n in new])
