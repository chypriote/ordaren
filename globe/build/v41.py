# Version 41: all cart roads again, from the towns of today (2026-12-29).
# A test of one region writes only a picture: python3 v41.py picture.jpg west east south north
# README.md says what makes a road. The numbers at the top are the ones that Nico accepted.
import heapq,json,math,sys
from collections import defaultdict
import numpy as np
from numba import njit
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c
RIVER,TOWN,SHARED,FORD=.55,.55,.6,30     # a river, a town and a road that stands make a step easier; a wide river costs as much as 30 km of plain
WATCH=1.4                                # a new road must save this much on the roads that stand
CITIES,TOWNS,ORDER=1900,600,1500         # km in a straight line between two cities, two towns, and two places of one order
ONTHEWAY,SHORT,BESIDE,SHORE=1.15,50,30,60   # detour by a place on the way; km between two crossroads that become one; km from a crossroad to a town that takes it; km from a town to a wooden road
WALL=2000
GUARDS=('Ameza','Buegiaro')              # guard posts follow the road and do not pull it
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
r0,r1=int((90-56)*G.H/180),int((90+56)*G.H/180);NY=r1-r0;N=NY*W
PT=np.stack([(np.tile(np.arange(W),NY)+.5)*360/W-180,90-(np.repeat(np.arange(r0,r1),W)+.5)*180/G.H],1);U=c.xyz(PT)
cell=lambda q:(int((90-q[1])*G.H/180)-r0)*W+int((q[0]+180)*W/360)%W
wrap=lambda d:(d+540)%360-180
kmv=lambda a,b:c.DEG*np.hypot(wrap(a[...,0]-b[...,0])*np.cos(np.radians((a[...,1]+b[...,1])/2)),a[...,1]-b[...,1])

def ground(stops):
    """the cost of each step between two cells: A counts less on a road that stands, B is height, rivers and lakes; K is km"""
    land=G.land[r0:r1].ravel();h=G.h[r0:r1].ravel();hard=c.HARD.copy();hard[c.WATER]=WALL/10
    cost=hard[land]
    for r in G.roads:   # the stones of the first watch are still there
        if r['n'] in('Orshon','Brascalon'):
            q=c.dense(r['p'])[0];q=q[G.ground(q)==c.LAND['lava']]
            for k in map(cell,q):cost[k]=1
    f=land==c.LAND['great forest'];x=np.where(f)[0];cost[x]*=np.interp(c.nearest(U[x],U[~f],200.),[0,100],[1,3])
    near=lambda q:np.minimum(cKDTree(q).query(U,distance_upper_bound=60.,workers=-1)[0],60.)
    cost=cost*np.interp(near(c.xyz([G.at(n) for n in stops])),[15,45],[TOWN,1])*np.interp(near(G.rivers),[12,40],[RIVER,1])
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
    for i in range(len(p)-1):
        ax,ay=p[i];bx,by=ax+(p[i+1,0]-ax+540)%360-180,p[i+1,1]
        for t in range(len(seg)):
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
            if len(part)>3:out.append((r,r['p'][part[0]:part[-1]+1]))
    return out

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

def build(inside,log=print):
    stops=[n for n,p in P.items() if p['t'] in c.TOWNS and n not in GUARDS and inside(G.at(n))]
    city=[n for n in stops if P[n].get('z') is not None];great={n for n in city if P[n]['z']==0};net=Net(stops);log('stops',len(stops),'cities',len(city),'great',len(great))
    # 1. the roads that stay
    for r in G.roads:
        if r['k']=='w':net.lay(steps(r['p']),'w',r['p'])
    wood=np.unique([x for r in G.roads if r['k']=='w' for x in steps(r['p'])]);kept=crevice_parts()
    for _,p in kept:net.lay(steps(p),'c',p)
    for n in stops:
        if c.nearest(c.xyz([G.at(n)]),U[wood],900.)[0]<SHORE:
            k,v=net.way(cell(G.at(n)),wood)
            if len(k)>1 and v<1000:net.lay(k);net.legs.append((n,'the wooden road','shore'))
    homes=[cell(G.at(n)) for n in stops]
    ends=defaultdict(int)
    for _,p in kept:
        for q in(p[0],p[-1]):ends[cell(q)]+=1
    for e in ends:   # a crevice road goes on to the easiest town
        if not inside(PT[e]):continue
        k,_=net.way(e,homes);
        if len(k)>1:net.lay(k);net.legs.append((next(n for n in stops if cell(G.at(n))==k[-1]),'the crevices %.1f %.1f'%tuple(PT[e]),'crevices'))
    # 2. the places of one order. 3. the cities. 4. the towns
    order=[n for n in stops if P[n]['o']]
    for _,a,b in sorted((c.km_straight(G.at(a),G.at(b)),a,b) for i,a in enumerate(order) for b in order[i+1:] if P[a]['o']==P[b]['o']):
        if c.km_straight(G.at(a),G.at(b))<ORDER:net.join(a,b,'order')
    todo=sorted(pairs(city,CITIES),key=lambda x:(-(x[1] in great)-(x[2] in great),x[0]))
    log('city pairs',len(todo),'new roads',sum(net.join(a,b,'city') for _,a,b in todo))
    todo=pairs(stops,TOWNS);log('town pairs',len(todo),'new roads',sum(net.join(a,b,'town') for _,a,b in todo))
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

length=lambda l:float(kmv(np.array(l[:-1]),np.array(l[1:])).sum())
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
def merge(pos,lines,homes,fixed):
    count=[];no=set();lines=[list(l) for l in lines]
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
            if d<(SHORT if deg[b]>2 else BESIDE) and (best is None or d<best[0]):best=(d,n)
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
            if ok and (found is None or extra<found[0]):found=extra,to,new
        if not found:no|={(a,b),(b,a)};continue
        _,to,new=found;pos[a]=np.array(to);lines=new;count.append(a)
        # two lines between the same two nodes that lie together become one
        for x in [x for x in lines if a in(x[0],x[1]) and x[3]=='r']:
            for y in lines:
                if x is not y and {x[0],x[1]}=={y[0],y[1]} and length(x[2])>=length(y[2]):
                    if c.nearest(c.xyz(c.dense([tuple(q) for q in x[2]])[0]),c.xyz(c.dense([tuple(q) for q in y[2]])[0]),99.).max()<25:lines=[z for z in lines if z is not x];break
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

def picture(file,box,lines,merged,pos,S=80):
    k_=S/40;z=lambda v:round(v*k_)
    x0,x1,y0,y1=box;im=Image.new('RGB',(int((x1-x0)*S),int((y1-y0)*S)))
    for tx in range(-1,9):
        for ty in range(4):
            gx,gy=tx*45-180,90-ty*45
            if gx<x1 and gx+45>x0 and gy>y0 and gy-45<y1:im.paste(Image.open(f'../page/t/3_{tx%8}_{ty}.webp').convert('RGB').resize((45*S,45*S),Image.LANCZOS),(int((gx-x0)*S),int((y1-gy)*S)))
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
        for l in lines:draw(l[2],fill=col or {'r':(110,40,20),'c':(210,60,170),'w':(20,170,190)}[l[3]],width=z(w))
    F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
    for k in merged:x,y=xy(pos[k]);D.ellipse([x-z(9),y-z(9),x+z(9),y+z(9)],outline=(255,140,0),width=z(4))
    for n,p in P.items():
        if p['t'] not in c.TOWNS:continue
        x,y=xy(G.at(n));big=p.get('z') is not None;r=z(9 if big else 5);f=(20,20,20) if big else (30,60,170) if p['o'] else (205,40,40)
        D.ellipse([x-r,y-r,x+r,y+r],fill=f,outline='white',width=z(2))
        if (big or p['o']) and 0<x<im.width and 0<y<im.height:D.text((x+z(12),y-z(12)),n,fill='white',stroke_width=z(3),stroke_fill='black',font=F(z(24)))
    y=im.height-z(30)
    for t,col in (('yellow: roads of today',(250,210,40)),('brown: new roads',(190,90,50)),('pink: crevice roads that stay',(210,60,170)),('blue-green: wooden roads',(20,170,190)),('orange ring: merged crossroad',(255,140,0))):
        D.text((z(14),y),t,fill=col,stroke_width=z(3),stroke_fill='black',font=F(z(22)));y-=z(30)
    im.save(file,quality=88)

def report(net,lines,merged,homes):
    deg=defaultdict(int)
    for l in lines:deg[l[0]]+=1;deg[l[1]]+=1
    d=[v for k,v in deg.items() if v>2];new=[l for l in lines if l[3]=='r'];q=np.concatenate([c.dense([tuple(x) for x in l[2]])[0] for l in lines]);t=cKDTree(c.xyz(q))
    print('km of new road',round(sum(length(l[2]) for l in new)),'lines',len(new),'| crossroads merged',len(merged),'| ways at a crossroad (3, 4, 5 ...)',np.bincount(d)[3:],'| in a lake',[l[:2] for l in new if wet(l[2])])
    print('lines that cross one wide river two times',sum(twice(l[2])>0 for l in new))
    print('no road:',[n for n in net.stops if t.query(c.xyz([G.at(n)])[0])[0]>12])
    for k in('order','crevices','shore'):print(k,[x[:2] for x in net.legs if x[2]==k])

if __name__=='__main__' and len(sys.argv)>5:
    box=tuple(map(float,sys.argv[2:6]));net=build(lambda q:box[0]<q[0]<box[1] and box[2]<q[1]<box[3])
    pos,lines,homes,fixed=chains(net);pos,lines,merged=merge(pos,lines,homes,fixed);report(net,lines,merged,homes);picture(sys.argv[1],box,lines,merged,pos)
