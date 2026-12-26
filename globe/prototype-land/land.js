// PROTOTYPE, throwaway. The land as one function: the same place always gives the same ground.
// From the globe: heights (one for each 10 km), kinds of land, shores, forests, rivers, roads, villages, volcanoes.
// Invented here: everything smaller than that. E and N are metres east and north of the middle of the piece.
const HALF=320000,{abs,min,max,floor,hypot,exp,sin,cos,atan2,PI,sqrt,imul}=Math;
export const mix=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)};
export const hash=(x,y,s)=>{let h=imul(x|0,374761393)+imul(y|0,668265263)+imul(s,0x85EBCA77)|0;h=imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
let nx=0,ny=0; // slope of the last noise
export function vn(x,y,s){const X=floor(x),Y=floor(y),f=x-X,g=y-Y,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10),du=30*f*f*(f*(f-2)+1),dv=30*g*g*(g*(g-2)+1),a=hash(X,Y,s),b=hash(X+1,Y,s),c=hash(X,Y+1,s),d=hash(X+1,Y+1,s),k=a-b-c+d;nx=2*du*(b-a+k*v);ny=2*dv*(c-a+k*u);return 2*(a+(b-a)*u+(c-a)*v+k*u*v)-1}
const C2=.8,S2=.6;
// hills that look worn by water: steep ground gets less detail
export function worn(E,N,l0,cell,s,g=.5){let v=0,a=1,x=E/l0,y=N/l0,dx=0,dy=0,l=l0;for(let i=0;i<14&&l>cell*2;i++){const n=vn(x,y,s+i),q=min(1,(l/cell-2)*.5);dx+=nx*a*.55;dy+=ny*a*.55;v+=q*a*n/(1+dx*dx+dy*dy);a*=g;l*=.49;const X=(x*C2-y*S2)*2.04+17.3;y=(x*S2+y*C2)*2.04+9.1;x=X}return v}
export function fbm(E,N,l0,cell,s,o=6,g=.5){let v=0,a=1,x=E/l0,y=N/l0,l=l0;for(let i=0;i<o&&l>cell*2;i++){v+=a*vn(x,y,s+i);a*=g;l*=.49;const X=(x*C2-y*S2)*2.04+31.7;y=(x*S2+y*C2)*2.04+5.3;x=X}return v}
const un64=(b,T)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)};
const pix=async(b,t)=>{const i=new Image;i.src=`data:image/${t};base64,`+b;await i.decode();const c=document.createElement('canvas');c.width=c.height=i.width;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.width).data};
const bend=(q,seed,amp,step)=>{for(let l=0;l<9;l++){let o=[q[0]],did=false;for(let i=1;i<q.length;i++){const[a,b]=q[i-1],[c,d]=q[i];if(hypot(c-a,d-b)>step){const r=(hash(i*7+l,seed,l+40)-.5)*amp;o.push([(a+c)/2-(d-b)*r,(b+d)/2+(c-a)*r]);did=true}o.push(q[i])}q=o;if(!did)break}return q};

export async function makeLand(S,seed){
  const M=96,K=512,Hg=Float32Array.from(un64(S.h,Int16Array)),Cg=un64(S.c,Uint8Array),col=await pix(S.col,'webp'),mk=await pix(S.mask,'png'),mu=await pix(S.mud,'png');
  const G=f=>Float32Array.from(Cg,f),rift=G(c=>c==10||c==18?1:0),volc=G(c=>c==12||c==9?1:0),soil=G(c=>c==11?1:0),burnt=G(c=>c==15||c==14?1:0);
  const hill=new Float32Array(M*M);for(let j=0;j<M;j++)for(let i=0;i<M;i++){let a=0,b=0,n=0;for(let y=max(0,j-1);y<=min(M-1,j+1);y++)for(let x=max(0,i-1);x<=min(M-1,i+1);x++){const v=Hg[y*M+x];a+=v;b+=v*v;n++}hill[j*M+i]=sqrt(max(0,b/n-(a/n)**2))}
  const w=new Float32Array(8);const spl=(g,E,N)=>{const x=cl((E+HALF)/(2*HALF)*M-.5,1,M-3),y=cl((HALF-N)/(2*HALF)*M-.5,1,M-3),X=floor(x),Y=floor(y);for(const[t,o]of[[x-X,0],[y-Y,4]]){w[o]=(1-t)**3/6;w[o+1]=(3*t*t*t-6*t*t+4)/6;w[o+2]=(-3*t*t*t+3*t*t+3*t+1)/6;w[o+3]=t*t*t/6}let r=0;for(let j=0;j<4;j++){const k=(Y-1+j)*M+X-1;r+=w[4+j]*(w[0]*g[k]+w[1]*g[k+1]+w[2]*g[k+2]+w[3]*g[k+3])}return r};
  const bil=(d,c,E,N)=>{const x=cl((E+HALF)/(2*HALF)*K-.5,0,K-1.01),y=cl((HALF-N)/(2*HALF)*K-.5,0,K-1.01),X=x|0,Y=y|0,f=x-X,g=y-Y,k=(Y*K+X)*4+c;return(d[k]*(1-f)+d[k+4]*f)*(1-g)+(d[k+K*4]*(1-f)+d[k+K*4+4]*f)*g};
  const who=(E,N)=>mk[(cl((HALF-N)/(2*HALF)*K,0,K-1)|0)*K*4+(cl((E+HALF)/(2*HALF)*K,0,K-1)|0)*4+2];
  // lines in boxes of 2 km, to find the nearest one fast
  const B=2000,box=new Map,key=(x,y)=>(floor(x/B)+400)*1000+floor(y/B)+400,put=(l,q,i,t)=>{const a=q[i],b=q[i+1],s={t,a,b,l};const n=max(1,Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/600));const had=new Set;for(let k=0;k<=n;k++){const h=key(mix(a[0],b[0],k/n),mix(a[1],b[1],k/n));if(had.has(h))continue;had.add(h);let v=box.get(h);if(!v)box.set(h,v=[]);v.push(s)}};
  const rivers=S.riv.map(([wd,p],i)=>{const q=bend(p,i+3,.45,260);let lv=1e9;q.forEach((a,k)=>{a[2]=k*k});for(let k=0;k<q.length;k++)q[k][2]=spl(Hg,q[k][0],q[k][1])-10;const f=q[0][2]>=q.at(-1)[2]?1:-1;for(let k=f>0?0:q.length-1;k>=0&&k<q.length;k+=f){lv=min(lv,q[k][2]);q[k][2]=lv}const l={w:14+wd*12,q};for(let k=0;k<q.length-1;k++)put(l,q,k,0);return l});
  const roads=S.road.map(([k,n,p],i)=>{const q=bend(p,i+900,.22,180),l={k,n,q,hw:k=='r'?3.2:k=='q'||k=='m'?1.1:2.4};for(let j=0;j<q.length-1;j++)put(l,q,j,k=='w'?2:1);return l});
  const near=(E,N,t)=>{let bd=1e9,bs=null,bt=0;const X=floor(E/B),Y=floor(N/B);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const v=box.get((X+i+400)*1000+Y+j+400);if(v)for(const s of v){if(s.t!=t)continue;const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],k=cl(((E-s.a[0])*dx+(N-s.a[1])*dy)/(dx*dx+dy*dy||1)),d=hypot(E-s.a[0]-dx*k,N-s.a[1]-dy*k)-(t?0:s.l.w*.5);if(d<bd){bd=d;bs=s;bt=k}}}near.s=bs;near.t=bt;return bd};
  // farm villages: a strip of fields beside the river or the road
  const vil=S.vil.filter(v=>[1,2,4,5,8].includes(v[2])).map((v,i)=>{let g=hash(i,5,11)*PI;const d=near(v[0],v[1],0);if(near.s)g=atan2(near.s.b[1]-near.s.a[1],near.s.b[0]-near.s.a[0]);else if(near(v[0],v[1],1)<1e8)g=atan2(near.s.b[1]-near.s.a[1],near.s.b[0]-near.s.a[0]);return{x:v[0],y:v[1],k:v[2],g,c:cos(g),s:sin(g),i}});
  const L={only:false,o:{}, spl:(E,N)=>spl(Hg,E,N),near,rivers,roads,vil,S,seed};
  const o=L.o;
  L.shore=(E,N,cell=1)=>(bil(mk,0,E,N)-128)*312.5+fbm(E,N,5200,cell,seed+61,7,.52)*1500;
  // the ground. cell: distance between two points, so that no useless detail is computed
  L.at=(E,N,cell)=>{
    o.wat=-1e4;o.road=-1e4;o.lava=o.glow=o.dep=o.pool=o.fld=o.mud=o.ash=o.soft=0;o.lake=-1;o.wood=-1e4;
    let h=spl(Hg,E,N);const wx=vn(E/9000,N/9000,seed+1)*4500+vn(E/2600,N/2600,seed+2)*1300,wy=vn(E/9000,N/9000,seed+3)*4500+vn(E/2600,N/2600,seed+4)*1300;
    o.rift=spl(rift,E+wx,N+wy);o.volc=spl(volc,E+wx,N+wy);o.fo=bil(mk,1,E+wx*.25,N+wy*.25)/255;o.soil=spl(soil,E+wx,N+wy);const hl=spl(hill,E,N);o.hill=hl;
    const sd0=(bil(mk,0,E,N)-128)*312.5;
    if(L.only){o.sd=sd0;if(sd0>-2500){const id=who(E,N);o.lake=id;const lv=S.lev[id]||0;if(sd0>0)h=min(h,lv-6);else if(sd0>-1500)h=max(h,lv+3)}return h}
    const amp=45+hl*3.4+200*ss(60,300,hl);h+=amp*worn(E,N,6200,cell,seed+7);if(hl>45&&cell<1500)h-=ss(45,110,hl)*(1-o.rift)*(1-o.volc)*170*(1-ss(0,.55,abs(vn(E/3100+vn(E/1500,N/1500,seed+8)*.5,N/3100+vn(E/1400,N/1400,seed+9)*.5,seed+10))));
    const small=fbm(E,N,150,cell,seed+31,4);h+=small*(1.6+hl*.012);
    const rd=near(E,N,1);const rs=near.s;
    // ---- crevices: long lines that follow the direction in which the plates pull apart
    const rm=ss(.35,.75,o.rift);
    if(rm>0){const ac=E*.95+N*.31,al=N*.95-E*.31,top=h;h+=rm*(worn(E,N,420,cell,seed+90,.55)*14);let dep=0,flo=-1e4;const wide=fbm(E,N,1900,cell,seed+81,6,.46),jag=fbm(E,N,380,cell,seed+80,6,.6),keep=1-ss(-2600,-500,sd0);h+=rm*Math.max(0,fbm(E,N,1500,cell,seed+91,4))*45;
      for(const[la,lo,wd,D0,s,b]of[[12500,52000,1150,2300,1,-.42],[4300,17000,330,800,2,-.12],[1500,6000,80,230,3,.08]]){if(s==3&&la<cell*5||s==2&&cell>1200||cell>6000)break;const x=ac/la+vn(al/9000,ac/9000,seed+s*9)*.35,y=al/lo,v=vn(x,y,seed+s*13);const g=hypot(nx/la,ny/lo)+.12/la,am=ss(b,b+.3,vn(ac/21000,al/30000,seed+s*17)+.35*vn(ac/5000,al/7000,seed+s*19));if(am<=0)continue;const W0=wd*(.55+.9*(.5+.5*vn(ac/3000,al/4200,seed+s*23)))*(.35+.65*am)*(s==1?1.15:1),W=max(W0,cell*(s==1?.75:.6)),D=D0*min(1,W0/W*1.5),d=abs(v)/g+(s==1?wide*420+jag*26:jag*(wd*.3+18)),t=(W-d)/(W*(s==1?.68:.5));if(t<=0)continue;const q=D*am*(.75+.35*vn(ac/7000,al/11000,seed+s*29)),l1=.16+.1*vn(al/700,ac/300,seed+s*31),p=.48*ss(0,.17,t)+.3*ss(l1+.12,l1+.3,t)+.22*ss(.66,.92,t);dep=max(dep,q*p);if(s==1)flo=(t-1)*W*.68}
      dep*=rm*keep*(rs&&rs.l.k!='q'?ss(150,1300,rd):1)*ss(120,1500,near(E,N,0));o.dep=dep;const fl=ss(750,1250,dep);h-=dep;h+=fl*fbm(E,N,90,cell,seed+44,4)*7;
      if(dep>900){const cx=floor(E/520),cy=floor(N/520);let bp=-1e4;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const X=cx+i,Y=cy+j;if(hash(X,Y,seed+51)<.42)continue;const px=(X+.2+.6*hash(X,Y,seed+52))*520,py=(Y+.2+.6*hash(X,Y,seed+53))*520,r=26+75*hash(X,Y,seed+54)**1.6;bp=max(bp,r-hypot(E-px,N-py)*(1+.12*vn(E/14,N/14,seed)))}bp=min(bp,flo-20);o.pool=bp;if(bp>-26){const f=ss(-26,-4,bp);h=mix(h,top-dep-7,f*.96)}}else o.pool=-1e4}else o.pool=-1e4;
    // ---- volcanoes
    let near1=0;
    for(let i=0;i<S.vol.length;i++){const[x,y,R,vh,k]=S.vol[i],dx=E-x,dy=N-y;if(abs(dx)>R*1.6||abs(dy)>R*1.6)continue;const r=hypot(dx,dy);if(r>R*1.6)continue;const an=atan2(dy,dx),fr=1-ss(R*.7,R*1.6,r);near1=max(near1,fr);const rc=380+R*.011,q=exp(-r/(R*.15));h+=vh*.8*q*fr;const gl=sin(an*5+vn(r/5000,an*2,i)*2)*.4+vn(an*9+i,r/3500,seed+i)+.5*vn(an*31+i,r/1300,seed+i+7);h+=gl*(60+vh*.05)*ss(rc,R*.16,r)*(1-ss(R*.35,R*1.1,r));
      const rr=r*(1+.07*vn(an*3,i,5)+.05*vn(E/160,N/160,9)),cr=1-ss(rc*.55,rc*1.02,rr);h-=cr*(200+vh*.07);if(k>0&&rr<rc*.34){h=mix(h,h-6,1);o.glow=max(o.glow,1-ss(rc*.27,rc*.34,rr));o.lava=1}
      if(k>0)for(let j=0;j<4;j++){const A=i*2.1+j*1.7+hash(i,j,3),wob=.30*vn(r/6500,j+i*7,seed+77)+.11*vn(r/1500,j+i*3,seed+78),len=R*(.35+.45*hash(i,j,4));if(r>len||r<rc*.9)continue;const w=(70+r*.018)*(1+.5*vn(r/700,j,seed+79))*(1-ss(len*.7,len,r)*.7),d=abs(((an-A-wob+9*PI)%(2*PI)+2*PI)%(2*PI)-PI)*r+vn(E/60,N/60,3)*12,f=1-ss(w*.72,w,d);if(f>0){o.lava=max(o.lava,f);h+=f*7;if(j<2)o.glow=max(o.glow,(1-ss(w*.10,w*.24,d))*ss(-.25,.3,vn(r/420,j,seed+81)+.5-r/len*.7))}}}
    if(o.volc>.05){const y=ss(.42,.6,o.volc*.55+near1*.35+fbm(E,N,6000,cell,seed+85,6)*.32-.12);o.ash=ss(.2,.7,o.volc);o.lava=max(o.lava,y*.96);}
    if(o.lava>0&&cell<60){const k=rs&&rs.l.k!='q'?ss(4,26,rd):1,b=abs(vn(E/38,N/38,seed+86));h+=o.lava*(1-o.glow)*k*((1-b)*5.5+(1-abs(vn(E/13,N/13,seed+87)))*2.2-4)}
    // ---- shores and lakes
    if(sd0>-9000){const id=who(E,N),lv=S.lev[id]||0,sd=L.shore(E,N,cell);o.sd=sd;o.lake=id;const k=ss(-5200,-150,sd);if(id==0){const m=bil(mu,0,E,N)/255;let f=-11.6*(1-exp(-max(0,sd)/200))-8*cl(sd/46000);if(sd>0){const c1=abs(vn(E/2300+vn(E/900,N/900,seed+3)*.5,N/2300,seed+70)),c2=abs(vn(E/520+vn(E/200,N/200,seed+4)*.5,N/520,seed+71)),c3=abs(vn(E/120,N/120,seed+72));f-=4.2*(1-ss(.02,.12,c1))+1.7*(1-ss(.02,.16,c2))+.35*(1-ss(.05,.3,c3));f+=.35*small;o.mud=1;o.wat=max((.045-c1)*1100,(.05-c2)*300,(.07-c3)*70*ss(.1,.5,vn(E/700,N/700,seed+73)))-(sd<60?60-sd:0);h=mix(-36,f,max(ss(.15,.6,m),1-ss(2500,9000,sd)))}else h=mix(h,1+min(14,-sd*.006)+small*.4,k)}else if(sd>0){h=lv;o.wat=sd}else h=mix(h,lv+2.5+min(60,-sd*.03),k)}else o.sd=sd0;
    // ---- rivers and roads
    const rv=near(E,N,0);if(near.s&&o.sd<0){const s=near.s,lv=mix(s.a[2],s.b[2],near.t)+(o.lake==0&&o.sd>-9000?-min(0,0):0),wide=420+hl*3.5,wd=max(0,cell*.8-s.l.w*.5),L0=o.sd>-5200&&o.lake>=0?mix(lv,(S.lev[o.lake]||0)-.5,ss(-5200,-200,o.sd)):lv;h=mix(min(h,L0+ (h-L0)*.12+2),h,ss(0,wide,rv));if(rv<18)h=mix(L0-1.5,h,ss(-3,18,rv));o.wat=max(o.wat,-rv+wd);o.bank=ss(260,0,rv)}else o.bank=0;
    if(rs&&o.sd<400){o.road=rs.l.hw+max(0,cell*.42-1.2)*(rs.l.k=='q'?0:1)-rd;}
    if(o.lake==0&&o.sd>-9000){const q=near(E,N,2);if(near.s)o.wood=2.2-q}
    // ---- fields
    for(const v of vil){if(v.k!=1)continue;const dx=E-v.x,dy=N-v.y;if(abs(dx)>2700||abs(dy)>2700||o.sd>-60)continue;const a=dx*v.c+dy*v.s,b=dy*v.c-dx*v.s;if(abs(a)<2500&&b>25&&b<520){const u=floor(a/(b<270?92:128)),r=floor(b/250),q=a/(b<270?92:128)-u,z=min(q,1-q)*90;if(hash(u,r,v.i+20)>.1&&z>3&&abs(b-270)>5&&o.wat<-6){o.fld=1+hash(u,r,v.i+21);h-=small*1.6}}}
    return h};
  // colours. e: steepness 0..1
  const C=h=>{const n=parseInt(h,16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255].map(v=>v**2.2)},PAL={grass:C('7b8656'),dry:C('a3976b'),wood:C('475b38'),jung:C('30462d'),rock:C('7d7364'),rift:C('4d453f'),ash:C('796a62'),lava:C('393534'),lava2:C('75726a'),mud:C('7d6b56'),mud2:C('9b8a70'),sand:C('b7a37c'),snow:C('eef2f5'),rust:C('7d4630'),ochre:C('a5834a'),blue:C('6f7f86'),pale:C('b9b59c'),crop:[C('d2b250'),C('9aa24a'),C('7a6a45'),C('c1a14c')]};
  L.PAL=PAL;const c=[0,0,0],to=(k,t)=>{c[0]+=(k[0]-c[0])*t;c[1]+=(k[1]-c[1])*t;c[2]+=(k[2]-c[2])*t};
  L.color=(E,N,h,e,cell,o)=>{const g=[0,1,2].map(i=>(bil(col,i,E,N)/255)**2.2);if(L.only)return g;if(o.big&&o.fo>0){const t=.65*o.fo;for(let i=0;i<3;i++)g[i]+=(PAL.jung[i]*1.15-g[i])*t}const v=vn(E/900,N/900,seed+5)*.5+vn(E/210,N/210,seed+6)*.35;c[0]=PAL.grass[0];c[1]=PAL.grass[1];c[2]=PAL.grass[2];
    to(PAL.dry,cl(.35+v*.8-o.bank*.7-o.soil*.2));to(o.big?PAL.jung:PAL.wood,ss(.2,.8,o.fo+v*.3));
    if(o.sd<0)to(PAL.rock,ss(.32,.62,e+v*.1));to(PAL.ash,o.ash*.8);
    if(o.rift>.3){to(PAL.dry,.35*o.rift);to(PAL.rift,o.rift*ss(.22,.5,e));if(o.dep>4){const s=vn((E+N*.4)/46,o.dep/420,seed+93)+.5*vn((E-N)/17,o.dep/160,seed+94);to(PAL.rift,.9);const z=vn((E+N)/210,o.dep/300,seed+96),y=vn((E-N*.7)/80,o.dep/26,seed+95);to(PAL.blue,.55*ss(.1,.6,y)*.8);to(PAL.lava,.5*ss(.15,.6,-y));to(PAL.rust,.72*ss(.22,.6,s)*ss(-.05,.35,z));to(PAL.ochre,.62*ss(.3,.62,s)*ss(.0,.4,-z));to(PAL.grass,.75*ss(.55,.2,e)*ss(260,60,o.dep));to(PAL.pale,.55*ss(.5,.2,e)*ss(250,420,o.dep))}}
    if(o.lava>0){to(PAL.lava,o.lava*.95);to(PAL.lava2,o.lava*.6*ss(.05,.5,v+vn(E/45,N/45,8)*.4)*(o.ash>.1?.8:.3))}
    if(h>3300)to(PAL.snow,ss(3300,3900,h+v*400)*ss(.75,.4,e)*(1-o.lava*.8));
    if(o.sd>-70&&o.lake>=0)to(PAL.sand,ss(-70,-10,o.sd)*.7);if(o.mud)to(v>0?PAL.mud:PAL.mud2,.55+.4*abs(v));if(o.fld)to(PAL.crop[(o.fld-1)*3.99|0],.9);
    if(o.dep>20){const k=1-.6*ss(40,1900,o.dep);c[0]*=k;c[1]*=k;c[2]*=k*1.03}to(g,mix(.16,.85,ss(120,1500,cell)));return c};
  return L}
