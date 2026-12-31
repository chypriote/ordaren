# Version 13: the families of each town, and the arms or the symbol of each place (2026-12-26). Since version 24 also its people.
# Run it in globe/build: python3 v13.py
import csv,json,re
from pathlib import Path
import patois
W=Path('../../wiki');REGION=dict(tranelle='tranelle',mirova='tranelle',varagne='varagne',estevarre='varagne',neresol='neresol',medrenne='medrenne')
Z=json.load(open('places.json'));P={patois.say(p['n']):p for p in Z['places']}
for p in P.values():
    for k in 'firm': p.pop(k,None)
P['Cadorle']['f']=['House of Orella']
for r in csv.DictReader(open(W/'numbers/family-names.csv',encoding='utf-8-sig')): P[r['lives_in']].setdefault('f',[]).append(r['family_name'])
# m: the people who live there. The globe writes the names of large places first and larger.
for r in csv.DictReader(open(W/'numbers/places.csv',encoding='utf-8-sig')):
    if r['place'] in P: P[r['place']]['m']=int(r['people'])
# i: the own picture of a place, below wiki/pictures. r: its region.
for n,p in P.items():
    if p['t'] in('temple','monastery'): continue
    page=next(W.rglob(f'{n.lower()}.md'),W/'none');tags=re.search(r'^tags: \[(.*)\]',page.read_text(encoding='utf-8'),re.M)[1].split(', ') if page.exists() else ['medrenne']
    order=re.search(r'Ambrast|Belisond|Galbrond|Luctarond|Nagarast|Quintavorn|Severast|Tessalorn',p['k']);clan=[n] if n=='Doloneshi' else p.get('c',[])
    pic=f'09-the-knight-orders-and-the-roads/{order[0].lower()}-symbol.svg' if order else f'06-the-three-peoples/{clan[0].lower()}.webp' if len(clan)==1 else f'08-all-places/{n.lower()}.webp'
    if (W/'pictures'/pic).exists(): p['i']=pic
    for t in tags:
        if t in REGION: p['r']=REGION[t]
json.dump(Z,open('places.json','w'),ensure_ascii=False)
J=patois.say(json.dumps(Z['places'],ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read();s=re.sub(r'const PLACES=.*?;\n',lambda m:f'const PLACES={J};\n',s,count=1,flags=re.S);open('../page/data.js','w').write(s)
