# PROTOTYPE for issue 255 (throwaway): where does the land give a cause for a town? Region: Bandur, Girest, Mezzau.
# Throwaway. Run: python globe/prototype-255/pick.py (needs numpy, scipy, Pillow)
import re,json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.spatial import cKDTree
sys.path.insert(0,__file__.rsplit('/',2)[0] if '/' in __file__ else '..');import check as c
from pathlib import Path
HERE=Path(__file__).parent;Gd=str(HERE.parent);G=c.Globe(Gd);L=c.Land(G)
d=open(Gd+'/page/data.js').read()
P=lambda n:json.loads(re.search(r'const %s=(.*?);\n'%n,d,re.S)[1])
R=P('ROADS');PL=P('PLACES')
stops=[p for p in PL if p['t'] in ('farm','town','shore','stilt','mine','knight','fort')]
rows=[np.array(r[0],float) for r in json.loads(open(Gd+'/build/rivers.json').read()) if len(r[0])>1]
rl=[c.dense(np.stack([(q[:,0]+.5)*360/4096-180,90-(q[:,1]+.5)*180/2048],1),3.)[0] for q in rows]
rid=np.repeat(np.arange(len(rl)),[len(q) for q in rl]);allr=np.concatenate(rl);rt=cKDTree(c.xyz(allr))
ROADS=[(28,'Girest','Bandur'),(36,'Girest','Mezzau'),(105,'Bandur','Mezzau')]
out=[];chosen=[]
for i,frm,to in ROADS:
    r=R[i];q,t=c.dense(r['p']);u=c.xyz(q)
    def at(n):
        p=G.at(n);return int(np.linalg.norm(u-c.xyz(p)[0],axis=1).argmin())
    a,b=sorted((at(frm),at(to)));q,t,u=q[a:b+1],t[a:b+1]-t[a],u[a:b+1]
    look=L.look(q,others=[G.at(p['n']) for p in stops]);h=G.height(q)
    wat=rt.query(u)[0];near=rt.query_ball_point(u,18)
    meet=np.array([len(set(rid[n]))>1 for n in near])
    cause={}
    def add(k,w,why):
        if k not in cause or cause[k][0]<w:cause[k]=(w,why)
    def runs(mask):
        s=None
        for k,m in enumerate([*mask,False]):
            if m and s is None:s=k
            elif not m and s is not None:yield s,k-1;s=None
    for s,e in runs(meet): add((s+e)//2,3,'two rivers meet')
    for k in range(len(q)-1):  # the road crosses a river
        d1=q[k+1]-q[k]
        for j in rt.query_ball_point((u[k]+u[k+1])/2,8):
            if j+1<len(allr) and rid[j+1]==rid[j]:
                p0,d2=allr[j],allr[j+1]-allr[j];den=d1[0]*d2[1]-d1[1]*d2[0]
                if den:
                    s=((p0-q[k])[0]*d2[1]-(p0-q[k])[1]*d2[0])/den;v=((p0-q[k])[0]*d1[1]-(p0-q[k])[1]*d1[0])/den
                    if 0<=s<1 and 0<=v<1: add(k,2.5 if G.wide and L.wide.query(u[k])[0]<=12 else 1.6,'the road crosses the river')
    for line in rl:
        for end,why,w in((line[0],'the head of a river',2),(line[-1],'a side river comes in',2)):
            dd=np.linalg.norm(u-c.xyz(end)[0],axis=1)
            if dd.min()<30:add(int(dd.argmin()),w,why)
    for s,e in runs(wat<12):
        if t[e]-t[s]>60:
            if s>0 and t[s]-t[max(0,s-12)]>=55 and (wat[max(0,s-12):s]>=12).all(): add(s,2,'first river water after a dry stretch')
            if e<len(q)-1 and (wat[e+1:e+13]>=12).all(): add(e,2,'last river water before a dry stretch')
    for s,e in runs(np.array([f['defense']>=.12 for f in look])): add(max(range(s,e+1),key=lambda k:look[k]['defense']),2,'a river bend that protects')
    climb=np.array([h[min(len(q)-1,k+12)]-h[k] for k in range(len(q))])
    for s,e in runs(np.abs(climb)>150):
        add(s if climb[s]>0 else min(len(q)-1,e+12),1.8,'the foot of a climb')
    cand=sorted(k for k in cause if 90<t[k]<t[-1]-90)
    on=[t[int(np.linalg.norm(u-c.xyz([p['x'],p['y']])[0],axis=1).argmin())] for p in stops+chosen if np.linalg.norm(u-c.xyz([p['x'],p['y']])[0],axis=1).min()<40]
    fixed=sorted(set([0.,float(t[-1])]+[float(x) for x in on]))
    for x,y in zip(fixed,fixed[1:]):
        ks=[k for k in cand if x+90<t[k]<y-90]
        val={k:cause[k][0]+.6*(look[k]['score_10']-5.5)-2.2 for k in ks}
        cost=lambda a,b:(max(0,b-a-260)/80)**2
        best={}
        for k in ks:
            opts=[(-cost(x,t[k]),[])]+[(best[j][0]-cost(t[j],t[k]),best[j][1]) for j in best if t[k]-t[j]>=140]
            s,path=max(opts,key=lambda o:o[0]);best[k]=(s+val[k],path+[k])
        _,path=max([(best[k][0]-cost(t[k],y),best[k][1]) for k in best]+[(-cost(x,y),[])],key=lambda o:o[0])
        for k in path:
            p=dict(road=r['n'] or 'the Bandur road',x=round(float(q[k][0]),2),y=round(float(q[k][1]),2),why=cause[k][1],km=round(float(t[k])),score=round(look[k]['score_10'],1))
            chosen.append(p);out.append(p)
    full=sorted(set(fixed+[float(t[k]) for k in cand if any(p['x']==round(float(q[k][0]),2) and p['y']==round(float(q[k][1]),2) for p in chosen)]))
    print(frm,'-',to,round(t[-1]),'km. Gaps (days):',[round((b-a)/30) for a,b in zip(full,full[1:])])
for n,p in enumerate(out,1):p['n']=n;print(n,p['road'],p['km'],p['y'],p['x'],p['why'],p['score'])
# picture
BOX=(78,110,9,32);S=2048/45
W,H=int((BOX[1]-BOX[0])*S),int((BOX[3]-BOX[2])*S)
im=Image.new('RGB',(W,H))
for tx in range(8):
    for ty in range(4):
        lon,lat=-180+45*tx,90-45*ty
        if lon<BOX[1] and lon+45>BOX[0] and lat>BOX[2] and lat-45<BOX[3]:
            im.paste(Image.open(Gd+'/page/t/3_%d_%d.webp'%(tx,ty)).convert('RGB'),(int((lon-BOX[0])*S),int((BOX[3]-lat)*S)))
xy=lambda q:((q[0]-BOX[0])*S,(BOX[3]-q[1])*S)
D=ImageDraw.Draw(im,'RGBA')
for q in rl:
    if ((q[:,0]>BOX[0])&(q[:,0]<BOX[1])).any():D.line([xy(p) for p in q],fill=(50,110,190),width=3)
for r in R:
    if r['k'] in('r','w'):
        for w,col in((8,(255,255,255,210)),(3,(90,50,30))):D.line([xy(p) for p in r['p']],fill=col,width=w)
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
for p in PL:
    if p['t'] in ('farm','town','knight','fort') and BOX[0]<p['x']<BOX[1] and BOX[2]<p['y']<BOX[3]:
        x,y=xy((p['x'],p['y']));D.ellipse([x-13,y-13,x+13,y+13],fill=(20,20,20),outline='white',width=3)
        D.text((x-30,y+16) if p['n']=='Bilarga' else (x+18,y-16),p['n'],font=F(28),fill='white',stroke_width=4,stroke_fill='black')
for p in out:
    x,y=xy((p['x'],p['y']));D.ellipse([x-16,y-16,x+16,y+16],fill=(200,35,35),outline='white',width=3)
    D.text((x,y),str(p['n']),font=F(19),fill='white',anchor='mm')
D.line([(30,H-40),(30+150/c.DEG*S,H-40)],fill='white',width=6);D.text((30,H-80),'150 km = 5 days',font=F(24),fill='white',stroke_width=3,stroke_fill='black')
im.save(HERE/'region.jpg',quality=90);print(im.size)
