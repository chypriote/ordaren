# Version 15: the coastal town Ulonda, and Bonripos as a county under the pass of the old low range (2026-12-27).
# Run it once in globe/build, on the files of version 14: python3 v15.py , then python3 v13.py and node lords.mjs.
# It adds Ulonda and its road over the pass, moves Bonripos and Mescena, lets Vasolson follow the rivers from Ferrun to Narmay, and bends Famashon and the wooden road to the two towns.
import heapq,json,math,re
import numpy as np
from PIL import Image
import patois
from scipy.ndimage import distance_transform_edt,label,map_coordinates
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
P['Bonripos'].update(t='town',k='County under the pass of the old low range',o='',x=BON[0],y=BON[1],h=high(BON),l=['Farming and trade','It is the last flat ground before the pass, and the range gives clean water. Quintavorn sent its wounded knights here to rest. When the caravans left its road, the order had no more money for the place, and the family that kept its grain took the rule.','People farm, build and trade. Carts rest here before they climb. The count protects Ulonda. Old knights of Quintavorn still live here, and young ones train.'])
P['Mescena'].update(x=PASS[0],y=PASS[1],h=high(PASS),l=[P['Mescena']['l'][0],'The road from Bonripos to the shore crosses the old low range here. Nobody else lives near the pass, so travellers need a roof and food.','The monks eat half of their grain and store the rest. They feed travellers, and in a hungry year the villages of the valley come here.'])
Z['places'].append(dict(n='Ulonda',t='shore',k='Town at the south end of the Mere',o='',x=FIR[0],y=FIR[1],h=high(FIR),l=['Loading rafts','This is the most southern point of the Mere. A small river gives fresh water, and grain from the valley of Bonripos meets the rafts here.','People load rafts, fish and trade. Grain goes out, and fish and metal come in. The lord is under the protection of the count of Bonripos.']))
near=lambda p,q:min(range(len(p)),key=lambda i:km(p[i],q))
# the road from Bonripos over the pass to Ulonda, with two inns at streams
p=way(BON,PASS)+way(PASS,FIR)[1:];n=r10(L(p));Z['roads'].append(dict(n='',o='',k='r',km=n,a='Bonripos',b='Ulonda',v=[],s=[n],p=p));print('Bonripos to Ulonda',n)
for q in((-1.0,-15.4),(.2,-14.4)): Z['vil'].append([*p[near(p,q)],0])
# From Ferrun to Narmay, Vasolson follows the two rivers of the valley and the lake between them, and climbs to Bonripos on the way.
# The road keeps 3 to 14 km from the water, because the banks are wet, and it passes the villages at a distance.
X0,X1,Y0,Y1,ST=-19,22,-25,-11.5,.04;NX,NY=round((X1-X0)/ST)+1,round((Y1-Y0)/ST)+1
ce=lambda q:(min(NY-1,max(0,round((q[1]-Y0)/ST))),min(NX-1,max(0,round((q[0]-X0)/ST))));xy=lambda c:(X0+c[1]*ST,Y0+c[0]*ST)
here=lambda q:X0<q[0]<X1 and Y0<q[1]<Y1
def thick(p,s=1.): return [(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for a,b in zip(p,p[1:]) for n in[max(1,int(km(a,b)/s))] for i in range(n)]+[tuple(p[-1])]
b0,b1,a0,a1=(int((X0+180)*W/360)-2,int((X1+180)*W/360)+3,int((90-Y1)*H/180)-2,int((90-Y0)*H/180)+3)
yy,xx=np.mgrid[0:NY,0:NX];HF=map_coordinates(h[a0:a1,b0:b1].astype(float),[(90-(Y0+yy*ST))*H/180-.5-a0,(X0+xx*ST+180)*W/360-.5-b0],order=1);WET=wet[np.clip(((90-(Y0+yy*ST))*H/180).astype(int),0,H-1),((X0+xx*ST+180)*W/360).astype(int)]
RIV=json.load(open('rivers.json'));line=lambda r:[(x*360/4096-180,90-y*180/2048) for x,y in r[0]]
def dots(ps):
    m=np.zeros((NY,NX),bool)
    for p in ps:
        for q in p:
            if here(q): m[ce(q)]=1
    return m
main=dots(thick(line(RIV[i])) for i in(32,13));near_=distance_transform_edt(~main)*ST*20000/360
towns=distance_transform_edt(~dots([[v[:2]] for v in Z['vil'] if v[2]]))*ST*20000/360
rs=np.random.RandomState(4);U=sum(np.asarray(Image.fromarray(rs.rand(NY//k,NX//k).astype('f4')).resize((NX,NY),Image.BICUBIC)) for k in(5,12))  # small hills and wet spots that the heights do not show
ROAD=(np.interp(near_,[0,3,3.01,16,60],[3,1.6,.45,.45,1.1])+np.where(towns<9,1.5,0))*(.25+.75*U)+WET*30
def walk(a,ends,cost,done=None):
    """the easiest way on the fine grid from a to the nearest of ends; ground in done is a road or a path already"""
    s=ce(a);D={s:0};pr={};Q=[(0,s)];seen=set()
    while Q:
        d,c=heapq.heappop(Q)
        if c in seen: continue
        seen.add(c)
        if c in ends: break
        for i in(-1,0,1):
            for j in(-1,0,1):
                e=(c[0]+i,c[1]+j)
                if e==c or not(0<=e[0]<NY and 0<=e[1]<NX): continue
                t=d+(math.hypot(i,j)*ST*20000/360*cost[e]+abs(HF[e]-HF[c])/10)*(.4 if done is not None and done[e] else 1)
                if t<D.get(e,1e9): D[e]=t;pr[e]=c;heapq.heappush(Q,(t,e))
    p=[c]
    while p[-1]!=s: p.append(pr[p[-1]])
    return p[::-1]
def draw(p,a,b,gap=9):
    g=np.array([xy(c) for c in p]);g[0]=a;g[-1]=b
    for _ in range(10):
        if len(g)>2: g[1:-1]=(g[:-2]+2*g[1:-1]+g[2:])/4
    m=max(2,int(L(g.tolist())/gap)+1);g=g[np.unique(np.linspace(0,len(g)-1,m).round().astype(int))]
    return [[round(float(x),2),round(float(y),2)] for x,y in g]
V=next(r for r in Z['roads'] if r['n']=='Fershon' and r['b']=='Dovala');F=next(r for r in Z['roads'] if r['n']=='Famashon' and r['b']=='Calmand')
q=V['p'];FE,NA=([P[k]['x'],P[k]['y']] for k in('Ferrun','Narmay'));i=near(q,FE);old=q[i:]
one,two=draw(walk(FE,{ce(BON)},ROAD),FE,BON),draw(walk(BON,{ce(NA)},ROAD),BON,NA)
V['p']=q[:i]+one+two[1:];V['s'][2:]=[r10(L(one)),r10(L(two))];V['km']=sum(V['s'])
# Famashon leaves the old line and goes to the river road
G=next(r['p'] for r in Z['roads'] if r['n']=='Famashon' and r['b']=='Ferrun');f=F['p'];k=near(f,(-14.5,-20.4));last=f[k+1:];f=f[:k+1];on=dots([thick(one)]);c=walk(f[-1],{ce(BON)},.3+.7*U+WET*30,on);c=c[:next(k for k,e in enumerate(c) if on[e])+1];j=near(one,xy(c[-1]));tail=draw(c,f[-1],one[j])
F['s'][-1]=r10(L(f+tail[1:])+L(G[:near(G,f[0])+1])+L(one[j:]));F['p']=f+tail[1:];F['km']=sum(F['s']);print('Vasolson',V['s'],V['km'],'Famashon',F['s'],F['km'])
# the inns of the old line move to the new one: to the way of a village or to a stream, never to even distances
new=one+two[1:];spots=[c for c in thick(new,4) if km(c,FE)>25 and km(c,NA)>25 and km(c,BON)>25];brook=distance_transform_edt(~dots(thick(line(r)) for k,r in enumerate(RIV) if k not in(32,13)))*ST*20000/360
moved=[v for v in Z['vil'] if v[2]==0 and min(km(v,c) for c in thick(old,4))<12 and min(km(v,k) for k in(FE,NA))>12];gone=[v[:2] for v in moved];took=[]
for v in sorted(moved,key=lambda v:near(old,v)):
    t=near(old,v)/len(old);k=min((c for c in range(len(spots)) if all(km(spots[c],u)>38 for u in took)),key=lambda c:abs(c/len(spots)-t)*2600+3*min(brook[ce(spots[c])],25)+2*min(towns[ce(spots[c])],25));took.append(spots[k]);v[:2]=[round(spots[k][0],2),round(spots[k][1],2)]
for v in Z['vil']:
    if v[2]==0 and min(km(v,c) for c in thick(last,4))<12 and km(v,f[-1])>25: gone.append(v[:2]);k=near(tail,v);v[:2]=tail[max(1,min(len(tail)-3,k))]
print('inns moved',len(gone))
# footpaths that ended at the old line or at old Bonripos go, and each group of villages without a road gets a new one
lost=lambda e:min(km(e,c) for c in thick(old,4)+[OLD]+gone)<4 and min(km(e,v) for v in Z['vil'])>1.5
fp=[p for p in Z['fp'] if not(here(p[0]) and here(p[-1]) and(lost(p[0]) or lost(p[-1])))];print('footpaths gone',len(Z['fp'])-len(fp))
big=dots(thick(r['p']) for r in Z['roads'] if r['k']=='r' and any(here(c) for c in r['p']));net=big|dots(thick(p) for p in fp if here(p[0]) and here(p[-1]))
lab,_=label(net,np.ones((3,3)));good=set(lab[big])-{0};todo=[v[:2] for v in Z['vil'] if v[2] not in(0,3,8,11,13) and here(v) and v[0]>-16.5 and v[1]<-13.8]
n=0
for v in sorted(todo,key=lambda v:min(km(v,c) for c in thick(new,8))):
    lab,_=label(net,np.ones((3,3)));good=set(lab[big])-{0};c=ce(v);k=set(lab[max(0,c[0]-1):c[0]+2,max(0,c[1]-1):c[1]+2].ravel())
    if k&good: continue
    ends=set(zip(*np.nonzero(np.isin(lab,list(good)))));p=walk(v,ends,1+WET*30+(near_<2)*2,net);p=draw(p,v,xy(p[-1]),8);fp.append(p);net|=dots([thick(p)]);n+=1
print('footpaths new',n);Z['fp']=fp
# the wooden road of the Mere stops at Ulonda
R=next(r for r in Z['roads'] if r['k']=='w' and r['a']=='Runela');q=R['p'];i,k=near(q,(.4,-12.35)),near(q,(2.15,-12.68));R['p']=q[:i+1]+[[.85,-12.95],FIR,[1.5,-12.98]]+q[k:]
m=R['p'].index(FIR);e=near(R['p'],[P['Bostre']['x'],P['Bostre']['y']]);a,c=L(R['p'][:m+1]),L(R['p'][m:e+1]);R['v']=['Ulonda']+R['v'];R['s']=[r10(a),r10(c)]+R['s'][1:];R['km']=sum(R['s']);print('wooden road',R['v'],R['s'])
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
