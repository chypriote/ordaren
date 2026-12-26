# Ordaren: the shape of the whole globe. 20,000 km around, 1 degree = 55.56 km (RK). KM is only the inner unit of the terrain model. Heights in metres, 0 = high water of the Mere.
import numpy as np, numba as nb, math
KM=30000/360.;RK=20000/360.
f4=np.float32
@nb.njit(inline='always')
def h3(i,j,k,s):
    h=(i*374761393+j*668265263+k*2147483629+s*1274126177)&0xffffffff
    h=((h^(h>>13))*1274126177)&0xffffffff
    h=((h^(h>>16))*2246822519)&0xffffffff
    return ((h^(h>>15))&0xffffffff)/4294967296.
@nb.njit(inline='always')
def gd(i,j,k,s,x,y,z):
    h=h3(i,j,k,s)*6.283185;v=h3(i,j,k,s+97)*2-1;q=math.sqrt(1-v*v)
    return x*q*math.cos(h)+y*q*math.sin(h)+z*v
@nb.njit(inline='always')
def vn(x,y,z,s):  # gradient noise, about -1..1
    i=math.floor(x);j=math.floor(y);k=math.floor(z);a=x-i;b=y-j;c=z-k
    u=a*a*a*(a*(a*6-15)+10);v=b*b*b*(b*(b*6-15)+10);w=c*c*c*(c*(c*6-15)+10)
    i=int(i);j=int(j);k=int(k);r=0.
    for di in(0,1):
        for dj in(0,1):
            for dk in(0,1):
                r+=(u if di else 1-u)*(v if dj else 1-v)*(w if dk else 1-w)*gd(i+di,j+dj,k+dk,s,a-di,b-dj,c-dk)
    return r*1.75
@nb.njit(inline='never',cache=True)
def fbm(x,y,z,f,o,s,g=.5):
    r=0.;a=1.;t=0.
    for n in range(o):
        # turn the axes a little at each octave, so that no grid shows
        x,y=x*.8-y*.6,x*.6+y*.8
        y,z=y*.8-z*.6,y*.6+z*.8
        r+=a*vn(x*f+n*17.3,y*f+n*9.1,z*f+n*5.7,s+n);t+=a;a*=g;f*=2.03
    return r/t*1.6
@nb.njit(inline='never',cache=True)
def ridg(x,y,z,f,o,s,g=.5):
    r=0.;a=1.;t=0.;w=1.
    for n in range(o):
        x,y=x*.8-y*.6,x*.6+y*.8
        y,z=y*.8-z*.6,y*.6+z*.8
        v=1-abs(vn(x*f+n*17.3,y*f+n*9.1,z*f+n*5.7,s+n))*1.9
        v=max(v,0.)**2*w;w=min(1.,.25+v*1.5)
        r+=a*v;t+=a;a*=g;f*=2.07
    return r/t
@nb.njit(inline='always')
def gc(lo1,la1,lo2,la2):  # degrees on the globe
    d=math.pi/180;c=math.sin(la1*d)*math.sin(la2*d)+math.cos(la1*d)*math.cos(la2*d)*math.cos((lo1-lo2)*d)
    return math.acos(min(1.,max(-1.,c)))/d
@nb.njit(inline='always')
def wr(a): return (a+540.)%360.-180.
@nb.njit(inline='always')
def ss(a,b,x):
    t=min(1.,max(0.,(x-a)/(b-a)));return t*t*(3-2*t)
MERE=(0.,3.);MIR=(35.,-24.)
# volcanoes: lon, lat, radius deg, height m, kind (2 active big with lake, 1 active, 0 extinct)
def volcanoes():
    R=np.random.RandomState(5);V=[]
    for i in range(6): V.append((belt(33-i*10.5)+(1.6 if i%2 else -1.2),33-i*10.5,2.0,5200-i*250,2))
    for i in range(150):
        la=43-R.rand()**.95*110
        k=ss(-64,30,la);V.append((belt(la)+R.randn()*(2.4 if la>-35 else 3.4),la,.35+R.rand()*1.0*(.5+k*.5),(700+R.rand()*2600)*(.45+.55*k),1 if la>-28 else 0))
    for i in range(26): V.append((wr(86+i*1.9+R.randn()*2),29-i*.55+R.randn()*2.6,.45+R.rand()*.8,500+R.rand()*1500,0))  # cones of an old, dead line of volcanoes in the farmlands
    for lo,la in SOR: V.append((lo+.9,la+.9,1.25,1900,0))
    return np.array(V)
@nb.njit
def belt(la): return 62+3.*math.sin((la-5)/27.)+1.5*math.sin(la/9.)
ISL=((-3.6,-2.2,1.5),(-8.6,8.6,1.7),(9.2,5.2,1.6))
SOR=[(69.,-56.5),(63.,-61.),(58.,-65.5)]
LAKE=(-160.,1.)   # the great lake of the farmlands
PEL=(-48.5,-3.)   # first rift lake, end of the river Sarn
OUT=['h','ash','range','forest','crater','dry','ice','lava','rift','farm','volc','wet','salt','lake','mud','oasis','burn','sand','table','moor','bad','lakes','pan','shield','fold','soil']
@nb.njit(inline='always')
def armla(lo):  # latitude of the middle of the second arm
    a=-wr(lo+62);return 29+7.5*ss(0,42,a)-2.*math.sin(max(0.,a-20)/14.)
@nb.njit(parallel=True,cache=True)
def shape(lon,lat,V,extra):
    H,W=lat.size,lon.size;F=np.zeros((26,H,W),f4);d2=math.pi/180
    for j in nb.prange(H):
        la=lat[j];cl=math.cos(la*d2);sl=math.sin(la*d2)
        for i in range(W):
            lo=lon[i];x=cl*math.cos(lo*d2);y=cl*math.sin(lo*d2);z=sl
            n0=fbm(x,y,z,1.15,4,5)*1.5;n1=fbm(x,y,z,2.3,7,11)*1.35;n2=fbm(x,y,z,6.,7,31);n3=fbm(x,y,z,18.,6,51)
            wx=lo+n1*5/max(cl,.2);  # bent longitude and latitude, for natural edges
            wy=la+fbm(x,y,z,3.1,7,71)*5
            # high range along the whole edge of the ash waste
            rl=55-8*math.cos(lo*d2)+n0*7+n1*5+fbm(x,y,z,9.,5,91)*2.6
            dr=la-rl
            wd=3.4+2.6*n1
            rg=math.exp(-(dr/max(2.4,wd))**2)
            spur=math.exp(-((dr+7+5*n1)/5.5)**2)*ss(.02,.45,fbm(x,y,z,3.4,5,95))
            ash=ss(1.2,4.2,dr)
            rr=ridg(x,y,z,9.,8,111,.52)
            foot=math.exp(-((dr+4.5)/3.6)**2)
            # plains
            h=430+330*n0+330*n1+210*n2+80*n3+950*ss(.12,.62,fbm(x,y,z,3.4,6,99)*1.3)*(.45+.8*rr)
            h+=520*ss(-26,-2,dr)*(1-ash)   # the land goes up to the range
            # Mere crater and Mirova crater
            dm=gc(lo,la,MERE[0],MERE[1]);a=math.atan2(la-MERE[1],wr(lo-MERE[0]))
            dm2=dm*(1+.05*n1+.045*n2+.02*n3);sh2=dm*(1+.09*n1+.19*n2+.13*n3)
            R=20.4
            rim=math.exp(-((dm2-R)/(1.15 if dm2>R else .75))**2)
            gap=ss(-.42,.15,fbm(math.cos(a)*1.7,math.sin(a)*1.7,3.3,1.9,3,131)+.12)
            breach=math.exp(-(wr((a/d2)+50)/4.5)**2)  # the river Vell leaves here
            rimh=rim*gap*(1-breach)
            
            h=h*(ss(R-6,R+5,dm2))+(1-ss(R-6,R+5,dm2))*(130*ss(R-6.4,R-1,dm2))
            floor=-42-55*n2-30*n3-60*math.exp(-(dm/8.)**2)
            q=1-ss(R-5.6,R-2.6,sh2)
            h=h*(1-q)+floor*q
            # central ring of the old impact: islands
            isl=math.exp(-((dm-9.2)/2.6)**2)*max(0.,n2*1.1+n3*1.0-.3)*330
            for t in ISL: isl=max(isl,170*(1-ss(.2,1.,gc(lo,la,t[0],t[1])/t[2]*(1+.35*n3+.25*n2))))
            h+=isl*q
            h+=rimh*(1500*(.35+1.1*rr)+350)
            h+=260*math.exp(-((dm2-R*1.42)/1.9)**2)*(.4+rr)   # outer ring, very old
            di=gc(lo,la,MIR[0],MIR[1])*(1+.13*n2+.09*n3);r2=4.3
            ri2=math.exp(-((di-r2)/.55)**2);a2=math.atan2(la-MIR[1],lo-MIR[0])
            br2=math.exp(-(wr(a2/d2-140)/16)**2)
            m=1-ss(r2-1.9,r2+1.5,di);h=h*(1-m)+m*(-330-260*(1-ss(0.,r2-.8,di)))
            h+=ri2*(1-br2)*(700+900*rr)*ss(-.5,.0,n3*.8+.35*math.sin(a2*5))
            # old low range south of the Mere
            lcy=-27.5+3.2*math.cos((lo+4)/13.)+n1*1.5
            lw=ss(-31,-22,lo)*(1-ss(12,24,lo))
            low=math.exp(-((la-lcy)/2.1)**2)*lw
            h+=low*(380+950*ridg(x,y,z,14.,6,151,.45))
            # an old, low divide keeps the rivers of the grassland away from the Dry Sea
            coast=-42.5+n0*9+n1*7+3*math.sin(lo*d2*2+1)
            dc=la-coast+n2*3.6+n3*1.7
            h+=(300+220*n2)*math.exp(-((dc-6.)/4.2)**2)*(1-m)
            # volcano belt: low and wide base, then single cones
            bl=belt(la);bd=wr(lo-bl)*cl+n1*2.2+n2*.8
            tp=ss(-70,-8,la)*(1-ss(43,49,la))
            bb=math.exp(-(bd/3.3)**2)
            vol=bb*tp
            h+=vol*(350+1100*tp)*(.35+1.5*rr)
            # Dry Sea
            sea=1-ss(-7.5,.6,dc)
            abyss=-1850+750*n0+650*n1+420*n2+130*n3+900*max(0.,ridg(x,y,z,5.,6,191)-.35)
            shelf=-140+90*n2+50*n3
            sf=1-ss(-8.5,-2.5-2*n1,dc)
            s2=1-ss(-.55,.35,dc)
            hs=shelf*(1-sf)+abyss*sf
            h=h*(1-s2)+(hs+vol*1900)*s2
            # south ice
            il=-73+n0*4+n1*4+n2*2.6+n3*1.
            ice=1-ss(-1.6,.1,la-il)
            h=h*(1-ice)+ice*(-1500+ min(3300.,math.sqrt(max(0.,(il-la)))*1050)+60*n2)
            # rift: long faults, wide shoulders
            ax=-58+(la-2)*-.2+n1*5+n0*3
            u=wr(lo-ax)*cl
            rz=ss(-47,-33,la-n1*3)*(1-ss(37,47,la+n1*2))
            rf=math.exp(-(abs(u+n2*5)/11.8)**4)*rz*(1-ss(-5.,-1.5,dr))*ss(-1.,2.5,dc)
            # the second arm: the plates broke in three directions. This arm cut into the old shield and stopped there
            aw=wr(lo+62);av=la-armla(lo)-n1*4.5-n0*2.;wa=10.5-3.5*ss(50,88,-aw)
            ra=math.exp(-(abs(av+n2*4.5)/wa)**4)*ss(-93,-80,aw+n1*9+n2*4)*(1-ss(-4,8,aw))*(1-ss(-5.5,-2.,dr))
            rm=rf;rf=max(rf,ra)
            # faults run along the axis: stretch the noise that way
            fx=u*.95;fy=(la)*.95
            along=(fy*.92-fx*.39);across=(fx*.92+fy*.39)
            ft=1-abs(fbm(across*.17+n2*.35,along*.045,5.5,1.,3,211)*2.2)
            f1=max(0.,ft)**3
            ft2=1-abs(fbm(across*.5+n2*.5,along*.13+n3*.3,8.5,1.,4,221)*2.1)
            f2=max(0.,ft2)**4
            ft3=1-abs(fbm(across*1.5+n3*.9,along*.42+n2*.8,2.5,1.,4,231)*2.0)
            f3=max(0.,ft3)**4
            dig=rm*(620*f1+430*f2+210*f3)
            if ra>.01:
                ax2=av*.98;al2=aw*cl*.98
                ft=1-abs(fbm(ax2*.17+n2*.35,al2*.045,15.5,1.,3,211)*2.2);ft2=1-abs(fbm(ax2*.5+n2*.5,al2*.13+n3*.3,18.5,1.,4,221)*2.1);ft3=1-abs(fbm(ax2*1.5+n3*.9,al2*.42+n2*.8,12.5,1.,4,231)*2.0)
                dig=max(dig,ra*(620*max(0.,ft)**3+430*max(0.,ft2)**4+210*max(0.,ft3)**4))
            h+=rf*(330+220*n2)-dig
            # lava fields
            lx=wr(lo-bl)*cl+n1*3.;fb=fbm(x,y,z,4.4,7,245)*1.7+n2*.5
            lv=ss(-.16,.12,fb+.95-abs(lx-7.5)/5.5-.55*ss(14,36,abs(la-6+n1*8)))*ss(-2,1.5,lx)*ss(-42,-26,la+n1*12+n2*8)*(1-ss(32,46,la+n1*12+n2*8))
            h=h*(1-.75*lv)+.75*lv*(560+90*n2+80*ridg(x,y,z,22.,5,241))
            # ---- the far face, from the volcanoes (L=80) to the crevices (L=290)
            L=lo if lo>0 else lo+360.
            fE=(1-ss(19,29,abs(L-101)*cl+n1*13+n2*9))*ss(-31,-21,la+n1*7+n2*4)*(1-ss(28,38,la+n1*7+n2*4))
            fL=1-ss(.75,1.25,math.hypot(wr(lo-LAKE[0])*cl/14.,(la-1)/17.)+n1*.8+n2*.5)
            fW=(1-ss(8,14,abs(L-277)*cl+n1*9+n2*7))*ss(-28,-18,la+n1*6)*(1-ss(28,38,la+n1*6))
            fm=max(fE,fL,fW)*(1-rf)   # good soil: old lava, lake mud, dust and springs of the crevices
            h-=fm*160*math.exp(-((la+17)/11)**2)
            h=h*(1-.35*fm)+.35*fm*300
            # ---- lands with a cause, between the large ones
            land=(1-s2)*(1-ash)*(1-q)*(1-m)
            # old rings of the great impact: hills, with lakes between them
            g1=ss(-.35,.35,fbm(x,y,z,3.3,4,301)*1.5+.1);g2=ss(-.3,.4,fbm(x,y,z,2.9,4,303)*1.5)
            h+=land*(math.exp(-((dm2-29.)/1.9)**2)*g1*(200+1150*rr)+math.exp(-((dm2-38.5)/2.6)**2)*g2*(120+950*rr))
            # highland: the raised shoulder of the rift, open for the river Sarn
            hl=math.exp(-abs((u+n1*3+n2*2-16.)/4.6)**4)*ss(-37,-27,la+n1*4)*(1-ss(30,42,la+n1*4))*(1-.95*math.exp(-((la+2+n2*3)/4.5)**2))*ss(1,6,dc)
            h+=land*hl*(650+1500*rr)
            E=n0*.45+n1*.8+n2*.55+n3*.3   # one rough edge noise
            # tableland of old lava floods, cut into steps
            tb=ss(-.10,.16,.62-math.hypot(wr(lo-51)*cl/7.5,(la-7)/20.)+E*.8)*ss(1.,4.,-dr-3)
            ht=h+tb*650;st=190.;kt=math.floor(ht/st);ht=(kt+ss(.68,1.,ht/st-kt))*st
            h=h*(1-tb)+ht*tb
            # sand: the wind from the Dry Sea blows the old seabed over the low coast
            pw=(lo*cl*.45+la*.89);qw=(lo*cl*.89-la*.45)   # along and across the wind
            sw=fbm(pw*.045+n1*.5,qw*.26+n2*.25,3.3,1.,4,313)*1.6
            A=max(math.exp(-(wr(lo+33)*cl/14.)**2-((la+35)/8.)**2),math.exp(-(wr(lo-138)*cl/22.)**2-((la+35)/8.)**2))
            sd=ss(.40,.68,A*.8+(.30*sw+.20*E)*min(1.,A*2.2))*ss(.6,3.,dc)*(1-rf)*(1-lv)
            h=h*(1-.45*sd)+.45*sd*330+sd*70*ridg(x,y,z,26.,4,311)
            # badlands: soft floor of an older, higher sea
            bdl=ss(.42,.78,math.exp(-((dc-4.2)/3.6)**2)*(.35+.6*math.exp(-(wr(lo-50)*cl/13.)**2))+.34*E+.30*(ridg(x,y,z,9.,5,323)-.45))*ss(-.3,1.5,dc)*(1-lv)*(1-sd)*(1-m)*(1-ss(9.,12.,dc))
            h+=bdl*(420*ridg(x,y,z,24.,6,321)-60)
            # the old plate edge goes on around the far face
            d3=abs(wr(lo-172)*cl);fr=math.exp(-((la+25-n1*4-3*math.sin(lo*d2*3))/2.1)**2)*(1-ss(33,45,d3+n2*4))
            h+=land*fr*(300+1500*rr)
            h-=land*430*math.exp(-(gc(lo,la,LAKE[0],LAKE[1])/13.)**2)
            # low, wet ground with many lakes: the old ice of the range dug it out
            ld=1-ss(.7,1.1,math.hypot(wr(lo-46)*cl/8.,(la-36)/6.)+n1*.4+n2*.2)
            ld=max(ld,1-ss(.7,1.1,math.hypot(wr(lo+37)*cl/4.5,(la-7)/4.)+n1*.3+n2*.2))
            ld=max(ld,(math.exp(-((dm2-33.5)/2.)**2)+math.exp(-((dm2-25.)/1.5)**2))*ss(-.15,.35,fbm(x,y,z,2.2,4,307)*1.5))*land*(1-hl)*(1-tb)
            ld=max(ld,fL*ss(.5,.9,1-abs(la-14)/14.)*ss(-.2,.3,n1+n2))*(1-ss(17,24,abs(wr(lo-LAKE[0]))))
            ld*=land
            # far range: two plates met here and stopped. It takes the rain of the great lake
            sp=(L-(166-.30*la+n1*6+n0*4))*cl
            sr=math.exp(-((sp+n2*3)/(3.6+2.2*n2+1.6*n1))**2)*ss(-34,-20,la+n1*4)*ss(1,6,-dr)*(.62+.38*ss(-.45,.15,fbm(x,y,z,4.6,4,331)*1.7))
            h+=land*(sr*(1000+4700*rr)+math.exp(-((sp-2+n2*4)/8.5)**2)*ss(-34,-20,la)*(150+1300*rr))
            # dry basin in its rain shadow: no river leaves it
            pn=1-ss(.6,1.15,math.hypot((sp+17.)/11.,(la+1)/21.)+n1*1.0+n2*.6)
            pn*=land*(1-sr);sc=ss(-.02,.16,fbm(x,y,z,8.,6,351)-.10+.25*(pn-.8));h-=pn*(250+130*sc);h=h*(1-.5*pn)+.5*pn*(260+130*n2-90*sc)
            # old shield: the oldest rock of the world, worn flat, with a thousand small lakes and thin soil
            so=1-ss(.65,1.2,math.hypot(wr(lo+131)*cl/14.,(la-21)/16.)+n1*1.0+n2*.65+n3*.2)
            so*=land*(1-fL*.8)*(1-rf);h=h*(1-.6*so)+so*(.6*420+170*ridg(x,y,z,30.,6,341)+110*n3)
            ld=max(ld,so*.95)
            # fold hills: long, parallel ridges, because the crevices push the ground to the west
            fo=(1-ss(.65,1.2,math.hypot(wr(lo+110)*cl/12.,(la+4)/27.)+n1*.8+n2*.45))*land*(1-rf)*(1-so)
            wv=math.sin(((lo+la*.45)*1.9+n1*5+n2*2.2));h+=fo*(620*ss(-.2,1.,wv)*(.4+rr)+60)
            h+=foot*(1-ash)*(420+700*rr)
            h+=rg*(1700+5600*rr)+spur*(500+2600*rr)*(1-ash)
            # ash waste: a high, buried ice cap with ash ridges
            ah=1500+22*max(0.,la-60)+330*n2+520*ridg(x,y,z,11.,7,261)
            h=h*(1-ash)+ah*ash+rg*ash*500
            # wet: rain. Much around the Mere and along the range on the near face
            nf=ss(-.15,.55,math.cos(lo*d2)+n1*.25)
            wet=.37+.30*math.exp(-(dm/27.)**2)+.46*nf*math.exp(-((dr+12)/14.)**2)+.18*math.exp(-((dr+5)/5.)**2)+.26*n1+.17*n2+.10*n0
            wet+=(1-nf)*(.24*n1+.20*n0+.10*n2);lk2=math.hypot(wr(lo-LAKE[0])*cl,la-1);wet+=(1-nf)*(.22*math.exp(-(lk2/20.)**2)+.38*math.exp(-((sp-9)/7.)**2)*ss(-28,-12,la)-.34*math.exp(-((sp+13)/11.)**2)*ss(3,12,-dr))
            wet*=.12+.88*ss(-.5,17,dc)
            wet+=.07*fm-.10*so
            wet*=(1-.75*sea)
            wet-=(1-nf)*.24*ss(-30,-24,dr)*(1-ss(-10,-6,dr))*ss(14,22,la)*ss(-.3,.2,n1+.6*n2+.35)*(1-ld)*(1-ss(60,75,abs(wr(lo+170))))   # north of the far face: the range takes the rain
            wet+=.20*math.exp(-((dr+8)/5.)**2)*(1-nf)+.12*ld;wet*=(1-.85*sd)*(1-.55*bdl)*(1-.35*tb)*(1-.2*hl)*(1-.6*pn)
            forest=ss(.60,.80,wet+.1*n2)*(1-ash)*(1-ss(-3.2,-1.6,dr))*(1-lv)*(1-s2)*(1-rf*.8)*(1-fm*.55)*(1-sd)*(1-tb*.7)*(1-hl*.6)*(1-pn)*(1-so*.75)*(1-ss(.35,.8,sr*rr))
            fm*=(1-sd)*(1-fr*.7)*(1-forest*.6)*(1-pn)*(1-so)*(1-min(1.,sr*1.5))
            bu=ss(20.4,22,dm2)*(1-ss(33,44,dm2+n1*7))*(1-forest)*(1-s2)*(1-sd)*(1-m)*ss(.26,.42,wet)
            F[16,j,i]=bu;F[17,j,i]=sd;F[18,j,i]=tb;F[19,j,i]=hl;F[20,j,i]=bdl;F[21,j,i]=ld;F[22,j,i]=pn*(.5+.5*sc);F[23,j,i]=so;F[24,j,i]=fo;F[25,j,i]=fm
            F[0,j,i]=h;F[1,j,i]=ash;F[2,j,i]=max(rg,sr*.75*ss(.0,.5,rr));F[3,j,i]=forest;F[4,j,i]=max(rimh,ri2*.8);F[5,j,i]=s2;F[6,j,i]=ice;F[7,j,i]=lv;F[8,j,i]=rf;F[9,j,i]=fm;F[10,j,i]=vol;F[11,j,i]=wet
            F[14,j,i]=q;F[12,j,i]=n2+n3*.6
            # lakes of the crevices: separate spots all over the land
            lk=fbm(x,y,z,24.,5,281,.45)+.35*fbm(x,y,z,9.,2,283)
            F[13,j,i]=lk if rf>.45 else (lk-.05 if ld>.5 else 0)
    # cones
    for v in range(V.shape[0]):
        vo,va,vr,vh,vk=V[v]
        for j in range(H):
            la=lat[j]
            if abs(la-va)>vr*2.4: continue
            cl=math.cos(la*d2)
            for i in range(W):
                dx=wr(lon[i]-vo)*cl
                if abs(dx)>vr*2.4: continue
                r=math.hypot(dx,la-va)/vr
                if r<2.3:
                    g=max(0.,1-r/2.3);e=(math.exp(-r*2.1)-.008)
                    F[0,j,i]+=vh*max(0.,e)*(1. if r>.13 else .72+.28*(r/.13))
                    F[10,j,i]=max(F[10,j,i],g*(.9 if vk>0 else .5))
                    if vk==0 and va<-50: F[15,j,i]=max(F[15,j,i],g)
    return F
def grid(W,x0=0,x1=None,y0=0,y1=None):
    H=W//2;x1=x1 or W;y1=y1 or H
    return -180+(np.arange(x0,x1)+.5)*360/W, 90-(np.arange(y0,y1)+.5)*180/H
