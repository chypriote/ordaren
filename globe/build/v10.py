# Version 10: corrections after the third report about towns and roads (2026-12-26). Run: python3 v10.py [steps]; starts from places.v9.json
import sys,json,heapq,math,shutil
STEP=set(sys.argv[1:]);shutil.copy('places.v9.json','places.json')
import numpy as np
from scipy import ndimage as nd
from chk import *
P={p['n']:p for p in Z['places']};KEY={v:k for k,v in M.items()};PT=lambda n:[K[n]['x'],K[n]['y']]
L=lambda p:sum(km(a,c) for a,c in zip(p,p[1:]));r10=lambda x:round(x/10)*10.
OLD={id(r):L(r['p']) for r in Z['roads']}
wat=b['rl']|b['fl']|b['mir'];sea=wat|b['mere']
cell=lambda q:(min(H-1,int((90-q[1])*H/180)),int((q[0]+180)*W/360)%W)
cel=lambda q:(cell(q)[0],int((q[0]+180)*W/360))
ll=lambda n:(-180+(n[1]+.5)*360/W,90-(n[0]+.5)*180/H)
def dens(p,s=2.):
    o=[]
    for a,c in zip(p,p[1:]):
        n=max(1,int(km(a,c)/s));o+=[[a[0]+(c[0]-a[0])*t/n,a[1]+(c[1]-a[1])*t/n] for t in range(n)]
    return o+[list(p[-1])]
wet=lambda q,m=wat:bool(m[cell(q)])
shore=nd.binary_dilation(sea,iterations=1)&~sea
def around(a,c,line):
    """a way on dry land from a to c, close to the old line and off the shore cells if it can"""
    s,e=cel(a),cel(c);n0=[cel(q) for q in line];r0,r1=min(n[0] for n in n0)-45,max(n[0] for n in n0)+45;c0,c1=min(n[1] for n in n0)-45,max(n[1] for n in n0)+45
    far=np.ones((r1-r0,c1-c0),bool)
    for n in n0: far[n[0]-r0,n[1]-c0]=0
    far=nd.distance_transform_edt(far);cs=math.cos(math.radians(a[1]));D={s:0};pr={};Q=[(0,s)];seen=set()
    while Q:
        d,n=heapq.heappop(Q)
        if n in seen: continue
        seen.add(n)
        if n==e: break
        for i in(-1,0,1):
            for j in(-1,0,1):
                q=(n[0]+i,n[1]+j)
                if (i or j) and r0<=q[0]<r1 and c0<=q[1]<c1:
                    k=80 if sea[q[0],q[1]%W] else 1.25 if shore[q[0],q[1]%W] else 1
                    t=d+math.hypot(i,j*cs)*(k+.01*far[q[0]-r0,q[1]-c0])
                    if t<D.get(q,1e9): D[q]=t;pr[q]=n;heapq.heappush(Q,(t,q))
    p=[e]
    while p[-1]!=s: p.append(pr[p[-1]])
    g=np.array([ll(n) for n in p[::-1]]);g[0]=a;g[-1]=c;g=np.stack([nd.gaussian_filter1d(g[:,i],1.2,mode='nearest') for i in(0,1)],1);g[0]=a;g[-1]=c
    return g.tolist()
def dry(p,pad=12):
    """the same line, but every part in a lake goes around the lake"""
    if any(abs(a[0]-c[0])>180 for a,c in zip(p,p[1:])): return [[x-360 if x>180 else x,y] for x,y in dry([[x+360 if x<0 else x,y] for x,y in p],pad)]
    d=dens(p);w=[wet(q) for q in d]
    if not any(w): return p
    out=[];i=0;N=len(d)
    while i<N:
        j=next((j for j in range(i,N) if w[j]),None)
        if j is None: out+=d[i:];break
        k=j
        while True:
            m=next((m for m in range(k+1,min(N,k+pad*2)) if w[m]),None)
            if m is None: break
            k=m
        s,e=max(i,j-pad),min(N-1,k+pad);out+=d[i:s]+around(d[s],d[e],d[s:e+1]);i=e+1
    def thin(q):   # leave out points that change the line by less than 0.7 km
        if len(q)<3: return q
        a,c=q[0],q[-1];cs=math.cos(math.radians(a[1]));d=np.array([c[0]-a[0],c[1]-a[1]])*[cs,1];n=float(np.hypot(*d)) or 1e-9
        k=[abs((x-a[0])*cs*d[1]-(y-a[1])*d[0])/n if n>1e-6 else math.hypot((x-a[0])*cs,y-a[1]) for x,y in q];i=int(np.argmax(k))
        return [a,c] if k[i]<.0125 else thin(q[:i+1])[:-1]+thin(q[i:])
    return [[round(x,2),round(y,2)] for x,y in thin(out)]
if '1' in STEP:   # the two branches of Grancausse stop at Ridouce
    t=PT('Ridouce')
    for i in(26,38):
        r=Z['roads'][i];p=r['p'];k=min(range(len(p)),key=lambda k:km(p[k],t))
        if km(p[k],t)<8: p[k]=t
        a,c=L(p[:k+1]),L(p[k:]);b0=r['s'][0];r['v']=[KEY.get('Ridouce','Ridouce')]+r['v'];r['s']=[r10(b0*a/(a+c)) if len(r['s'])==1 else r10(a)]+[r10(b0-(b0*a/(a+c) if len(r['s'])==1 else a))]+r['s'][1:];print(i,r['v'],r['s'])
if '2' in STEP:   # the wooden roads stay on the mud (wood.py)
    for i,o in json.load(open('wood.json')).items(): r=Z['roads'][int(i)];r['p']=o['p'];r['s']=o['s'];r['km']=sum(o['s']);OLD[id(r)]=L(r['p'])
if '8' in STEP:   # floating paths between near islands (float.py), idea of Nico
    f=json.load(open('float.json'))
    for a,c,p in(('Porzate','Caldrun',f['porzate']),('Madrel','the island beside it',f['madrel']),('Tendelo','the islands to the north-east',f['tendelo']),('Tendelo','the island to the north',[q for q in f['tendelo'][:f['tendelo'].index([-14.81,-.22])]]+f['west'])):
        p=[[round(x,2),round(y,2)] for x,y in p];r=dict(n='',o='',k='o',a=KEY.get(a,a),v=[],b=KEY.get(c,c),p=p);r['km']=r10(L(p));r['s']=[r['km']];Z['roads'].append(r);OLD[id(r)]=L(p);print('floating',a,c,r['km'])
if '9' in STEP:   # the path of the Sorenai from Oremul to the main tank
    p=[PT('Oremul'),[24.88,-68.9],[24.62,-69.5],[24.9,-70.2],[24.55,-70.9],[24.78,-71.6],PT('Nemuriz')]
    r=dict(n='',o='',k='s',a=KEY.get('Oremul','Oremul'),v=[],b=KEY.get('Nemuriz','Nemuriz'),p=p,km=r10(L(p)),s=[r10(L(p))]);Z['roads'].append(r);OLD[id(r)]=L(p);print('Nemuriz',r['km'])
if '3' in STEP:   # nothing stands in a lake, and no road goes through one
    land=~nd.binary_dilation(sea,iterations=1)|shore;I=nd.distance_transform_edt(~shore,return_distances=False,return_indices=True)
    def near(q): n=cell(q);x,y=ll((int(I[0][n]),int(I[1][n])));return [round(x,2),round(y,2)]
    for p in Z['places']:
        a=[p['x'],p['y']]
        if wet(a):
            n=near(a);print('town',M.get(p['n'],p['n']),a,n,round(km(a,n)));p['x'],p['y']=n
            for r in Z['roads']:
                for e in(0,-1):
                    if km(r['p'][e],a)<3: r['p'][e]=n
            for f in Z['fp']:
                for e in(0,-1):
                    if km(f[e],a)<3: f[e]=n
    for i,r in enumerate(Z['roads']):
        if r['k'] in 'wo': continue
        w=2*sum(wet(q) for q in dens(r['p']))
        if w>4: o=L(r['p']);r['p']=[[round(x,2),y] for x,y in dry(r['p'])];print('road',i,M.get(r['a'],r['a']),M.get(r['b'],r['b']),r['k'],'in lake',w,'->',2*sum(wet(q) for q in dens(r['p'])),'length',round(o),round(L(r['p'])))
    allr=[q for r in Z['roads'] for q in dens(r['p'],4)];TA=cKDTree(uv(*np.array(allr).T))
    for v in Z['vil']:
        if v[2]!=8 and wet(v,sea):
            a=v[:2];n=allr[TA.query(uv(*a))[1]] if v[2]==0 else near(a);v[0],v[1]=[round(z,2) for z in n];print('village',v[2],a,v[:2],round(km(a,v)))
            for f in Z['fp']:
                for e in(0,-1):
                    if km(f[e],a)<3: f[e]=v[:2]
    c=0
    for i,f in enumerate(Z['fp']):
        if sum(wet(q) for q in dens(f))>2 and km(f[0],f[-1])>1: Z['fp'][i]=dry(f,4);c+=1
    print('paths',c)
if '4' in STEP:   # farm villages near Luscet and Narmay; the bridge of Narmay stands in the city
    v=min((v for v in Z['vil'] if v[2]==12),key=lambda v:km(v,PT('Narmay')));v[0],v[1]=19.95,-14.34
    NEW={'Luscet':[(-85.02,22.44),(-85.34,22.61),(-84.92,22.73),(-84.83,22.95),(-84.55,23.13),(-85.36,23.27),(-84.36,23.37)],
         'Narmay':[(19.66,-14.03),(19.35,-14.36),(19.17,-13.86),(18.93,-14.07),(20.21,-14.54),(20.36,-14.19),(20.74,-14.47),(18.64,-13.5),(21.06,-14.0)]}
    for t,l in NEW.items():
        old=[v[:2] for v in Z['vil'] if v[2]==1 and km(v,PT(t))<130];net=[PT(t)];todo=[list(q) for q in l]
        for q in todo: assert not wet(q,sea) and min([99]+[km(q,o) for o in old])>9,(q,old)
        Z['vil']+=[[*q,1] for q in todo]
        if t=='Luscet': todo+=old
        while todo:
            u,c=min(((a,c) for a in net for c in todo),key=lambda z:km(*z));todo.remove(c);net.append(c)
            if c in old and u in old: continue
            e=[c[1]-u[1],u[0]-c[0]];Z['fp'].append([[round(u[0]+(c[0]-u[0])*k+e[0]*.1*math.sin(6*k),2),round(u[1]+(c[1]-u[1])*k+e[1]*.1*math.sin(6*k),2)] for k in(0,.25,.5,.75)]+[[round(c[0],2),round(c[1],2)]])
for r in Z['roads']:
    n=L(r['p']);o=OLD[id(r)]
    if abs(n-o)>6: r['s']=[r10(s*n/o) for s in r['s']];r['km']=r10(sum(r['s']))
json.dump(Z,open('places.json','w'),ensure_ascii=False)
