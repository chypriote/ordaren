import numpy as np,time,shutil,re,sys
s=open('world.py').read();a="*(1-.95*math.exp(-((la+2+n2*3)/4.5)**2))";assert s.count(a)==1
open('world8.py','w').write(s.replace(a,'').replace('cache=True','cache=False'))
t=time.time()
import world as A,world8 as B
lon,lat=A.grid(4096);j=slice(900,1250);v=A.volcanoes()
f=A.shape(lon,lat[j],v,0);print(time.time()-t);g=B.shape(lon,lat[j],v,0);print(time.time()-t)
np.savez_compressed('hl.npz',dh=(g[0]-f[0]).astype('f4'),hl=g[19],y0=900);d=g[0]-f[0];k=np.unravel_index(d.argmax(),d.shape);print(d.max(),lon[k[1]],lat[j][k[0]],(d>100).sum(), 'other', [float(np.abs(g[i]-f[i]).max()) for i in range(26)])
