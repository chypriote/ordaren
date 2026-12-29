# Version 36: the cities that Nico moved to better land (2026-12-29).
# Run it once in globe/build, on the files of version 35: python3 v36.py
# MOVED gives each city its new spot. A road keeps its line far from the city, and takes the easiest way for the rest.
# Villages, inns, bridges, footpaths and fields stay where they are.
import json,math,re,sys
import numpy as np
from scipy.ndimage import binary_dilation
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c
MOVED={'Lirost':(41.48,22.84),'Mezzau':(102.55,13.26),'Labrig':(-163.7,-11.38),'Maigel':(-92.27,5.8),'Bonripos':(-3.19,-19.56),
       'Ferrun':(-18.43,-13.18),'Luscet':(-84.64,23.4),'Vauquet':(-105.13,4.79),'Benarve':(-75.33,17.23),'Ridouce':(-154.45,-6.44),
       'Tendelo':(-15.78,-2.96),'Malfan':(-17.78,7.35),'Bomola':(-12.38,14.53),'Tagnova':(2.1,18.1),'Galzot':(94.83,6.09),
       'Bandur':(81.96,22.02),'Foscar':(-30.31,13.14),'Valmor':(-31.19,-15.4),
       'Porzate':(11.35,4.64),'Narmay':(19.23,-14.01),'Zommar':(83.32,-14.48),'Bostre':(13.5,-7.86)}
TEXT={'Porzate':{'This small island lies between the deep water and the east shore. Families stopped here on the way and stayed.':
                 'The town stands on the mud at the south-west side of a large island with a lake, between the deep water and the east shore. Families stopped here on the way and stayed.'}}
data=open('../page/data.js').read()
c.HARD=c.HARD.copy();c.HARD[c.WATER]=2000   # no new road goes over a lake
part=lambda n:json.loads(re.search(r'const %s=(.*?);\n'%n,data,re.S)[1])
G=c.Globe('..');PL=part('PLACES');R=part('ROADS')
LAND=G.land.copy();wet_=np.isin(LAND,c.WATER);grow=binary_dilation(wet_)
OLDPOS={n:G.at(n) for n in MOVED};BEFORE=[[list(q) for q in r['p']] for r in R]
for p in PL:
    if p['n'] in MOVED:
        p['x'],p['y']=MOVED[p['n']];p['l']=[TEXT.get(p['n'],{}).get(x,x) for x in p['l']];p['h']=int(round(float(G.height(np.array([MOVED[p['n']]]))[0])));G.places[p['n']]=p
for x_,y_ in MOVED.values():
    i_,j_=int((90-y_)*G.H/180),int((x_+180)*G.W/360);grow[i_-2:i_+3,j_-2:j_+3]=wet_[i_-2:i_+3,j_-2:j_+3]
DRY=np.where(grow&~wet_,c.WATER[-1],LAND)   # a step of the router can jump over one cell, so the cells beside a lake count as lake
pt=lambda q:[round(float((q[0]+180)%360-180),2),round(float(q[1]),2)]
along=lambda l:c.dense(l,3.)[0]
def smooth(l,n=3):
    l=np.array(l,float);l[:,0]=np.degrees(np.unwrap(np.radians(l[:,0])))
    for _ in range(n): l[1:-1]=(l[:-2]+2*l[1:-1]+l[2:])/4
    return [pt(q) for q in l]
# ---- the boats follow the rivers
RV=[np.array(r[0],float) for r in json.load(open('rivers.json'))]
pts=np.concatenate([np.stack([(q[:,0]+.5)*360/4096-180,90-(q[:,1]+.5)*180/2048],1) for q in RV])
own=np.concatenate([[i]*len(q) for i,q in enumerate(RV)]);PU=c.xyz(pts);PT=cKDTree(PU)
a_,b_=[],[]
for i in range(len(pts)-1):
    if own[i]==own[i+1]: a_.append(i);b_.append(i+1)
for i in range(len(pts)):
    if i==0 or i==len(pts)-1 or own[i-1]!=own[i] or own[i+1]!=own[i]:   # the end of a river meets another one
        for j in PT.query_ball_point(PU[i],16):
            if own[j]!=own[i]: a_.append(i);b_.append(j)
for i,j in sorted(PT.query_pairs(6)):
    if own[i]!=own[j]: a_.append(i);b_.append(j)
a_,b_=np.array(a_),np.array(b_);NET=csr_matrix((np.linalg.norm(PU[a_]-PU[b_],axis=1),(a_,b_)),shape=(len(pts),)*2)
def boat(a,b):
    """the way by river from a to b"""
    i,j=int(PT.query(c.xyz([a])[0])[1]),int(PT.query(c.xyz([b])[0])[1])
    d,back=dijkstra(NET,directed=False,indices=i,return_predecessors=True);assert np.isfinite(d[j]),('no river',a,b)
    way=[j]
    while way[-1]!=i: way.append(back[way[-1]])
    return [list(a),*[pt(pts[k]) for k in way[::-1][1:-1]],list(b)]
def straight(a,b):
    n=max(2,int(c.km_straight(a,b)/20));d=(b[0]-a[0]+540)%360-180
    return [pt((a[0]+d*i/n,a[1]+(b[1]-a[1])*i/n)) for i in range(n+1)]
# ---- the roads
CHANGED={}
for name,new in MOVED.items():
    old=OLDPOS[name];move=c.km_straight(old,new);keep=max(110,1.6*move)   # km of each road that changes
    jobs=[]   # (road, side, index of the city on it, index where the old line goes on)
    for i,r in enumerate(R):
        stops=[r['a'],*r['v'],r['b']]
        if name not in stops: continue
        p=r['p'];t=np.r_[0,np.cumsum([c.km(a,b) for a,b in zip(p,p[1:])])]
        def at(s):
            if s==r['a'] and stops.index(s)==0: return 0
            if s==r['b']: return len(p)-1
            q=G.places.get(s);x=OLDPOS.get(s,(q['x'],q['y']) if q else None)
            return min(range(len(p)),key=lambda j:c.km(p[j],x)) if x is not None else 0
        k=at(name);m=stops.index(name)
        if c.km(p[k],old)>40: continue   # this line ends at a fork, and another road goes on to the city
        for side in(-1,1):
            if not 0<=m+side<len(stops): continue
            o=stops[m+side]
            stop=at(o) if o in G.places else (0 if side<0 else len(p)-1)
            limit=min(keep,abs(t[stop]-t[k])*(.5 if o in MOVED else .85))
            if r['k']=='o': limit=abs(t[stop]-t[k])   # a floating path is laid again as a whole
            j=k
            while 0<j+side<len(p)-1 and abs(t[j+side]-t[k])<=limit: j+=side
            if j==k: j=max(0,min(len(p)-1,k+side))
            jobs.append((i,side,k,j))
    if not jobs: continue
    land=[x for x in jobs if R[x[0]]['k'] in 'rcm']
    G.land=DRY
    ways=dict(zip([x[:2] for x in land],G.ways(new,[tuple(R[i]['p'][j]) for i,_,_,j in land],max(c.km_straight(new,R[i]['p'][j]) for i,_,_,j in land)+500) if land else []))
    for i,side,k,j in land: assert ways[i,side],(name,i)
    G.land=LAND
    for i in sorted({x[0] for x in jobs}):
        r=R[i];p=r['p'];cut={side:j for ii,side,k,j in jobs if ii==i};way={}
        for side,j in cut.items():
            if r['k'] in 'rcm': way[side]=[pt(q) for q in ways[i,side]]
            elif r['k']=='b': way[side]=boat(tuple(new),tuple(p[j]))
            else:   # wooden roads and floating paths go over the mud, and as little as they can over deep water
                was=c.HARD;c.HARD=np.ones_like(was);c.HARD[c.WATER]=2000
                if r['k']=='o': c.HARD[c.LAND['the Mere']]=6
                way[side]=smooth(G.ways(new,[tuple(p[j])],c.km_straight(new,p[j])+500)[0],4);c.HARD=was
        head=(p[:cut[-1]]+way[-1][::-1]) if -1 in cut else [pt(new)]
        tail=(way[1]+p[cut[1]+1:]) if 1 in cut else []
        r['p']=head+tail[1:] if tail else head
        CHANGED.setdefault(i,[]).append(name)
length=lambda l:sum(c.km(a,b) for a,b in zip(l,l[1:]))
near=lambda l,q:min(range(len(l)),key=lambda j:c.km(l[j],q))
def stages(l,stops):
    at=[0]+[min(range(len(l)),key=lambda j:c.km(l[j],q)) for q in stops]+[len(l)-1]
    return [length(l[u:v+1]) for u,v in zip(at,at[1:])]
for i in CHANGED:
    r=R[i];l=r['p'];l=[q for n_,q in enumerate(l) if n_==0 or q!=l[n_-1]];r['p']=l
    was=r['km'];names=[x for x in r['v'] if x in G.places]
    old_=stages(BEFORE[i],[OLDPOS.get(x,G.at(x)) for x in names]);now=stages(l,[G.at(x) for x in names])
    # a stage grows or shrinks as its own line does: a road that ends at a fork counts the shared part too
    if len(r['s'])==len(now): r['s']=[float(round(s+b-a,-1)) for s,a,b in zip(r['s'],old_,now)]
    else: k_=0 if r['a'] in CHANGED[i] else -1;r['s'][k_]=float(round(r['s'][k_]+sum(now)-sum(old_),-1))   # a stop that is no place: the city is at one end
    r['km']=sum(r['s'])
    print('road',i,r['n'] or '-',r['k'],r['a'],'>',r['b'],was,'->',r['km'],CHANGED[i])
# a road that ends at a fork also counts the shared part, up to the city. That part changes with the road that carries it
for i,r in enumerate(R):
    for end,name in((0,r['a']),(-1,r['b'])):
        if name not in MOVED or min(c.km(q,OLDPOS[name]) for q in along(BEFORE[i]))<=40: continue
        j=min((r['p'][0],r['p'][-1]),key=lambda q:c.km(q,OLDPOS[name]));found=[]
        for k in CHANGED:
            if name not in [R[k]['a'],*R[k]['v'],R[k]['b']]: continue
            old_,new_=along(BEFORE[k]).tolist(),along(R[k]['p']).tolist();u=min(range(len(old_)),key=lambda n:c.km(old_[n],j));v=min(range(len(new_)),key=lambda n:c.km(new_[n],j))
            if c.km(old_[u],j)>10 or c.km(new_[v],j)>10: continue
            span=lambda l,n,at:length(l[min(n,near(l,at)):max(n,near(l,at))+1])
            found.append((c.km(old_[u],j),span(new_,v,MOVED[name])-span(old_,u,OLDPOS[name])))
        if not found: print('fork without a carrying road',r['a'],r['b'],name);continue
        d=min(found)[1];was=r['km'];r['s'][end]=float(round(r['s'][end]+d,-1));r['km']=sum(r['s'])
        print('fork',r['n'] or '-',r['a'],'>',r['b'],was,'->',r['km'])
def save(**parts):
    global data
    for k,val in parts.items():
        data,n=re.subn(r'const %s=.*?;\n'%k,lambda m:'const %s='%k+json.dumps(val,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
    open('../page/data.js','w').write(data)
save(PLACES=PL,ROADS=R)
