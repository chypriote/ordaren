# Throwaway. Issue 255: pair the cities, let each road find its way over the land and along the rivers, then put towns on it.
# Run: python globe/prototype-255/route.py 150 360   (5 to 12 days between two places, in km)
import re,json,sys,math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.spatial import cKDTree
HERE=Path(__file__).parent;Gd=HERE.parent;sys.path.insert(0,str(Gd));import check as c
LO,HI=map(float,sys.argv[1:3])
G=c.Globe(str(Gd));L=c.Land(G)
d=(Gd/'page/data.js').read_text()
P=lambda n:json.loads(re.search(r'const %s=(.*?);\n'%n,d,re.S)[1])
PL=P('PLACES')
md=Path('/mnt/project-files/tiers/places.md').read_text()
old={l.split('|')[1].strip() for part in md.split('\n## ')[1:] if part.startswith(('Great city','City')) for l in part.split('\n') if l.startswith('| ')}
cities={p['n']:(p['x'],p['y']) for p in PL if p['n'] in old or p['k'] in('City','Great city')}
BOX=tuple(map(float,sys.argv[3:7])) if len(sys.argv)>6 else (78,122,3,32)   # west, east, south, north
OUT=sys.argv[7] if len(sys.argv)>7 else 'route.jpg'
REACH=float(sys.argv[8]) if len(sys.argv)>8 else c.REACH
inbox=lambda q:BOX[0]<q[0]<BOX[1] and BOX[2]<q[1]<BOX[3]
keeps={p['n']:(p['x'],p['y']) for p in PL if p['t'] in('fort','knight') and p['n'] not in cities}   # places of the knights are stops too
BAD=c.WATER+c.DANGER+[c.LAND['mud flats'],c.LAND['ice']]
def line(a,b,n):return np.array([[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n] for i in range(n+1)])
def makes_sense(a,b):
    A,B=cities[a],cities[b];D=c.km(A,B)
    if D>REACH:return False
    if any(c.km(A,C)+c.km(C,B)<=1.15*D for n,C in cities.items() if n not in(a,b)):return False   # go by way of that city
    land=G.ground(line(A,B,int(D//10)+1))
    return np.isin(land,[c.LAND['the Mere'],c.LAND['Mirova']]).mean()<.1 and np.isin(land,[c.LAND['lava'],c.LAND['volcanoes']]).mean()<.05   # a road goes round a lake, and knights hold ways through the crevices
names=sorted(cities)
pairs=sorted((c.km(cities[a],cities[b]),a,b) for i,a in enumerate(names) for b in names[i+1:]
             if inbox(cities[a]) and inbox(cities[b]) and makes_sense(a,b))
# The roads are all drawn on one net of 10 km cells, so roads that join share the same cells.
# Villages of today do not pull a road. Rivers pull a little more than in check.py, and a road that stands pulls too.
G.fed=c.xyz([G.at(n) for n in cities])
mid=((BOX[0]+BOX[1])/2,(BOX[2]+BOX[3])/2)
net,cell,points=G.region(mid,c.km(mid,(BOX[1],BOX[3]))+300)
u=c.xyz(points(slice(None)))
f=np.interp(c.nearest(u,G.rivers,60.),[12,40],[.55,1])/np.interp(c.nearest(u,G.rivers,60.),[12,40],[.7,1])
today=np.concatenate([c.xyz(c.dense(r['p'])[0]) for r in P('ROADS') if r['k']=='r'])
f=f*np.where(c.nearest(u,today,20.)<12,.75,1)   # and the roads of today pull: they were checked one by one
net=net.tocoo();net.data=net.data*(f[net.row]+f[net.col])/2;net=net.tocsr()
pos={}
def at(i):
    if i not in pos:pos[i]=np.array(points(np.array([i]))[0],float)
    return pos[i]
great={l.split('|')[1].strip() for part in md.split('\n## ')[1:] if part.startswith('Great city') for l in part.split('\n') if l.startswith('| ')}|{p['n'] for p in PL if p['k']=='Great city'}
pairs.sort(key=lambda x:(-(x[1] in great)-(x[2] in great),x[0]))   # the roads between great cities come first
def path(m,a,b):
    far,back=c.dijkstra(m,indices=a,return_predecessors=True)
    k=[b]
    while back[k[-1]]>=0:k.append(int(back[k[-1]]))
    return k[::-1],far[b]
def length(k):return sum(c.km(at(a),at(b)) for a,b in zip(k,k[1:]))
def build(vias):
    """all roads and towns. vias: (cell of a town, the roads that go by it)"""
    global pos
    pos={}
    NEARLY=1.35   # a road goes away when the other roads give a way at most this much longer
    ways=[];cost=net.copy()
    for D,a,b in pairs:
        A,B=int(cell(cities[a])),int(cell(cities[b]))
        own,_=path(cost,A,B)
        for M,passing in vias:
            if (a,b) in passing:own=path(cost,A,M)[0]+path(cost,M,B)[0][1:]
        for i,j in zip(own,own[1:]):cost[i,j]=net[i,j]*.75;cost[j,i]=net[j,i]*.75
        ways.append((D,a,b,A,B,own))
    kept=list(ways)
    ekm=lambda k:{(min(i,j),max(i,j)):c.km(at(i),at(j)) for i,j in zip(k,k[1:])}
    for road in sorted(ways,reverse=True,key=lambda r:r[0]):   # the longest road is asked first
        rest={}
        for other in kept:
            if other is not road:rest.update(ekm(other[5]))
        x,y=np.array(list(rest)).T;w=list(rest.values())
        now=c.dijkstra(c.csr_matrix((w+w,(np.r_[x,y],np.r_[y,x])),shape=net.shape),indices=road[3])[road[4]]
        if now<=NEARLY*length(road[5]) and not any((road[1],road[2]) in passing for _,passing in vias):   # a road to a merged town stays
            kept.remove(road);print('no road',road[1],'-',road[2],': the others are',round(now/length(road[5]),2),'times as long')
    edges={e for r in kept for e in ekm(r[5])}
    kept=[r[:5] for r in kept]
    for i,_ in edges:at(i)
    for _,j in edges:at(j)
    # where two lines cross between cells, make a crossroad
    def cross(p,q,r,t):
        d1,d2=q-p,t-r;den=d1[0]*d2[1]-d1[1]*d2[0]
        if not den:return None
        s=((r-p)[0]*d2[1]-(r-p)[1]*d2[0])/den;v=((r-p)[0]*d1[1]-(r-p)[1]*d1[0])/den
        return p+s*d1 if 0<s<1 and 0<v<1 else None
    new=10**9
    todo=True
    while todo:
        todo=False;E=list(edges)
        for n,m in cKDTree([(pos[a]+pos[b])/2 for a,b in E]).query_pairs(.6):
            (a,b),(a2,b2)=E[n],E[m]
            if len({a,b,a2,b2})<4:continue
            x=cross(pos[a],pos[b],pos[a2],pos[b2])
            if x is None:continue
            pos[new]=x
            for i,j in((a,b),(a2,b2)):
                edges.discard((i,j));edges|={(i,new),(j,new)}
            new+=1;todo=True;break
    ids=sorted(pos);index={v:n for n,v in enumerate(ids)}
    nb={i:set() for i in ids}
    for i,j in edges:nb[i].add(j);nb[j].add(i)
    cityat={int(cell(q)):n for n,q in list(cities.items())+list(keeps.items())}
    for _ in range(3):   # smooth, and keep cities and crossroads where they are
        pos.update({i:(sum(pos[j] for j in nb[i])+2*pos[i])/4 for i in ids if len(nb[i])==2 and i not in cityat})
    x,y=np.array([(index[i],index[j]) for i,j in edges]).T;w=[c.km(pos[ids[i]],pos[ids[j]]) for i,j in zip(x,y)]
    graph=c.csr_matrix((w+w,(np.r_[x,y],np.r_[y,x])),shape=(len(ids),)*2)
    trade=[cities[n] for n in names]
    def scores(q):
        land=G.ground(np.array(q))
        return [None if l in BAD else r for r,l in zip(L.look(q,others=trade),land)]
    # towns on the crossroads first: the one with the most roads and the best land wins when two are near
    forks=[i for i in ids if len(nb[i])>2 and i not in cityat]
    look=scores([tuple(pos[i]) for i in forks]) if forks else []
    towns=[tuple(map(float,at(M))) for M,_ in vias]
    for _,i in sorted(((len(nb[i])+f['score_10']/10,i) for i,f in zip(forks,look) if f),reverse=True):
        if all(c.km(pos[i],t)>=LO for t in towns+list(cities.values())+list(keeps.values())):towns.append(tuple(map(float,pos[i])))
    atforks=len(towns);roads=[]
    for D,a,b,A,B in kept:
        k,_=path(graph,index[A],index[B])
        q,t=c.dense([tuple(pos[ids[n]]) for n in k]);u=c.xyz(q)
        here=c.xyz(towns+list(cities.values())+list(keeps.values()))
        on={0.:q[0],float(t[-1]):q[-1]}
        for p in here:
            dd=np.linalg.norm(u-p,axis=1);j=int(dd.argmin())
            if dd[j]<30:on[float(t[j])]=q[j]
        look=scores(q);far=c.nearest(u,here,400.)
        fork=c.nearest(u,c.xyz([tuple(pos[i]) for i in forks]),400.) if forks else np.full(len(q),400.)
        val=[.4*(f["score_10"]-6)+1.5*(fork[n]<12) if f and far[n]>=LO*.8 else None for n,f in enumerate(look)]   # a town likes a crossroad
        fields=np.array([f['fields'] if f else 0 for f in look])
        def price(x,y):   # a stage is shorter on rich land: about 6 days there, 8 on poor land
            part=fields[(t>=x)&(t<=y)];rich=np.clip((part.mean()-150)/300,0,1) if len(part) else 0
            out=max(0,LO-(y-x),(y-x)-HI)
            return ((y-x-(250-70*rich))/60)**2+(out/20)**2
        fixed=sorted(on);add=[]
        for x,y in zip(fixed,fixed[1:]):
            if y-x<=LO*1.8:continue
            ks=[n for n in range(len(q)) if x<t[n]<y and val[n] is not None];best={}
            for n in ks:
                s,way=max([(-price(x,t[n]),[])]+[(best[j][0]-price(t[j],t[n]),best[j][1]) for j in best if t[n]-t[j]>=LO*.8],key=lambda o:o[0])
                best[n]=(s+val[n],way+[n])
            _,way=max([(best[n][0]-price(t[n],y),best[n][1]) for n in best]+[(-price(x,y),[])],key=lambda o:o[0])
            add+=way
        towns+=[tuple(map(float,q[n])) for n in add]
        roads.append((a,b,[tuple(z) for z in q]))
        stops=sorted(fixed+[float(t[n]) for n in add])
        print(a,'-',b,'road',round(t[-1]),'km, days per stage',[round((y-x)/30) for x,y in zip(stops,stops[1:])])
    print(len(roads),'roads,',len(towns),'new towns,',atforks,'of them on crossroads')
    return towns,roads,[tuple(pos[i]) for i in nb if len(nb[i])>2]
towns,roads,forks=build([])
# two new towns less than 5 days apart at one crossroad become one town, and the crossroad moves to it
vias=[]
for i,p in enumerate(towns):
    for q in towns[i+1:]:
        if c.km(p,q)<LO and any(c.km(p,k)<LO and c.km(q,k)<LO for k in forks):
            mid=((p[0]+q[0])/2,(p[1]+q[1])/2)
            near=[(mid[0]+x/c.DEG,mid[1]+y/c.DEG) for x in range(-40,41,10) for y in range(-40,41,10)]
            look=L.look(near,others=[cities[n] for n in names]);ok=[n for n,l in enumerate(G.ground(np.array(near))) if l not in BAD]
            M=near[max(ok,key=lambda n:look[n]['score_10'])]
            passing={(a,b) for a,b,w in roads if min(c.nearest(c.xyz([p,q]),c.xyz(c.dense(w)[0])))<30}
            vias.append((int(cell(M)),passing));print('one town for two at',np.round(M,2),'for',sorted(passing))
if vias:
    towns,roads,forks=build(vias)
# the roads of today through the crevices stay, as slower cart roads. Inns and outposts stand there already,
# and a guard house every 10 to 14 days (Nico)
VIL=np.array(P('VILLAGES'),float);VIL=np.c_[VIL[:,:2]/20,VIL[:,2]]
rest=VIL[np.isin(VIL[:,2],[0,11])]
crevice=[];houses=[]
for r in P('ROADS'):
    if r['k']!='r':continue
    q,t=c.dense(r['p']);inside=G.ground(q)==c.LAND['crevices']
    if inside.mean()>.15 and any(inbox(x) for x in q):crevice.append((inside.sum(),r,q,t,inside))
stand=list(keeps.values())+list(cities.values())+[tuple(v[:2]) for v in VIL[VIL[:,2]==18]]
water=cKDTree(G.water)
for _,r,q,t,inside in sorted(crevice,key=lambda x:-x[0]):
    u=c.xyz(q);k=np.nonzero(inside)[0];first,last=t[k[0]],t[k[-1]]
    dist=[np.linalg.norm(u-c.xyz(p)[0],axis=1) for p in stand+houses]
    stops=sorted([first,last]+[float(t[d.argmin()]) for d in dist if d.min()<30 and first<t[d.argmin()]<last])
    wet=water.query(u)[0];n0=len(houses)
    for x,y in zip(stops,stops[1:]):
        n=int(np.ceil((y-x)/420))
        for i in range(1,n):   # near the even spot, take the water
            near=np.nonzero(abs(t-(x+(y-x)*i/n))<=45)[0]
            houses.append(tuple(map(float,q[near[wet[near].argmin()]])))
    print(r['n'] or 'road',r['a'],'-',r['b'],'crevices',round(last-first),'km,',len(houses)-n0,'new guard houses')
# picture
S=2048/45;W,H=int((BOX[1]-BOX[0])*S),int((BOX[3]-BOX[2])*S)
im=Image.new('RGB',(W,H))
for tx in range(8):
    for ty in range(4):
        lon,lat=-180+45*tx,90-45*ty
        if lon<BOX[1] and lon+45>BOX[0] and lat>BOX[2] and lat-45<BOX[3]:
            im.paste(Image.open(Gd/('page/t/3_%d_%d.webp'%(tx,ty))).convert('RGB'),(int((lon-BOX[0])*S),int((BOX[3]-lat)*S)))
xy=lambda q:((q[0]-BOX[0])*S,(BOX[3]-q[1])*S)
D=ImageDraw.Draw(im,'RGBA')
for r in json.loads((Gd/'build/rivers.json').read_text()):
    if len(r[0])>1:
        q=np.array(r[0],float);q=np.stack([(q[:,0]+.5)*360/4096-180,90-(q[:,1]+.5)*180/2048],1)
        if inbox(q[0]) or inbox(q[-1]):D.line([xy(p) for p in q],fill=(50,110,190),width=4)
for r in P('ROADS'):
    if r['k']=='r':
        for p,q in zip(r['p'],r['p'][1:]):
            if abs(p[0]-q[0])<180:D.line([xy(p),xy(q)],fill=(240,200,40),width=4)   # the roads of today
for _,_,way in roads:
    for w,col in((10,(255,255,255,220)),(4,(90,50,30))):D.line([xy(p) for p in way],fill=col,width=w)
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
for _,r,q,t,inside in crevice:
    for w,col in((10,(255,255,255,220)),(4,(90,50,30))):D.line([xy(p) for p in q],fill=col,width=w)
for v in rest:
    if inbox(v[:2]) and any(min(c.nearest(c.xyz(v[:2]),c.xyz(x[2])))<30 for x in crevice):
        x,y=xy(v[:2]);D.ellipse([x-6,y-6,x+6,y+6],fill='white',outline=(40,40,40),width=2)
for h in houses:
    x,y=xy(h);D.polygon([(x,y-19),(x-18,y+13),(x+18,y+13)],fill=(240,200,40),outline='black',width=3)
for t in towns:
    x,y=xy(t);D.ellipse([x-13,y-13,x+13,y+13],fill=(200,35,35),outline='white',width=3)
for n,q in keeps.items():
    if inbox(q):
        x,y=xy(q);D.rectangle([x-14,y-14,x+14,y+14],fill=(30,60,160),outline='white',width=3)
        D.text((x+20,y-14),n,font=F(28),fill='white',stroke_width=4,stroke_fill='black')
for n,q in cities.items():
    if inbox(q):
        x,y=xy(q);D.ellipse([x-18,y-18,x+18,y+18],fill=(20,20,20),outline='white',width=4)
        D.text((x+24,y-20),n,font=F(34),fill='white',stroke_width=5,stroke_fill='black')
D.line([(40,H-50),(40+300/c.DEG*S,H-50)],fill='white',width=8);D.text((40,H-100),'300 km = 10 days',font=F(32),fill='white',stroke_width=4,stroke_fill='black')
im.save(HERE/OUT,quality=88);print(im.size)
