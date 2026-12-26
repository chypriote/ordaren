import json,numpy as np,math,sys
from scipy.spatial import cKDTree
sys.path.insert(0,'.')
from patois import M
Z=json.load(open('places.json'));R=json.load(open('rivers.json'));K={M.get(p['n'],p['n']):p for p in Z['places']}
b=np.load('base4096.npz');F=b['F'];H,W=2048,4096
uv=lambda x,y:np.stack([np.cos(np.radians(y))*np.cos(np.radians(x)),np.cos(np.radians(y))*np.sin(np.radians(x)),np.sin(np.radians(y))],-1)
km=lambda a,c:float(np.linalg.norm(uv(*a[:2])-uv(*c[:2]))*3183)
P=[];w=[];idx=[]
for i,r in enumerate(R):
    q=np.array(r[0],float)
    for u,v in zip(q,q[1:]):
        for t in(0,.25,.5,.75): 
            s=u+(v-u)*t;P.append((-180+(s[0]+.5)*360/W,90-(s[1]+.5)*180/H));w.append(r[1][1]);idx.append(i)
P=np.array(P);w=np.array(w);idx=np.array(idx);T=cKDTree(uv(P[:,0],P[:,1]))
T2=cKDTree(uv(*P[w>=2].T));P2=P[w>=2]
wt=b['mere']|b['mir']|b['rl']|b['fl'];yy,xx=np.nonzero(wt);TW=cKDTree(uv(-180+(xx+.5)*360/W,90-(yy+.5)*180/H))
gs=F[9]>.5;yy,xx=np.nonzero(gs);TG=cKDTree(uv(-180+(xx+.5)*360/W,90-(yy+.5)*180/H))
V=np.array([v[:3] for v in Z['vil']],float);TF=cKDTree(uv(*V[V[:,2]==1][:,:2].T));TI=cKDTree(uv(*V[np.isin(V[:,2],(0,11))][:,:2].T))
B=V[V[:,2]==12]
if __name__=='__main__':
    print('name river(any) bigriver lake goodsoil | farm villages within 50/100/150')
    for n in 'Coflens Foscar Campouvre Bandur Bevvig Narmay Vassarn Lirost Benarve Vauquet Durrive Luscet Maigel Galzot Mezzau Zommar Solvano Lumera Madrel Porzate Selmarc Tendelo Bostre Tagnova Valmor'.split():
        p=K[n];u=uv(p['x'],p['y']);d,i=T.query(u);d2,_=T2.query(u);bb=min(km((p['x'],p['y']),(q[0],q[1])) for q in B)
        print(f"{n:10} {p['x']:7.2f} {p['y']:6.2f} riv {d*3183:5.0f} (w{w[i]:.1f} i{idx[i]}) big {d2*3183:5.0f} lake {TW.query(u)[0]*3183:5.0f} soil {TG.query(u)[0]*3183:5.0f} fv",[len(TF.query_ball_point(u,r/3183)) for r in(50,100,150)],'bridge',round(bb))
    print(B)
