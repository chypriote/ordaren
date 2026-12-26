import numpy as np,json,time;import water as w;from scipy import ndimage as nd
t=time.time();z=np.load('old0/base4096.npz');F=np.load('F.npy',mmap_mode='r');h=np.load('h1.npy');H,W=h.shape;J=json.load(open('v8.json'))
from v8lib import cells
off=(F[1]>.93)|(F[6]>.6);sea=z['sea'];big=np.zeros((H,W),bool)
big[z['vy'],z['vx']]=1
RV=json.load(open('old0/rivers.json'));lo_old=RV[1][0]
for p in (J['lorn'],J['sarn'],J['zom'],J['out']):
    for c in cells(p): big[c]=1
seed=z['mere']|z['mir']|z['rl']|z['fl']|sea|off|big
cl=np.cos(np.radians(90-(np.arange(H)+.5)*180/H)).astype('f4');cell=180/H*83.3333
f,par,order=w.flood(h.astype('f4'),seed);print('flood',time.time()-t);rec,ds=w.receivers(f,par,H,W,cl,cell)
rain=(np.clip(F[11],.06,2)*(cell*cell*cl[:,None])).astype('f4').ravel();rain[off.ravel()]=0
A=w.accumulate(rec,order,rain);np.savez('flow8.npz',rec=rec,A=A,order=order,big=big);print(time.time()-t)
