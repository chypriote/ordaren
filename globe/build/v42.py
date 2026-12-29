# Version 42: all cart roads again, from the towns of today (2026-12-29).
# A test of one region writes only a picture: python3 v42.py picture.jpg west east south north
# README.md says what makes a road. The numbers at the top are the ones that Nico accepted.
import heapq,json,math,sys
from collections import defaultdict
import numpy as np
from numba import njit
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,label
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c
WATER,TOWN,SHARED,FORD=.45,.85,.6,30     # a river or a lake, a town and a road that stands make a step easier; a wide river costs as much as 30 km of plain
EDGE,DEEP=1.15,3                         # a step in the great forest, at its edge and 100 km inside
# These numbers choose the 12 lines that Nico chose from pictures (2026-12-29): the way with water beside it wins, also when it is longer
WATCH=1.4                                # a new road must save this much on the roads that stand
CITIES,TOWNS,ORDER=1900,600,1500         # km in a straight line between two cities, two towns, and two places of one order
ONTHEWAY,SHORT,BESIDE,SHORE=1.15,50,30,60   # detour by a place on the way; km between two crossroads that become one; km from a crossroad to a town that takes it; km from a town to a wooden road
WALL=2000
SHARP,NARROW,STEM,CITY=95,40,30,75               # degrees between two roads: at a town with two roads, and at each other town or crossroad. A smaller angle gets a fork, at least so many km away. A city or a stronghold takes a crossroad that is so many km away
CHOSEN=("Coror Toarte","Trepass Colbe","Cadorle Pecorpe","Girest Bevvig","Mutripa Reclis","Ponteri Cazac","Gargin Liedabe","Selriv Pranunzi","Coflens Fogra","Aldore Mondorm","Cadopia Firoto","Faulti Calod","Picendre Coflens")   # the 12 roads of the pictures and the road of Brascalon come first, so that no other road takes their place
GUARDS=("Ameza","Buegiaro")              # guard posts follow the road and do not pull it
FAR=("Porsenza","Grassaut","Scurono")   # no cart road: Porsenza is a village at the Dry Sea, travellers think that Grassaut is dead, and Scurono stands behind the crevices, 2,900 km from a road
DIRS=np.array([(0,1),(1,0),(1,1),(1,-1),(1,2),(2,1),(1,-2),(2,-1)])

@njit(cache=True)
def walk(a,goals,A,B,S,K,only,W,N,limit):
    """the easiest way from the cell a to the first of the goals. only: walk on the roads that stand, and count km. Gives the cells and the cost"""
    far=np.full(N,np.inf);back=np.full(N,-1,np.int64);done=np.zeros(N,np.uint8);H=N//W
    far[a]=0;todo=[(0.,a)];end=-1
    while todo:
        d,k=heapq.heappop(todo)
        if done[k]:continue
        done[k]=1
        if goals[k]:end=k;break
        if d>limit:break
        y,x=k//W,k%W
        for n in range(8):
            for s in(1,-1):
                i,j=y+s*D0[n],(x+s*D1[n])%W
                if i<0 or i>=H:continue
                m=i*W+j;e=k if s==1 else m
                if done[m]:continue
                if only:
                    if not S[n,e]:continue
                    v=K[n,e]
                else:v=A[n,e]*(SHARED if S[n,e] else 1.)+B[n,e]
                if d+v<far[m]:far[m]=d+v;back[m]=k;heapq.heappush(todo,(d+v,m))
    if end<0:return np.empty(0,np.int64),np.inf
    out=[end]
    while back[out[-1]]>=0:out.append(back[out[-1]])
    return np.array(out[::-1]),far[end]
D0,D1=DIRS[:,0].copy(),DIRS[:,1].copy()

G=c.Globe('..');P=G.places;W=G.W
# Nico (2026-12-29): Basboca is larger and stands on the shore, in the place of a village. It holds the road at the narrow water together with Borsera
BASBOCA=dict(t='farm',k='City',h=-21,x=-158.05,y=-3.2,z=1,l=["Fishing and trade","It stands on the south shore of the great lake, beside the narrow water that goes to the next lake. Each road round the great lake has to go past this water.","People farm, fish and trade with the travellers."])
P['Basboca'].update(BASBOCA)
# Nico: Solvano reaches the west with boats, and holds a town where they land, in the place of a village. Poroto makes room for it
POROTO=dict(x=-165.5,y=4.3,h=-171);P['Poroto'].update(POROTO)
MARESTO=dict(n='Maresto',t='town',k='Boat town of Solvano',o='',x=-163.1,y=3.2,h=-38,l=["Boats and trade","Borsera and Basboca hold the road south of the great lake. So the boats of Solvano go straight over the water and land here, on the other shore.","People load boats and carts, fish and farm. Fighters of Solvano guard the landing place."],w=0);P['Maresto']=dict(MARESTO)
# the lake road, from the shore of Borsera to the shore of Basboca: paved stone dams in the shallow water at both ends, tied tree trunks in the middle. It is kept like a crevice road
LAKE=(dict(n='',a='Borsera',b='Basboca'),[(-157.3,-2.85),(-157.33,-2.95),(-157.37,-3.05),(-157.42,-3.14),(-157.49,-3.22),(-157.56,-3.29),(-157.64,-3.34),(-157.72,-3.38),(-157.82,-3.4)])
r0,r1=int((90-56)*G.H/180),int((90+56)*G.H/180);NY=r1-r0;N=NY*W
PT=np.stack([(np.tile(np.arange(W),NY)+.5)*360/W-180,90-(np.repeat(np.arange(r0,r1),W)+.5)*180/G.H],1);U=c.xyz(PT)
cell=lambda q:(int((90-q[1])*G.H/180)-r0)*W+int((q[0]+180)*W/360)%W
wrap=lambda d:(d+540)%360-180
kmv=lambda a,b:c.DEG*np.hypot(wrap(a[...,0]-b[...,0])*np.cos(np.radians((a[...,1]+b[...,1])/2)),a[...,1]-b[...,1])

def ground(stops):
    """the cost of each step between two cells: A counts less on a road that stands, B is height, rivers and lakes; K is km"""
    land=G.land[r0:r1].ravel();h=G.h[r0:r1].ravel();hard=c.HARD.copy();hard[c.WATER]=WALL/10;hard[c.LAND['crevices']]*=6   # in the crevices, carts go only on the roads of today
    cost=hard[land]
    for r in G.roads:   # the stones of the first watch are still there
        if r['n'] in('Orshon','Brascalon'):
            q=c.dense(r['p'])[0];q=q[G.ground(q)==c.LAND['lava']]
            for k in map(cell,q):cost[k]=1
    f=land==c.LAND['great forest'];x=np.where(f)[0];cost[x]*=np.interp(c.nearest(U[x],U[~f],200.),[0,100],[EDGE,DEEP])
    near=lambda q:np.minimum(cKDTree(q).query(U,distance_upper_bound=60.,workers=-1)[0],60.)
    cost=cost*np.interp(near(c.xyz([G.at(n) for n in stops])),[15,45],[TOWN,1])*np.interp(near(G.water),[16,60],[WATER,1])
    y,x=np.divmod(np.arange(N),W);A,B,K=(np.full((8,N),np.inf) for _ in range(3))
    homes=cKDTree(c.xyz([G.at(n) for n in P]));shore=binary_dilation(np.isin(land,c.WATER).reshape(NY,W),np.ones((5,5))).ravel()
    for n,(i,j) in enumerate(DIRS):
        s=np.where(y+i<NY)[0];d=(y[s]+i)*W+(x[s]+j)%W;l=kmv(PT[s],PT[d]);K[n,s]=l;A[n,s]=l*(cost[s]+cost[d])/2
        b=np.abs(h[s]-h[d])/12;dx=wrap(PT[d]-PT[s])
        e=np.where(shore[s])[0]
        for t in np.arange(.1,1,.1):
            q=PT[s[e]]+dx[e]*t;w=np.where(np.isin(G.ground(q),c.WATER))[0];w=w[homes.query(c.xyz(q[w]))[0]>12] if len(w) else w;b[e[w]]+=WALL/8   # a town can stand on the shore, in a cell of the lake
        B[n,s]=b
    fords(B);return A,B,K

SEG=np.array([(n,*a,a[0]+wrap(b[0]-a[0]),b[1]) for n,q in G.wide for a,b in zip(q,q[1:])])   # number of the river, and its two ends
def fords(B):
    """each step over a wide river costs FORD"""
    hit=np.zeros((8,N),np.bool_);_fords(SEG,hit,W,NY,G.H,r0);B[hit]+=FORD
@njit(cache=True)
def meet(ax,ay,bx,by,cx,cy,dx,dy):
    """do the lines a-b and c-d cross?"""
    s=lambda px,py,qx,qy,zx,zy:(qx-px)*(zy-py)-(qy-py)*(zx-px)
    return s(ax,ay,bx,by,cx,cy)*s(ax,ay,bx,by,dx,dy)<=0 and s(cx,cy,dx,dy,ax,ay)*s(cx,cy,dx,dy,bx,by)<=0
@njit(cache=True)
def _fords(seg,hit,W,NY,H,r0):
    for t in range(len(seg)):
        _,ax,ay,bx,by=seg[t]
        for i in range(max(0,int((90-max(ay,by))*H/180)-r0-3),min(NY-1,int((90-min(ay,by))*H/180)-r0+3)+1):
            for j in range(int((min(ax,bx)+180)*W/360)-3,int((max(ax,bx)+180)*W/360)+4):
                x,y=(j+.5)*360/W-180,90-(i+r0+.5)*180/H
                for n in range(8):
                    if meet(x,y,x+D1[n]*360/W,y-D0[n]*180/H,ax,ay,bx,by):hit[n,i*W+j%W]=True
@njit(cache=True)
def over(p,seg):
    """how often each step of the line p crosses each wide river that it crosses: rows of (step, river)"""
    out=[(0,0) for _ in range(0)]
    low,high=p[:,1].min()-3,p[:,1].max()+3;near=[t for t in range(len(seg)) if low<seg[t,2]<high and min(abs((seg[t,1]-p[0,0]+540)%360-180),abs((seg[t,1]-p[-1,0]+540)%360-180))<len(p)*.5+3]
    for i in range(len(p)-1):
        ax,ay=p[i];bx,by=ax+(p[i+1,0]-ax+540)%360-180,p[i+1,1]
        for t in near:
            n,cx,cy,dx,dy=seg[t];o=(cx-ax+540)%360-180+ax-cx
            if abs(cx+o-ax)<3 and abs(cy-ay)<3 and meet(ax,ay,bx,by,cx+o,cy,dx+o,dy):out.append((i,int(n)))
    return out
def twice(l):
    """the crossings of wide rivers that the line does not need"""
    n=[n for _,n in over(np.array(l),SEG)];return len(n)-len(set(n))

def steps(q):
    """the cells of a line, one after the other"""
    k=[]
    for x in map(cell,c.dense(q,3.)[0]):
        if len(k)>1 and x==k[-2]:k.pop()
        elif not k or x!=k[-1]:k.append(x)
    return k
def crevice_parts():
    """the parts of the cart roads of today inside the crevices: (road, points)"""
    out=[]
    for r in G.roads:
        if r['k']!='r':continue
        inside=np.where(G.ground(r['p'])==c.LAND['crevices'])[0]
        for part in np.split(inside,np.where(np.diff(inside)>8)[0]+1) if len(inside) else ():   # a strip of other ground up to 80 km wide does not end the part
            if len(part)>3:out.append([r,part[0],part[-1]])
    # a part goes on to the point where two crevice roads meet, when this is near
    ways=[r for r,_,_ in out];count=defaultdict(int);joint=set()
    for r in {id(r):r for r in ways}.values():
        for q in r['p']:count[tuple(q)]+=1
    for o in out:
        p=o[0]['p'];both=[count[tuple(q)]>1 for q in p]
        meet=[i for i in range(1,len(p)-1) if both[i]!=both[i-1] or both[i]!=both[i+1]]+[i for i in(0,len(p)-1) if both[i]]
        for i in meet:
            if 0<o[1]-i<=14:o[1]=i
            if 0<i-o[2]<=14:o[2]=i
    out=[[r,r['p'][a:b+1],a,b] for r,a,b in out]
    for o in out:   # a road that ends on another crevice road keeps its end, with the nearest point of that road
        r,p,_,b=o
        for q in out:
            if q[0] is not r and 0<len(r['p'])-1-b<=14:
                d=c.nearest(c.xyz(np.array(q[1])),c.xyz([r['p'][-1]]),99.)
                if d.min()<25:o[1]=r['p'][o[2]:]+[q[1][int(d.argmin())]]
    return [(r,p) for r,p,_,_ in out]+[LAKE]

class Net:
    """the roads that stand"""
    def __init__(self,stops):
        self.stops=stops;self.A,self.B,self.K=ground(stops);self.S=np.zeros((8,N),bool);self.new=set();self.old={};self.legs=[]
        self.dir={(int(i),int(j)):(n,1) for n,(i,j) in enumerate(DIRS)}|{(-int(i),-int(j)):(n,-1) for n,(i,j) in enumerate(DIRS)}
    def edge(self,a,b):
        i=b//W-a//W;j=(b%W-a%W+W//2)%W-W//2;n,s=self.dir[i,j];return n,a if s==1 else b
    def lay(self,k,old=None,line=None):
        true=length([np.array(q) for q in line])/self.km(k) if old else 1   # the cells make a line longer than it is
        for a,b in zip(k,k[1:]):
            e=self.edge(int(a),int(b))
            if old:
                if e not in self.old:self.K[e]*=true
                self.A[e]=self.K[e];self.B[e]=0;self.old[e]=old   # a road that stands is easy ground
            elif e not in self.old:self.new.add(e)
            self.S[e]=True
    def way(self,a,goals,only=False,limit=np.inf):
        g=np.zeros(N,bool);g[goals]=True;return walk(a,g,self.A,self.B,self.S,self.K,only,W,N,limit)
    def km(self,k):return sum(self.K[self.edge(int(a),int(b))] for a,b in zip(k,k[1:]))
    def wet(self,k):return sum(self.B[self.edge(int(a),int(b))]>=WALL/8 for a,b in zip(k,k[1:]))
    def join(self,a,b,why):
        A,B=cell(G.at(a)),cell(G.at(b));k,_=self.way(A,[B]);l=self.km(k)
        if self.wet(k) or l>2.5*c.km_straight(G.at(a),G.at(b)):return False
        if self.way(A,[B],True,WATCH*l)[1]<WATCH*l:return False
        self.lay(k);self.legs.append((a,b,why));return True

def pairs(names,reach):
    q=np.array([G.at(n) for n in names]);D=np.array([kmv(q[i][None],q) for i in range(len(q))]) if len(q) else np.zeros((0,0));out=[]
    X=c.xyz(q);D=c.arc(np.linalg.norm(X[:,None]-X[None],axis=2))
    for i in range(len(q)):
        for j in range(i+1,len(q)):
            if D[i,j]<reach:
                m=D[i]+D[j];m[[i,j]]=np.inf
                if m.min()>ONTHEWAY*D[i,j]:out.append((D[i,j],names[i],names[j]))
    return sorted(out)

def mainland():
    """is this place on the mainland? A cart does not cross water or mud"""
    dry=~np.isin(G.land,c.WATER+[c.LAND['mud flats']]);l=label(np.tile(dry,(1,2)))[0];big=np.bincount(l[l>0]).argmax();m=(l==big);m=m[:,:G.W]|m[:,G.W:]
    y,x=np.where(m);t=cKDTree(c.xyz(np.stack([(x+.5)*360/G.W-180,90-(y+.5)*180/G.H],1)))
    return lambda n:t.query(c.xyz([G.at(n)])[0])[0]<SHORE
def build(inside,log=print):
    main=mainland()
    stops=[n for n,p in P.items() if p['t'] in c.TOWNS and n not in GUARDS+FAR and inside(G.at(n)) and main(n)]
    log('on an island:',[n for n,p in P.items() if p['t'] in c.TOWNS and inside(G.at(n)) and not main(n)])
    city=[n for n in stops if P[n].get('z') is not None];great={n for n in city if P[n]['z']==0};net=Net(stops);log('stops',len(stops),'cities',len(city),'great',len(great))
    # 1. the roads that stay
    for r in G.roads:
        if r['k']=='w':net.lay(steps(r['p']),'w',r['p'])
    wood=np.unique([x for r in G.roads if r['k']=='w' for x in steps(r['p'])]);kept=crevice_parts()
    for _,p in kept:net.lay(steps(p),'c',p)
    # a town near a wooden road goes straight to it, over the mud. So no cart road runs along the shore
    A=net.A.copy();mud=G.land[r0:r1].ravel()==c.LAND['mud flats'];net.A[:,mud]=np.minimum(net.K,net.A)[:,mud];shore=set(n for n in stops if cell(G.at(n)) in set(wood.tolist()));links=[]
    for n in stops:
        if n not in shore and c.nearest(c.xyz([G.at(n)]),U[wood],900.)[0]<SHORE:
            k,v=net.way(cell(G.at(n)),wood)
            if len(k)>1 and v<1000:links.append(k);shore.add(n);net.legs.append((n,'the wooden road','shore'))
    net.A=A
    for k in links:net.lay(k)
    # a crevice road goes on to the knights at its end, or else to the easiest town
    homes=[cell(G.at(n)) for n in stops];A=net.A.copy()
    for e in net.old:
        if net.old[e]=='c':net.A[e]=np.inf
    links=[];every=[steps(p) for _,p in kept]
    for (r,p),own in zip(kept,every):
        for q,n in((p[0],r['a']),(p[-1],r['b'])):
            e=cell(q)
            if not inside(PT[e]) or any(e in o[1:-1] for o in every):continue
            goal=[cell(G.at(n))] if n in stops and P[n]['o'] and c.km_straight(q,G.at(n))<TOWNS else homes
            k,_=net.way(e,goal)
            if len(k)>1:links.append(k);net.legs.append((next(n for n in stops if cell(G.at(n))==k[-1]),(r['n'] or r['a'])+' %.1f %.1f'%tuple(q),'crevices'))
    net.A=A
    for k in links:net.lay(k)
    for p in CHOSEN:
        if set(p.split())<=set(stops):net.join(*p.split(),'chosen')
    # 2. the places of one order. 3. the cities. 4. the towns
    order=[n for n in stops if P[n]['o']]
    for _,a,b in sorted((c.km_straight(G.at(a),G.at(b)),a,b) for i,a in enumerate(order) for b in order[i+1:] if P[a]['o']==P[b]['o']):
        if c.km_straight(G.at(a),G.at(b))<ORDER:net.join(a,b,'order')
    todo=sorted(pairs(city,CITIES),key=lambda x:(-(x[1] in great)-(x[2] in great),x[0]))
    log('city pairs',len(todo),'new roads',sum(net.join(a,b,'city') for _,a,b in todo if not {a,b}<=shore))
    todo=pairs(stops,TOWNS);log('town pairs',len(todo),'new roads',sum(net.join(a,b,'town') for _,a,b in todo if not {a,b}<=shore))
    # a town that has no road yet, but can have one, takes the easiest way to the roads
    roads=np.unique([x for n,e in np.argwhere(net.S) for x in(e,(e//W+D0[n])*W+(e%W+D1[n])%W)])
    for n in stops:
        k=cell(G.at(n))
        if k in roads:continue
        k,v=net.way(k,roads)
        if len(k)>1 and not net.wet(k):net.lay(k);net.legs.append((n,'the next road %.0f km'%net.km(k),'alone'));roads=np.union1d(roads,k)
    net.wood,net.kept=wood,kept
    return net

def chains(net):
    """the lines between two crossroads or towns, with the crossroads that stand near each other as one. Gives pos (node: point) and lines [node, node, points, kind]"""
    pos,nb={},defaultdict(dict);vert,where={},{}
    # the roads that stay keep their own points
    for kind,ls in(('c',[p for _,p in net.kept]),('w',[r['p'] for r in G.roads if r['k']=='w'])):
        for p in ls:
            for q in p:pos.setdefault(tuple(q),np.array(q,float))
            for a,b in zip(p,p[1:]):
                if tuple(a)!=tuple(b):nb[tuple(a)][tuple(b)]=nb[tuple(b)][tuple(a)]=kind
    fixed=set(pos);keys=list(pos);tree=cKDTree(c.xyz([pos[k] for k in keys])) if keys else None
    oldcells={x for r,p in net.kept for x in steps(p)}|set(net.wood.tolist())
    town={cell(G.at(n)):n for n in net.stops};on={}
    for k,n in town.items():
        if k in oldcells:
            d,j=tree.query(c.xyz([G.at(n)])[0])
            if d<12:on[k]=keys[j]                              # the town stands on a road that stays
    node=lambda k:on.get(k) or (keys[tree.query(U[k])[1]] if k in oldcells else k)
    for n,e in net.new:
        i=e//W+DIRS[n][0];f=int(i*W+(e%W+DIRS[n][1])%W);a,b=node(int(e)),node(f)
        if a==b:continue
        for k in(a,b):
            if k not in pos:pos[k]=np.array(G.at(town[k]) if k in town else PT[k],float)
        nb[a].setdefault(b,'r');nb[b].setdefault(a,'r')
    homes={on.get(k,k) for k in town};hard=homes|fixed
    # lines from node to node
    isnode=lambda k:k in homes or len(nb[k])!=2;lines=[];seen=set()
    for a in [k for k in nb if isnode(k)]:
        for b in nb[a]:
            w=[a,b];kind={nb[a][b]}
            while not isnode(w[-1]):
                n=next(x for x in nb[w[-1]] if x!=w[-2]);kind.add(nb[w[-1]][n]);w.append(n)
            if (w[-1],w[-2]) in seen:continue
            seen.add((w[0],w[1]));l=[pos[x].copy() for x in w]
            # a line of two kinds breaks where the road that stays begins
            i=0
            for j in range(1,len(w)):
                if j==len(w)-1 or nb[w[j]][w[j+1]]!=nb[w[j-1]][w[j]]:
                    lines.append([w[i],w[j],l[i:j+1],nb[w[i]][w[i+1]]]);i=j
    return pos,lines,homes,fixed

_km={}
def length(l):
    k=id(l)
    if k not in _km or _km[k][0] is not l:_km[k]=l,_length(l)
    return _km[k][1]
_length=lambda l:float(kmv(np.array(l[:-1]),np.array(l[1:])).sum())
_homes=cKDTree(c.xyz([G.at(n) for n in P]))
def wet(l):
    q=c.dense([tuple(x) for x in l],3.)[0];q=q[np.isin(G.ground(q),c.WATER)]
    return len(q) and (_homes.query(c.xyz(q))[0]>15).any()
def bend(l,to,far=70.):
    """the line with its first point at 'to'. The next points move too, less and less"""
    d=np.array(to)-l[0];d[0]=wrap(d[0]);t=np.r_[0,np.cumsum(kmv(np.array(l[:-1]),np.array(l[1:])))];f=min(far,t[-1]);w=np.clip(1-t/f,0,1)
    return [np.array([wrap(q[0]+d[0]*x),q[1]+d[1]*x]) for q,x in zip(l,w)]
def smooth(l,turns=4):
    """the line without its corners. It stays on the same bank of a river, and out of the lakes"""
    for _ in range(turns):
        q=np.array(l)
        if len(q)<3:break
        m=q.copy();m[1:-1,0]=wrap(q[1:-1,0]+(wrap(q[:-2,0]-q[1:-1,0])+wrap(q[2:,0]-q[1:-1,0]))/4);m[1:-1,1]=(q[:-2,1]+2*q[1:-1,1]+q[2:,1])/4
        was=over(q,SEG)
        for _ in range(9):   # a point that brings the line over a river stays where it was
            bad={i for i,n in set(over(m,SEG))^set(was)}
            if not bad:break
            for i in bad:m[i],m[i+1]=q[i],q[i+1]
        if wet(m) and not wet(q):break
        l=list(m)
    again=True
    while again and len(l)>2:   # a sharp corner goes away where the line then crosses no more water
        again=False;q=np.array(l);d=np.stack([wrap(np.diff(q[:,0]))*np.cos(np.radians(q[:-1,1])),np.diff(q[:,1])],1);t=np.degrees(np.abs((np.angle(d[1:,0]+1j*d[1:,1])-np.angle(d[:-1,0]+1j*d[:-1,1])+np.pi)%(2*np.pi)-np.pi))
        for i in np.argsort(-t):
            if t[i]<40:break
            m=l[:i+1]+l[i+2:]
            if twice(m)<=twice(l) and not(wet(m) and not wet(l)):l=m;again=True;break
    return l
def together(pos,lines,homes,fixed):
    """two lines that leave a crossroad side by side become one, up to the point where they part"""
    at=defaultdict(dict);new=0
    def add(l):
        for k in(l[0],l[1]):at[k][id(l)]=l
    def drop(l):
        for k in(l[0],l[1]):at[k].pop(id(l),None)
    for l in lines:add(l)
    todo=list(at)
    def pair(k):
        """changes one pair of lines at the crossroad k. False when there is none"""
        nonlocal new
        v=[(l,l[2] if l[0]==k else l[2][::-1],l[1] if l[0]==k else l[0]) for l in at[k].values() if l[3]=='r' and l[0]!=l[1] and len(l[2])>1]
        for x,p,xe in v:
            for y,q,ye in v:
                if x is y or c.nearest(c.xyz([p[1]]),c.xyz(np.array(q[:9])),99.)[0]>16:continue
                d=c.nearest(c.xyz(np.array(p)),c.xyz(c.dense([tuple(o) for o in q],3.)[0]),99.);n=0
                while n+1<len(p) and d[n+1]<10:n+=1
                if n==0 or length(p[:n+1])<30:continue
                if xe==ye:
                    if n==len(p)-1:drop(y if length(q)>=length(p) else x);return True
                    continue
                rest=q[int(np.argmin(kmv(np.array(q),p[n][None])))+1:]
                if not rest:continue
                if n==len(p)-1:e=xe;keep=[]
                else:new+=1;e=('part',len(pos));pos[e]=np.array(p[n]);keep=[[k,e,p[:n+1],'r'],[e,xe,p[n:],'r']]
                z=[pos[e].copy()]+rest
                if wet(z) or length(z)>length(q)-20:continue
                drop(y)
                if keep:drop(x)
                for l in keep+[[e,ye,z,'r']]:add(l)
                todo.append(e);return True
        return False
    while todo:
        k=todo.pop()
        while pair(k):pass
    return pos,list({i:l for v in at.values() for i,l in v.items()}.values())
def needed(lines):
    """without the lines that save less than a fifth of the way, now that the crossroads have moved"""
    import networkx as nx
    g=nx.MultiGraph()
    for i,l in enumerate(lines):g.add_edge(l[0],l[1],i,km=length(l[2]))
    for i in sorted(range(len(lines)),key=lambda i:-length(lines[i][2])):
        a,b,l,kind=lines[i]
        if kind!='r':continue
        d=length(l);g.remove_edge(a,b,i)
        try:ok=a==b or nx.dijkstra_path_length(g,a,b,lambda u,v,e:min(x['km'] for x in e.values()))<=1.2*d
        except nx.NetworkXNoPath:ok=False
        if not ok:g.add_edge(a,b,i,km=d)
    keep={i for *_,i in g.edges(keys=True)};return [l for i,l in enumerate(lines) if i in keep]
def flat(l):p=np.array(l,float);p[:,0]=p[0,0]+np.r_[0,np.cumsum(wrap(np.diff(p[:,0])))];return p
def leaves(l,step=60.):
    """the direction in which a line leaves its first point"""
    p=flat(l);t=np.r_[0,np.cumsum(kmv(p[:-1],p[1:]))];s=min(step,t[-1]);return np.array([(np.interp(s,t,p[:,0])-p[0,0])*math.cos(math.radians(p[0,1])),np.interp(s,t,p[:,1])-p[0,1]])
angle=lambda u,v:math.degrees(math.acos(max(-1,min(1,float(u@v/(np.hypot(*u)*np.hypot(*v)+1e-12))))))
def seats(pos,homes):
    """the nodes of the cities and the strongholds"""
    t=cKDTree(c.xyz([G.at(n) for n,p in P.items() if p.get('z') is not None or p['o']]));return {k for k in homes if k in pos and t.query(c.xyz([pos[k]])[0])[0]<12}
def merge(pos,lines,homes,fixed,turn=0):
    count=[];no=set();lines=[list(l) for l in lines];big=seats(pos,homes)
    def ways(k):return sum((l[0]==k)+(l[1]==k) for l in lines)
    while True:
        deg=defaultdict(int)
        for l in lines:deg[l[0]]+=1;deg[l[1]]+=1
        best=None
        for n,l in enumerate(lines):
            a,b=l[0],l[1]
            if a in homes:a,b=b,a
            if l[3]!='r' or a==b or deg[a]<3 or deg[b]<3 and b not in homes or (a in homes and b in homes) or (a in fixed and b in fixed) or (a,b) in no:continue
            d=length(l[2])
            usual=SHORT if deg[b]>2 else BESIDE
            if d<(CITY if a in big or b in big else usual) and (best is None or d<best[0]):best=(d,n,d<usual)
        if best is None:break
        l=lines[best[1]];a,b=l[0],l[1];anchor=lambda k:(k in homes)*2+(k in fixed)
        if anchor(b)>anchor(a):a,b=b,a
        if anchor(a) and anchor(b):no|={(a,b),(b,a)};continue      # a town beside a road that stays
        half=pos[a]+[wrap(pos[b][0]-pos[a][0])/2,(pos[b][1]-pos[a][1])/2]
        found=None
        for to in([pos[a]] if anchor(a) else [half,pos[a],pos[b]]):
            new=[];ok=True;extra=0
            for m,x in enumerate(lines):
                if m==best[1]:continue
                y=list(x)
                if {x[0],x[1]}&{a,b}:
                    if {x[0],x[1]}<={a,b} and length(x[2])<2*SHORT:continue     # a small loop closes
                    if y[3]=='r':
                        if y[0] in(a,b):y[2]=bend(y[2],to)
                        if y[1] in(a,b):y[2]=bend(y[2][::-1],to)[::-1]
                        if wet(y[2]) and not wet(x[2]):ok=False;break
                    elif not(anchor(a) and np.allclose(to,pos[a]) and b not in(x[0],x[1])):ok=False;break
                    extra+=twice(y[2])-twice(x[2])
                    y[0]=a if y[0]==b else y[0];y[1]=a if y[1]==b else y[1]
                new.append(y)
            if ok and not best[2]:     # a city takes a crossroad that is not so near only when its roads then leave it in different directions
                u=[leaves(p,100.) for x in new for k,p in((x[0],x[2]),(x[1],x[2][::-1])) if k==a];ok=all(angle(p,q)>NARROW for i,p in enumerate(u) for q in u[:i])
            if ok and (found is None or extra<found[0]):found=extra,to,new
        if not found:no|={(a,b),(b,a)};continue
        _,to,new=found;pos[a]=np.array(to);lines=new;count.append(a)
        # two lines between the same two nodes that lie together become one
        for x in [x for x in lines if a in(x[0],x[1]) and x[3]=='r']:
            for y in lines:
                if x is not y and {x[0],x[1]}=={y[0],y[1]} and length(x[2])>=length(y[2]):
                    if c.nearest(c.xyz(c.dense([tuple(q) for q in x[2]])[0]),c.xyz(c.dense([tuple(q) for q in y[2]])[0]),99.).max()<25:lines=[z for z in lines if z is not x];break
    if turn<3:   # lines side by side can make new crossroads near each other
        n=len(lines);pos,lines=together(pos,lines,homes,fixed);pos,lines,more=merge(pos,lines,homes,fixed,turn+1);return pos,lines,[k for k in dict.fromkeys(count+more) if any(k in(l[0],l[1]) for l in lines)]
    lines=needed(lines)
    # a crossroad with two ways is no crossroad
    while True:
        at=defaultdict(list)
        for l in lines:at[l[0]].append(l);at[l[1]].append(l)
        k=next((k for k,v in at.items() if len(v)==2 and k not in homes and k not in fixed and v[0] is not v[1]),None)
        if k is None:break
        x,y=at[k];p=x[2] if x[1]==k else x[2][::-1];q=y[2] if y[0]==k else y[2][::-1]
        lines=[l for l in lines if l is not x and l is not y]+[[x[0] if x[1]==k else x[1],y[1] if y[0]==k else y[0],p+q[1:],'r']]
    for l in lines:
        if l[3]=='r':l[2]=smooth(l[2])
    return pos,lines,[k for k in dict.fromkeys(count) if any(k in(l[0],l[1]) for l in lines)]

def dry_feet(lines,stops):
    """a line that crosses one wide river too often looks for a way on one bank"""
    A,B,K=ground(stops);S=np.zeros((8,N),bool)
    def way(l,A,B):
        g=np.zeros(N,bool);g[cell(l[-1])]=True;k,_=walk(cell(l[0]),g,A,B,S,K,False,W,N,np.inf);return smooth([l[0]]+[PT[x] for x in k[1:-1]]+[l[-1]])
    banks=B.copy()
    hit=np.zeros((8,N),np.bool_);_fords(SEG,hit,W,NY,G.H,r0);banks[hit]+=6*FORD
    for l in lines:
        if l[3]!='r' or not twice(l[2]):continue
        m=way(l[2],A,banks)
        if twice(m)>=twice(l[2]) or length(m)>1.2*length(l[2]) or wet(m):continue
        q,d=c.dense([tuple(o) for o in m],5.);t=c.xyz(np.concatenate([c.dense([tuple(o) for o in x[2]],5.)[0] for x in lines if x is not l]))
        if c.longest(c.nearest(c.xyz(q),t,99.)<10,d)[0]<50:l[2]=m      # not beside another road
    return lines
@njit(cache=True)
def _reach(a,A,B,R,W,N,limit):
    """the cost from the cell a to each cell, and the way back"""
    far=np.full(N,np.inf);back=np.full(N,-1,np.int64);H=N//W;far[a]=0;todo=[(0.,a)]
    while todo:
        d,k=heapq.heappop(todo)
        if d>far[k]:continue
        if d>limit:break
        y,x=k//W,k%W
        for n in range(8):
            for s in(1,-1):
                i,j=y+s*D0[n],(x+s*D1[n])%W
                if i<0 or i>=H:continue
                m=i*W+j;e=k if s==1 else m;v=d+A[n,e]*(SHARED if R[k]>0 and R[m]>0 else 1.)+B[n,e]
                if v<far[m]:far[m]=v;back[m]=k;heapq.heappush(todo,(v,m))
    return far,back
def busy(pos,lines,homes):
    """the corners of the busiest ways, from a city to the next cities and along the roads with a name: (node, line, line)"""
    import networkx as nx
    g=nx.MultiGraph()
    for i,l in enumerate(lines):g.add_edge(l[0],l[1],i,km=length(l[2]))
    near=cKDTree(c.xyz([pos[k] for k in homes]));hs=list(homes);city=[n for n,p in P.items() if p.get('z') is not None];w=lambda u,v,e:min(x['km'] for x in e.values());at={}
    named=[(a,b) for _,_,*v in NAMES for a,b in zip(v,v[1:])]
    for n in city+[n for v in named for n in v]:
        d,j=near.query(c.xyz([G.at(n)])[0])
        if d<12 and hs[j] in g:at[n]=hs[j]
    out={}
    for a,b in [(a,b) for _,a,b in pairs([n for n in city if n in at],CITIES)]+[v for v in named if set(v)<=set(at)]:
        try:q=nx.dijkstra_path(g,at[a],at[b],w)
        except nx.NetworkXNoPath:continue
        e=[lines[min(g[u][v],key=lambda i:g[u][v][i]['km'])] for u,v in zip(q,q[1:])]
        for k,x,y in zip(q[1:],e,e[1:]):out[k,frozenset((id(x),id(y)))]=k,x,y
    return list(out.values())
def corners(pos,lines,homes):
    """the pairs of cart roads that make a sharp angle: (angle, node, line, line, busy)"""
    at=defaultdict(list);main={(k,frozenset((id(x),id(y)))) for k,x,y in busy(pos,lines,homes)}
    for l in lines:
        for k,p in((l[0],l[2]),(l[1],l[2][::-1])):at[k].append((l,leaves(p)))
    out=[]
    for k,v in at.items():
        for i,(x,u) in enumerate(v):
            for y,w in v[:i]:
                m=(k,frozenset((id(x),id(y)))) in main
                if x is not y and x[3]==y[3]=='r' and (d:=angle(u,w))<(SHARP if len(v)==2 or m else NARROW):out.append((d,k,x,y,m))
    return sorted(out,key=lambda o:(not o[4],o[0]))
def forks(pos,lines,homes,fixed,stops,log=print):
    """Roads without sharp angles. At a place, two roads that leave it with a sharp angle become one road, which forks farther on. A crossroad without a town moves. The land chooses the point: the easiest ways to all ends, and a way that is busy counts two times. Where the land gives no better point, the angle stays"""
    A,B,_=ground(stops);no=set();new=0;R=np.zeros(N,np.int32)     # R: how many roads go over a cell
    def tread(l,by):R[np.unique([cell(q) for q in c.dense([tuple(o) for o in l],8.)[0]])]+=by
    for l in lines:tread(l[2],1)
    big=seats(pos,homes)
    todo=[];turn=0
    while True:
        if not todo:
            todo=[o for o in corners(pos,lines,homes) if (o[1],id(o[2]),id(o[3])) not in no];turn+=1
            if not todo or turn>4:break
        d,k,x,y,m=todo.pop(0);no.add((k,id(x),id(y)));stand={id(l) for l in lines}
        if not {id(x),id(y)}<=stand:continue
        here=[l for l in lines if k in(l[0],l[1])]
        move=k not in homes and k not in fixed and len(here)==3 and all(l[3]=='r' and l[0]!=l[1] for l in here)
        arms=[x,y]+([l for l in here if l is not x and l is not y] if move else [])
        old=[l[2] if l[0]==k else l[2][::-1] for l in arms];ends=[l[1] if l[0]==k else l[0] for l in arms]
        if len(set(ends))<len(ends) or k in ends or k in big:continue
        [tread(q,-1) for q in old];goal=[q[-1] for q in old]+([] if move else [pos[k]]);names=ends+([] if move else [k]);far=[_reach(cell(z),A,B,R,W,N,2.*sum(map(length,old))) for z in goal]
        f=int(((1+m)*(far[0][0]+far[1][0])+far[2][0]).argmin())
        def back(i):
            w=[f]
            while far[i][1][w[-1]]>=0:w.append(int(far[i][1][w[-1]]))
            return [PT[z].copy() for z in w[:-1]]+[np.array(goal[i],float)]
        w=[back(i) for i in range(3)]
        if min(map(len,w))>2:w=[smooth(z) for z in w]
        if min(map(len,w))<3 or min(map(length,w))<STEM or any(wet(z) for z in w) or angle(leaves(w[0]),leaves(w[1]))<max(d+15,60) or sum(map(twice,w))>sum(map(twice,old)):
            # the crossroad of a busy corner that is near a place moves into this place
            i=int(np.argmin(list(map(length,old))));z=[]
            if m and move and ends[i] in homes and length(old[i])<100:
                for j in range(3):
                    if j==i:continue
                    v=[cell(goal[j])]
                    while far[i][1][v[-1]]>=0:v.append(int(far[i][1][v[-1]]))
                    z.append([ends[j],ends[i],smooth([np.array(goal[j],float)]+[PT[u].copy() for u in v[1:-1]]+[np.array(goal[i],float)]),'r'])
            if z and not any(wet(l[2]) for l in z) and sum(twice(l[2]) for l in z)<=sum(map(twice,old)):
                new+=1;lines=[l for l in lines if not any(l is a for a in arms)]+z;[tread(l[2],1) for l in z];continue
            for q in old:tread(q,1)
            continue
        for z in w:tread(z,1)
        new+=1;e=('fork',len(pos));pos[e]=PT[f].copy();lines=[l for l in lines if not any(l is a for a in arms)]+[[e,z,v,'r'] for z,v in zip(names,w)]
    left=corners(pos,lines,homes);log('new forks',new,'| sharp angles that stay',len(left),'of them on busy ways',sum(o[4] for o in left));return pos,lines
def picture(file,box,lines,merged,pos,S=80,legend=True):
    k_=S/40;z=lambda v:round(v*k_)
    x0,x1,y0,y1=box;im=Image.new('RGB',(int((x1-x0)*S),int((y1-y0)*S)))
    for tx in range(-5,14):
        for ty in range(4):
            gx,gy=tx*45-180,90-ty*45
            if gx<x1 and gx+45>x0 and gy>y0 and gy-45<y1:im.paste(Image.open(f'../page/t/3_{tx%8}_{ty}.webp').convert('RGB').resize((round(45*S),round(45*S)),Image.LANCZOS),(int((gx-x0)*S),int((y1-gy)*S)))
    D=ImageDraw.Draw(im);mid=(x0+x1)/2;xy=lambda q:((wrap(q[0]-mid)+mid-x0)*S,(y1-q[1])*S)
    def draw(p,**k):
        p=[xy(q) for q in p];run=[p[0]]
        for a,b in zip(p,p[1:]):
            if abs(a[0]-b[0])>90*S:
                if len(run)>1:D.line(run,joint='curve',**k)
                run=[]
            run.append(b)
        if len(run)>1:D.line(run,joint='curve',**k)
    for r in json.load(open('rivers.json')):
        if len(r[0])>1:q=np.array(r[0],float);draw(np.stack([(q[:,0]+.5)*360/4096-180,90-(q[:,1]+.5)*180/2048],1),fill=(60,130,215),width=z(1+round(1.4*r[1][1])))
    for r in G.roads:
        if r['k']=='r':draw(r['p'],fill=(250,210,40),width=z(4))
    for col,w in(('white',8),(None,4)):
        for l in lines:draw(l[2],fill=col or {'r':(110,40,20),'c':(210,60,170),'w':(20,170,190),'x':(0,200,255)}[l[3]],width=z(w))
    F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
    for k in merged:x,y=xy(pos[k]);D.ellipse([x-z(9),y-z(9),x+z(9),y+z(9)],outline=(255,140,0),width=z(4))
    for n,p in P.items():
        if p['t'] not in c.TOWNS:continue
        x,y=xy(G.at(n));big=p.get('z') is not None;r=z(9 if big else 5);f=(20,20,20) if big else (30,60,170) if p['o'] else (205,40,40)
        D.ellipse([x-r,y-r,x+r,y+r],fill=f,outline='white',width=z(2))
        if (big or p['o']) and 0<x<im.width and 0<y<im.height:D.text((x+z(12),y-z(12)),n,fill='white',stroke_width=z(3),stroke_fill='black',font=F(z(24)))
    y=im.height-z(30)
    for t,col in (('yellow: roads of today',(250,210,40)),('brown: new roads',(190,90,50)),('pink: crevice roads that stay',(210,60,170)),('blue-green: wooden roads',(20,170,190)),('orange ring: merged crossroad',(255,140,0))) if legend else ():
        D.text((z(14),y),t,fill=col,stroke_width=z(3),stroke_fill='black',font=F(z(22)));y-=z(30)
    im.save(file,quality=88)

def side(lines):
    """pairs of lines that lie less than 10 km from each other for 50 km"""
    d=[c.dense([tuple(o) for o in l[2]],5.) for l in lines];u=[c.xyz(q) for q,_ in d];t=[cKDTree(x) for x in u];mid=cKDTree(np.array([x.mean(0) for x in u]));r=[np.linalg.norm(x-x.mean(0),axis=1).max() for x in u];out=[]
    for i in range(len(u)):
        for j in mid.query_ball_point(u[i].mean(0),r[i]+max(r)):
            if j<i and np.linalg.norm(u[i].mean(0)-u[j].mean(0))<r[i]+r[j]:
                l,a,b=c.longest(c.nearest(u[i],t[j],99.)<10,d[i][1])
                if l>50:out.append((round(l),tuple(np.round(d[i][0][len(d[i][0])//2],1).tolist())))
    return out
def report(net,lines,merged,homes):
    deg=defaultdict(int)
    for l in lines:deg[l[0]]+=1;deg[l[1]]+=1
    d=[v for k,v in deg.items() if v>2];new=[l for l in lines if l[3]=='r'];q=np.concatenate([c.dense([tuple(x) for x in l[2]])[0] for l in lines]);t=cKDTree(c.xyz(q))
    print('km of new road',round(sum(length(l[2]) for l in new)),'lines',len(new),'| crossroads merged',len(merged),'| ways at a crossroad (3, 4, 5 ...)',np.bincount(d)[3:],'| in a lake',[l[:2] for l in new if wet(l[2])])
    print('lines that cross one wide river two times',sum(twice(l[2])>0 for l in new))
    print('lines side by side',side(new))
    print('no road:',[n for n in net.stops if t.query(c.xyz([G.at(n)])[0])[0]>12])
    for k in('order','crevices','shore','alone'):print(k,[x[:2] for x in net.legs if x[2]==k])

# the names that Nico put back (2026-12-29): name, order that guards it, the places on it. Two names can use one road for a part
NAMES=[("Rancasson","Ambrast","Donselva","Luscet"),("Rancasson","","Donselva","Foscar"),("Nova Shon","Tessalorn","Montrem","Benarve"),("Nova Shon","","Montrem","Foscar"),
 ("Secorshon","Belisond","Torlamp","Salpian","Benarve"),("Secorshon","","Torlamp","Foscar"),("Secorshon","","Foscar","Selmarc"),("Ladrashon","Luctarond","Salpian","Falsariva"),
 ("Pashon Shon","Luctarond","Falsariva","Campouvre"),("Pashon Shon","","Falsariva","Foscar"),("Sarshon","Galbrond","Dobeve","Campouvre"),("Sarshon","","Dobeve","Foscar"),
 ("Ducashon","Severast","Trepass","Catrovie"),("Ducashon","Severast","Nocant","Catrovie"),("Ducashon","","Trepass","Valmor"),("Ducashon","","Nocant","Valmor"),("Ducashon","","Valmor","Ferrun","Tendelo"),
 ("Vasolson","Quintavorn","Passavent","Catrovie"),("Vasolson","","Passavent","Valmor","Ferrun","Bonripos","Narmay"),("Vasolson","","Narmay","Ovarim"),("Salcassen","Nagarast","Soffisal","Catrovie"),
 ("Orshon","Luctarond","Vannot","Colsass","Lacaten"),("Orshon","","Lacaten","Coflens"),("Orshon","","Coflens","Narmay"),("Zengalz","Tessalorn","Bandur","Dendiqui","Casmi"),("Zengalz","Tessalorn","Dendiqui","Mondorm"),
 ("Brascalon","Galbrond","Picendre","Zafred","Zommar"),("Brascalon","","Caldrun","Coflens","Picendre"),
 ("Grancausse","","Benarve","Vauquet","Solvano"),("Cornacau","","Benarve","Campouvre","Catrovie"),("Nevegal","","Solvano","Borsera","Basboca","Cantermon","Cadorle"),("Mandrason","","Cadorle","Bevvig","Girest","Bandur"),
 ("Farnalzon","","Bandur","Galzot","Zommar","Vannot"),("Bianzon","","Gadolz","Ruvalda","Zommar"),("Ogalson","","Girest","Mezzau","Ruvalda"),("Ogalson","","Mezzau","Galzot")]
STONE=("Foscar","Coflens","Narmay","Bandur","Girest","Bevvig");NEAR_CITY=60;SARN=(-38.45,9.0)
CROSS="the crossroad"
# two crossroads of the pass over the volcanoes that become towns: place, the crossroad, its new spot at the water
DENDIQUI=dict(n='Dendiqui',t='town',k='Town before the pass',o='',x=70.27,y=33.93,h=504,l=["Inns and carrying","Zengalz parts here: one arm goes over the volcanoes to the west, and one goes north to Mondorm. Caravans wait here until the pass has no ash and no snow.","People keep inns, carry loads over the pass, fish in the small lake and farm."],w=0)
CASMI=dict(x=60.53,y=30.83,h=909,l=["Inns and farming","The pass over the volcanoes comes down to a river here, and the road parts to the north-west and to the south-west.","People farm beside the river and keep inns. Caravans from the east rest here after the pass."])
JOINTS=[("Dendiqui",DENDIQUI,(70.58,33.66)),("Casmi",CASMI,(60.56,30.67))]
def joints(lines,stops):
    """moves the end of each line at such a crossroad to the town, and bends its last 80 km"""
    for n,p,q in JOINTS:
        P.setdefault(n,{}).update(p);stops+=[n]*(n not in stops);to=np.array([p['x'],p['y']]);k=0
        for i,(a,b,l,kind) in enumerate(lines):
            l=np.array(l,float)
            for flip in(1,-1):
                m=l[::flip].copy()
                if c.km_straight(m[0],q)<3:
                    t=np.r_[0,np.cumsum(kmv(m[:-1],m[1:]))];m+=np.clip(1-t/80,0,1)[:,None]*(to-m[0]);l=m[::flip];k+=1
            lines[i]=(a,b,[tuple(map(float,o)) for o in l],kind)
        print(n,'has',k,'roads')

# Nico (2026-12-29): Praersi goes away, the road from Casmi goes straight to Biancogu, and Tessalorn has a stronghold at the top of the second pass
TEFERM=dict(n='Teferm',t='fort',k='Stronghold of Tessalorn at the pass',o='Tessalorn',x=64.38,y=30.37,h=2596,l=["Guarding and repair","It stands at the top of the pass, between Dendiqui and Casmi. After the great earthquake 120 years ago, the knights built it to clear the road from the middle.","The knights guard Zengalz and clear away rocks, ash and snow. Caravans sleep here. All grain comes up by cart."],m=400,i="09-the-knight-orders-and-the-roads/tessalorn-symbol.svg")
INN=[1126,635,0]                         # where the road from Casmi crosses the small path from Mondorm to Larsolco. An inn and no village: this is 130 km inside the great forest
def wishes(lines,stops):
    P['Teferm']=TEFERM;P.pop('Praersi');stops.remove('Praersi');end=lambda q,n:c.km_straight(q,n)<5
    lines[:]=[l for l in lines if not any(end(q,(48.6,37.7)) for q in(l[2][0],l[2][-1]))]
    for i,(a,b,l,k) in enumerate(lines):
        if end(l[0],(51.94,33.49)) and end(l[-1],(58.8,31.7)):
            to=G.at('Biancogu');m=[tuple(map(float,q)) for q in l[::-1] if q[0]>55.9];p,q=m[-1],to
            node=next(x[j] for x in lines for j,o in((0,0),(1,-1)) if end(x[2][o],to))
            lines[i]=(b,node,smooth(m+[(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t) for t in np.linspace(0,1,10)[1:]]),k);return
    raise SystemExit('no road from Casmi')

class Lines:
    """the finished lines as a net: nodes are towns and crossroads"""
    def __init__(self,pos,lines,stops):
        import networkx as nx
        self.nx=nx;self.g=nx.MultiGraph();r=lambda q:(round(float(wrap(q[0])),2),round(float(q[1]),2));self.at={}
        for n in stops:self.at[n]=r(G.at(n))
        near=cKDTree(c.xyz([G.at(n) for n in stops]));self.town={}
        for i,(a,b,l,kind) in enumerate(lines):
            p=[]
            for q in map(r,l):
                if not p or q!=p[-1]:p.append(q)
            for k,q in((a,l[0]),(b,l[-1])):
                d,j=near.query(c.xyz([q])[0])
                if d<12 and k not in self.town and stops[j] not in self.town.values():self.town[k]=stops[j]
            self.g.add_edge(a,b,i,km=max(1,length([np.array(q) for q in p])),p=p,kind=kind)
        self.node={n:k for k,n in self.town.items()}
        for a,b,i,d in self.g.edges(keys=True,data=True):     # a line starts and ends exactly in its town, and lines that meet have the same point there
            d['from']=lines[i][0]
    def way(self,a,b):
        """the edges of the shortest way, each with its direction"""
        w=lambda u,v,e:min(x['km'] for x in e.values());p=self.nx.dijkstra_path(self.g,a,b,w);return [(u,v,min(self.g[u][v],key=lambda i:self.g[u][v][i]['km'])) for u,v in zip(p,p[1:])]
    def line(self,u,v,i):
        d=self.g[u][v][i];return d['p'] if d['from']==u else d['p'][::-1]
def road(net,edges,n='',o='',d=None,also=()):
    """one road of data.js from edges that follow each other. Its stops are the places on it"""
    p=list(net.line(*edges[0]));marks=[(0,edges[0][0])]
    for e in edges[1:]:marks.append((len(p)-1,e[0]));p+=net.line(*e)[1:]
    marks.append((len(p)-1,edges[-1][1]));name=lambda k:net.town.get(k,CROSS)
    stop=[(i,name(k)) for j,(i,k) in enumerate(marks) if j in(0,len(marks)-1) or k in net.town or k in also]
    for m,q in P.items():      # an outpost or a guard post is no town, but travellers sleep there
        if (q['t']=='post' or m in GUARDS or m=='Teferm') and m not in [x for _,x in stop]:
            t=kmv(np.array(p),np.array(G.at(m))[None])
            if t.min()<4:stop.append((int(t.argmin()),m))
    stop.sort();return finish(p,stop,n,o,d)
def finish(p,stop,n,o,d,k='r'):
    t=np.r_[0,np.cumsum(kmv(np.array(p[:-1]),np.array(p[1:])))]
    s=[float(max(10,round((t[j]-t[i])/10)*10)) for (i,_),(j,_) in zip(stop,stop[1:])]
    r=dict(n=n,o=o,k=k,km=sum(s),a=stop[0][1],b=stop[-1][1],v=[x for _,x in stop[1:-1]],s=s,p=[list(map(float,q)) for q in p])
    if d:r['d']=d
    return r
def straight_on(net,free):
    """the lines without a name as roads from town to town. At a crossroad, a road goes straight on"""
    ends=defaultdict(list)
    for e in free:
        u,v,i=e
        for k in(u,v):ends[k].append(e)
    def out(k,e):l=net.line(*(e if e[0]==k else(e[1],e[0],e[2])));q=l[min(len(l)-1,4)];return np.array([wrap(q[0]-l[0][0])*math.cos(math.radians(l[0][1])),q[1]-l[0][1]])
    go={}
    for k,v in ends.items():
        if k in net.town:continue
        turn=[]
        for x in range(len(v)):
            for y in range(x):
                if v[x] is v[y]:continue
                a,b=out(k,v[x]),out(k,v[y]);turn.append((float(a@b/np.hypot(*a)/np.hypot(*b)),x,y))
        used=set()
        for cos,x,y in sorted(turn):
            if cos<-.5 and not {x,y}&used:used|={x,y};go[k,v[x]]=v[y];go[k,v[y]]=v[x]
    seen=set();out_=[]
    def follow(k,e):
        w=[]
        while True:
            u,v,i=e;to=v if u==k else u;w.append((k,to,i));seen.add(e);n=go.get((to,e))
            if n is None or n in seen:return w
            k,e=to,n
    for e in free:
        if e in seen:continue
        for k in e[:2]:
            if (k,e) not in go:out_.append(follow(k,e));break
    for e in free:
        if e not in seen:out_.append(follow(e[0],e))
    return out_
def meetings(net,roads):
    """roads.mjs finds the crossroad of two roads by itself, but not when they also have a town in common. Gives these crossroads: number of the road that must name it -> nodes"""
    nodes=[[e[0] for e in r]+[r[-1][1]] for r in roads];by=defaultdict(list);out=defaultdict(set)
    for i,ns in enumerate(nodes):
        for k in dict.fromkeys(ns):by[k].append(i)
    towns=[{k for k in ns if k in net.town} for ns in nodes]
    for k,v in by.items():
        if k in net.town or len(v)<2 or any(k in(nodes[i][0],nodes[i][-1]) for i in v):continue
        known={i for i in v for j in v if i!=j and not towns[i]&towns[j] and k in[[x for x in nodes[i] if x in nodes[j]][m] for m in(0,-1)]}
        if len(known)<len(v):out[max(v,key=lambda i:(i,))].add(k)
    return out
def wet_point(line,near,low=0,high=None):
    """the point of the line that is nearest to a place and has water"""
    q=c.dense([tuple(o) for o in line],2.)[0];u=c.xyz(q);d=np.linalg.norm(u-c.xyz([near])[0],axis=1);w=c.nearest(u,G.water,99.);h=np.where(w<12)[0]
    return q[h[d[h].argmin()]],float(d[h].min()),float(w[h[d[h].argmin()]])
def write(result,names=NAMES,file='../page/data.js'):
    import pickle,re
    pos,lines,homes,merged,legs,stops=result;wishes(lines,stops);joints(lines,stops);net=Lines(pos,lines,stops);data=open('../page/data.js').read();get=lambda n:json.loads(re.search('const %s=(.*?);\n'%n,data,re.S)[1])
    OLD,VIL,PL=get('ROADS'),get('VILLAGES'),get('PLACES');lines_of={}
    text={r['n']:r['d'] for r in OLD if r.get('d') and r['n']}
    # the guard posts go with their road to the nearest point that has water
    for g,(a,b) in {'Ameza':('Picendre','Zafred'),'Buegiaro':('Colsass','Lacaten')}.items():
        way=[q for e in net.way(net.node[a],net.node[b]) for q in net.line(*e)];q,d,w=wet_point(way,G.at(g));i=int(kmv(np.array(way),np.array(q)[None]).argmin());q=way[i]
        for p in PL:
            if p['n']==g:p['x'],p['y']=float(q[0]),float(q[1])
        P[g]['x'],P[g]['y']=float(q[0]),float(q[1]);print(g,'moves',round(d),'km to',q,'water at',round(w),'km')
    R=[];used=set();ways_=[]
    for n,o,*via in names:
        edges=[]
        for a,b in zip(via,via[1:]):
            for e in net.way(net.node[a],net.node[b]):
                if edges and edges[-1][2]==e[2]:edges.pop()     # a place at the end of a short side road: the road with the name goes past it
                else:edges.append(e)
        used|={i for *_,i in edges}
        if n=='Ladrashon':      # it has the first part in common with Secorshon, and its line is only its own part
            own=next(r for r in OLD if r['n']==n)['p'][0];near=lambda e:min(float(c.km_straight(own,q)) for q in(net.line(*e)[0],))
            j=int(np.argmin([near(e) for e in edges]));r=road(net,edges[j:],n,o,text.get(n));first=sum(net.g[u][v][i]['km'] for u,v,i in edges[:j]);first=float(round(first/10)*10)
            r.update(a=via[0],v=['the fork']+r['v'],s=[first]+r['s'],km=first+r['km']);R.append(r);continue
        ways_.append((edges,n,o,text.get(n) if o else None))
    free=[(u,v,i) for u,v,i,d in net.g.edges(keys=True,data=True) if d['kind']!='w' and i not in used]
    plain=[(e,'','',None) for e in straight_on(net,free)];ways_+=plain;also=meetings(net,[w[0] for w in ways_]);made=[road(net,*w,also=also.get(i,())) for i,w in enumerate(ways_)]
    R=made[:len(ways_)-len(plain)]+R;plain=made[len(ways_)-len(plain):];plain.sort(key=lambda r:(r['a']==CROSS,r['a'],r['b']));R+=plain
    stay=[r for r in OLD if r['k']!='r']
    cart=np.array([q for r in R for q in r['p']])
    for r in stay:             # a path that ended on a cart road ends on the new one
        if r['b']==CROSS:
            q=np.array(r['p']);t=cKDTree(c.xyz(cart));d=t.query(c.xyz(q))[0];i=next((i for i in range(len(q)//2,len(q)) if d[i]<8),len(q)-1);j=int(t.query(c.xyz(q[i:i+1]))[1][0]);end=[float(x) for x in cart[j]]
            r['p']=r['p'][:i]+[end];l=length([np.array(x) for x in r['p']]);print('path',r['a'],'ends at',end,'was',r['km'],'km, the last step is',round(float(d[i])),'km');r['km']=float(round(l/10)*10);r['s']=[r['km']]
    # the path from Mondorm ends at Larsolco, because the cart road goes on beside it to Vetroner. From there, the path goes on to Picendre
    m=next(r for r in stay if r['a']=='Mondorm');stay.remove(m);q=m['p'];i=next(i for i,o in enumerate(q) if o[1]<28);j=int(kmv(np.array(q),np.array(G.at('Vetroner'))[None]).argmin())
    for a,b,p in(('Mondorm','Larsolco',q[:i]+[[float(x) for x in G.at('Larsolco')]]),('Vetroner','Picendre',q[j:])):
        stay.append(dict(m,a=a,b=b,v=[],s=[(l:=float(round(length([np.array(x) for x in p])/10)*10))],km=l,p=p));print('path',a,b,l)
    # the bridges
    for p in PL:
        if p['n'] in('Basboca','Poroto'):p.update(BASBOCA if p['n']=='Basboca' else POROTO)
    PL=[p for p in PL if p['n']!='Praersi']+[MARESTO,DENDIQUI,TEFERM];next(p for p in PL if p['n']=='Casmi').update(CASMI)
    VIL=[v for v in VIL if v[2] not in(12,17) and v not in([-3161,-64,1],[-3262,64,1])]+[INN];roads=[r['p'] for r in R]
    for city in STONE:
        best=None
        for p in roads:
            for i,n in over(np.array(p),SEG):
                x=cross_point(p,i,n);d=float(c.km_straight(x,G.at(city)))
                if d<NEAR_CITY and (best is None or d<best[0]):best=(d,x)
        print('stone bridge',city,best and (round(best[0]),'km away',[round(z,2) for z in best[1]]) or 'NO ROAD CROSSES A LARGE RIVER NEAR IT')
        if best:VIL.append([round(best[1][0]*20),round(best[1][1]*20),12])
    best=min((float(c.km_straight(cross_point(p,i,n),SARN)),cross_point(p,i,n)) for p in roads for i,n in over(np.array(p),SEG));print('nearest crossing to the wooden bridge',best)
    if best[0]<NEAR_CITY:VIL.append([round(best[1][0]*20),round(best[1][1]*20),17])
    for k,v in dict(PLACES=PL,ROADS=R+stay,VILLAGES=VIL).items():
        data,n=re.subn('const %s=.*?;\n'%k,lambda m:'const %s='%k+json.dumps(v,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
    open(file,'w').write(data);print('roads',len(R),'named',len(names),'| from town to town',sum(r['a']!=CROSS and r['b']!=CROSS for r in plain),'| km',round(sum(r['km'] for r in plain)));return R
def cross_point(p,i,n):
    a,b=np.array(p[i]),np.array(p[i+1]);b=a+[wrap(b[0]-a[0]),b[1]-a[1]]
    for _,x,y,z,w in SEG[SEG[:,0]==n]:
        o=wrap(x-a[0])+a[0]-x;C,D=np.array([x+o,y]),np.array([z+o,w]);u,v=b-a,D-C;den=u[0]*v[1]-u[1]*v[0]
        if den:
            t=((C-a)[0]*v[1]-(C-a)[1]*v[0])/den;s=((C-a)[0]*u[1]-(C-a)[1]*u[0])/den
            if 0<=t<=1 and 0<=s<=1:q=a+u*t;return float(wrap(q[0])),float(q[1])
    return tuple(p[i])

if __name__=='__main__' and sys.argv[1:2]==['build']:   # the whole globe: python3 v42.py build lines.pickle
    import pickle
    net=build(lambda q:True);pickle.dump((*chains(net),net.legs,net.stops),open(sys.argv[2],'wb'))
elif __name__=='__main__' and sys.argv[1:2]==['merge']:   # python3 v42.py merge raw.pickle lines.pickle
    import pickle,types
    pos,lines,homes,fixed,legs,stops=pickle.load(open(sys.argv[2],'rb'));pos,lines,merged=merge(pos,lines,homes,fixed);
    for _ in range(2):pos,lines=forks(pos,lines,homes,fixed,stops);pos,lines,more=merge(pos,lines,homes,fixed);merged+=more
    lines=dry_feet(lines,stops);report(types.SimpleNamespace(legs=legs,stops=stops),lines,merged,homes)
    pickle.dump((pos,lines,homes,merged,legs,stops),open(sys.argv[3],'wb'))
elif __name__=='__main__' and sys.argv[1:2]==['picture']:   # python3 v42.py picture lines.pickle picture.jpg west east south north
    import pickle
    pos,lines,homes,merged,_,_=pickle.load(open(sys.argv[2],'rb'));picture(sys.argv[3],tuple(map(float,sys.argv[4:8])),lines,merged,pos)
elif __name__=='__main__' and sys.argv[1:2]==['write']:     # python3 v42.py write lines.pickle
    import pickle
    write(pickle.load(open(sys.argv[2],'rb')),file=sys.argv[3] if len(sys.argv)>3 else '../page/data.js')
elif __name__=='__main__' and len(sys.argv)>5:
    box=tuple(map(float,sys.argv[2:6]));net=build(lambda q:box[0]<q[0]<box[1] and box[2]<q[1]<box[3])
    pos,lines,homes,fixed=chains(net);pos,lines,merged=merge(pos,lines,homes,fixed);report(net,lines,merged,homes);picture(sys.argv[1],box,lines,merged,pos)
