# Version 9: corrections after the report about towns and roads (2026-12-26). Run: python3 v9.py [steps]; starts from places.v8.json
import json,sys,numpy as np,math
from chk import uv,km,K as K0
STEP=set(sys.argv[1:]) or {'1'}
Z=json.load(open('places.v8.json'));P={p['n']:p for p in Z['places']}
L=lambda p:float(np.linalg.norm(np.diff(uv(*np.array(p,float).T),axis=0),axis=1).sum()*3183)
r10=lambda x:round(x/10)*10.
OLD={id(r):L(r['p']) for r in Z['roads']}
def dens(p,s=8):
    o=[]
    for a,b in zip(p,p[1:]):
        n=max(1,int(km(a,b)/s));o+=[[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n] for t in range(n)]
    return o+[list(p[-1])]
def move(n,new,R,keep=9):
    """a town goes to a new place, and its roads follow it smoothly"""
    p=P[n];a=(p['x'],p['y']);d=(new[0]-a[0],new[1]-a[1])
    for r in Z['roads']:
        if min(km(a,q) for q in r['p'])>R: continue
        o=[]
        for q in dens(r['p']):
            k=km(a,q)/R;w=(1-k*k)**2 if k<1 else 0;o.append([round(q[0]+d[0]*w,2),round(q[1]+d[1]*w,2)])
        r['p']=[o[0]]+[q for i,q in enumerate(o[1:-1]) if i%2 or km(q,new)<30]+[o[-1]]
    near=[q for r in Z['roads'] if min(km(a,q) for q in r['p'])<R+60 for q in dens(r['p'],4)]
    p['x'],p['y']=new
    for v in Z['vil']:
        k=km(a,v)/R
        if v[2] in(0,11) and k<1:
            w=(1-k*k)**2;o=(v[0],v[1]);q=min(near,key=lambda q:km(q,(o[0]+d[0]*w,o[1]+d[1]*w)))
            v[0],v[1]=round(q[0]+.01,2),round(q[1]+.02,2)
            for f in Z['fp']:
                for j in(0,-1):
                    if km(f[j],o)<3: f[j]=[v[0],v[1]]
    for q in [v for v in Z['vil'] if km(v,new)<(keep if v[2] else 20) and v[2]!=12]:
        Z['vil'].remove(q)
        for f in Z['fp']:
            for j in(0,-1):
                if km(f[j],q)<3: f[j]=list(new)
def bridge(old,new):
    v=min((v for v in Z['vil'] if v[2]==12),key=lambda v:km(v,old));v[0],v[1]=new
if '1' in STEP:
    O={i:[list(q) for q in Z['roads'][i]['p']] for i in(43,56)}
    move('Corenna',(40.99,-8.50),240);bridge((40.06,-9.1),(40.98,-8.44))
    move('Tizora',(-29.82,10.98),260);bridge((-30.15,11.1),(-29.9,11.0))
    for i in(43,56):   # these two stay on the east bank of the Sarn
        p=O[i] if i==56 else O[i][::-1];q=[a for a in p if km(a,(-29.0,10))>90];q=[[-29.82,10.98],[-29.70,10.6],[-29.62,10.2],[-29.64,9.7]]+q
        q=[[round(a,2),round(b,2)] for a,b in dens(q,25)];Z['roads'][i]['p']=q if i==56 else q[::-1]
    a=min(dens(Z['roads'][43]['p'],2),key=lambda q:km(q,(-31.73,7.47)));c=min(dens(Z['roads'][56]['p'],2),key=lambda q:km(q,(-30.55,7.47)))   # the short link of the Sarshon fork meets both roads again
    Z['roads'][89]['p']=[[round(a[0]+(c[0]-a[0])*t,2),round(a[1]+(c[1]-a[1])*t-.18*math.sin(math.pi*t),2)] for t in(0,.5,1)]
    near=[q for r in Z['roads'] if r['k']!='w' for q in dens(r['p'],4) if km(q,(-29.8,10))<330]
    for v in Z['vil']:
        if v[2]==0 and km(v,(-29.8,10))<300:
            q=min(near,key=lambda q:km(q,v))
            if km(q,v)>3: v[0],v[1]=round(q[0]+.01,2),round(q[1]+.02,2)
    move('Ventaro',(-81.76,-9.60),330);bridge((-81.71,-9.68),(-81.67,-9.6))
    move('Fontaro',(121.98,28.80),200);bridge((122.09,28.92),(122.07,28.86))
    bridge((81.44,20.12),(81.96,21.03))
if '7' in STEP:   # small islands and less mud in the Mere (v9g.py): the towns and the villages stand on the mud
    from scipy.spatial import cKDTree
    b=np.load('base4096.npz')['mere'];old=np.load('base.v8.npz')['mere'];mud=np.load('mud.npy')
    at=lambda a,q:a[min(2047,int((90-q[1])*2048/180)),int((q[0]+180)*4096/360)%4096];lost=lambda q:bool(at(b,q)) and not at(old,q)
    for n,q in(('Lumera',(-3.72,-1.97)),('Perla',(-9.04,8.74)),('Nerisa',(8.70,4.94))): P[n]['x'],P[n]['y']=q
    yy,xx=np.nonzero((mud>25)&(mud<95));G=np.stack([-180+(xx+.5)*360/4096,90-(yy+.5)*180/2048],1);GT=cKDTree(uv(*G.T))
    town=[(p['x'],p['y']) for p in Z['places']];mere=lambda v:km(v,(0,3))<1150
    fix=[v for v in Z['vil'] if not(mere(v) and (lost(v) or v[2]==8 and (mud[0,0]*0+at(mud,v)>115 or not at(b,v))))]
    mv=[v for v in Z['vil'] if v not in fix];ok=0
    for v in sorted(mv,key=lambda v:v[2]!=8):   # to the nearest mud, if there is room for one more village
        far=45 if v[2]==8 else 30
        for i in GT.query_ball_point(uv(v[0],v[1]),far/3183,return_sorted=False) and sorted(GT.query_ball_point(uv(v[0],v[1]),far/3183),key=lambda i:km(G[i],v)):
            q=G[i];s=9+7*abs(math.sin(v[0]*37+v[1]*91))
            if min(km(q,a) for a in town)>6 and min(km(q,a) for a in fix if abs(a[0]-q[0])<1)>s if any(abs(a[0]-q[0])<1 for a in fix) else True:
                fix.append([round(float(q[0]),2),round(float(q[1]),2),8]);ok+=1;break
    print('villages of the Mere to move',len(mv),'moved',ok);Z['vil']=fix
    end=[(v[0],v[1]) for v in fix if mere(v)]+town
    Z['fp']=[f for f in Z['fp'] if not mere(f[0]) or sum(map(lost,f))<2 and not any(lost(q) and min(km(q,o) for o in end)>4 for q in(f[0],f[-1]))]
if '2' in STEP:   # Quires stands on the lake south-west of the old road, and the road from Durrive to Ridouce goes through it (Nico)
    q=json.load(open('newq.json'));p=P['Quires'];p['x'],p['y']=q['n'][0];r=Z['roads'][61];o=[list(a) for a in r['p']]
    i=min(range(len(o)),key=lambda i:km(o[i],q['s'][0]));south=o[i:];gone=o[:i]
    r['a'],r['v'],r['p']='Ridouce',['Quires'],q['n'][::-1]+q['s'][::-1][1:]+south[1:]
    r['s']=[r10(L(q['n'])),r10(L(q['s'])+L(south))];r['km']=sum(r['s']);OLD[id(r)]=L(r['p'])
    rest=[a for k in Z['roads'] for a in dens(k['p'],6) if km(a,(-150,-12))<1400]
    cut=[v for v in Z['vil'] if v[2]==0 and min(km(v,a) for a in gone)<20 and min(km(v,a) for a in rest)>8]
    Z['vil']=[v for v in Z['vil'] if v not in cut]+[[round(k[0]+.01,2),round(k[1]+.02,2),0] for a in((-154.8,-8.42),(-154.42,-12.36),(-154.27,-15.52),(-151.95,-21.43),(-149.75,-21.8)) for k in [min(dens(r['p'],3),key=lambda k:km(k,a))]]
    ed=[(v[0],v[1]) for v in cut];print('inns gone',len(cut),'road',r['s'])
    Z['fp']=[f for f in Z['fp'] if not any(km(f[e],a)<3 for e in(0,-1) for a in ed)]
if '5' in STEP: Z['vil'].append([-46.67,-31.67,13])   # an empty watch house of Nagarast (Nico)
def newroad(a,b,p,inns,kind='r',n=''):
    r=dict(n=n,o='',k=kind,km=r10(L(p)),a=a,b=b,v=[],s=[r10(L(p))],p=p);Z['roads'].append(r);OLD[id(r)]=L(p)
    for t in inns:
        k=min(dens(p,3),key=lambda k:km(k,t));Z['vil'].append([round(k[0]+.01,2),round(k[1]+.02,2),0])
KEY={v:k for k,v in __import__('patois').M.items()}
if '6a' in STEP: q=json.load(open('new9.json'));newroad(KEY.get('Mezzau','Mezzau'),KEY.get('Galzot','Galzot'),q['6a'],[(100.7,11.8),(97.9,11.95),(95.5,8.9)],n='Granshon')
if '6b' in STEP: q=json.load(open('new9.json'));newroad(KEY.get('Maigel','Maigel'),KEY.get('Vauquet','Vauquet'),q['6b'],[],kind='m')
if '4' in STEP:   # farm villages at the springs of Benarve
    b=[(-76.17,18.74),(-75.82,18.66),(-75.93,18.45),(-75.62,18.29),(-75.97,18.13),(-75.71,17.99),(-75.41,17.78),(-75.62,17.62),(-76.33,18.98)];t=(P['Bonavo']['x'],P['Bonavo']['y'])
    Z['vil']+=[[*q,1] for q in b]
    for u,w in((t,b[1]),(t,b[0]),(b[0],b[8]),(b[1],b[2]),(b[1],b[3]),(b[2],b[4]),(b[3],b[5]),(b[5],b[6]),(b[5],b[7]),(b[4],b[5]),(b[7],(-74.9,17.4))):
        e=[w[1]-u[1],u[0]-w[0]];Z['fp'].append([[round(u[0]+(w[0]-u[0])*k+e[0]*.12*math.sin(6*k),2),round(u[1]+(w[1]-u[1])*k+e[1]*.12*math.sin(6*k),2)] for k in(0,.25,.5,.75)]+[[round(w[0],2),round(w[1],2)]])
T={'Quires':('Town on the long lake, on the road to Durrive',['Inns and farming','The road from Durrive to Ridouce goes along this lake, because the land around it is dry. Caravans rest here and fill their water.','People farm the shore, fish and keep inns.']),
'Ridouce':(None,['Inns and farming','The great road and the road from Durrive meet at this lake, and the water is sweet.','People farm the shore, fish and keep inns.']),
'Lumera':(None,['Fishing','Families that followed the tide built the first huts here, on the mud beside a small island. The deep water is near, and only deep water has safe fish.','Most families fish from rafts. The others repair the stilts and trade with the shore.']),
'Perla':(None,['Fishing','Rafts go from this side of the island to Silvara and Bomola. Rocks to the north-west break the waves, so rafts are safe here at high tide.','People fish, dry water moss and repair the stilts. They sell the fish on the shore and buy grain.']),
'Nerisa':(None,['Fishing','This small island lies between the deep water and the east shore. Families stopped here on the way and stayed.','People fish, build rafts and carry goods to the shore.'])}
for n,(k,l) in T.items():
    if k: P[n]['k']=k
    P[n]['l']=l
for r in Z['roads']:
    n=L(r['p']);o=OLD[id(r)]
    if abs(n-o)>6 and len(r['p'])>5: r['s']=[r10(s*n/o) for s in r['s']];r['km']=r10(sum(r['s']))
json.dump(Z,open('places.json','w'),ensure_ascii=False)
