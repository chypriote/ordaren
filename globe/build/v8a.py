# Version 8, step 1: the ground. Highland south of Dobeve, valley of the Sarn, new beds of the Lorn and of the river from Zommar.
import numpy as np,json;from scipy import ndimage as nd
J=json.load(open('v8.json'));h=np.load('h0.npy').copy();q=np.load('hl.npz');H,W=h.shape;d=np.pi/180;cl=np.cos((90-(np.arange(H)+.5)*180/H)*d)
LO=-180+(np.arange(W)+.5)*360/W;LA=90-(np.arange(H)+.5)*180/H;ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
z=np.load('base4096.npz');wt=z['mere']|z['mir']|z['rl']|z['fl']
dh=np.zeros_like(h);dh[900:1250]=q['dh'];X,Y=np.meshgrid(LO,LA)
dh*=1-(1-ss(-46.2,-44.2,X))*(Y<3)*(Y>-9.5)
s=nd.gaussian_filter(np.random.RandomState(3).randn(H,W).astype('f4'),2);s/=s.std();dh*=1+.07*s
h+=np.where(wt,0,dh)
def cells(p):  # every cell on a line
    o=[]
    for a,b in zip(p,p[1:]):
        n=max(2,int(np.hypot((b[0]-a[0]),(b[1]-a[1]))*W/360*2))
        for t in np.linspace(0,1,n,endpoint=False): o.append((min(H-1,int((90-(a[1]+(b[1]-a[1])*t))*H/180)),int((a[0]+(b[0]-a[0])*t+180)*W/360)%W))
    return [c for i,c in enumerate(o) if i==0 or c!=o[i-1]]
def bed(p,wd,dp,pw=1.6,rough=8):
    c=cells(p);c=[k for k in c if not wt[k]];y,x=np.array(c).T;g=nd.gaussian_filter(h,1.2)[y,x];b=np.minimum.accumulate(g)-12;e=b[-1];b=np.maximum(b,e+np.linspace(1,0,len(b))*min(120,len(b)*.25));b=np.minimum.accumulate(b)
    m=np.ones((H,W),bool);m[y,x]=0;D,ix=nd.distance_transform_edt(m,return_indices=True);lv=np.zeros((H,W),'f4');lv[y,x]=b;L=lv[ix[0],ix[1]];D*=4.88
    v=np.where(D<wd*1.6,L+8+dp*(D/wd)**pw,9e9);cut=(h-np.minimum(h,v));h[:]=np.where(wt,h,np.minimum(h,v));h[y,x]=b
    print(len(c)*4.88,'km, start',b[0],'end',b[-1],'deepest cut',float(cut[y,x].max()));return y,x,b
sy,sx,sb=bed(J['sarn'],45,900);bed(J['lorn'],40,350);bed(J['zom'],30,250)
np.save('h1.npy',h);np.save('dh.npy',dh)
