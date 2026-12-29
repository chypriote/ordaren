# Version 44: the cart roads go into the nearest valleys of the fine heights (Nico, 2026-12-29).
# Run it once in globe/build, on the files of version 43: python3 v44.py
# Each part of a road between two fixed points looks for an easier way, at most REACH km from its line of today. Fixed are the towns, the
# crossroads, the bridges, the inns, the guard posts, the points where another kind of way ends, and the roads through the crevices.
import json,re,sys
from collections import defaultdict
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,'..');import check as c,ways
wrap,kmv,length,REACH=ways.wrap,ways.kmv,ways.length,ways.REACH

def pieces(G,villages):
    """the parts of the cart roads between two fixed points: {first step: line}. Two roads on one line give one part"""
    cart=[r for r in G.roads if r['k']=='r'];K=lambda q:(round(q[0],3),round(q[1],3));nb=defaultdict(set);fixed=set()
    for r in cart:
        fixed|={K(r['p'][0]),K(r['p'][-1])}
        for a,b in zip(r['p'],r['p'][1:]):
            if K(a)!=K(b):nb[K(a)].add(K(b));nb[K(b)].add(K(a))
    keys=list(nb);u=c.xyz(keys);tree=cKDTree(u);fixed|={k for k in keys if len(nb[k])!=2}
    ground=G.ground(keys)
    fixed|={k for k,l in zip(keys,ground) if l==c.LAND['crevices']}
    points=[G.at(n) for n in G.places]+[(v[0]/20,v[1]/20) for v in villages if v[2] in(0,11,12,13,17,18)]+[r['p'][e] for r in G.roads if r['k']!='r' for e in(0,-1)]
    for d,i in zip(*tree.query(c.xyz(points))):
        if d<12:fixed.add(keys[i])
    # the road over the great lake, and each step that already lies in water, stay
    for r in cart:
        if {r['a'],r['b']}=={'Borsera','Basboca'}:fixed|={K(q) for q in r['p']}
    out={}
    for k in fixed&set(keys):
        for n in nb[k]:
            w=[k,n]
            while w[-1] not in fixed:w.append(next(x for x in nb[w[-1]] if x!=w[-2]))
            out[k,n]=w
    return out,fixed,K

def main(write=True):
    G=c.Globe('..');data=open('../page/data.js').read();get=lambda n:json.loads(re.search('const %s=(.*?);\n'%n,data,re.S)[1]);VIL=get('VILLAGES')
    part,fixed,K=pieces(G,VIL);L=ways.Land(G);new={};todo=[(k,w) for k,w in part.items() if (w[0],w[1])<=(w[-1],w[-2]) and len(w)>3 and length(w)>25]
    dense=[c.xyz(c.dense(w,5.)[0]) for _,w in todo];own=np.repeat(np.arange(len(todo)),[len(d) for d in dense]);every=np.concatenate(dense);tree=cKDTree(every);moved=[]
    for i,(k,w) in enumerate(todo):
        near=np.unique(np.concatenate([np.array(x,int) for x in tree.query_ball_point(dense[i][::4],REACH+15)]));o=every[near[own[near]!=i]]
        l=L.way(w,o)
        if l is None:continue
        a,b=c.xyz(c.dense(l,3.)[0]),dense[i];moved.append((float(max(c.nearest(a,b,99.).max(),c.nearest(b,a,99.).max())),length(w),length(l),w,l));new[k]=l;new[w[-1],w[-2]]=l[::-1]
    print('parts',len(part)//2,'looked at',len(todo),'moved more than 5, 10, 20, 30 km:',[sum(m[0]>d for m in moved) for d in(5,10,20,30)],'| km',round(sum(m[1] for m in moved)),'->',round(sum(m[2] for m in moved)))
    ROADS=get('ROADS')
    for r in ROADS:
        if r['k']!='r':continue
        p=r['p'];t=np.r_[0,np.cumsum(kmv(np.array(p[:-1]),np.array(p[1:])))];at=[i for i,q in enumerate(p) if K(q) in fixed];names=[r['a'],*r['v'],r['b']]
        # the stops, counted from the end, each at the nearest fixed point
        left=np.cumsum(r['s'][::-1])[::-1];stop=[]
        for n,s in zip(names,[*left,0]):
            x=t[-1]-s
            if n in G.places and min(d:=kmv(np.array(p),np.array(G.at(n))[None]))<15:j=min(at,key=lambda i:(round(float(d[i])),abs(t[i]-x)))
            else:j=min(at,key=lambda i:abs(t[i]-x))
            stop.append(j if x>-25 else -1)
        out=[];place={};i=0
        while i<len(p)-1:
            place[i]=len(out);j=i+1
            while K(p[j])==K(p[i]) and j<len(p)-1:j+=1
            e=(K(p[i]),K(p[j]));w=part.get(e);n=new.get(e)
            if w is None:out.append(p[i]);i+=1;continue
            out+=[list(q) for q in (n or p[i:i+len(w)])[:-1]];i+=len(w)-1
        place[len(p)-1]=len(out);out.append(p[-1]);t2=np.r_[0,np.cumsum(kmv(np.array(out[:-1]),np.array(out[1:])))]
        s=[]
        for m,(i,j,o) in enumerate(zip(stop,stop[1:],r['s'])):
            if i<0:s.append(o);continue           # Ladrashon starts on the line of Secorshon
            was=t[j]-t[i]
            if abs(was-o)>25:print('?',r['n'],names[m],names[m+1],o,round(was))
            s.append(float(max(10,round((t2[place[j]]-t2[place[i]])/10)*10)))
        r['p']=out;r['s']=s;r['km']=float(sum(s))
    json.dump(sorted(moved,reverse=True),open(sys.argv[1] if len(sys.argv)>1 else '/dev/null','w'))
    if write:
        data,k=re.subn('const ROADS=.*?;\n',lambda m:'const ROADS='+json.dumps(ROADS,ensure_ascii=False,separators=(',',':'))+';\n',data,flags=re.S);assert k==1;open('../page/data.js','w').write(data)
if __name__=='__main__':main()
