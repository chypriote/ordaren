# Inns, villages, camps and footpaths. People settle where water, food and safety meet, near a market. Barren land stays empty. Run after places.py.
import numpy as np,json,math,sys;from scipy import ndimage as nd;from world import RK as KM
d=np.pi/180;b=np.load('base4096.npz');F=b['F'];H,W=F[0].shape;h=F[0];mere=b['mere'];wt=mere|b['mir']|b['rl']|b['fl'];Z=json.load(open('roads.json'));A=b['A'].reshape(H,W);lab=b['lab'].reshape(H,W)
dn=lambda a:a.reshape(H//2,2,W//2,2).mean((1,3)).astype('f4');mx=lambda a:a.reshape(H//2,2,W//2,2).max((1,3));f=[dn(x) for x in F];g=180/(H//2)
LO,LA=np.meshgrid((np.arange(W//2)+.5)*720/W-180,90-(np.arange(H//2)+.5)*360/H);cl=np.maximum(np.cos(LA*d),.1)
dist=lambda m:nd.distance_transform_edt(~m)*g;near=lambda m,r:np.exp(-(dist(m)/r)**2)
nois=lambda s,sg:(lambda q:q/q.std())(nd.gaussian_filter(np.random.RandomState(s).randn(H//2,W//2).astype('f4'),sg,mode=('nearest','wrap')))
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
hh=f[0];w2=mx(wt);live=(lab>0)&(lab<6)&~wt;r1,r2,r3=[mx((A>t)&live) for t in(14000,70000,300000)];lake=mx(b['mir']|b['fl']|(b['rl']&(F[8]<.3)));me=mx(mere)
cst=dist((F[5]>.5).reshape(H//2,2,W//2,2).any((1,3)));cst=np.where(LA<0,cst,99)  # salt wind from the Dry Sea
# 1. water, 2. food and work, 3. what keeps people away, 4. history, 5. a market near by
water=np.maximum.reduce([near(r1,.3)*.6,near(r2,.5)*.85,near(r3,.9),near(lake,.8),near(me,.8),.22*sm(.5,1.5,f[11]),near(f[10]>.25,1.)*.45])
rim=np.clip(f[4],0,1);edge=near(f[3]>.6,.9)*(f[3]<.8)
food=np.maximum.reduce([f[9],near(r2,.4)*.5,near(r3,.8)*.65,near(lake,.6)*.6,near(me,.7)*.75,edge*.6,rim*.5,f[24]*1.1*near(r1,.5),near(r2,.6)*.7,f[25]*near(r1,.4)*.6])
bad=np.maximum.reduce([f[1]*3,f[2]*2.2,f[5]*3,f[6]*3,f[7]*2.5,f[8]*2.,f[17]*2,f[18]*1.3,f[19]*1.2,f[20]*2,f[22]*3,f[23]*1.15,sm(1700,2800,hh),sm(.82,.95,f[3]),sm(43,49,LA),sm(4.5,2.6,cst)])
rng=dist((f[2]>.45)&(LA>25));beast=1-.9*np.exp(-(np.maximum(rng-1.5,0)/3.6)**4)  # good water below the high range, but the beasts came down there
fear=1-.6*np.exp(-(dist(f[8]>.4)/2.2)**2)
hist=np.clip(.8+.3*nois(5,17)+.36*nois(6,6),.15,1.35)  # some valleys were settled, others not
uv=lambda x,y:np.stack([np.cos(y*d)*np.cos(x*d),np.cos(y*d)*np.sin(x*d),np.sin(y*d)],-1)
TN=[p for p in Z['places'] if p['t'] not in('soren','ruin','enclave','fall')];TX=uv(np.array([p['x'] for p in TN],'f8'),np.array([p['y'] for p in TN],'f8'));U=uv(LO,LA).astype('f4')
dt=np.degrees(np.arccos(np.clip(np.max(U@TX.T.astype('f4'),-1),-1,1)));rm=np.zeros((H//2,W//2),bool)
def walkroad(q,st=6.):
    t=0
    for a,c in zip(q,q[1:]):
        dx=(c[0]-a[0]+540)%360-180;k=math.hypot(dx*math.cos(a[1]*d),c[1]-a[1])*KM;n=max(1,int(k/st))
        for i in range(n): yield ((a[0]+dx*i/n+540)%360-180,a[1]+(c[1]-a[1])*i/n,t+k*i/n)
        t+=k
P2=lambda x,y:(min(H//2-1,int((90-y)*H/360)),int((x+180)*W/720)%(W//2));P4=lambda x,y:(min(H-1,int((90-y)*H/180)),int((x+180)*W/360)%W)
for r in Z['roads']:
    if r['k']=='r':
        for x,y,_ in walkroad(r['p']): rm[P2(x,y)]=1
rd=dist(rm);old=np.exp(-(np.degrees(np.arccos(np.clip(U@uv(np.float64(0),np.float64(3)).astype('f4'),-1,1)))/27)**4)  # around the Mere people have lived longest
mk=.5+.55*np.exp(-(dt/5.5)**2)+.35*np.exp(-(rd/3.2)**2)+.45*f[9]
S=(water**.8*(.08+food)*np.clip(1-bad,0,1)*beast*fear*np.maximum(hist,.75*old)*mk*(1+1.*old)).astype('f4');S[w2|(rd<.35)]=0;S=np.clip(S*1.7,0,1)
if 'S' in sys.argv: np.save('S.npy',S)
DL=np.minimum(dist(lake),dist(me));rs=np.random.RandomState(12);V=[];Q=np.zeros((9000,3));SQ=np.zeros(9000)
def free(x,y,m,tw=.45):
    u=uv(np.float64(x),np.float64(y));n=len(V)
    return (TX@u).max()<math.cos(tw*d) and (n==0 or (Q[:n]@u).max()<math.cos(m*d))
def add(x,y,t): Q[len(V)]=uv(np.float64(x),np.float64(y));V.append((float(x),float(y),t))
# inns: at water, at a pass or a crossing of ways, more in settled land, none in dry empty land
pop=nd.gaussian_filter(S,8,mode=('nearest','wrap'));pop/=np.percentile(pop[S>.1],80);wat=np.maximum.reduce([near(r1,.22)*.75,near(r2,.3),near(lake,.4),near(me,.5)]);mount=np.maximum.reduce([sm(.2,.6,f[2]),sm(1500,2600,hh)]);gaps={}
sig=nois(9,3)*.12
for r in Z['roads']:
    if r['k']!='r': continue
    c=[(x,y,t,*P2(x,y)) for x,y,t in walkroad(r['p'])];L=c[-1][2];sc=np.array([min(1.3,wat[j,i]*.75+min(1,pop[j,i])*.6+mount[j,i]*.25+sig[j,i]) for _,_,_,j,i in c])
    got=[]
    for k in np.argsort(-sc):
        x,y,t,j,i=c[k];sp=np.interp(sc[k],[.35,.7,1.1],[120,70,34])
        if sc[k]<.36 or w2[j,i] or any(abs(t-e)<sp for e in got+[0,L]) or not free(x,y,.5): continue
        got.append(t);add(x,y,0)
    lim=750 if r['n']=='Salshon' else 330
    for _ in range(40):  # nobody can carry water for longer than this: one lonely inn with a deep well
        e=sorted(got+[0,L]);a=int(np.argmax(np.diff(e)))
        if e[a+1]-e[a]<=lim: break
        k=[k for k in range(len(c)) if e[a]+.3*(e[a+1]-e[a])<c[k][2]<e[a+1]-.3*(e[a+1]-e[a]) and not w2[c[k][3],c[k][4]]]
        if not k: break
        k=max(k,key=lambda k:sc[k]);got.append(c[k][2]);add(c[k][0],c[k][1],0)
    e=sorted(got+[0,L]);gaps[r['a']+'-'+r['b']+('' if r['n'] else '*')]=(len(got),round(float(max(np.diff(e)))))
V=[(x,y,11 if f[8][P2(x,y)]>.4 else 0) for x,y,_ in V];print('inns',len(V),'outposts',sum(v[2]==11 for v in V),gaps);nI=len(V)  # inside the crevices, an inn is a small outpost of the order
# villages: the best ground first, close together there, far apart on poor ground, none below the limit
ys,xs=np.where(S>.27);key=S[ys,xs]*(.75+.5*rs.rand(len(ys)));o=np.argsort(-key)
for k in o:
    y,x=ys[k],xs[k];s=S[y,x];lo,la=LO[y,x]+rs.uniform(-.08,.08),LA[y,x]+rs.uniform(-.08,.08)
    if wt[P4(lo,la)] or not free(lo,la,np.interp(s,[.27,.45,.7,1],[1.7,1.2,.9,.7])): continue
    t=1 if f[9][y,x]>.35 else 2 if DL[y,x]<.55 else 4 if edge[y,x]>.35 and f[3][y,x]>.1 else 5 if rim[y,x]>.35 or f[24][y,x]>.5 or hh[y,x]>900 else 1
    add(lo,la,t)
    if len(V)>6000: break
# why land is empty: 1 salt wind, 2 no water in the dry season, 3 cold and melt floods, 4 forest of the Olmiri, 5 dark forest, 6 the ground itself
cla=np.maximum.reduce([f[k]>v for k,v in((8,.4),(7,.35),(17,.35),(22,.2),(20,.35),(23,.35),(18,.35),(19,.35),(2,.35),(10,.35))])
cause=np.zeros((H//2,W//2),'u1');dwat=np.minimum.reduce([dist(r2),dist(lake),dist(me)])
cause[dwat>1.15]=2;cause[(cst<4.2)]=1;cause[(rng<4.3)|(LA>44)]=3;cause[f[3]>.55]=5;cause[(f[3]>.45)&(np.abs(LO)<75)&(LA>5)]=4;cause[cla]=6;cause[w2]=0;np.save('cause.npy',cause)
# good land that is still empty gets a group of villages, until no large gap is without a reason
lnd=~w2&(f[5]<.5)&(f[1]<.5)&(f[6]<.5);grp=0;tried=np.zeros_like(rm);near_w=np.maximum.reduce([near(r2,.35),near(r3,.5)*1.1,near(lake,.35)])*(rd>.35)*~w2*(cause!=6)
for _ in range(400):
    vm=np.zeros_like(rm)
    for v in V[nI:]: vm[P2(v[0],v[1])]=1
    for p in Z['places']: vm[P2(p['x'],p['y'])]=1
    D_=dist(vm)*np.maximum(cl,.6);m=lnd&(cause==0)&(D_>2.4)&~tried
    if not m.any(): break
    j,i=np.unravel_index(np.argmax(np.where(m,D_+nois(77,3)*.4,0)),m.shape);bx=(np.abs(LA-LA[j,i])<2.4)&(np.abs((LO-LO[j,i]+540)%360-180)*cl<2.4);tried|=bx&(((LA-LA[j,i])**2+(((LO-LO[j,i]+540)%360-180)*cl)**2)<1.)
    w=np.where(bx&(cause!=6)&(cause!=4),near_w,0);k0=len(V)
    for _k in range(2+rs.randint(4)):
        if w.max()<.5: break
        y,x=np.unravel_index(np.argmax(w*(.8+.4*rs.rand(*(1,W//2)))),w.shape);lo,la=LO[y,x],LA[y,x]
        if not wt[P4(lo,la)] and free(lo,la,.6): add(lo,la,4 if .1<f[3][y,x]<.8 and edge[y,x]>.35 else 5 if f[24][y,x]>.5 else 2 if DL[y,x]<.5 else 1)
        w[np.hypot(LA-la,((LO-lo+540)%360-180)*cl)<.62]=0;w=np.where(np.hypot(LA-la,((LO-lo+540)%360-180)*cl)<1.9,w,0)
    grp+=len(V)>k0
print('groups in good empty land',grp)
XV=Q[:len(V)];keep=[]  # nobody lives alone: a village needs a neighbour or a town
for i,v in enumerate(V):
    if v[2] in(0,11): keep.append(i);continue
    c=XV[nI:]@XV[i];n=(c>math.cos(2.*d)).sum()-1
    if n>=1: keep.append(i)
V=[V[i] for i in keep];Q[:len(V)]=XV[keep]
def pick(score,n,sp,t,lim):
    k0=len(V);q=score*(.6+.8*rs.rand(*score.shape));ys,xs=np.where(score>lim);o=np.argsort(-q[ys,xs])
    for k in o:
        lo,la=LO[ys[k],xs[k]],LA[ys[k],xs[k]]
        if len(V)-k0>=n: break
        if free(lo,la,sp): add(lo,la,t)
# stilt villages: shallow water near the deep fishing ground, the wooden towns and the wooden roads
wm=np.zeros_like(rm)
for r in Z['roads']:
    if r['k']=='w':
        for x,y,_ in walkroad(r['p']): wm[P2(x,y)]=1
di=nd.distance_transform_edt(me)*g;pick(np.where(me&(di>.2)&(di<1.6)&w2,(.25+.6*near(wm,.7)+.7*np.exp(-(dt/2.2)**2))*np.clip(.7+.5*nois(31,7),0,1.5),0),130,.62,8,.42)
# hunter camps: grass with game, next to small water, outside the settled land
game=sm(.3,.0,f[9])*near(r1,.35)*np.clip(1-bad,0,1)*sm(.3,.05,f[3])*np.clip(.5+.5*nois(41,14),0,1)*sm(.5,.1,pop)*np.exp(-(np.minimum(dt/10,rd/5))**2);pick(game,110,1.3,6,.3)
# miner camps: only along the paths through the crevices
cm=np.zeros_like(rm)
for r in Z['roads']:
    if r['k']=='c' or r['k']=='r' and r['o']:
        for x,y,_ in walkroad(r['p']): cm[P2(x,y)]=1
pick(np.where((f[8]>.5)&~w2&(LA>-35)&(LA<47),near(cm,.9)*(.5+.5*np.exp(-(dt/5)**2))*np.clip(.55+.75*nois(52,16),0,1.3),0),120,.9,7,.3)
# dead harbours: in steps below the old river mouths
sea=F[5]>.5;top=sea.argmax(0);lone=[];cand=np.array([A[max(0,top[x]-14):top[x]+3,x].max()*(top[x]>H//2) for x in range(W)])
for x in np.argsort(-cand):
    lo=(x+.5)*360/W-180
    if len(lone)>=17: break
    if any(abs((lo-e+540)%360-180)<9 for e in lone): continue
    lone.append(lo);y0=90-top[x]*180/H;l2=lo
    for s in(.35,1.9,3.8,6.)[:2+rs.randint(3)]:
        l2+=rs.uniform(-.8,.8);c=(l2,y0-s-rs.rand()*.4)
        if F[6][P4(*c)]<.05 and free(*c,.8): add((c[0]+540)%360-180,c[1],3)
# around Mirova: villages of the Ondavan in the north and west, villages of the Sorenai on the dry south-east shore
SP=[p for p in Z['places'] if p['t']=='soren'];SX=uv(np.array([p['x'] for p in SP],'f8'),np.array([p['y'] for p in SP],'f8'));TX=np.concatenate([TX,SX]);mr=b['mir'];yy,xx=np.where(mr);mc=((xx.mean()+.5)*360/W-180,90-(yy.mean()+.5)*180/H)
dmi=dist(mx(mr));be=np.degrees(np.arctan2((LO-mc[0])*np.cos(LA*d),LA-mc[1]))%360;so=(be>88)&(be<165);on=(dmi>.12)&(dmi<1.5)&~w2
pick(np.where(on&~so,np.exp(-dmi/.6)+.4*near(r1,.4),0),17,.62,2,.05);pick(np.where(on&so,np.exp(-dmi/.8),0),9,.55,10,.05)
# the Sorenai in the Dry Sea: old lava soil, meltwater, the edge of the salt, mist below the old coast, near their towns
ds=np.degrees(np.arccos(np.clip(np.max(U@SX[[abs(p['x'])<90 and p['n']!='Ojiramai' for p in SP]].T.astype('f4'),-1),-1,1)));mw=np.zeros_like(rm)
for a in json.load(open('rivers.json')):
    if a[4]>1700:
        for x,y in a[0]: mw[int(y)//2,int(x)//2%(W//2)]=1
dry=(f[5]>.7)&(f[6]<.05);pick(np.where(dry,np.maximum.reduce([sm(.2,.6,f[15])*1.1,near(mw,.5)*np.exp(-(ds/7)**2)*1.1,np.exp(-((ds-1.)/1.3)**2)*.55]),0),64,1.0,9,.3)
# the far side: small groups at the rivers from the ice, at the salt lakes, and where the rivers of the north sink into the old seabed
FX=SX[[p['n'] in('Hanuramai','Yunshirimai','Ojiramai') for p in SP]];df=np.degrees(np.arccos(np.clip(np.max(U@FX.T.astype('f4'),-1),-1,1)));ml=np.zeros_like(rm)
for x,y in((-176,-51.8),(-161,-53.2),(-84,-40.3),(94,-32.8),(167,-41.8),(-97,-41.6)): ml[P2(x,y)]=1
fs=np.where((f[5]>.7)&(f[6]<.05)&~w2&(np.abs(LO)>65),np.maximum.reduce([near(mw,.4)*.9,near(dn(b['rl'].astype('f4'))>.3,.7)*.9,np.exp(-(dist(ml)/1.1)**2)*.8,np.exp(-((df-.9)/.8)**2)*.7]),0);pick(fs,46,.85,9,.35)
# footpaths: to the next villages, and to the nearest inn or town, never across empty land
VV=[v for v in V if v[2] in(1,2,4,5,6,9,10)];X=uv(np.array([v[0] for v in VV]),np.array([v[1] for v in VV]));HB=[v[:2] for v in V if v[2] in(0,11)]+[(p['x'],p['y']) for p in TN if p['n'] not in('Lumera','Perla','Nerisa')]+[(p['x'],p['y']) for p in SP];XB=uv(np.array([v[0] for v in HB]),np.array([v[1] for v in HB]));FP=[]
def dk(a,b): return math.acos(min(1,float(uv(np.float64(a[0]),np.float64(a[1]))@uv(np.float64(b[0]),np.float64(b[1])))))/d*KM
def walk(a,b):
    dx=(b[0]-a[0]+540)%360-180;dy=b[1]-a[1];c=math.cos(a[1]*d);best=None;n=max(3,int(dk(a,b)/16))
    for t in range(5):
        q=np.zeros(n+1);q[1:-1]=nd.gaussian_filter1d(rs.randn(n+1),1.)[1:-1]*.34;q=q*np.sin(np.linspace(0,math.pi,n+1))*(.55+.6*t/5)
        p=[((a[0]+dx*i/n-dy*q[i]/max(c,.3)+540)%360-180,a[1]+dy*i/n+dx*c*q[i]) for i in range(n+1)]
        if any(wt[P4(*e)] for e in p[1:-1]): continue
        e=[float(h[P4(*u)]) for u in p];k=sum(abs(u-v) for u,v in zip(e,e[1:]))
        if best is None or k<best[0]: best=(k,p)
    if best: FP.append([[round(u,2),round(v,2)] for u,v in best[1]])
M=uv(np.float64(0),np.float64(3))
for i,v in enumerate(VV):
    c=X@X[i];lim=math.cos((2.2 if X[i]@M>math.cos(34*d) else 1.5)*d)
    for j in np.where(c>lim)[0]:
        if j>i:
            m=X[i]+X[j];m/=np.linalg.norm(m)
            if (X@m>X[i]@m+1e-9).sum()<=0: walk(v,VV[j])
    c=XB@X[i];j=int(c.argmax())
    if c[j]>math.cos(1.6*d): walk(v,HB[j])
cn=np.bincount([v[2] for v in V],minlength=12);print('villages',cn,sum(cn[1:]),'paths',len(FP))
ar=np.cos(LA*d);vm=np.zeros_like(rm)
for v in V+[(p['x'],p['y'],0) for p in Z['places']]: vm[P2(v[0],v[1])]=1
la=~w2&(f[1]<.5)&(f[5]<.5)&(f[6]<.5);far=dist(vm)*KM;A_=lambda m:round(float((ar*m).sum()*(20000/2048)**2/1e6),2);print({k:A_(la&(far>150)&(cause==k)) for k in range(7)});print('land farther than 150 km from any house, %',round(100*float((ar*la*(far>150)).sum()/(ar*la).sum())),' 300 km',round(100*float((ar*la*(far>300)).sum()/(ar*la).sum())))
Z.update(fp=FP,vil=[[round((a+540)%360-180,2),round(o,2),t] for a,o,t in V]);json.dump(Z,open('places.json','w'),ensure_ascii=False)
