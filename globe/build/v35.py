# Version 35: lakes where many rivers ended on dry ground (2026-12-29).
# Run it once in globe/build, on the files of version 34: python3 v35.py
# LAKES gives each lake a point in its hollow and its water level. OUT lists the rivers that leave a lake or go on to water.
# A river ends at the shore of a lake. Villages, footpaths and the road go around the water. page/height.png holds the lakes.
import heapq,json,math,re,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter,gaussian_filter1d
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c
LAKES=[((119.6,28.9),328),    # Neresol: the farm rivers of the north-east. Its water sinks into the old lava
       ((-121.2,20.1),233),   # old shield: it runs over into the crevices
       ((-124.2,-10.2),505),  # a deep hollow, full to its sill
       ((-126.1,-3.7),430),   # a deep hollow with no way out
       ((-153.2,-15.1),-33)]  # a flat hollow near Quires
OUT={1:None,2:None,'flat':(-93.3,17.4)}   # lake number: the river that leaves it. A point: rivers go on from there
BESIDE=[4]                              # this lake ends east of the road Ridouce to Durrive, which stays where it is
FAR=40                                  # km from Bevvig to the water of its lake, at least
DEG=20000/360;LAKE=6
im=np.array(Image.open('../page/height.png'));h=im[...,0]*256.+im[...,1]-4000;land=im[...,2]>>3;H,W=h.shape
RV=json.load(open('rivers.json'))
D=2048*8/360                                                    # pixels in one degree of the finest pictures
cell=lambda q:(min(H-1,max(0,int((90-q[1])*H/180))),int((q[0]+180)*W/360)%W)
mid=lambda u:((u[1]+.5)*360/W-180,90-(u[0]+.5)*180/H)
ll=lambda p:np.stack([(p[:,0]+.5)*360/4096-180,90-(p[:,1]+.5)*180/2048],1)
px=lambda l:np.round(np.stack([(l[:,0]+180)*4096/360-.5,(90-l[:,1])*2048/180-.5],1),2)
def noise(shape,seed,*sg):
    rs=np.random.RandomState(seed);q=sum(a*(lambda z:z/z.std())(gaussian_filter(rs.randn(*shape).astype('f4'),s)) for s,a in sg)
    return q.astype('f4')
# ---- the water
data=open('../page/data.js').read()
part=lambda n:json.loads(re.search(r'const %s=(.*?);\n'%n,data,re.S)[1])
PL=part('PLACES')
masks=[]   # for each lake: the corner of its picture on the finest level, and the water in it
for n,(seed,level) in enumerate(LAKES):
    lab=nd.label(h<level)[0];y,x=cell(seed);assert lab[y,x];ys,xs=np.nonzero(lab==lab[y,x])
    x0=(int(xs.min()*D*360/W)-64)//8*8;x1=(int((xs.max()+1)*D*360/W)+71)//8*8;y0=(int(ys.min()*D*180/H)-64)//8*8;y1=(int((ys.max()+1)*D*180/H)+71)//8*8
    sh=(y1-y0,x1-x0)
    Y,X=np.meshgrid(np.arange(y0,y1)+.5,np.arange(x0,x1)+.5,indexing='ij')
    Y=(Y+noise(sh,n*7+1,(5,2.5),(16,4)))/(D*180/H)-.5;X=(X+noise(sh,n*7+2,(5,2.5),(16,4)))/(D*360/W)-.5
    z=nd.map_coordinates(h,[Y,X],order=3,mode='nearest')+noise(sh,n*7+3,(3,.6),(12,1.2))
    near=nd.map_coordinates(nd.binary_dilation(lab==lab[y,x],iterations=1).astype('f4'),[Y,X],order=1)>.4
    m=nd.binary_opening((z<level)&near,structure=np.hypot(*np.ogrid[-4:5,-4:5])<4.5)   # no thin arms
    for p in PL:   # a town stays dry
        u=(p['x']+180)*D-x0;v=(90-p['y'])*D-y0
        if -20<u<sh[1]+20 and -20<v<sh[0]+20: m[np.hypot(*np.ogrid[0-v:sh[0]-v,0-u:sh[1]-u])<9]=False
    if n==0:   # the lake stays away from Bevvig, so the best spot by the land is still where the city stands
        p=next(p for p in PL if p['n']=='Bevvig');u=(p['x']+180)*D-x0;v=(90-p['y'])*D-y0
        m[np.hypot(*np.ogrid[0-v:sh[0]-v,0-u:sh[1]-u])<FAR*D/DEG]=False
    if n in BESIDE:
        road=np.ones(sh,bool)
        for r in part('ROADS'):
            q=c.dense(r['p'],1.)[0];u=((q[:,0]+180)*D-x0).astype(int);v=((90-q[:,1])*D-y0).astype(int);ok=(u>=0)&(u<sh[1])&(v>=0)&(v<sh[0]);road[v[ok],u[ok]]=False
        m&=nd.distance_transform_edt(road)>9
    k=nd.label(m)[0];big=np.bincount(k.ravel());big[0]=0
    if n in BESIDE: ys_,xs_=np.nonzero(m);i=np.argmin(((xs_+x0)/D-180-seed[0])**2+(90-(ys_+y0)/D-seed[1])**2);m=k==k[ys_[i],xs_[i]]   # the water on the side of the rivers
    else: m=k==big.argmax()
    masks.append((x0,y0,m))
def wet(l):
    """true where a point of a line (lon, lat) is in one of the lakes"""
    out=np.zeros(len(l),bool);u=((l[:,0]+180)%360)*D-.5;v=(90-l[:,1])*D-.5
    for x0,y0,m in masks:
        i=np.round(v-y0).astype(int);j=np.round(u-x0).astype(int);ok=(i>=0)&(i<m.shape[0])&(j>=0)&(j<m.shape[1]);out[ok]|=m[i[ok],j[ok]]
    return out
# the coarse grid: a cell with most of its ground under water is lake, and no shore is below its lake
was_land=land.copy();water=np.zeros(h.shape,bool)
for n,((seed,level),(x0,y0,m)) in enumerate(zip(LAKES,masks)):
    Y,X=np.meshgrid(np.arange(H),np.arange(W),indexing='ij')
    f=D*360/W;a=np.zeros((H,W))
    ys=slice(max(0,int(y0/f)),min(H,int((y0+m.shape[0])/f)+1));xs=slice(max(0,int(x0/f)),min(W,int((x0+m.shape[1])/f)+1))
    g=np.meshgrid((np.arange(ys.start,ys.stop)+.5)*f-y0,(np.arange(xs.start,xs.stop)+.5)*f-x0,indexing='ij')
    a[ys,xs]=nd.map_coordinates(nd.uniform_filter(m.astype('f4'),int(f)),g,order=1)
    lake=(a>.5)&~np.isin(land,[4,5,6])
    rim=nd.binary_dilation(lake,structure=np.ones((3,3)))&~lake
    h[lake]=level;land[lake]=LAKE;h[rim]=np.maximum(h[rim],level+1);water|=lake
    print('lake',n,'level',level,'area',int((np.cos(np.radians(90-(np.nonzero(lake)[0]+.5)*180/H))*(c.DEG*360/W)**2).sum()),'km2')
v=(h+4000).astype(int);im[...,0]=v>>8;im[...,1]=v&255;im[...,2]=(im[...,2]&7)|(land<<3);Image.fromarray(im).save('../page/height.png',optimize=True)
# ---- the rivers
def dense(l,step=.01):
    l=l.copy();l[:,0]=np.degrees(np.unwrap(np.radians(l[:,0])))
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))];u=np.r_[np.arange(0,d[-1],step),d[-1]]
    return np.stack([np.interp(u,d,l[:,0]),np.interp(u,d,l[:,1])],1)
def entry(l,w):
    p=px(l);return [p.tolist(),w,*[float(z) for z in(p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max())]]
kept=[];gone=0
for r in RV:
    p=np.array(r[0],float);l=ll(p)
    if not any(x0-99<(r[3]+.5)*4 and (r[2]+.5)*4<x0+m.shape[1]+99 and y0-99<(r[5]+.5)*4 and (r[4]+.5)*4<y0+m.shape[0]+99 for x0,y0,m in masks) or not wet(dense(l)).any(): kept.append(r);continue
    q=dense(l);dry=~wet(q);run=nd.label(dry)[0]
    if not dry.any(): gone+=1;continue
    i=np.nonzero(run==np.bincount(run)[1:].argmax()+1)[0];a,b=i[0],i[-1]
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
    l=l.copy();l[:,0]=np.degrees(np.unwrap(np.radians(l[:,0])))
    t=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))];inner=l[(t>s[a])&(t<s[b])]
    new=np.concatenate([q[a:a+1],inner,q[min(len(q)-1,b+4):min(len(q),b+5)] if b<len(q)-1 else q[b:b+1]])
    if a>0: new[0]=q[max(0,a-4)]
    new[:,0]=(new[:,0]+180)%360-180
    if len(new)>1: kept.append(entry(new,r[1]))
    else: gone+=1
print('rivers inside a lake, removed',gone)
def path(start,goal):
    """the way from start that climbs least"""
    seen={start:None};Q=[(h[start],0,start)];n=0
    while Q:
        lv,_,u=heapq.heappop(Q)
        if goal(u): break
        for di in(-1,0,1):
            for dj in(-1,0,1):
                a=(min(H-1,max(0,u[0]+di)),(u[1]+dj)%W)
                if a not in seen: seen[a]=u;n+=1;heapq.heappush(Q,(max(lv,h[a]),n,a))
    p=[]
    while u: p.append(u);u=seen[u]
    return p[::-1]
def wind(way,seed):
    w=np.array(way);w[:,0]=np.degrees(np.unwrap(np.radians(w[:,0])));d=np.r_[0,np.cumsum(np.hypot(*np.diff(w,axis=0).T))]
    keep=np.r_[True,np.diff(d)>.01];w,d=w[keep],d[keep];n=max(6,int(d[-1]/.02));l=PchipInterpolator(d,w)(np.linspace(0,d[-1],n+1))
    rs=np.random.RandomState(seed);a=np.stack([gaussian_filter1d(rs.randn(n+1),4)*.05+gaussian_filter1d(rs.randn(n+1),1.6)*.012 for _ in(0,1)],1)
    return l+a*np.minimum(1,np.minimum(np.arange(n+1),np.arange(n,-1,-1))/8)[:,None]
NEW=[];SINKS=[np.isin(land,[c.LAND['crevices'],4,5,6])]
for k in OUT:
    if k=='flat':
        start=cell(OUT[k]);goal=lambda u:land[u] in(4,5,6)
    else:
        seed,level=LAKES[k];own=nd.label(land==6,structure=np.ones((3,3)))[0];own=own==own[cell(seed)];start=cell(seed)
        goal=lambda u,own=own:(land[u] in(4,5,6) and not own[u]) or land[u]==c.LAND['crevices']
    way=path(start,goal)
    if k!='flat': way=way[max(i for i,u in enumerate(way) if own[u]):]
    pts=np.array([mid(u) for u in way]);pts[:,0]=np.degrees(np.unwrap(np.radians(pts[:,0])))
    if len(pts)>3: pts[1:-1]=gaussian_filter1d(pts,1.5,axis=0,mode='nearest')[1:-1]
    l=wind(pts.tolist(),35);z=nd.map_coordinates(h,[(90-l[:,1])*H/180-.5,(l[:,0]+180)*W/360-.5],order=1,mode='grid-wrap')
    low=np.minimum.accumulate(z);print('river out',k,round(sum(c.km(a,b) for a,b in zip(l,l[1:]))),'km, deepest cut',int((z-low).max()),'m')
    for q,t,o in zip(l,low,z):
        if o-t>1:
            u=cell(q)
            if land[u] not in(4,5,6): h[u]=min(h[u],round(t))
    q=l.copy();q[:,0]=(q[:,0]+180)%360-180;NEW.append((q,[1.0,2.2]));kept.append(entry(q,[1.0,2.2]))
v=(h+4000).astype(int);im[...,0]=v>>8;im[...,1]=v&255;Image.fromarray(im).save('../page/height.png',optimize=True)
json.dump(kept,open('rivers.json','w'))
# ---- the pictures of the ground
def paint(box,alpha,x0,y0):
    """box (x0,y0,x1,y1) on the finest level. alpha(level size) gives what to mix into each picture"""
    for lv in(3,2,1,0):
        f=2**(3-lv);u0,v0,u1,v1=[z//f for z in box]
        for tx in range(u0//2048,(u1-1)//2048+1):
            for ty in range(v0//2048,(v1-1)//2048+1):
                name=f'../page/t/{lv}_{tx%2**lv}_{ty}.webp';t=np.array(Image.open(name).convert('RGB')).astype('f4')
                a0,a1,b0,b1=max(u0,tx*2048),min(u1,tx*2048+2048),max(v0,ty*2048),min(v1,ty*2048+2048)
                s=(slice(b0-ty*2048,b1-ty*2048),slice(a0-tx*2048,a1-tx*2048));w=(slice(b0-v0,b1-v0),slice(a0-u0,a1-u0))
                t[s]=alpha(t[s],lv,w);Image.fromarray(np.clip(np.round(t),0,255).astype('u1')).save(name,quality=86,method=5)
mix=lambda b,a,k:b*(1-a[...,None])+np.array(k,'f4')*a[...,None]
for n,(x0,y0,m) in enumerate(masks):   # the lake, a dark shore line, wet meadows and reeds around it
    hh,ww=m.shape;far=nd.distance_transform_edt(~m);r=noise(m.shape,n+50,(2,.6),(7,.8))
    green=np.clip(np.exp(-(far/22)**2)*(.55+r*.25),0,.6)*~m
    reed=np.clip((6+r*4-far)/4,0,1)*np.clip(.55+noise(m.shape,n+60,(1.2,1),(5,1))*.5,0,1)*~m
    edge=m&~nd.binary_erosion(m,iterations=2)
    layers=[Image.fromarray(np.round(z*255).astype('u1')) for z in(green,reed,m.astype('f4'),edge.astype('f4'))]
    box=(x0,y0,x0+ww,y0+hh)
    def alpha(b,lv,w,layers=layers,box=box):
        f=2**(3-lv);size=(box[2]//f-box[0]//f,box[3]//f-box[1]//f)
        g,rd,a,e=[np.asarray(z.resize(size,Image.BOX),'f4')[w]/255 for z in layers]
        b=mix(mix(b,g,(72,100,54)),rd*.8,(96,116,70));b=mix(b,a,(58,108,116));return mix(b,e*.6,(42,78,84))
    paint(box,alpha,x0,y0)
from PIL import ImageDraw
for l,wd in NEW:   # the new rivers and the green ground beside them, as in version 34
    q=dense(l,.005);x=(q[:,0]+180)*D;x-=D*360*math.floor(x.min()/(D*360));y=(90-q[:,1])*D
    x0,x1=(int(x.min())-48)//8*8,(int(x.max())+56)//8*8;y0,y1=(int(y.min())-48)//8*8,(int(y.max())+56)//8*8
    a=Image.new('L',((x1-x0)*2,(y1-y0)*2));dr=ImageDraw.Draw(a)
    for j in range(len(x)-1):
        wide=wd[0]+(wd[1]-wd[0])*j/len(x);dr.line([((x[j]-x0)*2,(y[j]-y0)*2),((x[j+1]-x0)*2,(y[j+1]-y0)*2)],fill=255,width=max(2,round(wide*2)),joint='curve')
    a=np.asarray(a.resize((x1-x0,y1-y0),Image.BOX),'f4')/255*~wet(np.stack([(np.arange(x0,x1)+.5)/D-180+0*np.arange(y0,y1)[:,None],90-(np.arange(y0,y1)[:,None]+.5)/D+0*np.arange(x0,x1)],2).reshape(-1,2)).reshape(y1-y0,x1-x0)
    g=np.clip(gaussian_filter(a,6)*2.2,0,.35);la=[Image.fromarray(np.round(z*255).astype('u1')) for z in(g,a)];box=(x0,y0,x1,y1)
    def alpha(b,lv,w,la=la,box=box):
        f=2**(3-lv);size=(box[2]//f-box[0]//f,box[3]//f-box[1]//f);g,a=[np.asarray(z.resize(size,Image.BOX),'f4')[w]/255 for z in la]
        return mix(mix(b,g,(72,96,52)),a*.85,(56,112,118))
    paint(box,alpha,x0,y0)
# ---- villages, footpaths and roads go around the water
G=c.Globe('..')
for x0,y0,m in masks:   # for a new way: each cell that the water touches is lake
    ys,xs=np.nonzero(nd.binary_dilation(m,iterations=7));f=D*360/W;G.land[((ys+y0)/f).astype(int),((xs+x0)/f).astype(int)%W]=LAKE
dist=[nd.distance_transform_edt(~m,return_indices=True) for x0,y0,m in masks]
def shore(q,room=6):
    """the nearest dry point at least room pixels from a lake, or q itself"""
    for (x0,y0,m),_ in zip(masks,dist):
        u=int(((q[0]+180)%360)*D)-x0;v=int((90-q[1])*D)-y0
        if not(-room<=u<m.shape[1]+room and -room<=v<m.shape[0]+room): continue
        u,v=min(max(u,0),m.shape[1]-1),min(max(v,0),m.shape[0]-1)
        near=m[max(0,v-room):v+room+1,max(0,u-room):u+room+1]
        if not near.any(): continue
        ys,xs=np.nonzero(~nd.binary_dilation(m,iterations=room));i=np.argmin((ys-v)**2+(xs-u)**2)
        return ((xs[i]+x0+.5)/D-180,90-(ys[i]+y0+.5)/D)
    return tuple(q)
def inside(l): return wet(np.array(l,float))
def around(line,stops=()):
    """the line with each part in a lake replaced by the easiest way past it, through the towns in stops"""
    q=dense(np.array(line,float),.05);s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];q[:,0]=(q[:,0]+180)%360-180;w=inside(q)
    if not w.any(): return None
    i=np.nonzero(w)[0];a,b=max(0,i[0]-8),min(len(q)-1,i[-1]+8)
    for p in stops:   # a town just outside the part in the water is on the new way too
        j=int(np.argmin([c.km(p,x) for x in q]))
        if a-40<j<b+40: a,b=min(a,max(0,j-8)),max(b,min(len(q)-1,j+8))
    l=np.array(line,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))]
    head=[tuple(p) for p,d in zip(l.tolist(),t) if d<s[a]];tail=[tuple(p) for p,d in zip(l.tolist(),t) if d>s[b]]
    via=sorted((p for p in stops if a<=int(np.argmin([c.km(p,x) for x in q]))<=b),key=lambda p:int(np.argmin([c.km(p,x) for x in q])))
    pts=[shore(head[-1] if head else q[a]),*via,shore(tail[0] if tail else q[b])];way=[pts[0]]
    for x,y in zip(pts,pts[1:]): way+=[*[shore(p,3) for p in G.best(x,y)[1:-1]],y]
    return [*head[:-1],*way,*tail[1:]]
BRIDGES=[(v_[0]/20,v_[1]/20) for v_ in part('VILLAGES') if v_[2] in(12,17)]
R=part('ROADS');lost=[];NEWROAD=[]   # the points of the old roads that no road uses now
for r in R:
    st=[(p['x'],p['y']) for x in r['v'] for p in PL if p['n']==x]
    br=[q for q in BRIDGES if min(c.km(q,x) for x in c.dense(r['p'],2.)[0])<4]   # the road stays on its bridges
    new=around(r['p'],st+br)
    if new is None: continue
    l=np.array(new,float);had={tuple(q) for q in r['p']};at=[i for i,q in enumerate(new) if tuple(q) not in had]
    near_=sorted({j for i in at for j in range(i-6,i+7) if 0<j<len(l)-1 and tuple(new[j]) not in st+br})
    for _ in range(8):   # no sharp corner where the new part joins
        n_=l.copy()
        for j in near_: n_[j]=(l[j-1]+2*l[j]+l[j+1])/4
        n_[wet(n_)]=l[wet(n_)];l=n_
    had_=cKDTree(c.xyz(c.dense(r['p'],2.)[0]));run=[]
    for q in c.dense(l.tolist(),2.)[0]:
        if had_.query(c.xyz([q])[0])[0]>3: run.append(q.tolist())
        elif run: NEWROAD.extend([run] if len(run)>1 else []);run=[]
    old=c.dense(r['p'],3.)[0];lost+=old[c.nearest(c.xyz(old),c.xyz(c.dense(l.tolist(),3.)[0]))>5].tolist()
    was_km=r['km'];r['p']=[[round(float(x),2),round(float(y),2)] for x,y in l];l=r['p']
    at=[0]+[min(range(len(l)),key=lambda j:c.km(l[j],q)) for q in st]+[len(l)-1]
    r['s']=[float(round(sum(c.km(a,b) for a,b in zip(l[u:v],l[u+1:v+1])),-1)) for u,v in zip(at,at[1:])];r['km']=sum(r['s'])
    print('road',r['n'],r['a'],r['b'],was_km,'->',r['km'])
roads=np.concatenate([c.dense(r['p'],2.)[0] for r in R]);RT=cKDTree(c.xyz(roads));LT=cKDTree(c.xyz(lost))
left=lambda q:LT.query(c.xyz([q])[0])[0]<6   # q was at a part of a road that is gone
OLD=cKDTree(c.xyz(np.concatenate([c.dense(r['p'],1.)[0] for r in part('ROADS')])));NOW=cKDTree(c.xyz(np.concatenate([c.dense(r['p'],1.)[0] for r in R])))
V=part('VILLAGES');nv=ni=0;moved=[]
for v_ in V:
    q=(v_[0]/20,v_[1]/20);new=shore(q)
    d=float(c.nearest(c.xyz([new]),OLD)[0]),float(c.nearest(c.xyz([new]),NOW)[0])
    if v_[2] not in(0,11,12,17) and d[1]<8.5 and d[0]>=8 and d[0]-d[1]>.3:   # a village does not stand on a road
        near_=sorted(((new[0]+x*.02,new[1]+y*.02) for x in range(-12,13) for y in range(-12,13)),key=lambda q_:c.km(q_,new))
        new=next(q_ for q_ in near_ if c.nearest(c.xyz([q_]),NOW)[0]>=9.5 and shore(q_)==q_)
    if v_[2]==0 and left(q): new=tuple(roads[RT.query(c.xyz([q])[0])[1]]);ni+=1   # an inn goes with its road
    elif new!=q: nv+=1;moved.append(new)
    if new!=q:
        v_[0],v_[1]=int(round(new[0]*20)),int(round(new[1]*20))
        if new not in moved and v_[2]!=0: moved.append(new)
print('villages moved to the shore',nv,'inns moved to the new road',ni)
VT=cKDTree(c.xyz([(v_[0]/20,v_[1]/20) for v_ in V]))
# footpaths: a path through a lake goes away. Then each village and path end that it leaves alone gets the shortest new one
PA=part('PATHS');lines=[np.array(p).reshape(-1,2).cumsum(0)/100 for p in PA]
newpart=cKDTree(c.xyz(np.concatenate([c.dense(n,1.)[0] for n in NEWROAD])))
def crosses(l):   # over a road where it goes now, far from both ends of the path
    q=c.dense(l.tolist(),1.)[0];u=c.xyz(q);e=c.xyz([l[0],l[-1]])
    return any(newpart.query(p)[0]<1 and np.linalg.norm(e-p,axis=1).min()>4 for p in u)
drop=[i for i,l in enumerate(lines) if wet(dense(l,.02)).any() or crosses(l)]
keep=[i for i in range(len(lines)) if i not in drop]
sparse=lambda l:c.dense(l.tolist() if hasattr(l,'tolist') else l,2.)[0]
dots=[c.xyz(sparse(lines[i])) for i in keep]
gone_=cKDTree(np.concatenate([c.xyz(sparse(lines[i])) for i in drop]+[c.xyz(lost)]))
ends=[shore(tuple(q)) for i in keep for q in(lines[i][0],lines[i][-1]) if gone_.query(c.xyz([tuple(q)])[0])[0]<4 and RT.query(c.xyz([tuple(q)])[0])[0]>3]
VV=[(v_[0]/20,v_[1]/20) for v_ in V if v_[2]!=0]
ends+=moved+[q for q in VV if gone_.query(c.xyz([q])[0])[0]<4 and RT.query(c.xyz([q])[0])[0]>8]
nodes=dots+[c.xyz([q]) for q in ends]
par=list(range(len(nodes)))
def top(i):
    while par[i]!=i: par[i]=par[par[i]];i=par[i]
    return i
own_=np.concatenate([[i]*len(d) for i,d in enumerate(nodes)]);BT=cKDTree(np.concatenate(nodes))
for i,d in enumerate(nodes):
    for js in BT.query_ball_point(d[[0,-1]],3):
        for j in js: par[top(i)]=top(int(own_[j]))
on={top(i) for i,d in enumerate(nodes) if RT.query(d[[0,-1]])[0].min()<3.5}
need={top(len(dots)+i) for i in range(len(ends))}-on
pool=np.concatenate([c.xyz(roads)]+[d for i,d in enumerate(nodes) if top(i) in on]);added=[]
ll_=lambda u:(float(np.degrees(np.arctan2(u[1],u[0]))),float(np.degrees(np.arcsin(u[2]/np.linalg.norm(u)))))
while need:   # the group nearest to the roads first: later groups can join its new path
    PT=cKDTree(pool);part_={t:np.concatenate([d for i,d in enumerate(nodes) if top(i)==t]) for t in need}
    t=min(part_,key=lambda t:PT.query(part_[t])[0].min());d,j=PT.query(part_[t]);k=int(np.argmin(d))
    a_,b_=ll_(part_[t][k]),ll_(pool[j[k]]);way=[shore(p,3) for p in G.best(a_,b_)] if c.km(a_,b_)>12 else [a_,b_]
    added.append(np.array(way));need.discard(t);pool=np.concatenate([pool,part_[t],c.xyz(sparse(way))])
every=[sparse(lines[i]) for i in keep]+[sparse(l) for l in added]
for i,l in enumerate(every):   # no path ends in the wild where the road went away
    for q in(tuple(l[0]),tuple(l[-1])):
        u=c.xyz([q])[0]
        if gone_.query(u)[0]>4 or RT.query(u)[0]<3.5 or VT.query(u)[0]<3.5 or any(j!=i and np.linalg.norm(c.xyz(m)-u,axis=1).min()<3 for j,m in enumerate(every)): continue
        added.append(np.array([shore(p,3) for p in G.best(q,tuple(roads[RT.query(u)[1]]))]))
def enc(l):
    n=np.round(np.array(l)*100).astype(int);d=np.diff(n,axis=0,prepend=[[0,0]]);d=d[np.r_[True,(d[1:]!=0).any(1)]];return d.ravel().tolist()
out=[PA[i] for i in keep]+[enc(l) for l in added if len(enc(l))>2]
print('footpaths taken away',len(drop),'new',len(added))
for k,val in(('VILLAGES',V),('PATHS',out),('ROADS',R)):
    data,n=re.subn(r'const %s=.*?;\n'%k,lambda m:'const %s='%k+json.dumps(val,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
open('../page/data.js','w').write(data)
print('points of roads and footpaths still in a lake',sum(int(wet(dense(np.array(r['p']),.02)).sum()) for r in R),sum(int(wet(dense(np.array(p).reshape(-1,2).cumsum(0)/100,.02)).sum()) for p in out))
