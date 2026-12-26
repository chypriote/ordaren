import sys,time,json;from world import *;from world import vn,fbm,ridg,h3,armla;import water as w,wild;from scipy import ndimage as nd;from PIL import Image,ImageDraw;import os
W=16384;H=8192;B=4096
@nb.njit(parallel=True,fastmath=True)
def detail(lon,lat):
    o=np.zeros((5,lat.size,lon.size),f4);d2=math.pi/180
    for j in nb.prange(lat.size):
        la=lat[j];cl=math.cos(la*d2);z=math.sin(la*d2)
        for i in range(lon.size):
            lo=lon[i];x=cl*math.cos(lo*d2);y=cl*math.sin(lo*d2)
            a=fbm(x,y,z,85.,6,401,.58);o[0,j,i]=a;o[1,j,i]=ridg(x,y,z,60.,6,411,.55)
            ax=-58+(la-2)*-.2;u=wr(lo-ax)*cl;al=la*.92-u*.39;ac=u*.92+la*.39
            wm=min(1.,max(0.,(-wr(lo+66)+(la-22)*.6)/8.)) if la>18 else 0.   # 1 in the second arm
            if wm>=.5: ac=la-armla(lo);al=wr(lo+62)*cl
            if abs(wr(lo+58))<40 or wm>=.5:
                v=0.;am=1.;fr=2.2
                for k in range(4):
                    t=1-abs(vn(ac*fr+a*.55,al*fr*.36+a*.4,k*7.3+.5,431+k))*2.6;v+=am*max(0.,t)**3;am*=.6;fr*=2.05
                o[2,j,i]=v
            # fields: a crooked patchwork
            s=3.4;px=wr(lo)*math.cos(math.floor(la/6+.5)*6*d2)*s+a*1.1+la*.5;py=la*s-a*1.2-lo*.35;ci=math.floor(px);cj=math.floor(py);o[3,j,i]=h3(int(ci),int(cj),0,441)
            o[4,j,i]=fbm(x,y,z,300.,3,451)
    return o
D=None
def load():
    global D
    if D: return
    b=np.load('base4096.npz');F=b['F'];p=8;wrap=lambda a:np.concatenate([a[:,-p:],a,a[:,:p]],1)
    wt=(b['mere']|b['mir']|b['fl']).astype('f4');D=dict(h=nd.spline_filter(wrap(F[0]).astype('f8')).astype('f4'),F=[wrap(f) for f in F],wt=wrap(nd.gaussian_filter(wt,.8,mode=('nearest','wrap'))),rl=wrap(nd.gaussian_filter(b['rl'].astype('f4'),.8,mode=('nearest','wrap'))),riv=json.load(open('rivers.json')))
    D['lk']=[[((x+180)*B/360,(90-y)*2048/180) for x,y in q] for q in json.load(open('lakes8.json'))];i=Image.new('L',(B,2048));dr=ImageDraw.Draw(i)  # version 8: the lakes of the lake country as fine lines
    for q in D['lk']: dr.polygon(q,fill=1,outline=1)
    D['rl']=wrap(nd.gaussian_filter((b['rl']&~nd.binary_dilation(np.asarray(i)>0)).astype('f4'),.8,mode=('nearest','wrap')))
    wild.prepare(b,D['riv'])
    m=b['mere'];r=nd.distance_transform_edt(m)*7.324;D['mud']=wrap(np.where(m,r,0).astype('f4'));v=np.ones(m.shape,bool)
    for a,o,t in json.load(open('places.json'))['vil']+[[p['x'],p['y'],0] for p in json.load(open('places.json'))['places'] if p['t'] not in('soren','ruin','enclave','fall')]:
        if t in(1,2,5): v[min(2047,int((90-o)*2048/180)),int((a+180)*4096/360)%4096]=0
    D['cult']=wrap(np.clip(1.25-nd.distance_transform_edt(v)/4.2,0,1).astype('f4')*(F[17]<.2)*(F[2]<.4)*(F[5]<.3)*(1-.6*F[8])*(1-.7*F[3])*(1-F[7]))
    v=np.ones(m.shape,bool)  # small gardens of the Sorenai in the Dry Sea
    zz=json.load(open('places.json'))
    for a,o in [q[:2] for q in zz['vil'] if q[2]==9]+[(p['x'],p['y']) for p in zz['places'] if p['t']=='soren' and p['y']<-48]: v[min(2047,int((90-o)*2048/180)),int((a+180)*4096/360)%4096]=0
    D['F'][15]=np.maximum(D['F'][15],wrap((.95*np.exp(-(nd.distance_transform_edt(v)/3.4)**2)).astype('f4')))
    dy=F[5]>.5;D['slt']=wrap((np.exp(-(nd.distance_transform_edt(~dy)*180/2048/2.7)**2)*(np.arange(2048)[:,None]>1100)*(1-dy)*(F[7]<.3)*(1-F[8])).astype('f4'))  # salt wind from the Dry Sea
    rs=np.random.RandomState(8);lo=0
    for sg,a in((5,.45),(14,.7),(40,.6)): q=nd.gaussian_filter(rs.randn(2048,4096).astype('f4'),sg,mode=('nearest','wrap'));lo=lo+q/q.std()*a
    D['lo']=wrap(lo.astype('f4'))  # large, slow change of the ground cover
    A=b['A'].reshape(2048,4096);lb=b['lab'].reshape(2048,4096);ok=(lb>0)&(lb<6);g=0
    for t,r in((9000,1.3),(60000,2.4),(400000,4.2)): g=np.maximum(g,np.exp(-(nd.distance_transform_edt(~((A>t)&ok))/r)**2)*(.55+.15*(t>9000)+.25*(t>60000)))
    mr=np.ones((2048,4096),bool)
    for a in D['riv'][:3]: a=np.array(a[0]);mr[np.clip(a[:,1],0,2047).astype(int),a[:,0].astype(int)%4096]=0
    g=np.maximum(g,.9*np.exp(-(nd.distance_transform_edt(mr)/3.6)**2))
    D['gal']=wrap(g.astype('f4')*(F[5]<.2)*(F[1]<.1)*(F[7]<.3)*(1-F[17]*.5)*(1-F[19]*.6)*np.clip(1.4-F[2]*2,0,1))  # woods and wet meadows along the rivers
    r=nd.distance_transform_edt(~m)*7.324;D['mudo']=wrap(np.minimum(r,900).astype('f4'))
def mix(c,wg,k):
    wg=np.clip(wg,0,1)[...,None].astype('f4');return c*(1-wg)+np.array(k,'f4')*wg
def tile(tx,ty,T=2048):
    load();pad=2;xs=np.arange(tx*T-pad,(tx+1)*T+pad);ys=np.arange(ty*T-pad,(ty+1)*T+pad)
    lon=-180+(xs+.5)*360/W;lat=np.clip(90-(ys+.5)*180/H,-89.99,89.99);d=detail(lon,lat);s=B/W
    cy=np.clip((ys+.5)*s-.5,0,B//2-1);cx=(xs+.5)*s-.5+8
    def I(a,o=1):  # sampling on a regular grid
        g=np.meshgrid(cy,cx,indexing='ij');return nd.map_coordinates(a,g,order=o,mode='nearest',prefilter=False,output='f4')
    jit=3.2;g=np.meshgrid(cy,cx,indexing='ij');g2=[g[0]+d[0]*jit*.6,np.clip(g[1]+d[4]*jit*.6,0,B+15)]
    J=lambda a:nd.map_coordinates(a,g2,order=1,mode='nearest',output='f4')
    F=D['F'];h=I(D['h'],3);ash,rg,forest,dry,ice,lava,rift,farm,vol,wet=[J(F[k]) for k in(1,2,3,5,6,7,8,9,10,11)];oas=J(F[15]);burn,sand,tab,moor,badl,cult,low,gal,pan,shi,fold=[J(k) for k in(*F[16:21],D['cult'],D['lo'],D['gal'],*F[22:25])]
    wt=I(D['wt'])+d[0]*.16>.5;rl=I(D['rl'])+d[0]*.3+d[4]*.1>.45
    im=Image.new('L',(len(xs)*2,len(ys)*2));dr=ImageDraw.Draw(im)
    for q in D['lk']: dr.polygon([((x*W/B-xs[0])*2,(y*W/B-ys[0])*2) for x,y in q],fill=255)
    m=np.asarray(im.resize((len(xs),len(ys)),Image.BOX),'f4')/255
    if m.any(): rl=rl|(nd.gaussian_filter(m,3)+d[0]*.22+d[4]*.12>.5)&(nd.gaussian_filter(m,3)>.12)
    cl=np.maximum(np.cos(np.radians(lat)),.06)[:,None]
    gy0=np.gradient(h,axis=0);gx0=np.gradient(h,axis=1)/cl;rel=nd.uniform_filter(np.hypot(gx0,gy0),25)
    water=wt|rl
    amp=(32+rel*3.3)*(1-.5*farm)*(1-.6*lava)*(1-.5*ice)
    hd=h+d[0]*amp*2.1+(d[1]-.4)*(rel*13+16*(1-farm)*(1-ice)+240*ash+90*lava+60*dry+260*badl+120*tab+90*moor+150*shi+60*fold)*1.0-rift*d[2]*300
    hd=np.where(water,h*0+0,hd)
    e=.0085;k=1/1.831
    gy=np.gradient(hd,axis=0)*k;gx=np.gradient(hd,axis=1)*k/cl
    sl=(gx*.72+gy*.72)*e*.95;sh=np.clip((.70+sl*-1*-1)/np.sqrt(1+(gx*gx+gy*gy)*e*e),.12,1.55) if 0 else None
    nxl=(-gx*-.60+ -gy*-.60)*e  # light from the north-west
    sh=(.72+nxl*1.0)/np.sqrt(1+(gx*gx+gy*gy)*e*e*.55);sh=np.clip(sh/.72,.28,1.6)
    sh=np.where(water,1,sh)
    n,q=d[0],d[4]
    c=np.empty(h.shape+(3,),'f4');c[:]=(139,141,80)
    c=mix(c,(.36+n*.10-wet)*4.2,(190,166,108));c=mix(c,(wet-.46+n*.08)*4,(104,124,64))
    c=mix(c,np.clip(n*.55+q*.35,0,.4),(116,124,66));c=mix(c,np.clip(-n*.5,0,.35),(164,154,96))
    c=mix(c,forest*(1.15+n*.6),(47,82,44));c=mix(c,forest*np.clip(q*.8,0,.4),(30,60,36));c=mix(c,forest*np.clip(-q*.6,0,.3),(76,106,54))
    # burnt woodland: groups of trees between open ground and old burn scars
    dn=burn*np.clip(.5+low*.55,0,1.15);gv=np.clip((n*.9+q*1.1+low*.35-.25)*1.5,0,1)
    c=mix(c,burn*np.clip(.35-low*.4,0,.6),(158,148,92));c=mix(c,dn*(.25+gv*.7),(72,94,50));c=mix(c,dn*np.clip(q*.9-.1,0,.45),(48,74,40));c=mix(c,burn*np.clip((-n-low*.3-.45)*1.3,0,.4),(116,102,78))
    op=(1-forest)*(1-burn)*(1-farm);c=mix(c,op*np.clip(low*.42-.1,0,.5),(108,122,66));c=mix(c,op*np.clip(-low*.42-.08,0,.55),(184,166,108));c=mix(c,op*np.clip(q*.7+low*.25-.35,0,.5)*np.clip(wet*2.2-.5,0,1),(82,104,56))
    wd=np.clip((wet-.5)*3,0,1)*(1-farm*.5);c=mix(c,wd*np.clip((q*1.3+n*.8-.1)*3,0,.8)*(1-forest),(70,96,52))
    sw=J(D['slt']);c=mix(c,sw*np.clip(.62+low*.22+n*.35,0,.9),(188,174,134));c=mix(c,sw*np.clip(q*1.1-.15,0,.5),(226,216,194))
    c=mix(c,tab*(.55+n*.4),(142,126,88));c=mix(c,tab*np.clip((rel-14)/40,0,.75),(96,78,64))
    c=mix(c,moor*(.7+n*.5),(126,120,92));c=mix(c,moor*np.clip(q*.9,0,.45),(112,84,92))
    c=mix(c,shi*(.75+n*.6+low*.15),(140,134,120));c=mix(c,shi*np.clip(q*.9+low*.3,0,.6),(112,98,108));c=mix(c,shi*np.clip(-n*.9-.1,0,.55),(104,118,78));c=mix(c,shi*np.clip((rel-10)/30,0,.6),(158,152,142))
    c=mix(c,fold*np.clip((hd-420+low*60)/260,0,.75)*np.clip(.6+q*.5,0,1),(74,96,54))
    c=mix(c,pan*2*(.6+n*.4),(196,172,122));c=mix(c,np.clip(pan*2.6-1.25+n*.25,0,1),(236,228,214));c=mix(c,np.clip(pan*2.6-1.25,0,1)*np.clip(q*.6,0,.35),(214,186,176))
    c=mix(c,badl*(.85+n*.3),(178,132,94));st=.5+.5*np.sin(hd/17.);c=mix(c,badl*st*.6,(150,88,66))
    c=mix(c,sand*(1.05+n*.35),(218,184,122));c=mix(c,sand*np.clip(q*.6,0,.3),(236,206,148))
    c=mix(c,gal*(1-forest)*np.clip(.75+n*.6+q*.4,0,1),(70,100,52));c=mix(c,gal*(1-forest)*np.clip(q*.9-.1,0,.5),(44,74,42))
    c,chg=wild.paint(c,mix,I,J,farm,wet,low,d,lon,lat,xs,ys,rel,cult,gal,wt)  # fields only near the villages, the rest is wild
    c=mix(c,rift*(.62+n*.35),(150,122,84));c=mix(c,rift*np.clip(d[2]*.8-.25,0,.8),(70,44,34));c=mix(c,rift*np.clip(d[2]-1.15,0,.7),(52,120,118))
    c=mix(c,(h-1300+n*350)/1900*(1-ash)*(1-dry),(134,116,98));c=mix(c,rg*1.2*(h-3300+n*900)/700,(243,244,243))
    c=mix(c,vol*(1.1+n*.6)*(1-.5*dry),(102,80,68));c=mix(c,(vol>.5)*(h-4600+n*500)/600,(240,240,238))
    lv=np.clip(lava*1.6-.3+n*.35,0,1);c=mix(c,lv,(45,39,38));c=mix(c,lv*np.clip(q*.9-.1,0,.5),(82,66,58));c=mix(c,(lv>.8)*np.clip((d[1]-.80)*4,0,1)*(vol+.25),(196,84,34))
    c=mix(c,dry*1.1,(203,178,134));c=mix(c,dry*np.clip(n*.8,0,.5),(176,142,102));c=mix(c,dry*np.clip((-2050-h+n*160)/260,0,.95),(238,222,214));c=mix(c,dry*np.clip((-2480-h+n*160)/200,0,.6),(236,196,188))
    c=mix(c,oas*2.4-.9+n*.5,(122,132,62))
    c=mix(c,np.clip(ash*4-.1+n*.35*np.clip(ash*8,0,1),0,1),(66,59,56));c=mix(c,ash*np.clip(n*.9,0,.5),(94,84,72));c=mix(c,ash*np.clip(-n*.9,0,.5),(40,36,38));c=mix(c,rg*ash*(h-4300)/900,(128,120,114))
    c=mix(c,np.clip(ice*1.7-.3+n*.3,0,1),(224,235,240));c=mix(c,ice*np.clip(-n*.8,0,.4),(168,200,214))
    c*=sh[...,None]
    # water. The mud flats of the Mere: dry at low tide, water at high tide
    dm=I(D['mud']);dp=nd.map_coordinates(F[14],g,order=1,output='f4')
    wc=np.empty_like(c);wc[:]=(66,112,122);wc=mix(wc,(-h-55+n*14)/45,(36,78,102))
    wc=mix(wc,np.clip((150+n*150+q*60-dm)/90,0,1)*(dm>0),(138,124,98));wc=mix(wc,((150+n*150-dm)>0)*(dm>0)*np.clip((d[1]-.62)*6,0,1),(86,122,124))
    c=np.where(wt[...,None],wc,c);c=np.where((rl&~wt)[...,None],np.array((58,108,116),'f4'),c)
    dmo=I(D['mudo']);c=mix(c,np.clip((60+n*70-dmo)/50,0,1)*(~water)*.8,(146,130,98))
    c,cm=wild.meadow(c,mix,d,lon,lat,wt);chg=np.maximum(chg,cm)
    edge=water^nd.binary_erosion(water,iterations=1);c=np.where(edge[...,None],c*.72,c)
    # rivers
    S=2;im=Image.new('L',(len(xs)*S,len(ys)*S));dr=ImageDraw.Draw(im);x0,y0=xs[0],ys[0];sc=W/B
    for a,wd,x1,x2,y1,y2 in D['riv']:
        for o in(0,B,-B):
            if (x2+o)*sc<x0 or (x1+o)*sc>x0+len(xs) or y2*sc<y0 or y1*sc>y0+len(ys): continue
            pts=[(((p+o+.5)*sc-x0)*S,((r+.5)*sc-y0)*S) for p,r in a]
            for i in range(0,len(pts)-1,3): 
                ww=wd[0]+(wd[1]-wd[0])*i/len(pts);dr.line(pts[i:i+4],fill=255,width=max(2,int(round(ww*S))),joint='curve')
    m=np.asarray(im.resize((len(xs),len(ys)),Image.BOX),'f4')/255*(~wt);c=mix(c,m*.95,(62,112,124))
    return np.clip(c[pad:-pad,pad:-pad],0,255).astype('u1')
def rivers():
    b=np.load('base4096.npz');A=b['A'];rec=b['rec'];lab=b['lab'];F=b['F'];wt=(b['mere']|b['mir']|b['fl']|b['rl']).ravel();thr=16000
    on=(A>thr)&(lab>0)&(lab<6)&~wt;N=A.size;up=np.zeros(N,bool);i=np.where(on)[0];r=rec[i];up[r[r>=0]]=1;heads=i[~up[i]];heads=heads[np.argsort(-A[heads])]
    # longest first
    seen=np.zeros(N,bool);out=[]
    def add(p,w0,w1,big=0):
        x=np.array([q%B for q in p],float);y=np.array([q//B for q in p],float);x=np.unwrap(x,period=B)
        rs=np.random.RandomState(p[0]%99991);k=len(p)
        if k>4: jx=nd.gaussian_filter1d(rs.randn(k),1.2)*1.1;jy=nd.gaussian_filter1d(rs.randn(k),1.2)*1.1;jx[0]=jy[0]=jx[-1]=jy[-1]=0;e=max(.1,1.1 if not big else 13.)
        if big:
            for S_,a in((6,3.4),(16,5.)): u=nd.gaussian_filter1d(rs.randn(k),S_);v_=nd.gaussian_filter1d(rs.randn(k),S_);f=np.minimum(1,np.minimum(np.arange(k),np.arange(k)[::-1])/20.);jx=jx+u/u.std()*a*.6*f;jy=jy+v_/v_.std()*a*.6*f
        x=nd.gaussian_filter1d(x,e,mode='nearest')+jx;y=nd.gaussian_filter1d(y,e,mode='nearest')+jy
        a=np.stack([x,y],1)
        for t in range(2):
            q=a[:-1]*.75+a[1:]*.25;r=a[:-1]*.25+a[1:]*.75;a=np.concatenate([a[:1],np.stack([q,r],1).reshape(-1,2),a[-1:]])
        o=np.mean(a[:,0])//B*B;a[:,0]-=o;out.append([np.round(a,2).tolist(),[w0,w1],a[:,0].min(),a[:,0].max(),a[:,1].min(),a[:,1].max()])
    wd=lambda v:float(np.clip(.7+(np.log10(max(v,1))-4.2)*1.15,.7,4.2))
    L=[]
    v=(b['vy'].astype(int)*B+b['vx']).tolist();v=[q for q in v if not b['mere'].ravel()[q]];add(v,4.4,4.8,1)
    for a,o in(('ly','lx'),('sy','sx')): v=(b[a].astype(int)*B+b[o]).tolist();v=[q for q in v if not wt[q]];add(v,1.8,4.4,1)
    M=np.ones((2048,B),bool);U=M.copy()
    for a in out:
        a=np.array(a[0]);U[np.clip(a[:,1],0,2047).astype(int),a[:,0].astype(int)%B]=0
    for y,x in((b['vy'],b['vx']),(b['ly'],b['lx']),(b['sy'],b['sx'])): M[y,x]=0
    near=(nd.distance_transform_edt(M)<7)|(nd.distance_transform_edt(U)<4);_,ix=nd.distance_transform_edt(U,return_indices=True);near=near.ravel();seen|=near
    for s in heads:
        p=[s];q=s
        while rec[q]>=0 and not seen[q]: seen[q]=1;q=rec[q];p.append(q);
        if near[p[-1]] and len(p)>5: add(p+[int(ix[0].ravel()[p[-1]]*B+ix[1].ravel()[p[-1]])],wd(A[s]),wd(A[p[-2]]));continue
        if len(p)>5: L.append(len(p));add(p,wd(A[s]),wd(A[p[-2]]))
    # meltwater from the south ice to the salt flats
    h=F[0];cl=np.cos(np.radians(90-(np.arange(2048)+.5)*180/2048));ok=(F[5]>.9)&(F[6]<.1);C=(1+np.clip(h+2700,0,4000)/90.+np.random.RandomState(6).rand(*h.shape)*9);C[F[6]>.4]=60;C[F[5]<.5]=900;e=(ok&(nd.gaussian_filter(h,4,mode=('nearest','wrap'))<-2430)).ravel();k=0
    for x in range(60,B,150):
        ys=np.where(F[6][:,x]>.5)[0];y=ys[ys>1500][0] if (ys>1500).any() else None
        if y is None: continue
        p,_=w.path(C.astype('f8'),int(y*B+x),e,cl)
        if 6<len(p)<130 and p[0]>=0: add([int(q) for q in p][::-1],.8,1.8);k+=1
    json.dump(out,open('rivers.json','w'));print('rivers',len(out),'melt',k,'points',sum(len(o[0]) for o in out))
if __name__=='__main__':
    if sys.argv[1]=='rivers': rivers()
    else:
        for a in sys.argv[2:]:
            t=time.time();x,y=map(int,a.split(','));os.makedirs('raw',exist_ok=True);Image.fromarray(tile(x,y)).save(f'raw/{x}_{y}.png',compress_level=1);print(a,round(time.time()-t),flush=True)
