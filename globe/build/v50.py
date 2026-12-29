# Version 50: the inns stand on the roads again. Run it once in globe/build: python3 v50.py
# The longest way between two beds grows from 5 days on rich land to 10 on poor land, and up to 1.4 times more on a quiet road
# (Nico, 2026-12-29). Crossroads get their inn first. Towns, strongholds, outposts and guard houses count as a bed.
import collections,heapq,json,re,sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c,town_numbers as t

RICH,POOR=150,300                       # km between two beds: 5 and 10 days of 30 km
QUIET,BUSY,SLOWER=500,5000,.4           # carts in a year, and how much longer the way is on a quiet road
WINDOW=1/6                              # the part of that way by which an inn may move to find better water
DRY_GROUND=c.DRY+[c.LAND[n] for n in('lava','Dry Sea')]     # an inn needs water within DRY_KM here
DRY_KM=15
BEDS=c.TOWNS+('monastery','temple','post')
# the two inns that the wiki names: on the south bank of the Sarn bridge, and beside the monastery of Bimagro
SARN,BIMAGRO=[-38.55,8.83],[-31.6,-29.3]

G=c.Globe('..')
data=open('../page/data.js').read()
V=json.loads(re.search(r'const VILLAGES=(.*?);\n',data,re.S)[1])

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
for a,b in tree.query_pairs(8):
    d=float(np.linalg.norm(X[a]-X[b]))+.5;adj[a].setdefault(b,d);adj[b].setdefault(a,d)

# crossroads: the points where three or more arms meet
cross,seen=[],set()
ends={j for _,ids in lines for j in(ids[0],ids[-1])}
for j in sorted(ends):
    if j in seen:continue
    near=tree.query_ball_point(X[j],5);seen.update(near)
    arms=sum((1 if ids[0] in near or ids[-1] in near else 2) for _,ids in lines if set(ids)&set(near))
    if arms>=3:cross.append((arms,j))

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
def bed(j):
    d[j]=0;todo=[(0,j)]
    while todo:
        x,a=heapq.heappop(todo)
        if x>d[a]:continue
        for b,w in adj[a].items():
            if x+w<d[b]:d[b]=x+w;heapq.heappush(todo,(x+w,b))
def bed_at(q):
    far,j=tree.query(c.xyz([q])[0])
    if far<20:bed(int(j))
for p in G.places.values():
    if p['t'] in BEDS:bed_at((p['x'],p['y']))
for x,y,k in V:
    if k in(0,11,18):bed_at((x/20,y/20))

new=[]
def inn(j):new.append(j);bed(j)
inn(int(tree.query(c.xyz([SARN])[0])[1]))
# crossroads first: the more arms meet, the nearer to another bed an inn can stand
for arms,j in sorted(cross,reverse=True):
    if can[j] and gap[j]/2/(arms-1)<d[j]<1e9:inn(j)
crossed=len(new)-1
# then the point that is farthest from a bed, for as long as a way is too long
open_=d<1e9
while True:
    s=np.where(open_,d/(gap/2),0);k=int(np.argmax(s))
    if s[k]<=1:break
    # the best water near that point
    seen,todo={k:0},[(0,k)]
    while todo:
        x,a=heapq.heappop(todo)
        for b,w in adj[a].items():
            if x+w<=gap[k]*WINDOW and x+w<seen.get(b,1e9):seen[b]=x+w;heapq.heappush(todo,(x+w,b))
    ok=[j for j in seen if can[j] and d[j]>gap[j]/4]
    if ok:inn(min(ok,key=lambda j:(water[j]>3,seen[j])))
    else:open_[list(seen)]=False

inns=[[round(pos[j][0]*20),round(pos[j][1]*20),0] for j in new]
inns.append([round(BIMAGRO[0]*20),round(BIMAGRO[1]*20),0])
have={tuple(v) for v in V}
V+= [v for v in map(list,dict.fromkeys(map(tuple,inns))) if tuple(v) not in have]
data,n=re.subn('const VILLAGES=.*?;\n',lambda m:'const VILLAGES='+json.dumps(V,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
for a,b in(('<li>Villages, inns and footpaths are not on the map now. They come back along the new roads</li>','<li>Inns stand on the roads. Villages and footpaths are not on the map now. They come back along the new roads</li>'),):
    assert data.count(a)==1,a;data=data.replace(a,b)
open('../page/data.js','w').write(data)
print('inns',sum(v[2]==0 for v in V),'of them on crossroads',crossed,'of',len(cross))
