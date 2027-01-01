# Version 55: eight towns move to better water and nearer to metal. Run it once in globe/build, on the files of version 54: python3 v55.py
# Nico (2027-01-01) accepted each place. A road keeps its line until it comes near the town, and then takes the shortest good way to the new place.
import json,sys
from collections import Counter,defaultdict
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,land,ways
from v53 import WALKERS,off_roads

MOVES=dict(Ovarim=(31.68,-22.57),Piassut=(37.9,-21.44),Calamut=(39.11,-25.14),Tomar=(-45.34,20.76),Bianon=(-151.04,21.15),Pasul=(-117.64,-16.06),Rivata=(-133.46,12.97),Permol=(-132.14,19.06))
CUT=250         # km of the old line, from the town, that a new line can replace
STOPS=(0,11,12,13,17,18)        # an inn, a bridge and a watch house stay on their road
K=lambda q:(round(float(q[0]),3),round(float(q[1]),3))
run=lambda p:np.r_[0,np.cumsum(ways.kmv(np.array(p[:-1],float),np.array(p[1:],float)))]


def near(p,q):
    d=ways.kmv(np.array(p,float),np.array(q,float)[None]);return int(d.argmin()),float(d.min())


def main():
    PL,ROADS=land.read('places'),land.read('roads');was={p['n']:(p['x'],p['y']) for p in PL if p['n'] in MOVES}
    for p in PL:
        if p['n'] in MOVES:p['x'],p['y']=MOVES[p['n']]
    land.write('places',PL);G=c.Globe();L=ways.Land(G)
    for p in PL:
        if p['n'] in MOVES:p['h']=round(float(G.height(np.array([MOVES[p['n']]]))[0]))
    land.write('places',PL)
    marks=c.xyz([q for q,k in zip(G.villages,G.kinds) if k in STOPS]);used=Counter(k for r in ROADS for k in {K(q) for q in r['p']})
    towns=[n for n in G.places if n not in MOVES];T=c.xyz([G.at(n) for n in towns])
    before=c.xyz(np.concatenate([c.dense(r['p'],1.)[0] for r in ROADS if r['k'] in 'rw']))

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
    land.write('roads',ROADS)

    # a village that the new line of a road touches moves away from it, to the nearest ground that feeds it
    old=cKDTree(before);carts=[c.dense(r['p'],1.)[0] for r in ROADS if r['k'] in 'rw'];X=c.xyz(np.concatenate(carts));tree=cKDTree(X);V=land.read('villages');cities=cKDTree(c.xyz([G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS]))
    moved={}
    for n,v in enumerate(V):
        u=c.xyz([(v[0]/20,v[1]/20)])[0]
        if v[2] not in WALKERS or tree.query(u)[0]>=c.BESIDE or old.query(u)[0]<c.BESIDE:continue
        food=cKDTree(G.cells([c.LAND[k] for k in c.FEEDS[v[2]][0]]));rest=cKDTree(np.delete(c.xyz(np.array(V,float)[:,:2]/20),n,0))
        was_food=food.query(u)[0];grid=[(v[0]+a,v[1]+b) for a in range(-24,25) for b in range(-24,25)];q=np.array(grid,float)/20;w=c.xyz(q)
        ok=(tree.query(w)[0]>c.BESIDE+1)&(food.query(w)[0]<max(was_food+2,8))&(rest.query(w)[0]>8)&(cities.query(w)[0]>10)&~np.isin(G.ground(q),c.WATER)
        if not ok.any():print('no place for the village',v);continue
        i=min(np.where(ok)[0],key=lambda i:np.linalg.norm(w[i]-u));moved[tuple(v[:2])]=grid[i];print('village',q[i],'km',round(float(np.linalg.norm(w[i]-u))));V[n]=[*grid[i],v[2]]
    land.write('villages',V)

    # a footpath that ended at an old town, on an old part of a road or at a village that moved goes, and its village gets a new one
    spots=[G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS];homes=cKDTree(c.xyz(np.array(V,float)[:,:2]/20));paths=land.read('paths');P=G.paths
    left=cKDTree(c.xyz([(a/20,b/20) for a,b in moved]));towns_=cKDTree(c.xyz([*spots,*[q for q,k in zip(G.villages,G.kinds) if k==0]]));lost=cKDTree(c.xyz(list(was.values())))
    def broken(q):
        u=c.xyz([q])[0];return left.query(u)[0]<1 or (old.query(u)[0]<5 or lost.query(u)[0]<5) and tree.query(u)[0]>=max(c.JOINED,old.query(u)[0]+.5) and towns_.query(u)[0]>=5 and homes.query(u)[0]>=1
    keep=[i for i,p in enumerate(P) if not broken(p[0]) and not broken(p[-1])];gone=cKDTree(c.xyz([q for i in set(range(len(P)))-set(keep) for q in (P[i][0],P[i][-1])]));print('paths gone',len(P)-len(keep))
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
    for v in sorted(hit,key=lambda v:cities.query(c.xyz([v])[0])[0]):
        if not alone(v):continue
        stale|={i for i in range(len(paths_)) if np.linalg.norm(U[i][0]-c.xyz([v])[0])<1}      # its old path leads nowhere
        w=L.footpath(v,to,inns,net,ways.Points(),roads,X,cities);print('path of',v,w and round(ways.length(w)))
        if w is None:continue
        U.append(c.xyz(c.dense(w,1.)[0]));P.append(w);near_.append(len(U)-1);add(len(U)-1);linked.add(len(U)-1);was_=set(linked);spread()
        for i in linked-was_|{len(U)-1}:net.add(c.dense(P[i],2.)[0])
        for p in off_roads(w,tree):
            q=np.round(np.array(p)*100).astype(int);d=np.diff(q,axis=0);d=d[(d!=0).any(1)]
            if len(d):paths.append(q[:1].ravel().tolist()+d.ravel().tolist())
    land.write('paths',[p for i,p in enumerate(paths) if i not in stale])


if __name__=='__main__':main()
