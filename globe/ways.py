"""The lines of roads and footpaths. Land.road gives a new road, Land.footpath the path of a village.

A search over the whole globe on the fine heights (2.4 km) of heights.py takes too long. So a road takes two steps:
Land.rough chooses where it goes, on the cells of height.png, and Land.way then finds the valleys near that line."""
import heapq,math
import numpy as np
from numba import njit
from PIL import Image
from scipy.ndimage import binary_dilation,binary_opening
from scipy.spatial import cKDTree
import check as c,heights

REACH,PULL=40,.5                          # km that a road may move, and how much harder a step is at this distance
WATER,TOWN=.6,.85                         # water beside a road and a town on the way make a step easier. For water it is less than in v42.py, or the road follows each small bend
EDGE,DEEP=1.15,3                          # a step in the great forest, at its edge and 100 km inside
FORD,BROOK=30,4                           # km of plain that the way over the widest rivers and over the smallest ones costs. Between them, the cost grows with the width
NARROW,BROAD,FERRY=.8,2.4,.35             # the widths in rivers.json where this begins and ends, and the share of the cost beside a town or a crossroad, where people keep a ferry or a ford
BANK,WETLAND=1.5,1.8                      # km from a river where the ground is wet, and how much harder it is there
BESIDE,CROWD=10,2.5                       # km from another road, and how much harder a step is there. Two roads side by side make no sense
WALL,WET,CLIMB=2000,30,12                 # a step in water, a step in water where the road of today already lies in it, and m of height that cost as much as 1 km
# The rough line of a new road. These numbers choose the 13 lines that Nico chose from pictures (2026-12-29)
RIVERSIDE,LAKE,CREVICE=.45,200,6          # water beside a road makes a step easier; a step in water; how much harder a step in the crevices is
ALONG,WIDE=WALL/8,30                      # the cost for each tenth of a step that goes through water, and km of plain that a wide river costs
# A walker on a footpath. A river is a real bar, and cheap only where a cart road crosses it
FOOT=dict(brook=20,ford=60,ferry=.3,bank=5,wet=.75,pull=0,beside=3,crowd=1.6,ends=4)
CART=dict(brook=BROOK,ford=FORD,ferry=FERRY,bank=BANK,wet=WETLAND,pull=PULL,beside=BESIDE,crowd=CROWD,ends=25)
DAY,FAR=30,90                              # km: a village this near a town paths to the town; the farthest goal of a footpath
NEARBY,BRIDGE,ARRIVE=.75,2.5,1.8            # on foot: the river pull reaches 3 to 12 km and gives this cost; km from a cart road that is its bridge; km at which a goal is reached
W,H,DEG=heights.W,heights.H,heights.DEG
DIRS=np.array([(i,j) for i in range(-2,3) for j in range(-2,3) if math.gcd(i,j)==1])
wrap=lambda d:(d+540)%360-180
kmv=lambda a,b:DEG*np.hypot(wrap(a[...,0]-b[...,0])*np.cos(np.radians((a[...,1]+b[...,1])/2)),a[...,1]-b[...,1])
length=lambda l:float(kmv(np.array(l[:-1],float),np.array(l[1:],float)).sum())

@njit(cache=True)
def meet(ax,ay,bx,by,cx,cy,dx,dy):
    s=lambda px,py,qx,qy,zx,zy:(qx-px)*(zy-py)-(qy-py)*(zx-px)
    return s(ax,ay,bx,by,cx,cy)*s(ax,ay,bx,by,dx,dy)<=0 and s(cx,cy,dx,dy,ax,ay)*s(cx,cy,dx,dy,bx,by)<=0
@njit(cache=True)
def fords(seg,NY,NX,D):
    """what each step costs for the rivers that it crosses. seg is in cells of the window"""
    out=np.zeros((NY,NX,len(D)),np.float32)
    for t in range(len(seg)):
        ax,ay,bx,by,v=seg[t]
        for y in range(max(0,int(min(ay,by))-3),min(NY-1,int(max(ay,by))+3)+1):
            for x in range(max(0,int(min(ax,bx))-3),min(NX-1,int(max(ax,bx))+3)+1):
                for n in range(len(D)):
                    if meet(x,y,x+D[n,1],y+D[n,0],ax,ay,bx,by):out[y,x,n]=max(out[y,x,n],v)
    return out
@njit(cache=True)
def walk(a,goal,cost,h,ford,flat,D,km,climb):
    NY,NX=cost.shape;N=NY*NX;far=np.full(N,np.inf);back=np.full(N,-1,np.int64);done=np.zeros(N,np.bool_);far[a]=0;todo=[(0.,a)]
    while todo:
        d,k=heapq.heappop(todo)
        if done[k]:continue
        done[k]=True
        if goal[k]:break
        y,x=k//NX,k%NX
        for n in range(len(D)):
            i,j=y+D[n,0],x+D[n,1]
            if i<0 or i>=NY or j<0 or j>=NX or cost[i,j]>=1e6:continue
            # a long step passes between two cells. It may not go over the corner of a lake
            if abs(D[n,0])==2:over=max(cost[y+D[n,0]//2,x],cost[y+D[n,0]//2,j])
            elif abs(D[n,1])==2:over=max(cost[y,x+D[n,1]//2],cost[i,x+D[n,1]//2])
            else:over=0.
            if over>=1e6 or over<WALL:over=0.
            m=i*NX+j;v=d+km*math.hypot(D[n,0],D[n,1]*flat[y])*(cost[y,x]+cost[i,j])/2+abs(h[y,x]-h[i,j])/climb+ford[y,x,n]+km*over
            if v<far[m]:far[m]=v;back[m]=k;heapq.heappush(todo,(v,m))
    if not goal[k]:return np.array([a]),np.inf
    out=[k]
    while back[out[-1]]>=0:out.append(back[out[-1]])
    return np.array(out[::-1]),far[k]

def drawn_water(G):
    """the lakes and seas as the ground pictures show them, on the cells of the fine heights. Their shores are rounder than the cells of height.png"""
    t=np.zeros((H,W,3),np.int16)
    for y in range(4):
        for x in range(8):t[y*1024:y*1024+1024,x*1024:x*1024+1024]=np.asarray(Image.open(c.HERE/f'page/t/3_{x}_{y}.webp').convert('RGB').resize((1024,1024),Image.BOX))
    near=binary_dilation(np.pad(np.isin(G.land,c.WATER),((0,0),(1,1)),'wrap'),np.ones((3,3)))[:,1:-1]
    return binary_opening(t[...,2]-t[...,0]>12,np.ones((4,4)))&near.repeat(H//G.H,0).repeat(W//G.W,1)


class Points:
    """points in squares of 2 degrees, to find the ones near a spot among very many"""
    def __init__(self,pts=()):self.cells={};self.add(pts)
    def add(self,pts):
        for q in pts:self.cells.setdefault((int((q[0]+180)//2)%180,int((q[1]+90)//2)),[]).append((float(q[0]),float(q[1])))
    def near(self,v,far):
        """the points within so many km, and their places in space"""
        j=int((v[1]+90)//2);i=int((v[0]+180)//2);n=int(far/(222*max(.1,math.cos(math.radians(min(89,abs(v[1])+2))))))+1;m=int(far/222)+1
        out=[q for a in range(i-n,i+n+1) for b in range(j-m,j+m+1) for q in self.cells.get((a%180,b),())]
        if not out:return out
        d=np.linalg.norm(c.xyz(out)-c.xyz([v])[0],axis=1);return [q for q,x in zip(out,d) if x<far]
class Land:
    def __init__(self,G):
        self.G=G;self.h=heights.fine();self.drawn=binary_dilation(drawn_water(G));lines=heights.rivers()
        self.seg=np.concatenate([np.column_stack([p[:-1],p[0:-1]+np.column_stack([wrap(p[1:,0]-p[:-1,0]),p[1:,1]-p[:-1,1]]),np.interp(w[1:],[NARROW,BROAD],[0,1])]) for p,w in lines])
        self.water=cKDTree(c.xyz(np.concatenate([p for p,_ in lines])));land=G.land
        y,x=np.mgrid[0:G.H,0:G.W];pt=np.stack([(x.ravel()+.5)*360/G.W-180,90-(y.ravel()+.5)*180/G.H],1);band=np.abs(pt[:,1])<62;u=c.xyz(pt[band])
        near=lambda q:np.minimum(cKDTree(q).query(u,distance_upper_bound=60.,workers=-1)[0],60.)
        f=land.ravel()[band]==c.LAND['great forest'];cost=c.HARD.copy();cost[c.WATER]=WALL;cost=cost[land.ravel()[band]];cost[f]*=np.interp(c.nearest(u[f],u[~f],200.),[0,100],[EDGE,DEEP])
        for r in G.roads:   # the stones of the first watch are still there
            if r['n'] in('Orshon','Brascalon'):
                t=cKDTree(c.xyz(c.dense(r['p'])[0]));lava=land.ravel()[band]==c.LAND['lava'];cost[lava&(t.query(u,distance_upper_bound=9.)[0]<9)]=1
        stops=c.xyz([G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS]);town,river=np.interp(near(stops),[15,45],[TOWN,1]),near(G.water)
        ground=land.ravel()[band];rough=cost.copy();rough[np.isin(ground,c.WATER)]=LAKE;rough[ground==c.LAND['crevices']]*=CREVICE
        self.hard=np.full(G.H*G.W,9.);self.hard[band]=rough*town*np.interp(river,[16,60],[RIVERSIDE,1]);self.hard=self.hard.reshape(G.H,G.W)
        cost*=town*np.interp(river,[16,60],[WATER,1])
        self.cost=np.full(G.H*G.W,9.);self.cost[band]=cost;self.cost=self.cost.reshape(G.H,G.W)
        d=np.minimum(self.water.query(c.xyz(pt),distance_upper_bound=40.,workers=-1)[0],40.)
        self.foot=self.cost*np.interp(d,[3,12],[NEARBY,1]).reshape(G.H,G.W)
    def road(self,a,b,others=None):
        """the line of a new road from a to b. others are points in space of the roads that it must not run beside"""
        line=self.rough(a,b);return self.way(line,others) or line
    def rough(self,a,b):
        """where a new road from a to b goes, from cell to cell of height.png"""
        G=self.G;px,py=360/G.W,180/G.H;bx=a[0]+float(wrap(b[0]-a[0]));m=(c.km(a,b)*.5+450)/DEG;mid=math.cos(math.radians(min(75,max(abs(a[1]),abs(b[1]))+m)))
        x0=math.floor((min(a[0],bx)-m/mid+180)/px);x1=math.ceil((max(a[0],bx)+m/mid+180)/px);y0=int((90-min(56,max(a[1],b[1])+m))/py);y1=int((90-max(-56,min(a[1],b[1])-m))/py)
        y,x=np.mgrid[y0:y1,x0:x1];NY,NX=y.shape;pt=np.stack([(x.ravel()+.5)*px-180,90-(y.ravel()+.5)*py],1);cost=self.hard[y,x%G.W]
        g=np.array([(*p,p[0]+wrap(q[0]-p[0]),q[1]) for _,line in G.wide for p,q in zip(line,line[1:])]);ox=wrap(g[:,0]-a[0])+a[0]-g[:,0]
        sx=np.stack([(g[:,0]+ox+180)/px-.5-x0,(90-g[:,1])/py-.5-y0,(g[:,2]+ox+180)/px-.5-x0,(90-g[:,3])/py-.5-y0,np.full(len(g),WIDE)],1)
        ford=fords(sx[(sx[:,0]>-5)&(sx[:,0]<NX+5)&(sx[:,1]>-5)&(sx[:,1]<NY+5)],NY,NX,DIRS)
        # a step beside water can go through it. A town can stand on the shore, in a cell of the lake
        shore=np.where(binary_dilation(np.isin(G.land[y,x%G.W],c.WATER),np.ones((5,5))).ravel())[0];homes=cKDTree(c.xyz([G.at(n) for n in G.places]))
        for n,(i,j) in enumerate(DIRS):
            for t in np.arange(.1,1,.1):
                q=pt[shore]+[j*px*t,-i*py*t];w=np.where(np.isin(G.ground(q),c.WATER))[0]
                if len(w):ford.reshape(-1,len(DIRS))[shore[w[homes.query(c.xyz(q[w]))[0]>12]],n]+=ALONG
        cell=lambda lon,lat:(int((90-lat)/py)-y0)*NX+int((lon+180)/px)-x0
        goal=np.zeros(NY*NX,bool);goal[cell(bx,b[1])]=True
        w,_=walk(cell(*a),goal,cost,G.h[y,x%G.W].astype(np.float64),ford,np.cos(np.radians(90-(np.arange(y0,y1)+.5)*py)),DIRS,py*DEG,CLIMB)
        return [tuple(a),*[(float(wrap(q[0])),float(q[1])) for q in pt[w][1:-1]],tuple(b)]
    def way(self,line,others=None,reach=REACH,goals=None):
        """the easiest way near a line, between its two ends. With goals, a footpath from the start of the line to the
        goal that is cheapest to reach, as (line, cost). Then others are the cart roads"""
        G=self.G;s_=CART if goals is None else FOOT;land=self.cost if goals is None else self.foot;q=c.dense(line,3.)[0];lon=q[0,0]+np.r_[0,np.cumsum(wrap(np.diff(q[:,0])))];mid=math.cos(math.radians(np.abs(q[:,1]).max()));px,py=360/W,180/H
        m=reach/DEG+.1;x0=math.floor((lon.min()-m/mid+180)/px);x1=math.ceil((lon.max()+m/mid+180)/px);y0=max(0,math.floor((90-q[:,1].max()-m)/py));y1=min(H,math.ceil((90-q[:,1].min()+m)/py));NY,NX=y1-y0,x1-x0
        y,x=np.mgrid[y0:y1,x0:x1];pt=np.stack([(x.ravel()+.5)*px-180,90-(y.ravel()+.5)*py],1);u=c.xyz(pt);d=cKDTree(c.xyz(q)).query(u,distance_upper_bound=reach,workers=-1)[0]
        ok=d<reach;cost=np.full(NY*NX,1e9);k=W//G.W;cy,cx=y.ravel()[ok]//k,x.ravel()[ok]%W//k;wet=np.isin(G.land[cy,cx],c.WATER)|self.drawn[y.ravel()[ok],x.ravel()[ok]%W];cost[ok]=np.where(wet,np.where(d[ok]<3,WET,WALL),land[cy,cx]*(1+s_['pull']*d[ok]/reach))
        s=self.water.query(u[ok],distance_upper_bound=s_['bank'],workers=-1)[0]<s_['bank'];cost[np.where(ok)[0][s]]*=s_['wet']
        if others is not None and len(others):
            s=cKDTree(others).query(u[ok],distance_upper_bound=s_['beside'],workers=-1)[0]<s_['beside'];ends=np.min([np.linalg.norm(u[ok]-e,axis=1) for e in c.xyz([line[0],line[-1]])],0)>s_['ends'];cost[np.where(ok)[0][s&ends]]*=s_['crowd']
        cost=cost.reshape(NY,NX);cell=lambda o,z:(int((90-o[1])/py)-y0,int((z+180)/px)-x0);a,b=cell(q[0],lon[0]),cell(q[-1],lon[-1])
        g=self.seg;ox=wrap(g[:,0]-lon.mean())+lon.mean()-g[:,0];sx=np.stack([(g[:,0]+ox+180)/px-.5-x0,(90-g[:,1])/py-.5-y0,(g[:,2]+ox+180)/px-.5-x0,(90-g[:,3])/py-.5-y0,np.interp(g[:,4],[0,1],[s_['brook'],s_['ford']])],1)
        sx=sx[(sx[:,0]>-5)&(sx[:,0]<NX+5)&(sx[:,1]>-5)&(sx[:,1]<NY+5)];h=np.asarray(self.h[y0:y1][:,np.arange(x0,x1)%W],np.float64)
        flat=np.cos(np.radians(90-(np.arange(y0,y1)+.5)*py));ford=fords(sx,NY,NX,DIRS)
        if goals is None:
            for i,j in(a,b):ford[max(0,i-5):i+6,max(0,j-6):j+7]*=s_['ferry']
            goal=np.zeros(NY*NX,bool);goal[b[0]*NX+b[1]]=True
        else:
            if others is not None and len(others):ford[(cKDTree(others).query(u,distance_upper_bound=BRIDGE)[0]<BRIDGE).reshape(NY,NX)]*=s_['ferry']
            gd,gi=cKDTree(c.xyz(goals)).query(u,distance_upper_bound=ARRIVE,workers=-1);goal=(gd<ARRIVE)&(cost.ravel()<1e6)
        w,total=walk(a[0]*NX+a[1],goal,cost,h,ford,flat,DIRS,py*DEG,CLIMB)
        if not np.isfinite(total):return None
        if goals is None and len(w)<2:return None
        end=(lon[-1],line[-1][1]) if goals is None else tuple(goals[gi[w[-1]]])
        if len(w)<2:return [list(line[0]),list(end)],float(total)
        out=pt[w].copy();out[0]=line[0][0],line[0][1];out[-1]=end
        out=self.smooth(out,sx,lambda p:np.stack([(p[:,0]+180)/px-.5-x0,(90-p[:,1])/py-.5-y0],1))
        return out if goals is None else (out,float(total))
    def crossings(self,line):
        """how many times a line crosses a river"""
        p=np.array(line,float);p=np.column_stack([p[0,0]+np.r_[0,np.cumsum(wrap(np.diff(p[:,0])))],p[:,1]])
        S=self.seg;A=S[:,:2]+np.column_stack([np.round((p[0,0]-S[:,0])/360)*360,np.zeros(len(S))]);B=A+S[:,2:4]-S[:,:2]
        keep=(np.abs(A[:,0]-p[0,0])<6)&(np.abs(A[:,1]-p[0,1])<6);A,B=A[keep],B[keep]
        side=lambda P,Q,R:(Q[...,0]-P[...,0])*(R[...,1]-P[...,1])-(Q[...,1]-P[...,1])*(R[...,0]-P[...,0])
        return int(sum(((side(a,b,A)*side(a,b,B)<0)&(side(A,B,a)*side(A,B,b)<0)).sum() for a,b in zip(p[:-1],p[1:])))
    def footpath(self,v,towns,inns,paths,townward,roads,roadspace,cities):
        """the footpath of a village: to a town or a path that leads to one, to an inn or another path, or to the cart road.
        All but the last two are Points; roadspace is the cart roads in space, and cities a tree of the towns in space.
        Fewer rivers come first. Then the short way to a village or a town, also when the river side is easier"""
        near=cities.query(c.xyz([v])[0])[0]<DAY
        o=roadspace[np.linalg.norm(roadspace-c.xyz([v])[0],axis=1)<FAR+10]
        def search(*sets):
            goals=[q for s in sets for q in s.near(v,FAR)]
            r=self.way([list(v),[v[0]+.02,v[1]]],others=o,reach=75,goals=goals) if goals else None
            return r if r and r[1]<WALL else None          # nobody walks over open water
        A=search(towns,townward) if near else search(towns,inns,paths)
        B=search(towns,inns,paths,roads)
        if A is None or B is None:return (A or B or (None,))[0]
        a,b=self.crossings(A[0]),self.crossings(B[0])
        if a<b:return (A if A[1]<=B[1]*4 else B)[0]
        if a>b:return B[0]
        return (A if length(A[0])<=length(B[0]) or A[1]<=B[1]*(2.5 if near else 1.5) else B)[0]
    def smooth(self,p,seg,cells):
        """without the corners of the cells. The line crosses no more rivers than before, and has no more water"""
        def over(p):
            z=cells(p);n=0
            return sum(_over(z,seg))
        lake=lambda p:int(np.isin(self.G.ground(c.dense(p,1.)[0]),c.WATER).sum())
        was,had=over(p),lake(p);out=p
        for _ in range(3):
            m=out.copy();m[1:-1]=(out[:-2]+2*out[1:-1]+out[2:])/4
            if over(m)>was or lake(m)>had:break
            out=m
        for far in(1,.6,.35,.2):
            q=np.round(thin(out,far),2)
            if over(q)<=was and lake(q)<=had:break
        q[:,0]=np.round(wrap(q[:,0]),2);return [[float(a),float(b)] for a,b in q]
def thin(p,far):
    """without the points that lie less than so many km from the line of their neighbours"""
    keep=np.zeros(len(p),bool);keep[[0,-1]]=True;todo=[(0,len(p)-1)];f=math.cos(math.radians(p[:,1].mean()))
    while todo:
        a,b=todo.pop()
        if b-a<2:continue
        v=(p[b]-p[a])*[f,1];e=(p[a+1:b]-p[a])*[f,1];t=np.clip((e@v)/(v@v+1e-12),0,1);d=np.hypot(*(e-t[:,None]*v).T)*DEG;i=int(d.argmax())
        if d[i]>far:i+=a+1;keep[i]=True;todo+=[(a,i),(i,b)]
    return p[keep]
@njit(cache=True)
def _over(z,seg):
    out=np.zeros(len(z),np.int64)
    for i in range(len(z)-1):
        ax,ay=z[i];bx,by=z[i+1]
        for t in range(len(seg)):
            if min(seg[t,0],seg[t,2])<=max(ax,bx) and max(seg[t,0],seg[t,2])>=min(ax,bx) and min(seg[t,1],seg[t,3])<=max(ay,by) and max(seg[t,1],seg[t,3])>=min(ay,by) and meet(ax,ay,bx,by,seg[t,0],seg[t,1],seg[t,2],seg[t,3]):out[i]+=1
    return out
