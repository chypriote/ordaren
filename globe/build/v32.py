# Version 32: a small path from Vannot to Zafred, along a river and then from village to village, with a new farm village (2026-12-28).
# Run it once in globe/build, on the files of version 31: python3 v32.py
import heapq,json,math,re
import numba as nb,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,gaussian_filter1d
from scipy.spatial import cKDTree
import patois
Z=json.load(open('places.json'));R=Z['roads'];VIL=Z['vil'];say=patois.say;DEG=20000/360
v19,v20=open('v19.py').read(),open('v20b.py').read()
exec(v19[v19.index('dx=lambda'):v19.index('dist=lambda')])   # dx, km, L, r10, uv, near, thick
P={say(p['n']):p for p in Z['places']};at=lambda n:(P[n]['x'],P[n]['y'])
road=lambda n,a,b:next(r for r in R if (say(r['n']),say(r['a']),say(r['b']))==(n,a,b))
gran=road('Grancausse','Zommar','Vannot')['p'][::-1];bras=road('Brascalon','Picendre','Zommar')['p']
# 1. the line: on Grancausse from Vannot, beside the river, on the footpaths of the villages to the inn, then on Brascalon to Zafred
RV=json.load(open('rivers.json'))
river=np.array(next(r[0] for r in RV if abs((r[0][0][0]+.5)*360/4096-180-79.54)<.05),float)
river=np.stack([(river[:,0]+.5)*360/4096-180,90-(river[:,1]+.5)*180/2048],1).tolist()
g,b=thick(gran),thick(bras);gt,bt=cKDTree(uv(g)),cKDTree(uv(b))
r=thick(river);d=gt.query(uv(r))[0]
start=max(i for i,q in enumerate(r) if d[i]<6 and q[1]<-22)          # the river leaves the road here
end=next(i for i in range(start,len(r)) if bt.query(uv(r[i]))[0][0]<6)  # and comes to Brascalon here
s=gaussian_filter1d(np.array(r[start:end+1]),3,axis=0,mode='nearest')
t=np.gradient(s,axis=0);flat=math.cos(math.radians(s[:,1].mean()));n=np.stack([-t[:,1]/flat,t[:,0]*flat],1);n/=np.hypot(n[:,0]*flat,n[:,1])[:,None]
beside=(s+n*4/DEG)[::5].tolist()+[(s+n*4/DEG)[-1].tolist()]   # 4 km west of the water
# 2. the village: beside the river, where the next village is farthest away
carts=cKDTree(uv([q for x in R if x['k']=='r' for q in thick(x['p'])]))
homes=cKDTree(uv([v[:2] for v in VIL if v[2] in(1,2,4,5)]))
spots=[[round(q[0]*20)/20,round(q[1]*20)/20] for q in thick(beside)]
new=max((q for q in spots if carts.query(uv(q))[0][0]>11),key=lambda q:homes.query(uv(q))[0][0])
print('village',new,'next village',round(float(homes.query(uv(new))[0][0])),'km')
# the path goes by the new village to the last village of a chain of footpaths, and on these footpaths to the inn
last,inn=[75.35,-20.85],[75.05,-17.94]
assert [*inn,0] in VIL
chain,q=[],last
while km(q,inn)>10:
    p=next(p for p in Z['fp'] if p[0]==q);chain.append(p);q=p[-1]
river_part=beside[:near(beside,new)]+[new]+[q for q in beside[near(beside,new)+1:near(beside,last)] if q[1]>new[1]+.15 and q[1]<last[1]-.15]+[last]
i=near(gran,river_part[0]);j=near(bras,inn);z=near(bras,at('Zafred'))
assert z<j,(z,j)
way=[list(q) for q in gran[:i+1]]+river_part+[q for p in chain for q in p[1:]]+[list(q) for q in bras[z:j+1][::-1]]
way=[[round(float(x),2),round(float(y),2)] for x,y in way];way=[way[0]]+[y for x,y in zip(way,way[1:]) if x!=y]
km_=r10(L(way));R.append(dict(n='',o='',k='f',km=km_,a=P['Vannot']['n'],b=P['Zafred']['n'],v=[],s=[km_],p=way))
Z['fp']=[p for p in Z['fp'] if p not in chain]   # these footpaths are the path now
print('path',km_,'km,',len(chain),'footpaths are part of it')
# 3. its fields, copied from the nearest farm village that has good ones
exec(v19[v19.index('def split(a,r,r1,flow):'):v19.index('rs=np.random.RandomState(5)')])
K=16384/360;X0,Y0=int((new[0]+180)//45),int((90-new[1])//45);tile=f'../page/t/3_{X0}_{Y0}.webp'
A=np.asarray(Image.open(tile).convert('RGB')).copy();WAS=A.copy();im=Image.new('L',(16384,8192));dr=ImageDraw.Draw(im)
for x in RV: dr.line([(a*4+2,c*4+2) for a,c in x[0]],fill=1,width=1+round(x[1][1]))
FLOW=np.asarray(im)[Y0*2048:Y0*2048+2048,X0*2048:X0*2048+2048]>0
def view(q,h):
    y,x=int(round((90-q[1])*K))-Y0*2048,int(round((q[0]+180)*K))-X0*2048;assert h<=y<2048-h and h<=x<2048-h
    return np.ix_(np.arange(y-h,y+h+1),np.arange(x-h,x+h+1))
for v in sorted((v for v in VIL if v[2]==1),key=lambda v:km(v,new)):
    low,m,wet=split(WAS[view(v,22)],22,9,FLOW[view(v,22)])
    if m.sum()>45: break
print('fields like',v[:2])
at_new=view(new,22);now=A[at_new].astype(float);e=(gaussian_filter(m,.9)*~(FLOW[at_new]|(now[...,2]>now[...,0]+8)))[...,None]
A[at_new]=np.clip(now*(1-e)+WAS[view(v,22)]*e,0,255).round().astype('u1')
D=A.astype(float)-WAS
for lv in(3,2,1,0):
    x0,y0=X0*2048>>(3-lv),Y0*2048>>(3-lv);h=D.shape[0]
    f=f'../page/t/{lv}_{x0//2048}_{y0//2048}.webp';t=np.asarray(Image.open(f).convert('RGB')).astype(float)
    t[y0%2048:y0%2048+h,x0%2048:x0%2048+h]+=D;Image.fromarray(np.clip(np.round(t),0,255).astype('u1')).save(f,quality=86,method=5)
    D=D.reshape(h//2,2,h//2,2,3).mean((1,3))
VIL.append([*new,1])
# 4. footpaths that cross or follow the new path are drawn again
line=cKDTree(uv(thick(river_part)))
def hit(p):
    d=line.query(uv(thick(p)))[0];return bool((d[:-2]<2.5).any() or (d<10).sum()>15)   # it may end on the path, not run over it or beside it
lost=[p for p in Z['fp'] if hit(p)]
while True:   # and the paths that ended on these paths
    t=cKDTree(uv([q for p in lost for q in thick(p)]));more=[p for p in Z['fp'] if p not in lost and t.query(uv(p[-1]))[0][0]<2.5 and carts.query(uv(p[-1]))[0][0]>4]
    if not more: break
    lost+=more
Z['fp']=[p for p in Z['fp'] if p not in lost];print('paths to draw again',len(lost))
exec(v19[v19.index('W,H=8192,4096'):v19.index('net=np.zeros((H,W),bool);spot={}')]);C_+=wet*60;exec(v20[v20.index('def grow('):v20.index('at=lambda *k')])
Z['fp']+=grow([p[0] for p in lost]+[new],[x['p'] for x in R if x['k'] in 'rwomcfp']+Z['fp'],600.)
json.dump(Z,open('places.json','w'),ensure_ascii=False)
fp=Z['fp'];exec(v19[v19.index('def steps(p):'):])   # page/data.js
