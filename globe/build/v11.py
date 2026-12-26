# Version 11: the mining town Rialta with its road to Foscar, and Caldrun as a city along its river up to the mines (2026-12-26).
# Run it once in globe/build, on the files of version 10: python3 v11.py
# It needs only the published page: the heights come from ../page/height.png. It writes places.json, ../page/data.js and the ground pictures ../page/t.
import json,heapq,math,re
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import patois
Z=json.load(open('places.json'));P={p['n']:p for p in Z['places']}
im=np.asarray(Image.open('../page/height.png')).astype(int);h=im[...,0]*256+im[...,1]-4000;wet=np.isin(im[...,2]>>3,(4,5,6,13));H,W=h.shape;DEG=20000/360
R=[-20.93,7.75];F=[P['Tizora']['x'],P['Tizora']['y']]
def km(a,b): return DEG*math.hypot((a[0]-b[0])*math.cos(math.radians((a[1]+b[1])/2)),a[1]-b[1])
cell=lambda q:(int((90-q[1])*H/180),int((q[0]+180)*W/360))
ll=lambda n:[-180+(n[1]+.5)*360/W,90-(n[0]+.5)*180/H]
def way(a,b):
    """the easiest ground from a to b: a climb of 10 m costs as much as 1 km"""
    s,e=cell(a),cell(b);D={s:0};pr={};Q=[(0,s)];seen=set()
    while Q:
        d,n=heapq.heappop(Q)
        if n in seen: continue
        seen.add(n)
        if n==e: break
        for i in(-1,0,1):
            for j in(-1,0,1):
                q=(n[0]+i,n[1]+j)
                if q==n or wet[q]: continue
                t=d+km(ll(n),ll(q))+abs(int(h[q])-int(h[n]))/10
                if t<D.get(q,1e9): D[q]=t;pr[q]=n;heapq.heappush(Q,(t,q))
    p=[e]
    while p[-1]!=s: p.append(pr[p[-1]])
    g=np.array([ll(n) for n in p[::-1]]);k=np.array([.25,.5,.25])
    for _ in range(2): g[1:-1]=np.stack([np.convolve(g[:,i],k,'valid') for i in(0,1)],1)
    g[0]=a;g[-1]=b;return [[round(float(x),2),round(float(y),2)] for x,y in g]
Z['places'].append(dict(n='Rialta',t='mine',k='Mining town at the west rim',o='',x=R[0],y=R[1],h=int(round(h[cell(R)],-1)),l=['Mining','The river to Tidora cuts through the crater rim here, and it washed the ore free.','People dig ore, melt it with charcoal from Tizora, and send it down the river on rafts. The duke of Tizora owns the mines.']))
p=way(F,R);n=round(sum(km(a,b) for a,b in zip(p,p[1:]))/10)*10.
Z['roads'].append(dict(n='',o='',k='r',km=n,a='Tizora',b='Rialta',v=[],s=[n],p=p));print('road',n,'km',len(p),'points')

# Caldrun: the river, the seven places above it and the new farm villages
river=[[(x+.5)*360/4096-180,90-(y+.5)*360/4096] for x,y in json.load(open('rivers.json'))[146][0]][::-1]
far=[0]
for q,r in zip(river,river[1:]): far.append(far[-1]+km(q,r))
upto=lambda d:[q for q,f in zip(river,far) if f<=d]
c=P['Jovana'];C=[c['x'],c['y']]
c.update(t='shore',k='City at a river mouth on the Mere',l=['Loading rafts, melting and forging','The roads from Lirova, Corenna and Lignara meet the river Brunn and the water here. Upriver, the Brunn passes the end of a part of the crater rim, with ore in it.','The city follows both banks of the Brunn for 12 km. People load rafts, melt and forge metal, fish and trade. They dug the river wider and deeper, so boats go up to the rim and down again every day. The lord is under the protection of the count of Boccalt.'])
FARM=[(17.42,4.29),(17.63,4.17),(17.77,4.33),(18.26,4.88),(18.42,5.03),(19.04,5.),(19.7,5.06),(20.42,5.65),(20.68,6.02)]
WORK={14:[(20.72,4.34),(20.38,3.5),(21.95,3.72)],15:[(18.1,4.6),(19.42,4.88),(20.22,5.2)],16:[(21.4,6.25)]}
new=[[x,y,1] for x,y in FARM]+[[x,y,k] for k,l in WORK.items() for x,y in l]
for v in new: assert not wet[cell(v)] and min(km(v,o) for o in Z['vil'])>8,v
old=[v[:2] for v in Z['vil'] if v[2] in(0,1) and km(v,C)<340 and v[0]>C[0]];Z['vil']+=new
net=[C]+old;todo=[v[:2] for v in new]
while todo:
    u,q=min(((u,q) for u in net for q in todo),key=lambda z:km(*z));todo.remove(q);net.append(q);e=[q[1]-u[1],u[0]-q[0]]
    Z['fp'].append([[round(u[0]+(q[0]-u[0])*k+e[0]*.1*math.sin(6*k),2),round(u[1]+(q[1]-u[1])*k+e[1]*.1*math.sin(6*k),2)] for k in(0,.25,.5,.75)]+[list(q)])
# the ground: fields at the new villages and the city, a wider river up to the wood landing, and the houses of the city
rs=np.random.RandomState(11);S=4
x0,x1,y0,y1=16.7,22.2,3.2,6.9
for lv in(3,2,1,0):
    w=2**lv;n=max(1,w//2);d=2048*w/360;G=lambda q,o:((q[0]+180)*d-o[0],(90-q[1])*d-o[1])
    for X in range(int((x0+180)*d//2048),int((x1+180)*d//2048)+1):
        for Y in range(int((90-y1)*d//2048),int((90-y0)*d//2048)+1):
            f=f'../page/t/{lv}_{X}_{Y}.webp';im=Image.open(f).convert('RGB');bx=(max(0,int((x0+180)*d)-X*2048),max(0,int((90-y1)*d)-Y*2048),min(2048,int((x1+180)*d)+1-X*2048),min(2048,int((90-y0)*d)+1-Y*2048))
            g=im.crop(bx);sz=(g.width*S,g.height*S);o=(X*2048+bx[0],Y*2048+bx[1]);pt=lambda q:tuple(v*S for v in G(q,o));r=d*S/DEG
            def layer(draw,blur=0):
                m=Image.new('L',sz);draw(ImageDraw.Draw(m));m=m.filter(ImageFilter.GaussianBlur(blur*r)) if blur else m
                return m.resize(g.size,Image.BOX)
            def fields(D):
                rs=np.random.RandomState(5)
                for q in FARM+[u for i,u in enumerate(upto(34)) if far[i]>13 and i%4==0]:
                    for _ in range(9): a,k=rs.rand()*6.3,rs.rand()*5.5;p=pt(q);p=(p[0]+math.cos(a)*k*r,p[1]+math.sin(a)*k*r);z=(2+rs.rand()*2.4)*r;D.polygon([(p[0]+z*math.cos(t+a)*(1,.7)[i%2],p[1]+z*math.sin(t+a)*(1,.7)[i%2]) for i,t in enumerate((0,1.5,3.1,4.7))],fill=int(120+rs.rand()*110))
            g=Image.composite(Image.new('RGB',g.size,(186,164,90)),g,layer(fields,.5))
            line=lambda km_,wd:lambda D:D.line([pt(q) for q in upto(km_)],fill=255,width=max(1,int(wd*d*S/45.5)),joint='curve')
            g=Image.composite(Image.new('RGB',g.size,(146,92,70)),g,layer(line(14,10),.4).point(lambda v:int(v*.85)))
            g=Image.composite(Image.new('RGB',g.size,(62,112,124)),g,layer(line(304,3.8)))
            im.paste(g,bx[:2]);im.save(f,quality=84,method=5)
json.dump(Z,open('places.json','w'),ensure_ascii=False)
J=lambda x:patois.say(json.dumps(x,ensure_ascii=False,separators=(',',':')))
s=open('../page/data.js').read()
for k,n in(('places','PLACES'),('roads','ROADS')): s=re.sub(r'const %s=.*?;\n'%n,lambda m:f'const {n}={J(Z[k])};\n',s,count=1,flags=re.S)
s=re.sub(r'const VILLAGES=.*?;\n',lambda m:'const VILLAGES='+J([[round(a*20),round(b*20),t] for a,b,t in Z['vil']])+';\n',s,count=1,flags=re.S)
def steps(p):  # like dl in pack.py: whole steps of 0.01 degree
    q=[[round(a*100),round(b*100)] for a,b in p];o=list(q[0])
    for a,b in zip(q,q[1:]): o+=[(b[0]-a[0]+18000)%36000-18000,b[1]-a[1]]
    return o
s=re.sub(r'const PATHS=.*?;\n',lambda m:'const PATHS='+J([steps(p) for p in Z['fp']])+';\n',s,count=1,flags=re.S)
V=json.loads(re.search(r'const RIVERS=(.*?);\n',s,re.S)[1]);V.append(dict(n='Brunn',q=[[round(math.radians(a),5),round(math.radians(b),5)] for a,b in river[::4]]))
s=re.sub(r'const RIVERS=.*?;\n',lambda m:'const RIVERS='+J(V)+';\n',s,count=1,flags=re.S)
assert s.count('about 550,000, with Mirova')==1;s=s.replace('about 550,000, with Mirova','about 570,000, with Mirova')
open('../page/data.js','w').write(s)
