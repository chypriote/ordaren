# Places and roads on the globe. Nico accepted all positions (2026-12-25); run after step1.
import numpy as np, sys, json, subprocess, math; import water as w
from world import RK as KM,MERE,MIR,SOR,belt
import os;W=int(os.environ.get('W',4096));H=W//2;z=np.load(f'base{W}.npz');F=z['F'];h=F[0];mere,mir=z['mere'],z['mir'];wt=mere|mir|z['rl']|z['fl']
px=lambda lo,la:(int((90-la)*H/180)%H,int((lo+180)*W/360)%W);d=np.pi/180
def go(c,b,r):  # point at bearing b (degrees from north) and distance r (degrees)
    la1,b=c[1]*d,b*d;r=r*d;la=math.asin(math.sin(la1)*math.cos(r)+math.cos(la1)*math.sin(r)*math.cos(b));lo=c[0]*d+math.atan2(math.sin(b)*math.sin(r)*math.cos(la1),math.cos(r)-math.sin(la1)*math.sin(la));return (lo/d+540)%360-180,la/d
def shore(c,m,b,off=0,rm=24):
    r=max(x for x in np.arange(.5,rm,.05) if m[px(*go(c,b,x))]);return go(c,b,r+off)
def rim(c,b,r0,r1): return go(c,*max(((b+e,x) for e in np.arange(-9,9.1,1) for x in np.arange(r0,r1,.1)),key=lambda t:h[px(*go(c,*t))]-abs(t[0]-b)*25))
def land(p,r=3):  # nearest dry cell
    y,x=px(*p);b=None
    for a in range(-40,41):
        for e in range(-40,41):
            if not wt[(y+a)%H,(x+e)%W] and not wt[(y+a+1)%H,(x+e)%W] and F[1][(y+a)%H,(x+e)%W]<.3:
                q=a*a+e*e
                if b is None or q<b[0]: b=(q,a,e)
    return p if b[0]==0 else ((x+b[2]+.5)*360/W-180,90-(y+b[1]+.5)*180/H)
def peak(lo,la,r):  # a high, dry, not too steep place near a point
    return max(((lo+a*r/8,la+b*r/8) for a in range(-8,9) for b in range(-8,9)),key=lambda c:-1e9 if wt[px(*c)] or F[7][px(*c)]>.2 or F[2][px(*c)]>.4 else min(h[px(*c)],2400)-F[8][px(*c)]*900)
def edge(la):  # on the high ground just east of the crevices
    lo=next(x for x in np.arange(-30,-70,-.1) if F[8][px(x,la)]>.4);return peak(lo+1.3,la,1.)
M=MERE
P={'Lumera':land((-3.6,-2.2)),'Perla':land((-8.6,8.6)),'Nerisa':land((9.2,5.2)),
'Silvara':shore(M,mere,304,.15),'Tidora':shore(M,mere,285,-.25),'Runela':shore(M,mere,255,.12),'Ponteva':shore(M,mere,146,-.25),'Jovana':shore(M,mere,86,.12),
'Fulmand':edge(17),'Grallant':edge(-9),'Morgand':edge(9.5),'Tremond':edge(24),'Lirand':edge(31),'Sombrand':land(shore(M,mere,318,2.2)),
'Ferrun':land(go(M,226,22.6)),'Calmand':land(go(M,184,22.5)),
'Pluvi':(-30,29),'Umbri':(-14,32),'Felori':(3,25.5),'Nebri':(36,40.3),'Zenri':(18,33),'Amari':(50,34),
'Estula':shore(MIR,mir,318,.12,7),'Brinella':shore(MIR,mir,62,.12,7),'Dervand':edge(-25),'Ondrant':edge(1.5),
'Bassand':edge(-32.5),'Pulsant':land((54,-21)),'Dorand':land((77,-28)),'Norvant':land((61,44)),'Cendrand':land((56,-5)),
'Vitrand':land((-70.5,14.5)),'Ravand':land((-73,-21)),'Sordant':edge(-17.5),
'Bonavo':land((-76,19)),'Ventaro':land((-83,-8)),'Orzello':land((83,21)),'Palumo':land((84,-14)),
'Ardeno':land((109,19)),'Mirello':land((112,-14)),'Tamaro':land((-107,5)),'Valmora':land((-32,-16)),'Tizora':land((-29,10)),'Rovena':land((47,-25)),
'Petrara':land((-131,19)),'Fiumaro':land((-136.6,-32.6)),'Colmara':land((-112.5,-17)),'Selvaro':land((-137.6,-9.2)),'Nevara':land((-160,26)),'Rivena':land((-167.2,37.2)),'Torvano':land((-151.2,37.2)),'Gorlana':land((-124.2,43.4)),'_v1':land((-64,32)),'Corvaro':land((-86,22.5)),
'Lagaro':land((103.4,12)),'Fontaro':land((121,28.4)),'Cenero':land((93.75,5.25)),'Vallaro':land((-93.4,6.4)),'Riparo':land((-163.4,-9)),
'Fumara':land((75.6,34)),'Scalara':land((47.6,24.6)),'Ossidara':land((54.4,9.6)),'Calura':land((62.6,-27.8)),'Dogana':land((48.6,-15.4)),
'Auremond':land((-167,12.5)),'Portalorn':land((162,19.5)),'Serravond':land((-69.5,24)),'Scavorn':land((156.4, 25.4)),'Brusalond':land((-90.5,-3.5)),'Vigilorn':land((-127,10.6)),
'_g1':land((82.6,1)),'_f1':land((-59,-22.6)),'_b1':land((-56,-29.5)),'_a1':land((-104,31)),'_a2':land((-88,27)),'Boscara':land((173,4)),'Salvena':land((142,-5)),'Cavara':land((-58,1)),'_n1':land((-62,32)),'_n2':land((-42,31)),'_s1':land((-57,-12)),'_m1':land((39.6,-30.5)),'Shirenamai':shore(MIR,mir,118,.14,7),'Minatomai':(43,-51.5),'Seorinamai':(32,-56.5),'Liushanamai':(24.6,-68.3),'Hanuramai':land((167.2,-46.6)),'Yunshirimai':(-175.2,-69.),'Ojiramai':land((-74.5,-66.4)),'Lianoramai':SOR[0],'Izumeramai':SOR[1],'Baranomai':SOR[2]}
vy,vx=z['vy'],z['vx'];k=int(len(vy)*.3);P['Dovala']=((vx[k]+4.5)*360/W-180,90-(vy[k]+.5)*180/H)
def on(ys,xs,la,off):  # a place beside a river, at a latitude
    k=int(np.argmin(np.abs(90-(ys+.5)*180/H-la)));return land(((xs[k]+off)*360/W-180,90-(ys[k]+.5)*180/H))
P['Corenna']=on(z['ly'],z['lx'],-9,3);P['Lirova']=on(z['ly'],z['lx'],25,3);P['Veltra']=on(z['sy'],z['sx'],16,-3)
def bank(c,b,r):  # first dry point from the middle of a lake
    x=next(x for x in np.arange(.3,14,.05) if not wt[px(*go(c,b,x))]);return go(c,b,x+r)
from world import LAKE,PEL
P['Pelora']=bank(PEL,95,.12);print('pelora',P['Pelora']);P['Solvano']=bank(LAKE,95,.12);P['Varcona']=min(((166-.30*a+e*.5,a) for a in np.arange(4,24,.5) for e in range(-8,9)),key=lambda c:max(h[px(c[0]+k*.4,c[1])] for k in range(-10,11)));P['Lignara']=shore(M,mere,6,.14)
# the old coast of the Dry Sea
def coast(lo):
    x=px(lo,0)[1];y=np.where(F[5][:,x]>.5)[0][0];return lo,90-y*180/H
c=coast(29);P['Sorenamai']=(c[0],c[1]-.25);P['Nemuriz']=(24.6,-72.4);c=coast(-6);P['Selmand']=(c[0],c[1]+.7)
SF=coast(-33)
def St(n,o,*legs): return [[n,o,l.split()] for l in legs]
# each order holds one way through the crevices, from its stronghold on the east edge to a market in the west
R=St('Virshon','Ambrast','Lirand _v1 Corvaro','Lirand Sombrand Lignara')+St('Nershon','Tessalorn','Tremond Bonavo')+St('Lumshon','Belisond','Fulmand Vitrand Bonavo')+St('Marshon','Luctarond','Morgand Cavara Ventaro')+St('Pelshon','Galbrond','Ondrant Pelora Ventaro')\
+St('Fonshon','Severast','Grallant Ravand','Sordant Ravand')+St('Fershon','Quintavorn','Dervand _f1 Ravand')+St('Salshon','Dolmarast','Bassand _b1 Ravand','Bassand Selmand','Selmand Sorenamai')
# the edge road along the crevices: each order holds the part next to its stronghold
for o,l in(('Ambrast','Lirand Tremond'),('Tessalorn','Tremond Fulmand'),('Belisond','Fulmand Morgand'),('Luctarond','Morgand Ondrant'),('Galbrond','Ondrant Grallant'),('Severast','Grallant Sordant'),('Severast','Sordant Dervand'),('Quintavorn','Dervand Bassand')): R+=St('Vorshon',o,l)
# the three roads at the volcanoes
R+=St('Orshon','Luctarond','Dorand Calura Pulsant')+St('Cinshon','Tessalorn','Orzello Fumara Norvant')+St('Brashon','Galbrond','Cendrand Pulsant')
R+=St('Granshon','','Bonavo Tamaro','Tamaro Solvano','Solvano Boscara Varcona','Varcona Fontaro Ardeno','Ardeno Orzello','Bonavo Ventaro','Ventaro Ravand','Varcona Salvena','Salvena Mirello','Mirello Palumo','Palumo Dorand','Orzello Cenero Palumo','Ardeno Lagaro Mirello','Bonavo Vallaro Ventaro','Solvano Riparo')\
+St('Lumshon','','Fulmand Veltra','Veltra Tizora Silvara')+St('Nershon','','Tremond Veltra')+St('Marshon','','Morgand Tizora')+St('Pelshon','','Ondrant Valmora')+St('Fonshon','','Grallant Valmora','Sordant Valmora','Valmora Ferrun Runela')+St('Fershon','','Dervand Ferrun Calmand Dovala','Dovala Estula')\
+St('Orshon','','Pulsant Dogana Corenna','Corenna Dovala')+St('Cinshon','','Norvant Scalara Lirova','Lirova Jovana')+St('Brashon','','Jovana Corenna','Corenna Cendrand','Pulsant Rovena Brinella')\
+St('','','Veltra Valmora','Bonavo Corvaro Petrara Solvano','Lignara Jovana','Dovala Ponteva','Tamaro Ventaro','Solvano Fiumaro','Fiumaro Colmara Ventaro','Tamaro Selvaro','Selvaro Fiumaro','Solvano Nevara Petrara','Nevara Rivena','Nevara Torvano','Scalara Ossidara','Orzello _g1 Palumo')
# small ways: k = c crevice path, m mountain path, w wooden road
R=[r+['r'] for r in R]+[r+['c'] for r in St('','','Cavara Pelora','Cavara Vitrand','Petrara Gorlana','Torvano Gorlana','Gorlana _a1 Corvaro','Rivena Torvano','Pelora _s1 Ravand')]\
+[r+['m'] for r in St('','','Norvant Ossidara Cendrand')]\
+[r+['p'] for r in St('','','Estula Brinella')]+[r+['s'] for r in St('','','Shirenamai _m1 Sorenamai Minatomai','Minatomai Lianoramai Izumeramai Baranomai','Baranomai Liushanamai Seorinamai Minatomai','Hanuramai Yunshirimai')]+[r+['w'] for r in St('','','Lignara Silvara Tidora Runela','Runela Ponteva Jovana','Jovana Lignara')]
# roads follow the easiest ground: gentle slopes, no lakes, no ash, no ice
G=2048;hh=h.reshape(1024,H//1024,G,W//2048).mean((1,3));wa=wt.reshape(1024,H//1024,G,W//2048).mean((1,3))>.3;la=90-(np.arange(1024)+.5)*180/1024;cl=np.cos(la*d)
gy=np.gradient(hh,axis=0)/14.6e3;gx=np.gradient(hh,axis=1)/(14.6e3*np.maximum(cl,.1))[:,None];sl=np.hypot(gx,gy)
f2=lambda k:F[k].reshape(1024,H//1024,G,W//2048).mean((1,3))
from scipy import ndimage as nd
nz=np.random.RandomState(4).rand(1024,G)-.5;mz=0  # roads bend around small hills and wet ground that the model does not hold
for sg,a in((3,.42),(8,.5),(20,.4)): q=nd.gaussian_filter(nz,(sg,sg),mode=('nearest','wrap'));mz=mz+q/q.std()*a
nz=np.exp(mz*.75)-.6
C=(1+sl*45+f2(1)*12+f2(6)*30+f2(5)*2.5+f2(8)*.8+f2(3)*.25+f2(7)*1.2+f2(17)*3+f2(20)*1.2+f2(18)*.4+f2(19)*.4+wa*400+np.clip(nz,0,4)*1.1).astype('f8')
GO,GA=np.meshgrid((np.arange(G)+.5)*360/G-180,la);dd=lambda c:np.degrees(np.arccos(np.clip(np.sin(GA*d)*math.sin(c[1]*d)+np.cos(GA*d)*math.cos(c[1]*d)*np.cos((GO-c[0])*d),-1,1)))
dm=dd(M);di=dd(MIR);Cm=np.where(dm<25,.5+np.minimum(np.abs(dm-20.6),4)*.7+np.clip((1900-hh)/700,0,2)+sl*20+np.clip(nz,0,4)*1.6,np.where(di<7,.5+np.abs(di-4.4)*2.,C))+wa*400.
md=nd.distance_transform_edt(mere.reshape(1024,H//1024,G,W//2048).mean((1,3))>.5)*180/1024;Cw=np.where(md>0,1+np.abs(md-.8)*4,3.)
Cs={'r':C,'c':1+(C-1)*.8,'m':Cm.astype('f8'),'w':Cw.astype('f8'),'p':Cm.astype('f8'),'s':C}
g=lambda p:(P[p] if isinstance(p,str) else p)
def leg(a,b,C):
    a,b=g(a),g(b);y,x=int((90-a[1])*1024/180),int((a[0]+180)*G/360)%G;Y,X=int((90-b[1])*1024/180),int((b[0]+180)*G/360)%G
    e=np.zeros(1024*G,bool);e[Y*G+X]=1;p,_=w.path(C,y*G+x,e,cl);q=[((i%G+.5)*360/G-180,90-(i//G+.5)*180/1024) for i in p][::-1]
    q=[a]+q[2:-2]+[b]
    for t in range(5):  # smooth
        s=[q[0]]
        for i in range(1,len(q)-1):
            u=[(q[i-1][0]-q[i][0]+540)%360-180,(q[i+1][0]-q[i][0]+540)%360-180];v=((q[i][0]+(u[0]+u[1])*.25+540)%360-180,q[i][1]*.5+(q[i-1][1]+q[i+1][1])*.25);s.append(q[i] if kd!='w' and wa[int((90-v[1])*1024/180),int((v[0]+180)*G/360)%G] else v)
        q=s+[q[-1]]
    return q
def dk(a,b): return math.acos(min(1,math.sin(a[1]*d)*math.sin(b[1]*d)+math.cos(a[1]*d)*math.cos(b[1]*d)*math.cos((a[0]-b[0])*d)))/d*KM
inw=lambda c:bool(wa[int((90-c[1])*1024/180),int((c[0]+180)*G/360)%G])
out=[]
for n,o,pts,kd in R:
    legs=[leg(a,b,Cs[kd]) for a,b in zip(pts,pts[1:])];q=legs[0]+[p for l in legs[1:] for p in l[1:]];fx={tuple(P[p]) for p in pts if isinstance(p,str)}
    for t in range(26 if kd=='r' else 8):  # no grid corners; the places stay fixed
        s=[q[0]]
        for i in range(1,len(q)-1):
            c=q[i];u=[(k[0]-c[0]+540)%360-180 for k in(q[i-1],q[i+1])];s.append(c if tuple(c) in fx else ((c[0]+sum(u)*.25+540)%360-180,c[1]*.5+(q[i-1][1]+q[i+1][1])*.25))
            if kd!='w' and inw(s[-1]): s[-1]=c
        q=s+[q[-1]]
    lk=sum(bool(wa[int((90-b)*1024/180),int((a+180)*G/360)%G]) for a,b in q)
    if lk and kd!='w': print('  in water:',lk)
    km=sum(dk(a,b) for a,b in zip(q,q[1:]));q=[q[0]]+q[1:-1:2]+[q[-1]]
    L=[round(km*sum(dk(a,b) for a,b in zip(l,l[1:]))/sum(sum(dk(a,b) for a,b in zip(m,m[1:])) for m in legs),-1) for l in legs];nm=[pts[0]];S=[0]
    for a,l in zip(pts[1:],L):
        S[-1]+=l
        if a[0]!='_': nm.append(a);S.append(0)
    print(kd,n or '-',nm,round(km),S[:-1]);out.append({'n':n,'o':o,'k':kd,'km':round(km,-1),'a':nm[0],'b':nm[-1],'v':nm[1:-1],'s':S[:-1],'p':[[round(a,2),round(b,2)] for a,b in q]})
src=json.loads(subprocess.check_output(['node','-e',open('/mnt/project-files/map/places.js').read()+';console.log(JSON.stringify({p:PLACES,c:COLOR,h:HIDDEN,l:LANDS,b:BEASTS}))']))
pl=[]
for p in src['p']:
    if not p['n']: continue
    a=P[p['n']];pl.append({'n':p['n'],'t':p['t'],'k':p['k'],'d':p['d'],'o':p.get('o') or '','x':round(a[0],3),'y':round(a[1],3),'h':int(round(float(h[px(*a)]),-1))})
import towns
EAST={'Pulsant':'Luctarond','Dorand':'Severast','Norvant':'Tessalorn','Cendrand':'Galbrond'}
for p in pl:
    if p['n'] in EAST: p.update(t='fort',o=EAST[p['n']],k='East stronghold of '+EAST[p['n']])
    elif p['t']=='fort': p['k']='Main stronghold of '+p['o']
KIND={'Ventaro':('farm','Farm city, old army seat of the kings'),'Lagaro':('farm','Farm city on the long lakes'),'Fontaro':('farm','Farm city at the last springs'),'Cenero':('farm','Farm city on old, cold lava ground'),'Vallaro':('farm','Farm city in the deep valley'),'Riparo':('farm','City on the south lake'),
'Fumara':('town','Town of baths below the volcanoes'),'Scalara':('town','County on the lava steps'),'Ossidara':('town','Free town of blade cutters'),'Calura':('town','Town of water carriers'),'Dogana':('town','Market town before the gate'),
'Auremond':('fall','Ruin of Estevarre, the fallen kingdom'),'Portalorn':('fall','Ruin of Estevarre, the fallen kingdom'),'Serravond':('fall','Ruin of Estevarre, the fallen kingdom'),'Scavorn':('fall','Ruin of Estevarre, the fallen kingdom'),'Brusalond':('fall','Ruin of Estevarre, the fallen kingdom'),'Vigilorn':('fall','Ruin of Estevarre, the fallen kingdom'),
'Felori':('enclave','Enclave of the Olmiri'),'Nebri':('enclave','Enclave of the Olmiri'),'Corenna':('shore','Duchy on the river Lorn'),'Lirova':('shore','County on the river Lorn'),'Veltra':('shore','County at the ford of the river Sarn'),'Valmora':('town','County of the pilgrims'),'Tizora':('town','Duchy of charcoal burners'),'Pelora':('post','Outpost of Galbrond at the first rift lake'),'Lignara':('shore','Wood harbour on the Mere'),'Rovena':('town','County at the red hills'),'Cavara':('post','Outpost of Luctarond in the crevices'),
'Solvano':('farm','City on the great lake'),'Ardeno':('farm','Farm city'),'Mirello':('farm','Farm city'),'Tamaro':('farm','Farm city, last seat of the kings'),'Petrara':('town','Town of stone cutters'),'Fiumaro':('farm','City between two rivers'),'Colmara':('town','Town of weavers in the fold hills'),'Nemuriz':('soren','Main tank of the Sorenai'),'Selvaro':('town','Town of wood cutters'),'Nevara':('town','Market town of the hunters'),'Rivena':('town','Fortified trading outpost where two rivers meet'),'Torvano':('town','Fortified trading outpost at the west end of the crevices'),'Corvaro':('farm','Market at the north door of the crevices'),'Gorlana':('town','Town of miners at the great falls'),'Boscara':('town','Town of boat builders'),'Varcona':('town','Town at the pass'),'Salvena':('town','Town of salt cutters'),'Shirenamai':('soren','Town of the Sorenai at Mirova'),'Minatomai':('soren','Small city of the Sorenai in a dead harbour'),'Seorinamai':('soren','Small city of the Sorenai at the salt flat'),'Liushanamai':('soren','Small city of the Sorenai on a meltwater river'),'Hanuramai':('soren','Village of the Sorenai at two salt lakes'),'Yunshirimai':('soren','Village of the Sorenai on a meltwater river'),'Ojiramai':('soren','Village of the Sorenai below the south ice')}
for n,(t,k) in KIND.items(): a=P[n];pl.append({'n':n,'t':t,'k':k,'o':'','x':round(a[0],3),'y':round(a[1],3),'h':int(round(float(h[px(*a)]),-1))})
for p in pl: p.pop('d',0);p['l']=list(towns.T[p['n']]);p['k']=towns.K.get(p['n'],p['k'])
# Ladrashon (accepted by Nico, 2026-12-26): the easiest way from Vitrand to Morgand lies on Lumshon as far as a fork, so only the part after the fork is drawn. The line is kept in ladrashon.json
out.insert(next(i for i,r in enumerate(out) if r['n']=='Marshon'),json.load(open('ladrashon.json')))
json.dump({'places':pl,'roads':out,'color':src['c'],'sf':SF},open('roads.json','w'),ensure_ascii=False)
print(len(pl),[(p['n'],p['x'],p['y'],p['h']) for p in pl])
