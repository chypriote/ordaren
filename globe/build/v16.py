# Version 16: the roads follow the rivers and pass the villages (2026-12-27).
# Run it once in globe/build, on the files of version 15: python3 v16.py
# roads16.json holds the new line of each road, by its number in places.json. This script puts the lines in, moves the inns and outposts to them,
# and makes the footpaths beside them again: people walk from a village straight to the road and share the same path.
import heapq,json,math,re
import numba as nb,numpy as np
from PIL import Image
from scipy.ndimage import label
from scipy.spatial import cKDTree
import patois
Z=json.load(open('places.json'));R=Z['roads'];P={p['n']:[p['x'],p['y']] for p in Z['places']}
NEW={int(k):v for k,v in json.load(open('roads16.json')).items()};QUIET,LORN,NORTH=NEW.pop(103),NEW.pop(104),NEW.pop(105);OLD={i:R[i]['p'] for i in NEW}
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
# 1. the lines, and the length of each part. A road that leaves another road counts from its first town, along the other road
FORK={4:[3],31:[26],86:[58],87:[42],88:[39],89:[43,56],90:[11],91:[11,90],92:[11,90,91]}
for i,q in NEW.items(): R[i]['p']=q
for i,f in FORK.items():
    if i not in NEW: continue
    p=R[i]['p'];o=R[f[-2] if i==89 else f[-1]]['p'];q=o[near(o,p[0])]
    if q!=p[0]: p.insert(0,q)
part=lambda i,a,b:(lambda p:L(p[min(near(p,a),near(p,b)):max(near(p,a),near(p,b))+1]))(R[i]['p'])
for i in NEW:
    r=R[i];p=r['p'];v=r['v']
    if i==89: f=p[0];s=[part(43,P[r['a']],f),L(p)+part(56,p[-1],P[r['b']])]
    elif i in FORK:
        f=[R[j]['p'][0] for j in [*FORK[i][1:],i]];g=FORK[i];s=[part(g[0],P[r['a']],f[0])];rest=sum(part(j,f[k],f[k+1]) for k,j in enumerate(g[1:]))
        st=[f[-1]]+[P[x] for x in v if x!='the fork']+[P[r['b']]];k=[near(p,q) for q in st];l=[L(p[a:b+1]) for a,b in zip(k,k[1:])];l[0]+=rest;s+=l
        if i==92: s[-1]+=part(47,p[-1],P[r['b']])
    else: k=[0]+[near(p,P[x]) for x in v]+[len(p)-1];s=[L(p[a:b+1]) for a,b in zip(k,k[1:])]
    s=[r10(x) for x in s];assert min(s)>0,(i,s);print(i,patois.say(r['n']) or '-',[patois.say(x) for x in(r['a'],*v,r['b'])],r['s'],'->',s);r['s'],r['km']=s,sum(s)
# 2. inns and outposts stood on the old lines. They keep their share of the way, and stand where a stream or a village is near
VIL=Z['vil'];places=Near(list(P.values()));homes=Near([v[:2] for v in VIL if v[2] not in(0,3,11,12,13)]);brook=Near([(x*360/4096-180,90-y*180/2048) for r in json.load(open('rivers.json')) for x,y in r[0]])
KEEP=[(-31.5,-29.22)]   # the inn at Bimagro, where Famashon leaves Salcassen
oldn={i:Near(thick(p)) for i,p in OLD.items()};newn={i:Near(thick(p)) for i,p in NEW.items()};fix=Near([q for i,r in enumerate(R) if i not in NEW and r['k'] in 'rmcf' for q in thick(r['p'])])
job={}
for v in VIL:
    if v[2] not in(0,11) or places(v)<12 or Near(KEEP)(v)<3 or fix(v)<6: continue
    d,i=min((n(v),i) for i,n in oldn.items())
    if d<14: job.setdefault(i,[]).append(v)
gone=[];took=[tuple(q) for q in KEEP]+[tuple(v[:2]) for v in VIL if v[2] in(0,11) and not any(v is u for l in job.values() for u in l)]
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
# the quiet road from Ruvalda to Zommar goes along the north rivers. Villages have paths to it, but it has no inn
n=r10(L(QUIET));R.append(dict(n='',o='',k='r',km=n,a='Mirello',b='Palumo',v=[],s=[n],p=QUIET,d='Few travellers take this road along the north rivers. It is longer than the great road, and it has no inn. Smugglers use it, because nobody watches it, and bandits wait there.'));NEW[103]=QUIET
f=[r10(part(40,P['Tizora'],NORTH[0])),r10(L(NORTH))];VOSP=dict(n='',o='',k='r',km=sum(f),a='Tizora',b='Sombrand',v=['the fork'],s=f,p=NORTH);NEW[105]=NORTH
# 3. footpaths, on a grid of 8192 cells around the world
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
FARM=[v for v in VIL if v[2]!=0];nf=Near([v[:2] for v in FARM]);moved=Near([q for i,p in OLD.items() for q in thick(p) if newn[i](q)>3]);way=Near([q for r in [*R,VOSP] for q in thick(r['p'],3)]);G=Near(gone);newall=Near([q for p in NEW.values() for q in thick(p,3)])
def drop(p):
    a,b=p[0],p[-1]
    if newall(a)<32 and newall(b)<32: return True
    return any((moved(e)<4 or G(e)<4) and nf(e)>1.5 and places(e)>1.5 and way(e)>3 for e in(a,b))
fp=[p for p in Z['fp'] if not drop(p)];print('footpaths gone',len(Z['fp'])-len(fp))
big,net,good=start([r['p'] for r in [*R,VOSP] if r['k'] in 'rmcf'],fp)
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
# 4. the water way on the Lorn, a road of kind "b". It lies on the river
n=r10(L(LORN));R.append(dict(n='',o='',k='b',km=n,a='Lirova',b='Corenna',v=[],s=[n],p=LORN))
# the road to Vosperse leaves the way from Foscar to Selmarc at the last village before the hills
R.append(VOSP)
json.dump(Z,open('places.json','w'),ensure_ascii=False)
def steps(p):
    q=[(round(x*100),round(y*100)) for x,y in p];o=list(q[0])
    for a,b in zip(q,q[1:]): o+=[(b[0]-a[0]+18000)%36000-18000,b[1]-a[1]]
    return o
J=lambda o:patois.say(json.dumps(o,ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read()
for k,v in dict(ROADS=J(R),VILLAGES=J([[round(x*20),round(y*20),t] for x,y,t in VIL]),PATHS=J([steps(p) for p in fp])).items():
    s,n=re.subn(rf'const {k}=.*?;\n',lambda m:f'const {k}={v};\n',s,count=1,flags=re.S);assert n
open('../page/data.js','w').write(s)
