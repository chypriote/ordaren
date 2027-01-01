# Version 56: 19 towns move to better water and nearer to metal, and towns and roads leave the lakes and rivers. Run it once in globe/build, on the
# files of version 55: python3 v56.py
# Nico (2027-01-01) accepted each place. A road keeps its line until it comes near the town, and then takes the shortest good way to the new place.
import json,sys
from collections import Counter,defaultdict
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,heights,land,ways
from v44 import pieces
from v53 import WALKERS,off_roads

MOVES=dict(Ovarim=(31.68,-22.57),Piassut=(37.9,-21.44),Calamut=(39.11,-25.14),Tomar=(-45.34,20.76),Bianon=(-151.04,21.15),Pasul=(-117.64,-16.06),Rivata=(-133.46,12.97),Permol=(-132.14,19.06),
           Noprimo=(21.43,6.17),Coaverto=(-142.01,27.61),Pioppoma=(173.46,-12.92),Largaol=(-38.56,9.02),Voupro=(-127.22,20.97),Melato=(168.41,9.2),Reclis=(163.63,-12.64),Tortabar=(24.78,10.16),
           Veciol=(159.24,33.2),Faulti=(-145.25,25.2))
DRY,BANK=2.5,1      # km from a town to a lake, and from a town or a road to the edge of a river
VIA=[(-157.3,-3.3),(-157.8,-3.45)]      # east of Basboca the way around the bay needs a direction, because the land behind the bay is narrow
CUT=250         # km of the old line, from the town, that a new line can replace
STOPS=(0,11,12,13,17,18)        # an inn, a bridge and a watch house stay on their road
K=lambda q:(round(float(q[0]),3),round(float(q[1]),3))
run=lambda p:np.r_[0,np.cumsum(ways.kmv(np.array(p[:-1],float),np.array(p[1:],float)))]


class Wet:
    """the lakes as the page draws them, and the rivers with their width"""
    def __init__(self,G):
        self.lake=ways.drawn_water(G);self.k=360/self.lake.shape[1];y,x=np.where(self.lake&~(np.roll(self.lake,1,0)&np.roll(self.lake,-1,0)&np.roll(self.lake,1,1)&np.roll(self.lake,-1,1)))
        self.edge=cKDTree(c.xyz(np.stack([(x+.5)*self.k-180,90-(y+.5)*self.k],1)));P,w=[],[]
        for q,v in heights.rivers():
            d,t=c.dense(q,.5);P.append(d);w.append(np.interp(t,np.r_[0,np.cumsum(ways.kmv(q[:-1],q[1:]))]/max(1e-9,ways.length(q))*t[-1],v)*20000/16384)
        self.mid,self.half=np.concatenate(P),np.concatenate(w)/2;self.river=cKDTree(c.xyz(self.mid))
        self.along=np.concatenate([np.gradient(np.asarray(q,float),axis=0) for q in P])
    def inside(self,q):
        q=np.asarray(q,float).reshape(-1,2);return self.lake[((90-q[:,1])/self.k).astype(int),(((q[:,0]+180)%360)/self.k).astype(int)%self.lake.shape[1]]
    def dry(self,q):
        u=c.xyz(q);d,i=self.river.query(u);return ~self.inside(q)&(self.edge.query(u)[0]>=DRY)&(d>=self.half[i]+BANK)
    def bank(self,q):
        """the nearest spot for a town that is in no water"""
        g=np.arange(-30,31)*.01;z=np.stack(np.meshgrid(q[0]+g,q[1]+g),-1).reshape(-1,2);z=z[self.dry(z)];return tuple(np.round(z[ways.kmv(z,np.array(q,float)[None]).argmin()],2).tolist())


def near(p,q):
    d=ways.kmv(np.array(p,float),np.array(q,float)[None]);return int(d.argmin()),float(d.min())


def leave(G,L,wet,ROADS,V,before):
    """takes the roads out of the lakes and rivers. Gives the villages, with each inn of a moved line on the new line"""
    G.roads=ROADS;sunk=lambda v:wet.inside([(v[0]/20,v[1]/20)])[0];part,fixed,_=pieces(G,[v for v in V if not sunk(v)]);new,count={},Counter()
    for k,w in part.items():
        if (w[0],w[1])>(w[-1],w[-2]):continue
        line=[list(q) for q in w];ends=c.xyz([w[0],w[-1]])
        if G.ground([w[len(w)//2]])[0]==c.LAND['crevices'] or 'the lake' in str(k):continue
        for _ in range(6):        # one lake after the other
            q,t=c.dense(line,1.);at=np.where(wet.inside(q)&~np.isin(G.ground(q),[c.LAND[n] for n in ('mud flats','crevices','lava','ice')]))[0]
            if len(at)<2:break
            a=at[0];b=a
            while b+1<len(q) and (b+1 in at or t[min(len(t)-1,b+1)]-t[b]<1.5 and (at>b).any() and at[at>b][0]-b<12):b+=1
            for room,reach,via in ((30,ways.REACH,False),(80,80,False),(60,ways.REACH,True)):
                i=int(np.searchsorted(t,t[a]-room));j=int(min(len(q)-1,np.searchsorted(t,t[b]+room)));turn=sorted(VIA,key=lambda v:c.km(v,q[i])) if via and c.km(VIA[0],q[a])<60 else []
                l=L.way([list(map(float,x)) for x in ([q[i],*turn,q[j]] if turn else q[i:j+1])],reach=reach)
                if l is not None and wet.inside(c.dense(l,1.)[0]).sum()<.4*(b-a+1):break
            else:count['over a lake stays',]+=1;print('stays over a lake',np.round(q[(a+b)//2],2),round(t[b]-t[a]),'km');break
            if ways.length(l)>3*(t[j]-t[i]):print('too long around',np.round(q[(a+b)//2],2));break
            line=[list(map(float,x)) for x in ways.thin(q[:i+1],.3)][:-1]*(i>0)+l+[list(map(float,x)) for x in ways.thin(q[j:],.3)][1:]*(j<len(q)-1);count['around a lake']+=1;print('around the lake at',np.round(q[(a+b)//2],2),round(t[j]-t[i]),'->',round(ways.length(l)))
        q,t=c.dense(line,.7);q=np.array(q,float);d,i=wet.river.query(c.xyz(q));side=wet.along[i,0]*(q[:,1]-wet.mid[i,1])-wet.along[i,1]*ways.wrap(q[:,0]-wet.mid[i,0]);inn=d<wet.half[i]+.3;a=0;out=q.copy();hit=False
        while a<len(q):
            if not inn[a]:a+=1;continue
            b=a
            while b+1<len(q) and inn[b+1]:b+=1
            if t[b]-t[a]>wet.half[i[a:b+1]].max()*2+3.5:
                s=1 if side[a:b+1].sum()>=0 else -1
                for m in range(max(1,a),min(len(q)-1,b+1)):
                    f=np.cos(np.radians(q[m,1]));v=wet.along[i[m]]*[f,1];v/=np.hypot(*v)+1e-12;out[m]=wet.mid[i[m]]+s*np.array([-v[1]/f,v[0]])*(wet.half[i[m]]+BANK)/c.DEG
                hit=True;count['beside a river']+=1
            a=b+1
        if hit:out=np.stack([gaussian_filter1d(np.unwrap(out[:,e],period=360),1.5,mode='nearest') for e in (0,1)],1);out[0],out[-1]=q[0],q[-1];out[:,0]=ways.wrap(out[:,0]);line=[list(map(float,x)) for x in np.round(ways.thin(out,.3),2)];line[0],line[-1]=list(w[0]),list(w[-1])
        if line!=[list(x) for x in w]:new[k]=line;new[w[-1],w[-2]]=line[::-1]
    print(dict(count))
    for r in ROADS:
        if r['k']!='r':continue
        p=r['p'];names=[r['a'],*(r['v'] or []),r['b']];t=run(p);left=np.cumsum(r['s'][::-1])[::-1];stop=[]
        for n,s in zip(names,[*left,0]):
            i,d=near(p,G.at(n)) if n in G.places else (0,99);stop.append(i if d<15 else int(np.argmin(abs(t-(t[-1]-s)))))
        stop[0],stop[-1]=(0 if left[0]>t[-1]-60 else stop[0]),len(p)-1;out=[];i=0;gain=np.zeros(len(r['s']))
        while i<len(p)-1:
            j=i+1
            while K(p[j])==K(p[i]) and j<len(p)-1:j+=1
            e=(K(p[i]),K(p[j]));w=part.get(e);n=new.get(e)
            if w is None or n is None or i+len(w)>len(p):out.append(p[i]);i+=1;continue
            m=min(len(gain)-1,max(0,int(np.searchsorted(stop,i,'right'))-1));gain[m]+=ways.length(n)-ways.length(w);out+=[list(q) for q in n[:-1]];i+=len(w)-1
        out.append(p[-1]);r['p']=out
        if abs(gain).sum()>1:r['s']=[float(max(10,round((s+g)/10)*10)) for s,g in zip(r['s'],gain)];r['km']=float(sum(r['s']))
    old=cKDTree(before);X=np.concatenate([c.dense(r['p'],1.)[0] for r in ROADS if r['k']=='r']);tree=cKDTree(c.xyz(X));out=[]
    for v in V:
        u=c.xyz([(v[0]/20,v[1]/20)])[0]
        if v[2] in STOPS and old.query(u)[0]<4 and tree.query(u)[0]>3:q=X[tree.query(u)[1]];print('inn or watch',v,np.round(q,2));v=[round(float(q[0])*20),round(float(q[1])*20),v[2]]
        out.append(v)
    return out


def main():
    PL,ROADS=land.read('places'),land.read('roads');was={p['n']:(p['x'],p['y']) for p in PL if p['n'] in MOVES}
    G=c.Globe();wet=Wet(G);MOVES.update({n:wet.bank(q) for n,q in MOVES.items() if not wet.dry([q])[0]})
    # every other town that stands in a lake or a river goes to the bank. Towns on the mud of the Mere and on its islands stay
    SMALL={}
    for p in PL:
        q=(p['x'],p['y'])
        if p['n'] in MOVES or p['t'] not in c.TOWNS or p['t']=='stilt':continue
        u=c.xyz([q]);d,i=wet.river.query(u[0])
        if not wet.inside([q])[0] and d>=wet.half[i]+.3:continue
        if abs(q[1])>60 or G.ground([q])[0]==c.LAND['mud flats']:continue
        to=wet.bank(q);far=c.km(q,to)
        if far>4:MOVES[p['n']]=to;was[p['n']]=q
        else:SMALL[p['n']]=(q,to)
        print(p['n'],'leaves the water',q,to,round(far,1))
    for p in PL:
        if p['n'] in MOVES:p['x'],p['y']=MOVES[p['n']]
        if p['n'] in SMALL:p['x'],p['y']=SMALL[p['n']][1]
    # a short step of a town takes the ends of its roads along
    step={}
    for n,(q,to) in SMALL.items():
        for r in ROADS:
            i,d=near(r['p'],q)
            if d<2:step[K(r['p'][i])]=list(to)
    before=c.xyz(np.concatenate([c.dense(r['p'],1.)[0] for r in ROADS if r['k'] in 'rw']))
    for r in ROADS:r['p']=[step.get(K(q),q) for q in r['p']]
    land.write('places',PL);land.write('roads',ROADS);G=c.Globe();L=ways.Land(G)
    for p in PL:
        if p['n'] in MOVES or p['n'] in SMALL:p['h']=round(float(G.height(np.array([(p['x'],p['y'])]))[0]))
    land.write('places',PL)
    marks=c.xyz([q for q,k in zip(G.villages,G.kinds) if k in STOPS]);used=Counter(k for r in ROADS for k in {K(q) for q in r['p']})
    towns=[n for n in G.places if n not in MOVES];T=c.xyz([G.at(n) for n in towns])

    def arm(p,to,mine,laid):
        """the line p starts at the old town. It gets a new start at the point to"""
        t=run(p);u=c.xyz(p);stop=1
        while stop<len(p)-1:
            if t[stop]>CUT or used[K(p[stop])]>mine[K(p[stop])] or np.linalg.norm(marks-u[stop],axis=1).min()<8 or np.linalg.norm(T-u[stop],axis=1).min()<12:break
            stop+=1
        best=None
        for i in sorted({int(i) for i in np.linspace(1,stop,min(8,stop))}):
            if t[i]<25 and i<stop:continue
            w=[to,tuple(p[i])] if c.km(to,p[i])<12 else L.road(to,tuple(p[i]),np.concatenate(laid) if laid else None)
            far=ways.length(w)+t[-1]-t[i]
            if best is None or far<best[0]:best=(far,i,w)
        _,i,w=best;laid.append(c.xyz(c.dense(w,5.)[0]))
        return [list(map(float,q)) for q in w]+[list(q) for q in p[i+1:]]

    for name,to in MOVES.items():
        laid=[];roads=[r for r in ROADS if r['k']=='r' and near(r['p'],was[name])[1]<5 and name in (r['a'],r['b'],*r['v'])]
        mine=Counter(k for r in roads for k in {K(q) for q in r['p']})
        for r in roads:
            stops=[r['a'],*r['v'],r['b']];n=stops.index(name);p=r['p'];j,_=near(p,was[name]);back=p[:j+1][::-1];on=p[j:]
            left=arm(back,to,mine,laid) if len(back)>1 else None;right=arm(on,to,mine,laid) if len(on)>1 else None
            old=run(p)
            if left:r['s'][n-1]=float(max(10,round((r['s'][n-1]+run(left)[-1]-old[j])/10)*10))
            if right:r['s'][n]=float(max(10,round((r['s'][n]+run(right)[-1]-(old[-1]-old[j]))/10)*10))
            r['p']=(left[::-1] if left else [])+((right[1:] if left else right) if right else []);r['km']=float(sum(r['s']))
            print(name,r['n'],r['a'],r['b'],r['km'],[round(x) for x in (old[-1],run(r['p'])[-1])],flush=True)
    # a new line that meets an older road to the same town goes on along it
    for r in ROADS:
        if r['k']!='r' or not {r['a'],r['b']}&set(MOVES) or r['v']:continue
        for o in ROADS:
            same=({r['a'],r['b']}&{o['a'],o['b']})-set(MOVES)-{'the crossroad'}
            if o is r or o['k']!='r' or o['v'] or not same:continue
            end=same.pop();p=r['p'] if r['b']==end else r['p'][::-1];q=o['p'] if o['b']==end else o['p'][::-1];at={K(x):i for i,x in enumerate(q)}
            i=next((i for i,x in enumerate(p[1:-1],1) if K(x) in at and K(p[i+1])!=K(q[at[K(x)]+1])),None)
            if i is None:continue
            new=p[:i]+[list(x) for x in q[at[K(p[i])]:]];print('joins',r['a'],r['b'],o['a'],o['b'],round(run(p)[-1]),round(run(new)[-1]))
            r['p']=new if r['b']==end else new[::-1];r['km']=r['s'][0]=float(round(run(new)[-1]/10)*10)
    # the path around Mirova starts at Ovarim, and the boats of Piassut go down to the mouth of the river
    shore=next(r for r in ROADS if r['k']=='p' and r['a']=='Ovarim');p=shore['p'][:-1];i,_=near(p,MOVES['Ovarim']);p=p[i+1:]+p[:i]
    j,_=near(p,MOVES['Piassut']);p[j]=list(MOVES['Piassut']);p=[list(MOVES['Ovarim']),*p,list(MOVES['Ovarim'])];t=run(p);at=[0,near(p,MOVES['Piassut'])[0],near(p,G.at('Modorumi'))[0],len(p)-1]
    shore.update(p=p,s=[float(round((t[b]-t[a])/10)*10) for a,b in zip(at,at[1:])]);shore['km']=float(sum(shore['s']))
    boat=next(r for r in ROADS if r['k']=='b' and r['b']=='Piassut');boat['p'].append(list(MOVES['Piassut']))
    V=leave(G,L,wet,ROADS,land.read('villages'),before)
    land.write('roads',ROADS)

    # a village that the new line of a road touches moves away from it, to the nearest ground that feeds it
    old=cKDTree(before);carts=[c.dense(r['p'],1.)[0] for r in ROADS if r['k'] in 'rw'];X=c.xyz(np.concatenate(carts));tree=cKDTree(X);cities=cKDTree(c.xyz([G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS]))
    moved={}
    for n,v in enumerate(V):
        u=c.xyz([(v[0]/20,v[1]/20)])[0]
        sunk=wet.inside([(v[0]/20,v[1]/20)])[0] and abs(v[1])<1200 and G.ground([(v[0]/20,v[1]/20)])[0]!=c.LAND['mud flats']
        if v[2] not in WALKERS or not sunk and (tree.query(u)[0]>=c.BESIDE or old.query(u)[0]<c.BESIDE):continue
        kinds,mud,_=c.FEEDS[v[2]];food=cKDTree(np.concatenate([G.cells([c.LAND[k] for k in kinds]),*([c.xyz(wet.mid)] if mud else [])]));rest=cKDTree(np.delete(c.xyz(np.array(V,float)[:,:2]/20),n,0))
        was_food=food.query(u)[0];grid=[(v[0]+a,v[1]+b) for a in range(-24,25) for b in range(-24,25)];q=np.array(grid,float)/20;w=c.xyz(q)
        ok=(tree.query(w)[0]>c.BESIDE+1)&(food.query(w)[0]<max(was_food+2,8))&(rest.query(w)[0]>8)&(cities.query(w)[0]>10)&~np.isin(G.ground(q),c.WATER)&~wet.inside(q)
        if not ok.any():print('no place for the village',v);continue
        i=min(np.where(ok)[0],key=lambda i:np.linalg.norm(w[i]-u));moved[tuple(v[:2])]=grid[i];print('village',q[i],'km',round(float(np.linalg.norm(w[i]-u))));V[n]=[*grid[i],v[2]]
    land.write('villages',V)

    # a footpath that ended at an old town, on an old part of a road or at a village that moved goes, and its village gets a new one
    spots=[G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS];homes=cKDTree(c.xyz(np.array(V,float)[:,:2]/20));paths=land.read('paths');P=G.paths
    # a path goes along when its village or its road only makes a short step
    def follow(q):
        u=c.xyz([q])[0];k=(round(q[0]*20),round(q[1]*20));v=moved.get(k)
        if v and c.km(q,(v[0]/20,v[1]/20))<9:return (v[0]/20,v[1]/20)
        d,i=tree.query(u)
        return tuple(C[i]) if old.query(u)[0]<c.JOINED and c.JOINED<=d<7 and homes.query(u)[0]>=1 else None
    C=np.concatenate(carts)
    for i,p in enumerate(P):
        a,b=follow(p[0]),follow(p[-1])
        if a is None and b is None:continue
        p=P[i]=([a] if a else [])+(p if not a or a and not moved.get((round(p[0][0]*20),round(p[0][1]*20))) else p[1:]);p=P[i]=(p[:-1] if b and moved.get((round(p[-1][0]*20),round(p[-1][1]*20))) else p)+([b] if b else [])
        if len(p)>1:q=np.round(np.array(p)*100).astype(int);d=np.diff(q,axis=0);d=d[(d!=0).any(1)];paths[i]=q[:1].ravel().tolist()+d.ravel().tolist()
    left=cKDTree(c.xyz([(a/20,b/20) for a,b in moved]));towns_=cKDTree(c.xyz([*spots,*[q for q,k in zip(G.villages,G.kinds) if k==0]]));lost=cKDTree(c.xyz(list(was.values())))
    def broken(q):
        u=c.xyz([q])[0];return left.query(u)[0]<1 or (old.query(u)[0]<5 or lost.query(u)[0]<5) and tree.query(u)[0]>=max(c.JOINED,old.query(u)[0]+.5) and towns_.query(u)[0]>=5 and homes.query(u)[0]>=1
    keep=[i for i,p in enumerate(P) if not broken(p[0]) and not broken(p[-1])];gone=cKDTree(c.xyz([q for i in set(range(len(P)))-set(keep) for q in (P[i][0],P[i][-1])]));lines=cKDTree(np.concatenate([c.xyz(c.dense(P[i],1.)[0]) for i in set(range(len(P)))-set(keep)]));print('paths gone',len(P)-len(keep))
    paths=[paths[i] for i in keep];P=[P[i] for i in keep];U=[c.xyz(c.dense(p,1.)[0]) for p in P];home=cKDTree(np.concatenate(U))
    near_=[i for i,u in enumerate(U) if np.linalg.norm(u[0]-gone.data[gone.query(u[0])[1]])<200];linked=set(range(len(P)))-set(near_)
    touch=defaultdict(set)
    def add(i):
        """the paths that the path i meets"""
        owner=np.repeat(np.array(near_),[len(U[k]) for k in near_]);every=cKDTree(np.concatenate([U[k] for k in near_]))
        for k in near_ if i is None else [i]:
            for j in {owner[x] for e in U[k][[0,-1]] for x in every.query_ball_point(e,c.JOINED)}:touch[k].add(j);touch[j].add(k)
    add(None)
    for i in near_:
        if min(min(t.query(U[i][[0,-1]])[0]) for t in (tree,towns_))<c.JOINED:linked.add(i)
    def spread():
        todo=list(linked&set(near_))
        while todo:
            for k in touch[todo.pop()]-linked:linked.add(k);todo.append(k)
    spread()
    G.villages=np.array(V,float)[:,:2]/20
    hit=[tuple(map(float,q)) for q,k in zip(G.villages,G.kinds) if k in WALKERS and (gone.query(c.xyz([q])[0])[0]<2 or (round(q[0]*20),round(q[1]*20)) in moved.values())]
    def alone(v):
        u=c.xyz([v])[0];mine=[i for i in near_ if cKDTree(U[i]).query(u)[0]<2];return not any(i in linked for i in mine) and (mine or home.query(u)[0]>2)
    to=ways.Points([G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS+('temple','monastery','post')]);inns=ways.Points([q for q,k in zip(G.villages,G.kinds) if k==0])
    roads=ways.Points([q for l in carts for q in l[::3]]);net=ways.Points([q for i in sorted(linked) for q in c.dense(P[i],2.)[0]])
    paths_,stale=list(paths),set()
    # the villages of a chain of paths that met a path that is gone: the one nearest to a town gets a new path, which serves them all
    chain={i for i in near_ if i not in linked and lines.query(U[i])[0].min()<2*c.JOINED};todo=list(chain)
    while todo:
        for k in touch[todo.pop()]-linked-chain:chain.add(k);todo.append(k)
    ends=cKDTree(np.concatenate([U[i][[0,-1]] for i in chain])) if chain else gone
    hit+=[q for q,k in zip(map(lambda q:tuple(map(float,q)),G.villages),G.kinds) if k in WALKERS and q not in hit and chain and ends.query(c.xyz([q])[0])[0]<1];print('chains',len(chain))
    for v in sorted(hit,key=lambda v:cities.query(c.xyz([v])[0])[0])*2:        # the second time for those that had no path to go to
        if not alone(v):continue
        stale|={i for i in range(len(paths_)) if np.linalg.norm(U[i][0]-c.xyz([v])[0])<1 and not touch[i]-{i}}      # its old path leads nowhere
        w=L.footpath(v,to,inns,net,ways.Points(),roads,X,cities);print('path of',v,w and round(ways.length(w)))
        if w is None:continue
        U.append(c.xyz(c.dense(w,1.)[0]));P.append(w);near_.append(len(U)-1);add(len(U)-1);linked.add(len(U)-1);was_=set(linked);spread()
        for i in linked-was_|{len(U)-1}:net.add(c.dense(P[i],2.)[0])
        for p in off_roads(w,tree):
            q=np.round(np.array(p)*100).astype(int);d=np.diff(q,axis=0);d=d[(d!=0).any(1)]
            if len(d):paths.append(q[:1].ravel().tolist()+d.ravel().tolist())
    land.write('paths',[p for i,p in enumerate(paths) if i not in stale])


if __name__=='__main__':main()
