# Version 47: seven knight orders. Ambrast is gone: Quintavorn holds Donselva, Taglab and Rancasson, Nagarast holds Passavent and Vasolson (Nico, 2026-12-29).
# Run it once in globe/build, on the files of version 46: python3 v47.py
import json,re
f='../page/data.js';s=open(f,encoding='utf-8').read()
def get(n):
    a=s.index('const %s='%n)+len('const %s='%n);v,e=json.JSONDecoder().raw_decode(s[a:]);return v,a,a+e
PLACES=get('PLACES')[0];ROADS=get('ROADS')[0]
NEW={'Donselva':('Main stronghold of Quintavorn','Quintavorn'),'Passavent':('Stronghold of Nagarast','Nagarast'),'Taglab':('Town of Quintavorn','Quintavorn')}
for p in PLACES:
    if p['n'] in NEW:
        p['k'],p['o']=NEW[p['n']];p['i']='09-the-knight-orders-and-the-roads/%s-symbol.svg'%p['o'].lower()
for p in PLACES:
    if p['n']=='Bonripos':
        p['l']=[t.replace('Quintavorn sent its wounded knights','The knights of Passavent send their wounded').replace('When the caravans left its road, the order','When the caravans left Vasolson, Nagarast').replace('Old knights of Quintavorn','Old knights of Nagarast') for t in p['l']]
for p in PLACES:
    if p['n']=='Luscet':
        p['k']='Farm city at the west end of Rancasson'
        p['l']=[t.replace('Rancasson comes out of the crevices here','Rancasson starts here') for t in p['l']]
    if p['n']=='Taglab':
        p['l']=[t.replace('The road that Rancasson and Nova Shon share parts here','The road that Rancasson and Nova Shon share comes up here through one gate in the rock, and parts') for t in p['l']]
for r in ROADS:
    r['o']={'Rancasson':'Quintavorn','Vasolson':'Nagarast'}.get(r['n'],r.get('o')) if r['k']=='r' else r.get('o')
for n,v in (('PLACES',PLACES),('ROADS',ROADS)):
    _,a,e=get(n);s=s[:a]+json.dumps(v,ensure_ascii=False,separators=(',',':'))+s[e:]
open(f,'w',encoding='utf-8').write(s)
