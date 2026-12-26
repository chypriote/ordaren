import sys;import numpy as np;from PIL import Image
W=int(sys.argv[1]);z=np.load(f'base{W}.npz');F=z['F'];h=F[0];H=W//2
g=np.gradient(h);sh=np.clip(.62+(g[0]+g[1])*.0011*W/2048*-1,.1,1.3)
def mix(c,w,k):w=np.clip(w,0,1)[...,None];return c*(1-w)+np.array(k)*w
c=np.ones((H,W,3))*(158,158,96);c=mix(c,(.42-F[11])*4,(196,176,120));c=mix(c,F[3],(52,86,50));c=mix(c,F[9]*.8,(196,172,92));c=mix(c,F[8]*.6,(150,128,92));c=mix(c,(h-1500)/1800,(140,124,108));c=mix(c,F[2]*(h-3300)/900,(246,246,244))
c=mix(c,F[16]*.7,(112,118,66));c=mix(c,F[18]*.6,(136,124,86));c=mix(c,F[19]*.8,(120,112,92));c=mix(c,F[17],(222,184,116));c=mix(c,F[20]*.85,(172,124,88));c=mix(c,F[10]*1.2,(104,84,74));c=mix(c,F[7],(48,42,42));c=mix(c,F[5],(206,184,144));c=mix(c,F[5]*(-1900-h)/500,(236,222,212));c=mix(c,F[1],(66,60,58));c=mix(c,F[6],(226,236,240))
c=c*sh[...,None]*1.45;wt=z['mere']|z['mir']|z['rl']|z['fl'];c[wt]=(70,118,132);c[(F[14]>.5)&(h<-85)]=(44,88,112)
A=z['A'].reshape(H,W);lab=z['lab'].reshape(H,W);r=(A>60000)&(lab<6)&(lab>0)&~wt;c[r]=(74,128,146);c[z['vy'],z['vx']]=(74,128,146)
Image.fromarray(c.clip(0,255).astype('u1')).save('look.png');print(np.bincount(lab.ravel()),np.percentile(A,[50,90,99,99.9]))
