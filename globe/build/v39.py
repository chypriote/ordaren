# Version 39: no new town deep in the great forest (2026-12-29).
# Ameza and Buegiaro become guard houses, on the nearest road of their order.
# Run it once in globe/build, on the files of version 38: python3 v39.py
# The Olmiri hold the great forest. These towns stood more than 3 days of walking (90 km) inside it.
import json,re,sys
import numpy as np
sys.path.insert(0,'..');import check as c
G=c.Globe('..')
CUT='Bifor Cacost Camle Casdana Corci Leros Melmaner Ortet Prameli Ranaro Salpa Spoco Toram Tragobo Volci'.split()
data=open('../page/data.js').read()
PL=json.loads(re.search(r'const PLACES=(.*?);\n',data,re.S)[1])
assert set(CUT)<={p['n'] for p in PL}
PL=[p for p in PL if p['n'] not in CUT]
for name,road,order in(('Ameza','Brascalon','Galbrond'),('Buegiaro','Orshon','Luctarond')):
    p=next(p for p in PL if p['n']==name)
    q=np.concatenate([c.dense(r['p'])[0] for r in G.roads if r['n']==road and r['o']==order])
    p['x'],p['y']=(round(float(v),3) for v in min(q,key=lambda a:c.km((p['x'],p['y']),a)))
    p.update(t='knight',k='Guard house of '+order,o=order,h=int(round(float(G.height(np.array([(p['x'],p['y'])]))[0]))),
             i='09-the-knight-orders-and-the-roads/%s-symbol.svg'%order.lower(),
             l=['Guarding the road','The knights guard %s here.'%road,'The knights guard the road. Caravans rest here.'])
    print(name,p['x'],p['y'])
data,n=re.subn(r'const PLACES=.*?;\n',lambda m:'const PLACES='+json.dumps(PL,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
open('../page/data.js','w').write(data)
