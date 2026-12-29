# Version 40: Nico removes two more towns at the great forest, Tabrace and Sordaun (2026-12-29).
# Run it once in globe/build, on the files of version 39: python3 v40.py
import json,re
CUT=('Tabrace','Sordaun')
data=open('../page/data.js').read()
PL=json.loads(re.search(r'const PLACES=(.*?);\n',data,re.S)[1])
assert set(CUT)<={p['n'] for p in PL}
PL=[p for p in PL if p['n'] not in CUT]
data,n=re.subn(r'const PLACES=.*?;\n',lambda m:'const PLACES='+json.dumps(PL,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
open('../page/data.js','w').write(data)
