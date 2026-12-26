# Version 13: the families of each town, for the search (2026-12-26).
# Run it in globe/build: python3 v13.py
import csv,json,re
import patois
Z=json.load(open('places.json'));P={patois.say(p['n']):p for p in Z['places']}
for p in P.values(): p.pop('f',None)
P['Cadorle']['f']=['House of Orella']
for r in csv.DictReader(open('../../wiki/numbers/family-names.csv',encoding='utf-8-sig')): P[r['lives_in']].setdefault('f',[]).append(r['family_name'])
json.dump(Z,open('places.json','w'),ensure_ascii=False)
J=patois.say(json.dumps(Z['places'],ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read();s=re.sub(r'const PLACES=.*?;\n',lambda m:f'const PLACES={J};\n',s,count=1,flags=re.S);open('../page/data.js','w').write(s)
