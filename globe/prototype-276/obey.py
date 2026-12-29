# Throwaway. Issue 276: which new town spots obey a city, by their location?
# Run: python globe/prototype-276/obey.py
import sys,math,json,csv,re,subprocess
from pathlib import Path
from collections import Counter
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
Gd=Path(__file__).resolve().parent.parent;sys.path.insert(0,str(Gd));import check as c
G=c.Globe(str(Gd))
md=Path('/mnt/project-files/tiers/places.md').read_text()
big={l.split('|')[1].strip() for part in md.split('\n## ')[1:] if part.startswith(('Great city','City')) for l in part.split('\n') if l.startswith('| ')}
cities={p['n']:(p['x'],p['y']) for p in G.places.values() if p['n'] in big or p.get('k') in('City','Great city')}
cities.update({'A':(-156.85,-2.2),'B':(-155.4,8.0),'C':(-150.81,-1.8),'D':(-154.89,3.01)})   # new cities around Solvano
spots=[(float(r['lon']),float(r['lat'])) for r in csv.DictReader(subprocess.check_output(['git','-C',str(Gd.parent),'show','origin/feature/project-thread-t3kmwd:globe/prototype-255/towns.csv'],text=True).splitlines())]
# walking cost over the land, grid of 0.3 degrees; hard ground costs more
S=.3;xs=np.arange(-180,180,S);ys=np.arange(-60,60.01,S);W,H=len(xs),len(ys)
X,Y=np.meshgrid(xs,ys);q=np.stack([X.ravel(),Y.ravel()],1)
ground=G.ground(q);hard=c.HARD[ground]
idx=np.arange(W*H).reshape(H,W);a,b,w=[],[],[]
for dy,dx in((0,1),(1,0),(1,1),(1,-1)):
    A=idx[:H-dy];B=np.roll(idx,-dx,1)[dy:]
    lat=np.radians(ys[:H-dy]+dy*S/2)[:,None]
    d=c.DEG*S*np.hypot(dx*np.cos(lat),dy)*np.ones((1,W))
    A,B=A.ravel(),B.ravel()
    a+=list(A);b+=list(B);w+=list(d.ravel()*(hard[A]+hard[B])/2)
M=csr_matrix((w,(a,b)),shape=(W*H,W*H))
dry=~np.isin(ground,c.WATER);dn=np.nonzero(dry)[0];dt=cKDTree(c.xyz([tuple(x) for x in q[dry]]))
node=lambda p:int(dn[dt.query(c.xyz([p])[0])[1]])   # a shore place starts on land, not in the lake
def kms(a,b):
    la,lb,d=map(math.radians,(a[1],b[1],a[0]-b[0]))
    return c.R*math.acos(min(1,math.sin(la)*math.sin(lb)+math.cos(la)*math.cos(lb)*math.cos(d)))
spots=[s for s in spots if min(kms(s,cities[k]) for k in 'ABCD')>100]
names=list(cities)
dist=dijkstra(M,directed=False,indices=[node(cities[n]) for n in names],limit=330)
# water ties: the same river, or the same lake or sea shore, within 30 km
rivers=[]
for r in json.loads((Gd/'build/rivers.json').read_text()):
    p=np.array(r[0],float)
    if len(p)>1:rivers.append(np.stack([(p[:,0]+.5)*360/4096-180,90-(p[:,1]+.5)*180/2048],1))
rt=[cKDTree(c.xyz([tuple(x) for x in r])) for r in rivers]
def near_rivers(p):
    u=c.xyz([p])[0];return {i for i,t in enumerate(rt) if t.query(u)[0]<=30}
wat=q[np.isin(ground,c.WATER)]
from scipy import ndimage
lab,_=ndimage.label(np.isin(ground,c.WATER).reshape(H,W))
wt=cKDTree(c.xyz([tuple(x) for x in wat]));wl=lab.ravel()[np.isin(ground,c.WATER)]
def shores(p):
    return {int(wl[i]) for i in wt.query_ball_point(c.xyz([p])[0],30)}
cr={n:(near_rivers(cities[n]),shores(cities[n])) for n in names}
rows=[]
for s in spots:
    d=dist[:,node(s)]/30
    if d.min()>10 and not any(shores(s)&cr[n][1] and kms(s,cities[n])<=300 for n in names):continue
    rv,sh=near_rivers(s),shores(s)
    best=None
    for i in np.argsort(d):
        if d[i]>10:break
        n=names[i];tie='river' if rv&cr[n][0] else 'shore' if sh&cr[n][1] else None
        if tie:best=(n,float(d[i]),tie);break
    for n in names:
        if sh&cr[n][1]:
            k=kms(s,cities[n])/30
            if k<=10 and (best is None or k<best[1]):best=(n,k,'shore')
    if best is None:
        n=names[int(np.argmin(d))];rows.append((s,n,float(d.min()),'no water tie','free'))
    else:
        rows.append((s,best[0],best[1],best[2],'protectorate' if best[1]<=7 else 'alliance'))
print(len(rows),Counter(r[4] for r in rows),Counter(r[3] for r in rows))
print(Counter(r[1] for r in rows if r[4]!='free').most_common())
out=Path(__file__).resolve().parent;out.mkdir(exist_ok=True)
with open(out/'spots.csv','w') as f:
    f.write('lon,lat,city,walking days,tie,relation (proposal)\n')
    for s,n,d,t,rel in sorted(rows,key=lambda r:(r[1],r[2])):f.write('%.1f,%.1f,%s,%.0f,%s,%s\n'%(*s,n,d,t,rel))
S2=16;top=45
im=Image.new('RGB',(360*S2,2*top*S2))
for tx in range(8):
    for ty in range(4):
        im.paste(Image.open(Gd/('page/t/3_%d_%d.webp'%(tx,ty))).convert('RGB').resize((45*S2,45*S2)),(45*tx*S2,(45*ty-90+top)*S2))
D=ImageDraw.Draw(im);xy=lambda p:((p[0]+180)*S2,(top-p[1])*S2)
for r in rivers:
    for u,v in zip(r,r[1:]):
        if abs(u[0]-v[0])<180:D.line([xy(u),xy(v)],fill=(50,110,190),width=2)
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
col={'protectorate':(215,30,30),'alliance':(255,190,0),'free':(245,245,245)}
def dot(p,r,fill):x,y=xy(p);D.ellipse([x-r,y-r,x+r,y+r],fill=fill,outline='black',width=2)
for s,n,d,t,rel in rows:
    if rel!='free' and abs(s[0]-cities[n][0])<180:D.line([xy(s),xy(cities[n])],fill=col[rel],width=4)
for s,n,d,t,rel in rows:dot(s,8,col[rel])
for n,p in cities.items():
    dot(p,12,(20,20,20));x,y=xy(p);D.text((x+14,y-12),n,font=F,fill='white',stroke_width=3,stroke_fill='black')
D.rectangle([20,20,800,190],fill=(0,0,0))
for i,(k,t) in enumerate([('protectorate','red: protectorate'),('alliance','yellow: alliance'),('free','white: free')]):
    dot(((40)/S2-180,top-(50+i*50)/S2),12,col[k]);D.text((70,36+i*50),t,font=F,fill='white')
im.save(out/'map.jpg',quality=88)
