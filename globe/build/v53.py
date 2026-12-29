# Version 53: the footpaths come back, from each village to its town, its neighbours or the cart road. Run it once in
# globe/build: python3 v53.py. It takes about half an hour. The paths of the Sorenai stay as they are.
import json,re,sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,ways

WALKERS=(1,2,4,5,8,14,15,16)       # farm, shore, wood, hill, stilt and mining villages, melting places and the wood landing
ON,RUN,PIECE=2.5,6,2               # km from a cart road that is on it; a path is cut where it runs so far along a road; shorter pieces go


def off_roads(line,roads):
    """the parts of a path that are not along a cart road. Across a road, it stays one path"""
    q=c.dense(line,1.)[0];on=roads.query(c.xyz(q))[0]<ON;cut=np.zeros(len(q),bool);i=0
    while i<len(q):
        j=i
        while j<len(q) and on[j]==on[i]:j+=1
        if on[i] and j-i>=RUN:cut[i:j]=True
        i=j
    if not cut.any():return [line]
    out=[];i=0
    while i<len(q):
        j=i
        while j<len(q) and cut[j]==cut[i]:j+=1
        if not cut[i] and j-i>PIECE:
            part=q[max(0,i-1):j+1]
            out.append(ways.thin(np.array(part,float),.35).tolist())
        i=j
    return out


def main(box=None,write=True):
    file=Path('../page/data.js');data=file.read_text(encoding='utf-8')
    G=c.Globe('..');L=ways.Land(G)
    inside=lambda q:box is None or (box[0]<q[0]<box[2] and box[1]<q[1]<box[3])
    carts=[c.dense(r['p'],1.)[0] for r in G.roads if r['k'] in 'rw']
    X=c.xyz(np.concatenate(carts));tree=cKDTree(X)
    big=[G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS];cities=cKDTree(c.xyz(big))
    towns=ways.Points([G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS+('temple','monastery','post')])
    inns=ways.Points([q for q,k in zip(G.villages,G.kinds) if k==0])
    roads=ways.Points([q for line in carts for q in line[::3]])
    paths,townward,ends=ways.Points(),ways.Points(),ways.Points()
    V=[tuple(map(float,q)) for q,k in zip(G.villages,G.kinds) if k in WALKERS and inside(q)]
    V.sort(key=lambda v:cities.query(c.xyz([v])[0])[0])        # near a town first, then outward
    out=[];alone=0
    for n,v in enumerate(V):
        w=L.footpath(v,towns,inns,paths,townward,roads,X,cities)
        if w is None:alone+=1;continue
        out.append(w);new=c.dense(w,2.)[0];paths.add(new)
        if towns.near(w[-1],4) or townward.near(w[-1],4):townward.add(new)
        if n%500==0:print(n,'of',len(V),flush=True)
    cut=[p for w in out for p in off_roads(w,tree)]
    print('villages',len(V),'paths',len(out),'pieces',len(cut),'without a goal',alone,'river crossings',sum(L.crossings(p) for p in cut))
    if not write:return out,cut
    flat=[]
    for p in cut:
        q=np.round(np.array(p)*100).astype(int);d=np.diff(q,axis=0);d=d[(d!=0).any(1)]
        if len(d):flat.append(q[:1].ravel().tolist()+d.ravel().tolist())
    old=json.loads(re.search(r'const PATHS=(.*?);\n',data,re.S)[1])        # the Sorenai
    text=json.dumps(old+flat,separators=(',',':'))
    file.write_text(re.sub(r'const PATHS=.*?;\n',lambda _:'const PATHS='+text+';\n',data,count=1,flags=re.S),encoding='utf-8')


if __name__=='__main__':main()
