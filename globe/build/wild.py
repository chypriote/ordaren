# The wild part of the good soil: fields only next to the villages, and small-tree woods, grass, steppe, reed marsh,
# and three strange places (sunk rows, walking meadow, king's ditches). Used by final.py.
import numpy as np,json,math;from scipy import ndimage as nd;from scipy.spatial import cKDTree;from PIL import Image,ImageDraw
from water import path
W=16384;H=8192;B=4096;KD=20000/360.
def uv(lo,la): lo=np.radians(lo);la=np.radians(la);return np.stack([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)],-1)
def cell(lo,la): return min(2047,max(0,int((90-la)*2048/180))),int((lo+180)*4096/360)%4096
P=None
def prepare(b,riv):
    global P
    F=b['F'];S=F[9];Z=json.load(open('places.json'));no=('soren','ruin','enclave','fall','fort','knight','post')
    v=np.array([q[:2] for q in Z['vil'] if q[2] in(1,2,5)]);t=np.array([[p['x'],p['y']] for p in Z['places'] if p['t'] not in no]);rs=np.random.RandomState(31)
    im=Image.new('L',(B,2048));dr=ImageDraw.Draw(im)
    for p in riv:
        for o in(0,B,-B): dr.line([(x+o,y) for x,y in p[0][::2]],fill=int(min(255,90+p[1][1]*45)))
    g=np.asarray(im,'f4')/255;P_riv=np.maximum.reduce([np.exp(-(nd.distance_transform_edt(g<t)/r_)**2)*k for t,r_,k in((.3,1.5,.7),(.65,2.4,.85),(.85,3.6,1))])
    P=dict(riv=np.concatenate([P_riv[:,-8:],P_riv,P_riv[:,:8]],1).astype('f4'),tv=cKDTree(uv(v[:,0],v[:,1])),tt=cKDTree(uv(t[:,0],t[:,1])));al=np.concatenate([v,t]);tree=cKDTree(uv(al[:,0],al[:,1]))
    far=lambda lo,la:float(tree.query(uv(lo,la))[0])*3183
    # rivers that end in the great lake
    l,_=nd.label(b['fl']);y,x=cell(-160,1);k=l[y,x];d=nd.distance_transform_edt(l!=k)
    P['mouth']=[(-180+(p[0][-1][0]%B+.5)*360/B,90-(p[0][-1][1]+.5)*180/2048,p[1][1]) for p in riv if d[min(2047,int(p[0][-1][1])),int(p[0][-1][0])%B]<9 and p[1][1]>1.2];P['lake']=l==k
    # sunk rows: old lava tubes run away from the lava, down the slope
    dl=nd.distance_transform_edt(F[7]<.5);sl=nd.gaussian_filter(dl,14);gy,gx=np.gradient(sl);ys,xs=np.where((S>.55)&(dl>22)&(dl<170)&(nd.maximum_filter(F[10],15)<.05));L=[]
    ok=(-180+(xs+.5)*360/B>70)&(-180+(xs+.5)*360/B<125);ys,xs=ys[ok],xs[ok]
    T=0
    while T<44:
        i=rs.randint(len(ys));y,x=float(ys[i]),float(xs[i])
        if far(-180+x*360/B,90-y*180/2048)<26: continue
        a=math.atan2(gy[int(y),int(x)],gx[int(y),int(x)])+rs.randn()*.3;p=[(x,y)];n=rs.randint(22,60)
        for _ in range(n):
            a+=rs.randn()*.13;x+=math.cos(a)*.7;y+=math.sin(a)*.7
            if S[min(2047,int(y)),int(x)%B]<.25 or P_riv[min(2047,int(y)),int(x)%B]>.4: break
            p.append((x,y))
        if len(p)<18: continue
        T+=1
        q=0  # the roof still stands between two holes
        while q<len(p)-2: e=q+rs.randint(4,13);L.append(p[q:e]);q=e+rs.randint(0,3)
    P['rows']=L;rs=np.random.RandomState(77)
    # king's ditches: wet old fields of Estevarre, far from the villages of today
    c=[(-155.8,.6),(-163,-9),(-127,10.6),(-90.5,-3.5),(-167,12.5),(-107,5),(-93.4,6.4)];ys,xs=np.where((S>.5)&(F[11]>.2)&(P_riv>.25)&(nd.distance_transform_edt(~P['lake'])>9));lo=-180+(xs+.5)*360/B;ok=(lo<-70)|(lo>178);ys,xs,lo=ys[ok],xs[ok],lo[ok];la=90-(ys+.5)*180/2048;K=[]
    for _ in range(60000):
        i=rs.randint(len(ys));q=(lo[i],la[i])
        if min(math.hypot(q[0]-a,q[1]-o) for a,o in c)>10 or far(*q)<34 or any(math.hypot(q[0]-k[0],q[1]-k[1])<3.2+2*rs.rand() for k in K): continue
        K.append((q[0],q[1],(.55+.5*rs.rand()),rs.rand()*3.14))
        if len(K)>15: break
    P['ditch']=K;json.dump(dict(rows=[[round(-180+p[0][0]*360/B,1),round(90-p[0][1]*180/2048,1)] for p in L],ditch=[[round(float(a),1) for a in k[:2]] for k in K],mouth=[[round(float(a),1) for a in k[:2]] for k in P['mouth']]),open('wild.json','w'))
def near(lon,lat):
    g=np.meshgrid(np.radians(lon),np.radians(lat));q=np.stack([np.cos(g[1])*np.cos(g[0]),np.cos(g[1])*np.sin(g[0]),np.sin(g[1])],-1).astype('f4').reshape(-1,3);sh=(len(lat),len(lon))
    return [np.minimum(t.query(q,distance_upper_bound=.03,workers=1)[0]*6366/2,95).reshape(sh).astype('f4') for t in(P['tv'],P['tt'])]
def rows(xs,ys):
    S=3;im=Image.new('L',(len(xs)*S,len(ys)*S));d=ImageDraw.Draw(im);s=W/B
    for p in P['rows']:
        q=[(((x+.5)*s-xs[0])*S,((y+.5)*s-ys[0])*S) for x,y in p]
        if max(a for a,_ in q)<0 or min(a for a,_ in q)>im.width or max(a for _,a in q)<0 or min(a for _,a in q)>im.height: continue
        R=np.random.RandomState(int(abs(p[0][0]*37+p[0][1]*101))%99991);a=np.array(q);t=np.linspace(0,len(a)-1,len(a)*3);a=np.stack([np.interp(t,range(len(a)),a[:,i]) for i in(0,1)],1);a+=nd.gaussian_filter1d(R.randn(*a.shape),1.5,axis=0)*3.4
        w=2+4.2*np.abs(np.sin(np.linspace(.35,2.8,len(a))))*(.6+.8*R.rand())+nd.gaussian_filter1d(R.randn(len(a)),1)*1.6  # some holes are wide, others are a crack
        for (x,y),k in zip(a,w): k=max(1.3,k);d.ellipse([x-k,y-k,x+k,y+k],fill=255)
    return np.asarray(im.resize((len(xs),len(ys)),Image.BOX),'f4')/255
def paint(c,mix,I,J,S,wet,low,d,lon,lat,xs,ys,rel,cond,gal,wt):
    """c: ground colours. Returns the colours and the mask of what changed."""
    n,q=d[0],d[4];dv,dt=near(lon,lat);C=lambda a:np.clip(a,0,1);wob=1+n*.5+q*.25
    f=np.maximum(C(1.5-dv/(6.5*wob)),C(1.5-dt/(13*wob)));f=f*np.maximum(S>.12,cond)       # fields
    clear=np.maximum(np.exp(-(dv/21)**2),np.exp(-(dt/34)**2));w=S*(1-f)                    # near a village the wood was cut long ago
    gv=C((n*.9+q*1.1+low*.3-.05)*1.6)
    c=mix(c,w*.6*C(.7+low*.3),(136,146,78))
    c=mix(c,w*C((.30-wet+n*.06)*5)*.75,(182,166,104))                                       # steppe
    r=C((wet-.24)*5);rv=J(P['riv']);wood=w*np.maximum((1-clear)*r*C(.66+low*.65),(1-.7*clear)*C(rv*1.4-.25)*C(.8+low*.3)*C(.4+wet*2))
    c=mix(c,wood*(.35+gv*.6),(72,102,52));c=mix(c,wood*C(q*.9+n*.4),(50,80,42));c=mix(c,wood*C(-n*.9-q*.5-.1)*.6,(140,148,84))
    m=w*C(rv*1.7-.35)*C(1.25-rel/13)*C((n*.8-low*.5+q*.5)*2.2)*C(wet*4)                    # reed marsh
    c=mix(c,m*.85,(98,122,84));c=mix(c,m*C(q*2.4-.25),(62,96,98))
    for a,o,r_,an in P['ditch']:                                                            # the old fields of Estevarre
        cl=math.cos(math.radians(o));x=((lon-a+540)%360-180)*cl;y=lat-o
        if np.abs(x).min()>2 or np.abs(y).min()>2: continue
        X,Y=np.meshgrid(x,y);e=np.hypot(X*math.cos(an)+Y*math.sin(an),1.5*(Y*math.cos(an)-X*math.sin(an)))/r_;k=C((1.15-e+n*.7+q*.25)*1.9)*(S>.1)*(1-f)
        k=k*C(.75+low*.25);v=(Y*math.cos(an)-X*math.sin(an))*KD;u=(X*math.cos(an)+Y*math.sin(an))*KD;t=np.sin(v/1.5+n*2.2+low*.5);z=np.sin(u/4.1+q*2+n*2)  # rows that time broke
        c=mix(c,k*.7,(92,114,64));c=mix(c,k*C(.45+gv*.7)*.6,(60,90,50));c=mix(c,k*C(t*1.7-.5)*C(1.15+q*1.8+n*.8),(38,64,42));c=mix(c,k*C(z*2-1.35)*C(.5+q*2),(38,64,42));c=mix(c,k*C(-t*1.6-.75)*C(.35+q*1.9),(64,98,100))
    s=rows(xs,ys)*C(.95+q*.8);h=C(nd.gaussian_filter(s,3.2)*3.6);c=mix(c,h*C(.35+q*1.3+n*.4),(62,92,48));c=mix(c,s*.85,(30,54,42));c=mix(c,s*C(q*1.8-.2)*.8,(52,86,48))
    pal=np.array([(196,170,90),(182,166,86),(164,158,80),(205,182,104),(146,150,74)],'f4');fp=np.select([d[3]<.25,d[3]<.5,d[3]<.72,d[3]<.88],[0,1,2,3],4)
    k=(C(f*1.5+n*.3-.15)*.9)[...,None];c=c*(1-k)+pal[fp]*(1+.16*q+.16*n)[...,None]*k
    return c,C(nd.gaussian_filter(np.maximum(C(S*6),np.maximum(cond,f>0)).astype('f4'),6)*2.5)
def meadow(c,mix,d,lon,lat,wt):
    """grass that floats on the great lake at the river mouths"""
    n,q=d[0],d[4];M=0
    for a,o,w in P['mouth']:
        x=((lon-a+540)%360-180)*math.cos(math.radians(o));y=lat-o
        if np.abs(x).min()>3 or np.abs(y).min()>3: continue
        X,Y=np.meshgrid(x,y);M=np.maximum(M,np.exp(-(np.hypot(X,Y)/(.55+.26*w))**2))
    if np.isscalar(M): return c,0
    k=np.clip((M*1.5-.62+n*.95+q*.3)*3.2,0,1)*wt*(M>.03)
    e=np.clip(nd.gaussian_filter(k,1.6)*2-k,0,1)*wt;c=mix(c,e*.35,(84,122,112));c=mix(c,k*.95,(118,148,70));c=mix(c,k*np.clip(q*1.7-.1,0,1),(74,108,54));return c,(M>.02)*1.
