import sys,time;from world import *;from scipy import ndimage as nd;import water as w
W=int(sys.argv[1]);H=W//2;T=time.time();log=lambda *a:print(round(time.time()-T),*a,flush=True)
lon,lat=grid(W);F=shape(lon,lat,volcanoes(),0);log('shape')
h=F[0];cl=np.cos(np.radians(lat)).astype('f4');cell=180/H*KM
ash,q,ice,s2,rift,farm=F[1],F[14],F[6],F[5],F[8],F[9]
mere=(q>.5)&(h<0)
LO,LA=np.meshgrid(lon,lat);d=np.pi/180
dist=lambda a,b:np.degrees(np.arccos(np.clip(np.sin(LA*d)*math.sin(b*d)+np.cos(LA*d)*math.cos(b*d)*np.cos((LO-a)*d),-1,1)))
dmi=dist(*MIR);mir=(dmi<4.2)&(h<-190)
rl=(F[13]>.44)&(ice<.05)&(ash<.2)&(F[12]>-9)&(s2<.1)&(h>-50)&((90-(np.arange(H)[:,None]+.5)*180/H)>-41)&((90-(np.arange(H)[:,None]+.5)*180/H)<46)
# the river Vell: from the Mere to Mirova, over the lowest ground
cost=(1+np.clip(h,0,3000)/120.+np.clip(F[4],0,1)*30).astype('f8');cost*=np.exp(1.5*nd.gaussian_filter(np.random.RandomState(3).randn(H,W),W/400)*W/400*3.5);cost[mere]=.4
i0=int(np.argmin(dist(MIR[0],MIR[1])));p,_=w.path(cost,i0,((dist(0,3)<11)).ravel(),cl);p=np.array(p)
py,px=np.divmod(p,W);dry=~mere[py,px]&~mir[py,px];k=np.where(dry)[0];py,px=py[k],px[k]   # order: Mere -> Mirova
prof=np.linspace(-2,-190,len(k));vell=np.zeros((H,W),bool);vell[py,px]=1
D,ix=nd.distance_transform_edt(~vell,return_indices=True);lev=np.zeros((H,W),'f4');lev[py,px]=prof;L=lev[ix[0],ix[1]]
kk=D*cell;v=np.exp(-(kk/70)**2);h[:]=np.where((s2<.5)&~mere&~mir,np.minimum(h,h*(1-v)+(L+20)*v),h);h[py,px]=prof;log('vell',len(k)*cell)
# two long rivers from the high range: the Lorn to Mirova, the Sarn to the first rift lake
RV={}
def valley(n,pts,z0,z1):
    c=(1+np.clip(h,0,4000)/160.).astype('f8')*np.exp(1.2*np.repeat(np.repeat(nd.gaussian_filter(np.random.RandomState(len(n)+int(abs(pts[0][0]))).randn(1024,2048),2048/330)*2048/330*3.5,H//1024,0),W//2048,1));c[mere]=99;c[rl]=.6 if n=='Lorn' else 3
    q=[]
    for a,b in zip(pts,pts[1:]):
        e=np.zeros(H*W,bool);ij=lambda t:int((90-t[1])*H/180)*W+int((t[0]+180)*W/360)%W
        e[ij(b)]=1;p,_=w.path(c,ij(a),e,cl);q+=[int(t) for t in p[::-1]]
    y,x=np.divmod(np.array(q),W);k=~mir[y,x];y,x=y[k],x[k];pr=np.linspace(z0,z1,len(y));m=np.ones((H,W),bool);m[y,x]=0
    D,ix=nd.distance_transform_edt(m,return_indices=True);lv=np.zeros((H,W),'f4');lv[y,x]=pr;v=np.exp(-(D*cell/85)**2);L=lv[ix[0],ix[1]]
    h[:]=np.where((s2<.5)&~mere&~mir,np.minimum(h,h*(1-v)+(L+15*D/4)*v),h);h[y,x]=np.minimum(h[y,x],pr);RV[n]=(y,x);log(n,len(y)*cell)
    return m
pel=dist(*PEL)*(1+.9*F[12])<1.9;rl|=pel;h[pel]=np.minimum(h[pel],120)
m1=valley('Lorn',[(46,44),(43,25),(41.5,-9),(38.5,-23)],900,-185);m2=valley('Sarn',[(-33,43),(-35,19),(-38,5),(-48.5,-3)],900,125)
near=nd.binary_dilation(~m1|~m2,iterations=max(1,W//1400));rl&=~near|pel
# end lake of the farmland rivers, in the lowest land
fz=(farm>.6)&(rift<.03);hh=np.where(fz,nd.gaussian_filter(h,W/700),9e9);fl=np.zeros((H,W),bool)
for n in range(3):
    m=np.unravel_index(np.argmin(hh),hh.shape) if n else (int((90-LAKE[1])*H/180),int((LAKE[0]+180)*W/360));dd=dist(lon[m[1]],lat[m[0]]);r=[5.2,1.7,1.4][n];z=dd*(1+1.1*F[12]);fl|=(z<r)&fz;hh[dd<14]=9e9
    log('farm lake',lon[m[1]],lat[m[0]],h[m])
sea=(s2>.9)&(h<-1500)
off=(ash>.93)|(ice>.6)
seed=mere|mir|rl|fl|sea|off|vell
nz=np.random.RandomState(8);h+=np.where(seed,0,sum(nd.gaussian_filter(nz.randn(H,W).astype('f4'),g,mode=('nearest','wrap'))*g*a for g,a in((.6,14),(1.5,30),(3.5,40)))*(1-.7*s2));h0=h.copy();K0=np.clip(1-ash*1.2,0,1)*(1-ice)*(1-.75*F[7])*(1-.35*farm)*(1+.6*F[2])*(1-.6*F[23])*(1-.6*s2)
rain=(np.clip(F[11],.06,2)*(cell*cell*cl[:,None])).astype('f4').ravel();rain[off.ravel()]=0
floor=np.where(s2>.5,h-250,np.maximum(h-1500,np.minimum(h,8))).astype('f4').ravel()
hr=h.ravel()
for it in range(int(sys.argv[2])):
    f,par,order=w.flood(h,seed);rec,ds=w.receivers(f,par,H,W,cl,cell);A=w.accumulate(rec,order,rain)
    w.carve(hr,f,rec,ds,order,A,(K0*.20).astype('f4').ravel(),.5,floor)
    # soft slopes
    s=nd.uniform_filter(h,3,mode=('nearest','wrap'));np.copyto(h,np.where(seed,h,h*.8+s*.2));log('erosion',it,float((h0-h).mean()))
f,par,order=w.flood(h,seed);rec,ds=w.receivers(f,par,H,W,cl,cell);A=w.accumulate(rec,order,rain)
lab=np.zeros(H*W,'u1');lab[mere.ravel()]=1;lab[mir.ravel()]=2;lab[vell.ravel()]=3;lab[rl.ravel()]=4;lab[fl.ravel()]=5;lab[sea.ravel()]=6;lab[off.ravel()]=7;w.labels(rec,order,lab)
F[0]=np.where(mere|mir|rl|fl,h,f.reshape(H,W))
# farmland: only where good soil and water meet. Fields follow the rivers, the lake shores, the edge of the old lava and the dead cones
A2=A.reshape(H,W);l2=lab.reshape(H,W);dg=180/H;ed=lambda m,r:np.exp(-(nd.distance_transform_edt(~m)*dg/r)**2)
nv=(l2>0)&(l2<6);near=np.maximum.reduce([ed((A2>20000)&nv,.55),ed((A2>90000)&nv,1.0),ed((A2>350000)&nv,1.7),ed(fl,2.0)*1.1,ed(F[7]>.5,3.2)*.95])
rn=np.random.RandomState(21).randn(512,1024).astype('f4');rn=nd.gaussian_filter(rn,2.2,mode=('nearest','wrap'))*2+nd.gaussian_filter(rn[::-1],7,mode=('nearest','wrap'))*5
rn=nd.zoom(rn,(H//512,W//1024),order=1)
cone=(F[10]>.12)&(F[25]>.3)&(F[7]<.2);near=np.maximum(near,ed(cone,.9))
F[9]=np.clip((F[25]*near*1.25+rn*.16-.38)*2.6,0,1)*np.clip(F[25]*3,0,1)*(F[7]<.4)*(1-F[17])*np.clip(1-(F[2]-.15)*4,0,1)
ar=np.cos(np.radians(lat))[:,None];print('farm part of the world',float((F[9]*ar).sum()/(np.ones((H,W))*ar).sum()))
np.savez(f'base{W}.npz',F=F,rec=rec,order=order,A=A,lab=lab,mere=mere,mir=mir,rl=rl,fl=fl,sea=sea,vy=py,vx=px,ly=RV['Lorn'][0],lx=RV['Lorn'][1],sy=RV['Sarn'][0],sx=RV['Sarn'][1]);log('done')
