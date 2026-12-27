# Version 17: the Lorn winds (2026-12-27).
# Run it once in globe/build, on the files of version 16: python3 v17.py
# The ground on both sides moves with the river: the pictures, the heights, the side rivers, the villages, the roads and the footpaths. The towns stay.
import json,math,re
import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d,map_coordinates,zoom
from scipy.spatial import cKDTree
import patois
D=20000/360;Z=json.load(open('places.json'));RV=json.load(open('rivers.json'));cos=lambda la:np.cos(np.radians(la))
step=lambda t:(lambda t:1-t*t*(3-2*t))(np.clip(t,0,1))
q=np.array(RV[1][0]);q=np.stack([(q[:,0]+.5)*360/4096-180,90-(q[:,1]+.5)*180/2048],1);q=q[q[:,1]<34.2]
# 1. the wide bends, in km to the east. A side river pushes the Lorn to the other bank with its gravel, and hard ground turns it
BENDS=[(24.5,0),(22,0),(19.2,-38),   # the river from Graddon
 (15.3,68),                           # around the foot of the hills in the west
 (12.1,-30),                          # the large river from the crevices
 (9.6,34),(6.6,46),                   # the hills, then the river from the west
 (1.3,-78),                           # the two rivers from the lava steps
 (-2.9,38),(-5.4,-34),                # the hard steps end, then the next river from the east
 (-7.6,0),(-9.6,0),(-13.4,30),(-16.3,-46),(-18.2,16),(-19.8,0)]   # Coflens, and the rivers below it
y,s=np.array(BENDS,float)[::-1].T;s1=PchipInterpolator(y,s);y0,y1=y[0],y[-1]
i=np.argsort(q[:,1]);ry,rx=q[i,1],q[i,0]
def wide(x,y): f=step(np.abs((x-np.interp(y,ry,rx))*cos(y)*D)/170);return np.where((y>y0)&(y<y1),s1(np.clip(y,y0,y1)),0)*f/(D*cos(y)),0*y
# 2. the small bends, across the river, with no rule in their size. They end before a town
g=q+np.stack(wide(*q.T),1);t=np.r_[0,np.cumsum(np.hypot(np.diff(g[:,0])*cos(g[1:,1]),np.diff(g[:,1]))*D)];u=np.arange(0,t[-1],2.);g=np.stack([np.interp(u,t,g[:,0]),np.interp(u,t,g[:,1])],1)
rs=np.random.RandomState(12);noise=lambda k:(lambda a:a/a.std())(gaussian_filter1d(rs.randn(len(u)),k)-gaussian_filter1d(rs.randn(len(u)),k*2)*.3)
size=.55+.45*np.sin(u/310+1)*np.sin(u/173)   # quiet parts and restless parts
w=(noise(9)*7.5+noise(5)*4.2)*size
near=lambda a:np.hypot((g[:,0]-a['x'])*cos(g[:,1]),g[:,1]-a['y'])*D
for a in Z['places']: w*=1-step((near(a)-14)/45)
w*=1-step(np.minimum(u,u[-1]-u)/60)
e=np.stack([gaussian_filter1d(g[:,0],14)*cos(g[:,1]),gaussian_filter1d(g[:,1],14)],1);e=np.gradient(e,axis=0);e/=np.hypot(*e.T)[:,None];T=cKDTree(np.stack([g[:,0]*cos(g[:,1]),g[:,1]],1)*D)
def small(x,y):
    d,k=T.query(np.stack([x*cos(y),y],-1)*D,distance_upper_bound=52);n=np.isinf(d);k=np.where(n,0,k);f=np.where(n,0,w[k]*step(d/50));return f*e[k,1]/D/cos(y),-f*e[k,0]/D
def fwd(p):
    p=np.array(p,float).reshape(-1,2)
    for f in(wide,small): p=p+np.stack(f(*p.T),1)
    return p
def back(x,y):
    for f in(small,wide):
        a,b=x,y
        for _ in range(60): dx,dy=f(a,b);a,b=a*.6+(x-dx)*.4,b*.6+(y-dy)*.4
        dx,dy=f(a,b);print('left over, km',float(np.abs(np.hypot((a+dx-x),(b+dy-y))*D).max()));x,y=a,b
    return x,y
# 3. the pictures and the heights
X0,X1,Y0,Y1=35.4,47.2,-20.6,34.6;ST=1/45.5111*1.5;gx,gy=np.meshgrid(np.arange(X0,X1,ST),np.arange(Y1,Y0,-ST));bx,by=back(gx,gy);mx,my=bx-gx,by-gy
def source(lo,la): c=[(Y1-la)/ST,(lo-X0)/ST];return lo+map_coordinates(mx,c,order=1,mode='nearest'),la+map_coordinates(my,c,order=1,mode='nearest')
def box(d): return int((X0+180)*d)+1,int((X1+180)*d)-1,int((90-Y1)*d)+1,int((90-Y0)*d)-1
for lv in(3,2,1,0):
    d=2048*2**lv/360;x0,x1,y0_,y1_=box(d);m=6;tx=range((x0-m)//2048,(x1+m)//2048+1);ty=range((y0_-m)//2048,(y1_+m)//2048+1)
    big=np.concatenate([np.concatenate([np.asarray(Image.open(f'../page/t/{lv}_{a}_{b}.webp').convert('RGB')) for a in tx],1) for b in ty],0);ox,oy=tx[0]*2048,ty[0]*2048
    lo,la=np.meshgrid((np.arange(x0,x1)+.5)/d-180,90-(np.arange(y0_,y1_)+.5)/d);a,b=source(lo,la);c=[(90-b)*d-.5-oy,(a+180)*d-.5-ox]
    new=np.stack([map_coordinates(big[...,k].astype('f4'),c,order=3) for k in range(3)],-1);same=np.hypot(a-lo,b-la)<1e-4;part=big[y0_-oy:y1_-oy,x0-ox:x1-ox];o=big.copy();o[y0_-oy:y1_-oy,x0-ox:x1-ox]=np.where(same[...,None],part,np.clip(np.round(new),0,255))
    for i,a in enumerate(tx):
        for j,b in enumerate(ty):
            n,p=(v[j*2048:j*2048+2048,i*2048:i*2048+2048] for v in(o,big))
            if (n!=p).any(): Image.fromarray(n.astype('u1')).save(f'../page/t/{lv}_{a}_{b}.webp',quality=86,method=5);print('picture',lv,a,b)
im=np.asarray(Image.open('../page/height.png')).copy();h=im[...,0]*256.+im[...,1];d=im.shape[1]/360;x0,x1,y0_,y1_=box(d);lo,la=np.meshgrid((np.arange(x0,x1)+.5)/d-180,90-(np.arange(y0_,y1_)+.5)/d);a,b=source(lo,la);c=[(90-b)*d-.5,(a+180)*d-.5]
n=np.round(map_coordinates(h,c,order=1)).astype(int);im[y0_:y1_,x0:x1,0]=n>>8;im[y0_:y1_,x0:x1,1]=n&255;im[y0_:y1_,x0:x1,2]=map_coordinates(im[...,2],c,order=0);Image.fromarray(im).save('../page/height.png',optimize=True)
# 4. the lines and the points
on=lambda p:X0<p[0]<X1 and Y0<p[1]<Y1
def move(p,r=2): v=fwd(p);return [[round(float(b[0]),r),round(float(b[1]),r)] if on(a) and np.hypot(*(np.array(a[:2])-b))>.004 else list(a[:2]) for a,b in zip(p,v)]
for r in RV:
    p=np.array(r[0]);l=np.stack([(p[:,0]+.5)*360/4096-180,90-(p[:,1]+.5)*180/2048],1)
    if any(map(on,l)): v=fwd(l);k=np.array([on(a) for a in l]);p[k]=np.stack([(v[k,0]+180)*4096/360-.5,(90-v[k,1])*2048/180-.5],1);r[0]=np.round(p,2).tolist();r[2:]=[float(z) for z in(p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max())]
json.dump(RV,open('rivers.json','w'))
km=lambda a,b:D*math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1]);L=lambda p:sum(km(a,b) for a,b in zip(p,p[1:]) if abs(a[0]-b[0])<90)
n=0
for v in Z['vil']:
    b=move([v[:2]])[0];n+=b!=v[:2];v[:2]=b
print('villages and inns moved',n)
for i,r in enumerate(Z['roads']):
    if not any(map(on,r['p'])): continue
    a=L(r['p']);r['p']=move(r['p']);b=L(r['p'])
    if r['k']=='b': r['p']=move(q[(q[:,1]<25.08)&(q[:,1]>-8.45)][::4],3);r['km']=round(L(r['p'])/10)*10.;r['s']=[r['km']]
    print('road',i,round(a),round(b),r['km'])
Z['fp']=[move(p) if any(map(on,p)) else p for p in Z['fp']]
for p in Z['places']: print(p['n'],round(km(*move([[p['x'],p['y']]]),(p['x'],p['y'])),1)) if on((p['x'],p['y'])) else 0
json.dump(Z,open('places.json','w'),ensure_ascii=False)
def steps(p):
    q=[(round(x*100),round(y*100)) for x,y in p];o=list(q[0])
    for a,b in zip(q,q[1:]): o+=[(b[0]-a[0]+18000)%36000-18000,b[1]-a[1]]
    return o
J=lambda o:patois.say(json.dumps(o,ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read();V=json.loads(re.search(r'const RIVERS=(.*?);\n',s,re.S)[1])
for r in V:
    if r['n']=='Lorn': r['q']=[[round(float(a),5),round(float(b),5)] for a,b in np.radians(fwd(np.degrees(r['q'])))]
for k,v in dict(ROADS=J(Z['roads']),VILLAGES=J([[round(x*20),round(y*20),t] for x,y,t in Z['vil']]),PATHS=J([steps(p) for p in Z['fp']]),RIVERS=J(V)).items():
    s,n=re.subn(rf'const {k}=.*?;\n',lambda m:f'const {k}={v};\n',s,count=1,flags=re.S);assert n
open('../page/data.js','w').write(s)
