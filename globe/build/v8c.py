# Version 8, step 3: places, roads, inns, villages and footpaths on the new ground. All input is in the old positions; the bend comes last.
import numpy as np,json,math,sys;from scipy import ndimage as nd;from v8lib import cells,fwd,H,W
import towns
NAME=sys.argv[1] if len(sys.argv)>1 else 'Tremalson'
Z=json.load(open('old0/places.json'));A=json.load(open('v8.json'));N7=json.load(open('new27.json'));N8=json.load(open('new28.json'));RO=Z['roads'];PL={p['n']:p for p in Z['places']}
def km(a,b): return math.hypot(((a[0]-b[0]+540)%360-180)*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])*55.56
L=lambda p:sum(km(a,b) for a,b in zip(p,p[1:]));r10=lambda v:float(round(v,-1));XY=lambda n:[PL[n]['x'],PL[n]['y']]
def road(a,b,n=None,k=None,v=None):
    c=[r for r in RO if {r['a'],r['b']}=={a,b} and (n is None or r['n']==n) and (k is None or r['k']==k) and (v is None or r['v']==v)];assert len(c)==1,(a,b,n,len(c));return c[0]
near=lambda p,q:min(range(len(p)),key=lambda i:km(p[i],q))
def pull(p,old,new,R):  # the road bends to the new place of a town
    dx=(new[0]-old[0]+540)%360-180;dy=new[1]-old[1];i=near(p,old);o=[]
    for j,q in enumerate(p): w=math.exp(-(km(q,old)/R)**2) if j!=i else 1;o.append([round(q[0]+dx*w,2),round(q[1]+dy*w,2)])
    o[i]=list(new);return o
def smooth(p,n=2):
    p=[list(q) for q in p]
    for _ in range(n): p=[p[0]]+[[(p[i-1][k]+2*p[i][k]+p[i+1][k])/4 for k in(0,1)] for i in range(1,len(p)-1)]+[p[-1]]
    return [[round(float(a),2),round(float(b),2)] for a,b in p]
def dense(p,s=22.):
    t=np.r_[0,np.cumsum([max(1e-6,km(a,b)) for a,b in zip(p,p[1:])])];u=np.linspace(0,t[-1],max(2,int(t[-1]/s)+1));q=np.array(p,float);return [[round(float(np.interp(v,t,q[:,k])),2) for k in(0,1)] for v in u]
def new(n,o,k,a,b,v,s,p,**e):
    r=dict(n=n,o=o,k=k,km=r10(sum(s)),a=a,b=b,v=v,s=[r10(x) for x in s],p=[[round(float(x),2),round(float(y),2)] for x,y in p]);r.update(e);return r
changed=[]
def put(r,old=None):
    changed.append(r)
    if old is not None: RO[RO.index(old)]=r
    else: RO.append(r)
def upd(r,p=None,s=None,**e):
    if p is not None: r['p']=[[round(float(x),2),round(float(y),2)] for x,y in p]
    if s: r['s']=[r10(x) for x in s]
    r.update(e);r['km']=r10(sum(r['s']));changed.append(r)
def legs(r):  # length of each leg between the named places
    i=[0]+[near(r['p'],XY(v)) for v in r['v']]+[len(r['p'])-1];return [L(r['p'][a:b+1]) for a,b in zip(i,i[1:])]
def place(n,x,y): PL[n]['x']=round(x,3);PL[n]['y']=round(y,3)
def add(n,t,k,x,y,o=''): p=dict(n=n,t=t,k=k,o=o,x=round(x,3),y=round(y,3),h=0);Z['places'].append(p);PL[n]=p
def moved(n,x,y): old=XY(n);place(n,x,y);return old
# 1 Bostre at the mouth of the Vell
geo=lambda r:np.stack([-180+(np.array(r[0])[:,0]+.5)*360/W,90-(np.array(r[0])[:,1]+.5)*180/H],1)
vell=geo(json.load(open('old0/rivers.json'))[0]);old=moved('Ponteva',12.95,-7.8)
w=road('Runela','Jovana',k='w');upd(w,pull(w['p'],old,XY('Ponteva'),260))
i,j=near(vell,XY('Ponteva')),near(vell,XY('Dovala'));g=vell[min(i,j):max(i,j)+1];g=g if i<j else g[::-1]
r=road('Dovala','Ponteva');p=smooth([[a+.17,b+.03] for a,b in dense(g,30)],3);p=[XY('Ponteva')]+[q for q in p if km(q,XY('Ponteva'))>18 and km(q,XY('Dovala'))>22]+[XY('Dovala')];upd(r,p[::-1],[L(p)])
# 2 two passes over the far range
C=[156.45,24.35];a=road('Solvano','Varcona','Granshon');b=road('Varcona','Ardeno','Granshon');c=road('Varcona','Salvena','Granshon');place('Varcona',*C)
i=next(i for i,q in enumerate(b['p']) if q[0]<157.2);pa=a['p']+b['p'][1:i]+[[157.0,23.9],C];pb=[C,[156.2,24.2],[155.6,24.3],[155.0,24.45]]+b['p'][next(i for i,q in enumerate(b['p']) if q[0]<154.4):]
j=next(i for i,q in enumerate(pa) if q[0]==166.58);pc=[pa[j],[165.2,14.6],[163.8,14.55]]+c['p'][next(i for i,q in enumerate(c['p']) if q[0]<163):]
upd(a,pa);upd(a,s=legs(a));upd(b,pb);upd(b,s=legs(b));place('Portalorn',156.5,12.35);add('Attenport','town','Town at the low pass',157.7,13.05)
i=near(pc,XY('Attenport'));pc[i]=XY('Attenport');k=near(pa,XY('Boscara'));put(new('','','r','Boscara','Salvena',['the fork','Attenport'],[L(pa[k:j+1]),L(pc[:i+1]),L(pc[i:])],pc),c)
# 8, 11 Vosperse in the gap, Bomola at the water: Rancasson ends there
r=road('Lirand','Lignara','Virshon');k=near(r['p'],XY('Sombrand'));F=[-14.05,17.45];M=[-12.25,14.62];place('Sombrand',*F);add('Bomola','shore','Town at a river mouth on the Mere',*M)
p=r['p'][:k-5]+[F,[-13.4,16.8],[-12.85,16.0],[-12.5,15.3],M];upd(r,p,b='Bomola');upd(r,s=legs(r))
w=road('Lignara','Runela',k='w');i=near(w['p'],M);print('wooden road to Bomola',km(w['p'][i],M));upd(w,pull(w["p"],w["p"][i],M,110),v=['Bomola']+w['v']);upd(w,s=legs(w))
# 9 Ruvalda at its lake
B=[110.93,-17.85];place('Mirello',*B)
r=road('Salvena','Mirello');upd(r,[q for q in r['p'] if q[0]>114.8]+[[114.3,-16.2],[113.7,-16.15],[113.1,-16.15],[112.6,-16.08],[112.0,-16.25],[111.5,-16.6],[111.08,-17.1],[110.85,-17.5],B]);upd(r,s=legs(r))
r=road('Mirello','Palumo');upd(r,[B,[110.4,-17.6],[109.7,-17.45],[109.0,-17.3],[108.3,-17.25],[107.6,-17.3]]+[q for q in r['p'] if q[0]<106.9]);upd(r,s=legs(r))
r=road('Ardeno','Mirello');upd(r,[q for q in r['p'] if q[1]>-13.3]+[[111.95,-14.0],[111.75,-14.8],[111.45,-15.6],[111.1,-16.4],[110.9,-17.1],B]);upd(r,s=legs(r))
# 10 Labrig on the north shore, two towns
place('Riparo',-164.65,-9.58);r=road('Solvano','Riparo');upd(r,r['p'][:-4]+[[-163.6,-9.35],[-164.2,-9.5],XY('Riparo')]);upd(r,s=legs(r))
add('Ridouce','town','Town at the north lake',-155.85,-6.62);add('Quires','town','Town at the south end of the lake',-164.6,-14.72)
# 22 Piassut at the new mouth of the Lorn
old=moved('Brinella',38.42,-21.32)
for r in RO:
    if 'Brinella' in (r['a'],r['b']) and r['k']=='r': upd(r,pull(r['p'],old,XY('Brinella'),90));upd(r,s=legs(r))
# 12 the shore path goes all the way around Mirova, at the water
mir=np.load('old0/base4096.npz')['mir'];c=(34.5,-23.6);ring=[]
for a in range(0,360,6):
    r=.5
    while r<9:
        x=c[0]+r*math.cos(math.radians(a))/math.cos(math.radians(c[1]));y=c[1]+r*math.sin(math.radians(a))
        if not mir[int((90-y)*H/180),int((x+180)*W/360)]: break
        r+=.04
    r+=.2;ring.append([c[0]+r*math.cos(math.radians(a))/math.cos(math.radians(c[1])),c[1]+r*math.sin(math.radians(a))])
def turn(n): return math.degrees(math.atan2(PL[n]['y']-c[1],(PL[n]['x']-c[0])*math.cos(math.radians(c[1]))))%360
o=[(6*i,q) for i,q in enumerate(ring)];st=['Estula','Brinella','Shirenamai'];o=[q for q in o if all(abs((q[0]-turn(n)+180)%360-180)>5 for n in st)]+[(turn(n),XY(n)) for n in st]
t0=turn('Estula');o.sort(key=lambda q:(t0-q[0])%360);p=[q[1] for q in o]+[XY('Estula')];r=road('Estula','Brinella',k='p');upd(r,p,b='Estula',v=['Brinella','Shirenamai']);i=[0]+[near(p[:-1],XY(n)) for n in st[1:]]+[len(p)-1];upd(r,s=[L(p[a:b+1]) for a,b in zip(i,i[1:])])
# 14 Grancausse follows the river from Bandur to Galzot
q=[[82.88,14.9],[82.3,13.6],[81.8,12.2],[81.45,10.8],[81.6,9.3],[82.6,8.4],[83.9,7.95],[85.3,7.15],[86.6,6.0],[87.9,4.9],[89.0,4.15],[90.3,4.2],[91.8,4.5],[93.0,4.95],XY('Cenero')]
r=road('Orzello','Palumo',v=['Cenero']);k=next(i for i,e in enumerate(r['p']) if e[1]<14.9);e=near(r['p'],XY('Cenero'));upd(r,r['p'][:k]+q+r['p'][e+1:]);upd(r,s=legs(r))
# 15 an ordinary path over open land, around the lake
r=road('Rivena','Torvano',k='c');upd(r,k='f')
# 18 Boccalt
add('Boccalt','town','County at the edge of the ring hills',16.25,18.65);p=[[16.25,18.65],[15.91,18.39],[15.56,18.1],[15.21,17.84],[14.85,17.59],[14.5,17.29],[14.15,16.96],[13.8,16.61],[13.45,16.26],[13.1,15.93],[12.74,15.64],[12.4,15.38],[12.06,15.15],[11.77,14.91],[11.51,14.67]]
sh=road('Lignara','Jovana',k='r');i=near(sh['p'],p[-1]);put(new('','','r','Lignara','Boccalt',['the fork'],[L(sh['p'][:i+1]),L(p)],p[::-1]))
# 23 Tornasel at the edge of the forest
place('Amari',49.3,35.85)
# 26 to 29 roads between the crevices and the Mere, Lorcal Shon
for r in RO:
    if r['n']=='Vorshon': r['k']='m';r['o']='';r.pop('d',None)
r=road('Ondrant','Grallant','Vorshon');upd(r,N8['lor'],[L(N8['lor'])])
Bg=list(N8['B']);Fo=XY('Tizora');pn=N8['pn']+[Fo];pvv=N8['pv'];dob=N8['dob'];val=N8['val'];sf=N8['sf'];vbs=N8['vbs'];fvl=N8['fvl']
r=road('Morgand','Tizora','Marshon');upd(r,pn,[L(pn)]);put(new('Marshon','','r','Morgand','Veltra',['the fork'],[L(pn[:near(pn,pvv[0])+1]),L(pvv)],pvv))
sec=road('Fulmand','Veltra','Lumshon');put(new('Lumshon','','r','Fulmand','Tizora',['the fork'],[L(sec['p'][:near(sec['p'],sf[0])+1]),L(sf)+L(vbs[near(vbs,sf[-1]):])+km(Bg,Fo)],sf))
r=road('Veltra','Silvara','Lumshon');i=near(r['p'],Fo);upd(r,vbs+[Fo]+r['p'][i+1:]);upd(r,s=legs(r))
i=near(dob,val[0]);j=near(fvl,val[-1]);put(new('Pelshon','','r','Ondrant','Tizora',[],[L(dob)],dob),road('Ondrant','Valmora','Pelshon'));put(new('Pelshon','','r','Ondrant','Valmora',['the fork'],[L(dob[:i+1]),L(val)+L(fvl[j:])],val+[fvl[j]]))
put(new('','','r','Tizora','Valmora',[],[L(fvl)],fvl),road('Veltra','Valmora'))
r=road('Dervand','Dovala','Fershon');du=road('Valmora','Runela','Fonshon');i=near(du['p'],XY('Ferrun'));k=near(r['p'],XY('Ferrun'));upd(r,N7['pv']+du['p'][1:i+1]+r['p'][k+1:],v=['Valmora']+r['v']);upd(r,s=legs(r))
KA,AC,CF,CJ,AV=N7['seg'];sal=road('Bassand','Selmand','Salshon');vas=r['p'];s0=L(sal['p'][:near(sal['p'],KA[0])+1])
put(new(NAME,'','r','Bassand','Valmora',['the fork'],[s0,L(KA)+L(AV)],KA+AV[1:]));put(new(NAME,'','r','Bassand','Ferrun',['the fork'],[s0,L(KA)+L(AC)+L(CF)],AC+CF[1:]))
put(new(NAME,'','r','Bassand','Calmand',['the fork'],[s0,L(KA)+L(AC)+L(CJ)+L(vas[near(vas,CJ[-1]):near(vas,XY('Calmand'))+1])],CJ))
# 3 the paved road
road('Dorand','Pulsant','Orshon')['d']='From Calura to Dorand, this road is made of stone and lies on the young lava, 336 km long. Stone bridges cross the deep cracks. The first watch built it, to reach the volcanoes fast. Without it, no cart could cross the lava, so the toll is high.'
# ---- people: villages at the old bed of the Lorn go to the new bed; nobody stays in a lake or on lava
b8=None;V=Z['vil'];FP=Z['fp'];rv=json.load(open('old0/rivers.json'));olo=geo(rv[1]);i=near(olo,A['lorn'][0]);olo=olo[i:];nlo=np.array(dense(A['lorn'],12))
from scipy.spatial import cKDTree
def uv(a): a=np.radians(np.asarray(a,float)[:,:2]);return np.stack([np.cos(a[:,1])*np.cos(a[:,0]),np.cos(a[:,1])*np.sin(a[:,0]),np.sin(a[:,1])],1)*3183
to,tn=cKDTree(uv(olo)),cKDTree(uv(nlo));others=np.vstack([geo(r) for r in rv[3:] if r[1][1]>1.3]);tt=cKDTree(uv(others));rs=np.random.RandomState(9);mv={}
im=np.zeros((H,W),bool);from PIL import Image,ImageDraw
I=Image.new('L',(W,H));dr=ImageDraw.Draw(I)
for q in A['lakes']: dr.polygon([((a+180)*W/360,(90-b)*H/180) for a,b in q],fill=1)
lake=np.asarray(I)>0;lavn=np.load('old0/base4096.npz')['F'][7] if 0 else None
key=lambda a,b,*_:(round(a,2),round(b,2));gone=set();cnt=dict(moved=0,gone=0);tpl=cKDTree(uv([[p['x'],p['y']] for p in Z['places']]))
W8=np.load('lava8.npy')
for v in V:
    if v[2] in(0,11): continue
    q=uv([v])[0];a,ia=to.query(q);n,_=tn.query(q);o,_=tt.query(q);y,x=int((90-v[1])*H/180),int((v[0]+180)*W/360)%W
    if a<26 and n>30 and o>18 and tpl.query(q)[0]>30:
        s=ia/len(olo);e=nlo[min(len(nlo)-1,int(np.argmin(np.abs(nlo[:,1]-v[1]))))];u=[e[0]+rs.choice([-1,1])*rs.uniform(.1,.25),e[1]+rs.uniform(-.1,.1)];mv[key(*v)]=u;cnt['moved']+=1
    elif lake[y,x] or W8[y,x] or (km(v,XY('Amari'))<60 and v[2]!=9): gone.add(key(*v));cnt['gone']+=1
nv=[]
for v in V:
    k=key(*v)
    if k in gone: continue
    nv.append([round(mv[k][0],2),round(mv[k][1],2),v[2]] if k in mv else v)
# inns: the old ones on lines that went away go, new ones on the new lines
rp=lambda rr:np.vstack([np.array(dense(r['p'],4)) for r in rr if r['k'] in 'r']);al=cKDTree(uv(rp(RO)));z0=json.load(open('old0/places.json'))['roads'];ol=cKDTree(uv(rp(z0)));keep=[];inn=[];lost=0
for v in nv:
    if v[2] in(0,11) and al.query(uv([v])[0])[0]>7: lost+=1;gone.add(key(*v));continue
    keep.append(v)
nv=keep;ni=0;R8=[np.array(r[0]) for r in rv];big=others
def free(q,m): return min(km(q,v) for v in nv)>m and tpl.query(uv([q])[0])[0]>28
wet=cKDTree(uv(np.vstack([others,nlo,vell,np.array(dense(A['sarn'],12))])))
for r in changed:
    if r['k']!='r' or r not in RO: continue
    p=dense(r['p'],6);t=np.r_[0,np.cumsum([km(a,b) for a,b in zip(p,p[1:])])]
    have=[t[i] for i,q in enumerate(p) if min([999]+[km(q,v) for v in nv if v[2] in(0,11) and abs(v[1]-q[1])<.3])<7]+[0,t[-1]]
    while 1:
        e=sorted(set(have));g=np.diff(e);i=int(np.argmax(g))
        if g[i]<165: break
        a,b=e[i]+.3*g[i],e[i+1]-.3*g[i];c=[(wet.query(uv([q])[0])[0]+rs.rand()*8,j) for j,q in enumerate(p) if a<=t[j]<=b]
        if not c: break
        j=min(c)[1];have.append(t[j])
        if free(p[j],22): nv.append([p[j][0],p[j][1],0]);ni+=1
print(cnt,'inns gone',lost,'new inns',ni)
# footpaths: no path to a house that is not there; moved villages get new ones
fp=[p for p in FP if not any(key(*e) in gone or key(*e) in mv for e in(p[0],p[-1]))];N_=[v for v in nv if v[2] not in(3,8,12)]+[[p['x'],p['y'],99] for p in Z['places']];tr=cKDTree(uv(N_));have=set()
def walk(a,b):
    n=max(3,int(km(a,b)/16));q=np.zeros(n+1);q[1:-1]=nd.gaussian_filter1d(rs.randn(n+1),1.)[1:-1]*.3;dx,dy=b[0]-a[0],b[1]-a[1];c=math.cos(math.radians(a[1]));return [[round(a[0]+dx*i/n-dy*q[i]/c,2),round(a[1]+dy*i/n+dx*c*q[i],2)] for i in range(n+1)]
ms=[[round(a,2),round(b,2)] for a,b in mv.values()]
for m in ms:
    d,i=tr.query(uv([m])[0],k=4)
    for dd,k in list(zip(d,i))[1:3]:
        t=tuple(sorted((key(*m),key(*N_[k]))));
        if 0<dd<85 and t not in have: have.add(t);fp.append(walk(m,N_[k]))
# 21 stone bridges
br=[Bg,None,None,[-81.71,-9.68],[82.46,20.12],[122.09,28.92]]
def cross(r,g):
    p=np.array(dense(r['p'],3));d,i=cKDTree(uv(g)).query(uv(p));return p[int(np.argmin(d))].tolist()
br[1]=cross(road('Corenna','Dovala','Orshon'),nlo);br[2]=cross(road('Corenna','Dovala','Orshon'),vell);print('bridges',br,[km(b,XY(n)) for b,n in zip(br,('Tizora','Corenna','Dovala','Ventaro','Orzello','Fontaro'))]);nv+=[[*b,12] for b in br]
# ---- texts, the bend, heights
for n,p in PL.items(): p['l']=list(towns.T[n]);p['k']=towns.K.get(n,p['k'])
f=lambda q:(lambda x:[round(float(x[i]),3) for i in range(len(x))])(fwd([a[0] for a in q],[a[1] for a in q]))
h=np.load('base4096.npz')['F'][0]
for p,x in zip(Z['places'],f([[p['x'],p['y']] for p in Z['places']])): p['x']=x;p['h']=int(round(float(h[min(H-1,int((90-p['y'])*H/180)),int((x+180)*W/360)%W]),-1))
for r in RO:
    q=r['p'];l0=L(q);r['p']=[[round(x,2),e[1]] for x,e in zip(f(q),q)];l1=L(r['p'])
    if abs(l1-l0)>6: r['s']=[r10(s*l1/l0) for s in r['s']] if r['v'] in([],['the fork']) else [r10(s*l1/l0) for s in r['s']];r['km']=r10(sum(r['s']))
Z['vil']=[[round(x,2),v[1],v[2]] for x,v in zip(f(nv),nv)];a=[e for p in fp for e in p];x=f(a);i=0
for p in fp:
    for e in p: e[0]=round(x[i],2);i+=1
Z['fp']=fp;json.dump(Z,open('places.json','w'),ensure_ascii=False)
for r in changed:
    if r in RO: print(r['n'],r['k'],r['a'],r['v'],r['b'],r['s'],'line',round(L(r['p'])))
