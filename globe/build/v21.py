# Version 21: a bridge below Foscar, and one road from there to the city (2026-12-27).
# Run it once in globe/build, on the files of version 20: python3 v21.py
# From the bend of the Sarn to Foscar, the valley is too narrow for two roads. Pashon Shon crosses the river on a wooden bridge and joins Sarshon and the road from Valmor.
import json,math,re
import patois
Z=json.load(open('places.json'));R=Z['roads'];say=patois.say
km=lambda a,b:20000/360*math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])
L=lambda p:sum(km(a,b) for a,b in zip(p,p[1:]))
road=lambda n,a,b:next(r for r in R if (say(r['n']),say(r['a']),say(r['b']))==(n,a,b))
north,south=road('Pashon Shon','Falsariva','Foscar'),road('Sarshon','Dobeve','Foscar')
BEND,JOIN,BRIDGE=[-32.33,7.35],[-31.58,7.49],[-31.66,7.48]   # Pashon Shon comes into the valley; the inn on the east bank; the river
i,j=north['p'].index(BEND),south['p'].index(JOIN);old=north['p'][i+1:-1]
north['p']=north['p'][:i+1]+[[-32.12,7.42],[-31.9,7.47],BRIDGE]+south['p'][j:]
north['km']=round(L(north['p'])/10)*10.;north['s']=[north['km']];print('Pashon Shon to Foscar',north['km'],'one road',round(L(south['p'][j:])))
# the inns on the west bank go away: the inns of the east bank stand on the one road
gone=[v for v in Z['vil'] if v[2]==0 and min(km(v,q) for q in old)<8 and min(km(v,q) for q in south['p'])>9];print('inns gone',gone)
Z['vil']=[v for v in Z['vil'] if v not in gone]+[BRIDGE+[17]]
# the arm to Valmor starts on the road to Valmor, not beside it
road('Sarshon','Dobeve','Valmor')['p']=[[-32.61,6.44],[-32.78,6.38]]
json.dump(Z,open('places.json','w'),ensure_ascii=False)
VIL,fp=Z['vil'],Z['fp'];t=open('v19.py').read();exec(t[t.index('def steps(p):'):])   # page/data.js
