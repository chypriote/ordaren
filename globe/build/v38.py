# Version 38: the 500 new towns and the four cities around Solvano (2026-12-29).
# Run it once in globe/build, on the files of version 37: python3 v38.py
# The names and the spots come from the wiki page "Names of new places". The roads, villages and paths stay where they are.
import json,re,sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c
G=c.Globe('..');L=c.Land(G)
page=Path('../../wiki/pages/names-of-new-places.md').read_text(encoding='utf-8')
rows=lambda part:[(n,(float(x)*(1 if e=='E' else -1),float(y)*(1 if s=='N' else -1)))
                  for n,y,s,x,e in re.findall(r'^\| (\w+) \| ([\d.]+)° ([NS]), ([\d.]+)° ([EW]) \|',part,re.M)]
cities,towns=map(rows,page.split('## New cities around Solvano')[1].split('\n## New towns\n'))
assert (len(cities),len(towns))==(4,499)
data=open('../page/data.js').read()
PL=json.loads(re.search(r'const PLACES=(.*?);\n',data,re.S)[1])
names=[n for n,_ in cities+towns]
assert len(set(names))==len(names) and not set(names)&{p['n'] for p in PL}
# the water of each place, for its card
q=[p for _,p in cities+towns];u=c.xyz(q);h=G.height(np.array(q))
still=[(word,cKDTree(L.edge(kinds)[0])) for word,kinds in(('the Mere',['the Mere','mud flats']),('Mirova',['Mirova']),('a lake',['a lake']))]
river=cKDTree(G.rivers)
def water(v):
    for word,tree in still:
        if c.arc(tree.query(v)[0])<=25: return 'It stands on the shore of %s, with fish and water.'%word,True
    km=c.arc(river.query(v)[0])
    if km<=15: return 'It stands on a river, with water for people and fields.',False
    return 'The nearest water is about %d km away.'%(round(float(c.arc(L.fresh.query(v)[0])),-1) or 10),False
for i,(n,(x,y)) in enumerate(cities+towns):
    why,fish=water(u[i]);city=i<len(cities)
    PL.append(dict(n=n,t='farm' if city else 'town',k='City' if city else 'Town',o='',x=x,y=y,h=int(round(float(h[i]))),
                   l=['Fishing and farming' if fish else 'Farming and trade',why,'People fish, farm and trade.' if fish else 'People farm and trade.'],w=0))
# z: the zoom level of the dot (issue 253). 0 is a great city, 1 a city. The tiers of the old cities were accepted by Nico.
GREAT='Solvano Campouvre Bandur Zommar Girest Galzot Caldrun'.split()
CITY='''Benarve Vauquet Luscet Maigel Labrig Ruvalda Mezzau Bevvig Ridouce Quires Ferrun Foscar Coflens Narmay Valmor Lirost Graddon
Bonripos Selmarc Malfan Tendelo Bostre Tagnova Ulonda Bomola Lumera Madrel Porzate'''.split()
assert set(GREAT+CITY)<={p['n'] for p in PL}
for p in PL:
    if p['n'] in GREAT or p['k']=='Great city': p['z']=0
    elif p['n'] in CITY or p['k']=='City': p['z']=1
data,n=re.subn(r'const PLACES=.*?;\n',lambda m:'const PLACES='+json.dumps(PL,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
open('../page/data.js','w').write(data)
