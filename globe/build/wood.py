# Wooden roads of the Mere on the mud (version 10)
import json,heapq,numpy as np,math
from scipy import ndimage as nd
from chk import *
mud=np.load('mud.npy');mere=b['mere'];X0,Y0=1800,800;S=(slice(Y0,1170),slice(X0,2290))
m=mud[S];w=mere[S];lb,k=nd.label(~mere);sz=np.bincount(lb.ravel());main=(lb==lb[int((90-25)*H/180),2048])[S]
sh=nd.distance_transform_edt(~main)*4.88   # km from the main shore
C=np.where(~w,14.,1+((sh-26)/16)**2*.5+np.where(sh>58,12,0))
def cell(q): return int((90-q[1])*H/180)-Y0,int((q[0]+180)*W/360)-X0
def rt(a,c):
    s,e=cell(a),cell(c);D={s:0};pr={};Q=[(0,s)];seen=set()
    while Q:
        d,n=heapq.heappop(Q)
        if n in seen: continue
        seen.add(n)
        if n==e: break
        for i in(-1,0,1):
            for j in(-1,0,1):
                q=(n[0]+i,n[1]+j)
                if (i or j) and 0<=q[0]<C.shape[0] and 0<=q[1]<C.shape[1]:
                    t=d+math.hypot(i,j)*C[q]
                    if t<D.get(q,1e9): D[q]=t;pr[q]=n;heapq.heappush(Q,(t,q))
    p=[e]
    while p[-1]!=s: p.append(pr[p[-1]])
    p=np.array([(-180+(x+X0+.5)*360/W,90-(y+Y0+.5)*180/H) for y,x in p[::-1]])
    q=np.stack([nd.gaussian_filter1d(p[:,i],3,mode='nearest') for i in(0,1)],1)[::5];q=[list(np.round(z,2)) for z in q];q[0]=list(a);q[-1]=list(c);return [[float(u),float(v)] for u,v in q]
if __name__=='__main__':
    R=Z['roads'];PP={p['n']:(p['x'],p['y']) for p in Z['places']};o={}
    LL=lambda p:sum(km(a,c) for a,c in zip(p,p[1:]))
    for i in(83,84,85):
        r=R[i];st=[r['a'],*r['v'],r['b']];p=[];s=[]
        for a,c in zip(st,st[1:]): q=rt(PP[a],PP[c]);s.append(round(LL(q),-1));p+=q if not p else q[1:]
        o[i]=dict(p=p,s=s);print(i,st,r['s'],s)
        f=[sum(int(mud[int((90-y)*H/180),int((x+180)*W/360)]>130) for x,y in [(u[0]+(v[0]-u[0])*t/10,u[1]+(v[1]-u[1])*t/10) for u,v in zip(z,z[1:]) for t in range(10)])/(10*len(z)) for z in(r['p'],p)];print('share beyond mud',np.round(f,2))
    json.dump(o,open('wood.json','w'))
