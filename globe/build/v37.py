# Version 37: the places that Nico accepted, on the globe (2026-12-29).
# Run it once in globe/build, on the files of version 36: python3 v37.py
# Boccalt moves to the shore and a new town takes its old place. The roads, villages and paths stay where they are.
# The names come from names/names.mjs. A new place has no wiki page yet ("w": 0), so the globe shows no link.
import json,re,sys
import numpy as np
sys.path.insert(0,'..');import check as c
BOCCALT=(11.3,14.0)
# tier, look, words for the kind
G_,C,T=('farm','Great city'),('farm','City'),('town','Town')
NEW=[
 ('Atlon','town','Town',(16.25,18.65),'It stands at the edge of the ring hills, where the water of the hills comes out.'),
 ('Tigelo','stilt','City',(3.0,12.5),'A great island in the Mere has wood for stilts, and fish on all sides.'),
 ('Vadosa','stilt','City',(8.5,-1.4),'A great island with a forest has fish on all sides.'),
 ('Timiqui','shore','City',(-9.1,-10.0),'The shore gives fish and some fields.'),
 ('Bequi','farm','City',(96.8,17.7),'There is much land beside the river.'),
 ('Rivadouz','farm','City',(-96.6,-3.4),'There is much land beside the river.'),
 ('Tagaut','farm','City',(-92.0,13.3),'There is much land beside the river.'),
 ('Fozegarb','farm','City',(100.7,-2.6),'Two rivers protect much good land.'),
 ('Barralen','shore','City',(-165.4,7.6),'The great lake gives fish, and the soil is good.'),
 ('Pietrano','shore','City',(-125.8,9.7),'Two rivers and a lake meet at the way into the old shield.'),
 ('Ducarb','town','Town',(-124.5,-13.6),'The south shore of the lake has fish.'),
 ('Catelai','town','Town',(-103.2,15.8),'There is some land to farm.'),
 ('Boggavi','farm','Great city',(116.8,2.1),'No other place gives as much food.'),
 ('Cazat','town','Town',(178.7,15.7),'A forest grows on steep, poor ground.'),
 ('Seuvires','town','Town',(-174.1,-20.0),'The river gives some land in the steppe.'),
 ('Dendiqui','farm','City',(87.5,-4.6),'There is much land beside the river.'),
 ('Bonov','farm','City',(41.7,7.04),'No other place is near.'),
 ('Amarga','farm','Great city',(119.8,-10.9),'The farm valleys of the south-east give much food.'),
 ('Banipo','farm','Great city',(-171.7,-1.0),'The land west of the great lake is good.'),
 ('Vazater','farm','City',(-85.4,-21.5),'Much land beside two rivers had no city.'),
 ('Mauvano','farm','City',(-72.9,-0.8),'The farm valleys are good.'),
 ('Vanode','farm','City',(81.5,8.9),'There is much good land.'),
 ('Uldimbo','farm','City',(76.9,-20.9),'The land is good and water is near.'),
 ('Dadolge','farm','City',(114.5,17.2),'Two rivers give much good land.'),
 ('Ulporta','knight','Luctarond',(-67.9,4.2),'It stands about halfway on the rope path from Rocaud to Salpian, near water.'),
 ('Finrive','knight','Tessalorn',(-71.2,25.0),'It stands near water, where the roads Rancasson and Nova Shon meet.'),
]
WORK=dict(farm=('Farming and trade','People farm, store grain and trade.'),town=('Farming and trade','People farm and trade.'),
          stilt=('Fishing','People fish, repair the stilts and trade.'),shore=('Fishing and farming','People fish, farm and trade.'),
          knight=('Guarding the road','The knights guard the road. Caravans rest here.'))
data=open('../page/data.js').read()
part=lambda n:json.loads(re.search(r'const %s=(.*?);\n'%n,data,re.S)[1])
G=c.Globe('..');PL=part('PLACES');R=part('ROADS')
h=lambda q:int(round(float(G.height(np.array([q]))[0])))
assert not {n for n,*_ in NEW}&{p['n'] for p in PL}
for p in PL:
    if p['n']=='Boccalt':
        p['x'],p['y']=BOCCALT;p['h']=h(BOCCALT);p['k']='County on the shore of the Mere'
        p['l']=['Fishing, farming and trade','The roads of Tagnova and Boccalt meet the shore here, with fish, fields and three ways.',
                'People fish, farm and trade. The count protects Tagnova and Caldrun on the shore.']
for n,t,tier,q,why in NEW:
    title,daily=WORK[t];knight=t=='knight'
    PL.append(dict(n=n,t=t,k='Town of '+tier if knight else tier,o=tier if knight else '',x=q[0],y=q[1],h=h(q),l=[title,why,daily],w=0,
                   **({'i':'09-the-knight-orders-and-the-roads/%s-symbol.svg'%tier.lower()} if knight else {})))
for r in R:   # the road to the old place of Boccalt now ends at the new town
    for k in('a','b'):
        if r[k]=='Boccalt': r[k]='Atlon'
for name,val in(('PLACES',PL),('ROADS',R)):
    data,n=re.subn(r'const %s=.*?;\n'%name,lambda m:'const %s='%name+json.dumps(val,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
open('../page/data.js','w').write(data)
