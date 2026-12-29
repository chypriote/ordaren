# Version 20, step 2: all western roads go to the bridge of Foscar, Vassarn moves up the Sarn, and no old footpath stays (2026-12-27).
# Run it once in globe/build, after v20.py: python3 v20b.py
# roads20.json holds the new lines by the number of the road in places.json, the two roads that go away, and the two new roads of Vassarn.
# The inns, villages and fields move as in version 19, so this script runs these steps of v19.py again.
import csv,heapq,json,math,re,sys
import numba as nb,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
import patois
Z=json.load(open('places.json'));R=Z['roads'];N20=json.load(open('roads20.json'));DEG=20000/360;say=patois.say;PN={p['n']:p for p in Z['places']}
dx=lambda a,b:(a[0]-b[0]+540)%360-180
km=lambda a,b:DEG*math.hypot(dx(a,b)*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])
L=lambda p:sum(km(a,b) for a,b in zip(p,p[1:]));r10=lambda x:round(x/10)*10.
uv=lambda q:(lambda a,b:np.stack([np.cos(b)*np.cos(a),np.cos(b)*np.sin(a),np.sin(b)],1)*10000/math.pi)(*np.radians(np.asarray(q,float).reshape(-1,2)).T)
near=lambda p,q:min(range(len(p)),key=lambda i:km(p[i],q))
def thick(p,s=2.):
    o=[]
    for a,b in zip(p,p[1:]):
        n=max(1,int(km(a,b)/s));d=dx(b,a);o+=[((a[0]+d*i/n+180)%360-180,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    return o+[tuple(p[-1])]
STEP=dict(re.findall(r'(?ms)^# (\d)\. [^\n]*\n(.*?)(?=^# \d\. |\Z)',open('v19.py').read()))
def cut(s,a,b): assert s.count(a)==1,a;return s.replace(a,b)
# 1. Vassarn stands where the rapids of the Sarn end, with a ford to the west. The monks move with it
PN['Veltra'].update(x=-28.2,y=24.0,h=340,k='County below the rapids of the river Sarn',l=['Farming and trade','The rapids of the Sarn end here, so boats can start. Below the rapids is a ford, where the carts from the west cross.','People farm along the river, build boats, and send wood, hides and pepper down to Foscar. They bring salt and metal tools to the Olmiri of Pluvisem.'])
PN['Levot'].update(x=-28.11,y=24.02,h=340,l=['People give up goods','No boats come when the water is low, and an inn stood empty for a large part of the year.','The monks took the inn, and poor people sleep there for nothing.'])
PN['Tizora'].update(h=200);PN['Tizora']['l'][2]='People farm between the groups of trees, burn charcoal from the old roots, and trade. The duke pays for the stone bridge over the Sarn, and takes a toll from the boats that unload there.'
P={n:(p['x'],p['y']) for n,p in PN.items()}
# 2. the roads
OLD=[[list(q) for q in r['p']] for r in R];CH=set(map(int,N20['lines']))|{42,43,56}   # the last three follow the Sarn, which is longer now
for i,p in N20['lines'].items(): R[int(i)]['p']=p
for i,r in enumerate(R):
    if r['a']=='Veltra': r.update(a='Tizora',v=[x for x in r['v'] if x!='Tizora'])
    if r['b']=='Veltra': r.update(b='Tizora')
for i in sorted(CH):
    r=R[i];st=[x for x in r['v'] if x in P]
    if len(st)<len(r['v']): continue   # it starts at a fork
    k=[0]+[near(r['p'],P[x]) for x in st]+[len(r['p'])-1];s=[r10(L(r['p'][a:b+1])) for a,b in zip(k,k[1:])]
    if s!=r['s'] and (len(s)!=len(r['s']) or abs(sum(s)-r['km'])>=max(20,.01*sum(s))): print(i,say(r['n']) or '-',say(r['a']),st and list(map(say,st)) or '',say(r['b']),r['s'],'->',s);r['s'],r['km']=s,sum(s)
f=R[87]['p'];r=R[43]['p'];q=R[56]['p'];R[87]['s']=[r10(L(r[:near(r,f[0])+1])),r10(L(f)+L(q[near(q,f[-1]):]))];R[87]['km']=sum(R[87]['s']);print('fork to Valmor',R[87]['s'])
gone=set(N20['gone']);NOW=[i for i in range(len(R)) if i not in gone];far=[i for i in NOW if i in CH and abs(L(OLD[i])-L(R[i]['p']))>60];OLD=[OLD[i] for i in NOW];CHG=[NOW.index(i) for i in far];R[:]=[R[i] for i in NOW];BIG=[r['k']=='r' for r in R]
ra=next(r['p'] for r in R if r['n'] and r['a']=='Lirand' and r['b']=='Tizora');fo=next(r['p'] for r in R if r['a']=='Tizora' and r['b']=='Lignara' or r['a']=='Tizora' and say(r['b'])=='Selmarc')
for r in N20['new']:
    o=ra if r['a']=='Lirand' else fo;s=[r10(L(o[:near(o,r['p'][0])+1])),r10(L(r['p']))];R.append(dict(n='',o='',k='r',km=sum(s),a=r['a'],b=r['b'],v=r['v'],s=s,p=r['p']));print('new',say(r['a']),'fork',say(r['b']),s)
q=np.array(json.load(open('rivers.json'))[2][0]);q=np.stack([(q[:,0]+.5)*360/4096-180,90-(q[:,1]+.5)*180/2048],1).round(3).tolist();q=q[near(q,P['Veltra']):near(q,P['Tizora'])+1]
R.append(dict(n='',o='',k='b',km=r10(L(q)),a='Veltra',b='Tizora',v=[],s=[r10(L(q))],p=q));print('boats',r10(L(q)))
if 'roads' in sys.argv: json.dump(Z,open('/tmp/v20roads.json','w'));sys.exit()
# 3 to 5. inns, villages and fields
exec(cut(cut(STEP['3'],"[*range(len(OLD),len(R)),1,27,28,36]","[*range(len(OLD),len(R)),*CHG]"),"    elif i==1: lost+=1;continue\n",""))
exec(cut(cut(STEP['4'],"+[((109.,19.,99),(GI['x'],GI['y'],99))]   # Girest too",""),"/tmp/v19b.json","/tmp/v20b.json"))
exec(STEP['5'])
# 6. all footpaths again. The village that is nearest to the roads and paths comes first, and its path ends where it meets them. So no path crosses a road, and no path lies beside another one.
# A camp or a place apart gets a path only if it had one: people live there for some months, or they hide. The Sorenai have a net of their own
a,b=STEP['6'].split("net=np.zeros((H,W),bool);spot={}")
exec(a);out=b[b.index("def steps(p):"):]
C_+=wet*60   # around a lake, not through it
VIL=Z['vil'];had=cKDTree(uv([q for p in Z['fp'] for q in(p[0],p[-1])]));walked=lambda q:had.query(uv(q[:2]))[0][0]<3
def grow(live,lines,reach):
    """footpaths from each of these places to the lines, or to the paths of the others. A group without a road starts from its own middle"""
    net=np.zeros((H,W),bool);spot={};live=[tuple(v[:2]) for v in live];U=uv(live);fp=[];alone=[]
    def lay(p,s=1.2):
        for q in thick(p,s): c=cell(q);net[c]=1;spot.setdefault(c[0]*W+c[1],q)
    for p in lines: lay(p)
    D=cKDTree(uv([q for p in lines for q in thick(p)])).query(U)[0] if lines else np.full(len(live),1e9);left=np.ones(len(live),bool)
    while left.any():
        i=int(np.argmin(np.where(left,D,1e9)))
        if D[i]>reach:   # nothing in reach: the place with the most neighbours is the start
            k=np.where(left)[0];d=np.linalg.norm(U[k][:,None]-U[k][None],axis=2);i=int(k[np.argmin(-(d<reach).sum(1)+d.clip(0,reach).mean(1)/1e5)]);left[i]=0;lay([live[i],live[i]]);alone.append(live[i]);D=np.minimum(D,np.linalg.norm(U-U[i],axis=1));continue
        left[i]=0;v=live[i]
        if D[i]<2.5: continue
        c=cell(v);q=walk(C_,HF,net,net,c[0]*W+c[1],reach*4,cs,*buf)
        if q[0]<0: print('no way for',v);alone.append(v);lay([v,v]);D=np.minimum(D,np.linalg.norm(U-U[i],axis=1));continue
        g_=np.array([ll(c) for c in q[::-1]]);g_[:,0]=g_[0,0]+(g_[:,0]-g_[0,0]+540)%360-180;g_[0]=v[0]+(360 if g_[0,0]-v[0]>180 else -360 if g_[0,0]-v[0]<-180 else 0),v[1]
        z=spot.get(q[0]) or ll(q[0]);e=np.array([g_[-1,0]+dx(z,((g_[-1,0]+180)%360-180,0)),z[1]]);g_[-1]=e
        for _ in range(6):
            if len(g_)>2: g_[1:-1]=(g_[:-2]+2*g_[1:-1]+g_[2:])/4
        m=max(2,int(L(g_.tolist())/8)+1);g_=g_[np.unique(np.linspace(0,len(g_)-1,m).round().astype(int))]
        p=[[round((float(x)+540)%360-180,2),round(float(y),2)] for x,y in g_];p=[p[0]]+[y for x,y in zip(p,p[1:]) if x!=y]
        if len(p)<2: continue
        lay(p);fp.append(p);D=np.minimum(D,cKDTree(uv(thick(p,3.))).query(U)[0])
    print('places',len(live),'paths',len(fp),'km',round(sum(map(L,fp))),'starts of a group, or alone',len(alone));return fp
at=lambda *k:[(p['x'],p['y']) for p in Z['places'] if p['t'] in k]
OND=[v for v in VIL if v[2] in(1,2,4,5,14,15,16)]+at('monastery','temple','town','farm','fort')+[v for v in [v for v in VIL if v[2] in(6,7,8)]+at('mine','stilt') if walked(v)]
SOR=[v for v in VIL if v[2] in(9,10)]+[q for q in at('clan','soren','ruin') if walked(q)]
fp=grow(OND,[r['p'] for r in R if r['k'] in 'rwomcfp'],1500.);so=grow(SOR,[r['p'] for r in R if r['k'] in 'sp'],600.);print('footpaths',len(Z['fp']),'->',len(fp)+len(so));fp+=so;Z['fp']=fp
json.dump(Z,open('places.json','w'),ensure_ascii=False)
exec(out)
