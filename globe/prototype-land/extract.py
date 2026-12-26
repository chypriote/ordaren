"""PROTOTYPE. Cuts five pieces of 640 x 640 km out of the globe and writes spots.js. Needs numpy, scipy, Pillow, numba. Run it in this folder."""
import json,math,sys,io,base64,numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0,'../build')
from v8lib import fwd
from world import volcanoes
RM=20000/2/math.pi*1000;D=math.pi/180;HALF=320000.;N=512;M=96
S=open('../page/data.js').read();g=lambda n:json.JSONDecoder().raw_decode(S[S.index('const '+n+'=')+len(n)+7:])[0]
P,R,V,Q=g('PLACES'),g('ROADS'),g('VILLAGES'),g('PATHS')
im=np.asarray(Image.open('../page/height.png').convert('RGB')).astype(int);h=(im[...,0]*256+im[...,1]-4000).astype('f4');c=im[...,2]>>3
T=Image.new('RGB',(16384,8192))
for x in range(8):
    for y in range(4): T.paste(Image.open(f'../page/t/3_{x}_{y}.webp').convert('RGB'),(x*2048,y*2048))
T=np.asarray(T);RV=json.load(open('../build/rivers.json'))
vv=volcanoes();vx=fwd(vv[:,0],vv[:,1])
SPOTS=[('crevices',-66.2,15.2),('volcano',53.74,-22.31),('forest',3.,25.5),('mere',-12.25,14.62),('hills',-12.,-26.)]
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def png(a,**k):
    o=io.BytesIO();Image.fromarray(a).save(o,**k);return base64.b64encode(o.getvalue()).decode()
out={}
for n,lo,la in SPOTS:
    cs=math.cos(la*D);loc=lambda x,y:[round((x-lo)*D*RM*cs),round((y-la)*D*RM)];ins=lambda p,m=1.:max(abs(p[0]),abs(p[1]))<HALF*m
    def samp(a,k,order):
        e=(-HALF+(np.arange(k)+.5)*2*HALF/k);E,Nn=np.meshgrid(e,e[::-1]);W=a.shape[1];x=(lo+E/RM/D/cs+180)/360*W-.5;y=(90-(la+Nn/RM/D))/180*a.shape[0]-.5
        return nd.map_coordinates(a,[y,x],order=order,mode='nearest')
    col=np.stack([samp(T[...,i].astype('f4'),N,1) for i in range(3)],-1).clip(0,255);r,gg,b=[col[...,i] for i in range(3)]
    ck=samp(c,N,0);hh=samp(h,M,3);cm=samp(c,M,0)
    near=lambda m,k:nd.binary_dilation(m,iterations=k)
    blue=(b>gg)&(b>r*1.25);mud=(r>gg*1.03)&(b>70)&(b<gg)&(gg>95)
    inl=(ck==4)|(ck==13);mere=np.zeros_like(blue)
    if inl.any():
        mere=(blue|mud)&near(inl,6);mere=nd.binary_opening(nd.binary_closing(mere,iterations=3),iterations=3);l,k=nd.label(mere);z=np.bincount(l.ravel());z[0]=0;mere=np.isin(l,np.where(z>400)[0]);mere=~nd.binary_opening(~mere,iterations=1);l,k=nd.label(~mere);z=np.bincount(l.ravel());z[0]=9e6;mere|=np.isin(l,np.where(z<260)[0])&~mere
    lake=nd.binary_opening(blue&~near(mere,2),iterations=2);lake=nd.binary_dilation(lake,iterations=1)
    wat=mere|lake;sd=(nd.distance_transform_edt(wat)-nd.distance_transform_edt(~wat));sd=nd.gaussian_filter(sd,.9)
    lab,k=nd.label(lake);lev=[0];hb=samp(h,N,1)
    for i in range(1,k+1): m=lab==i;ring=near(m,5)&~near(m,1);lev.append(int(np.percentile(hb[ring],15))-6)
    idn=nd.distance_transform_edt(~wat,return_distances=False,return_indices=True);who=np.where(mere,0,lab)[idn[0],idn[1]].clip(0,255)
    fo=np.clip((132-r)/46,0,1)*np.clip((gg-r)/16,0,1)*np.clip((gg-b)/18,0,1);fo=nd.gaussian_filter(fo*~wat,.7)
    mudd=nd.gaussian_filter((mere&~blue).astype('f4'),1.6)
    mk=np.stack([np.clip(128+sd*4,0,255),fo*255,who,mudd*255],-1).astype('u1')
    rv=[]
    for p,w,*_ in RV:
        q=[loc(((x+.5)/4096*360-180-lo+540)%360-180+lo,90-(y+.5)/2048*180) for x,y in p]
        s=[];
        for a in q+[None]:
            if a and ins(a,1.05): s.append(a)
            else:
                if len(s)>2: rv.append([round(float(w[1]),2),s])
                s=[]
    rd=[]
    for t in R:
        s=[]
        for a in [loc(*p) for p in t['p']]+[None]:
            if a and ins(a,1.3): s.append(a)
            else:
                if len(s)>1: rd.append([t['k'],t['n'],s])
                s=[]
    for p in Q:
        x,y=p[0],p[1];s=[(x,y)]
        for a,bb in zip(p[2::2],p[3::2]): x+=a;y+=bb;s.append((x,y))
        s=[loc(a/100,bb/100) for a,bb in s]
        if ins(s[0]) and ins(s[-1]): rd.append(['q','',s])
    vl=[[*loc(v[0]/20,v[1]/20),v[2]] for v in V];vl=[v for v in vl if ins(v)]
    pl=[[*loc(p['x'],p['y']),p['n'],p['t']] for p in P];pl=[p for p in pl if ins(p)]
    vo=[[*loc(float(a),float(v[1])),round(float(v[2])*55560),round(float(v[3])),int(v[4])] for a,v in zip(vx,vv)];vo=[v for v in vo if ins(v,1.2)]
    out[n]=dict(lo=lo,la=la,h=b64(np.round(hh).astype('<i2')),c=b64(cm.astype('u1')),lev=lev,col=png(col.astype('u1'),format='WEBP',quality=82),mask=png(mk[...,:3],format='PNG',optimize=True),mud=png(mk[...,3],format='PNG',optimize=True),riv=rv,road=rd,vil=vl,pl=pl,vol=vo)
    print(n,'rivers',len(rv),'roads',len(rd),'vil',len(vl),'places',[p[2] for p in pl],'volc',len(vo),'lakes',k,'kb',len(json.dumps(out[n]))//1024,sorted(vl,key=lambda v:math.hypot(v[0],v[1]))[:5])
    Image.fromarray(np.vstack([np.hstack([col.astype('u1'),mk[...,:3]]),np.hstack([np.repeat(mk[...,3:],3,2),np.repeat((mere*255+lake*120).astype('u1')[...,None],3,2)])])).save(f'/tmp/w/x_{n}.jpg')
open('spots.js','w').write('window.SPOTS='+json.dumps(out,separators=(',',':')))
