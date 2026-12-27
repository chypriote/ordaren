# Version 15: the coastal town Firiv, and Bonripos as a county under the pass of the old low range (2026-12-27).
# Run it once in globe/build, on the files of version 14: python3 v15.py , then python3 v13.py and node lords.mjs.
# It adds Firiv and its road over the pass, moves Bonripos and Mescena, and bends Vasolson, Famashon and the wooden road to the two towns.
import heapq,json,math,re
import numpy as np
from PIL import Image
import patois
Z=json.load(open('places.json'));P={patois.say(p['n']):p for p in Z['places']}
im=np.asarray(Image.open('../page/height.png')).astype(int);h=im[...,0]*256+im[...,1]-4000;wet=np.isin(im[...,2]>>3,(4,5,6,13));H,W=h.shape
km=lambda a,b:20000/360*math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])
L=lambda p:sum(km(a,b) for a,b in zip(p,p[1:]));r10=lambda x:round(x/10)*10.
cell=lambda q:(int((90-q[1])*H/180),int((q[0]+180)*W/360))
ll=lambda n:[-180+(n[1]+.5)*360/W,90-(n[0]+.5)*180/H]
OLD=[P['Bonripos']['x'],P['Bonripos']['y']];BON=[-2.25,-17.85];PASS=[-2.35,-16.8];FIR=[1.2,-13.5]
def way(a,b):
    """the easiest ground from a to b: a climb of 10 m costs as much as 1 km"""
    s,e=cell(a),cell(b);D={s:0};pr={};Q=[(0,s)];seen=set()
    while Q:
        d,n=heapq.heappop(Q)
        if n in seen: continue
        seen.add(n)
        if n==e: break
        for i in(-1,0,1):
            for j in(-1,0,1):
                q=(n[0]+i,n[1]+j)
                if q==n or wet[q]: continue
                t=d+km(ll(n),ll(q))+abs(int(h[q])-int(h[n]))/10
                if t<D.get(q,1e9): D[q]=t;pr[q]=n;heapq.heappush(Q,(t,q))
    p=[e]
    while p[-1]!=s: p.append(pr[p[-1]])
    g=np.array([ll(n) for n in p[::-1]]);g[0]=a;g[-1]=b
    for _ in range(2): g[1:-1]=np.stack([np.convolve(g[:,i],(.25,.5,.25),'valid') for i in(0,1)],1)
    return [[round(float(x),2),round(float(y),2)] for x,y in g]
high=lambda q:int(round(h[cell(q)],-1))
P['Bonripos'].update(t='town',k='County under the pass of the old low range',o='',x=BON[0],y=BON[1],h=high(BON),l=['Farming and trade','It is the last flat ground before the pass, and the range gives clean water. Quintavorn sent its wounded knights here to rest. When the caravans left its road, the order had no more money for the place, and the family that kept its grain took the rule.','People farm, build and trade. Carts rest here before they climb. The count protects Firiv. Old knights of Quintavorn still live here, and young ones train.'])
P['Mescena'].update(x=PASS[0],y=PASS[1],h=high(PASS),l=[P['Mescena']['l'][0],'The road from Bonripos to the shore crosses the old low range here. Nobody else lives near the pass, so travellers need a roof and food.','The monks eat half of their grain and store the rest. They feed travellers, and in a hungry year the villages of the valley come here.'])
Z['places'].append(dict(n='Firiv',t='shore',k='Town at the south end of the Mere',o='',x=FIR[0],y=FIR[1],h=high(FIR),l=['Loading rafts','This is the most southern point of the Mere. A small river gives fresh water, and grain from the valley of Bonripos meets the rafts here.','People load rafts, fish and trade. Grain goes out, and fish and metal come in. The lord is under the protection of the count of Bonripos.']))
near=lambda p,q:min(range(len(p)),key=lambda i:km(p[i],q))
# the road from Bonripos over the pass to Firiv, with two inns at streams
p=way(BON,PASS)+way(PASS,FIR)[1:];n=r10(L(p));Z['roads'].append(dict(n='',o='',k='r',km=n,a='Bonripos',b='Firiv',v=[],s=[n],p=p));print('Bonripos to Firiv',n)
for q in((-1.0,-15.4),(.2,-14.4)): Z['vil'].append([*p[near(p,q)],0])
# Vasolson and Famashon come up from the valley. The old line stays as a footpath of the villages, and its inns move to the new one.
V=next(r for r in Z['roads'] if r['n']=='Fershon' and r['b']=='Dovala');F=next(r for r in Z['roads'] if r['n']=='Famashon' and r['b']=='Calmand')
q=V['p'];i,k=near(q,(-5.89,-20.48)),near(q,(1.14,-21.32));up,down=way(q[i],BON),way(BON,q[k]);cut=q[i:k+1]
KEY=[k for k,v in patois.M.items() if v=='Bonripos'][0];b=V['v'].index(KEY);j=near(q,OLD)
a0,c0,a1,c1=L(q[near(q,[P['Ferrun']['x'],P['Ferrun']['y']]):j+1]),L(q[j:]),L(q[near(q,[P['Ferrun']['x'],P['Ferrun']['y']]):i+1])+L(up),L(down)+L(q[k:])
V['s'][b]=r10(V['s'][b]*a1/a0);V['s'][b+1]=r10(V['s'][b+1]*c1/c0);V['km']=sum(V['s']);V['p']=q[:i]+up+down[1:]+q[k+1:]
f=F['p'];d=L(f)+km(f[-1],q[near(q,f[-1])]);F['p']=f;join=near(q,f[-1]);tail=L(q[join:j+1]);new=L(q[join:i+1])+L(up)
F['s'][-1]=r10(F['s'][-1]+new-tail);F['km']=sum(F['s']);print('Vasolson',V['s'],V['km'],'Famashon',F['s'],F['km'])
for v in Z['vil']:
    if v[2]==0 and min(km(v,c) for c in cut[1:-1])<12 and km(v,q[k])>20:
        line=up if v[0]<BON[0] else down;m=line[near(line,v)];print('inn',v[:2],m);v[:2]=m
Z['fp']=[p for p in Z['fp'] if km(p[-1],OLD)>3 and km(p[0],OLD)>3]+[cut]
# the wooden road of the Mere stops at Firiv
R=next(r for r in Z['roads'] if r['k']=='w' and r['a']=='Runela');q=R['p'];i,k=near(q,(.4,-12.35)),near(q,(2.15,-12.68));R['p']=q[:i+1]+[[.85,-12.95],FIR,[1.5,-12.98]]+q[k:]
m=R['p'].index(FIR);e=near(R['p'],[P['Bostre']['x'],P['Bostre']['y']]);a,c=L(R['p'][:m+1]),L(R['p'][m:e+1]);R['v']=['Firiv']+R['v'];R['s']=[r10(a),r10(c)]+R['s'][1:];R['km']=sum(R['s']);print('wooden road',R['v'],R['s'])
json.dump(Z,open('places.json','w'),ensure_ascii=False)
def steps(p):
    q=[(round(x*100),round(y*100)) for x,y in p];o=list(q[0])
    for a,b in zip(q,q[1:]): o+=[(b[0]-a[0]+18000)%36000-18000,b[1]-a[1]]
    return o
J=lambda o:patois.say(json.dumps(o,ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read()
for k,v in dict(PLACES=J(Z['places']),ROADS=J(Z['roads']),VILLAGES=J([[round(x*20),round(y*20),t] for x,y,t in Z['vil']]),PATHS=J([steps(p) for p in Z['fp']])).items():
    s,n=re.subn(rf'const {k}=.*?;\n',lambda m:f'const {k}={v};\n',s,count=1,flags=re.S);assert n
open('../page/data.js','w').write(s)
