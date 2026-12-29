# Version 45: more roads through the crevices, and one road for Rancasson and Nova Shon (Nico, 2026-12-29).
# Run it once in globe/build, on the files of version 44: python3 v45.py
# DRAFT holds the points that each new road passes. The script takes the easiest way between them, first on the ground of height.png and then
# on the fine heights. Where a new road starts beside a road of today, it uses that road until the two part.
import json,re,sys
import numpy as np
from scipy.sparse.csgraph import dijkstra
sys.path.insert(0,'..');import check as c,ways
km=ways.kmv;length=ways.length
FORK=(-50.9,27.9);ARM=(-61.6,27.7)        # where Rancasson and Nova Shon meet, and where the arm to Salpian leaves
SOUTH=(-60.2,-30.8)                       # the arm to Mufoce goes around the south of a small lake here
TWIN=22.                                  # km between two lines that are one road

def main(write=True):
    G=c.Globe('..');data=open('../page/data.js').read();get=lambda n:json.JSONDecoder().raw_decode(data[data.index('const %s='%n)+len('const %s='%n):])[0]
    ROADS,VIL=get('ROADS'),get('VILLAGES');L=ways.Land(G);at=lambda n:tuple(map(float,G.at(n)))
    road=lambda a,b,k='r':next(r for r in ROADS if {r['a'],r['b']}=={a,b} and r['k']==k)
    def line(a,b,name,k='r'):            # the line of a road of today, from the side of the place `name`
        p=[tuple(q) for q in road(a,b,k)['p']];return p if c.km(p[0],at(name))<c.km(p[-1],at(name)) else p[::-1]
    def coarse(a,b):
        mid=((a[0]+b[0])/2,(a[1]+b[1])/2);net,cell,points=G.region(mid,c.km(a,b)*.75+450);i,j=cell(a),cell(b);_,B=dijkstra(net,indices=i,return_predecessors=True);w=[j]
        while B[w[-1]]>=0:w.append(B[w[-1]])
        return [a]+[tuple(map(float,q)) for q in points(np.array(w[::-1]))][1:-1]+[b]
    others=[]                             # points of the roads that a new line may not run beside
    def fresh(a,b,draft=None):
        """a new line from a to b"""
        p=draft or coarse(a,b);q=L.way([list(z) for z in p],c.xyz(np.array(others)) if others else None);q=[tuple(z) for z in (q or p)];return [a,*q[1:-1],b]
    def leave(draft,twin):
        """the points of the road `twin` that the start of the draft shares, and the rest of the draft"""
        t=np.array(twin);d=c.nearest(c.xyz(t),c.xyz(c.dense(draft,4.)[0]),200.);i=0
        while i+1<len(t) and d[i+1]<TWIN:i+=1
        if i==0:return [tuple(draft[0])],draft
        e=np.array(draft);far=km(e,t[i][None]);j=int(far.argmin());return [tuple(q) for q in t[:i+1]],[tuple(t[i]),*draft[j+1:]]
    def new(a,b,start=None,end=None,draft=None):
        """a line from a to b. `start` and `end` are roads of today, seen from a and from b"""
        p=draft or coarse(a,b);s=[a];e=[b]
        if start:s,p=leave(p,start)
        if end:e,p=leave(p[::-1],end);p=p[::-1]
        return s[:-1]+fresh(s[-1],e[-1],p)+e[::-1][1:]
    near=lambda p,q:min(range(len(p)),key=lambda i:c.km(p[i],q))
    def split(p,q):i=near(p,q);return p[:i+1],p[i:]
    for r in ROADS:
        if r['k']=='r' and not(r['n'] in('Rancasson','Nova Shon') and r['o']):others+=c.dense(r['p'],5.)[0].tolist()
    # the north: Rancasson and Nova Shon are one road from the fork to Crovi and Seccaca
    lakes=line('Donselva','the crossroad','Donselva');head,_=split(lakes,FORK);fork=head[-1]
    nova=line('Montrem','Benarve','Montrem');ranc=line('Donselva','Luscet','Donselva')
    arm=new(at('Montrem'),fork,start=nova);trunk=new(fork,at('Crovi'),draft=coarse(fork,ARM)[:-1]+coarse(ARM,at('Crovi')))
    trunk1,trunk2=split(trunk,ARM);leg=new(trunk1[-1],at('Salpian'))
    west=split(nova,at('Crovi'))[1];secc=split(ranc,at('Seccaca'))[1];join=min(((c.km(p,q),i,j) for i,p in enumerate(west) for j,q in enumerate(secc)),default=None)
    X='the crossroad';out=[]
    cat=lambda *l:[q for i,p in enumerate(l) for q in (p if i==0 else p[1:])]
    out+=[('Rancasson','Ambrast','Donselva','Luscet',[(X,fork),(X,trunk1[-1]),('Crovi',None),('Seccaca',None),('Timame',None)],cat(head,trunk1,trunk2,west[:join[1]+1],secc[join[2]:])),
          ('Nova Shon','Tessalorn','Montrem','Benarve',[(X,fork),(X,trunk1[-1]),('Crovi',None),('Seccaca',None)],cat(arm,trunk1,trunk2,west)),
          ('Nova Shon','Tessalorn','Montrem','Salpian',[(X,fork),(X,trunk1[-1])],cat(arm,trunk1,leg))]
    # the middle
    ladra=line('Salpian','Falsariva','Falsariva');sar=line('Dobeve','Campouvre','Dobeve');pash=line('Falsariva','Campouvre','Falsariva');sec=line('Torlamp','Benarve','Torlamp')
    rm=new(at('Rocaud'),at('Mescor'),start=split(pash,at('Rocaud'))[1]);path=line('Rocaud','Salpian','Salpian','c');path=split(path,at('Mescor'))[0]
    a=new(at('Falsariva'),at('Mescor'),start=ladra,end=rm[::-1]);d=new(at('Dobeve'),at('Rocaud'),start=sar,end=split(pash,at('Rocaud'))[0][::-1])
    tr=line('Tocla','Trepass','Trepass');cc=new(at('Trepass'),at('Coror'),start=tr,end=line('Toarte','Coror','Coror'))
    i=near(cc,(-49.7,-6.2));ca=split(sar,at('Cambarca'))[1];ce=new(cc[i],ca[0],end=ca)
    j=near(a,(-55.3,9.8));k=near(sec,ladra[-1]);l1=new(sec[k],a[j],start=ladra[::-1])
    sal=line('Soffisal','Catrovie','Soffisal');m=near(sal,(-56.8,-27.69));l2=new(sal[m],at('Mufoce'),draft=coarse(sal[m],SOUTH)[:-1]+coarse(SOUTH,at('Mufoce')),end=line('Orneri','Mufoce','Mufoce'))
    lo=new(at('Luscet'),at('Oraude'),start=line('Luscet','Cavido','Luscet'),end=line('Erbaut','Oraude','Oraude'))
    out+=[('','Luctarond','Falsariva','Mescor',[(X,a[j])],a),('','Luctarond',X,'Mescor',[(X,a[j])],cat(l1,a[j:])),('','Luctarond','Rocaud','Mescor',[],rm),('','Galbrond','Dobeve','Rocaud',[],d),
          ('','Severast','Trepass','Coror',[(X,cc[i])],cc),('','Severast','Cambarca','Coror',[(X,cc[i])],cat(ce[::-1],cc[i:])),
          ('Salcassen','Nagarast','Soffisal','Mufoce',[(X,sal[m])],cat(sal[:m+1],l2)),('','','Luscet','Oraude',[],lo)]
    def record(n,o,a,b,v,p,k='r'):
        p=[[round(x,3),round(y,3)] for x,y in p];p=[q for q,z in zip(p,[None]+p) if q!=z];t=np.r_[0,np.cumsum(km(np.array(p[:-1]),np.array(p[1:])))]
        stop=[0,*(near(p,z or at(q)) for q,z in v),len(p)-1];s=[float(max(10,round((t[j]-t[i])/10)*10)) for i,j in zip(stop,stop[1:])]
        return {'n':n,'o':o,'k':k,'km':float(sum(s)),'a':a,'b':b,'v':[q for q,_ in v],'s':s,'p':p}
    made=[record(*z) for z in out];ps=record('','','Mescor','Salpian',[],path[::-1],'c');old={('Donselva','Luscet'):0,('Montrem','Benarve'):1,('Rocaud','Salpian'):-1};R=[]
    for r in ROADS:
        z=old.get((r['a'],r['b'])) if r['k'] in 'rc' else None
        if z is None:R.append(r);continue
        R.append(ps if z<0 else made[z])
        if z==1:R.append(made[2])
    R+=made[3:]
    # two rope paths start on the new roads now, and not beside them
    for a,b,name,twin in(('Rocaud','Cambarca','Rocaud',d[::-1]),('Cambarca','Catrovie','Cambarca',cat(ce[::-1],cc[i:]))):
        r=road(a,b,'c');p=line(a,b,name,'c');s,rest=leave(p,twin);R[next(k for k,z in enumerate(R) if z is r)]=record('','',a,b,[],s[:-1]+list(rest),'c')
    for r in made+[ps]:
        q=c.dense(r['p'])[0];g=G.ground(q);h=G.height(q);print(f"{r['n']:10} {r['a']:14} {r['b']:9} {r['km']:6.0f} km {r['v']} {r['s']} | crevices {(g==c.LAND['crevices']).mean()*r['km']:.0f} km, water {(np.isin(g,c.WATER)).mean()*r['km']:.0f} km, highest {h.max():.0f} m")
    # the outposts of the two old lines move to the new road, each to the nearest water beside it
    stands=lambda v,l,far:any(c.nearest(c.xyz([(v[0]/20,v[1]/20)]),c.xyz(c.dense(r['p'])[0]),99.)[0]<far for r in l)
    gone=[i for i,v in enumerate(VIL) if v[2]==11 and stands(v,[r for r in ROADS if r['n'] in('Rancasson','Nova Shon') and r['o']],12) and not stands(v,[r for r in R if r['k']=='r'],12)]
    print('outposts that move',len(gone))
    wet=np.argwhere(np.isin(G.land,c.WATER));lakes_=c.xyz(np.stack([(wet[:,1]+.5)*360/G.W-180,90-(wet[:,0]+.5)*180/G.H],1));water=c.cKDTree(np.concatenate([L.water.data,lakes_]))
    parts=[arm,head,trunk,leg];had=[(v[0]/20,v[1]/20) for i,v in enumerate(VIL) if v[2]==11 and i not in gone]+[at('Crovi'),at('Seccaca')];spots=[]
    for p in parts:
        q,t=c.dense(p,4.);q=np.array(q);t=np.array(t)*1. if len(t)==len(q) else np.r_[0,np.cumsum(km(q[:-1],q[1:]))];ok=(G.ground(q)==c.LAND['crevices']);w=water.query(c.xyz(q))[0]
        spots+=[(tuple(z),float(d)) for z,o,d in zip(q,ok,w) if o]
    take=[]
    while len(take)<len(gone):
        # far from the others, and near water: 10 km to water weigh as much as 30 km less distance
        z=max(spots,key=lambda s:min([c.km(s[0],o) for o in had+take])-3*s[1]);take.append(z[0]);print('outpost',[round(x,2) for x in z[0]],'water',round(z[1]),'km, next one',round(min(c.km(z[0],o) for o in had+take[:-1])),'km')
    for i,z in zip(gone,take):VIL[i]=[round(z[0]*20),round(z[1]*20),11]
    json.dump({'made':made,'path':ps,'gone':gone},open(sys.argv[1] if len(sys.argv)>1 else '/dev/null','w'))
    if write:
        for name,v in(('ROADS',R),('VILLAGES',VIL)):
            data,k=re.subn('const %s=.*?;\n'%name,lambda m:'const %s='%name+json.dumps(v,ensure_ascii=False,separators=(',',':'))+';\n',data,count=1,flags=re.S);assert k==1
        open('../page/data.js','w').write(data)
if __name__=='__main__':main('dry' not in sys.argv)
