# Version 39: no new town deep in the great forest (2026-12-29).
# Run it once in globe/build, on the files of version 38: python3 v39.py
# The Olmiri hold the great forest. These towns stood more than 3 days of walking (90 km) inside it.
import json,re
CUT='Bifor Cacost Camle Casdana Corci Leros Melmaner Ortet Prameli Ranaro Salpa Spoco Toram Tragobo Volci'.split()
data=open('../page/data.js').read()
PL=json.loads(re.search(r'const PLACES=(.*?);\n',data,re.S)[1])
assert set(CUT)<={p['n'] for p in PL}
PL=[p for p in PL if p['n'] not in CUT]
data,n=re.subn(r'const PLACES=.*?;\n',lambda m:'const PLACES='+json.dumps(PL,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
open('../page/data.js','w').write(data)
