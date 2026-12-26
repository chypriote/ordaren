import sys,numpy as np,importlib
m=importlib.import_module(sys.argv[1]);H,W=2048,4096
x=slice(1848,2248);y=slice(824,1144)
lon=-180+(np.arange(W)[x]+.5)*360/W;lat=90-(np.arange(H)[y]+.5)*180/H
import inspect;print(inspect.getsource(m.grid)[:900])
g=m.shape(lon,lat,m.volcanoes(),0)
np.save('isl_'+sys.argv[1]+'.npy',np.asarray(g[0]))
