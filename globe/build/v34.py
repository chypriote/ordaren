# Version 34: rivers that stopped short reach water (2026-12-29).
# Run it once in globe/build, on the files of version 33: python3 v34.py
# WAYS gives each river end its target: a lake, Mirova or another river. The new part takes the easiest way down to it.
# The Vell starts in the Mere and passes Bostre, north of the road to Narmay.
# The ground sinks where a new part would climb. page/data.js holds only the lines of the rivers with a name.
import heapq,json,math,re
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter,gaussian_filter1d
DEG=20000/360
# river: target. A number is another river in rivers.json. The order counts: a target gets its new end first
WAYS={0:'Mirova',1:'Mirova',170:'lake',1472:'lake',1481:'lake',1471:624,1413:1481,1446:1456,1456:1396,
      6:0,951:0,340:1367,468:1484,624:1368,802:642,1007:1372,1170:960,1176:1091,1300:1375,1441:530}
SHORT={722:(-97.82,6.59)}                       # this river passes its lake: it turns into the lake and ends there
BOSTRE=[(11.45,-6.85),(11.75,-7.05),(12.05,-7.3),(12.35,-7.5),(12.65,-7.66),(12.95,-7.8),(13.25,-7.9),(13.55,-8.01),(13.8,-8.1)]   # the Vell, from the water of the Mere
VIA={1:[(38.3,-21.35)]}                         # the Lorn passes beside Piassut
RV=json.load(open('rivers.json'))
im=np.array(Image.open('../page/height.png'));h=im[...,0]*256.+im[...,1]-4000;land=im[...,2]>>3;H,W=h.shape
ll=lambda p:np.stack([(p[:,0]+.5)*360/4096-180,90-(p[:,1]+.5)*180/2048],1)
px=lambda l:np.round(np.stack([(l[:,0]+180)*4096/360-.5,(90-l[:,1])*2048/180-.5],1),2)
line=lambda k:ll(np.array(RV[k][0]))
near360=lambda x,ref:x+360*np.round((ref-x)/360)
cell=lambda q:(min(H-1,max(0,int((90-q[1])*H/180))),int((q[0]+180)*W/360)%W)
mid=lambda c:((c[1]+.5)*360/W-180,90-(c[0]+.5)*180/H)
km=lambda a,b:DEG*math.hypot((near360(a[0],b[0])-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])
def dense(l,step=.03):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))];u=np.r_[np.arange(0,d[-1],step),d[-1]]
    return np.stack([np.interp(u,d,l[:,0]),np.interp(u,d,l[:,1])],1)
def four(q):   # the four cells that give the height at a point
    y=(90-q[1])*H/180-.5;x=(q[0]+180)*W/360-.5;i,j=int(math.floor(y)),int(math.floor(x))
    return [(min(H-1,max(0,a)),b%W) for a in(i,i+1) for b in(j,j+1)]
def height(l):
    y=np.clip((90-l[:,1])*H/180-.5,0,H-1.001);x=(l[:,0]+180)*W/360-.5;i,j=np.floor(y).astype(int),np.floor(x).astype(int);f,e=y-i,x-j
    v=lambda a,b:h[a,b%W]
    return (v(i,j)*(1-e)+v(i,j+1)*e)*(1-f)+(v(i+1,j)*(1-e)+v(i+1,j+1)*e)*f
on={}
for k in range(len(RV)):
    for q in dense(line(k)): on.setdefault(cell(q),set()).add(k)
def route(start,target):
    """the easiest way down from start to the target: a high cell counts as a detour"""
    s=cell(start);z0=height(np.array([start]))[0];goal={'lake':lambda u:land[u] in(4,5,6),'Mirova':lambda u:land[u]==5}.get(target,lambda u:target in on.get(u,()) and h[u]<=z0+8)   # water does not flow up into a river
    best={s:0.};back={s:None};Q=[(0.,s)]
    while Q:
        d,u=heapq.heappop(Q)
        if goal(u): break
        if d>best[u]: continue
        for di in(-1,0,1):
            for dj in(-1,0,1):
                a=(u[0]+di,(u[1]+dj)%W)
                if not (di or dj) or not 0<=a[0]<H: continue
                n=d+km(mid(u),mid(a))*(1+max(0,h[a]-z0)/60)
                if n<best.get(a,1e18): best[a]=n;back[a]=u;heapq.heappush(Q,(n,a))
    p=[]
    while u: p.append(u);u=back[u]
    return p[::-1]
def wind(way,seed):
    w=np.array(way);d=np.r_[0,np.cumsum(np.hypot(*np.diff(w,axis=0).T))];n=max(4,int(d[-1]/.02));l=PchipInterpolator(d,w)(np.linspace(0,d[-1],n+1))
    rs=np.random.RandomState(seed);a=np.stack([gaussian_filter1d(rs.randn(n+1),4)*.05+gaussian_filter1d(rs.randn(n+1),1.6)*.012 for _ in(0,1)],1)
    return l+a*np.minimum(1,np.minimum(np.arange(n+1),np.arange(n,-1,-1))/8)[:,None]
def clean(pts):   # no two points on top of each other
    out=[pts[0]]
    for q in pts[1:-1]:
        if np.hypot(q[0]-out[-1][0],q[1]-out[-1][1])>.03 and np.hypot(q[0]-pts[-1][0],q[1]-pts[-1][1])>.03: out.append(q)
    return out+[pts[-1]]
def put(k,l):
    p=px(l);RV[k][0]=p.tolist();RV[k][2:]=[float(z) for z in(p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max())]
NEW={};sink=[]   # the new parts, and the lines along which the ground must fall
for k,target in WAYS.items():
    l=line(k);end=l[-1];stops=[tuple(end),*VIA.get(k,[])]
    cells=[cell(end)]
    for q in stops[1:]: cells.append(cell(q))
    cells+=route(stops[-1],target)[1:]
    way=np.array([end]+[mid(c) for c in cells[1:]]);way[:,0]=near360(way[:,0],end[0])
    if isinstance(target,int):
        t=line(target);t=dense(t,.01);t[:,0]=near360(t[:,0],way[-1,0]);way[-1]=t[np.argmin([km(q,way[-1]) for q in t])]
    if len(way)>3: way[1:-1]=gaussian_filter1d(way,1.5,axis=0,mode='nearest')[1:-1]
    new=wind(clean(way.tolist()),k) if len(way)>2 else dense(way,.02)
    NEW[k]=new;sink.append(new);put(k,np.concatenate([l,new[1:]]));print('river',k,'goes on',round(sum(km(a,b) for a,b in zip(new,new[1:]))),'km to',target)
# the Vell begins in the Mere
old=line(0);west=wind([*BOSTRE,tuple(old[0])],34);NEW['vell']=west;put(0,np.concatenate([west,old[1:]]))
b=int(np.argmin([km(q,(12.95,-7.8)) for q in west]));sink[list(WAYS).index(0)]=west[b:]
# a river that passes its lake turns into it
STUB={}
for k,q in SHORT.items():
    l=line(k);i=int(np.argmin([km(p,q) for p in l]));STUB[k]=np.array([p for p in l[i:] if km(p,q)>9 and p[1]<q[1]-.03]);new=wind([tuple(l[i]),q],k);NEW[k]=new;sink.append(new);put(k,np.concatenate([l[:i],new]));print('river',k,'turns into its lake')
json.dump(RV,open('rivers.json','w'))
# the ground sinks where a new part would climb, but not below the water beside it
lk=nd.label(land==6,structure=np.ones((3,3)))[0];level=np.full(lk.max()+1,-np.inf)
level[1:]=nd.median(h,lk,np.arange(1,lk.max()+1))+1
hold=np.stack([np.roll(level[lk],(a,b),(0,1)) for a in(-1,0,1) for b in(-1,0,1)]).max(0);hold[land==13]=np.maximum(hold[land==13],-18)
target=np.full(h.shape,np.inf)
for l in sink:
    q=dense(l);q[:,0]=(q[:,0]+180)%360-180;z=np.minimum.accumulate(height(q));cut=height(q)-z>1;print('deepest cut, m',int((height(q)-z).max()))
    for a,t in zip(q[cut],z[cut]):
        for c in four(a): target[c]=min(target[c],t)
bank=np.isfinite(target)&~np.isin(land,[4,5,6]);was=h.copy()   # only the cells under the new line: the sides of the valley stay
for c in on: bank[c]=False                                          # and so does the ground under the rivers that were there
h[bank]=np.round(np.minimum(h[bank],np.maximum(target[bank],hold[bank])))
print('cells lower',int((h<was).sum()),'most, m',int((was-h).max()))
v=(h+4000).astype(int);im[...,0]=v>>8;im[...,1]=v&255;Image.fromarray(im).save('../page/height.png',optimize=True)
# the pictures of the ground
def ink(l,w,hh,ox,oy,d,wide):
    a=Image.new('L',(w*4,hh*4));q=[(float(((x+180)*d-ox)*4),float(((90-y)*d-oy)*4)) for x,y in l];dr=ImageDraw.Draw(a)
    for j in range(len(q)-1): dr.line(q[j:j+2],fill=255,width=max(2,round(wide*4)),joint='curve')
    return np.asarray(a.resize((w,hh),Image.BOX))/255.
def paint(l,change,pad):
    """changes each picture that holds the line l"""
    l=l.copy();l[:,0]-=360*math.floor((l[:,0].min()+180)/360)
    for lv in(3,2,1,0):
        d=2048*2**lv/360;sc=2**(lv-3);x0,x1=int((l[:,0].min()+180)*d-pad*sc-8),int((l[:,0].max()+180)*d+pad*sc+8);y0,y1=int((90-l[:,1].max())*d-pad*sc-8),int((90-l[:,1].min())*d+pad*sc+8)
        n=2**(lv+1);tiles={(tx,ty):np.asarray(Image.open(f'../page/t/{lv}_{tx%n}_{ty}.webp').convert('RGB')).astype('f4') for tx in range(x0//2048,x1//2048+1) for ty in range(y0//2048,y1//2048+1)}
        box=np.zeros((y1-y0,x1-x0,3),'f4');parts=[]
        for (tx,ty),t in tiles.items():
            u0,u1,v0,v1=max(x0,tx*2048),min(x1,tx*2048+2048),max(y0,ty*2048),min(y1,ty*2048+2048)
            a,c=(slice(v0-ty*2048,v1-ty*2048),slice(u0-tx*2048,u1-tx*2048)),(slice(v0-y0,v1-y0),slice(u0-x0,u1-x0));box[c]=t[a];parts.append((tx,ty,a,c))
        box=change(box,lambda wide:ink(l,x1-x0,y1-y0,x0,y0,d,wide)[...,None],sc)
        for tx,ty,a,c in parts:
            t=tiles[tx,ty].copy();t[a]=box[c];Image.fromarray(np.clip(np.round(t),0,255).astype('u1')).save(f'../page/t/{lv}_{tx%n}_{ty}.webp',quality=86,method=5);print('picture',lv,tx%n,ty)
def river(wide):   # the river and the green ground beside it, as in version 30
    def change(box,line,sc):
        a=line(wide*sc);g=np.clip(gaussian_filter(a[...,0],6*sc)[...,None]*2.2,0,.35)
        box=box*(1-g)+np.array([72,96,52])*g;return box*(1-a*.85)+np.array([56,112,118])*a*.85
    return change
def erase(box,line,sc):   # the ground just east of the old line takes its place
    a=np.clip(gaussian_filter(line(14*sc)[...,0],2*sc)*1.6,0,1)[...,None];return box*(1-a)+np.roll(box,-int(round(30*sc)),1)*a
for k,l in STUB.items(): paint(l,erase,40)
for k,l in STUB.items():   # the river again where it turns
    q=dense(line(k),.01);paint(q[[km(x,l[0])<12 for x in q]],river(RV[k][1][1]*.8),20)
for k,l in NEW.items(): paint(l,river(4.4 if k=='vell' else RV[k][1][1]),20)
# page/data.js: the lines of the named rivers, and the heights of places on lower ground
s=open('../page/data.js').read()
V=json.loads(re.search(r'const RIVERS=(.*?);\n',s,re.S)[1])
rad=lambda l:[[math.radians(x),math.radians(y)] for x,y in l]
thin=lambda l:[*l[:-1:16],l[-1]]
for r in V:
    if r['n']=='Vell': r['q']=rad(thin(NEW['vell']))+r['q']+rad(thin(NEW[0])[1:])
    if r['n']=='Lorn': r['q']=r['q']+rad(thin(NEW[1])[1:])
s,n=re.subn(r'const RIVERS=.*?;\n',lambda m:'const RIVERS='+json.dumps(V,ensure_ascii=False,separators=(',',':'))+';\n',s,flags=re.S);assert n==1
P=json.loads(re.search(r'const PLACES=(.*?);\n',s,re.S)[1])
for p in P:
    q=np.array([(p['x'],p['y'])]);z=height(q)[0];new=h.copy();h[:]=was;o=height(q)[0];h[:]=new
    if abs(z-o)>=1: print('lower place',p['n'],int(round(o)),'->',int(round(z)))
open('../page/data.js','w').write(s)
