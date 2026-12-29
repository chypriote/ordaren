# Version 50: the inns stand on the roads again. Run it once in globe/build: python3 v50.py
# The longest way between two beds grows from 5 days on rich land to 10 on poor land, and up to 1.4 times more on a quiet road
# (Nico, 2026-12-29). Crossroads get their inn first. Towns, strongholds, outposts and guard houses count as a bed.
import collections,heapq,json,re,sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c,town_numbers as t

RICH,POOR=150,300                       # km between two beds: 5 and 10 days of 30 km
QUIET,BUSY,SLOWER=500,5000,.4           # carts in a year, and how much longer the way is on a quiet road
STRETCH=1.3                             # how much longer a way may be when it ends at the inn of a crossroad
SNAP=60                                 # km: an inn this close to a crossroad stands on it
WINDOW=1/6                              # the part of that way by which an inn may move to find better water
DRY_GROUND=c.DRY+[c.LAND[n] for n in('lava','Dry Sea')]     # an inn needs water within DRY_KM here
DRY_KM=15
BEDS=c.TOWNS+('monastery','temple','post')
# the two inns that the wiki names: on the south bank of the Sarn bridge, and beside the monastery of Bimagro
SARN,BIMAGRO=[-38.55,8.83],[-31.6,-29.3]

G=c.Globe('..')
data=open('../page/data.js').read()
V=json.loads(re.search(r'const VILLAGES=(.*?);\n',data,re.S)[1])
# two cart roads without a name that only ran beside another road go away
DOUBLED=([[96.8,17.7],[95.71,18.02]],[[103.2,-16.3],[104.08,-18.08]])
kept=[r for r in G.roads if not (not r['n'] and not r['o'] and [list(r['p'][0]),list(r['p'][-1])] in DOUBLED)]
assert len(G.roads)-len(kept)==len(DOUBLED);G.roads=kept
data,n=re.subn('const ROADS=.*?;\n',lambda m:'const ROADS='+json.dumps(kept,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1

# the cart roads and the wooden roads as a net of points, 5 km apart
node,pos,adj={},[],collections.defaultdict(dict)
def nid(q):
    k=(round(q[0],2),round(q[1],2))
    if k not in node:node[k]=len(pos);pos.append(k)
    return node[k]
carts=collections.defaultdict(dict)     # point -> road line -> carts in a year
lines,banned=[],set()
for r in G.roads:
    if r['k'] not in 'rw':continue
    p,cum=c.dense(r['p'],5.);ids=[nid(q) for q in p]
    n=r.get('c');stage=np.cumsum(r['s'])*cum[-1]/sum(r['s']) if r.get('s') else np.array([cum[-1]])
    for i,j in enumerate(ids):carts[j][len(lines)]=n[min(np.searchsorted(stage,cum[i]),len(n)-1)] if n else 0
    for a,b,x,y in zip(ids,ids[1:],p,p[1:]):
        if a!=b:adj[a][b]=adj[b][a]=float(c.km(x,y))
    lines.append((r,ids))
X=c.xyz(pos);tree=cKDTree(X)
by=tree.query_ball_point(X,8)
for a,b in tree.query_pairs(8):
    d=float(np.linalg.norm(X[a]-X[b]))+.5;adj[a].setdefault(b,d);adj[b].setdefault(a,d)

# crossroads: the points of the road lines where three or more arms leave, and the points where two roads cross
arm,seg=collections.defaultdict(set),[]
for r,_ in lines:
    p=[tuple(q) for q in r['p']]
    for a,b in zip(p,p[1:]):
        if a!=b and b not in arm[a]:arm[a].add(b);arm[b].add(a);seg.append((a,b))
points=[(len(n),q) for q,n in arm.items() if len(n)>2]
near=cKDTree(c.xyz([a for a,_ in seg]))
for i,found in enumerate(near.query_ball_point(near.data,120)):
    for k in found:
        (a,b),(e,f)=seg[i],seg[k]
        if k<=i or {a,b}&{e,f} or abs(a[0]-b[0])>180:continue
        u,v,w=np.subtract(b,a),np.subtract(f,e),np.subtract(e,a);z=u[0]*v[1]-u[1]*v[0]
        if not z:continue
        x,y=(w[0]*v[1]-w[1]*v[0])/z,(w[0]*u[1]-w[1]*u[0])/z
        if 0<=x<=1 and 0<=y<=1:points.append((4,tuple(np.add(a,x*u).tolist())))
cross,exact,taken=[],{},np.zeros(len(pos),bool)
for n,q in sorted(points,key=lambda x:(-x[0],x[1])):
    j=int(tree.query(c.xyz([q])[0])[1])
    if taken[j]:continue
    cross.append((n,j));exact[j]=q;taken[tree.query_ball_point(X[j],40)]=True

# how rich the land is, and how busy the road
L=c.Land(G)
def hectares(x):
    reach=lambda tr,i:np.clip((t.FAR-np.linalg.norm(tr.data[i]-x,axis=1))/(t.FAR-t.NEAR),0,1)
    b,s=(np.array(tr.query_ball_point(x,t.FAR),int) for tr in(L.banks,L.cells))
    bad=np.isin(G.land.ravel()[s],c.WATER+c.DANGER+[c.LAND['ice'],c.LAND['mud flats']])
    return 100*(L.bank[b]*reach(L.banks,b)).sum()+(L.soil[s]*~bad*reach(L.cells,s)).sum()*L.cell**2
rich=np.array([hectares(x) for x in X])
low,high=np.percentile(rich,[10,70])
traffic=np.array([max(sum(carts[i].values()),100) for i in range(len(pos))],float)
quiet=np.clip(np.log(BUSY/traffic)/np.log(BUSY/QUIET),0,1)
gap=(POOR-(POOR-RICH)*np.clip((rich-low)/(high-low),0,1))*(1+SLOWER*quiet)

# where an inn can stand
ground=G.ground(pos);water=c.nearest(X,G.water)
can=~np.isin(ground,c.WATER+[c.LAND['ice'],c.LAND['mud flats']])&(~np.isin(ground,DRY_GROUND)|(water<DRY_KM))
# no inn on the pass and the lava of Brascalon, and none on the first 640 km of Salcassen west of Soffisal
def part(road,a,b,first=None):
    for r,ids in lines:
        if r['n']!=road:continue
        p,cum=c.dense(r['p'],5.)
        i,j=(int(np.argmin(c.arc(np.linalg.norm(c.xyz(p)-c.xyz([G.at(n)]),axis=1)))) for n in(a,b or a))
        if min(c.km(p[i],G.at(a)),c.km(p[j],G.at(b or a)))>20:continue
        if first:return[k for k,s in zip(ids,cum) if abs(s-cum[i])<=first]
        return ids[min(i,j):max(i,j)+1]
    raise SystemExit('no line of '+road)
can[part('Brascalon','Zafred','Picendre')+part('Salcassen','Soffisal',None,640)]=False

d=np.full(len(pos),1e9)
beds=set()
def bed(j):
    beds.add(j);d[j]=0;todo=[(0,j)]
    while todo:
        x,a=heapq.heappop(todo)
        if x>d[a]:continue
        for b,w in adj[a].items():
            if x+w<d[b]:d[b]=x+w;heapq.heappush(todo,(x+w,b))
def measure():
    all_=list(beds);d[:]=1e9
    for j in all_:bed(j)
def bed_at(q):
    far,j=tree.query(c.xyz([q])[0])
    if far<20:bed(int(j))
for p in G.places.values():
    if p['t'] in BEDS:bed_at((p['x'],p['y']))
for x,y,k in V:
    if k in(0,11,18):bed_at((x/20,y/20))

def around(j,far):
    """the points up to far km from j along the roads"""
    seen,todo={j:0},[(0,j)]
    while todo:
        x,a=heapq.heappop(todo)
        for b,w in adj[a].items():
            if x+w<=far and x+w<seen.get(b,1e9):seen[b]=x+w;heapq.heappush(todo,(x+w,b))
    return seen
def best(j,far):
    """the point near j with the best water, where an inn can stand"""
    ok=[(water[i]>3,x,i) for i,x in around(j,far).items() if can[i] and i not in beds]
    return min(ok)[2] if ok else None

fixed,moving=[],[]
def inn(j,to):to.append(j);bed(j)
inn(int(tree.query(c.xyz([SARN])[0])[1]),fixed)
# crossroads first: the more arms leave, the nearer to another bed an inn can stand
for n,j in sorted(cross,key=lambda x:(-x[0],-traffic[x[1]])):
    if can[j] and gap[j]/n<d[j]<1e9:inn(j,fixed)
crossed=len(fixed)-1
reached=d<1e9

def fill():
    """an inn at the point that is farthest from a bed, for as long as a way is too long"""
    open_=reached.copy()
    while True:
        s=np.where(open_,d/(gap/2),0);k=int(np.argmax(s))
        if s[k]<=1:return
        j=best(k,gap[k]*WINDOW)
        if j is not None and d[j]>gap[j]/4:inn(j,moving)
        else:open_[list(around(k,gap[k]*WINDOW))]=False

def neighbours(j):
    """the next beds from j, with the way to each one"""
    far,back,todo,out={j:0},{},[(0,j)],[]
    while todo:
        x,a=heapq.heappop(todo)
        if x>far[a]:continue
        # a bed also stands for the points beside it, or the way goes around it
        met=next((i for i in [a,*by[a]] if i in beds and i!=j),None)
        if met is not None:
            path=[a]
            while path[-1]!=j:path.append(back[path[-1]])
            if met not in(p[-1] for _,p in out):out.append((x,path[::-1]+[met]*(met!=a)))
            continue
        if x>2*POOR*(1+SLOWER):continue
        for b,w in adj[a].items():
            if x+w<far.get(b,1e9):far[b]=x+w;back[b]=a;heapq.heappush(todo,(x+w,b))
    return sorted(out,reverse=True)

def settle():
    """takes away each inn that nobody needs, and moves the others to the middle between their neighbours"""
    for j in list(moving):
        near=neighbours(j)
        if len(near)<2:continue
        longest=near[0][0]+near[1][0]
        crossing={p[-1] for _,p in near[:2]}&set(fixed)     # an inn on a crossroad serves a longer way
        along=np.mean(gap[near[0][1]+near[1][1]])     # the land of the whole way counts, not only of the inn
        if longest<=along*(STRETCH if crossing else 1):moving.remove(j);beds.discard(j);continue
        if len(near)>2:continue    # a move here would make another way too long
        shift=(near[0][0]-near[-1][0])/2
        if shift<10:continue
        path,gone=near[0][1],0
        for a,b in zip(path,path[1:]):
            if gone>=shift:break
            gone+=adj[a].get(b,0)
        else:b=path[-1]
        beds.discard(j);k=best(b,gap[j]*WINDOW/2)
        moving[moving.index(j)]=j if k is None else k;beds.add(j if k is None else k)

fill()
for _ in range(8):settle()
measure()
# no inn stands next to a crossroad: it stands on it
on={j for j in fixed[1:]}
for i,j in enumerate(moving):
    close=[k for _,k in cross if can[k] and np.linalg.norm(X[j]-X[k])<SNAP]
    if close:
        moving[i]=min(close,key=lambda k:np.linalg.norm(X[j]-X[k]));on.add(moving[i])
new=list(dict.fromkeys(fixed+moving))

inns=[[round(q[0]*20),round(q[1]*20),0] for q in(exact[j] if j in on else pos[j] for j in new)]
inns.append([round(BIMAGRO[0]*20),round(BIMAGRO[1]*20),0])
have={tuple(v) for v in V}
V+= [v for v in map(list,dict.fromkeys(map(tuple,inns))) if tuple(v) not in have]
data,n=re.subn('const VILLAGES=.*?;\n',lambda m:'const VILLAGES='+json.dumps(V,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
for a,b in(('<li>Villages, inns and footpaths are not on the map now. They come back along the new roads</li>','<li>Inns stand on the roads. Villages and footpaths are not on the map now. They come back along the new roads</li>'),):
    assert data.count(a)==1,a;data=data.replace(a,b)
open('../page/data.js','w').write(data)
print('inns',sum(v[2]==0 for v in V),'of them on crossroads',crossed,'of',len(cross))
