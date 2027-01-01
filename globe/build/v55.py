# Version 55: the rivers that stopped just before a larger river or a lake reach it. Run it once in globe/build, on the files of version 54: python3 v55.py
# Nico (2027-01-01): rivers at 10.7 S 176.6 E and at 9.7 S 179.8 E should meet, and so should all others like them. Two sharp hooks become round.
import json,math,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import binary_dilation,gaussian_filter,gaussian_filter1d
from scipy.spatial import cKDTree
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,ways

SHORT,TOUCH=20,1.2              # km: the longest gap that closes, and a gap that nobody sees
UP=8                            # m: water does not flow up into a river that lies higher than this
HOOKS=((176.97,-8.72),(179.5,-9.11))
ll=lambda p:np.stack([(p[:,0]+.5)*360/4096-180,90-(p[:,1]+.5)*180/2048],1)
px=lambda l:np.round(np.stack([(l[:,0]+180)*4096/360-.5,(90-l[:,1])*2048/180-.5],1),2)
TILES={}


def level(lv):
    """all ground pictures of one level as one picture"""
    if lv not in TILES:
        n=2**lv;a=np.zeros((n//2*2048,n*2048,3),'u1')
        for y in range(n//2):
            for x in range(n):a[y*2048:y*2048+2048,x*2048:x*2048+2048]=np.asarray(Image.open(f'../page/t/{lv}_{x}_{y}.webp').convert('RGB'))
        TILES[lv]=[a,set()]
    return TILES[lv]


def paint(l,wide,change):
    for lv in (3,2):
        a,used=level(lv);d=2048*2**lv/360;sc=2**(lv-3);pad=int(24*sc)+4;q=np.stack([(l[:,0]+180)*d,(90-l[:,1])*d],1)
        x0,y0=np.floor(q.min(0)).astype(int)-pad;x1,y1=np.ceil(q.max(0)).astype(int)+pad;ys=np.arange(y0,y1).clip(0,len(a)-1);xs=np.arange(x0,x1)%a.shape[1]
        def ink(w):
            im=Image.new('L',((x1-x0)*4,(y1-y0)*4));dr=ImageDraw.Draw(im);z=[(float((x-x0)*4),float((y-y0)*4)) for x,y in q]
            for j in range(len(z)-1):dr.line(z[j:j+2],fill=255,width=max(2,round(w*sc*4)),joint='curve')
            return np.asarray(im.resize((x1-x0,y1-y0),Image.BOX))[...,None]/255.
        box=change(a[np.ix_(ys,xs)].astype('f4'),ink,sc,wide);a[np.ix_(ys,xs)]=np.clip(np.round(box),0,255).astype('u1');used|={(x//2048,y//2048) for x in (xs[0],xs[-1]) for y in (ys[0],ys[-1])}


def river(box,ink,sc,wide):     # the river and the green ground beside it, as in version 34
    a=ink(wide);g=np.clip(gaussian_filter(a[...,0],6*sc)[...,None]*2.2,0,.35);box=box*(1-g)+np.array([72,96,52])*g;return box*(1-a*.85)+np.array([56,112,118])*a*.85


def erase(box,ink,sc,wide):     # the ground beside the old line takes its place
    a=np.clip(gaussian_filter(ink(wide*2.5)[...,0],1.5*sc)*1.5,0,1)[...,None];return box*(1-a)+np.roll(box,-int(round(14*sc)),1)*a


def main():
    RV=json.load(open('rivers.json'));G=c.Globe();wet=ways.drawn_water(G);k=360/wet.shape[1]
    edge=np.argwhere(wet&~(np.roll(wet,1,0)&np.roll(wet,-1,0)&np.roll(wet,1,1)&np.roll(wet,-1,1)));edge=np.stack([(edge[:,1]+.5)*k-180,90-(edge[:,0]+.5)*k],1);shore=cKDTree(c.xyz(edge))
    def put(i,l):p=px(l);RV[i][0]=p.tolist();RV[i][2:]=[float(z) for z in (p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max())]
    for spot in HOOKS:
        i,l,n=min(((i,ll(np.array(r[0],float)),0) for i,r in enumerate(RV) if len(r[0])>9),key=lambda x:np.linalg.norm(c.xyz(x[1])-c.xyz([spot]),axis=1).min())
        d=np.linalg.norm(c.xyz(l)-c.xyz([spot]),axis=1);at=np.where(d<14)[0];a,b=at[0],at[-1];paint(l[a:b+1],RV[i][1][1],erase)
        s=l[a:b+1];t=np.linspace(0,1,len(s));m=gaussian_filter1d(s,len(s)/5,axis=0,mode='nearest');w=np.minimum(1,np.minimum(t,1-t)*5)[:,None];l[a:b+1]=s*(1-w)+m*w
        put(i,l);paint(l[a:b+1],np.mean(RV[i][1]),river);print('hook of river',i)
    lines={i:ll(np.array(r[0],float)) for i,r in enumerate(RV) if len(r[0])>1};D={i:c.dense(l,.5)[0] for i,l in lines.items()};own=np.repeat(list(D),[len(d) for d in D.values()]);P=np.concatenate(list(D.values()));T=cKDTree(c.xyz(P));high=G.height(P)
    joined=seas=dry=0
    for i,l in lines.items():
        end=l[-1];u=c.xyz([end])[0];z=G.height(np.array([end]))[0]
        if abs(end[1])>62 or wet[int((90-end[1])/k),int(((end[0]+180)%360)/k)]:continue
        near=np.array([j for j in T.query_ball_point(u,SHORT) if own[j]!=i],int);d=np.linalg.norm(T.data[near]-u,axis=1)
        if len(d) and d.min()<=TOUCH:continue
        ok=high[near]<=z+UP;s,e=shore.query(u);to=None
        if ok.any():j=near[ok][d[ok].argmin()];far=d[ok].min();to=P[j]
        if s<(far if to is not None else SHORT):to,far=edge[e],s;seas+=1
        elif to is not None:joined+=1
        if to is None:dry+=1;continue
        to=np.array(to,float);to[0]+=360*round((end[0]-to[0])/360);a=end-l[max(0,len(l)-5)];a/=np.hypot(*a)+1e-9;mid=end+a*np.hypot(*(to-end))*.45;t=np.linspace(0,1,max(3,int(far/1.2)))[:,None]
        new=(1-t)**2*end+2*t*(1-t)*mid+t*t*to;put(i,np.concatenate([l,new[1:]]));paint(new,RV[i][1][1],river)
    print('rivers that now reach a river',joined,'a lake or sea',seas,'that still end on dry ground',dry)
    json.dump(RV,open('rivers.json','w'))
    for lv,(a,used) in TILES.items():
        for x,y in used:Image.fromarray(a[y*2048:y*2048+2048,x*2048:x*2048+2048]).save(f'../page/t/{lv}_{x}_{y}.webp',quality=86,method=5)


if __name__=='__main__':main()
