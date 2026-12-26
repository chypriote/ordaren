# The ground between the two rivers north of Nevara gets little rain: dry steppe, not green land. Run once after endlakes.py.
import numpy as np;from scipy import ndimage as nd
z=dict(np.load('base4096.npz'));F=z['F'];LO,LA=np.meshgrid(-180+(np.arange(4096)+.5)*360/4096,90-(np.arange(2048)+.5)*180/2048);q=nd.gaussian_filter(np.random.RandomState(10).randn(2048,4096).astype('f4'),16,mode=('nearest','wrap'));q/=q.std()
r=np.hypot((LO+163)*np.cos(np.radians(LA))/14,(LA-33)/9)+.16*q;w=np.clip((1.15-r)/.4,0,1);F[11]=np.minimum(F[11],F[11]*(1-w)+w*(.21+.025*q)).astype('f4');np.savez('base4096.npz',**z)
