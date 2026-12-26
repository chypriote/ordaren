# Version 8, step 5: no lake on the young lava (Nico, 2026-12-26). Run once after v8b.py, before final.py.
import numpy as np;from scipy import ndimage as nd
b=dict(np.load('base4096.npz'));fl=b['fl'];H,W=fl.shape;F=b['F'];lab=b['lab'].reshape(H,W)
m=np.zeros_like(fl);m[int(98*H/180):int(103*H/180),int(244*W/360):int(248*W/360)]=1;m&=fl
g=nd.binary_dilation(m,iterations=3);ring=g&~m
F[0][m]=np.median(F[0][ring]);F[7][g]=np.maximum(F[7][g],np.percentile(F[7][ring],90));lab[m]=np.bincount(lab[ring]).argmax();fl[m]=0
b['lab']=lab.ravel();np.savez('base4096.npz',**b);print('removed',m.sum())
