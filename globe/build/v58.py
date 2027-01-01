# Version 58: a new town where two rivers meet, between Frescapi, Pioppoma and Mutripa. Run it once in globe/build, on the files of version 57: python3 v58.py
# Nico chose the place (2027-01-01). The crossroad that stood 24 km away moves into the town, and its inn goes, because the town has beds.
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import check as c,land,ways

NAME,AT,CROSS='Fivegio',(176.57,-10.65),(176.22,-10.46)
run=lambda p:float(ways.kmv(np.array(p[:-1],float),np.array(p[1:],float)).sum())


def main():
    PL,ROADS,V=land.read('places'),land.read('roads'),land.read('villages');G=c.Globe();L=ways.Land(G);here=list(AT)
    i=next(i for i,p in enumerate(PL) if p['n']=='Frescapi')
    PL.insert(i,{**PL[i],'n':NAME,'x':AT[0],'y':AT[1],'h':round(float(G.height(np.array([AT]))[0]))})
    near=lambda p,q:int(ways.kmv(np.array(p,float),np.array(q,float)[None]).argmin())
    def line(r,p,a,b,v,at):
        r.update(a=a,b=b,v=v,p=[[round(float(x),2),round(float(y),2)] for x,y in p]);r['s']=[float(max(10,round(run(r['p'][m:n+1])/10)*10)) for m,n in zip(at,at[1:])];r['km']=float(sum(r['s']))
    r=next(r for r in ROADS if (r['a'],r['b'])==('Frescapi','Pioppoma'));p=r['p'];j=near(p,CROSS)
    cut=lambda a,b:L.road(tuple(a),tuple(b))
    north=p[:j-2]+[list(q) for q in cut(p[j-2],here)][1:] if run(p[:j-1])>30 else None
    south=[list(q) for q in cut(here,p[j+2])]+p[j+3:]
    line(r,north+south[1:],'Frescapi','Pioppoma',[NAME],[0,len(north)-1,len(north)+len(south)-2])
    r=next(r for r in ROADS if (r['a'],r['b'])==('the crossroad','Mutripa'));w=[list(q) for q in cut(here,r['p'][2])]+r['p'][3:];line(r,w,NAME,'Mutripa',[],[0,len(w)-1])
    inn=min(range(len(V)),key=lambda k:c.km((V[k][0]/20,V[k][1]/20),CROSS) if V[k][2]==0 else 9999);assert c.km((V[inn][0]/20,V[inn][1]/20),CROSS)<5;print('inn gone',V.pop(inn))
    land.write('places',PL);land.write('roads',ROADS);land.write('villages',V)


if __name__=='__main__':main()
