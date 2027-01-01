# Version 59: 34 rivers that stopped on dry ground get a valley to the next water, and rivers that stopped one cell before the water reach it.
# Run it once in globe/build, on the files of version 58: python3 v59.py
# Nico (2027-01-01): dig the ground a bit, so that they flow on. Each way is the one that needs the least digging. heights.py digs the bed along the new line.
import heapq,json,math,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,land,ways
import v55,v56

SINK=[c.LAND[n] for n in ('crevices','lava','volcanoes','Dry Sea')]     # water sinks into the rock here
LAKE=[c.LAND[n] for n in ('the Mere','Mirova','a lake','mud flats')]
FAR,DEEP,LAST=110,65,14         # km and m: how far and how deep to dig, and the length of a last piece
BESIDE,OVER=15,60              # km and m: another river so near is the way, also when its bed lies a little higher. Two rivers do not run side by side


def main():
    G=c.Globe();RV=json.load(open('rivers.json'));h=G.h.astype(float);H,W=h.shape;wet=ways.drawn_water(G);k=360/wet.shape[1]
    lines={i:v55.ll(np.array(r[0],float)) for i,r in enumerate(RV) if len(r[0])>1};D={i:c.dense(l,.5)[0] for i,l in lines.items()};own=np.repeat(list(D),[len(d) for d in D.values()]);P=np.concatenate(list(D.values()));T=cKDTree(c.xyz(P));high=G.height(P)
    edge=np.argwhere(wet&~(np.roll(wet,1,0)&np.roll(wet,-1,0)&np.roll(wet,1,1)&np.roll(wet,-1,1)));shore=cKDTree(c.xyz(np.stack([(edge[:,1]+.5)*k-180,90-(edge[:,0]+.5)*k],1)))
    cell=lambda q:(min(H-1,int((90-q[1])*H/180)),int((q[0]+180)*W/360)%W);mid=lambda a:((a[1]+.5)*360/W-180,90-(a[0]+.5)*180/H)
    at={}
    for n,(q,o) in enumerate(zip(P,own)):at.setdefault(cell(q),[]).append(n)
    lake=np.isin(G.land,LAKE);fresh=[];dug=last=0
    for i,l in lines.items():
        end=l[-1];u=c.xyz([end])[0];z=G.height(np.array([end]))[0];s=cell(end)
        if abs(end[1])>62 or wet[int((90-end[1])/k),int(((end[0]+180)%360)/k)] or lake[s] or G.land[s] in SINK:continue
        if any(own[j]!=i for j in T.query_ball_point(u,1.3)) or shore.query(u)[0]<1.5:continue
        # a river that meets one of the cells of its way, and lies lower
        def meets(a):return [n for n in at.get(a,[]) if own[n]!=i and high[n]<=z+2]
        best={s:0.};prev={s:None};Q=[(0.,s)];hit=None
        while Q:
            d,a=heapq.heappop(Q)
            if d>best[a]:continue
            if a!=s and (lake[a] and h[a]<=z+2 or meets(a)):hit=a;break
            if d>4000:break
            cs=math.cos(math.radians(mid(a)[1]))
            for y in(-1,0,1):
                for x in(-1,0,1):
                    b=(a[0]+y,(a[1]+x)%W)
                    if (y or x) and 0<=b[0]<H:
                        L=math.hypot(y,x*cs)*180/H*c.DEG;e=d+L*(1+(max(0,h[b]-z)/25)**1.3)
                        if e<best.get(b,1e9):best[b]=e;prev[b]=a;heapq.heappush(Q,(e,b))
        side=[n for n in T.query_ball_point(u,BESIDE) if own[n]!=i and high[n]<=z+OVER]
        if hit is None:continue
        w=[];a=hit
        while a:w.append(a);a=prev[a]
        w=w[::-1];way=[end,*map(mid,w[1:])];far=sum(c.km(p,q) for p,q in zip(way,way[1:]));deep=max(0,max(h[a] for a in w)-z)
        n=meets(hit)
        if side and far>LAST:
            q=tuple(P[min(side,key=lambda n:c.km(P[n],end))]);way=[end,q];far=c.km(end,q);deep=0;n=None
        if far>FAR or deep>DEEP:continue
        if n:way[-1]=tuple(P[min(n,key=lambda n:c.km(P[n],way[-2]))])
        way=np.array(way,float);way[:,0]=np.degrees(np.unwrap(np.radians(way[:,0])))
        q,t=c.dense(way,1.);q=np.array(q,float);q[:,0]=np.degrees(np.unwrap(np.radians(q[:,0])));R=np.random.RandomState(i);ease=np.minimum(1,np.minimum(t,t[-1]-t)/12)[:,None]
        m=gaussian_filter1d(q,min(6,len(q)/6),axis=0,mode='nearest');bend=np.stack([gaussian_filter1d(R.randn(len(q)),7)*.14+gaussian_filter1d(R.randn(len(q)),3)*.035 for _ in (0,1)],1)
        new=q*(1-ease)+(m+bend)*ease;new[0],new[-1]=end,q[-1]
        wide=RV[i][1][1];p=v55.px(np.concatenate([l,new[1:]]));RV[i][0]=p.tolist();RV[i][2:]=[float(x) for x in (p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max())]
        v55.paint(new,wide,v55.river);fresh.append((new,wide));dug+=far>LAST;last+=far<=LAST;print('river',i,end.round(2),round(far),'km',round(deep),'m')
    print('valleys',dug,'last pieces',last)
    json.dump(RV,open('rivers.json','w'))
    for lv,(a,used) in v55.TILES.items():
        for x,y in used:Image.fromarray(a[y*2048:y*2048+2048,x*2048:x*2048+2048]).save(f'../page/t/{lv}_{x}_{y}.webp',quality=86,method=5)
    # roads go beside the new rivers, not in them
    G=c.Globe();L=ways.Land(G);W_=v56.Wet(G);ROADS=land.read('roads');before=c.xyz(np.concatenate([c.dense(r['p'],1.)[0] for r in ROADS if r['k'] in 'rw']))
    new=cKDTree(c.xyz(np.concatenate([c.dense(q,1.)[0] for q,_ in fresh])));on=new.query(c.xyz(W_.mid))[0]<1.5;W_.mid,W_.half,W_.along=W_.mid[on],W_.half[on],W_.along[on];W_.river=cKDTree(c.xyz(W_.mid));W_.lake=np.zeros_like(W_.lake)
    was=json.dumps(ROADS);V=v56.leave(G,L,W_,ROADS,land.read('villages'),before);land.write('roads',ROADS);land.write('villages',V);print('roads moved',was!=json.dumps(ROADS))
    for n,p in G.places.items():
        d,i=W_.river.query(c.xyz([(p['x'],p['y'])])[0])
        if d<W_.half[i]+.3:print('town in a new river',n)


if __name__=='__main__':main()
