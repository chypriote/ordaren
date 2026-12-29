# Throwaway. Issue 255: pair the cities, let each road find its way over the land and along the rivers, then put towns on it.
# Run: python globe/prototype-255/route.py 150 360   (5 to 12 days between two places, in km)
import re,json,sys,math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
HERE=Path(__file__).parent;Gd=HERE.parent;sys.path.insert(0,str(Gd));import check as c
LO,HI=map(float,sys.argv[1:3])
G=c.Globe(str(Gd));L=c.Land(G)
d=(Gd/'page/data.js').read_text()
P=lambda n:json.loads(re.search(r'const %s=(.*?);\n'%n,d,re.S)[1])
PL=P('PLACES')
md=Path('/mnt/project-files/tiers/places.md').read_text()
old={l.split('|')[1].strip() for part in md.split('\n## ')[1:] if part.startswith(('Great city','City')) for l in part.split('\n') if l.startswith('| ')}
cities={p['n']:(p['x'],p['y']) for p in PL if p['n'] in old or p['k'] in('City','Great city')}
BOX=(78,122,3,32)
inbox=lambda q:BOX[0]<q[0]<BOX[1] and BOX[2]<q[1]<BOX[3]
BAD=c.WATER+c.DANGER+[c.LAND['mud flats'],c.LAND['ice']]
def line(a,b,n):return np.array([[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n] for i in range(n+1)])
def makes_sense(a,b):
    A,B=cities[a],cities[b];D=c.km(A,B)
    if D>c.REACH:return False
    if any(c.km(A,C)+c.km(C,B)<=1.15*D for n,C in cities.items() if n not in(a,b)):return False   # go by way of that city
    land=G.ground(line(A,B,int(D//10)+1))
    return np.isin(land,[c.LAND['the Mere'],c.LAND['Mirova']]).mean()<.1 and np.isin(land,c.DANGER).mean()<.05   # a road goes round a lake
names=sorted(cities)
pairs=sorted((c.km(cities[a],cities[b]),a,b) for i,a in enumerate(names) for b in names[i+1:]
             if inbox(cities[a]) and inbox(cities[b]) and makes_sense(a,b))
# the road: villages of today do not pull it; rivers pull it a little more than in check.py, and a road that stands pulls a little
G.fed=c.xyz([G.at(n) for n in cities])
built=np.zeros((0,3))
def way(A,B):
    net,cell,points=G.region(A,c.km(A,B)+400)
    u=c.xyz(points(slice(None)))
    f=np.interp(c.nearest(u,G.rivers,60.),[12,40],[.55,1])/np.interp(c.nearest(u,G.rivers,60.),[12,40],[.7,1])
    if len(built):f=f*np.where(c.nearest(u,built,20.)<12,.8,1)
    net=net.tocoo();net.data=net.data*(f[net.row]+f[net.col])/2;net=net.tocsr()
    _,back=c.dijkstra(net,indices=cell(A),return_predecessors=True)
    k=[cell(B)]
    while back[k[-1]]>=0:k.append(back[k[-1]])
    p=points(np.array(k[::-1]))
    for _ in range(3):p[1:-1]=(p[:-2]+2*p[1:-1]+p[2:])/4
    return [A,*map(tuple,p[1:-1].tolist()),B]
towns=[];roads=[];trade=[cities[n] for n in names]
great={l.split('|')[1].strip() for part in md.split('\n## ')[1:] if part.startswith('Great city') for l in part.split('\n') if l.startswith('| ')}|{p['n'] for p in PL if p['k']=='Great city'}
pairs.sort(key=lambda x:(-(x[1] in great)-(x[2] in great),x[0]))   # the roads between great cities come first, the others join them
for D,a,b in pairs:
    q,t=c.dense(way(cities[a],cities[b]));u=c.xyz(q)
    here=c.xyz(towns+list(cities.values()))
    on={0.:q[0],float(t[-1]):q[-1]}
    for p in here:
        dd=np.linalg.norm(u-p,axis=1);j=int(dd.argmin())
        if dd[j]<30:on[float(t[j])]=q[j]
    look=L.look(q,others=trade);land=G.ground(q);far=c.nearest(u,here,400.)
    val=[look[k]['score_10']-6 if land[k] not in BAD and far[k]>=LO*.6 else None for k in range(len(q))]
    cost=lambda x,y:(max(0,LO-(y-x),(y-x)-HI)/20)**2     # km outside 5 to 12 days
    fixed=sorted(on);new=[]
    for x,y in zip(fixed,fixed[1:]):
        if y-x<=HI:continue
        ks=[k for k in range(len(q)) if x<t[k]<y and val[k] is not None];best={}
        for k in ks:
            s,path=max([(-cost(x,t[k]),[])]+[(best[j][0]-cost(t[j],t[k]),best[j][1]) for j in best if t[k]-t[j]>=LO*.6],key=lambda o:o[0])
            best[k]=(s+val[k],path+[k])
        _,path=max([(best[k][0]-cost(t[k],y),best[k][1]) for k in best]+[(-cost(x,y),[])],key=lambda o:o[0])
        new+=path
    towns+=[tuple(map(float,q[k])) for k in new]
    built=np.concatenate([built,u]);roads.append((a,b,[tuple(x) for x in q]))
    stops=sorted(fixed+[float(t[k]) for k in new])
    print(a,'-',b,round(D),'km, road',round(t[-1]),'km, days per stage',[round((y-x)/30) for x,y in zip(stops,stops[1:])])
print(len(roads),'pairs,',len(towns),'new towns')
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
    if r['k']=='r':D.line([xy(p) for p in r['p']],fill=(240,200,40),width=4)   # the roads of today
for _,_,way in roads:
    for w,col in((10,(255,255,255,220)),(4,(90,50,30))):D.line([xy(p) for p in way],fill=col,width=w)
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
for t in towns:
    x,y=xy(t);D.ellipse([x-13,y-13,x+13,y+13],fill=(200,35,35),outline='white',width=3)
for n,q in cities.items():
    if inbox(q):
        x,y=xy(q);D.ellipse([x-18,y-18,x+18,y+18],fill=(20,20,20),outline='white',width=4)
        D.text((x+24,y-20),n,font=F(34),fill='white',stroke_width=5,stroke_fill='black')
D.line([(40,H-50),(40+300/c.DEG*S,H-50)],fill='white',width=8);D.text((40,H-100),'300 km = 10 days',font=F(32),fill='white',stroke_width=4,stroke_fill='black')
im.save(HERE/('route.jpg'),quality=88);print(im.size)
