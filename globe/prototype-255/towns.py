# Throwaway. Issue 255: where do towns stand, by the land only? No road counts.
# Run: python globe/prototype-255/towns.py [least score]
import re,json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
HERE=Path(__file__).parent;Gd=HERE.parent;sys.path.insert(0,str(Gd));import check as c
from scipy.spatial import cKDTree
LEAST=float(sys.argv[1]) if len(sys.argv)>1 else 3.0
G=c.Globe(str(Gd));L=c.Land(G)
PL=list(G.places.values())
md=Path('/mnt/project-files/tiers/places.md').read_text()
listed=lambda head:{l.split('|')[1].strip() for part in md.split('\n## ')[1:] if part.startswith(head) for l in part.split('\n') if l.startswith('| ')}
big=listed(('Great city','City'));small=listed('Town')
cities={p['n']:(p['x'],p['y']) for p in PL if p['n'] in big or p['k'] in('City','Great city')}
keeps={p['n']:(p['x'],p['y']) for p in PL if (p['t'] in('fort','knight') or p['n'] in small or p['k']=='Town') and p['n'] not in cities}
# every point of the land, each 0.3 degrees
q=np.array([(x,y) for x in np.arange(-180,180,.3) for y in np.arange(-40,40.1,.3)])
q=q[~np.isin(G.ground(q),c.WATER+c.DANGER+[c.LAND[n] for n in('mud flats','ice','ash waste','sand desert')])]
u=c.xyz(q)
safe=(c.nearest(u,L.danger,60.)>=30)&(c.nearest(u,L.fresh,60.)<=45)   # the tier rule: safe ground and water
q,u=q[safe],u[safe]
look=[]
for i in range(0,len(q),4000):look+=L.look(q[i:i+4000],others=list(cities.values()))
score=np.array([f['score_10'] for f in look]);food=np.array([f['fields']+10*f['fish'] for f in look])   # fields and fish feed people
apart=360-210*np.clip((food-100)/350,0,1)   # km to the next place: 12 days on poor land, 5 on rich land
here=c.xyz(list(cities.values())+list(keeps.values()))
taken=list(here);tree=cKDTree(here);fresh=[];towns=[]
for i in np.argsort(-score):
    if score[i]<LEAST:break
    if tree.query(u[i])[0]<apart[i] or (fresh and np.linalg.norm(np.array(fresh)-u[i],axis=1).min()<apart[i]):continue
    fresh.append(u[i]);towns.append(tuple(map(float,q[i])))
(HERE/'towns.csv').write_text('lon,lat\n'+''.join('%.1f,%.1f\n'%t for t in towns))
print(len(towns),'new towns with a score of',LEAST,'or more')
# how much good land is still far from each place
all_=cKDTree(np.concatenate([here,np.array(fresh)]))
good=score>=LEAST
print('good land more than 12 days (360 km) from a place:',round(float((all_.query(u[good])[0]>360).mean()),3))
def near(a,b):
    A,B=np.array(G.at(a)),np.array(G.at(b))
    mid=[n for n,t in enumerate(towns) if c.km(t,A)+c.km(t,B)<1.15*c.km(A,B)]
    print(a,'-',b,round(c.km(A,B)),'km, towns between:',len(mid))
for a,b in(('Quires','Durrive'),('Asola','Labrig'),('Gudopi','Catrovie')):near(a,b)
# pictures: one overview and six parts
S=32;top=38
im=Image.new('RGB',(360*S,2*top*S))
for tx in range(8):
    for ty in range(4):
        im.paste(Image.open(Gd/('page/t/3_%d_%d.webp'%(tx,ty))).convert('RGB').resize((45*S,45*S)),(45*tx*S,(45*ty-90+top)*S))
D=ImageDraw.Draw(im)
xy=lambda p:((p[0]+180)*S,(top-p[1])*S)
for r in json.loads((Gd/'build/rivers.json').read_text()):
    if len(r[0])>1:
        w=np.array(r[0],float);w=np.stack([(w[:,0]+.5)*360/4096-180,90-(w[:,1]+.5)*180/2048],1)
        for a,b in zip(w,w[1:]):
            if abs(a[0]-b[0])<180:D.line([xy(a),xy(b)],fill=(50,110,190),width=2)
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
def dot(p,r,fill,name=None,square=False):
    x,y=xy(p);(D.rectangle if square else D.ellipse)([x-r,y-r,x+r,y+r],fill=fill,outline='white',width=2)
    if name:D.text((x+r+4,y-r-4),name,font=F(24),fill='white',stroke_width=4,stroke_fill='black')
for t in towns:dot(t,9,(200,35,35))
for n,p in keeps.items():dot(p,10,(30,60,160) if G.places[n]['t'] in('fort','knight') else (150,80,200),n,True)
for n,p in cities.items():dot(p,14,(20,20,20),n)
D.line([(40,2*top*S-50),(40+300/c.DEG*S,2*top*S-50)],fill='white',width=8);D.text((40,2*top*S-100),'300 km = 10 days',font=F(32),fill='white',stroke_width=4,stroke_fill='black')
im.resize((3600,760)).save(HERE/'towns.jpg',quality=88)
for n in range(6):im.crop((n*60*S,0,(n+1)*60*S,2*top*S)).save(HERE/('towns-%d.jpg'%(n+1)),quality=85)
