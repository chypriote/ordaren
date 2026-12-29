# Version 18: a dry valley west of Valmor, new lines for seven roads, and Brascalon from Picendre to Zommar (2026-12-27).
# Run it once in globe/build, on the files of version 17: python3 v18.py
# An old river cut a valley through the two ridges west of Valmor. The script lowers the ground there, in the pictures and in height.png.
# roads18.json holds the new line of each road, by its number in places.json. The inns move with the lines, and the villages beside them get new footpaths.
# Brascalon between Picendre and Lacaten becomes a small path, and the water way on the Lorn goes on to Piassut. Colsass belongs to Luctarond. No order guards Vosperse, Bomola and the road between Donselva and Bomola.
import heapq,json,math,re
import numba as nb,numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter,label,map_coordinates
from scipy.spatial import cKDTree
import patois
Z=json.load(open('places.json'));R=Z['roads'];P={p['n']:[p['x'],p['y']] for p in Z['places']}
NEW={int(k):v for k,v in json.load(open('roads18.json')).items()};EAST=NEW.pop(106);OLD={i:R[i]['p'] for i in NEW}
# 1. the dry valley: longitude, latitude and height of its floor
D=20000/360
AX=[(-39.25,-16.75,1230),(-38.55,-16.25,1330),(-37.75,-16.1,1395),(-37.0,-16.3,1375),(-36.2,-16.2,1350),(-35.1,-16.55,1340),(-34.2,-16.45,1320),(-33.45,-16.75,1270),(-32.85,-16.65,1170),(-32.4,-16.2,1060),(-32.05,-16.02,1005)]
A=np.array(AX);cs=np.cos(np.radians(-16.3));t=np.r_[0,np.cumsum(np.hypot(np.diff(A[:,0])*cs,np.diff(A[:,1])))]*D;u=np.arange(0,t[-1],1.5)
ax=np.stack([PchipInterpolator(t,A[:,0])(u),PchipInterpolator(t,A[:,1])(u)],1);rs=np.random.RandomState(3)
wob=lambda k:(lambda a:a/a.std())(gaussian_filter(rs.randn(len(u)),k));e=np.minimum(1,np.minimum(u,u[-1]-u)/40);ax[:,1]+=wob(9)*3.2/D*e;ax[:,0]+=wob(9)*2/D*e
fl=PchipInterpolator(t,A[:,2])(u);T=cKDTree(np.stack([ax[:,0]*cs,ax[:,1]],1)*D);side=np.stack([7+2.5*wob(12)*.5,7+2.5*wob(12)*.5],1)
def valley(lo,la,h):
    d,k=T.query(np.stack([lo*cs,la],-1)*D,distance_upper_bound=60);far=np.isinf(d);k=np.where(far,0,k);d=np.where(far,1e3,d);w=np.clip(side[k,0],4,11)
    v=fl[k]+np.clip(d-w*.55,0,None)**1.25*9.5   # flat floor, then steeper sides
    s=70.;n=-s*np.logaddexp(-h/s,-np.where(far,9e3,v)/s)  # soft minimum
    n=np.where(d<48,h+(n-h)*np.clip((48-d)/12,0,1),h);return np.minimum(n,h),d
def shade(h,px,c):
    gy=np.gradient(h,axis=0)*px;gx=np.gradient(h,axis=1)*px/c;q=.0085/1.831;return (.72+(gx+gy)*.6*q*1.9)/np.sqrt(1+(gx*gx+gy*gy)*q*q*.55)
def paint(img,lo,la,h0,h1,d,lv):
    f=2.**(lv-3);r=np.clip(shade(h1,f,.96)/shade(h0,f,.96),.62,1.5)[...,None];m=np.clip((h0-h1)/160,0,1)[...,None];sm=np.stack([gaussian_filter(img[...,k],7*f) for k in range(3)],-1)
    flo=np.clip((13-d)/6,0,1)[...,None]*m;c=img*(1-.55*flo)+sm*.55*flo
    c=c*(1-.28*m)+np.array([133,136,78.])*.28*m;c=c*r;return c*(1-.22*flo)+np.array([104,124,64.])*.22*flo
im=np.asarray(Image.open('../page/height.png')).copy();hp=im[...,0]*256.+im[...,1]-4000;d=im.shape[1]/360
box=lambda d:(int(139*d),int(149.5*d),int(104*d),int(109.5*d))   # around the valley, in pixels: from the west, to the east, from the north, to the south
grid=lambda x0,x1,y0,y1,d:np.meshgrid((np.arange(x0,x1)+.5)/d-180,90-(np.arange(y0,y1)+.5)/d)
for lv in(3,2,1,0):
    k=2048*2**lv/360;X0,X1,Y0,Y1=box(k)
    for tx in range(X0//2048,X1//2048+1):
        for ty in range(Y0//2048,Y1//2048+1):
            x0,x1,y0,y1=max(X0,tx*2048),min(X1,tx*2048+2048),max(Y0,ty*2048),min(Y1,ty*2048+2048);lo,la=grid(x0,x1,y0,y1,k);z=map_coordinates(hp,[(90-la)*d-.5,(lo+180)*d-.5],order=3);n,far=valley(lo,la,z)
            t=np.asarray(Image.open(f'../page/t/{lv}_{tx}_{ty}.webp').convert('RGB')).astype('f4').copy();s=slice(y0-ty*2048,y1-ty*2048),slice(x0-tx*2048,x1-tx*2048);o=t[s].copy();q=paint(o,lo,la,z,n,far,lv);t[s]=np.where((far<48)[...,None],q,o)
            Image.fromarray(np.clip(np.round(t),0,255).astype('u1')).save(f'../page/t/{lv}_{tx}_{ty}.webp',quality=86,method=5);print('picture',lv,tx,ty)
x0,x1,y0,y1=box(d);lo,la=grid(x0,x1,y0,y1,d);s=slice(y0,y1),slice(x0,x1);n,_=valley(lo,la,hp[s]);print('deepest cut, m',float((hp[s]-n).max()));n=np.round(n).astype(int)+4000
im[s+(0,)]=n>>8;im[s+(1,)]=n&255;Image.fromarray(im).save('../page/height.png',optimize=True)
# 2. the lines, and the length of each part
dx=lambda a,b:(a[0]-b[0]+540)%360-180
km=lambda a,b:20000/360*math.hypot(dx(a,b)*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])
L=lambda p:sum(km(a,b) for a,b in zip(p,p[1:]));r10=lambda x:round(x/10)*10.
near=lambda p,q:min(range(len(p)),key=lambda i:km(p[i],q))
def thick(p,s=2.):
    o=[]
    for a,b in zip(p,p[1:]):
        n=max(1,int(km(a,b)/s));d=dx(b,a);o+=[((a[0]+d*i/n+180)%360-180,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    return o+[tuple(p[-1])]
class Near:
    """distance in km from a point to the nearest of many points"""
    def __init__(s,q): s.q=np.array(q,float).reshape(-1,2);s.t=cKDTree(s.on(s.q))
    def on(s,q): a,b=np.radians(q[:,0]),np.radians(q[:,1]);return np.stack([np.cos(b)*np.cos(a),np.cos(b)*np.sin(a),np.sin(b)],1)
    def find(s,v): d,k=s.t.query(s.on(np.array([v[:2]],float))[0]);return (2*math.asin(min(1,d/2))*20000/2/math.pi,k) if len(s.q) else (1e9,-1)
    def __call__(s,v): return s.find(v)[0]
for i in NEW:
    r=R[i];p=r['p']=NEW[i];k=[0]+[near(p,P[x]) for x in r['v']]+[len(p)-1];s=[r10(L(p[a:b+1])) for a,b in zip(k,k[1:])];print(i,patois.say(r['n']) or '-',r['s'],'->',s);r['s'],r['km']=s,sum(s)
# Brascalon goes on over the volcanoes and the narrow lava. An inn stands only where there is a stream or a village: none on the pass, none on the lava
n=r10(L(EAST));R.append(dict(n='Brashon',o='Galbrond',k='r',km=n,a='Cendrand',b='Palumo',v=[],s=[n],p=EAST,d='This road goes over a high pass between the volcanoes, and then over the young lava at its narrowest place. There it is made of stone for 330 km. The first watch built it, to reach the volcanoes from the east valleys. The pass is too steep for heavy carts of grain.'));NEW[106]=EAST
for k in(105,375,525,835,1225,1395,1590,1730):
    q=next(EAST[i] for i in range(len(EAST)) if L(EAST[:i+1])>=k);Z['vil'].append([*q,0])
# the places of the orders
for p in Z['places']:
    if p['n']=='Dorand': p.update(o='Luctarond',k='Second east stronghold of Luctarond',l=['Wells and inns','Young lava lies on both sides of the wells, at the east end of the paved road. These are the only wells there, so the order that has the road also needs the wells.','The knights guard the wells and the road. People keep inns and farm a little.'],i='09-the-knight-orders-and-the-roads/luctarond-symbol.svg')
    if p['n']=='Sombrand': p.update(o='',t='town',k='Small town in a gap of the hills',r='tranelle',l=['Inns and wood','Two roads meet in a narrow gap in the hills here, between the forest and the shore. Nobody can go around it, so travellers always stop.','People keep inns, collect dead wood at the edge of the forest and farm a little.']);p.pop('i')
    if p['n']=='Bomola': p['l'][-1]='People load rafts, fish and trade. The families that own the landing places pay a few guards.'
    if p['n']=='Cendrand': p['l'][1]+=' From here, a road goes over the volcanoes to the east valleys.'
R[1]['o']=''
# between Picendre and Lacaten, Brascalon is only a small path, so it has no inns
R[23].update(k='m',o='');far=Near([q for i,r in enumerate(R) if i!=23 and r['k']=='r' for q in thick(r['p'])]);on=Near(thick(R[23]['p']));Z['vil']=[v for v in Z['vil'] if v[2]!=0 or on(v)>8 or far(v)<20]
# the water way on the Lorn goes on from Coflens to the mouth of the river at Piassut
r=next(r for r in R if r['k']=='b');q=[((x+.5)*360/4096-180,90-(y+.5)*180/2048) for x,y in json.load(open('rivers.json'))[1][0]];q=q[near(q,r['p'][-1])+1:near(q,P['Brinella'])+1];q=[[round(a,3),round(b,3)] for a,b in [*q[3::4],q[-1]]]
r['v'],r['b']=['Corenna'],'Brinella';r['s'].append(r10(L(q)));r['km']=sum(r['s']);r['p']+=q;print('water way',r['s'])
# 3. inns and outposts stood on the old lines. They keep their share of the way, and stand where a stream or a village is near
VIL=Z['vil'];places=Near(list(P.values()));homes=Near([v[:2] for v in VIL if v[2] not in(0,3,11,12,13)]);brook=Near([(x*360/4096-180,90-y*180/2048) for r in json.load(open('rivers.json')) for x,y in r[0]])
oldn={i:Near(thick(p)) for i,p in OLD.items()};newn={i:Near(thick(p)) for i,p in NEW.items()};fix=Near([q for i,r in enumerate(R) if i not in NEW and r['k'] in 'rmcf' for q in thick(r['p'])])
job={}
for v in VIL:
    if v[2] not in(0,11) or places(v)<12 or fix(v)<6: continue
    d,i=min((n(v),i) for i,n in oldn.items())
    if d<14 and newn[i](v)>4: job.setdefault(i,[]).append(v)
gone=[];took=[tuple(v[:2]) for v in VIL if v[2] in(0,11) and not any(v is u for l in job.values() for u in l)]
for i,l in job.items():
    o,p=OLD[i],thick(NEW[i],4);
    if km(o[0],p[0])>km(o[-1],p[0]): p=p[::-1]
    # a share of the way between two stops, so that long parts without an inn stay
    st=[q for q in (P.get(x) for x in R[i]['v']) if q];a=[0]+sorted(near(o,q) for q in st)+[len(o)-1];b=[0]+sorted(near(p,q) for q in st)+[len(p)-1]
    lo=[L(o[x:y+1]) for x,y in zip(a,a[1:])]
    c=[(q,places(q)) for q in p];w=np.array([3*min(brook(q),25)+2*min(homes(q),25) for q in p])
    def share(v):
        k=near(o,v);j=next(j for j in range(len(lo)) if k<=a[j+1]);return b[j]+(b[j+1]-b[j])*L(o[a[j]:k+1])/max(1,lo[j])
    for v in sorted(l,key=share):
        t=share(v);gap=34 if v[2]==0 else 60;T=Near(took);ok=[k for k in range(len(p)) if abs(k-t)*4<130 and c[k][1]>14]
        while True:
            z=[k for k in ok if T(p[k])>gap]
            if z: break
            gap*=.7
            if gap<4: z=[near(p,v)]
        k=min(z,key=lambda k:abs(k-t)*4+w[k]);gone.append(tuple(v[:2]));took.append(p[k]);v[:2]=[round(p[k][0],2),round(p[k][1],2)]
print('inns and outposts moved',len(gone))
# 4. footpaths, on a grid of 8192 cells around the world
W,H=8192,4096;cell=lambda q:(min(H-1,int((90-q[1])*H/180)),int((q[0]+180)%360*W/360));ll=lambda c:(-180+(c%W+.5)*360/W,90-(c//W+.5)*180/H)
im=np.asarray(Image.open('../page/height.png')).astype(int);hh=(im[...,0]*256+im[...,1]-4000).astype('f4');wet=np.isin(im[...,2]>>3,(4,5,6)).repeat(4,0).repeat(4,1)
HF=np.asarray(Image.fromarray(hh).resize((W,H),Image.BICUBIC)).copy()
def dots(ls,s=1.2):
    m=np.zeros((H,W),bool)
    for p in ls:
        for q in thick(p,s): m[cell(q)]=1
    return m
rs=np.random.RandomState(4);U=np.asarray(Image.fromarray(rs.rand(H//5,W//5).astype('f4')).resize((W,H),Image.BICUBIC))
C=.7+.6*U+wet*12;del U
@nb.njit
def walk(C,HF,good,net,s,far,cs,D,pr,mark):
    H,W=C.shape;Q=[(0.,s)];D[s]=0;pr[s]=-1;mark[s]=1;t=[s];e=-1
    while len(Q):
        d,c=heapq.heappop(Q)
        if mark[c]==2: continue
        mark[c]=2
        if good[c//W,c%W]: e=c;break
        if d>far: break
        y,x=c//W,c%W;w=cs[y]
        for i in(-1,0,1):
            for j in(-1,0,1):
                a=y+i;b=(x+j)%W
                if (i==0 and j==0) or a<0 or a>=H: continue
                n=a*W+b
                if mark[n]==2: continue
                k=d+(math.hypot(i*2.44,j*2.44*w)*(C[a,b]+C[y,x])/2+abs(HF[a,b]-HF[y,x])/10)*(.4 if net[a,b] and net[y,x] else 1.)
                if mark[n]==0: D[n]=1e18;t.append(n)
                if k<D[n]: D[n]=k;pr[n]=c;mark[n]=1;heapq.heappush(Q,(k,n))
    o=[e] if e>=0 else [-1]
    while e>=0 and pr[o[-1]]>=0: o.append(pr[o[-1]])
    for n in t: mark[n]=0
    return o
@nb.njit
def flood(good,net,q):
    H,W=good.shape;Q=[c for c in q]
    while len(Q):
        c=Q.pop();y,x=c//W,c%W
        for i in(-1,0,1):
            for j in(-1,0,1):
                a=y+i;b=(x+j)%W
                if 0<=a<H and net[a,b] and not good[a,b]: good[a,b]=1;Q.append(a*W+b)
cs=np.cos(np.radians(90-(np.arange(H)+.5)*180/H));buf=np.zeros(H*W),np.zeros(H*W,np.int64),np.zeros(H*W,np.uint8)
live=[(v[0],v[1]) for v in VIL if v[2] not in(0,3,8,11,12,13)]+[(p['x'],p['y']) for p in Z['places'] if p['t'] in('monastery','temple','clan','town','farm','ruin','mine')]
def start(roads,fp):
    big=dots(r for r in roads);net=big|dots(fp);l,_=label(net,np.ones((3,3)));l=l.astype('i4');k=np.zeros(l.max()+1,bool);k[np.unique(l[big])]=1;k[0]=0;return big,net,k[l]
at=lambda g,v:(lambda c:bool(g[max(0,c[0]-1):c[0]+2,np.arange(c[1]-1,c[1]+2)%W].any()))(cell(v))
_,_,g0=start([OLD.get(i,r['p']) for i,r in enumerate(R) if r['k'] in 'rmcf'],Z['fp']);had=[v for v in live if at(g0,v)];del g0
FARM=[v for v in VIL if v[2]!=0];nf=Near([v[:2] for v in FARM]);moved=Near([q for i,p in OLD.items() for q in thick(p) if newn[i](q)>3]);way=Near([q for r in R for q in thick(r['p'],3)]);G=Near(gone);newall=Near([q for p in NEW.values() for q in thick(p,3)])
def drop(p):
    a,b=p[0],p[-1]
    if newall(a)<32 and newall(b)<32: return True
    return any((moved(e)<4 or G(e)<4) and nf(e)>1.5 and places(e)>1.5 and way(e)>3 for e in(a,b))
fp=[p for p in Z['fp'] if not drop(p)];print('footpaths gone',len(Z['fp'])-len(fp))
big,net,good=start([r['p'] for r in R if r['k'] in 'rmcf'],fp)
todo=sorted((way(v),v) for v in had);n=0
for _,v in todo:
    if at(good,v): continue
    c=cell(v);q=walk(C,HF,good,net,c[0]*W+c[1],900.,cs,*buf)
    if q[0]<0: print('no way for',v);continue
    g=np.array([ll(c) for c in q[::-1]]);g[:,0]=g[0,0]+(g[:,0]-g[0,0]+540)%360-180;g[0]=v
    for _ in range(6):
        if len(g)>2: g[1:-1]=(g[:-2]+2*g[1:-1]+g[2:])/4
    e=((g[-1,0]+180)%360-180,g[-1,1]);k,z=way.find(e)
    if k<4: z=way.q[z];g[-1]=[g[-1,0]+dx(z,e),z[1]]
    m=max(2,int(L(g.tolist())/8)+1);g=g[np.unique(np.linspace(0,len(g)-1,m).round().astype(int))]
    p=[[round((float(x)+540)%360-180,2),round(float(y),2)] for x,y in g];fp.append(p);n+=1
    w=sorted({a*W+b for a,b in map(cell,thick(p,1.2))}|set(q))
    for c in w: net[c//W,c%W]=1;good[c//W,c%W]=1
    flood(good,net,np.array(w))
print('footpaths new',n,'all',len(fp),'cut off',sum(not at(good,v) for v in had));Z['fp']=fp
json.dump(Z,open('places.json','w'),ensure_ascii=False)
def steps(p):
    q=[(round(x*100),round(y*100)) for x,y in p];o=list(q[0])
    for a,b in zip(q,q[1:]): o+=[(b[0]-a[0]+18000)%36000-18000,b[1]-a[1]]
    return o
J=lambda o:patois.say(json.dumps(o,ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read()
for k,v in dict(PLACES=J(Z['places']),ROADS=J(R),VILLAGES=J([[round(x*20),round(y*20),t] for x,y,t in VIL]),PATHS=J([steps(p) for p in fp])).items():
    s,n=re.subn(rf'const {k}=.*?;\n',lambda m:f'const {k}={v};\n',s,count=1,flags=re.S);assert n
open('../page/data.js','w').write(s)
