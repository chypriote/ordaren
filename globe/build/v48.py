# Version 48: Nocant up the road, no cart road from stronghold to stronghold, and other small paths (Nico, 2026-12-29).
# Run it once in globe/build, on the files of version 47: python3 v48.py
import json,re,sys
import numpy as np
from scipy.sparse.csgraph import dijkstra
sys.path.insert(0,'..');import check as c,ways
NOCANT=(-39.29,-15.56)                    # where the road from Trepass meets the one from Nocant
MEET=(-35.6,-17.3)                         # where Vasolson meets Ducashon
GONE=[('Donselva','the crossroad'),('Montrem','the crossroad'),('Falsariva','Dobeve'),('Torlamp','Falsariva'),('Tomar','Torlamp'),('Tocla','Trepass'),('Passavent','Soffisal')]
TWIN=22.                                  # km between two paths that are one path
data=open('../page/data.js').read();get=lambda n:json.JSONDecoder().raw_decode(data[data.index('const %s='%n)+len('const %s='%n):])[0]
PL,ROADS=get('PLACES'),get('ROADS');P={p['n']:p for p in PL};at=lambda n:(float(P[n]['x']),float(P[n]['y']))
G=c.Globe('..');L=ways.Land(G);km=ways.kmv
near=lambda p,q:min(range(len(p)),key=lambda i:c.km(p[i],q))
def road(n,a,b,k='r'):return next(r for r in ROADS if (r['n'],r['a'],r['b'],r['k'])==(n,a,b,k))
def coarse(a,b):
    mid=((a[0]+b[0])/2,(a[1]+b[1])/2);net,cell,points=G.region(mid,c.km(a,b)*.75+450);i,j=cell(a),cell(b);_,B=dijkstra(net,indices=i,return_predecessors=True);w=[j]
    while B[w[-1]]>=0:w.append(B[w[-1]])
    return [a]+[tuple(map(float,q)) for q in points(np.array(w[::-1]))][1:-1]+[b]
def new(a,b,start=None,end=None):
    """the easiest path from a to b. It uses the ways `start` and `end`, seen from a and from b, until the two part"""
    def leave(draft,twin):
        if not twin:return [draft[0]],draft
        t=np.array(twin);d=c.nearest(c.xyz(t),c.xyz(c.dense(draft,4.)[0]),200.);i=0
        while i+1<len(t) and d[i+1]<TWIN:i+=1
        if i==0:return [draft[0]],draft
        j=int(km(np.array(draft),t[i][None]).argmin());return [tuple(q) for q in t[:i+1]],[tuple(t[i]),*draft[j+1:]]
    p=coarse(a,b);s,p=leave(p,start);e,p=leave(p[::-1],end);p=p[::-1]
    q=L.way([list(z) for z in p]) or p
    return s[:-1]+[s[-1],*map(tuple,q[1:-1]),e[-1]]+e[::-1][1:]
def own(p,cart):
    """the easiest way near a line, not beside a cart road"""
    return [tuple(q) for q in L.way([list(q) for q in p],others=c.xyz(c.dense(cart,3.)[0]),reach=70)]
def line(r,p,a=None,b=None,v=None):
    """gives the road r the line p, and counts its stops and its length again"""
    p=[[round(float(x),3),round(float(y),3)] for x,y in p];p=[q for q,z in zip(p,[None]+p) if q!=z]
    r['p'],r['a'],r['b']=p,a or r['a'],b or r['b']
    stops=[(n,at(n)) if isinstance(n,str) else n for n in (v or [])];r['v']=[n for n,_ in stops]
    t=np.r_[0,np.cumsum(km(np.array(p[:-1]),np.array(p[1:])))];i=[0,*(near(p,q) for _,q in stops),len(p)-1]
    r['s']=[float(max(10,round((t[y]-t[x])/10)*10)) for x,y in zip(i,i[1:])];r['km']=float(sum(r['s']))
def spots(r):
    """each stop of a road with its position"""
    t=np.r_[0,np.cumsum(km(np.array(r['p'][:-1]),np.array(r['p'][1:])))];o=[]
    for i,n in enumerate(r['v']):o.append((n,at(n) if n in P else tuple(r['p'][int(abs(t-t[-1]+sum(r['s'][i+1:])).argmin())])))
    return o
def path(a,b,p):
    r={'n':'','o':'','k':'c','km':0,'a':a,'b':b,'v':[],'s':[],'p':[]};line(r,p);return r

# cart roads that only join two strongholds go away
def lost(r):return r['k']=='r' and not r['n'] and not r['o'] and (r['a'],r['b']) in GONE
gone=[r for r in ROADS if lost(r)];assert len(gone)==len(GONE),len(gone)
ROADS=[r for r in ROADS if not lost(r)]
# version 47 gave the free parts of two roads to an order
for n,a,b in(('Rancasson','Taglab','Luscet'),('Rancasson','Donselva','Foscar'),('Vasolson','Passavent','Narmay'),('Vasolson','Narmay','Ovarim')):road(n,a,b)['o']=''

# Nocant
old=at('Nocant');P['Nocant'].update(x=NOCANT[0],y=NOCANT[1],h=round(float(G.height(np.array([NOCANT]))[0])))
r=road('Ducashon','Nocant','Valmor');i=near(r['p'],NOCANT);up=r['p'][:i+1];line(r,r['p'][i:])
r=road('Ducashon','Nocant','Catrovie');v=[(n,q) for n,q in spots(r)];line(r,up[::-1]+r['p'][1:],v=v)
# only Lorcal Shon joins Trepass and Nocant. The north road of Valmor goes through Colbe, and Ducashon has its own way from Trepass to Valmor
r=road('','Valmor','Rismato');o=road('','Colbe','the crossroad');x=o['p'][-1];i=near(r['p'],x);ROADS.remove(o);valmor=at('Valmor')
line(r,[tuple(q) for q in o['p']]+[tuple(q) for q in r['p'][i+1:]],a='Colbe')
north=new(valmor,at('Colbe'));z=dict(r,p=[],v=[],s=[],a='Valmor',b='Colbe');line(z,north);ROADS.append(z)
r=road('Ducashon','Trepass','Valmor');line(r,new(at('Trepass'),valmor,end=north),v=[])
# Vasolson goes over the highland to Ducashon, and no longer through Nocant
r=road('Vasolson','Passavent','Narmay');v=[(n,q) for n,q in spots(r) if n not in('Nocant','the crossroad')];i=near(r['p'],MEET);m=tuple(r['p'][i])
line(r,new(at('Passavent'),m)+[tuple(q) for q in r['p'][i+1:]],v=[('the crossroad',m),*v])
r=road('Lorcal Shon','Trepass','Nocant','m');line(r,new(at('Trepass'),NOCANT,start=r['p']))
r=road('Lorcal Shon','Nocant','Passavent','m');line(r,new(NOCANT,at('Passavent'),end=r['p'][::-1]))

# Donselva: the path through the forest begins at Camarsi
r=road('Rancasson','Donselva','Foscar');v=[z for z in spots(r) if z[0]!='the crossroad'];i=near(r['p'],(-46.59,32.61));line(r,[at('Donselva'),*r['p'][i:]],v=v);cart=r['p']
# Lorcal Shon comes to Montrem from the south and leaves it to the north, with its own way into Donselva
r=road('Lorcal Shon','Donselva','Montrem','m');i=near(r['p'],(-45.31,31.18));k=near(r['p'],(-46.21,25.45))
line(r,own([at('Donselva'),(-46.5,32.0),tuple(r['p'][i])],cart)+[tuple(q) for q in r['p'][i+1:k+1]]+[tuple(q) for q in own([r['p'][k],at('Montrem')],cart)[1:]])
r=road('Lorcal Shon','Montrem','Torlamp','m');i=near(r['p'],(-46.97,23.53));line(r,own([at('Montrem'),r['p'][i]],cart)+[tuple(q) for q in r['p'][i+1:]])
r=road('','Donselva','the crossroad','m');j=near(r['p'],(-40.11,29.01));line(r,[at('Camarsi'),*r['p'][j:]],a='Camarsi',b='Bivigra')

# Maigel to Meurosso
r=road('','Maigel','Vauquet','m');line(r,new(at('Maigel'),at('Meurosso'),start=r['p']),b='Meurosso')

# the paths of the north
perm,lusc=road('','Grassaut','Permol','c'),road('','Grassaut','Luscet','c');cart=road('','Boliet','Voupro')['p']
d=c.nearest(c.xyz(perm['p']),c.xyz(c.dense(cart,2.)[0]),500.);i=int(np.argmax(d<15));trunk=perm['p'][:i]+[cart[near(cart,perm['p'][i])]]   # it ends where it meets the road
line(perm,trunk,b='the crossroad')
g,s=at('Grassaut'),at('Scurono')
gs=new(g,s,start=lusc['p']);i=near(lusc['p'],(-97.76,32.81));sl=new(s,tuple(lusc['p'][i]))+[tuple(q) for q in lusc['p'][i+1:]]   # west of the large lake, not over it
gp=new(g,at('Porlor'),start=trunk);ga=new(g,at('Saugo'),start=gp);ss=new(s,at('Saugo'),end=ga[::-1])
ROADS=[r for r in ROADS if r is not lusc]+[path('Grassaut','Scurono',gs),path('Scurono','Luscet',sl),path('Grassaut','Porlor',gp),path('Grassaut','Saugo',ga),path('Scurono','Saugo',ss)]
for r in ROADS:
    if r['n'] in('Ducashon','Vasolson','Rancasson','Lorcal Shon') or r['k'] in 'mc':print(r['k'],r['n'],r['o'],r['a'],r['b'],r['km'],r['v'],r['s'])
# texts that said the old ways
for n,a,b in(('Timlume','It stands on the small path over the ridges, and it is the last house','It stands beside Grancausse, where the road goes over the ridges, and it is the last house'),('Donselva','the north road Rancasson to the market of Luscet','the north road Rancasson to Taglab')):P[n]['l']=[t.replace(a,b) for t in P[n]['l']]
for name,v in(('PLACES',PL),('ROADS',ROADS)):
    data,k=re.subn('const %s=.*?;\n'%name,lambda m:'const %s='%name+json.dumps(v,ensure_ascii=False,separators=(',',':'))+';\n',data,count=1,flags=re.S);assert k==1
open('../page/data.js','w').write(data)
