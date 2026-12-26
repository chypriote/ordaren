# Version 12: the clans of Medrenne, the clan Doloneshi, and the clan of each Sorenai settlement (2026-12-26).
# Run it once in globe/build, on the files of version 11b: python3 v12.py
import json,re
import numpy as np
from PIL import Image
import patois
Z=json.load(open('places.json'));P={p['n']:p for p in Z['places']}
im=np.asarray(Image.open('../page/height.png')).astype(int);h=im[...,0]*256+im[...,1]-4000;H,W=h.shape
N='Clan of Medrenne'
CLANS=[('Petroz',N,-175.75,45.75,'Hunting and wood cutting','Two rivers from the northern woods join just above this place, so all the logs come past here.','About 600 people hunt and cut wood. They send the logs down the river, and the Solnar catch them below.'),
('Solnar',N,-168.1,39.6,'Hunting and wood cutting','The river from the north leaves the hills here, and logs and boats must pass.','About 900 people hunt, cut wood and catch logs. They fight the Brandig for the wide field between the two rivers.'),
('Brandig',N,-163.8,39.45,'Hunting and wood cutting','The second river to Rivena comes through this valley, and there is wood along its banks.','About 800 people hunt and cut wood. They fight the Solnar for the wide field between the two rivers.'),
('Orsar',N,-147.6,35.3,'Hunting and wood cutting','Most rain in these hills runs away into the crevices. This stream does not dry out.','About 700 people hunt and cut wood. They hang the miners who take their trees and animals. In hungry winters, they go down to the farms around Nevara.'),
('Crizev',N,-165.3,17.55,'Hunting and farming','The last good soil north of the great lake ends here.','About 800 people hunt and work a few fields. Farmers from Solvano come north around the lake for the same soil, and the clan burns their houses before each winter.'),
('Sevin',N,176.76,31.45,'Hunting and mining','Several rivers join in this valley, so it has water, wood and game. It lies between the towns of Medrenne and the old mines.','About 500 people hunt and cut wood. Once a year, a group walks 38 days to the old mines of Scavorn for the grey metal, and fights Varcona for the way in.'),
('Doloneshi','Clan of the Sorenai',43.75,-50.7,'Marking the paths','Water comes out of the ground here, below the old coast. The path to the north goes past, and its marks do not show the well.','People set the stones that mark the paths of the Sorenai. When slave hunters come, they move the stones.')]
for n,k,x,y,*l in CLANS: Z['places'].append(dict(n=n,t='clan',k=k,o='',x=x,y=y,h=int(round(h[int((90-y)*H/180),int((x+180)*W/360)],-1)),l=l))
for n,c in dict(Lianoramai='Tianoreshi',Izumeramai='Nunareshi',Baranomai='Jinorashi',Shirenamai='Umiranshi',Minatomai='Angareshi, Isulenshi',Seorinamai='Yanureshi',Liushanamai='Naerenshi',Hanuramai='Sazaneshi',Yunshirimai='Benorashi',Ojiramai='Meoranshi').items(): P[n]['c']=c.split(', ')
for p in Z['places']:
    if p['t']=='enclave': p['k']='Grove of the Olmiri'
json.dump(Z,open('places.json','w'),ensure_ascii=False)
J=patois.say(json.dumps(Z['places'],ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read();s=re.sub(r'const PLACES=.*?;\n',lambda m:f'const PLACES={J};\n',s,count=1,flags=re.S);open('../page/data.js','w').write(s)
