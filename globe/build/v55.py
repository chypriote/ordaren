# Version 55: mining villages near 12 towns. Run it once in globe/build: python3 v55.py
# Nico (2027-01-01): more mining places in the hills around the Mere, and other metals in the old shield and in the far range.
# A mining village stands where the ground is steep, because the rock shows its ore there, with water near, and not on a cart road. In the old shield
# no stream is on the map, so a village there can be as far from the water of the map as its town.
import sys
from pathlib import Path
import numpy as np
from scipy.ndimage import maximum_filter,minimum_filter
from scipy.spatial import cKDTree
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,land,ways
from v53 import off_roads

MINE=14
# how many villages each town gets, and how far away they can stand, in km. Steep land near a town carries more of them
TOWNS=dict(Zordofo=(3,55),Bracese=(2,70),Fiper=(3,50),Bonce=(2,50),Narmay=(1,90),Permol=(2,45),Rivata=(1,40),Bogrise=(2,55),Coaverto=(1,45),Reclis=(2,70),Mutripa=(1,45),Caudo=(2,40))
NEAR,STREAM,APART=12,12,13     # km: not in the town itself, the farthest river or lake, and the next village


def main():
    G=c.Globe();L=ways.Land(G);villages,paths=land.read('villages'),land.read('paths')
    y,x=np.mgrid[0:G.H,0:G.W];pt=np.stack([(x.ravel()+.5)*360/G.W-180,90-(y.ravel()+.5)*180/G.H],1)
    steep=(maximum_filter(G.h,3,mode='wrap')-minimum_filter(G.h,3,mode='wrap')).ravel().astype(float);ground=G.land.ravel()
    carts=[c.dense(r['p'],1.)[0] for r in G.roads if r['k'] in 'rw'];X=c.xyz(np.concatenate(carts));tree=cKDTree(X)
    towns=[G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS+('temple','monastery','post')];cities=cKDTree(c.xyz([G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS]))
    wet=cKDTree(G.water);water=lambda q:min(L.water.query(c.xyz([q])[0])[0],wet.query(c.xyz([q])[0])[0])
    homes=[tuple(q) for q in G.villages];new=[]
    for name,(many,far) in TOWNS.items():
        dry=max(STREAM,water(G.at(name))+10)
        d=np.linalg.norm(c.xyz(pt)-c.xyz([G.at(name)])[0],axis=1)
        ok=np.where((d>NEAR)&(d<far)&~np.isin(ground,c.WATER)&~np.isin(ground,c.BARE))[0]
        ok=[i for i in ok if tree.query(c.xyz([pt[i]])[0])[0]>c.BESIDE+1 and water(pt[i])<dry]
        for i in sorted(ok,key=lambda i:-steep[i]/(1+d[i]/far)):      # the steepest ground first, and near ground before far ground
            if many==0:break
            v=(round(pt[i][0]*20)/20,round(pt[i][1]*20)/20);u=c.xyz([v])[0]
            if np.linalg.norm(c.xyz(homes)-u,axis=1).min()<APART or cities.query(u)[0]<NEAR-1:continue
            homes.append(v);new.append((name,v));many-=1
            print(name,v,f'{d[i]:.0f} km, {G.h.ravel()[i]:.0f} m, {steep[i]:.0f} m steep')
        if many:print(name,'has no spot for',many)
    inns=ways.Points([q for q,k in zip(G.villages,G.kinds) if k==0]);roads=ways.Points([q for l in carts for q in l[::3]])
    old=ways.Points([q for p in G.paths for q in c.dense(p,2.)[0]]);to=ways.Points(towns)
    new.sort(key=lambda one:cities.query(c.xyz([one[1]])[0])[0])
    for name,v in new:
        w=L.footpath(v,to,inns,old,ways.Points(),roads,X,cities)
        if w is None:print(name,v,'has no path');continue
        old.add(c.dense(w,2.)[0])
        for p in off_roads(w,tree):
            q=np.round(np.array(p)*100).astype(int);d=np.diff(q,axis=0);d=d[(d!=0).any(1)]
            if len(d):paths.append(q[:1].ravel().tolist()+d.ravel().tolist())
    land.write('villages',villages+[[round(a*20),round(b*20),MINE] for _,(a,b) in new]);land.write('paths',paths)


if __name__=='__main__':main()
