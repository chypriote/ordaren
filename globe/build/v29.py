# Version 29: Donselva, Trepass and Passavent move to water, the Lorcal Shon goes through the mountains, and a new road
# goes from Donselva to the Nova Shon along the lakes. Two new rivers start at Torlamp, one with a waterfall (2026-12-28).
# Run it once in globe/build, on the files of version 28: python3 v29.py
import heapq,json,math,re,sys
import numba as nb
import numpy as np
from PIL import Image,ImageDraw
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter,gaussian_filter1d
from scipy.spatial import cKDTree
import patois
sys.path.insert(0,'..');import check
Z=json.load(open('places.json'));R=Z['roads'];say=patois.say;DEG=20000/360
v19=open('v19.py').read()
exec(v19[v19.index('dx=lambda'):v19.index('dist=lambda')])   # dx, km, L, r10, uv, near, thick
h=np.asarray(Image.open('../page/height.png')).astype(int);h=h[...,0]*256+h[...,1]-4000
G=check.Globe('..')                                                        # the globe of version 28
P={say(p['n']):p for p in Z['places']};at=lambda n:(P[n]['x'],P[n]['y'])
road=lambda a,b:next(i for i,r in enumerate(R) if (say(r['a']),say(r['b']))==(a,b))
NEW={'Donselva':(-46.80,32.88),'Trepass':(-40.60,-10.10),'Passavent':(-39.90,-22.40)}
OLD=[[list(q) for q in r['p']] for r in R]
def join(line,q,lo,hi):
    """the new way from q to the old line, joined where the way is shortest in all"""
    best,acc=None,0
    for i in range(1,len(line)):
        acc+=L(line[i-1:i+1])
        if i<len(line)-1 and (acc<lo or acc>hi or i%3): continue
        if i==len(line)-1 and acc>hi: continue
        w=G.best(q,tuple(line[i]))
        tot=L(w)+L(line[i:])
        if w and (best is None or tot<best[0]): best=(tot,i,w)
    return [list(p) for p in best[2]]+line[best[1]+1:],len(best[2])
def chain(*pts):
    o=[]
    for a,b in zip(pts,pts[1:]):
        w=[list(p) for p in G.best(tuple(a),tuple(b))];o+=w if not o else w[1:]
    return o
# 1. the lines, on the globe of version 28
LINES={};PIECE={}       # road number -> its new line, and the old and new part of the line, both from the place
def redraw(n,i,new=None,lo=80,hi=500):
    r=R[i];first=say(r['a'])==n;old=[list(q) for q in (r['p'] if first else r['p'][::-1])]
    if new is None: new,m=join(old,NEW[n],lo,hi)
    else: m=len(new)
    j=near(old,new[m-1]);PIECE[i]=(old[:j+1],new[:m]) if m<len(new) else (old,new)
    LINES[i]=new if first else new[::-1]
for n,b in(('Donselva','Luscet'),('Trepass','Catrovie'),('Passavent','Catrovie'),('Passavent','Narmay')): redraw(n,road(n,b))
redraw('Trepass',road('Trepass','Valmor'),hi=200)
# Rancasson to Foscar, the Lorcal Shon to Montrem and the path to the crossroad keep their way through the old Donselva:
# a new line to the south would cross a 2,500 m ridge without villages, and it would lie beside these lines
rancasson=OLD[road('Donselva','Luscet')];back=[list(NEW['Donselva'])]+rancasson[:near(rancasson,NEW['Donselva'])+1][::-1]
for b in('Foscar','Montrem','the crossroad'):
    i=road('Donselva',b);PIECE[i]=(OLD[i][:1],back);LINES[i]=back+OLD[i][1:]
redraw('Passavent',road('Passavent','Soffisal'),lo=80,hi=1e9)
# the Lorcal Shon: through the mountains, from village to village
redraw('Trepass',road('Dobeve','Trepass'),chain(NEW['Trepass'],(-41.9,-6.6),(-42.3,-5.1),(-41.5,2.4),at('Dobeve')))
redraw('Trepass',road('Trepass','Nocant'),chain(NEW['Trepass'],at('Nocant')))
redraw('Passavent',road('Nocant','Passavent'),chain(NEW['Passavent'],at('Nocant')))
# the new road, along the lakes to the Nova Shon
nova=thick(R[next(i for i,r in enumerate(R) if (say(r['n']),say(r['b']))==('Nova Shon','Benarve'))]['p'])
end=list(nova[near(nova,(-51.5,23.4))])
lake=chain(NEW['Donselva'],(-48.1,31.7),(-50.4,28.5),(-51.5,26.0),end)
# the two rivers of Torlamp: rain on its high crest runs west into a lake, and south-east to the next river
RIVERS=[[(-50.5,16.72),(-50.74,16.72),(-50.98,16.72),(-51.22,16.72),(-51.46,16.72),(-51.64,16.77),(-51.88,16.84),(-52.06,16.84),(-52.3,16.84),(-52.6,16.84)],
        [(-50.3,16.44),(-50.12,16.28),(-49.94,16.14),(-49.76,15.97),(-49.58,15.83),(-49.46,15.72),(-49.28,15.55),(-49.1,15.48),(-48.86,15.36),(-48.74,15.24),(-48.56,15.06),(-48.38,14.88),(-48.26,14.76),(-48.08,14.58),(-48.02,14.52)]]
def wind(way):
    w=np.array(way);d=np.r_[0,np.cumsum(np.hypot(*np.diff(w,axis=0).T))];n=int(d[-1]/.02);l=PchipInterpolator(d,w)(np.linspace(0,d[-1],n+1))
    rs=np.random.RandomState(29);a=np.stack([gaussian_filter1d(rs.randn(n+1),4)*.1+gaussian_filter1d(rs.randn(n+1),1.6)*.022 for _ in(0,1)],1)
    return l+a*np.minimum(1,np.minimum(np.arange(n+1),np.arange(n,-1,-1))/8)[:,None]
RIVERS=[wind(w) for w in RIVERS]
for l in RIVERS:
    z=G.height(l);print('river km',round(float(L(l.tolist()))),'heights, m',round(float(z[0])),'->',round(float(z[-1])),'most that it would go up, m',round(float((z-np.minimum.accumulate(z)).max())))
# the Lorcal Shon from Torlamp goes beside the south-east river, past the waterfall
i=road('Torlamp','Falsariva');old=OLD[i];k=near(old,(-49.03,15.48));b=RIVERS[1].tolist();at_km=[L(b[:j+1]) for j in range(len(b))]
beside=[[b[j][0]-.012,b[j][1]-.012] for j in(next(j for j,x in enumerate(at_km) if x>=d) for d in range(20,92,8))]   # 2 km south-west of the water
new=[list(old[0]),[-50.22,16.5]]+beside+[list(old[k])]
PIECE[i]=(old[:k+1],new);LINES[i]=new+old[k+1:]
# 2. the places and the roads
for n,q in NEW.items():
    p=P[n];print(f'{n}: {km(at(n),q):.0f} km, {p["h"]} m',end=' ')
    p.update(x=q[0],y=q[1],h=int(h[int((90-q[1])*h.shape[0]/180),int((q[0]+180)*h.shape[1]/360)]));print('->',p['h'],'m')
DELTA={}
for i,l in LINES.items():
    r=R[i];l=[[round(float(x),2),round(float(y),2)] for x,y in l];l=[l[0]]+[y for x,y in zip(l,l[1:]) if x!=y]
    was=r['km'];r['p']=l;st=[P[say(x)] for x in r['v'] if say(x) in P]
    if r['v'] and len(st)==len(r['v']):
        k=[0]+[near(l,(x['x'],x['y'])) for x in st]+[len(l)-1];r['s']=[r10(L(l[u:v+1])) for u,v in zip(k,k[1:])]
    else: r['s']=[r10(L(l))]
    r['km']=sum(r['s']);DELTA[i]=r['km']-was;print('  ',r['k'],say(r['a']),say(r['b']),was,'->',r['km'],r['s'])
arm=R[road('Donselva','Vassarn')];arm['s']=[r10(arm['s'][0]+DELTA[road('Donselva','Foscar')]),arm['s'][1]];arm['km']=sum(arm['s']);print('   arm Donselva Vassarn',arm['s'])
lake=[[round(float(x),2),round(float(y),2)] for x,y in lake]
R.append(dict(n='',o='',k='r',km=r10(L(lake)),a=R[road('Donselva','Luscet')]['a'],b=R[road('Donselva','the crossroad')]['b'],v=[],s=[r10(L(lake))],p=lake))
print('new road',R[-1]['km'],'km')
# 3. inns, outposts, guard houses and bridges of the old parts go the same share of the way along the new part, at the water
VIL=Z['vil'];brook=cKDTree(G.water)
every=cKDTree(uv([q for r in R for q in thick(r['p'])]));far=lambda q:every.query(uv(q))[0][0]
pieces=[(i,thick(a),thick(b)) for i,(a,b) in PIECE.items()]
for v in list(VIL):
    if v[2] not in(0,11,12,18) or far(v[:2])<=5: continue
    d,i,a,b=min((float(cKDTree(uv(a)).query(uv(v[:2]))[0][0]),i,a,b) for i,a,b in pieces)
    if d>8: continue
    t=near(a,v)/max(1,len(a)-1)*(len(b)-1);c=[k for k in range(len(b)) if abs(k-t)<15];q=b[min(c,key=lambda k:brook.query(uv(b[k]))[0][0]+km(b[k],b[int(t)])/4)]
    if any(x is not v and x[2]==v[2] and km(q,x)<14 for x in VIL) or any(km(q,at(n))<25 for n in P): print('gone: kind',v[2],v[:2]);VIL.remove(v);continue
    print('kind',v[2],v[:2],'->',[round(q[0],2),round(q[1],2)]);v[0],v[1]=round(q[0],2),round(q[1],2)
for n in NEW:   # an inn that stands where a place is now is in the town
    for v in VIL:
        if v[2]==0 and km(v,at(n))<25: print(n,'inn',v[:2],'is in the town now');VIL.remove(v)
# the new road has inns as other new roads: at the water, 95 km or more apart
l=thick(lake);w=brook.query(uv(l))[0];other=cKDTree(uv([q for r in R[:-1] if r['k']=='r' for q in thick(r['p'])])).query(uv(l))[0]
for k in sorted((k for k in range(len(l)) if other[k]>12 and w[k]<9),key=lambda k:w[k]//3*1000+k):
    if all(km(l[k],x)>95 for x in VIL if x[2]==0) and all(km(l[k],at(n))>25 for n in P): VIL.append([round(l[k][0],2),round(l[k][1],2),0]);print('new inn',VIL[-1][:2])
# a farm village that a new cart road runs over steps off it
line=cKDTree(uv([q for i,(_,b) in PIECE.items() if R[i]['k']=='r' for q in thick(b)]+thick(lake)));moved=[]
for v in VIL:
    if v[2] not in(1,2,4,5) or line.query(uv(v[:2]))[0][0]>9: continue
    around=[[round((v[0]+i*.05)*20)/20,round((v[1]+j*.05)*20)/20] for i in range(-6,7) for j in range(-6,7)]
    q=min((q for q in around if far(q)>11),key=lambda q:km(q,v)+brook.query(uv(q))[0][0]);print('village',v[:2],'->',q);moved.append((v[:2],q));v[0],v[1]=q
# 4. footpaths that ended on an old line, or cross or follow a new one, are drawn again
old=cKDTree(uv([q for l in OLD for q in thick(l) if far(q)>8]))
new=cKDTree(uv([q for i,(_,b) in PIECE.items() for q in thick(b)]+thick(lake)))
def hit(p):
    if any(old.query(uv(q))[0][0]<4 and far(q)>4 for q in(p[0],p[-1])): return True
    t=thick(p);d=new.query(uv(t))[0];return bool((d[:-2]<2.5).any() or (d<10).sum()>15)   # it may end on a new line, not run over it or beside it
walked=cKDTree(uv([q for p in Z['fp'] for q in(p[0],p[-1])]))
lost=[p for p in Z['fp'] if hit(p) or any(km(p[0],a)<3 for a,_ in moved) or km(p[0],(-42.45,-21.35))<3]   # the last one ran beside the new Vasolson
while True:   # and the paths that ended on these paths
    t=cKDTree(uv([q for p in lost for q in thick(p)]));more=[p for p in Z['fp'] if p not in lost and t.query(uv(p[-1]))[0][0]<2.5 and far(p[-1])>4]
    if not more: break
    lost+=more
Z['fp']=[p for p in Z['fp'] if p not in lost];print('paths to draw again',len(lost))
v20=open('v20b.py').read()
exec(v19[v19.index('W,H=8192,4096'):v19.index('net=np.zeros((H,W),bool);spot={}')]);C_+=wet*60;exec(v20[v20.index('def grow('):v20.index('at=lambda *k')])
start=[next((b for a,b in moved if km(p[0],a)<3),p[0]) for p in lost]
start+=[b for a,b in moved if walked.query(uv(a))[0][0]<3 and b not in start]
Z['fp']+=grow(start,[r['p'] for r in R if r['k'] in 'rwomcfp']+Z['fp'],600.)
json.dump(Z,open('places.json','w'),ensure_ascii=False)
fp=Z['fp'];exec(v19[v19.index('def steps(p):'):])   # page/data.js
# 5. the rivers on the globe
RV=json.load(open('rivers.json'))
for l in RIVERS:
    p=np.round(np.stack([(l[:,0]+180)*4096/360-.5,(90-l[:,1])*2048/180-.5],1),2)
    RV.append([p.tolist(),[.7,1.15],*(float(v) for v in(p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max()))])
json.dump(RV,open('rivers.json','w'))
def ink(l,w,hh,ox,oy,d,wide):
    a=Image.new('L',(w*4,hh*4));q=[(float(((x+180)*d-ox)*4),float(((90-y)*d-oy)*4)) for x,y in l];dr=ImageDraw.Draw(a);n=len(q)-1
    for j in range(n): dr.line(q[j:j+2],fill=255,width=max(2,round(wide*4*(.6+.4*j/n))),joint='curve')
    return np.asarray(a.resize((w,hh),Image.BOX))/255.
for l in RIVERS:
    for lv in(3,2,1,0):   # the river and the green ground beside it, as in version 27
        d=2048*2**lv/360;sc=2**(lv-3);x0,x1=int((l[:,0].min()+180)*d-20*sc-8),int((l[:,0].max()+180)*d+20*sc+8);y0,y1=int((90-l[:,1].max())*d-20*sc-8),int((90-l[:,1].min())*d+20*sc+8);a=ink(l,x1-x0,y1-y0,x0,y0,d,1.9*sc)[...,None];g=np.clip(gaussian_filter(a[...,0],6*sc)[...,None]*2.2,0,.35)
        for tx in range(x0//2048,x1//2048+1):
            for ty in range(y0//2048,y1//2048+1):
                f=f'../page/t/{lv}_{tx}_{ty}.webp';t=np.asarray(Image.open(f).convert('RGB')).astype('f4').copy();u0,u1,v0,v1=max(x0,tx*2048),min(x1,tx*2048+2048),max(y0,ty*2048),min(y1,ty*2048+2048);b=t[v0-ty*2048:v1-ty*2048,u0-tx*2048:u1-tx*2048];c=(slice(v0-y0,v1-y0),slice(u0-x0,u1-x0))
                b[:]=b*(1-g[c])+np.array([72,96,52])*g[c];b[:]=b*(1-a[c]*.85)+np.array([56,112,118])*a[c]*.85;Image.fromarray(np.clip(np.round(t),0,255).astype('u1')).save(f,quality=86,method=5);print('picture',lv,tx,ty)
