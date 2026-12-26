# A big river that ends in a tiny lake gets a lake of the right size. Run after "final.py rivers", then run "final.py rivers" again.
import numpy as np,json;from scipy import ndimage as nd
z=dict(np.load('base4096.npz'));h=z['F'][0];rl=z['rl'].copy();wt=z['mere']|z['mir']|z['fl'];LO,LA=np.meshgrid(-180+(np.arange(4096)+.5)*360/4096,90-(np.arange(2048)+.5)*180/2048)
q=nd.gaussian_filter(np.random.RandomState(9).randn(2048,4096).astype('f4'),7,mode=('nearest','wrap'));q/=q.std();lab=z['lab'].reshape(2048,4096)
for p,w,*_ in json.load(open('rivers.json'))[3:]:
    if w[1]<2.75: continue
    x,y=int(p[-1][0])%4096,min(2047,int(p[-1][1]));
    if lab[y,x]!=4 or z['F'][5][y,x]>.3: continue
    if (rl|wt)[max(0,y-14):y+15,max(0,x-14):x+15].sum()>170: continue
    dd=np.hypot(LA-LA[y,x],((LO-LO[y,x]+540)%360-180)*np.cos(np.radians(LA[y,x])));r=.62+.35*(w[1]-2.75)
    m=(dd*(1+.33*q)<r)&(h<h[y,x]+90);l,n=nd.label(m|(dd<.12));m=l==l[y,x];rl|=m;h[m]=np.minimum(h[m],h[y,x]);print(round(LO[y,x],1),round(LA[y,x],1),round(w[1],2),int(m.sum()))
z['rl']=rl;np.savez('base4096.npz',**z)
