# Version 60: six rivers join the water beside them, one goes on to the river near Topasca, and three end in a small lake.
# Run it once in globe/build, on the files of version 59: python3 v60.py
# Nico (2027-01-01): raise the ground of the river that joins, where the other river lies higher. Rivers far from all water end in a small lake
# without a way out. Rivers that end in the crevices, at the edge of the lava or at a volcano stay, because the water sinks into the rock.
import json,math,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,gaussian_filter1d
from scipy.spatial import cKDTree
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,land,ways
import v55,v56

JOIN=[((23.3,-19.46),(23.3,-20.29)),((58.28,45.87),None),((-66.41,16.62),None),((-48.77,29.38),None),((-69.46,31.18),'lake'),((-56.15,-6.42),'lake'),((-57.99,-6.35),'lake')]
LAKES=[((-29.22,-15.16),11),((-47.01,14.49),6),((-124.46,15.42),6)]       # the end of the river, and the middle radius in km
SLOPE,WIDE,EDGE=.15,9,13      # m of fall in each km, and km: how far the raised ground lies flat beside the river, and where it meets the old ground


def water(shape,lon,lat):
    """paints a lake with a dark shore"""
    for lv in (3,2):
        a,used=v55.level(lv);d=2048*2**lv/360;sc=2**(lv-3);pad=int(30*sc)+4;q=np.stack([(shape[:,0]+180)*d,(90-shape[:,1])*d],1)
        x0,y0=np.floor(q.min(0)).astype(int)-pad;x1,y1=np.ceil(q.max(0)).astype(int)+pad;ys,xs=np.arange(y0,y1),np.arange(x0,x1)%a.shape[1]
        im=Image.new('L',((x1-x0)*4,(y1-y0)*4));ImageDraw.Draw(im).polygon([(float(x-x0)*4,float(y-y0)*4) for x,y in q],fill=255);m=np.asarray(im.resize((x1-x0,y1-y0),Image.BOX))/255.
        box=a[np.ix_(ys,xs)].astype('f4');g=np.clip(gaussian_filter(m,8*sc)*1.1,0,.4)[...,None];box=box*(1-g)+np.array([72,96,52])*g
        rim=np.clip(gaussian_filter(m,1.3*sc)*1.6,0,1)[...,None];box=box*(1-.45*rim)+np.array([40,66,66])*.45*rim;m=m[...,None];box=box*(1-m)+np.array([59,108,115])*m
        a[np.ix_(ys,xs)]=np.clip(np.round(box),0,255).astype('u1');used|={(x//2048,y//2048) for x in (xs[0],xs[-1]) for y in (ys[0],ys[-1])}


def main():
    RV=json.load(open('rivers.json'));G=c.Globe();im=np.array(Image.open('../page/height.png'));h=im[...,0]*256.+im[...,1]-4000;kind=im[...,2]>>3;H,W=h.shape
    y,x=np.mgrid[0:H,0:W];cells=c.xyz(np.stack([(x.ravel()+.5)*360/W-180,90-(y.ravel()+.5)*180/H],1));mid=lambda i:np.array([(i%W+.5)*360/W-180,90-(i//W+.5)*180/H]);tree=cKDTree(cells);first=h.copy()
    lines={i:v55.ll(np.array(r[0],float)) for i,r in enumerate(RV) if len(r[0])>1};D={i:c.dense(l,.5)[0] for i,l in lines.items()};own=np.repeat(list(D),[len(d) for d in D.values()]);P=np.concatenate(list(D.values()));T=cKDTree(c.xyz(P))
    ground=lambda q:float(ground_of(h,np.array([q]))[0])
    from heights import sample as ground_of
    wet=ways.drawn_water(G);k=360/wet.shape[1];edge=np.argwhere(wet&~(np.roll(wet,1,0)&np.roll(wet,-1,0)&np.roll(wet,1,1)&np.roll(wet,-1,1)));edge=np.stack([(edge[:,1]+.5)*k-180,90-(edge[:,0]+.5)*k],1);small=edge_of(G,edge)
    river=lambda q:min(lines,key=lambda i:c.km(lines[i][-1],q));fresh=[]
    def extend(i,new):
        p=v55.px(np.concatenate([lines[i],new[1:]]));RV[i][0]=p.tolist();RV[i][2:]=[float(z) for z in (p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max())];v55.paint(new,RV[i][1][1],v55.river);fresh.append(new)
    for end,to in JOIN:
        i=river(end);l=lines[i];e=l[-1];assert c.km(e,end)<12,(end,e)
        near=[n for n in T.query_ball_point(c.xyz([to if isinstance(to,tuple) else e])[0],20) if own[n]!=i]
        if to=='lake':q=small[ways.kmv(small,e[None]).argmin()]
        else:q=P[min(near,key=lambda n:c.km(P[n],to or e))]
        way=np.array([e,q],float);d,t=c.dense(way,1.);d=np.array(d,float);R=np.random.RandomState(i);ease=np.minimum(1,np.minimum(t,t[-1]-t)/12)[:,None]
        new=d+np.stack([gaussian_filter1d(R.randn(len(d)),7)*.16+gaussian_filter1d(R.randn(len(d)),3)*.03 for _ in (0,1)],1)*ease if len(d)>12 else d
        if c.km(e,q)>1:extend(i,new)
        up='';z=ground(q)
        if to!='lake':      # the bed comes up to the other river, and the ground beside it too
            r=c.dense(np.concatenate([l,new[1:]]),2.)[0];s=np.r_[0,np.cumsum(ways.kmv(np.array(r[:-1]),np.array(r[1:])))];level=z+SLOPE*(s[-1]-s)+3;low=ground_of(h,r)<level
            # it goes up the river over each hollow, until the ground is high enough for 30 km
            a=len(s)-1;dry=s[-1]
            while a and dry-s[a]<30:
                if low[a]:dry=s[a]
                a-=1
            r,level=np.array(r)[a:],level[a:];d,n=cKDTree(c.xyz(r)).query(cells,distance_upper_bound=WIDE+EDGE);ok=np.where(d<WIDE+EDGE)[0]
            f=np.clip((WIDE+EDGE-d[ok])/EDGE,0,1);f=f*f*(3-2*f);g=h.ravel();rise=np.maximum(0,level[n[ok]]-g[ok])*f;rise[np.isin(kind.ravel()[ok],c.WATER)]=0;h=(g+np.bincount(ok,rise,len(g))).reshape(H,W);up=f'ground up to {rise.max():.0f} m higher, {int((rise>2).sum())} cells'
        print('river',i,np.round(e,2),'joins at',np.round(q,2),round(c.km(e,q),1),'km',up)
    for end,r in LAKES:
        i=river(end);l=lines[i];e=l[-1];a=e-l[max(0,len(l)-6)];a=a/np.hypot(a[0]*math.cos(math.radians(e[1])),a[1]);o=e+a*r*.8/c.DEG;R=np.random.RandomState(i);t=np.linspace(0,2*math.pi,90)[:-1]
        s=r*(1+sum(R.uniform(-.22,.22)/m**.5*np.cos(m*t+R.uniform(0,6.3)) for m in (1,2,3,4,5)));turn=R.uniform(0,3.1);u,v=s*np.cos(t)*1.25,s*np.sin(t)*.8;u,v=u*math.cos(turn)-v*math.sin(turn),u*math.sin(turn)+v*math.cos(turn)
        shape=np.stack([o[0]+u/c.DEG/math.cos(math.radians(o[1])),o[1]+v/c.DEG],1);d=np.linalg.norm(cells-c.xyz([o])[0],axis=1);at=np.where(d<r*.85)[0]
        if not len(at):at=np.array([d.argmin()])
        ring=np.unique(np.concatenate([[((j//W)+b)*W+(j%W+m)%W for b in (-1,0,1) for m in (-1,0,1)] for j in at]).astype(int));level=min(h.ravel()[ring].min(),ground(e))-3;h.ravel()[at]=level;kind.ravel()[at]=c.LAND['a lake']
        water(shape,*o);extend(i,np.array([e,o]));v55.paint(np.array([e,e+(o-e)*.1]),RV[i][1][1],v55.river);water(shape,*o);print('lake at',np.round(o,2),'km',r,'cells',len(at),'level',round(level))
    v=(np.round(h)+4000).astype(int);im[...,0]=v>>8;im[...,1]=v&255;im[...,2]=(im[...,2]&7)|(kind<<3);Image.fromarray(im).save('../page/height.png',optimize=True);print('cells changed',int((abs(h-first)>.5).sum()))
    json.dump(RV,open('rivers.json','w'))
    for lv,(a,used) in v55.TILES.items():
        for x,y in used:Image.fromarray(a[y*2048:y*2048+2048,x*2048:x*2048+2048]).save(f'../page/t/{lv}_{x}_{y}.webp',quality=86,method=5)
    # roads stay out of the new water
    G=c.Globe();L=ways.Land(G);w=v56.Wet(G);ROADS=land.read('roads');before=c.xyz(np.concatenate([c.dense(r['p'],1.)[0] for r in ROADS if r['k'] in 'rw']))
    on=cKDTree(c.xyz(np.concatenate([c.dense(q,1.)[0] for q in fresh]))).query(c.xyz(w.mid))[0]<1.5;w.mid,w.half,w.along=w.mid[on],w.half[on],w.along[on];w.river=cKDTree(c.xyz(w.mid));w.lake&=~wet
    V=v56.leave(G,L,w,ROADS,land.read('villages'),before);land.write('roads',ROADS);land.write('villages',V)
    # the towns and the places on raised ground stand as high as it
    PL=land.read('places');n=0
    for p in PL:
        q=(p['x'],p['y']);a,b=ground_of(first,np.array([q]))[0],ground_of(h,np.array([q]))[0]
        if abs(a-b)>2:print('higher',p['n'],p['h'],round(b-a));p['h']=round(float(p['h']+b-a));n+=1
    land.write('places',PL)


def edge_of(G,edge):
    """the shores of the lakes that the pictures show, and the middle of each lake cell that they show too small"""
    y,x=np.where(G.land==c.LAND['a lake']);return np.concatenate([edge,np.stack([(x+.5)*360/G.W-180,90-(y+.5)*180/G.H],1)])


if __name__=='__main__':main()
