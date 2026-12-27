# Version 20, step 1: the bed of the Sarn (2026-12-27).
# Run it once in globe/build, on the files of version 19: python3 v20.py ; then python3 v20b.py
# The ground on both sides moves with the river, as at the Lorn in version 17: the pictures, the heights, the side rivers, the villages, the roads and the footpaths. The towns stay.
# Then the ground gets its true height: the river goes down all the way. In the plain it flows on its own gravel, above the land beside it. Two side rivers that ended on dry ground now reach the Sarn.
import json,math,re,sys
import numpy as np
from PIL import Image,ImageDraw
from scipy.interpolate import PchipInterpolator,RBFInterpolator,RectBivariateSpline
from scipy.ndimage import gaussian_filter,gaussian_filter1d,map_coordinates
from scipy.spatial import cKDTree
import patois
D=20000/360;Z=json.load(open('places.json'));RV=json.load(open('rivers.json'));cos=lambda la:np.cos(np.radians(la))
step=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
LL=lambda p:(lambda p:np.stack([(p[:,0]+.5)*360/4096-180,90-(p[:,1]+.5)*180/2048],1))(np.array(p,float).reshape(-1,2))
q=LL(RV[2][0]);t=np.r_[0,np.cumsum(np.hypot(np.diff(q[:,0])*cos(q[1:,1]),np.diff(q[:,1]))*D)];u=np.arange(0,t[-1],4.);q=np.stack([np.interp(u,t,q[:,k]) for k in(0,1)],1)
# 1. the wide bends: km from the spring, and km to the left bank. A side river pushes the Sarn to the other bank with its gravel, and hard ground turns it
BENDS=[(0,0),(130,0),(270,28),(395,-42),(500,18),
 (600,-36),                  # a river from the high range in the east
 (690,50),                   # the river from the west
 (795,-42),                  # the next river from the east
 (925,36),(1055,-46),        # the high ground of Pluvisem, then the hard edge of the forest hills in the east
 (1150,-8),(1225,42),        # the rapids end, and two rivers come from the west
 (1335,-34),(1440,26),(1575,-24),   # the plain: it meets the river from Donselva
 (1690,36),(1800,-30),(1935,22),    # the river from the west
 (2045,0),(2125,0),          # the bridge of Foscar
 (2235,-36),(2350,30),
 (2465,-38),                 # the river from the south
 (2590,6),(2700,26),(2790,-14),
 (2860,22),                  # the river from the crossroads in the north
 (2995,-24),(3125,18),
 (3235,-22),                 # the river from the south, in the narrow valley
 (3390,14),(3540,-12),(3680,0),(3900,0)]
w=PchipInterpolator(*np.array(BENDS,float).T)(u)
# 2. the small bends, with no rule in their size. They end before a town
rs=np.random.RandomState(7);noise=lambda k:(lambda a:a/a.std())(gaussian_filter1d(rs.randn(len(u)),k)-gaussian_filter1d(rs.randn(len(u)),k*2)*.3)
s=(noise(5)*7+noise(2.8)*3.6)*(.55+.45*np.sin(u/330+2)*np.sin(u/181))
TOWN=[a for a in Z['places'] if a['n'] not in('Veltra','Levot')]
for a in TOWN: s*=step((np.hypot((q[:,0]-a['x'])*cos(q[:,1]),q[:,1]-a['y'])*D-14)/45)
s*=step(np.minimum(u,u[-1]-u)/60);w=w+s
e=np.stack([gaussian_filter1d(q[:,0],10)*cos(q[:,1]),gaussian_filter1d(q[:,1],10)],1);e=np.gradient(e,axis=0);e/=np.hypot(*e.T)[:,None];off=np.stack([-e[:,1],e[:,0]],1)*w[:,None]   # km to the east and to the north
flat=lambda p:np.stack([(p[:,0]+36)*cos(p[:,1])*D,p[:,1]*D],1)   # km. The river stays near 36 west
X0,X1,Y0,Y1=-54.,-19.,-8.,47.;FAR=185
gx,gy=np.arange(X0,X1+.1,.12),np.arange(Y0,Y1+.1,.12);G=np.stack(np.meshgrid(gx,gy),-1).reshape(-1,2);uv=lambda p:(lambda a,b:np.stack([np.cos(b)*np.cos(a),np.cos(b)*np.sin(a),np.sin(b)],1)*10000/math.pi)(*np.radians(np.asarray(p,float).reshape(-1,2)).T)
T=cKDTree(uv(q));dg=T.query(uv(G))[0];ring=G[(dg>FAR)&(dg<FAR+90)];ring=ring[::9];still=np.array([[a['x'],a['y']] for a in TOWN if T.query(uv([a['x'],a['y']]))[0][0]<FAR]);k=np.arange(0,len(q),3)
pts=np.concatenate([uv(q[k]),uv(ring),uv(still)]);val=np.concatenate([off[k],np.zeros((len(ring)+len(still),2))])
F=np.zeros((len(G),2));m=dg<FAR+20;F[m]=RBFInterpolator(pts,val,neighbors=90,kernel='thin_plate_spline')(uv(G[m]))*(1-step((dg[m]-FAR+45)/60))[:,None]
F=gaussian_filter(F.reshape(len(gy),len(gx),2),(.8,.8,0));fe,fn=(RectBivariateSpline(gy,gx,F[...,k],kx=1,ky=1) for k in(0,1))
def shift(x,y): return fe.ev(y,x)/D/cos(y),fn.ev(y,x)/D
def fwd(p): p=np.array(p,float).reshape(-1,2);return p+np.stack(shift(*p.T),1)
def back(x,y):
    a,b=x,y
    for _ in range(80): dx,dy=shift(a,b);a,b=a*.6+(x-dx)*.4,b*.6+(y-dy)*.4
    dx,dy=shift(a,b);print('left over, km',float(np.abs(np.hypot(a+dx-x,b+dy-y)*D).max()));return a,b
on=lambda p:X0<p[0]<X1 and Y0<p[1]<Y1
# 3. the lines and the points
def move(p,r=2): v=fwd([a[:2] for a in p]);return [[round(float(b[0]),r),round(float(b[1]),r)] if on(a) and np.hypot(*(np.array(a[:2])-b))>.004 else list(a[:2]) for a,b in zip(p,v)]
km=lambda a,b:D*math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1]);L=lambda p:sum(km(a,b) for a,b in zip(p,p[1:]) if abs(a[0]-b[0])<90)
cell=lambda l:np.stack([(l[:,0]+180)*4096/360-.5,(90-l[:,1])*2048/180-.5],1)
for r in RV:
    p=np.array(r[0],float);l=LL(p);k=np.array([on(a) for a in l])
    if k.any(): p[k]=cell(fwd(l[k]));r[0]=np.round(p,2).tolist()
new=LL(RV[2][0]);print('Sarn, km',round(L(q.tolist())),'->',round(L(new.tolist())))
NT=cKDTree(uv(new));MORE=[]
for i,way in((30,[(-33.55,18.93),(-33.15,19.3),(-32.75,19.22)]),(68,[(-32.6,19.75)])):   # these two rivers ended on dry ground
    a=LL(RV[i][0][-1:])[0];l=[a,*fwd(way)];b=new[NT.query(uv(l[-1]))[1][0]];l=np.array([*l,b]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))];n=int(d[-1]/.06);l=PchipInterpolator(d,l)(np.linspace(0,d[-1],n+1))
    l[1:-1]+=np.stack([gaussian_filter1d(rs.randn(n-1),2.5)*.09,gaussian_filter1d(rs.randn(n-1),2.5)*.09],1)*np.minimum(1,np.minimum(np.arange(1,n),np.arange(n-1,0,-1))/4)[:,None];MORE.append((i,l));RV[i][0]+=np.round(cell(l[1:]),2).tolist();print('river',i,'goes on for km',round(L(l.tolist())),'to',b.round(2))
for r in RV: p=np.array(r[0]);r[2:]=[float(z) for z in(p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max())]
if 'line' in sys.argv: json.dump(RV,open('/tmp/rv20.json','w'));sys.exit()
# 4. the pictures and the heights
ST=1/45.5111*1.5;ax,ay=np.meshgrid(np.arange(X0,X1,ST),np.arange(Y1,Y0,-ST));bx,by=back(ax,ay);mx,my=bx-ax,by-ay
def source(lo,la): c=[(Y1-la)/ST,(lo-X0)/ST];return lo+map_coordinates(mx,c,order=1,mode='nearest'),la+map_coordinates(my,c,order=1,mode='nearest')
def box(d): return int((X0+180)*d)+1,int((X1+180)*d)-1,int((90-Y1)*d)+1,int((90-Y0)*d)-1
def draw(img,ox,oy,d,l,wide):
    """the new river, with soft edges, in the color that the rivers have"""
    im=Image.new('L',(img.shape[1]*4,img.shape[0]*4));dr=ImageDraw.Draw(im);p=[(float(((x+180)*d-ox)*4),float(((90-y)*d-oy)*4)) for x,y in l];dr.line(p,fill=255,width=max(2,round(wide*4)),joint='curve')
    return np.asarray(im.resize((img.shape[1],img.shape[0]),Image.BOX))/255.
for lv in(3,2,1,0):
    d=2048*2**lv/360;x0,x1,y0_,y1_=box(d);m=6;tx=range((x0-m)//2048,(x1+m)//2048+1);ty=range((y0_-m)//2048,(y1_+m)//2048+1)
    big=np.concatenate([np.concatenate([np.asarray(Image.open(f'../page/t/{lv}_{a}_{b}.webp').convert('RGB')) for a in tx],1) for b in ty],0);ox,oy=tx[0]*2048,ty[0]*2048
    lo,la=np.meshgrid((np.arange(x0,x1)+.5)/d-180,90-(np.arange(y0_,y1_)+.5)/d);a,b=source(lo,la);c=[(90-b)*d-.5-oy,(a+180)*d-.5-ox]
    n=np.stack([map_coordinates(big[...,k].astype('f4'),c,order=3) for k in range(3)],-1);same=np.hypot(a-lo,b-la)<1e-4;part=big[y0_-oy:y1_-oy,x0-ox:x1-ox].astype('f4');n=np.where(same[...,None],part,n)
    for i,l in MORE:
        ink=draw(n,x0,y0_,d,l,2.6*2**(lv-3)*(1 if i==30 else .6))[...,None];green=gaussian_filter(ink[...,0],3.2*2**(lv-3)*2)[...,None]*2.2;n=n*(1-np.clip(green,0,.4))+np.array([72,96,52])*np.clip(green,0,.4);n=n*(1-ink*.85)+np.array([56,112,118])*ink*.85
    o=big.copy();o[y0_-oy:y1_-oy,x0-ox:x1-ox]=np.clip(np.round(n),0,255)
    for i,a in enumerate(tx):
        for j,b in enumerate(ty):
            n,p=(v[j*2048:j*2048+2048,i*2048:i*2048+2048] for v in(o,big))
            if (n!=p).any(): Image.fromarray(n.astype('u1')).save(f'../page/t/{lv}_{a}_{b}.webp',quality=86,method=5);print('picture',lv,a,b)
im=np.asarray(Image.open('../page/height.png')).copy();h=im[...,0]*256.+im[...,1];d=im.shape[1]/360;x0,x1,y0_,y1_=box(d);lo,la=np.meshgrid((np.arange(x0,x1)+.5)/d-180,90-(np.arange(y0_,y1_)+.5)/d);a,b=source(lo,la);c=[(90-b)*d-.5,(a+180)*d-.5]
n=map_coordinates(h,c,order=1)-4000;im[y0_:y1_,x0:x1,2]=map_coordinates(im[...,2],c,order=0);kind=im[y0_:y1_,x0:x1,2]>>3
# the bed: the height of the river falls all the way, and never below the lake where it ends
at=lambda l:map_coordinates(n,[(90-l[:,1])*d-.5-y0_,(l[:,0]+180)*d-.5-x0],order=1)
tn=np.r_[0,np.cumsum(np.hypot(np.diff(new[:,0])*cos(new[1:,1]),np.diff(new[:,1]))*D)];H=gaussian_filter1d(at(new),6);LAKE=121.
def down(y):
    v=[];c=[]
    for z in y:
        v.append(float(z));c.append(1)
        while len(v)>1 and v[-2]<v[-1]: a=(v[-2]*c[-2]+v[-1]*c[-1])/(c[-2]+c[-1]);c[-2]+=c[-1];v[-2]=a;v.pop();c.pop()
    return np.repeat(v,c)
bed=gaussian_filter1d(down(H),25,mode='nearest');J=NT.query(uv(MORE[0][1][-1]))[1][0];end=183.   # the river from Donselva comes in at 187 m
tail=np.interp(tn[J:],[tn[J],tn[-1]],[end,LAKE]);bed[J:]=np.minimum(np.maximum(bed[J:],LAKE),tail);bed[:J]=np.maximum(bed[:J],end+(tn[J]-tn[:J])*.045);bed=np.minimum.accumulate(bed)
g=uv(np.stack([lo,la],-1).reshape(-1,2));dd,jj=NT.query(g);dd=dd.reshape(lo.shape);b_=bed[jj].reshape(lo.shape);lake=np.isin(kind,(4,5,6))
low=b_-dd*.32                                  # gravel that the river brought: high beside the water, and lower with each km
was=n.copy();plain=(la<25)&(la>5)&(lo>-39)
n=np.where(plain&(dd<140),np.maximum(n,low),n);e_=step((20-dd)/14);n=n*(1-e_)+np.minimum(n,b_)*e_;n=np.where(lake,was,n)   # the banks go up to the land
for i,l in MORE:
    e_=np.linspace(at(l[:1])[0],bed[NT.query(uv(l[-1]))[1][0]]+1,len(l));dm,jm=cKDTree(uv(l)).query(g);dm=dm.reshape(lo.shape);n=np.where(dm<9,e_[jm].reshape(lo.shape),n)
print('ground raised, most m',round(float((n-was).max())),'cut, most m',round(float((was-n).max())),'bed at the bends',[round(float(z)) for z in bed[::60]])
n=np.round(n+4000).astype(int);im[y0_:y1_,x0:x1,0]=n>>8;im[y0_:y1_,x0:x1,1]=n&255;Image.fromarray(im).save('../page/height.png',optimize=True)
# 5. the files
json.dump(RV,open('rivers.json','w'));c=0
for v in Z['vil']: b=move([v[:2]])[0];c+=b!=v[:2];v[:2]=b
print('villages and inns moved',c)
for i,r in enumerate(Z['roads']):
    if any(map(on,r['p'])): r['p']=move(r['p'])
Z['fp']=[move(p) if any(map(on,p)) else p for p in Z['fp']];json.dump(Z,open('places.json','w'),ensure_ascii=False)
s=open('../page/data.js').read();V=json.loads(re.search(r'const RIVERS=(.*?);\n',s,re.S)[1])
for r in V:
    if r['n']=='Sarn': r['q']=[[round(float(a),5),round(float(b),5)] for a,b in np.radians(fwd(np.degrees(r['q'])))]
s,n=re.subn(r'const RIVERS=.*?;\n',lambda m:'const RIVERS='+patois.say(json.dumps(V,ensure_ascii=False,separators=(',',':')))+';\n',s,count=1,flags=re.S);assert n
open('../page/data.js','w').write(s)
