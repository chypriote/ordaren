# Version 54: a long footpath for the villages that version 53 left without one. Run it once in globe/build: python3 v54.py
# Nico (2026-12-29): a path of up to 90 km is reasonable. A village farther from everything lives on its own.
import json,re,sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,ways
from v53 import WALKERS,off_roads

LONG=120        # km: the farthest goal that the search looks for
MOST=90         # km: the longest such path


def main():
    file=Path('../page/data.js');data=file.read_text(encoding='utf-8')
    G=c.Globe('..');L=ways.Land(G)
    carts=[c.dense(r['p'],1.)[0] for r in G.roads if r['k'] in 'rw']
    X=c.xyz(np.concatenate(carts));tree=cKDTree(X)
    spots=[G.at(n) for n,p in G.places.items() if p['t'] in c.TOWNS+('temple','monastery','post')]
    spots+=[q for q,k in zip(G.villages,G.kinds) if k==0]+[q for line in carts for q in line[::3]]
    goals=ways.Points(spots)
    for p in G.paths:
        if not np.isin(G.kinds[np.linalg.norm(c.xyz(G.villages)-c.xyz([p[0]])[0],axis=1).argmin()],(9,10)):goals.add(c.dense(p,2.)[0])    # not to the Sorenai
    near=cKDTree(c.xyz(np.concatenate([c.dense(p,1.)[0] for p in G.paths]+[np.array(spots)])))
    left=[tuple(map(float,q)) for q,k in zip(G.villages,G.kinds) if k in WALKERS and near.query(c.xyz([q])[0])[0]>3]
    print('villages without a path',len(left))
    out=[]
    while left:        # the cheapest first, so that the next one can use its path
        best=None
        for v in left:
            there=goals.near(v,LONG)
            if not there:continue
            r=L.way([list(v),[v[0]+.02,v[1]]],others=X[np.linalg.norm(X-c.xyz([v])[0],axis=1)<LONG+10],reach=LONG+5,goals=there)
            if r and r[1]<ways.WALL and (best is None or r[1]<best[0]):best=(r[1],v,r[0])
        if best is None:break
        left.remove(best[1])
        if ways.length(best[2])>MOST:continue
        out.append(best[2]);goals.add(c.dense(best[2],2.)[0])
    cut=[p for w in out for p in off_roads(w,tree)]
    print('new paths',len(out),'still without',38-len(out),'longest',round(max(ways.length(p) for p in out)))
    flat=[]
    for p in cut:
        q=np.round(np.array(p)*100).astype(int);d=np.diff(q,axis=0);d=d[(d!=0).any(1)]
        if len(d):flat.append(q[:1].ravel().tolist()+d.ravel().tolist())
    text=json.dumps(json.loads(re.search(r'const PATHS=(.*?);\n',data,re.S)[1])+flat,separators=(',',':'))
    file.write_text(re.sub(r'const PATHS=.*?;\n',lambda _:'const PATHS='+text+';\n',data,count=1,flags=re.S),encoding='utf-8')


if __name__=='__main__':main()
