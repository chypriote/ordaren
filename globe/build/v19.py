# Version 19: five new roads, Girest at the meeting of two rivers, each road drawn once, villages beside the roads and the water, and all footpaths again (2026-12-27).
# Run it once in globe/build, on the files of version 18: python3 v19.py
# roads19.json holds the lines of the five new roads, and the new lines of old roads by their number in places.json: Tabui to Durrive (64), Donselva to Vassarn (1) and the three roads of Girest (27, 28, 36).
import csv,heapq,json,math,re,sys
import numba as nb,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,label
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
import patois
Z=json.load(open('places.json'));R=Z['roads'];GI=next(p for p in Z['places'] if p['n']=='Ardeno');GI.update(x=103.72,y=27.1,h=267,l=['Farming','Two large rivers meet here, and the city stands on dry ground above them. The soil around the dead cones to the south and the east is good. Settlers from the west side of the valleys stayed here.','People farm the river banks and the terraces of the cones, and trade.']);P={p['n']:(p['x'],p['y']) for p in Z['places']};N19=json.load(open('roads19.json'));DEG=20000/360;say=patois.say
Z['vil'].append([103.74,27.06,12])   # a busy road and a large river: Girest keeps a stone bridge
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
dist=lambda a,b:cKDTree(uv(b)).query(uv(a))[0]
# travellers think that Grassaut is dead. Only the path from Fincrev still goes there. The camps on the old path to Luscet get footpaths
LOST=[R.pop(i)['p'] for i in(74,72)]
p=next(p for p in Z['places'] if p['n']=='Gorlana');p.update(k='Lost town at the great falls',l=['Nobody comes from there','A large river falls from the cold land into the crevices. People looked for stones here, because the water opened the rock.','Travellers say that a flood took the town, and nobody goes there to look.'])
# Porsenza has no knights anymore, and Salcassen ends at Bimagro: small paths go on to Porsenza and Sorenamai
p=next(p for p in Z['places'] if p['n']=='Selmand');p.pop('i');p.update(t='town',k='Old harbour at the Dry Sea',o='',l=['Farming and old metal','It stands where the steppe ends and the Dry Sea starts. It was a harbour, before the sea died.','About 50 people live here. They farm a little, bring old metal from the seabed, and live in peace with the Sorenai. Sometimes they trade with them in the ruins of Sorenamai.'])
OLD=[[list(q) for q in r['p']] for r in R];BIG=[r['k']=='r' for r in R]
r=R[11];k=near(r['p'],P['Bimagro']);R.append(dict(n='',o='',k='m',km=1650.,a='Bimagro',b='Selmand',v=[],s=[1650.],p=r['p'][k:]));OLD.append(r['p'][k:]);BIG.append(False);r.update(b='Bimagro',p=r['p'][:k+1],km=400.,s=[400.]);R[12].update(n='',o='',k='m')
# 1. the new roads
for i,p in N19['lines'].items(): R[int(i)]['p']=p
R[1].update(v=[],b=N19['b1'])   # carts go from Donselva to the crossroad with Nova Shon, and on to Vassarn. A small path over the mountain and along the river joins it at the crossroad. The road from Foscar to Vosperse goes on to Bomola
for r in N19['new']: R.append(dict(n=r.get('n',''),o='',k=r.get('k','r'),km=r.get('km',0),a=r['a'],b=r['b'],v=[],s=[r.get('km',0)],p=r['p']))
# 2. where two roads go side by side, both use one line: the line of the road that an order guards, or that has more carts. globe.js draws each piece once
carts={}
for r in csv.DictReader(open('../../wiki/numbers/roads.csv')): carts[r['road'],r['from'],r['to']]=int(r['grain_carts_toward_the_mere_in_a_year'])+int(r['other_carts_both_ways_in_a_year'])
rank=lambda i:('rwmcfpob'.index(R[i]['k']),not R[i]['o'],-carts.get((say(R[i]['n']),say(R[i]['a']),say(R[i]['b'])),0),i)
order=sorted((i for i,r in enumerate(R) if r['k'] in 'rwmcfpo'),key=rank);done=[]
def runs(m):
    m=np.r_[False,m,False].astype(int);d=np.diff(m);return list(zip(np.where(d==1)[0],np.where(d==-1)[0]))
def merge(p):
    """the line p, with the lines in done where it stays beside them"""
    q=thick(p,2.);u=uv(q);t=np.r_[0,np.cumsum([km(a,b) for a,b in zip(q,q[1:])])];D=np.array([T.query(u,distance_upper_bound=30)[0] for T,_ in done]);out=[];i=0
    if not len(D): return p
    ok=D<9
    for k in range(len(D)):
        for a,b in runs(~ok[k]):
            if a>0 and b<len(q) and t[b-1]-t[a]<40 and D[k,a:b].max()<18: ok[k,a:b]=True   # a short part farther away does not end the common line
    while i<len(q):
        best=None
        for k in range(len(D)):
            if ok[k,i]:
                e=i
                while e+1<len(q) and ok[k,e+1]: e+=1
                if best is None or e>best[1]: best=(k,e)
        if best and t[best[1]]-t[i]>=12:
            k,e=best;a,b=i,e
            if a>0:   # leave the own line where the two are closest
                w=[j for j in range(a,e) if t[j]-t[a]<min(14,(t[e]-t[a])/3)];a=min(w,key=lambda j:D[k,j]) if w else a
            if b<len(q)-1:
                w=[j for j in range(a+1,e+1) if t[e]-t[j]<min(14,(t[e]-t[a])/3)];b=min(w,key=lambda j:D[k,j]) if w else b
            m=done[k][1];x,y=near(m,q[a]),near(m,q[b])
            if x!=y:
                out+=[('own',j) for j in range(i,a)];s=m[x:y+1] if x<y else m[y:x+1][::-1];out+=[('one',c) for c in s];i=b+1 if b<len(q)-1 else len(q);continue
        out.append(('own',i));i+=1
    # the own parts keep their first points
    keep={}
    for c in p: keep.setdefault(near(q,c),[c[0],c[1]])
    o=[];
    for w,c in out:
        if w=='own':
            if c in keep: o.append(keep[c])
        else: o.append(list(c))
    z=[o[0]]
    for j,c in enumerate(o[1:]):
        if km(z[-1],c)>.4: z.append(c)
    # points of the own line that stand too close to a joint would make a sharp corner
    one={tuple(c) for w,c in out if w=='one'};f=[z[0]]
    for j in range(1,len(z)-1):
        c=z[j]
        if tuple(c) not in one and ((tuple(z[j-1]) in one and km(z[j-1],c)<6) or (tuple(z[j+1]) in one and km(z[j+1],c)<6)): continue
        f.append(c)
    return f+[z[-1]]
changed=set()
for i in order:
    p=[list(q) for q in R[i]['p']];ks=[0]+sorted(k for k in (near(p,P[x]) for x in R[i]['v'] if x in P) if 0<k<len(p)-1)+[len(p)-1];n=[];had=len(done)
    for x,y in zip(ks,ks[1:]):   # from town to town, because a road can leave a town beside the line on which it came
        l=p[x:y+1];m=merge(l)
        if km(m[0],l[0])>1: m=[l[0]]+m
        if km(m[-1],l[-1])>1: m=m+[l[-1]]
        n+=m if not n else m[1:];done.append((cKDTree(uv(thick(m,2.))),m))
    del done[had:]
    if n!=p: changed.add(i)
    R[i]['p']=n;done.append((cKDTree(uv(thick(n,2.))),n))
for i in changed|set(range(len(OLD),len(R)))|set(map(int,N19['lines'])):
    r=R[i];st=[x for x in r['v'] if x in P and km(r['p'][near(r['p'],P[x])],P[x])<15]
    if len(st)==len(r['v']) and km(r['p'][0],P.get(r['a'],(0,0)))<15 and km(r['p'][-1],P.get(r['b'],(0,0)))<15:   # roads that start at a fork keep their lengths
        k=[0]+[near(r['p'],P[x]) for x in st]+[len(r['p'])-1];s=[r10(L(r['p'][a:b+1])) for a,b in zip(k,k[1:])]
        if abs(sum(s)-r['km'])<.03*sum(s): continue   # the wiki says the length of today
        print(i,say(r['n']) or '-',say(r['a']),say(r['b']),r['s'],'->',s)
        r['s'],r['km']=s,sum(s)
if 'roads' in sys.argv: json.dump(dict(Z,roads=R),open('/tmp/v19roads.json','w'));sys.exit()
# 3. the inns and outposts go to the new lines. Two that stood on two lines side by side become one
sys.path.insert(0,'..');import check as C
g=C.Globe();g.roads=[dict(r,n=say(r['n']),a=say(r['a']),b=say(r['b']),v=[say(x) for x in r['v']]) for r in R];g.nets={}
VIL=Z['vil'];brook=cKDTree(g.water);big=lambda i:R[i]['k']=='r' and (i>=len(BIG) or BIG[i])
ol=[(i,thick(p)) for i,p in enumerate(OLD) if big(i)];ot=[cKDTree(uv(p)) for _,p in ol];nl={i:thick(r['p']) for i,r in enumerate(R) if big(i)};nt={i:cKDTree(uv(p)) for i,p in nl.items()}
inns=[];lost=0
for v in [v for v in VIL if v[2]==13]+[v for v in VIL if v[2] in(0,11)]:
    u=uv(v[:2]);d=[float(t.query(u)[0][0]) for t in ot];j=int(np.argmin(d));i=ol[j][0]
    if d[j]>8: lost+=1;continue
    a=min(nt,key=lambda k:nt[k].query(u)[0][0]);e,k=nt[a].query(u)
    if e[0]<20: q=nl[a][int(k[0])]
    elif i==1: lost+=1;continue
    else:   # the line is new here: the same share of the way, at the next water
        o=ol[j][1];l=nl[i];st=[P[x] for x in R[i]['v'] if x in P];A=[0]+[near(o,x) for x in st]+[len(o)-1];B=[0]+[near(l,x) for x in st]+[len(l)-1];n=near(o,v);z=next(z for z in range(len(st)+1) if n<=A[z+1]);t=B[z]+(B[z+1]-B[z])*(n-A[z])/max(1,A[z+1]-A[z]);c=[k for k in range(len(l)) if abs(k-t)<30];w=brook.query(uv([l[k] for k in c]))[0];q=l[c[int(np.argmin(w))]]
    if any(km(q,x)<14 for x in inns): lost+=1;continue
    inns.append([round(q[0],2),round(q[1],2),v[2]])
fresh=0
for i in [i for i in [*range(len(OLD),len(R)),1,27,28,36] if i in nl]:   # new roads and new lines: an inn at the water, three to five days from the next one
    l=nl[i];o=cKDTree(uv([q for k,p in nl.items() if k!=i and (k<i or i<len(OLD)) for q in p]));u=uv(l);w=brook.query(u)[0];f=o.query(u)[0]
    for k in sorted((k for k in range(len(l)) if f[k]>12 and w[k]<9),key=lambda k:w[k]//3*1000+k):
        if all(km(l[k],x)>95 for x in inns) and all(km(l[k],x)>25 for x in P.values()): inns.append([round(l[k][0],2),round(l[k][1],2),0]);fresh+=1
print('inns and outposts',sum(v[2] in(0,11,13) for v in VIL),'->',len(inns),'gone',lost,'new',fresh)
rest=[list(v) for v in VIL if v[2] not in(0,11,13)]
for v in rest:   # a stone bridge stays on its road
    if v[2]==12: a=min(nt,key=lambda k:nt[k].query(uv(v[:2]))[0][0]);q=nl[a][int(nt[a].query(uv(v[:2]))[1][0])];v[:2]=[round(q[0],2),round(q[1],2)] if km(q,v)<12 else v[:2]
# 4. villages that stand on a road, or without water or food, or that lost their road, go to the next good place
for v in rest: v[:2]=[round(x*20)/20 for x in v[:2]]   # data.js keeps steps of 0.05 degrees
VIL=inns+rest;FROM=[tuple(v) for v in VIL];g.villages=np.array([v[:2] for v in VIL],float);g.kinds=np.array([v[2] for v in VIL])
way=cKDTree(uv([q for p in nl.values() for q in p]));old=cKDTree(uv([q for _,p in ol for q in p]));towns=uv(list(P.values()));fresh_=cKDTree(np.concatenate([g.water,g.cells([C.LAND['the Mere']])]));shore=cKDTree(g.shore)
feed={k:cKDTree(g.cells([C.LAND[n] for n in names])) for k,(names,_,_) in C.FEEDS.items()};riv=cKDTree(g.rivers);rs=np.random.RandomState(19)
bad={}
for b,kind,i,_ in C.judge_villages(g):
    if kind in('It stands on a road','No water','No food','It stands on ground where nobody can live') or kind.startswith('No river'): bad.setdefault(i,set()).add(kind)
u=uv(g.villages);dn,do=way.query(u)[0],old.query(u)[0]
for i in np.where(np.isin(g.kinds,(1,2,4,5))&(dn>C.REMOTE)&(do<300))[0]: bad.setdefault(int(i),set()).add('road')
print('villages to move',len(bad))
T0=cKDTree(u);new=[];moved={};stay=[]
def place(i,r):
    """the best free place at most r km from the village i"""
    v,k=VIL[i][:2],VIL[i][2];n=700;a=rs.rand(n)*6.2832;d=r*np.sqrt(rs.rand(n));la=v[1]+d*np.sin(a)/DEG;q=np.stack([(v[0]+d*np.cos(a)/DEG/np.cos(np.radians(la))+540)%360-180,la],1);q=np.round(q*20)/20;w=uv(q)
    gr=g.ground(q);dw=way.query(w)[0];wt=fresh_.query(w)[0];e,j=T0.query(w,k=2);o=np.where(j[:,0]==i,e[:,1],e[:,0])
    if new: o=np.minimum(o,cKDTree(new).query(w)[0])
    ok=~np.isin(gr,C.WATER+C.BARE)&(dw>11)&(dw<350)&(o>(26 if k!=2 else 20))&(np.linalg.norm(towns[None]-w[:,None],axis=2).min(1)>14)&(wt<(20 if k==2 else 11))
    if k in feed:
        f=feed[k].query(w)[0]
        if k==1: ok&=(np.minimum(f,riv.query(w)[0])<9)&(~np.isin(gr,[C.LAND[n] for n in('great forest','high range','volcanoes','crevices')]))
        elif k==2: ok&=(f<22)&(shore.query(w)[0]>3)
        else: ok&=f<12
    if not ok.any(): return None
    s=np.linalg.norm(w-u[i],axis=1)+np.abs(wt-5)*3+np.where(dw<14,15,0);s[~ok]=1e9;return q[int(np.argmin(s))]
for i in sorted(bad,key=lambda i:-len(bad[i])):
    for r in(30,60,110,200)+((330,500,800,1200) if bad[i]&{'road','No water','No food'} else ()):
        q=place(i,r)
        if q is not None: break
    if q is None: stay.append((i,bad[i]));continue
    moved[i]=float(np.linalg.norm(uv(q)-u[i]));VIL[i][:2]=[round(float(q[0]),2),round(float(q[1]),2)];new.append(uv(q)[0])
m=np.array(list(moved.values()));print('moved',len(m),'km: half of them less than',round(float(np.median(m))),'farthest',round(m.max()),'| no better place',len(stay))
g.villages=np.array([v[:2] for v in VIL],float);Z['vil']=VIL
from collections import Counter;print(Counter(k for _,k,_,_ in C.judge_villages(g)));print(Counter(str(sorted(b)) for _,b in stay))
MOVED=[(FROM[i],tuple(VIL[i])) for i in moved]+[((109.,19.,99),(GI['x'],GI['y'],99))]   # Girest too
json.dump(dict(Z=Z,moved=MOVED,stay=[(VIL[i],sorted(b)) for i,b in stay]),open('/tmp/v19b.json','w'))
if 'villages' in sys.argv: sys.exit()
# 5. the fields go with their villages: the old ones become wild land again, and the new place gets the same fields
A=np.zeros((8192,16384,3),'u1')
for x in range(8):
    for y in range(4): A[y*2048:y*2048+2048,x*2048:x*2048+2048]=np.asarray(Image.open(f'../page/t/3_{x}_{y}.webp').convert('RGB'))
WAS=A.copy();im=Image.new('L',(16384,8192));dr=ImageDraw.Draw(im)
for r in json.load(open('rivers.json')): dr.line([(x*4+2,y*4+2) for x,y in r[0]],fill=1,width=1+round(r[1][1]))
FLOW=np.asarray(im)>0;K=16384/360;px=lambda q:(int(round((90-q[1])*K)),int(round((q[0]+180)*K)))
def view(q,r): y,x=px(q);return np.ix_(np.arange(y-r,y+r+1).clip(0,8191),np.arange(x-r,x+r+1)%16384)
def split(a,r,r1,flow):
    """the ground under the fields, and how much each pixel is field"""
    a=a.astype(float);yy,xx=np.mgrid[-r:r+1,-r:r+1];d=np.hypot(yy,xx);wet=flow|(a[...,2]>a[...,0]+8);y=a[...,0]+a[...,1]-1.2*a[...,2]
    ring=(d>r1)&~wet
    if ring.sum()<30: return a,np.zeros(d.shape),wet
    mid=np.median(y[ring]);f=ring&(y<mid+28);w=gaussian_filter(f.astype(float),4)+1e-6;low=np.stack([gaussian_filter(a[...,k]*f,4)/w for k in range(3)],-1);far=np.stack([np.median(a[...,k][f]) for k in range(3)]);low=np.where((w>.02)[...,None],low,far)
    m=np.clip((y-(low[...,0]+low[...,1]-1.2*low[...,2])-10)/30,0,1);m=np.maximum(m,np.clip((np.abs(a-low).sum(-1)-30)/40,0,1)*(a[...,0]>low[...,0]))
    return low,m*np.clip((r1+3-d)/4,0,1)*~wet,wet
rs=np.random.RandomState(5);STAMP=[];job=[]
for a,b in MOVED:
    if a[2] not in(1,2,5,99): continue
    r1=24 if a[2]==99 else 9;r=r1+13;v=view(a,r);low,m,wet=split(WAS[v],r,r1,FLOW[v]);s=float(m.sum());big=WAS[v].astype(float),m
    if s>45: STAMP.append((a,big)) if a[2]==1 else None
    job.append((a,b,r,r1,low,m,wet,big if s>25 or a[2]==99 else None))
ST=cKDTree(uv([a[:2] for a,_ in STAMP]))
for a,b,r,r1,low,m,wet,_ in job:   # wild land, with the small spots of the ground beside it
    v=view(a,r);now=A[v].astype(float);o=rs.randint(4)*1.571;w=view((a[0]+math.cos(o)*(r1+9)/K,a[1]+math.sin(o)*(r1+9)/K),r);t=WAS[w].astype(float);t-=np.stack([gaussian_filter(t[...,k],4) for k in range(3)],-1);t[np.abs(t).sum(-1)>40]=0
    e=gaussian_filter(np.maximum(m,gaussian_filter(m,1.2)*1.3).clip(0,1),.7)[...,None]*~wet[...,None];A[v]=np.clip(now*(1-e)+(low+t)*e,0,255).round().astype('u1')
for a,b,r,r1,low,m,wet,own in job:
    if own is None:
        if a[2]!=1: continue
        own=STAMP[int(ST.query(uv(b[:2]))[1][0])][1]
    t,m=own;c=t.shape[0]//2;v=view(b,c);now=A[v].astype(float);dry=~(FLOW[v]|(now[...,2]>now[...,0]+8));e=(gaussian_filter(m,.9)*dry)[...,None];A[v]=np.clip(now*(1-e)+t*e,0,255).round().astype('u1')
D8=A.astype('i2')-WAS;print('fields painted',len(job),'pixels',int((D8!=0).any(-1).sum()))
if 'fields' in sys.argv: np.save('/tmp/v19A.npy',A);sys.exit()
for lv in(3,2,1,0):
    n=2**lv
    for x in range(n):
        for y in range(max(1,n//2)):
            d=D8[y*2048:y*2048+2048,x*2048:x*2048+2048]
            if d.any():
                f=f'../page/t/{lv}_{x}_{y}.webp';t=np.asarray(Image.open(f).convert('RGB')).astype('i2');Image.fromarray(np.clip(t+d,0,255).astype('u1')).save(f,quality=86,method=5)
    D8=(D8.reshape(D8.shape[0]//2,2,D8.shape[1]//2,2,3).sum((1,3),dtype='i4')/4).round().astype('i2')
del A,WAS,D8
# 6. all footpaths again, on a grid of 8192 cells around the world. The village that is nearest to the roads and paths comes first, so the net grows like people walked it
W,H=8192,4096;cell=lambda q:(min(H-1,int((90-q[1])*H/180)),int((q[0]+180)%360*W/360));ll=lambda c:(-180+(c%W+.5)*360/W,90-(c//W+.5)*180/H)
im=np.asarray(Image.open('../page/height.png')).astype(int);hh=(im[...,0]*256+im[...,1]-4000).astype('f4');wet=np.isin(im[...,2]>>3,(4,5,6)).repeat(4,0).repeat(4,1)
HF=np.asarray(Image.fromarray(hh).resize((W,H),Image.BICUBIC)).copy();rs=np.random.RandomState(4);U=np.asarray(Image.fromarray(rs.rand(H//5,W//5).astype('f4')).resize((W,H),Image.BICUBIC));C_=.7+.6*U+wet*40;del U
im=Image.new('L',(W,H));dr=ImageDraw.Draw(im)
for r in json.load(open('rivers.json')):   # people cross a wide river only where they must
    n=len(r[0])
    for k in range(n-1):
        w=r[1][0]+(r[1][1]-r[1][0])*k/n
        if w>1.6: dr.line([(r[0][k][0]*2+1,r[0][k][1]*2+1),(r[0][k+1][0]*2+1,r[0][k+1][1]*2+1)],fill=int(4*w),width=2)
C_+=np.asarray(im)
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
cs=np.cos(np.radians(90-(np.arange(H)+.5)*180/H));buf=np.zeros(H*W),np.zeros(H*W,np.int64),np.zeros(H*W,np.uint8)
net=np.zeros((H,W),bool);spot={}
def lay(p,s=1.2):
    for q in thick(p,s):
        c=cell(q);net[c]=1;spot.setdefault(c[0]*W+c[1],q)
roads=[r['p'] for r in R if r['k'] in 'rwomcfp'];[lay(p) for p in roads]
# the Sorenai keep their paths, and so do the camps, the stilt villages and the places apart, where the paths still lead somewhere
KEEP=[v[:2] for v in VIL if v[2] in(3,6,7,8,9,10)]+[(p['x'],p['y']) for p in Z['places'] if p['t'] in('clan','mine','ruin','stilt')];kt=cKDTree(uv(KEEP));all_=cKDTree(uv([v[:2] for v in VIL]+list(P.values())))
pt=[thick(p,3.) for p in Z['fp']];rt=cKDTree(uv([q for r in R for q in thick(r['p'],2.)]));e=uv([q for p in Z['fp'] for q in(p[0],p[-1])]);a=np.minimum(all_.query(e)[0],rt.query(e)[0]).reshape(-1,2)<3;b=(kt.query(e)[0]<3).reshape(-1,2)
cart=cKDTree(uv([q for r in R if r['k']!='s' for q in thick(r['p'],2.)]));fp=[p for p,x,y,q in zip(Z['fp'],a,b,pt) if x.all() and y.any() and (cart.query(uv(q))[0]<6).mean()<.55];print('old footpaths that stay',len(fp),'of',len(Z['fp']))
sor=cKDTree(uv([v[:2] for v in VIL if v[2] in(9,10)]+[(p['x'],p['y']) for p in Z['places'] if p['t']=='clan']));own=[p for p in fp if min(sor.query(uv([p[0],p[-1]]))[0])<3]
LIVE=[tuple(v[:2]) for v in VIL if v[2] in(1,2,4,5,14,15,16)]+[(p['x'],p['y']) for p in Z['places'] if p['t'] in('monastery','temple','town','farm','fort')]
t=cKDTree(uv([q for p in LOST for q in thick(p)]));LIVE+=[tuple(v[:2]) for v in VIL if v[2] in(6,7) and t.query(uv(v[:2]))[0][0]<25]
LU=uv(LIVE);D=rt.query(LU)[0];left=np.ones(len(LIVE),bool);old=[p for p in fp if p not in own];OD=np.full(len(LIVE),1e9);n=far=0
while left.any():
    i=int(np.argmin(np.where(left,D,1e9)));left[i]=0;v=LIVE[i]
    if D[i]<2.5: continue
    c=cell(v);q=walk(C_,HF,net,net,c[0]*W+c[1],1500.,cs,*buf)
    if q[0]<0: far+=1;print('no way for',v);continue
    g_=np.array([ll(c) for c in q[::-1]]);g_[:,0]=g_[0,0]+(g_[:,0]-g_[0,0]+540)%360-180;g_[0]=v
    for _ in range(6):
        if len(g_)>2: g_[1:-1]=(g_[:-2]+2*g_[1:-1]+g_[2:])/4
    z=spot.get(q[0]);z=z or ll(q[0]);g_[-1]=[g_[-1,0]+dx(z,((g_[-1,0]+180)%360-180,0)),z[1]]
    m=max(2,int(L(g_.tolist())/8)+1);g_=g_[np.unique(np.linspace(0,len(g_)-1,m).round().astype(int))]
    p=[[round((float(x)+540)%360-180,2),round(float(y),2)] for x,y in g_];lay(p);fp.append(p);n+=1
    D=np.minimum(D,cKDTree(uv(thick(p,3.))).query(LU)[0])
print('footpaths new',n,'all',len(fp),'km',round(sum(map(L,fp))),'no way',far);Z['fp']=fp
json.dump(Z,open('places.json','w'),ensure_ascii=False)
def steps(p):
    q=[(round(x*100),round(y*100)) for x,y in p];o=list(q[0])
    for a,b in zip(q,q[1:]): o+=[(b[0]-a[0]+18000)%36000-18000,b[1]-a[1]]
    return o
J=lambda o:say(json.dumps(o,ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read()
for k,v in dict(PLACES=J(Z['places']),ROADS=J(R),VILLAGES=J([[round(x*20),round(y*20),t] for x,y,t in VIL]),PATHS=J([steps(p) for p in fp])).items():
    s,n=re.subn(rf'const {k}=.*?;\n',lambda m:f'const {k}={v};\n',s,count=1,flags=re.S);assert n
open('../page/data.js','w').write(s)
