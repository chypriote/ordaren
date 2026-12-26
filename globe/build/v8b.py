# Version 8, step 2: forests, lava, lakes and rivers of the new ground. Then the range of the volcanoes bends, and all layers follow.
import numpy as np,json,math,time;import water as w;from scipy import ndimage as nd;from PIL import Image,ImageDraw;from v8lib import cells,disp,fwd,ss
T0=time.time();z=np.load('old0/base4096.npz');F=np.load('F.npy');F0h=F[0].copy();F[0]=np.load('h1.npy');H,W=F[0].shape;J=json.load(open('v8.json'));fl8=np.load('flow8.npz')
mere,mir,rl,fl,sea=[z[k].copy() for k in('mere','mir','rl','fl','sea')]
LO=-180+(np.arange(W)+.5)*360/W;LA=90-(np.arange(H)+.5)*180/H;X,Y=np.meshgrid(LO,LA);cl=np.maximum(np.cos(np.radians(Y)),.05)
def noise(s,*sg):
    r=np.random.RandomState(s);o=0
    for g,a in sg: q=nd.gaussian_filter(r.randn(H,W).astype('f4'),g,mode=('nearest','wrap'));o=o+q/q.std()*a
    return o
pix=lambda a,b:((a+180)*W/360%W,(90-b)*H/180)
def poly(p):
    m=Image.new('L',(W,H));ImageDraw.Draw(m).polygon([pix(*q) for q in p],fill=255);return np.asarray(m)>0
# ---- forests
f=F[3];n1=noise(41,(16,.7),(5,.5),(2,.3));fo=J['forest']
def comp(p):  # the whole forest that a rough outline stands for
    m=nd.binary_dilation(poly(p),iterations=14);l,n=nd.label(f>.12);k=np.unique(l[poly(p)&(f>.4)]);return np.isin(l,k[k>0])&m
keep=nd.gaussian_filter(poly(fo['keep']).astype('f4'),5);keep=ss(.38,.62,keep+.12*n1)
less=np.maximum.reduce([poly(fo[k]) for k in('rest','e1','e2')]);less=nd.binary_dilation(less,iterations=16)&(Y<30)
less=ss(.2,.8,nd.gaussian_filter(less.astype('f4'),6))*(1-keep)*(((X<-112)&(X>-152))|(X>105)&(X<143))
wood=ss(1.15,1.7,noise(43,(4,1.),(2,.5)))*.85
f[:]=np.where(less>0,f*(1-less)+less*np.minimum(f,wood*ss(.1,.5,f)),f);F[11]=np.where(less>0,F[11]*(1-less)+less*np.minimum(F[11],.44+.06*n1),F[11])
box=(X>-104)&(X<-86)&(Y<-15)&(Y>-31);e=nd.gaussian_filter(np.where(box,f,0),13)*1.15+.115*noise(47,(15,1.),(6,.7),(2.5,.35));e=ss(.36,.60,e);wn=np.exp(-(((X+94.8)/9)**4+((Y+22.4)/6.5)**4));f[:]=f*(1-wn)+wn*e;F[11]=np.where(wn>.02,np.maximum(F[11]*(1-wn*.4),0)+wn*(.12+.22*e),F[11])
tx,ty=49.3,35.85;b=np.random.RandomState(4);D_=np.hypot((X-tx)*cl*55.56,(Y-ty)*55.56);so=np.clip((ty-Y)*55.56/90,0,1);bay=1-ss(26,42,D_+7*n1-34*so);f*=1-bay;F[11]=np.minimum(F[11],1-bay+bay*.46)
# ---- lava: no grass between the paved road and the Dry Sea, and no water on it
win=(X>60)&(X<76)&(Y<-24)&(Y>-41);lv=F[7]>.45;c=nd.binary_closing(lv&win,iterations=26)&win&(F[5]<.4)&(Y<-27.5)
c=ss(.35,.65,nd.gaussian_filter(c.astype('f4'),2.5)+.08*n1)*win;old7=F[7].copy();F[7]=np.maximum(F[7],c*.97)
for k in(3,9,16,17,18,20,25): F[k]=F[k]*(1-np.clip((F[7]-old7)*1.5,0,1))
lav=F[7]>.5;rl&=~nd.binary_dilation(lav,iterations=1)|(F[10]>.6)
np.save("lava8.npy",(F[7]>.5)&(old7<.5))
F[9]*=(1-np.clip(np.load('dh.npy')/500,0,1));q=np.load('hl.npz');F[19][900:1250]=np.maximum(F[19][900:1250],q['hl']*np.clip(np.load('dh.npy')[900:1250]/120,0,1))
f*=1-.7*np.clip(np.load('dh.npy')/500,0,1)
# ---- rivers
old=json.load(open('old0/rivers.json'));ll=lambda a:((np.array(a)[:,0]+.5)*360/W-180,90-(np.array(a)[:,1]+.5)*180/H)
km=lambda a,b:math.hypot(((a[0]-b[0]+540)%360-180)*math.cos(math.radians(b[1])),a[1]-b[1])*55.56
R=[]
def geo(r): a,b=ll(r[0]);return np.stack([a,b],1)
G=[geo(r) for r in old];st=J['lorn'][0];i=min(range(len(G[1])),key=lambda i:km(G[1][i],st));oldlorn=G[1][i:]
def bend(p,seed,am=.05):  # small bends, like the other rivers
    p=np.array(p,float);t=np.r_[0,np.cumsum([max(1e-6,km(a,b)) for a,b in zip(p,p[1:])])];u=np.arange(0,t[-1],4.);o=np.stack([np.interp(u,t,p[:,k]) for k in(0,1)],1);r=np.random.RandomState(seed)
    for g,a in((1.5,.35),(5,.8),(14,1.)): q=nd.gaussian_filter1d(r.randn(*o.shape),g,axis=0);o+=q/q.std()*a*am*np.minimum(1,np.minimum(np.arange(len(o)),np.arange(len(o))[::-1])/8)[:,None]
    return np.vstack([p[:1],nd.gaussian_filter1d(o,.8,axis=0,mode='nearest'),p[-1:]])
lorn=np.vstack([G[1][:i],bend(J['lorn'],1,.09)]);sarn=bend(J['sarn'],2,.07);R=[(G[0],old[0][1]),(lorn,old[1][1]),(sarn,old[2][1])]
# where the ground changed, small rivers run again by the new slopes
RM=(np.load('dh.npy')>70);m=np.zeros((H,W),bool)
for y,x in cells([tuple(p) for p in oldlorn[::3]])+cells(J['lorn'])+cells([p for p in J['sarn'] if p[1]<17]): m[y,x]=1
RM|=nd.distance_transform_edt(~m)<11;lk=np.zeros((H,W),bool)
im=Image.new('L',(W*4,H*4));dr=ImageDraw.Draw(im)
for p in J['lakes']:
    s=[(a*4,b*4) for a,b in(pix(*q) for q in p)]
    dr.polygon(s,fill=255)
lk=np.asarray(im.resize((W,H),Image.BOX),'f4')/255;lkm=lk>.5;LC=nd.binary_dilation(lk>0,iterations=9)
z0=J['zom'][0];zr=min(range(3,len(G)),key=lambda k:min(km(p,z0) for p in G[k]) if len(G[k])>30 else 999);print('Zommar river',zr,len(G[zr]),old[zr][1],G[zr][0],G[zr][-1])
cut=0;spr=0;tipA=[]
for k in range(3,len(G)):
    g=G[k];wd=old[k][1];n=len(g);yy=np.clip(((90-g[:,1])*H/180).astype(int),0,H-1);xx=((g[:,0]+180)*W/360).astype(int)%W
    if k==zr:
        j=min(range(n),key=lambda i:km(g[i],z0));g=np.vstack([g[:j],bend(J['zom'],3,.05)]);R.append((g,wd));continue
    if RM[yy,xx].mean()>.02 and wd[1]<3.2: cut+=1;continue
    if LC[yy,xx].mean()>.35: cut+=1;continue
    L=lav[yy,xx]&(F[10][yy,xx]<2);
    if not L.any(): R.append((g,wd));continue
    L=nd.binary_closing(np.r_[L],iterations=6)|L;e=np.flatnonzero(np.diff(np.r_[1,L.astype(int),1]));e=e.reshape(-1,2)
    for a,b_ in e:
        if b_-a<14: continue
        w0=wd[0]+(wd[1]-wd[0])*a/n;w1=wd[0]+(wd[1]-wd[0])*b_/n
        if a>0: w0=max(w0,.85*w1,1.5);spr+=1;tipA.append(g[a])
        else: w1=min(w1,1.3)
        R.append((g[a:b_],[float(w0),float(w1)]))
print('taken away',cut,'springs',spr)
A=fl8['A'];rec=fl8['rec'];big=fl8['big'].ravel();wt=(mere|mir|fl|rl|sea).ravel()|big;RMr=RM.ravel();LCr=LC.ravel()
on=(A>16000)&(rec>=0)&~wt;N=A.size;up=np.zeros(N,bool);i=np.flatnonzero(on);up[rec[i]]=1;heads=i[~up[i]];heads=heads[np.argsort(-A[heads])];seen=np.zeros(N,bool);new=0
wdt=lambda v:float(np.clip(.7+(np.log10(max(v,1))-4.2)*1.15,.7,4.2))
for s in heads:
    p=[s];q=s
    while rec[q]>=0 and not seen[q] and not wt[q]: seen[q]=1;q=rec[q];p.append(q)
    if len(p)<6 or RMr[p].mean()<.02 or LCr[p].mean()>.35: continue
    e=np.flatnonzero(lav.ravel()[p]);p=p[:e[0]] if len(e) else p
    if len(p)<6: continue
    x=np.unwrap(np.array([q%W for q in p],float),period=W);y=np.array([q//W for q in p],float);r=np.random.RandomState(p[0]%99991);k=len(p);jx,jy=[nd.gaussian_filter1d(r.randn(k),1.2)*1.1 for _ in range(2)];jx[[0,-1]]=jy[[0,-1]]=0
    x=nd.gaussian_filter1d(x,1.1,mode='nearest')+jx;y=nd.gaussian_filter1d(y,1.1,mode='nearest')+jy;a=np.stack([x,y],1)
    for _ in range(2): q1=a[:-1]*.75+a[1:]*.25;q2=a[:-1]*.25+a[1:]*.75;a=np.concatenate([a[:1],np.stack([q1,q2],1).reshape(-1,2),a[-1:]])
    # the end lies on the drawn line of the river that it joins
    R.append((np.stack(ll(a),1),[wdt(A[s]),wdt(A[p[-2]])]));new+=1
R.append((bend(J['out'],5,.05),[1.6,2.6]));print('new small rivers',new)
for p,wd in J['lrivers']: R.append((np.array(p,float),[max(.8,wd*.6),wd]))
# snap ends of small rivers to the big ones
from scipy.spatial import cKDTree
B_=np.vstack([R[1][0],R[2][0]]);uv=lambda a:np.stack([np.cos(np.radians(a[:,1]))*np.cos(np.radians(a[:,0])),np.cos(np.radians(a[:,1]))*np.sin(np.radians(a[:,0])),np.sin(np.radians(a[:,1]))],1);tr=cKDTree(uv(B_));sn=0
for k in range(3,len(R)):
    d_,i=tr.query(uv(R[k][0][-1:]));
    if .0<d_[0]*3183<45: R[k]=(np.vstack([R[k][0],B_[i[0]]]),R[k][1]);sn+=1
print('joined',sn)
# lakes in the raster (the pictures use the exact outlines)
rl0=rl.copy();rl|=lkm;F[0]=np.where(lkm&~rl0,F[0]-6,F[0])
# ---- the bend
if __name__=='__main__':
    x=X.astype('f8')
    for _ in range(12): x=X-disp(x,Y)
    ch=np.abs(x-X)>1e-4;print('bend moves up to km',float((np.abs(x-X)*cl*55.56).max()),'back and forth error',float(np.abs(x+disp(x,Y)-X)[ch].max()))
    ix=(x+180)*W/360-.5;iy=np.broadcast_to(np.arange(H)[:,None],(H,W)).astype('f8')
    def wp(a,o=1):
        a=a.astype('f4');q=np.pad(a,((0,0),(8,8)),mode='wrap');r=nd.map_coordinates(q,[iy[ch],ix[ch]+8],order=o,mode='nearest',output='f4');b=a.copy();b[ch]=r;return b
    P=[json.dumps(None)];F=np.stack([wp(a,3 if i==0 else 1) for i,a in enumerate(F)])
    ms={k:wp(v)>.5 for k,v in dict(mere=mere,mir=mir,rl=rl,fl=fl,sea=sea).items()}
    lab=np.zeros(H*W,'u1');off=(np.load('F.npy',mmap_mode='r')[1]>.93)|(np.load('F.npy',mmap_mode='r')[6]>.6)
    for k,m in((1,mere),(2,mir),(4,rl0),(5,fl),(6,sea),(7,off)): lab[m.ravel()]=k
    lab[big]=3;w.labels(rec,fl8['order'],lab);lab=lab.reshape(H,W);AA=np.where(lav,0,A.reshape(H,W));near=lambda a:np.where(ch,a[iy.astype(int),np.round(ix).astype(int)%W],a)
    out=[]
    for g,wd in R:
        a=np.stack([(fwd(g[:,0],g[:,1])+180)*W/360-.5,(90-g[:,1])*H/180-.5],1);a[:,0]=np.unwrap(a[:,0],period=W);a[:,0]-=np.mean(a[:,0])//W*W
        out.append([np.round(a,2).tolist(),[float(wd[0]),float(wd[1])],*map(float,(a[:,0].min(),a[:,0].max(),a[:,1].min(),a[:,1].max()))])
    json.dump(out,open('rivers.json','w'));print('rivers',len(out),'before',len(old))
    rc=lambda k:(lambda a:(np.clip(np.round(a[:,1]).astype(int),0,H-1),np.round(a[:,0]).astype(int)%W))(np.array(out[k][0]))
    vy,vx=z['vy'],z['vx'];ly,lx=rc(1);sy,sx=rc(2)
    ca=np.load('/home/user/ordaren/globe/build/cause.npy');j2=slice(None);ix2=np.round((ix[::2,::2]-.5)/2).astype(int)%(W//2);iy2=np.broadcast_to(np.arange(H//2)[:,None],(H//2,W//2));np.save('cause_b.npy',ca[iy2,ix2])
    np.savez('base4096.npz',F=F.astype('f4'),A=near(AA).astype('f4').ravel(),lab=near(lab).ravel(),vy=vy,vx=vx,ly=ly,lx=lx,sy=sy,sx=sx,**ms)
    lp=[[[float(a),b] for a,b in zip(fwd([q[0] for q in p],[q[1] for q in p]),[q[1] for q in p])] for p in J['lakes']];json.dump(lp,open('lakes8.json','w'))
    W8=json.load(open('wild8.json')) if 0 else None
    print('lakes',nd.label(ms['rl'])[1],'done',round(time.time()-T0))
