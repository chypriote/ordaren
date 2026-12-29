# Version 43: the villages, inns, camps and footpaths go away, because they stood for the old roads (Nico, 2026-12-29).
# They come back when Nico has a new way to place them. Run it once in globe/build, on the files of version 42: python3 v43.py
import json,re,sys
import numpy as np
sys.path.insert(0,'..');import check as c
AWAY=(0,1,2,4,5,6,7,8)                 # kinds in VILLAGES, see VK in globe.js: inns, villages of the Ondavan and camps
INN=[1126,635,0]                       # the inn that Nico accepted with the new road from Casmi to Biancogu
G=c.Globe('..')
data=open('../page/data.js').read()
V,PATHS=(json.loads(re.search(r'const %s=(.*?);\n'%n,data,re.S)[1]) for n in('VILLAGES','PATHS'))
stay=[v for v in V if v[2] not in AWAY or v==INN]
old=[v for v in V if v[2] in AWAY and v[2]]
# the Sorenai hide their paths, which join only their own places
own=c.xyz([(v[0]/20,v[1]/20) for v in V if v[2] in(9,10)]+[(p['x'],p['y']) for p in G.places.values() if p['t']=='soren' or 'Sorenai' in p['k']])
ends=c.nearest(c.xyz([p[e] for p in G.paths for e in(0,-1)]),own,50.).reshape(-1,2)
paths=[p for p,e in zip(PATHS,ends) if e.min()<c.JOINED]
for n,v in dict(VILLAGES=stay,PATHS=paths).items():
    data,k=re.subn('const %s=.*?;\n'%n,lambda m:'const %s='%n+json.dumps(v,separators=(',',':'))+';\n',data,flags=re.S);assert k==1
# the old positions of the villages: the scripts of the living world, the held land and lords.mjs count them until new ones stand on the globe
data=data.replace('const PATHS=','const OLD_VILLAGES='+json.dumps(old,separators=(',',':'))+';\nconst PATHS=',1)
for a,b in(('<li>Inns stand on the roads. Villages stand away from them, only where people can live</li>','<li>Villages, inns and footpaths are not on the map now. They come back along the new roads</li>'),
           ('rivers, roads, paths and villages</li>','rivers and roads</li>')):
    assert data.count(a)==1,a;data=data.replace(a,b)
open('../page/data.js','w').write(data)
print('stay',len(stay),'gone',len(V)-len(stay),'of them inns',sum(v[2]==0 for v in V)-1,'| paths stay',len(paths),'gone',len(PATHS)-len(paths))
