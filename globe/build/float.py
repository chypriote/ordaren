# Floating paths between near islands of the Mere (version 10)
import json,wood
from wood import *
wood.C=np.where(~w,1.6,np.where(m<140,1.,4.))
PP={M.get(p['n'],p['n']):(p['x'],p['y']) for p in Z['places']}
LL=lambda p:sum(km(a,c) for a,c in zip(p,p[1:]))
def way(*pts):
    p=[]
    for a,c in zip(pts,pts[1:]): q=rt(a,c);p+=q if not p else q[1:]
    n=0
    for u,v in zip(p,p[1:]):
        k=max(1,int(km(u,v)/2))
        for t in range(k):
            y,x=cell((u[0]+(v[0]-u[0])*t/k,u[1]+(v[1]-u[1])*t/k));n+=km(u,v)/k*bool(w[y,x] and m[y,x]>130)
    print(round(LL(p)),'km, over water at low tide',round(n));return p
o=dict(porzate=way(PP['Porzate'],PP['Caldrun']),madrel=way(PP['Madrel'],(-7.69,8.39)),tendelo=way(PP['Tendelo'],(-14.81,-.22),(-12.44,.04)),west=way((-14.81,-.22),(-14.55,1.75)))
json.dump(o,open('float.json','w'))
