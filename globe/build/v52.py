# Version 52: the villages and camps come back, for the new towns and roads. Run it once in globe/build: python3 v52.py
# Each place is chosen by the city score of check.py. Farm villages: as many as the towns need to buy their missing grain,
# and as many as stood before for the old cities and the caravans. Footpaths come later (Nico, 2026-12-29).
import json,re,sys
from multiprocessing import Pool
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,town_numbers as t

FARM,SHORE,WOOD,HILL,HUNTER,MINER,STILT=1,2,4,5,6,7,8
SPARE=dict(tranelle=45,varagne=34,neresol=30)   # tons of grain that one farm village can sell
CART=300                                        # km: a village sells grain to a town at most this far (10 days)
LORDS=('Timpoz','Vassarn','Valmor')                # lords of the Mere on dry ground or in the forest: the villages around their town
AROUND,LEAST=150,10                              # are theirs, on poorer ground too
ROAD=10                                         # km from a cart road: villages do not stand on it

G=c.Globe('..');L=c.Land(G);rs=np.random.default_rng(3)


def score(points):
    return [h['score_10'] for h in L.look(points)]


def noise(u,wide):
    """a smooth chance that changes over about this many km: some stretches were settled and others not"""
    q=rs.normal(0,1,(60000,3));q/=np.linalg.norm(q,axis=1)[:,None];v=rs.normal(0,1,len(q))
    d,i=cKDTree(q*c.R).query(u,12);w=np.exp(-(d/wide)**2)+1e-12;n=(v[i]*w).sum(1)/w.sum(1);return n/n.std()


def main():
    data=open('../page/data.js',encoding='utf-8').read()
    part=lambda n:json.loads(re.search(r'const %s=(.*?);\n'%n,data,re.S)[1])
    V,old=part('VILLAGES'),part('OLD_VILLAGES')
    was={k:sum(v[2]==k for v in old) for k in(FARM,SHORE,WOOD,HILL,HUNTER,MINER,STILT)}
    new,food,people,net=t.towns(G)

    names=list(G.places);town=[n for n in names if n in food];T=c.xyz([G.at(n) for n in town]);towns=cKDTree(T)
    ys,xs=np.where(~np.isin(G.land,[c.LAND[n] for n in('the Mere','Mirova','a lake','lava','volcanoes','ice','Dry Sea','sand desert','ash waste')]))
    P=np.stack([(xs+rs.random(len(xs)))*360/G.W-180,90-(ys+rs.random(len(ys)))*180/G.H],1)
    P=np.round(P*20)/20;X=c.xyz(P);ground=G.ground(P)
    cause=(np.asarray(c.Image.open('../page/height.png'))[...,2]&7)[ys,xs]     # why a piece of land is empty
    rivers=np.concatenate([c.xyz(c.dense(q,5.)[0]) for q in([((x+.5)*360/4096-180,90-(y+.5)*180/2048) for x,y in r[0]] for r in json.load(open('rivers.json')) if len(r[0])>1)])
    water=c.nearest(X,np.concatenate([rivers,G.water]))
    roads=c.nearest(X,np.concatenate([c.xyz(c.dense(r['p'],2.)[0]) for r in G.roads if r['k'] in 'rw']))
    danger=c.nearest(X,G.cells(c.DANGER+[c.LAND['ice']]))
    mere=c.nearest(X,G.cells([c.LAND['the Mere'],c.LAND['Mirova'],c.LAND['a lake']]))
    forest=c.nearest(X,G.cells([c.LAND['great forest'],c.LAND['burnt woodland']]))
    dm,mi=towns.query(X)
    on=lambda *n:np.isin(ground,[c.LAND[x] for x in n])
    soil=np.array([c.SOIL.get(n,0) for n in c.LAND]+[0]*9)[ground]
    off=~on('the Mere','Mirova','a lake','lava','volcanoes','ice','Dry Sea','sand desert','ash waste')&(roads>=ROAD)&(danger>=30)&(dm>=12)&(G.height(P)<2500)
    wet=water<=np.where(np.isin(ground,c.DRY),c.BROOK,c.STREAM)
    lives=off&wet&np.isin(cause,(0,2))&~on('mud flats','crevices')
    fed=(c.nearest(X,G.rivers)<=c.FOOD-1)|(c.nearest(X,G.cells([c.LAND['good soil']]))<=c.FOOD-1)     # river mud or good soil for the fields
    kinds={FARM:lives&(soil>=.5)&fed,
           SHORE:off&(mere<=10)&~on('mud flats','crevices','great forest'),
           STILT:on('mud flats')&(roads>=ROAD),
           WOOD:lives&(forest<=10)&~on('great forest'),
           HILL:lives&on('fold hills','high range'),
           HUNTER:off&(water<=c.BROOK)&on('open plain','steppe')&(dm>200)}
    ids=np.where(np.any(list(kinds.values()),0))[0]
    with Pool() as pool:
        s=np.full(len(P),0.);s[ids]=np.concatenate(pool.map(score,np.array_split(P[ids],200),chunksize=1))

    market=np.exp(-dm/250)                      # the farther from a town, the rarer
    chance=np.exp(s+.9*noise(X,110)+rs.normal(0,.25,len(X)))
    space=np.interp(s,[2,4,6],[52,30,17])*rs.uniform(.6,1.5,len(X))
    tree=cKDTree(X);free=np.ones(len(X),bool);near=np.ones(len(X));out=[]
    have=cKDTree(c.xyz([(v[0]/20,v[1]/20) for v in V]+[G.at(n) for n in names]))
    free[have.query(X,distance_upper_bound=10)[0]<10]=False

    def add(k,kind):
        out.append([int(round(P[k,0]*20)),int(round(P[k,1]*20)),kind]);free[tree.query_ball_point(X[k],space[k])]=False
        near[tree.query_ball_point(X[k],70)]=3.5     # nobody lives alone: the sites beside a village come first

    # 1. each town gets the farm villages that sell it the grain that it cannot grow. Fish counts as food for each town on fish water
    field,fish=t.land(G,town)
    need={}
    for i,n in enumerate(town):
        f=food[n];r=f['region']
        if r not in SPARE:continue
        hands=people[names.index(n)]*min(1,(t.VILLAGE/people[names.index(n)])**t.FEWER)*t.HECTARES
        fishes=min(hands*t.GRAIN[r]*.5,fish[i]);grows=min(hands-fishes/t.GRAIN[r],field[i])*t.GRAIN[r]+fishes
        need[n]=int(round(max(0,f['needs']-max(f['grows'],grows))/SPARE[r]))
    value=np.where(kinds[FARM],chance*market,0)
    around={n:np.array(tree.query_ball_point(T[town.index(n)],CART),int) for n in need}
    far={n:np.exp(-np.linalg.norm(X[around[n]]-T[town.index(n)],axis=1)/90) for n in need}
    # each town with good fields first gets a few villages within a day or two of walking
    first={}
    for n in town:
        if G.places[n]['t'] not in('town','farm'):continue
        i=town.index(n);ids=np.array(tree.query_ball_point(T[i],50),int)
        for _ in range(int(rs.integers(3,7))):
            w=value[ids]*free[ids]
            if not len(ids) or not w.any():break
            add(ids[np.argmax(w)],FARM);first[str(food[n]['region'])]=first.get(str(food[n]['region']),0)+1
    print('near the towns',first)
    short=dict.fromkeys(SPARE,0)
    while any(need.values()):
        for n in sorted(need,key=lambda n:-need[n]):
            if not need[n]:continue
            w=value[around[n]]*near[around[n]]*far[n]*free[around[n]]
            if not w.any():short[food[n]['region']]+=need[n];need[n]=0;continue
            add(around[n][np.argmax(w)],FARM);need[n]-=1
    print('farm villages for the towns',len(out),'| no room near the town for',short)

    poor=off&wet&(soil>=.2)&~on('mud flats','crevices')
    for n in LORDS:
        d=np.linalg.norm(X-c.xyz([G.at(n)])[0],axis=1)
        have_=sum(np.linalg.norm(c.xyz([(v[0]/20,v[1]/20)])[0]-c.xyz([G.at(n)])[0])<AROUND for v in out)
        value_=np.where(poor&(d<AROUND),chance*np.exp(-d/60),0)
        while have_<LEAST and (value_*free).any():k=int(np.argmax(value_*near*free));add(k,WOOD if forest[k]<=10 else FARM);have_+=1
        print(n,have_,'villages')

    # 2. as many again as before for the old cities and the caravans, then the other kinds, at most as many as before
    def fill(kind,value,most,what=''):
        done=0
        while done<most:
            w=value*near*free;k=int(np.argmax(w))
            if not w[k]:break
            add(k,kind);done+=1
        print(kind,what,done,'of',most)
    # as many in each region as before, so that each land still feeds what it fed
    before=t.regions([[v[0]/20,v[1]/20] for v in old if v[2]==FARM]);land=np.array([food[n]['region'] for n in town])[mi]
    for r in np.unique(before):
        fill(FARM,np.where(land==r,value,0),int((before==r).sum())+short.get(str(r),0)-first.get(str(r),0),r)
    space=rs.uniform(18,45,len(X))
    for kind in(STILT,SHORE,WOOD,HILL):
        fill(kind,np.where(kinds[kind],chance*market,0),was[kind])
    space=rs.uniform(40,110,len(X));near[:]=1
    fill(HUNTER,np.where(kinds[HUNTER],chance,0),was[HUNTER])

    # 3. miner camps: only in the crevices, along the ways through them
    ways=np.concatenate([c.dense(r['p'],5.)[0] for r in G.roads if r['k']=='c' or r['k']=='r' and r['o']])
    ways=np.round((ways+rs.uniform(-.15,.15,ways.shape))*20)/20
    ways=ways[G.ground(ways)==c.LAND['crevices']];W=c.xyz(ways);taken=[];miners=0
    for i in rs.permutation(len(ways)):
        if miners==was[MINER]:break
        if taken and np.linalg.norm(W[taken]-W[i],axis=1).min()<rs.uniform(35,90):continue
        taken.append(i);miners+=1;out.append([int(round(ways[i,0]*20)),int(round(ways[i,1]*20)),MINER])
    print(MINER,miners,'of',was[MINER])

    V+=out
    data,n=re.subn('const VILLAGES=.*?;\n',lambda m:'const VILLAGES='+json.dumps(V,separators=(',',':'))+';\n',data,flags=re.S);assert n==1
    data,n=re.subn('const OLD_VILLAGES=.*?;\n','',data,flags=re.S);assert n==1
    a='<li>Inns stand on the roads. Villages and footpaths are not on the map now. They come back along the new roads</li>'
    assert data.count(a)==1
    data=data.replace(a,'<li>Inns stand on the roads. Villages stand away from them, only where people can live</li>')
    a='About 2.25 million people live on Ordaren.'
    assert data.count(a)==1
    data=data.replace(a,'About 3.9 million people live on Ordaren.')
    open('../page/data.js','w',encoding='utf-8',newline='\n').write(data)
    print('new',len(out),'all',len(V))


if __name__=='__main__':
    main()
