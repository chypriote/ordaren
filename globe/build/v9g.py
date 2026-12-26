# Version 9: the ground of three islands of the Mere. They become small rocks in the mud (idea of Nico). Needs isl_*.npy (isl9.py)
import sys,numpy as np,json;from scipy import ndimage as nd
b=dict(np.load('base.v8.npz'));F=b['F'];S=(slice(824,1144),slice(1848,2248));H,W=2048,4096
o,n=np.load('isl_world8.npy'),np.load('isl_world9_new.npy')
LO=-180+(np.arange(W)[S[1]]+.5)*360/W;LA=90-(np.arange(H)[S[0]]+.5)*180/H
h=F[0][S].copy();ch=np.abs(o-n)>.01;h2=np.where(ch,h+n-o,h);w=b['mere'][S]|((h2<0)&ch)
w&=~((h2>0)&ch)
lb,k=nd.label(~w)  # no crumbs of land where the large island was
for i in range(1,k+1):
    q=lb==i
    if q.sum()<4 and (q&ch).any(): w|=q;h2[q]=-20
F[0][S]=h2;new=w&~b['mere'][S];b['mere'][S]=w
old=np.load('base.v8.npz')['mere']
# the flat ground off Tendelo is lower: the tide covers it, and only its highest points stay as small islands (Nico)
lb,k=nd.label(~b['mere']);hh=F[0]
for x,y in((-12.35,-3.4),(-14.5,.65)):
    i=lb[int((90-y)*H/180),int((x+180)*W/360)];q=lb==i;print('low ground',i,int(q.sum()*23.8))
    assert i and q.sum()<3000
    hh[q]-=17;b['mere']|=q&(hh<0)
lb,k=nd.label(~b['mere']);sz=np.bincount(lb.ravel())
q=(lb>0)&(sz[lb]<4)&~old;b['mere']|=q;hh[q]=-20
b['rl']&=~nd.binary_dilation(b['mere'],iterations=3);newm=b['mere']&~old;b['rl'][:]=b['rl']
big=(lb>0)&(sz[lb]>125);mud=np.where(b['mere'],np.minimum(2.*nd.distance_transform_edt(~big),3.2*nd.distance_transform_edt(b['mere']))*7.324,0).astype('f4');np.save('mud.npy',mud)  # below about 130: mud at low tide
new=newm[S]
for i in(3,9,11,2,4): F[i][newm]=0
BR=[]
if 'benarve' in sys.argv:   # springs at Benarve, a brook to the river in the south, and black soil along it
    q=np.array([[-76.0,18.93],[-75.93,18.72],[-76.03,18.5],[-75.86,18.33],[-75.72,18.2],[-75.83,17.98],[-75.7,17.82],[-75.52,17.68],[-75.47,17.5],[-75.34,17.37]]);t=np.linspace(0,9,55)
    q=np.stack([np.interp(t,range(10),q[:,i]) for i in(0,1)],1);rs=np.random.RandomState(9);q[1:-1]+=nd.gaussian_filter1d(rs.randn(53,2),1.2,axis=0)*.035
    px=np.stack([(q[:,0]+180)*W/360-.5,(90-q[:,1])*H/180-.5],1);m=np.ones((H,W),bool)
    for x,y in px: m[int(y),int(x)]=0
    d=nd.distance_transform_edt(m)*4.9;F[9]=np.maximum(F[9],(.95*np.exp(-(d/(17+6*nd.gaussian_filter(rs.randn(H,W),6)*20))**2)).astype('f4'))
    BR=[[np.round(px,2).tolist(),[.8,1.5],px[:,0].min(),px[:,0].max(),px[:,1].min(),px[:,1].max()]]
np.savez('base4096.npz',**b)
g=lambda x,y:bool(b['mere'][int((90-y)*H/180),int((x+180)*W/360)])
R=json.load(open('rivers.v8.json'));keep=[]
for r in R:
    q=np.array(r[0]);m=[newm[min(H-1,int(y)),int(x)%W] for x,y in q]
    if sum(m)<.4*len(q): keep.append(r)
keep+=BR;json.dump(keep,open('rivers.json','w'));print('rivers',len(R),len(keep))
c=np.load('cause.v8.npy');z=newm;c[z.reshape(1024,2,2048,2).mean((1,3))>.5]=0;np.save('cause.npy',c)
lb,k=nd.label(~b['mere']);sz=np.bincount(lb.ravel())
for i in range(1,k+1):
    if 20<sz[i]<3000:
        q=np.argwhere(lb==i);print('island',np.round([-180+(q[:,1].mean()+.5)*360/W,90-(q[:,0].mean()+.5)*180/H],1),round(sz[i]*23.8),end=';')
