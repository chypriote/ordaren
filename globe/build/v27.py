# Version 27: a small river at Solvano (2026-12-27).
# Run it once in globe/build, on the files of version 26: python3 v27.py ; then it needs nothing else, because page/data.js holds only the rivers with a name.
# It comes from the wooded hills in the south-east, where the rain of the lake falls. The ground falls along the line all the way: north behind the edge of the hills, past the farm village at 155.2 W 0.55 N, then west down the slope and into the lake beside the city.
import json,math
import numpy as np
from PIL import Image,ImageDraw
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter,gaussian_filter1d,map_coordinates
WAY=[(-154.98,-.74),(-155.08,-.52),(-155.09,-.2),(-155.16,.1),(-155.1,.36),(-155.13,.56),(-155.25,.66),(-155.45,.62),(-155.62,.67),(-155.76,.57),(-155.87,.585),(-155.95,.57)]
D=20000/360;l=np.array(WAY);d=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))];n=int(d[-1]/.02);l=PchipInterpolator(d,l)(np.linspace(0,d[-1],n+1))
rs=np.random.RandomState(27);wind=np.stack([gaussian_filter1d(rs.randn(n+1),4)*.05+gaussian_filter1d(rs.randn(n+1),1.6)*.012 for _ in(0,1)],1);l+=wind*np.minimum(1,np.minimum(np.arange(n+1),np.arange(n,-1,-1))/8)[:,None]
im=np.asarray(Image.open('../page/height.png'));h=im[...,0]*256.+im[...,1]-4000;k=im.shape[1]/360;z=map_coordinates(h,[(90-l[:,1])*k-.5,(l[:,0]+180)*k-.5],order=1)
print('km',round(float(np.hypot(*np.diff(l,axis=0).T).sum()*D)),'heights, m',z[::8].round().astype(int).tolist(),'most that it would go up, m',round(float((z-np.minimum.accumulate(z)).max())))
RV=json.load(open('rivers.json'));p=np.round(np.stack([(l[:,0]+180)*4096/360-.5,(90-l[:,1])*2048/180-.5],1),2)
RV.append([p.tolist(),[.7,1.15],*(float(v) for v in(p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max()))]);json.dump(RV,open('rivers.json','w'))
def ink(w,hh,ox,oy,d,wide):
    a=Image.new('L',(w*4,hh*4));q=[(float(((x+180)*d-ox)*4),float(((90-y)*d-oy)*4)) for x,y in l];dr=ImageDraw.Draw(a)
    for i in range(n): dr.line(q[i:i+2],fill=255,width=max(2,round(wide*4*(.6+.4*i/n))),joint='curve')
    return np.asarray(a.resize((w,hh),Image.BOX))/255.
for lv in(3,2,1,0):   # the river and the green ground beside it, in the colors of version 20
    d=2048*2**lv/360;s=2**(lv-3);x0,x1=int((l[:,0].min()+180)*d-20*s-8),int((l[:,0].max()+180)*d+20*s+8);y0,y1=int((90-l[:,1].max())*d-20*s-8),int((90-l[:,1].min())*d+20*s+8);a=ink(x1-x0,y1-y0,x0,y0,d,1.9*s)[...,None];g=np.clip(gaussian_filter(a[...,0],6*s)[...,None]*2.2,0,.35)
    for tx in range(x0//2048,x1//2048+1):
        for ty in range(y0//2048,y1//2048+1):
            f=f'../page/t/{lv}_{tx}_{ty}.webp';t=np.asarray(Image.open(f).convert('RGB')).astype('f4').copy();u0,u1,v0,v1=max(x0,tx*2048),min(x1,tx*2048+2048),max(y0,ty*2048),min(y1,ty*2048+2048);b=t[v0-ty*2048:v1-ty*2048,u0-tx*2048:u1-tx*2048];c=(slice(v0-y0,v1-y0),slice(u0-x0,u1-x0))
            b[:]=b*(1-g[c])+np.array([72,96,52])*g[c];b[:]=b*(1-a[c]*.85)+np.array([56,112,118])*a[c]*.85;Image.fromarray(np.clip(np.round(t),0,255).astype('u1')).save(f,quality=86,method=5);print('picture',lv,tx,ty)
