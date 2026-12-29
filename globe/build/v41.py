# Version 41: eleven towns that stood far from water move to it (2026-12-29).
# Run it once in globe/build, on the files of version 40: python3 v41.py
# MOVED gives each town its new spot. Roads, villages and paths stay where they are.
import json,re,sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c
G=c.Globe('..')
MOVED={"Oliso":[-161.6,-33.7],"Lenmole":[25.4,6.6],"Pognu":[-106.0,-18.4],"Betulve":[-27.8,20.3],"Arapri":[-87.6,-26.7],"Mesorda":[-168.0,-13.2],"Zoppono":[-86.3,-2.3],"Borbert":[112.57,-16.16],"Liedabe":[113.3,-29.6],"Luboner":[108.7,-17.9],"Magrome":[116.6,25.9]}
data=open('../page/data.js').read()
PL=json.loads(re.search(r'const PLACES=(.*?);\n',data,re.S)[1])
lake=cKDTree(G.cells([c.LAND['a lake']]))
assert set(MOVED)<={p['n'] for p in PL}
for p in PL:
    if p['n'] not in MOVED: continue
    p['x'],p['y']=MOVED[p['n']];q=(p['x'],p['y']);u=c.xyz([q])
    p['h']=int(round(float(G.height(np.array([q]))[0])))
    shore=c.arc(lake.query(u)[0][0])<=6
    p['l']=(['Fishing and farming','It stands on the shore of a lake, with fish and water.','People fish, farm and trade.'] if shore else
            ['Farming and trade','It stands on a river, with water for people and fields.','People farm and trade.'])
    print(p['n'],q,p['h'],p['l'][1])
data,n=re.subn(r'const PLACES=.*?;\n',lambda m:'const PLACES='+json.dumps(PL,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
open('../page/data.js','w').write(data)
