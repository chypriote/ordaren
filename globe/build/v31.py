# Version 31: Vannot moves to the wells, and two guard houses stand at the paved roads over the lava (2026-12-28).
# Run it once in globe/build, on the files of version 30: python3 v31.py
# Colsass is no stronghold anymore: it is the guard house of Luctarond at the east end of the paved part of Orshon,
# and Vannot takes its old place. Zafred, a guard house of Galbrond, takes the place of the inn east of the lava on Brascalon.
import json,math,re
from PIL import Image
import patois
Z=json.load(open('places.json'));R=Z['roads'];say=patois.say;DEG=20000/360
v19=open('v19.py').read()
exec(v19[v19.index('dx=lambda'):v19.index('dist=lambda')])   # dx, km, L, r10, uv, near, thick
P={say(p['n']):p for p in Z['places']}
H=Image.open('../page/height.png').convert('RGB')
def height(x,y):
    r,g,_=H.getpixel((int((x+180)*H.width/360),int((90-y)*H.height/180)));return r*256+g-4000
road=lambda n,a,b:next(r for r in R if (say(r['n']),say(r['a']),say(r['b']))==(n,a,b))
orshon,gran=road('Orshon','Colsass','Lacaten'),road('Grancausse','Zommar','Colsass')
colsass,vannot=P['Colsass'],P['Vannot'];wells,paved=vannot['n'],colsass['n']
# Vannot takes the place of Colsass, and Colsass goes to the edge of the lava
EDGE=[71.08,-28.56];ZAFRED=[71.78,-17.87]
vannot.update(x=colsass['x'],y=colsass['y'],h=colsass['h'],k='Town at the wells',
    l=['Water and inns','It has wells. Caravans fill their water here before they go west to the lava.',vannot['l'][2]])
colsass.update(t='knight',k='Guard house of Luctarond',x=EDGE[0],y=EDGE[1],h=height(*EDGE),m=150,
    l=['Guard house','It stands where the paved part of Orshon begins, at the edge of the young lava.','The knights guard the paved road. Caravans rest here and wait for the cool stones.'])
Z['places'].append(dict(n='Zafred',t='knight',k='Guard house of Galbrond',o='Galbrond',x=ZAFRED[0],y=ZAFRED[1],h=height(*ZAFRED),
    l=['Guard house','It stands east of the young lava, on the road to Picendre.','The knights guard the road. Caravans rest here before the lava.'],
    m=50,i='09-the-knight-orders-and-the-roads/galbrond-symbol.svg'))
# the roads: the same lines, with the town at their end and the guard house on the way
i=near(orshon['p'],EDGE);whole=L(orshon['p'])
east=round(orshon['km']*L(orshon['p'][:i+1])/whole/10)*10.
orshon.update(a=wells,v=[paved],s=[east,orshon['km']-east],
    d='West of the guard house of Colsass, this road is made of stone and lies on the young lava, 336 km long. Stone bridges cross the deep cracks. The first watch built it, to reach the volcanoes fast. Without it, no cart could cross the lava, so the toll is high.')
gran['b']=wells
bras=road('Brascalon','Picendre','Zommar');bras['d']+=' Caravans rest at Zafred, a guard house east of the lava.'
print('Orshon',orshon['s'])
P['Vagiorn']['l'][1]='Pilgrims start here and walk west to the young lava. Travellers cross it at night, when the stones are cold.'
# a guard house takes the place of the inn beside it
gone=[v for v in Z['vil'] if v[2]==0 and min(km(v[:2],EDGE),km(v[:2],ZAFRED))<45];assert len(gone)==2,gone;print('inns gone',gone)
Z['vil']=[v for v in Z['vil'] if v not in gone]
json.dump(Z,open('places.json','w'),ensure_ascii=False)
VIL,fp=Z['vil'],Z['fp'];exec(v19[v19.index('def steps(p):'):])   # page/data.js
