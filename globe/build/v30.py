# Version 30: the corrections after the audit of geography and geology (2026-12-28).
# Run it once in globe/build, on the files of version 29: python3 v30.py
# Rivers that climbed get a downhill valley, and four rivers that stopped on dry ground reach water. Some heights change:
# the mud of the Mere, lakes that lay far below their shores, the high lake behind Cadorle, and the sill before Sorenamai.
# Cadorle and Nienfer move south-west, and the road over the main pass goes through Cadorle, on the lowest way.
import heapq,json,math,re,sys
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter,gaussian_filter1d
import patois
sys.path.insert(0,'..');import check
Z=json.load(open('places.json'));R=Z['roads'];say=patois.say;DEG=20000/360
v19=open('v19.py').read()
exec(v19[v19.index('dx=lambda'):v19.index('dist=lambda')])   # dx, km, L, r10, uv, near, thick
G=check.Globe('..')                                                        # the globe of version 29
im=np.array(Image.open('../page/height.png'));h=im[...,0]*256.+im[...,1]-4000;land=im[...,2]>>3;H,W=h.shape;was=h.copy()
P={say(p['n']):p for p in Z['places']}
cell=lambda q:(min(H-1,int((90-q[1])*H/180)),int((q[0]+180)*W/360)%W)
mid=lambda c:((c[1]+.5)*360/W-180,90-(c[0]+.5)*180/H)
def four(q):   # the four cells that give the height at a point
    y=(90-q[1])*H/180-.5;x=(q[0]+180)*W/360-.5;i,j=int(math.floor(y)),int(math.floor(x))
    return [(min(H-1,max(0,a)),b%W) for a in(i,i+1) for b in(j,j+1)]
def height(l):
    y=np.clip((90-l[:,1])*H/180-.5,0,H-1.001);x=(l[:,0]+180)*W/360-.5;i,j=np.floor(y).astype(int),np.floor(x).astype(int);f,e=y-i,x-j
    v=lambda a,b:h[a,b%W]
    return (v(i,j)*(1-e)+v(i,j+1)*e)*(1-f)+(v(i+1,j)*(1-e)+v(i+1,j+1)*e)*f
# 1. lakes and mud
lab=nd.label(land==6)[0];ids=np.arange(1,lab.max()+1);ring=nd.grey_dilation(lab,size=3);ring[lab>0]=0
low=nd.minimum(h,ring,ids);shore=nd.median(h,ring,ids);level=nd.median(h,lab,ids)
great=int(np.argmax(np.bincount(lab.ravel())[1:]))+1;high=lab[cell((156.0,24.87))]
h[lab==great]=low[great-1]-1;print('great lake level',low[great-1]-1)
for k in ids[(level==120)&(shore-level>500)]:
    if k!=high: h[lab==k]=low[k-1]-1;print('deep lake',k,int(low[k-1]-1))
h[lab==high]=2400;h[ring==high]=np.maximum(h[ring==high],2420)
h[land==13]=np.maximum(h[land==13],-18)
for n,z in(('Sasban',-10),('Trevoz',-10),('Madrel',P['Madrel']['h']),('Porzate',P['Porzate']['h'])):
    for c in four((P[n]['x'],P[n]['y'])): h[c]=max(h[c],z) if land[c] in(4,13) or c==cell((P[n]['x'],P[n]['y'])) else h[c]
    h[cell((P[n]['x'],P[n]['y']))]=z;P[n]['h']=int(z)
# 2. the sea before Sorenamai: a low sill closed its bay
def flood(start,target):
    """the way from start to the target that climbs least"""
    seen={start:None};Q=[(h[start],0,start)];n=0
    while Q:
        lv,_,c=heapq.heappop(Q)
        if target(c): break
        for di in(-1,0,1):
            for dj in(-1,0,1):
                a=(min(H-1,max(0,c[0]+di)),(c[1]+dj)%W)
                if a not in seen: seen[a]=c;n+=1;heapq.heappush(Q,(max(lv,h[a]),n,a))
    p=[]
    while c: p.append(c);c=seen[c]
    return p[::-1]
sea=nd.label(h<=370)[0];sea=sea==sea[cell((0,-60))]
way=flood(cell((P['Sorenamai']['x'],P['Sorenamai']['y'])),lambda c:sea[c]);way+=[(a[0],b[1]) for a,b in zip(way,way[1:])]   # no corner to corner step
sill=[c for c in way if h[c]>365]
for c in sill: h[c]=365
print('sill cells',len(sill))
# 3. rivers: four reach water, then the five new or climbing lines run downhill
RV=json.load(open('rivers.json'))
line=lambda k:(lambda p:np.stack([(p[:,0]+.5)*360/4096-180,90-(p[:,1]+.5)*180/2048],1))(np.array(RV[k][0]))
def unwrap(l): l=l.copy();l[:,0]=np.degrees(np.unwrap(np.radians(l[:,0])));return l
river=np.full((H,W),-1)
for k in range(len(RV)):
    for q in line(k): river[cell((q[0],q[1]))]=k
def wind(way):
    w=np.array(way);d=np.r_[0,np.cumsum(np.hypot(*np.diff(w,axis=0).T))];n=int(d[-1]/.02);l=PchipInterpolator(d,w)(np.linspace(0,d[-1],n+1))
    rs=np.random.RandomState(30);a=np.stack([gaussian_filter1d(rs.randn(n+1),4)*.05+gaussian_filter1d(rs.randn(n+1),1.6)*.012 for _ in(0,1)],1)
    return l+a*np.minimum(1,np.minimum(np.arange(n+1),np.arange(n,-1,-1))/8)[:,None]
NEW={};whole={}
for k in(7,344,346,339):
    l=unwrap(line(k))
    if k!=7 and height(l[:1])[0]<height(l[-1:])[0]: l=l[::-1]
    lake=lambda c:lab[c]==great if k==7 else (lab[c]>0 or (river[c]>=0 and river[c]!=k))
    way=unwrap(np.array([l[-1]]+[mid(c) for c in flood(cell(((l[-1,0]+180)%360-180,l[-1,1])),lake)[1:]]))
    way[:,0]+=360*round((l[-1,0]-way[0,0])/360)
    way[1:-1]=gaussian_filter1d(way,2,axis=0,mode='nearest')[1:-1]
    pts=way[::2].tolist()+([way[-1].tolist()] if len(way)%2==0 else []);way=wind([a for a,b in zip(pts,pts[1:]) if np.hypot(a[0]-b[0],a[1]-b[1])>.01]+[pts[-1]])
    NEW[k]=way;whole[k]=np.concatenate([l,way[1:]]);print('river',k,'goes on',round(float(L(way.tolist()))),'km')
for k in(0,398):
    whole[k]=unwrap(line(k))
target=np.full(h.shape,np.inf)
for k,l in whole.items():
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))];u=np.arange(0,d[-1],.03);q=np.stack([np.interp(u,d,l[:,0]),np.interp(u,d,l[:,1])],1);q[:,0]=(q[:,0]+180)%360-180
    z=np.minimum.accumulate(height(q));print('river',k,'deepest cut, m',int((height(q)-z).max()))
    for a,t in zip(q,z):
        for c in four(a): target[c]=min(target[c],t)
on=np.isfinite(target);D,(I,J)=nd.distance_transform_edt(~on,return_indices=True)
bank=(D<=3)&~np.isin(land,[4,5,6])
h[bank]=np.minimum(h[bank],target[I,J][bank]+150*np.maximum(D-1,0)[bank]);h=np.round(h)
for k,l in whole.items():
    if k not in NEW: continue
    p=np.round(np.stack([(l[:,0]+180)*4096/360-.5,(90-l[:,1])*2048/180-.5],1),2);RV[k][0]=p.tolist();RV[k][2:]=[float(z) for z in(p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max())]
json.dump(RV,open('rivers.json','w'))
def ink(l,w,hh,ox,oy,d,wide):
    a=Image.new('L',(w*4,hh*4));q=[(float(((x+180)*d-ox)*4),float(((90-y)*d-oy)*4)) for x,y in l];dr=ImageDraw.Draw(a)
    for j in range(len(q)-1): dr.line(q[j:j+2],fill=255,width=max(2,round(wide*4)),joint='curve')
    return np.asarray(a.resize((w,hh),Image.BOX))/255.
for k,l in NEW.items():   # the new part of each river and the green ground beside it, as in version 29
    l=l.copy();l[:,0]-=360*math.floor((l[:,0].min()+180)/360)
    for lv in(3,2,1,0):
        d=2048*2**lv/360;sc=2**(lv-3);x0,x1=int((l[:,0].min()+180)*d-20*sc-8),int((l[:,0].max()+180)*d+20*sc+8);y0,y1=int((90-l[:,1].max())*d-20*sc-8),int((90-l[:,1].min())*d+20*sc+8)
        a=ink(l,x1-x0,y1-y0,x0,y0,d,RV[k][1][1]*sc)[...,None];g=np.clip(gaussian_filter(a[...,0],6*sc)[...,None]*2.2,0,.35);n=2**(lv+1)
        for tx in range(x0//2048,x1//2048+1):
            for ty in range(y0//2048,y1//2048+1):
                f=f'../page/t/{lv}_{tx%n}_{ty}.webp';t=np.asarray(Image.open(f).convert('RGB')).astype('f4').copy();u0,u1,v0,v1=max(x0,tx*2048),min(x1,tx*2048+2048),max(y0,ty*2048),min(y1,ty*2048+2048);b=t[v0-ty*2048:v1-ty*2048,u0-tx*2048:u1-tx*2048];c=(slice(v0-y0,v1-y0),slice(u0-x0,u1-x0))
                b[:]=b*(1-g[c])+np.array([72,96,52])*g[c];b[:]=b*(1-a[c]*.85)+np.array([56,112,118])*a[c]*.85;Image.fromarray(np.clip(np.round(t),0,255).astype('u1')).save(f,quality=86,method=5);print('picture',lv,tx%n,ty)
# 4. each lake holds its water. A lake on a slope, or one more than 500 m deep, takes the middle of its shore, or lower, at the lowest point of a river that
# runs into it or beside it, because that river would drain it. Then the low ground around it rises to the water
lk=nd.label(land==6,structure=np.ones((3,3)))[0]
for a,b in zip(lk[:,0],lk[:,-1]):
    if a and b and a!=b: lk[lk==b]=a
ids=[int(i) for i in np.unique(lk) if i];nb=np.stack([np.roll(lk,(a,b),(0,1)) for a in(-1,0,1) for b in(-1,0,1)])
rim=nd.grey_dilation(lk,size=3,mode='wrap');rim[lk>0]=0
level={i:round(float(m if a-b>20 or m-w>500 else w)) for i,m,w,a,b in zip(ids,nd.median(h,rim,ids),nd.median(h,lk,ids),nd.maximum(h,lk,ids),nd.minimum(h,lk,ids))}
course=[];below=[];climb=lambda z:(z-np.minimum.accumulate(z)).max()
for k in range(len(RV)):
    l=unwrap(line(k));d=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))];u=np.arange(0,d[-1],.05);q=np.stack([np.interp(u,d,l[:,0]),np.interp(u,d,l[:,1])],1)
    z=height(q)
    if z[0]<z[-1]: q,z=q[::-1],z[::-1]
    course.append((q,climb(z)))
    y,x=np.array([cell(a) for a in q]).T;on=lk[y,x];through=[]
    close=np.concatenate([nb[:,a,b] for a,b in np.array([four(a) for a in q]).transpose(1,2,0)])   # lakes whose shore gives a height to the river
    for i in [int(v) for v in np.unique(close) if v]:
        inside=np.where(on==i)[0]
        if len(inside):
            if inside[0]<=5: continue   # the river comes out of this lake
            up=z[:inside[0]][on[:inside[0]]==0];through.append((inside[0],i))
        else: up=z[(close==i).any(0)&(on==0)]   # it runs beside the lake
        if len(up): level[i]=min(level[i],int(up.min()))
    through.sort();below+=[(a[1],b[1]) for a,b in zip(through,through[1:])]
for _ in range(20):   # a lake down a river is not higher than the lake above it
    for a,b in below: level[b]=min(level[b],level[a])
lv=np.full(lk.max()+1,-np.inf);was4=h.copy()
for i,z in level.items(): h[lk==i]=z;lv[i]=z+1
hold=lv[nb].max(0);hold[(lk>0)|np.isin(land,[4,5,13])]=-np.inf
h[:]=np.maximum(h,hold)
for k,(q,old) in enumerate(course):   # a river that now climbs gets its valley cut again, but not below the water of a lake
    z=height(q)
    if climb(z)-old>20:
        print('river',k,'cut, m',int((z-np.minimum.accumulate(z)).max()))
        for a,t in zip(q,np.minimum.accumulate(z)):
            for c in four(a):
                if not lk[c]: h[c]=max(hold[c],min(h[c],round(t)))
print('lakes',len(level),'ground raised',int(((h>was4)&(lk==0)).sum()))
for n in Z['places']:
    q=np.array([(n['x'],n['y'])]);z=height(q)[0]
    new,h[:]=h.copy(),was4;old=height(q)[0];h[:]=new
    if abs(z-old)>=1: n['h']=int(round(z));print('higher place',say(n['n']),int(round(old)),'->',n['h'])
v=(h+4000).astype(int);im[...,0]=v>>8;im[...,1]=v&255;Image.fromarray(im).save('../page/height.png',optimize=True)
# 5. Cadorle and Nienfer: south-west, to the lowest way over the range
def move(n,q,text):
    p=P[n];p.update(x=q[0],y=q[1],h=int(height(np.array([q]))[0]));p['l']=text(p['l']);print(n,'->',q,p['h'],'m')
NEWCAD=(155.4,23.55)
move('Cadorle',NEWCAD,lambda l:[l[0],'It holds the main pass over the far range. Its towers stand on the mountain tops, and a long tunnel brings water from a high lake.',l[2]])
move('Nienfer',(155.62,23.58),lambda l:l)
move('Sorenamai',(P['Sorenamai']['x'],P['Sorenamai']['y']),lambda l:l)
P['Modorumi']['l'][1]=P['Modorumi']['l'][1].replace('Mirova is the last water','For the Sorenai, Mirova is the last water')
P['Ovarim']['l'][1]=P['Ovarim']['l'][1].replace('had a harbour here before the southern sea died.','had their last harbour here, when Mirova stood higher.')
road=lambda a,b:next(r for r in R if r['k']=='r' and (say(r['a']),say(r['b']))==(a,b))
e,w=road('Solvano','Cadorle'),road('Cadorle','Girest');p,q=e['p'],w['p']
i=min(range(len(q)),key=lambda i:km(q[i],NEWCAD))
j=min(range(len(p)),key=lambda j:km(p[j],(157.93,23.21)))   # the east end of the climb to the old town
new=[[round(float(x),2),round(float(y),2)] for x,y in G.best(tuple(p[j]),NEWCAD)]
for k,c in enumerate(new[1:-1],1): c[1]=round(c[1]+(.03,-.01,.02,-.03,.01)[k%5],2)   # a road is not a ruled line
e['p'],w['p']=p[:j]+new,[list(NEWCAD)]+q[i+1:]
for r in(e,w):
    st=[P[say(x)] for x in r['v']];l=r['p'];at=[0]+[near(l,(x['x'],x['y'])) for x in st]+[len(l)-1]
    r['s']=[r10(L(l[u:v+1])) for u,v in zip(at,at[1:])];r['km']=sum(r['s']);print(say(r['a']),say(r['b']),r['s'])
for a,path in enumerate(Z['fp']):   # the footpath that ended at the old town
    if km(path[-1],(156.45,24.35))<3:   # it goes to the road, and ends where it meets it
        way=G.best(tuple(path[0]),NEWCAD);road_=check.dense(e['p']+w['p'])[0];gap=[min((km(c,q),j) for j,q in enumerate(road_)) for c in way]
        i=next(i for i,g in enumerate(gap) if g[0]<8)
        Z['fp'][a]=[[round(float(x),2),round(float(y),2)] for x,y in way[:i]+[road_[gap[i][1]]]];print('footpath to the pass road drawn again')
json.dump(Z,open('places.json','w'),ensure_ascii=False)
VIL=Z['vil'];fp=Z['fp'];exec(v19[v19.index('def steps(p):'):])   # page/data.js
# 6. texts of the lands
TEXT=[('It holds the last water of the dead southern sea.','No river leaves it, so the sun leaves the salt. The Sorenai believe that it is the last water of their sea.'),
      ('the ice took the water of the southern sea.','the ice at both poles took the water of the southern sea.'),
      ('No river leaves the great lake, so the water rises in each melt season.','No river leaves the great lake, and its water sinks only slowly into an old rift, so it rises in each melt season.')]
for f in('../page/data.js','pack.py'):
    s=open(f).read()
    for a,b in TEXT: assert a in s,(f,a);s=s.replace(a,b)
    if f=='pack.py': s,n=re.subn(r"\['Lakes on this map',str\(s\['lakes'\]\)\]","['Lakes','about 430']",s)
    else: s,n=re.subn(r'\["Lakes on this map","679"\]','["Lakes","about 430"]',s)
    assert n==1,f;open(f,'w').write(s)
