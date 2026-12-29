# Throwaway. Nico's method for issue 255: pair the cities, then walk from one to the other and put towns on the best land.
# Run: python globe/prototype-255/walk.py 150 360   (5 to 12 days between two places, in km)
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
towns=[];roads=[]
trade=[cities[n] for n in names]
for D,a,b in pairs:
    A,B=cities[a],cities[b];cur=A;way=[A]
    while c.km(cur,B)>HI:
        k=math.cos(math.radians(cur[1]))
        ax,ay=(B[0]-cur[0])*k,B[1]-cur[1];n=math.hypot(ax,ay);ax,ay=ax/n,ay/n
        def spot(q):   # km ahead and km aside of the straight line from here to the city
            x,y=(q[0]-cur[0])*k*c.DEG,(q[1]-cur[1])*c.DEG
            return x*ax+y*ay,abs(x*ay-y*ax)
        near=[]
        for t in towns+list(cities.values()):   # a place that stands here already is used again
            f,s=spot(t)
            if LO<=c.km(cur,t)<=HI and f>0 and s<80 and t!=cur and (t==B or c.km(t,B)>=LO):near.append((s,t))
        if near:cur=min(near)[1]
        else:
            cand=[]
            for f in np.arange(LO,HI+1,10):
                for s in np.arange(-80,81,10):
                    q=(cur[0]+(f*ax-s*ay)/c.DEG/k,cur[1]+(f*ay+s*ax)/c.DEG)
                    if c.km(q,B)>=LO and all(c.km(q,t)>=LO*.6 for t in towns+list(cities.values())):cand.append((q,abs(s)))
            if not cand:break
            land=G.ground(np.array([q for q,_ in cand]));cand=[x for x,l in zip(cand,land) if l not in BAD]
            if not cand:break
            look=L.look([q for q,_ in cand],others=trade)
            best=max(range(len(cand)),key=lambda i:look[i]['score_10']-.5*(cand[i][1]/80)**2)
            cur=tuple(map(float,cand[best][0]));towns.append(cur)
        way.append(cur)
    way.append(B);roads.append((a,b,way))
    print(a,'-',b,round(D),'km, days per stage',[round(c.km(x,y)/30) for x,y in zip(way,way[1:])])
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
im.save(HERE/('walk-%d.jpg'%LO),quality=88);print(im.size)
