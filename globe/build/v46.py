# Version 46: towns and crossroads that stood beside each other come together (Nico, 2026-12-29).
# Run it once in globe/build, on the files of version 45: python3 v46.py
# A crossroad less than NEAR km by road from a town goes together with it. A plain town goes to the spot near the crossroad where it has the
# same kind of water and the roads stay short. It stays when three roads already meet in it and the other crossroad is more than ALSO km away. A city, a stronghold, a town with a page of its own and a town on another kind of way keep their
# place, and the roads come to them.
import json,math,re,sys
from collections import defaultdict
import numpy as np
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c,ways,heights
NEAR,FOUR,ALSO=100,115,45                          # km from the town to its crossroad (three days on foot), the same where four roads meet, and to one more crossroad that it takes too
WATER,ROOM=3,80                           # km to the water of a town, and to the next town
HERE=15                                   # km: a crossroad so close goes into the town in any case
FORK=25                                   # km that two roads may run side by side out of a town. If they do it longer, the crossroad stays
# the spots that Nico chose, or the edge of the crevices: the river bend, the old guard house, the meeting of two roads, and the way out of Vasolson
SPOT={'Rocaud':(-56.7,.8),'Toarte':(-61.95,-4.4),'Coror':(-62.9,-10.5),'Catrovie':(-65.6,-20.4),'Vallun':(-72.6,-.68)}
STAY=('Maresto',)                          # the boats of Solvano land here
MARKS=(0,11,12,13,17,18)                  # inn, outpost, bridges, empty watch house, watch house, guard house: they stand on a road
kmv,length=ways.kmv,ways.length
K=lambda q:(round(float(q[0]),3),round(float(q[1]),3))
run=lambda p:np.r_[0,np.cumsum(kmv(np.array(p[:-1],float),np.array(p[1:],float)))] if len(p)>1 else np.zeros(1)
data=open('../page/data.js').read();get=lambda n:json.JSONDecoder().raw_decode(data[data.index('const %s='%n)+len('const %s='%n):])[0]

G=c.Globe('..');L=ways.Land(G);PL,ROADS,VIL=get('PLACES'),get('ROADS'),get('VILLAGES');P={p['n']:p for p in PL}
PAGES={f.stem for f in (c.HERE.resolve().parent/'wiki/pages').glob('*.md')}
at=lambda n:(float(P[n]['x']),float(P[n]['y']))
cart=[r for r in ROADS if r['k']=='r'];other=[r for r in ROADS if r['k']!='r']
lake=cKDTree(G.cells([c.LAND['a lake'],c.LAND['the Mere'],c.LAND['Mirova']]))
to_lake=lambda q:c.arc(lake.query(c.xyz([q]))[0][0]);to_river=lambda q:c.arc(L.water.query(c.xyz([q]))[0][0])
RIVER=np.concatenate([p for p,_ in heights.rivers()])
def bank(k):
    """the nearest dry spots beside a river and beside a lake"""
    dry=lambda q:not np.isin(G.ground([(q[0]+dx,q[1]+dy) for dx in(-.03,0,.03) for dy in(-.03,0,.03)]),c.WATER).any()
    d,i=L.water.query(c.xyz([k])[0]);r=tuple(RIVER[i].tolist());out=[r] if c.arc(d)<30 and dry(r) else []
    d,i=lake.query(c.xyz([k])[0]);d=c.arc(d)
    if d<35:
        x,y,z=lake.data[i]/np.linalg.norm(lake.data[i]);l=(math.degrees(math.atan2(y,x)),math.degrees(math.asin(z)))
        way=[(l[0]+ways.wrap(k[0]-l[0])*f/d,l[1]+(k[1]-l[1])*f/d) for f in(6,8,10,12) if f<=d];out+=[q for q in way if dry(q)][:1]
    return out
ends=np.array([r['p'][e] for r in other for e in(0,-1)],float)
stays=lambda n:n not in SPOT and (n in STAY or P[n]['t']!='town' or 'z' in P[n] or n.lower().replace(' ','-') in PAGES or min(kmv(ends,np.array(at(n))[None]))<15)

PLACE=('town','farm','shore','stilt','mine','knight','post','fort')
def stops(r):
    """the point of each stop of a road"""
    p=r['p'];t=run(p);d=0.;out=[]
    for n,s in zip([r['a'],*r['v'],r['b']],[0,*r['s']]):
        d+=s
        if n in P:
            far=kmv(np.array(p,float),np.array(at(n))[None]);i=int(np.argmin(far+(abs(t-d)>200)*5)) if far.min()<15 else (0 if n==r['a'] else len(p)-1)
        else:i=int(np.argmin(abs(t-d)+[0 if len(NB[K(q)])>2 else 40 for q in p]))
        out.append(K(p[i]))
    return out

def network():
    global NB,NODE
    NB=defaultdict(set);NODE=set()
    for r in cart:
        NODE|={K(r['p'][0]),K(r['p'][-1])}
        for a,b in zip(r['p'],r['p'][1:]):
            if K(a)!=K(b):NB[K(a)].add(K(b));NB[K(b)].add(K(a))
    keys=list(NB);tree=cKDTree(c.xyz(keys));NODE|={k for k in keys if len(NB[k])!=2}
    for pts,out in(([at(n) if P[n]['t'] in PLACE else (0,89) for n in P],TOWN),([(v[0]/20,v[1]/20) for v in VIL if v[2] in MARKS]+ends.tolist(),MARK)):
        out.clear()
        for i,(d,j) in enumerate(zip(*tree.query(c.xyz(pts)))):
            if c.arc(d)<12:out[keys[j]]=i
    NODE.update(TOWN,MARK)
TOWN,MARK={},{}
def chain(a,b,through=()):
    """the line from the node a over its neighbour b to the next node. It goes on through the nodes of `through`"""
    w=[a,b]
    while (w[-1] not in NODE or (w[-1] in through and len(NB[w[-1]])==2)) and w[-1]!=a:w.append(next(x for x in NB[w[-1]] if x!=w[-2]))
    return w
def coarse(a,b):
    mid=((a[0]+b[0])/2,(a[1]+b[1])/2);net,cell,points=G.region(mid,c.km(a,b)*.75+150);i,j=cell(a),cell(b);_,B=dijkstra(net,indices=i,return_predecessors=True);w=[j]
    while B[w[-1]]>=0:w.append(B[w[-1]])
    return [a]+[tuple(map(float,q)) for q in points(np.array(w[::-1]))][1:-1]+[b]
def find(n):
    k=np.array(list(NB));d=kmv(k,np.array(at(n))[None]);return tuple(k[int(d.argmin())].tolist()) if d.min()<12 else None

def zone(name,crossroads):
    """the points between a town and its crossroads, and the lines that leave them"""
    T=find(name);core={T,*crossroads};inside=set(core);legs=[]
    for a in core:
        for b in NB[a]:
            w=chain(a,b,MARK)
            if w[-1] in core:inside|=set(w)
    for a in core:
        for b in sorted(NB[a]):
            if b not in inside:legs.append(chain(a,b))
    return T,inside,legs
def anchor(w,Q):
    t=run(w);d=kmv(np.array(w,float),np.array(Q)[None]);i=int(d.argmin())
    if d[i]<.5:return i
    j=int(np.searchsorted(t,t[i]+max(30,1.3*d[i])));return min(j,len(w)-1)
bearing=lambda q,z:math.atan2(ways.wrap(z[0]-q[0])*math.cos(math.radians(q[1])),z[1]-q[1])
def sharpest(Q,far):
    b=sorted(bearing(Q,z) for z in far);return min((math.degrees((v-u)%(2*math.pi)) for u,v in zip(b,b[1:]+b[:1])),default=360) if len(b)>1 else 360

def spot(name,crossroads,only=False):
    """where the town and the crossroads come together"""
    if name in SPOT:return SPOT[name]
    T,inside,legs=zone(name,crossroads);
    if stays(name):return at(name)
    kind=to_lake if 'lake' in P[name]['l'][1] else to_river
    pts=[at(name)];
    lines=[chain(a,b,MARK) for a in {T,*crossroads} for b in NB[a] if b in inside]+[w[:int(np.searchsorted(run(w),25))+1] for w in legs if w[0]!=T]
    for w in lines:pts+=[tuple(z) for z in np.array(c.dense(w,4.)[0]).tolist()]+[tuple(z) for z in w]
    beside=[q for k in crossroads for q in bank(k)];pts+=beside
    if only==1:pts=beside
    if only==2:pts=list(crossroads)
    others=np.array([at(n) for n in P if n!=name]);best=None
    for q in pts:
        dry=G.ground([(q[0]+dx,q[1]+dy) for dx in(-.03,0,.03) for dy in(-.03,0,.03)])
        if np.isin(dry,c.WATER).any() and q!=at(name) and not only:continue
        far=[w[max(anchor(w,q),1)] for w in legs];w_=min(kind(q),to_river(q)+(1 if kind is to_lake else 0),to_lake(q)-5+(1 if kind is to_river else 0));cost=sum(c.km(q,z)-c.km(w[0],z) for w,z in zip(legs,far))
        cost+=4*max(0,w_-(9 if kind is to_lake else WATER))+.4*c.km(q,at(name))+2*max(0,35-sharpest(q,far))+2*max(0,ROOM-kmv(others,np.array(q)[None]).min())
        if best is None or cost<best[0]-.01:best=(cost,q,w_)
    if best is None:return None
    return (round(float(best[1][0]),2),round(float(best[1][1]),2)) if best[1]!=at(name) else best[1]

def join(name,crossroads,Q,force=False):
    """leads the roads of the town and of its crossroads to the spot Q"""
    T,inside,legs=zone(name,crossroads);new={};done=[]
    for w in sorted(legs,key=lambda w:c.km(Q,w[0])):
        i=anchor(w,Q)
        if c.km(Q,w[i])<.5:l=[Q,*w[i+1:]]
        else:
            side=c.xyz(np.array(sum(done,[]))) if done else None;l=L.way([list(q) for q in coarse(Q,w[i])],side) or coarse(Q,w[i]);l=[Q,*map(tuple,l[1:-1]),w[i],*w[i+1:]]
        new[w[0],w[1]]=l;done.append(c.dense(l,3.)[0].tolist())
    # two roads that leave the town side by side
    double=0
    for i,a in enumerate(done):
        for b in done[:i]:
            d=cKDTree(c.xyz(b[:80])).query(c.xyz(a[:60]))[0];n=int(np.argmax(d>7)) if (d>7).any() else len(d);double=max(double,n*3)
    if double>(FORK if stays(name) else FORK*.6) and not force:return double
    lost=[MARK[k] for k in inside if k in MARK]
    for r in cart:
        ks=[K(q) for q in r['p']];hit=[i for i,k in enumerate(ks) if k in inside]
        if not hit:continue
        i,j=hit[0],hit[-1];left=right=None
        if i>0:left=new[ks[i],ks[i-1]];n=len(chain(ks[i],ks[i-1]));r['p']=r['p'];head=[tuple(q) for q in r['p'][:max(0,i-n+1)]]+left[::-1]
        else:head=[Q]
        if j<len(ks)-1:right=new[ks[j],ks[j+1]];n=len(chain(ks[j],ks[j+1]));tail=right[1:]+[tuple(q) for q in r['p'][j+n:]]
        else:tail=[]
        r['p']=[list(q) for q in head+tail];S,N=[],[]
        if not any(k in inside for k in r['stop']):   # the road only passed the crossroad
            u=next((m for m,k in enumerate(r['stop']) if ks.index(k)>i),len(r['stop'])-1);r['stop'].insert(u,T);r['name'].insert(u,name)
        for k,n in zip(r['stop'],r['name']):
            if k in inside:k,n=K(Q),name
            if S and S[-1]==k:
                if N[-1]=='the crossroad':N[-1]=n
                continue
            S.append(k);N.append(n)
        r['stop'],r['name'],r['new']=S,N,True
    P[name]['x'],P[name]['y']=Q;network();return lost

def crossings():
    """each crossroad with the towns that a road leads to, and how far they are"""
    out={}
    for k in NB:
        if len(NB[k])<3 or k in TOWN:continue
        for b in NB[k]:
            w=chain(k,b,MARK);d=length(w)
            if w[-1] in TOWN and d<=(NEAR if len(NB[k])<4 else FOUR):
                n=PL[TOWN[w[-1]]]['n'];out.setdefault(k,{});out[k][n]=min(d,out[k].get(n,1e9))
    # a crossroad behind another crossroad of the same town
    for k in [k for k in NB if len(NB[k])>2 and k not in TOWN and k not in out]:
        for b in NB[k]:
            w=chain(k,b,MARK)
            if w[-1] in out:
                for n,d in out[w[-1]].items():
                    if d+length(w)<=ALSO:out.setdefault(k,{})[n]=d+length(w)
    return out

def main():
    network()
    for r in cart:r['stop'],r['name'],r['new']=stops(r),[r['a'],*r['v'],r['b']],False
    old={n:at(n) for n in P};log=[];lost=[]
    def near(name,far):    # the crossroads of a chosen spot: all that lie between the town and the spot, or near the spot
        Q,T=SPOT[name],at(name);return [k for k in NB if len(NB[k])>2 and k not in TOWN and c.km(k,Q)<far and c.km(k,T)<c.km(T,Q)+10]
    for name,far in(('Vallun',0),('Rocaud',95),('Toarte',15),('Coror',40),('Catrovie',300)):
        xs=near(name,far);lost+=join(name,xs,SPOT[name],True);log.append((name,0,round(c.km(old[name],SPOT[name])),SPOT[name],len(xs),''))
    chosen=set(SPOT)
    for turn in range(2):
        want=crossings();mine=defaultdict(list)
        for k,near_ in want.items():
            if any(n in SPOT for n in near_):near_={n:d for n,d in near_.items() if n not in SPOT}
            if near_:n=min(near_,key=lambda n:near_[n]+(15 if stays(n) else 0));mine[n].append((near_[n],k))
        for n,l in sorted(mine.items(),key=lambda z:min(z[1])):
            if n in chosen:continue
            l.sort();xs=[k for d,k in l if (d<=ALSO or k==l[0][1]) and k in NB and len(NB[k])>2]
            if not xs:continue
            if not stays(n) and l[0][0]>ALSO and len(NB[find(n)])>2:log.append((n,round(l[0][0]),0,l[0][1],'is a crossroad itself'));chosen.add(n);continue
            for part,only in([(xs,0),(xs[:1],0)] if len(xs)>1 else [(xs,0)])+([] if stays(n) else [(xs[:1],1),(xs[:1],2)]):
                q=spot(n,part,only)
                if q is None:continue
                say=join(n,part,q,bool(only) or l[0][0]<=HERE)
                if not isinstance(say,(int,float)):break
            else:
                if turn:log.append((n,round(l[0][0]),0,l[0][1],'stays',say))
                continue
            chosen.add(n);lost+=say;log.append((n,round(l[0][0]),round(c.km(old[n],q)),q,len(part),'?bX'[only] if only else ''))
    # a crossroad that is left close to a town
    left=crossings()
    for n,l in sorted(((n,sorted(k for k,z in left.items() if z.get(n,99)<=ALSO)) for n in P),key=str):
        for k in l:
            if k in NB and len(NB[k])>2 and find(n):
                say=join(n,[k],at(n),c.km(k,at(n))<=HERE);log.append((n,'left',round(c.km(k,at(n))),'stays' if isinstance(say,(int,float)) else 'goes in'))
    return old,log,lost
EDGE='Taglab'                             # the new knight town where the road in the north leaves the crevices, in the place of an outpost
KNIGHTS={'Toarte':('Luctarond','It stands beside a lake at the west edge of the crevices, where Pashon Shon and Sarshon become one road.'),
         'Coror':('Severast','It stands at the west edge of the crevices, where the roads from Trepass and Cambarca come out.'),
         'Mufoce':('Nagarast','It stands on a river at the west edge of the crevices, where the south arm of Salcassen comes out.'),
         EDGE:('Ambrast','It stands at the west edge of the crevices. The road that Rancasson and Nova Shon share parts here, to Seccaca and to Benarve.'),
         'Dendiqui':('Tessalorn',None),'Casmi':('Tessalorn',None)}
TEXT={'Rocaud':'It stands beside a river in the middle of the crevices, where the roads from Falsariva and Dobeve meet.',
      'Catrovie':'Three roads come out of the crevices here, at the west edge. Severast built a wall around it.',
      'Vallun':None}
# the part of each road that an order guards ends at the knight town
GUARDED={('Rancasson','Donselva','Luscet'):('Donselva',EDGE),('Nova Shon','Montrem','Benarve'):('Montrem',EDGE),('Secorshon','Torlamp','Benarve'):('Torlamp','Salpian'),
         ('Pashon Shon','Falsariva','Campouvre'):('Falsariva','Toarte'),('Sarshon','Dobeve','Campouvre'):('Dobeve','Toarte'),('Orshon','Vannot','Lacaten'):('Colsass','Lacaten'),
         ('Zengalz','Bandur','Casmi'):('Dendiqui','Casmi'),('Brascalon','Picendre','Zommar'):('Picendre','Zafred')}

def crossing(p,q):
    """the nearest point where the road p crosses a river near q"""
    a=np.array(p,float);best=(1e9,None);near=np.where(kmv(a,np.array(q)[None])<80)[0]
    if not len(near):return best
    g=L.seg[np.minimum(kmv(L.seg[:,:2],np.array(q)[None]),kmv(L.seg[:,2:4],np.array(q)[None]))<80]
    for i in near:
        if i+1==len(a):continue
        for x1,y1,x2,y2,_ in g:
            d1=a[i+1]-a[i];d2=np.array([x2-x1,y2-y1]);e=np.array([x1,y1])-a[i];det=d1[0]*d2[1]-d1[1]*d2[0]
            if det==0:continue
            t=(e[0]*d2[1]-e[1]*d2[0])/det;u=(e[0]*d1[1]-e[1]*d1[0])/det
            if 0<=t<=1 and 0<=u<=1:z=a[i]+t*d1;best=min(best,(c.km(z,q),tuple(z.tolist())))
    return best
def finish(old,log,write=True):
    global ROADS
    network();road=lambda n,a,b:next(r for r in cart if r['n']==n and r['a']==a and r['b']==b)
    # the new knight town, and the new road from it to Benarve
    r=road('Rancasson','Donselva','Luscet');nova=road('Nova Shon','Montrem','Benarve');spot_=(-74.6,21.3)
    i=int(np.argmin(kmv(np.array(r['p'],float),np.array(spot_)[None])));Q=tuple(r['p'][i]);k=K(Q);ks=[K(q) for q in nova['p']]
    PL.append(dict(n=EDGE,t='knight',k='',o='',x=Q[0],y=Q[1],h=0,l=['Guarding the road','','The knights guard the road. Caravans rest here.'],w=0));P[EDGE]=PL[-1]
    r['stop'].insert(r['name'].index('Seccaca'),k);r['name'].insert(r['name'].index('Seccaca'),EDGE);r['new']=True
    j=ks.index(k);B=at('Benarve');l=[Q,*map(tuple,(L.way([list(q) for q in coarse(Q,B)]) or coarse(Q,B))[1:-1]),B]
    nova['p']=[*nova['p'][:j],*map(list,l)];m=nova['name'].index('Seccaca');nova['name']=nova['name'][:m]+[EDGE,'Benarve'];nova['stop']=nova['stop'][:m]+[k,K(B)];nova['new']=True
    # the ways of other kinds follow their towns
    for r in other:
        for e,n in((0,r['a']),(-1,r['b'])):
            if n in old and c.km(old[n],at(n))>1 and c.km(r['p'][e],old[n])<15:
                p=[tuple(q) for q in (r['p'] if e else r['p'][::-1])];Q=at(n);i=anchor(p[::-1],Q);l=coarse(Q,p[::-1][i]);l=L.way([list(q) for q in l]) or l
                p=p[:len(p)-1-i]+[p[::-1][i]]+[tuple(q) for q in l[1:-1]][::-1]+[Q];r['p']=[list(q) for q in (p if e else p[::-1])]
                if r['v']:print('look at the stages of',r['a'],r['b'])
                r['s']=[float(round(length(r['p']),-1))];r['km']=r['s'][0];print('other way',r['k'],r['a'],r['b'],r['km'])
            elif n in old and c.km(old[n],at(n))>1:print('? other way',r['k'],r['a'],r['b'],n)
    # stops and lengths
    out=[]
    for r in ROADS:
        if r['k']!='r':out.append(r);continue
        if len(r['p'])<2 or len(r['stop'])<2:print('goes away',r['n'],r['a'],r['b'],r['km']);continue
        if r['new']:
            p=[[round(float(x),3),round(float(y),3)] for x,y in r['p']];p=[q for q,z in zip(p,[None]+p) if q!=z];t=run(p);ks=[tuple(q) for q in p];i=0;at_=[]
            for k in r['stop']:
                k=K(k);j=next((m for m in range(i,len(ks)) if ks[m]==k),None)
                if j is None:j=i+int(np.argmin(kmv(np.array(p[i:],float),np.array(k)[None])));d=c.km(p[j],k);d>12 and print('? stop',r['n'],r['name'],k,round(d))
                at_.append(j);i=j
            at_[0],at_[-1]=0,len(p)-1;s_=[float(max(10,round((t[v]-t[u])/10)*10)) for u,v in zip(at_,at_[1:])]
            r.update(a=r['name'][0],b=r['name'][-1],v=r['name'][1:-1],s=s_,km=float(sum(s_)),p=p)
        out.append(r)
    # the knight towns, and the parts that the orders guard
    for n,(o,where) in KNIGHTS.items():
        p=P[n];p.update(t='knight',o=o,i=f'09-the-knight-orders-and-the-roads/{o.lower()}-symbol.svg')
        if where:p['k']='Town of '+o;p['l']=['Guarding the road',where,'The knights guard the road. Caravans rest here.']
        else:p['k']=('Town of '+o+p['k'][4:])
        p.pop('z',None)
    for n,l in TEXT.items():
        if l:P[n]['l'][1]=l
    done=[];cut=set()
    for r in out:
        g=GUARDED.get((r['n'],r['a'],r['b'])) if r['k']=='r' else None
        if not g:done.append(r);continue
        cut.add((r['n'],r['a'],r['b']));names=[r['a'],*r['v'],r['b']];u,v=sorted(names.index(n) for n in g);spots=[0]
        for n in names[1:-1]:spots.append(min(range(spots[-1],len(r['p'])),key=lambda i:c.km(r['p'][i],at(n))) if n in P else spots[-1])
        spots.append(len(r['p'])-1)
        for a,b in((0,u),(u,v),(v,len(names)-1)):
            if a==b:continue
            part={**r,'a':names[a],'b':names[b],'v':names[a+1:b],'s':r['s'][a:b],'p':r['p'][spots[a]:spots[b]+1],'o':r['o'] if (a,b)==(u,v) else ''};part['km']=float(sum(part['s']))
            if not part['o']:part.pop('d',None)
            done.append(part)
    assert cut==set(GUARDED),set(GUARDED)-cut
    for n,p in P.items():
        if n not in old or c.km(old[n],at(n))>.5:
            p['h']=int(round(float(G.height(np.array([at(n)]))[0])))
            if p['t']=='town':
                shore,river=to_lake(at(n)),to_river(at(n));now='lake' in p['l'][1];want=shore<=16 and (now or river>6)
                if want!=now:print('water changes',n,'lake' if want else 'river',round(shore),round(river));p['l']=(['Fishing and farming','It stands on the shore of a lake, with fish and water.','People fish, farm and trade.'] if want else ['Farming and trade','It stands on a river, with water for people and fields.','People farm and trade.'])
                if min(shore-10,river-6)>4:print('far from water',n,at(n),'lake',round(shore),'river',round(river))
    # outposts and bridges stay on their roads
    lines=[r['p'] for r in done if r['k']=='r'];every=cKDTree(c.xyz(np.concatenate([c.dense(p,2.)[0] for p in lines])));flat=np.concatenate([c.dense(p,2.)[0] for p in lines]);drop=[]
    for i,v in enumerate(VIL):
        q=(v[0]/20,v[1]/20)
        if v[2]==18 or (v[2]==11 and c.km(q,at(EDGE))<10):drop.append(i);continue
        if v[2] not in(11,12):continue
        d,j=every.query(c.xyz([q])[0]);d=c.arc(d)
        z=tuple(flat[j].tolist()) if v[2]==11 else min(crossing(p,q) for p in lines)[1]
        if v[2]==11 and any(c.km(z,at(n))<25 for n in P if P[n]['t'] in('knight','post')):print('outpost beside a knight town goes away',q);drop.append(i);continue
        if (d>4 if v[2]==11 else c.km(q,z or q)>4):print('mark',v[2],q,'->',z,round(c.km(q,z)));VIL[i]=[round(z[0]*20),round(z[1]*20),v[2]]
    for i in drop[::-1]:VIL.pop(i)
    for r in done:
        for k in('stop','name','new'):r.pop(k,None)
    text=data
    if write:
        for name,v in(('PLACES',PL),('ROADS',done),('VILLAGES',VIL)):
            text,k=re.subn('const %s=.*?;\n'%name,lambda m:'const %s='%name+json.dumps(v,ensure_ascii=False,separators=(',',':'))+';\n',text,count=1,flags=re.S);assert k==1
        open(write if isinstance(write,str) else '../page/data.js','w').write(text)
    return done
if __name__=='__main__':
    old,log,lost=main()
    for x in log:print(*x)
    finish(old,log)
