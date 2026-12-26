import sys;sys.path[:0]=['/mnt/project-files/audit/tools','/tmp/gw']
import json,io,contextlib
import numpy as np
from g import *
src=open('/mnt/project-files/audit/tools/mk27.py').read().split("S,V,F,B=")[0];exec(src)
Z=json.load(open('/tmp/gw/places.v8.json'));RV=json.load(open('/tmp/gw/rivers.json'))
def around(p,r=1):
    y,x=px(*p);return {(y+a,x+b) for a in range(-r,r+1) for b in range(-r,r+1)}
riv=set()
for r in RV:
    q=np.array(r[0],float)
    for u,v in zip(q,q[1:]):
        for t in(0,.25,.5,.75):
            s=u+(v-u)*t;riv|=around((-180+(s[0]+.5)*360/4096,90-(s[1]+.5)*180/2048),1)
vil=set()
for v in Z['vil']:
    if v[2] in(1,5): vil|=around(v[:2],1)
o={}
def go(n,a,b,disc,k=250,via=()):
    pts=[P(a)]+list(via)+[P(b)];s=[]
    for u,v in zip(pts,pts[1:]):
        q=sm(rt(u,v,disc,k),u,v,4);s+=q[1:] if s else q
    o[n]=[list(map(float,p)) for p in s];print(n,L(s),'max h',max(at(*p)[1] for p in s),s[::4],flush=True)
go('6a',"Mezzau","Galzot",riv|vil)
go('6a2',"Mezzau","Galzot",set())
go('6b',"Maigel","Vauquet",riv|vil)
R61=Z['roads'][61]['p'];q=min(R61,key=lambda p:km(p,P('Quires')));print('nearest 61',q,km(q,P('Quires')))
go('2',"Quires",tuple(q),riv|vil)
json.dump(o,open('/tmp/gw/new9.json','w'))
