// The shape of the world, and the drawing of one map tile. World size: 1500 x 680, and x wraps around.
const WW=1500,WH=680,Q=1.6,TS=480,ZMAX=6,TU=300; // tile of level z: TS px, TU/2^z units
const hash=(a,b,c)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483647^0x5bd1e995);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return((h^h>>>15)>>>0)/4294967296};
const mod=(a,n)=>((a%n)+n)%n,sm=t=>t*t*(3-2*t);
const n1=(x,n,s)=>{const g=x*n,i=Math.floor(g),f=sm(g-i);return hash(mod(i,n),s,7)*(1-f)+hash(mod(i+1,n),s,7)*f-.5}; // x in 0..1, periodic
const n2=(x,y,n,s)=>{const g=x/WW*n,q=y/WW*n,i=Math.floor(g),j=Math.floor(q),f=sm(g-i),e=sm(q-j),v=(a,b)=>hash(mod(a,n),b,s);return(v(i,j)*(1-f)+v(i+1,j)*f)*(1-e)+(v(i,j+1)*(1-f)+v(i+1,j+1)*f)*e};
const near=(a,b)=>{let d=mod(a-b+WW/2,WW)-WW/2;return d};
// round shapes with a rough edge
const blob=(cx,cy,rx,ry,j,s,rot=0)=>({cx,cy,rx,ry,j,s,rot,k:Array.from({length:721},(_,i)=>{const t=i/720;let v=0;for(let o=0,n=5,a=1;o<8;o++,n*=2,a*=.56)v+=n1(t,n,s+o)*a;return 1+v*j*2})});
const kOf=(b,a)=>{const t=mod(a/6.28318,1)*720,i=t|0;return b.k[i]+(b.k[i+1]-b.k[i])*(t-i)};
const dist=(b,x,y)=>{let dx=near(x,b.cx),dy=y-b.cy;if(b.rot){const c=Math.cos(-b.rot),s=Math.sin(-b.rot);[dx,dy]=[dx*c-dy*s,dx*s+dy*c]}const u=dx/b.rx,v=dy/b.ry;return Math.hypot(u,v)/kOf(b,Math.atan2(v,u))};
const trace=(p,b,off,n)=>{const c=Math.cos(b.rot),s=Math.sin(b.rot);for(let i=0;i<=n;i++){const a=i/n*6.28318,k=kOf(b,a)+(n>720?n1(a/6.28318,1400,b.s)*b.j*.03:0);const x=Math.cos(a)*Math.max(.1,b.rx*k-off),y=Math.sin(a)*Math.max(.1,b.ry*k-off);p[i?'lineTo':'moveTo'](b.cx+x*c-y*s,b.cy+x*s+y*c)}p.closePath()};
const S={shore:blob(883,317,216,92,.07,11),mud:blob(883,317,203,85,.09,21),water:blob(883,316,181,75,.09,31),deep:blob(878,314,122,46,.12,41),
 mshore:blob(1136,484,61,27.5,.07,51),mwater:blob(1136,484,55,23.5,.08,61),mdeep:blob(1136,484,34,13,.14,71),
 lava:blob(1368,293,66,130,.22,81),lava2:blob(1390,298,94,156,.16,91),soil:blob(1400,300,114,178,.12,101),
 salt1:blob(330,583,112,21,.14,111),salt2:blob(1338,583,112,21,.14,121),forest:blob(900,243,300,58,.16,131)};
const ISLES=[[778,300,17,9],[845,346,15,8],[962,292,16,8.5],[992,336,13,7.5],[745,318,5,3],[812,268,7,3.6],[905,356,6,3.2],[934,262,8,4],[1012,300,5,3],[822,372,7,3.6],[968,366,6,3.4],[874,286,4.5,2.6],[1032,344,6,3.4]].map((a,i)=>blob(...a,.16,140+i));
const LAKES=[],inLake=(x,y,m)=>x<560&&LAKES.some(b=>Math.abs(x-b.cx)<b.R*m&&Math.abs(y-b.cy)<b.R*m&&dist(b,x,y)<m);
const OASIS=[[1278,549,19,9],[1205,571,16,8],[1188,598,14,7]].map((a,i)=>blob(...a,.15,170+i));
const edge=(y0,amp,s)=>x=>{const t=mod(x,WW)/WW;let v=0;for(let o=0,n=14,a=amp;o<8;o++,n*=2,a*=.55)v+=n1(t,n,s+o)*a*2;return(typeof y0=='function'?y0(mod(x,WW)):y0)+v};
const ashBase=x=>58+74/(1+Math.exp(-(x-590)/16))/(1+Math.exp((x-1210)/16));
const E={ash:edge(ashBase,5,201),coast:edge(533,5,211),bed:edge(556,5,221),ice0:edge(630,6,231),ice:edge(641,5,241)};
// the land of the crevices: its west and its east edge
const kn=(K,s)=>y=>{let i=1;while(i<K.length-1&&y>K[i][0])i++;const[a,b]=K[i-1],[c,d]=K[i],u=sm(Math.max(0,Math.min(1,(y-a)/(c-a))));let v=0;for(let o=0,n=30,m=16;o<6;o++,n*=2,m*=.5)v+=n1(mod(y/WW,1),n,s+o)*m;return b+(d-b)*u+v};
const RL=kn([[120,92],[215,84],[330,98],[430,132],[540,196]],261),RR=kn([[120,412],[216,366],[300,452],[380,486],[440,462],[540,452]],271);
// smooth line through all points, with small natural bends
const line=(p,j,s,step=.35)=>{const o=[];let t=0;for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],d=p[i+2]||c,L=Math.hypot(c[0]-b[0],c[1]-b[1]),n=Math.max(2,L/step|0);for(let k=0;k<n;k++){const u=k/n,v=u*u,w=v*u,f=m=>.5*(2*b[m]+(c[m]-a[m])*u+(2*a[m]-5*b[m]+4*c[m]-d[m])*v+(3*b[m]-a[m]-3*c[m]+d[m])*w),e=Math.min(1,k*step/4,(n-k)*step/4);t+=step;const q=o=>(n1(mod(t/900,1),90,s+o)+n1(mod(t/900,1),260,s+o+1)*.4+n1(mod(t/900,1),800,s+o+2)*.15)*j*e*2;o.push([f(0)+q(0),f(1)+q(5)])}}o.push(p[p.length-1]);return o};
const mk=(pts,x)=>{const p=new Path2D();pts.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));const X=pts.map(q=>q[0]),Y=pts.map(q=>q[1]);return{pts,p,x0:Math.min(...X)-6,x1:Math.max(...X)+6,y0:Math.min(...Y)-6,y1:Math.max(...Y)+6,...x}};
const RD=ROADS.map(([n,o,w,p],i)=>mk(line(p,.6,300+i*9),{n,o,w})),RV=RIVERS.map(([n,p],i)=>mk(line(p,3.4,500+i*9),{n}));
// wooden roads between the towns of the Mere (that they exist is decided; their line is a proposal)
const WOOD=[[[397,270],[412,292],[424,322],[425,352],[462,374],[520,392],[590,398],[655,390],[688,382],[735,374],[762,350],[766,318]],[[412,292],[446,288],[478,296]],[[520,392],[530,368],[545,342]],[[688,382],[694,356],[690,331]]].map((p,i)=>mk(line(p.map(q=>[q[0]+300,q[1]]),1.2,900+i*7)));
const VOLC=[...Array(6)].map((_,i)=>[i%2?1280:1250,206+i*52,46,{lake:i%3!=1}]),DEAD=[[1272,492,22],[1248,506,38],[1266,522,17],[1238,536,28],[1252,551,14],[1225,563,19],[1234,579,11],[1215,584,12],[1206,601,8]];
// quick test: how near is the next road, river or cut?
const HG=new Map(),hk=(x,y)=>mod(Math.floor(x/4),375)+Math.floor(y/4)*375,mark=(x,y,t)=>{const k=hk(x,y);(HG.get(k)||HG.set(k,[]).get(k)).push([x,y,t])};
for(const[a,t]of[[RD,0],[RV,1],[WOOD,3]])for(const l of a)l.pts.forEach((q,i)=>i%2||mark(q[0],q[1],t));
const clear=(x,y,r,rt=r)=>{const c=Math.ceil(Math.max(r,rt)/4);for(let i=-c;i<=c;i++)for(let j=-c;j<=c;j++){const l=HG.get(hk(x+i*4,y+j*4));if(l)for(const q of l){const d=q[2]==1?rt:r;if(near(q[0],x)**2+((q[1]-y)*1.3)**2<d*d)return false}}return true};
const RAD={stilt:5.2,shore:5.4,farm:6.4,fort:5.6,knight:3.6,enclave:4.6,ruin:7,soren:5,mine:4.4};
const PG=new Map();PLACES.forEach((p,i)=>{p.id=i;p.r=RAD[p.t]*(p.n?1:.62);const k=hk(p.x,p.y);for(let a=-4;a<5;a++)for(let b=-4;b<5;b++){const q=hk(p.x+a*4,p.y+b*4);(PG.get(q)||PG.set(q,[]).get(q)).push(p)}});
const free=(x,y,m,up)=>{const l=PG.get(hk(x,y));if(l)for(const p of l){const dx=near(x,p.x),dy=y-p.y;if(Math.abs(dx)<p.r*m+up*.4&&dy>-p.r*m*.62&&dy<p.r*m*.62+up)return false}return true};
// ---- crevices. Main ravines are placed by hand; branches, gullies and cracks grow from them (fixed random numbers).
const CUTS=[],CG=new Map(),FLOOR=[];
{const R=rng(77),cell=(x,y)=>Math.floor(x/4)+Math.floor(y/4)*400,
 add=(pts,w,lv)=>{const id=CUTS.length,l=mk(pts,{w,lv,id});CUTS.push(l);pts.forEach((q,i)=>{const h=w[i]/2;for(const k of h>1.5?[-1,-.5,0,.5,1]:[0])mark(q[0]+k*h,q[1],2);const c=cell(q[0],q[1]);(CG.get(c)||CG.set(c,[]).get(c)).push([q[0],q[1],h,id])});return l},
 hitCut=(x,y,m,no)=>{for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){const l=CG.get(cell(x+a*4,y+b*4));if(l)for(const q of l)if(q[3]!=no&&Math.hypot(q[0]-x,q[1]-y)<q[2]+m)return true}return false},
 stop=(x,y)=>{if(x<RL(y)-3||x>RR(y)+5||y<134||y>E.coast(x)-3)return true;if(inLake(x,y,1.3))return true;for(const p of PLACES)if(Math.hypot(p.x-x,(p.y-y)*1.2)<p.r+4)return true;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=HG.get(hk(x+a*4,y+b*4));if(l)for(const q of l)if(q[2]!=2&&Math.hypot(q[0]-x,q[1]-y)<2.6)return true}return false},
 grow=(x,y,a,len,w0,lv,no,two)=>{const p=[],st=.6,a0=a;let kink=0,q=0;for(let d=0;d<len;d+=st){if(q--<0){q=2+R()*7|0;kink=(R()-.5)*(lv>1?1.7:1.35)}a+=(a0+kink-a)*.55;x+=Math.cos(a)*st;y+=Math.sin(a)*st;if(stop(x,y)||hitCut(x,y,d<w0*2+3&&!two?.2:1.5+w0*.6,no))break;p.push([x,y])}
  if(p.length*st<(lv>2?1.8:4))return null;const n=p.length;return add(p,p.map((_,i)=>{const u=i/(n-1),t=two?Math.sin(Math.PI*Math.min(1,Math.max(0,u)))**.6:(1-u)**.65;return Math.max(.04,w0*t*(.8+.5*hash(i>>2,lv,no+9)*(.5+hash(i,lv,no+3))))}),lv)};
 const M=[[8.5,[[92,226],[98,262],[120,318],[150,372],[172,418],[204,470],[222,522]]],[6.5,[[136,238],[172,300],[222,364],[272,420],[306,462],[322,506]]],[10.5,[[216,172],[212,204],[236,246],[290,305],[338,356],[386,402],[404,456],[398,520]]],[7.5,[[282,158],[274,200],[302,252],[352,310],[398,352],[428,396],[436,434]]],[6.5,[[366,244],[388,280],[420,322],[446,368],[456,410]]],[5.5,[[336,144],[322,176],[314,232]]],[6,[[232,388],[246,436],[240,474],[262,524]]],[5,[[340,474],[356,500],[348,527]]]];
 let Q=M.map(([w0,p],k)=>{const c=line(p,9,700+k*20,.6),n=c.length;return add(c,c.map((_,i)=>{const u=i/(n-1);return Math.max(.05,w0*Math.min(1,Math.sin(Math.PI*u)*2.6)**.8*(.74+n1(mod(i/n,1),16,k+60)*.6+n1(mod(i/n,1),70,k+80)*.5))}),0)});
 // separate lakes, all over the land; the first three take the rivers of the high range
 {const lake=(x,y,r,q,rot)=>{const b=blob(x,y,r,r*q,.36,1000+LAKES.length*100,rot);b.R=Math.max(...b.k)*r;LAKES.push(b)};lake(146,172,11,.8,.3);lake(454,266,9,.85,-.5);
  const far=(l,x,y,d)=>l.every(o=>o.pts.every((q,i)=>i%3||Math.hypot(q[0]-x,q[1]-y)>d));
  for(const[r0,n]of[[15,5],[10.5,9],[7,15],[4.4,22],[2.8,26]])for(let k=0,t=0;k<n&&t<700;t++){const r=r0*(.85+R()*.35),y=142+R()*375,x=RL(y)+R()*(RR(y)-RL(y)),e=r*1.35;if(x-e<RL(y)-4||x+e>RR(y)+8||y+e>E.coast(x)-4||LAKES.some(b=>Math.hypot(b.cx-x,b.cy-y)<b.rx+r+7+r*.7)||PLACES.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+e+3)||!far(CUTS,x,y,e+3)||!far(RD.slice(0,5),x,y,e+2.5)||!far(RV,x,y,e+3))continue;lake(x,y,r,.62+R()*.38,R()*3.14);k++}}
 for(let lv=1;lv<4;lv++){const N=[];for(const l of Q){const gap=[0,8.5,6,3.6][lv];let d=gap*(.3+R()*.6);for(let i=1;i<l.pts.length-2;i++){d-=.6;if(d>0)continue;d=gap*(.55+R()*.9);const a=l.pts[i],b=l.pts[Math.min(l.pts.length-1,i+3)],t=Math.atan2(b[1]-a[1],b[0]-a[0]),s=R()<.5?1:-1,o=R()<.7&&lv==1?Math.PI:0,W=l.w[i],w=Math.min(W*.62,[0,3.2+R()*2.8,1.3+R()*1.1,.5+R()*.4][lv]);if(w<.25)continue;const L=[0,14+R()*38,5+R()*14,2+R()*5][lv],g=grow(a[0],a[1],t+o+s*(.55+R()*.75),L,w,lv,l.id);if(g)N.push(g)}}
  if(lv==1)for(let i=0;i<900;i++){const y=140+R()*385,x=RL(y)+R()*(RR(y)-RL(y));if(stop(x,y)||hitCut(x,y,7,-1))continue;const g=grow(x,y,(R()<.5?0:Math.PI)+.95+(R()-.5)*.7,18+R()*34,2.4+R()*2.6,1,-1,1);if(g)N.push(g)}
  Q=N}
 // steam and magical stones
 for(const l of CUTS)if(l.lv<3){const g=[7,9,12][l.lv];for(let d=g*R(),i=0;i<l.pts.length-4;i++){d-=.6;if(d>0||l.w[i]<.8)continue;d=g*(.5+R());const q=l.pts[i],W=l.w[i],z=2+(R()*3|0);if(R()<.5)FLOOR.push([q[0]+W*.1,q[1]+W*.3,z,'steam',l.lv?7:11,i%6]);else FLOOR.push([q[0]+(R()<.5?-.46:.4)*W,q[1]+W*.12,z,'stone',l.lv?3.6:5.5,i%6])}}
}
const cutAt=(x,y,m)=>{if(x>560)return false;const n=Math.ceil((m+5)/4),X=Math.floor(x/4),Y=Math.floor(y/4);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const l=CG.get(X+a+(Y+b)*400);if(l)for(const q of l){const d=q[2]*1.25+m;if((q[0]-x)**2+(q[1]-y)**2<d*d)return true}}return false};
// rims and floors of one ravine, with more corners at each level
const GEO=new Map();
function geo(l,d){const k=l.id+'|'+d;let g=GEO.get(k);if(g)return g;let P=l.pts,W=l.w;const n=P.length,A=[],B=[];for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L,r=W[i]/2;for(const[o,s]of[[A,1],[B,-1]]){const e=r*(.78+hash(i,l.id,s+5)*.44);o.push([P[i][0]+nx*e*s,P[i][1]+ny*e*s])}}
 let S=[A,B],C=P,V=W;for(let t=0;t<d;t++){const j=.5/2.4**t,f=(p,m,s)=>{const o=[];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],q=V[Math.min(V.length-1,i)]*.22;o.push(a,[(a[0]+b[0])/2+(hash(i,l.id,s+t*7)-.5)*Math.min(j,q)*m,(a[1]+b[1])/2+(hash(i,l.id,s+t*7+3)-.5)*Math.min(j,q)*m])}o.push(p[p.length-1]);return o};S=[f(S[0],1.6,11),f(S[1],1.6,12)];const c2=[],v2=[];for(let i=0;i<C.length-1;i++){c2.push(C[i],[(C[i][0]+C[i+1][0])/2,(C[i][1]+C[i+1][1])/2]);v2.push(V[i],(V[i]+V[i+1])/2)}c2.push(C[C.length-1]);v2.push(V[V.length-1]);C=c2;V=v2}
 // k: 0 = rim, 1 = floor. The floor lies lower, so we see more of the wall on the far side.
 const at=(p,i,k)=>[p[i][0]+(C[i][0]-p[i][0])*k*.62,p[i][1]+(C[i][1]-p[i][1])*k*.62+V[i]*.26*k],path=(k,m=0)=>{const p=new Path2D();for(let i=0;i<C.length;i++){const q=at(S[0],i,k+m*hash(i>>1,l.id,21));i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1])}for(let i=C.length-1;i>=0;i--){const q=at(S[1],i,k+m*hash(i>>1,l.id,22));p.lineTo(q[0],q[1])}p.closePath();return p};
 const mid=new Path2D(),mv=Math.max(...V)*.3,ms=[];for(let i=0;i<C.length;i+=2**d*2)if(V[i]>mv)ms.push([C[i][0]+(hash(i>>d,l.id,31)-.5)*V[i]*.16,C[i][1]+V[i]*.26]);ms.forEach((q,i)=>{const n=ms[i+1]||q;i?mid.quadraticCurveTo(q[0],q[1],(q[0]+n[0])/2,(q[1]+n[1])/2):mid.moveTo(q[0],q[1])});
 g={S,C,V,at,rim:path(0),b1:path(.34,.16),b2:path(.66,.16),floor:path(1),mid};GEO.set(k,g);return g}
const ROCKS=['#7d6653','#a24e2c','#c08a3c','#5d5148','#8b3f28','#93806a','#6a4a38'];
function drawCuts(c,z,X,Y,w,res,px){if(X>560||Y>560||Y+w<120)return;const d=z<3?0:z<5?1:z<6?2:3,L=CUTS.filter(l=>l.x1>X&&l.x0<X+w&&l.y1>Y&&l.y0<Y+w&&l.lv<z+2).map(l=>[l,geo(l,d)]);if(!L.length)return;
 c.save();c.setTransform(res,0,0,res,-X*res,-Y*res);c.lineJoin='round';
 c.globalCompositeOperation='multiply';c.strokeStyle='rgba(150,104,66,.2)';for(const[l,g]of L)if(l.lv<3){c.lineWidth=[3.4,2,1.1][l.lv]*(.85**z)+2*px;c.stroke(g.rim)}c.globalCompositeOperation='source-over';
 c.strokeStyle=INK;for(const[l,g]of L){c.lineWidth=(l.lv<2?2.6:l.lv<3?1.9:1.3)*px;c.stroke(g.rim)}
 c.fillStyle='#8a7059';for(const[,g]of L)c.fill(g.rim);
 // each pass goes over all ravines, so that they open into each other
 const pass=(k,f,s)=>{for(const[l,g]of L){if(l.lv>2&&z<3)continue;c.fillStyle=f;c.fill(g[k]);if(s&&z>1){c.strokeStyle=s;c.lineWidth=px*.9;c.stroke(g[k])}}};
 const streak=(k0,k1,al)=>{for(const[l,g]of L){if(l.lv>2&&z<4)continue;const n=g.C.length,st=Math.max(1,Math.round(2.6*px/(.6/2**d)));for(let i=0;i<n;i+=st){const q=g.C[i],V=g.V[i];if(q[0]<X-9||q[0]>X+w+9||q[1]<Y-9||q[1]>Y+w+9||V*res<4)continue;for(let s=0;s<2;s++){const a=g.at(g.S[s],i,k0),b=g.at(g.S[s],i,k1),h=hash(i,l.id,s+40),far=g.S[s][i][1]<q[1]||g.S[s][i][0]>q[0];c.globalAlpha=al*(far?.95:.5);c.strokeStyle=h<.5?INK:ROCKS[hash(i>>2,l.id,s+50)*7|0];c.lineWidth=(h<.5?.9:2)*px*(1+z*.12);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}}}c.globalAlpha=1};
 streak(0,.45,.85);pass('b1','#6d4d3a','rgba(40,24,14,.75)');streak(.36,.75,.85);pass('b2','#4a3227','rgba(30,16,8,.8)');streak(.68,1,.6);
 for(const[l,g]of L){c.fillStyle=l.lv?'#20140f':z>1?'#6f5d48':'#20140f';c.fill(g.floor)}
 // hot water on the floor of the main ravines
 c.lineCap='round';for(const[l,g]of L)if(l.lv<2){const r=l.lv?.22:.5;if(z>1&&!l.lv){c.strokeStyle='#d3bf8d';c.lineWidth=r*2;c.stroke(g.mid)}if(!l.lv||z>1){c.strokeStyle='#4fa7a2';c.lineWidth=Math.max(r,(l.lv?1:1.5)*px);c.stroke(g.mid);if(z>4){c.strokeStyle='rgba(226,244,236,.6)';c.lineWidth=px;c.setLineDash([r*1.4,r*1.1]);c.stroke(g.mid);c.setLineDash([])}}}
 if(z>1)for(const[l]of L)if(l.lv<2)for(let i=9;i<l.pts.length-9;i+=l.lv?17:11){const h=hash(i,l.id,71),W=l.w[i];if(h<.35||W<1.6)continue;const x=l.pts[i][0]+(h-.6)*W*.2,y=l.pts[i][1]+W*.26,r=W*(.09+h*.08);for(const[k,f]of[[1.7,'#c9973f'],[1.4,'#efe2bd'],[1,'#3fa7a8'],[.5,'#1f6f7c']]){c.fillStyle=f;c.beginPath();c.ellipse(x,y,r*k,r*k*.62,0,0,7);c.fill()}}
 c.restore()}
// stone bridges where a road goes over a ravine (proposal)
const BRIDGES=[];RD.forEach((l,ri)=>{let s=-1;l.pts.forEach((q,i)=>{let on=false;for(let a=-1;a<2&&!on;a++)for(let b=-1;b<2&&!on;b++){const C=CG.get(Math.floor(q[0]/4+a)+Math.floor(q[1]/4+b)*400);if(C&&q[0]>0)on=C.some(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<p[2]+.5)}if(on&&s<0)s=i;if(!on&&s>=0){if(i-s>4)BRIDGES.push({p:l.pts.slice(Math.max(0,s-2),i+2),w:l.w});s=-1}})});
function drawBridges(c,z,X,Y,w,res,px){for(const b of BRIDGES){const p=b.p,a=p[0],e=p[p.length-1],L=e[0]-a[0];if(e[0]<X-2||a[0]>X+w+2||a[1]<Y-6||a[1]>Y+w+6)continue;c.save();c.setTransform(res,0,0,res,-X*res,-Y*res);const rw=b.w*.62*.66**z+1.2*px,h=Math.min(L*.4,3.4)*.86**z,o=rw*.5+1.5*px,n=Math.max(2,Math.round(L/(h*1.1)));
 c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]-o):c.moveTo(q[0],q[1]-o));c.lineTo(e[0],e[1]+o+h);for(let i=n-1;i>=0;i--){const x1=a[0]+L*(i+.9)/n,x0=a[0]+L*(i+.1)/n,y=a[1]+(e[1]-a[1])*(i+.5)/n+o+h;c.lineTo(x1,y);c.lineTo(x1,y-h*.35);c.quadraticCurveTo((x0+x1)/2,y-h*1.15,x0,y-h*.35);c.lineTo(x0,y)}c.lineTo(a[0],a[1]+o+h);c.closePath();c.fillStyle='#dcc9a0';c.fill();c.strokeStyle=INK;c.lineWidth=1.3*px;c.lineJoin='round';c.stroke();c.restore()}}
// which land is this?
function land(x,y){x=mod(x,WW);if(y<E.ash(x))return'ash';if(y>E.ice(x))return'ice';
 if(dist(S.shore,x,y)<1){for(const i of ISLES)if(dist(i,x,y)<1)return'isle';return dist(S.deep,x,y)<1?'deep':dist(S.water,x,y)<1?'mere':'mud'}
 if(dist(S.mshore,x,y)<1)return dist(S.mwater,x,y)<1?'mirova':'mshore';if(inLake(x,y,1))return'lake';
 if(y<ashBase(x)+68+n2(x,y,50,3)*10-5)return'range';if(dist(S.lava,x,y)<1)return'lava';
 if(y>E.coast(x)){for(const o of OASIS)if(dist(o,x,y)<1.1)return'oasis';if(dist(S.salt1,x,y)<1||dist(S.salt2,x,y)<1)return'salt';return'dry'}
 if(x<540&&x>RL(y)&&x<RR(y))return'rift';if(dist(S.lava2,x,y)<1)return'oldlava';if(x>1226&&x<1310&&y<520)return'volc';
 const f=dist(S.forest,x,y);if(f<1)return'forest';
 if(x>525&&x<1240&&y<ashBase(x)+175&&n2(x,y,75,9)+n2(x,y,188,10)*.5>.62+(f-1)*.42)return'forest';
 if(y>150&&y<516){const d=x>900?(WW-x)/92:x/84;if(d<1&&d<.55+n2(x,y,88,5)*.6)return'farm'}
 if(Math.abs(x-888)<150&&Math.abs(y-470)<15)return'low';return'grass'}
// ---- small lines that fill the lands: brooks, tide channels in the mud, dry valleys, lava streams, paths
const FINE=[];
{const R=rng(41),near2=(x,y,t,r)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=HG.get(hk(x+a*4,y+b*4));if(l&&l.some(q=>q[2]==t&&Math.hypot(near(q[0],x),q[1]-y)<r))return true}return false},
 walk=(x,y,a,len,k,ok,t,z,w,no)=>{const p=[[x,y]],a0=a;let v=0;for(let d=0;d<len;d+=.8){v=v*.8+(R()-.5)*k;a=a0+v;x+=Math.cos(a)*.8;y+=Math.sin(a)*.8;if(!ok(x,y)||d>4&&no!=null&&near2(x,y,no,2.6))break;p.push([x,y])}if(p.length<7)return null;const l=mk(p,{t,z,w});FINE.push(l);return l},
 tree=(l,g,len,k,ok,t,z,w,no,up)=>{let d=g*R();for(let i=4;l&&i<l.pts.length-4;i++){d-=.8;if(d>0)continue;d=g*(.5+R());const a=l.pts[i-3],b=l.pts[i+3],h=Math.atan2(b[1]-a[1],b[0]-a[0])+(up?Math.PI:0);walk(l.pts[i][0],l.pts[i][1],h+(R()<.5?-1:1)*(.5+R()*.6),len*(.4+R()),k,ok,t,z,w,no)}};
 const soil=(x,y)=>/forest|grass|farm|rift|range|low|oldlava/.test(land(x,y))&&!near2(x,y,0,1.5);
 // brooks: they run into the rivers of the high range
 for(const l of RV){if(l.pts[0][1]>600)continue;let d=9*R();for(let i=8;i<l.pts.length-8;i++){d-=.35;if(d>0)continue;d=9+R()*13;const a=l.pts[i-6],b=l.pts[i+6],h=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI,s=walk(l.pts[i][0],l.pts[i][1],h+(R()<.5?-1:1)*(.6+R()*.5),16+R()*30,.75,soil,'brook',0,1);tree(s,9,11,.8,soil,'brook',1,.6,null,0)}}
 // brooks of the old low range: they run north to the Mere and to Fershon's plain
 for(let i=0;i<15;i++){const x=700+i*26+R()*14,s=walk(x,463+R()*6,-1.57+(R()-.5)*.7,60,.8,(x,y)=>/grass|low/.test(land(x,y)),'brook',0,1);tree(s,10,12,.8,soil,'brook',1,.6,null,1)}
 for(let i=0;i<16;i++){const x=540+R()*560,s=walk(x,488+R()*8,1.57+(R()-.5)*.8,24+R()*12,.8,(x,y)=>land(x,y)=='grass'&&y<E.coast(x)-6,'brook',1,.7);tree(s,9,10,.8,soil,'brook',2,.5,null,1)}
 // tide channels in the mud flats of the Mere and Mirova
 const mud=(x,y)=>/mud|mshore/.test(land(x,y));for(let i=0;i<74;i++){const a=i/74*6.283+R()*.05,k=kOf(S.water,a),s=walk(S.water.cx+Math.cos(a)*S.water.rx*k,S.water.cy+Math.sin(a)*S.water.ry*k,Math.atan2(Math.sin(a)*2,Math.cos(a)),34,.9,(x,y)=>mud(x,y)||dist(S.water,x,y)<1.03,'tide',0,1);tree(s,5,9,.9,mud,'tide',1,.55,null,0)}
 // dry valleys on the floor of the Dry Sea: water ran here when the sea died
 for(let i=0;i<62;i++){const x=i*24+R()*18,s=walk(x,E.coast(x)+1,1.57+(R()-.5)*1.1,26+R()*46,.7,(x,y)=>land(x,y)=='dry','wadi',0,1);tree(s,7,14,.8,(x,y)=>land(x,y)=='dry','wadi',1,.6,null,1)}
 for(let i=0;i<46;i++){const x=i*32+R()*24,y=628-R()*8,s=walk(x,y,-1.57+(R()-.5)*1.2,16+R()*30,.8,(x,y)=>land(x,y)=='dry','wadi',0,.8);tree(s,7,10,.8,(x,y)=>land(x,y)=='dry','wadi',1,.5,null,1)}
 // lava streams from the volcanoes to the lava fields
 for(let i=0;i<6;i++)for(let j=0;j<2;j++){const s=walk((i%2?1280:1250)+14+R()*12,206+i*52-R()*10,(R()-.5)*.7,54+R()*30,.6,(x,y)=>/volc|lava|grass/.test(land(x,y))&&!near2(x,y,0,2),'flow',0,1);tree(s,22,12,.7,(x,y)=>/volc|lava|grass/.test(land(x,y))&&!near2(x,y,0,2),'flow',1,.6,null,0)}
 for(let i=0;i<34;i++){const a=R()*6.283,q=Math.sqrt(R())*.8;walk(S.lava.cx+Math.cos(a)*q*S.lava.rx,S.lava.cy+Math.sin(a)*q*S.lava.ry,R()*.9+1.1,18+R()*34,.8,(x,y)=>land(x,y)=='lava','glow',i%3?1:0,1)}
 // valleys in the ash waste
 for(let i=0;i<88;i++){const x=i*17+R()*12,y=E.ash(x)-14-R()*20,s=walk(x,y,-1.57+(R()-.5)*1.6,20+R()*46,.8,(x,y)=>land(x,y)=='ash'&&y>4,'ash',0,1);tree(s,8,12,.8,(x,y)=>land(x,y)=='ash','ash',1,.6,null,0)}
 // paths of farmers between the roads (proposal)
 for(let i=0;i<60;i++){const e=R()<.5,x=e?R()*80:1412+R()*86,y=160+R()*350;walk(x,y,(R()<.5?0:Math.PI)+(R()-.5)*1.4,24+R()*34,.5,(x,y)=>land(x,y)=='farm','path',1,1)}
}
const FCOL={brook:['#8fb3b3',1.5],tide:['#8ba9aa',1.7],wadi:['rgba(120,76,40,.5)',1.1],flow:['#5a2a1c',2.6],glow:['rgba(201,80,31,.8)',.8],ash:['#1d1613',2],path:['#f3e3b8',.9]};
function drawFine(c,z,X,Y,w,res,px,kinds,shifts){c.save();c.lineCap=c.lineJoin='round';for(const l of FINE){if(l.z>z||!kinds.includes(l.t)||l.y1<Y||l.y0>Y+w)continue;for(const d of shifts){if(l.x1+d<X||l.x0+d>X+w)continue;c.setTransform(res,0,0,res,(d-X)*res,-Y*res);const[f,k]=FCOL[l.t],W=Math.max(k*l.w*.72**z,.9*px);if(/brook|tide|path/.test(l.t)&&(z||l.w==1)){c.strokeStyle='rgba(59,40,24,.75)';c.lineWidth=W+1.6*px;c.stroke(l.p)}
 if(l.t=='flow'){c.strokeStyle=INK;c.lineWidth=W+1.8*px;c.stroke(l.p);c.strokeStyle=f;c.lineWidth=W;c.stroke(l.p);c.strokeStyle='#d8622a';c.lineWidth=Math.max(W*.3,.8*px);c.stroke(l.p)}
 else if(l.t=='wadi'){c.strokeStyle='rgba(120,76,40,.22)';c.lineWidth=W*2.6;c.stroke(l.p);c.strokeStyle=f;c.lineWidth=W*.6;c.stroke(l.p)}
 else if(l.t=='ash'){c.strokeStyle='rgba(214,190,146,.3)';c.lineWidth=W+1.8*px;c.stroke(l.p);c.strokeStyle=f;c.lineWidth=W;c.stroke(l.p)}
 else{c.strokeStyle=f;c.lineWidth=W;c.stroke(l.p)}}}c.restore()}
const ring=(x,y,cx,cy,rx,ry)=>Math.hypot(near(x,cx)/rx,(y-cy)/ry);
// Layers of small drawings: name, first level, distance at level 0, shrink of distance, size at level 0, shrink of size, chance, test
const LAY=[
['peak',0,15,.62,46,.6,1,(x,y,l)=>l=='range'&&y>ashBase(x)+16?{snow:y<ashBase(x)+52,w:.5}:0],
['rim',0,11,.62,21,.63,1,(x,y,l)=>{if(l=='mud'||l=='mere'||l=='deep')return 0;const d=ring(x,y,883,326,254,122),a=Math.atan2(y-326,Math.abs(near(x,883))*.48);if(d>.95&&d<1.07&&a>-1.05&&a<1.02&&Math.sin(a*9+(x<883?0:2))>-.86)return{};const e=ring(x,y,1136,485,73,34);return e>.95&&e<1.12&&Math.sin(Math.atan2(y-485,x-1136)*5)>-.75?{}:0}],
['hill',0,16,.62,19,.62,1,(x,y,l)=>l=='low'?{}:0],
['hill',0,24,.64,11,.66,.55,(x,y,l)=>l=='grass'||l=='rift'&&n2(x,y,40,17)>.5?{}:l=='volc'||l=='oldlava'?{fill:'#c6ae88'}:0],
['tree',0,7.6,.62,15,.62,1,(x,y,l)=>l=='forest'?{}:0],
['giant',1,26,.68,26,.66,.75,(x,y,l)=>l=='forest'?{}:0],
['shrub',3,9,.68,7,.66,.8,(x,y,l)=>l=='forest'?{}:0],
['hill',0,13,.62,13,.62,1,(x,y,l)=>l=='grass'||l=='rift'||l=='farm'?y<ashBase(x)+92&&y>ashBase(x)+66?{}:0:0],
['peak',0,30,.64,23,.62,.75,(x,y,l)=>l=='ash'&&y>16&&y<E.ash(x)-6?{w:.72,fill:'#6d5b49',shade:'rgba(20,12,8,.55)'}:0],
['volcano',0,25,.66,17,.63,.6,(x,y,l)=>l=='volc'?{dead:1}:0],
['rock',1,17,.68,8,.64,.5,(x,y,l)=>l=='rift'?{}:0],
['tree',0,8.5,.62,11,.63,.95,(x,y,l)=>(l=='grass'||l=='low'||l=='oldlava')&&n2(x,y,46,71)+n2(x,y,130,72)*.4>.86?{}:0],
['hamlet',0,26,.74,8.5,.64,.6,(x,y,l)=>l=='farm'||l=='grass'&&dist(S.shore,x,y)<1.32&&y>330||l=='grass'&&dist(S.mshore,x,y)<1.7?{}:0],
['column',1,15,.66,6.5,.66,.55,(x,y,l)=>l=='dry'&&y<E.coast(x)+13&&n2(x,y,60,81)>.55?{}:0],
['mesa',0,34,.7,9,.64,.45,(x,y,l)=>l=='dry'&&y>E.bed(x)-4?{}:0],
['tree',0,18,.68,10,.63,.5,(x,y,l)=>l=='grass'||l=='low'||l=='isle'||l=='rift'||l=='farm'||l=='oldlava'?{}:0],
['tuft',0,14,.66,4.6,.66,.8,(x,y,l)=>l=='grass'||l=='low'||l=='rift'||l=='isle'||l=='oasis'?{}:0],
['rock',0,18,.66,4.5,.66,.45,(x,y,l)=>l=='grass'||l=='range'||l=='rift'||l=='oldlava'||l=='volc'||l=='low'?{}:0],
['reed',1,9,.68,6,.66,.55,(x,y,l)=>l=='mud'||l=='mshore'?{}:0],
['wave',0,19,.68,3,.66,.75,(x,y,l)=>l=='mere'||l=='deep'||l=='mirova'||l=='lake'?{}:0],
['raft',2,52,.72,7,.66,.32,(x,y,l)=>l=='mere'||l=='deep'||l=='mirova'?{}:0],
['cloud',0,36,.74,19,.7,.85,(x,y,l)=>l=='ash'?{}:0],
['bolt',0,78,.72,24,.72,.8,(x,y,l)=>l=='ash'&&y>14?{}:0],
['glass',0,15,.68,14,.68,.7,(x,y,l)=>l=='ash'?{}:0],
['ashrock',0,22,.68,6,.68,.6,(x,y,l)=>l=='ash'?{}:0],
['lava',0,13,.68,5,.68,.8,(x,y,l)=>l=='lava'?{}:0],
['fern',1,15,.68,7.5,.67,.85,(x,y,l)=>l=='oldlava'||l=='volc'?{}:0],
['dots',0,15,.68,4,.68,.6,(x,y,l)=>l=='dry'||l=='mud'||l=='mshore'?{}:0],
['dune',0,30,.68,8,.66,.6,(x,y,l)=>l=='dry'?{}:0],
['globe',2,24,.68,8,.66,.5,(x,y,l)=>l=='dry'?{}:0],
['salt',0,16,.68,5,.68,.9,(x,y,l)=>l=='salt'?{}:0],
['trunk',0,13,.66,19,.66,.95,(x,y,l)=>l=='dry'&&x>595&&x<758&&y<557?{}:0],
['crack',0,15,.68,7,.68,.8,(x,y,l)=>l=='ice'?{}:0],
['berg',0,24,.68,12,.66,.5,(x,y,l)=>l=='ice'?{}:0],
['house',3,46,.7,3.4,.68,.7,(x,y,l)=>l=='farm'?{}:0]];
const UNDER={wave:1,dots:1,dune:1,salt:1,crack:1,lava:1,cloud:1},ISO={stone:1,steam:1};
// sprites: each drawing is made once for each level, then copied
const SP=new Map();
function sprite(g,h,v,o,key){const k=g+'|'+h.toFixed(1)+'|'+v+'|'+(key||'');let s=SP.get(k);if(!s){const b=BOX[g]||[.8,1.15,.1],c=document.createElement('canvas'),m=3;c.width=Math.ceil(b[0]*h*2+m*2);c.height=Math.ceil((b[1]+b[2])*h+m*2);const q=c.getContext('2d');q.translate(b[0]*h+m,b[1]*h+m);G[g](q,h,rng(v*977+g.length*131+g.charCodeAt(0)),o||{});s={c,x:b[0]*h+m,y:b[1]*h+m};SP.set(k,s)}return s}
// towns: fixed plans, with more houses at each level (the plans are proposals)
const HSIZE=[0,0,1.75,1.15,.78,.6,.52],HN=[0,0,7,18,38,64,84],PLAN=new Map();
function plan(p){let L=PLAN.get(p.id);if(L)return L;L=[];const R=rng(p.id*31+5),ok=(x,y,d)=>L.every(q=>Math.hypot(q.x-x,(q.y-y)*1.7)>d);
 const small=p.n?1:.55,big=p.t=='fort'?1.5:p.t=='enclave'?1.1:p.t=='farm'?1:.4;
 for(let z=2;z<=ZMAX;z++){let need=HN[z]*small*(p.t=='knight'?.45:p.t=='ruin'?.4:p.t=='fort'||p.t=='mine'?.6:p.t=='enclave'?.5:1);for(let t=0;t<need*30&&L.length<need;t++){const a=R()*6.283,d=Math.sqrt(R())*.93,x=Math.cos(a)*d*p.r,y=Math.sin(a)*d*p.r*.6;if(Math.hypot(x,y*1.6)<big)continue;const wx=p.x+x,wy=p.y+y,l=land(wx,wy);
  if(p.t=='shore'&&(l=='mere'||l=='mirova'||l=='deep'||l=='mud'&&R()<.6))continue;if(p.t=='fort'&&/mere|mud|mirova|deep/.test(l))continue;if(!ok(x,y,HSIZE[z]*(p.t=='stilt'?1.15:1.05)))continue;if(p.t!='stilt'&&p.t!='enclave'&&!clear(wx,wy-.15,.33))continue;
  L.push({x,y,z,wet:/mere|mud|deep|mirova|mshore/.test(l),r:R(),v:R()*8|0})}}
 PLAN.set(p.id,L);return L}
const SYM={stilt:'town',shore:'town',farm:'town',mine:'smith',soren:'town',ruin:'ruin',enclave:'sacred',fort:'castle',knight:'tower'},SYH={stilt:[9,6.5],shore:[10,7],farm:[11,8],mine:[12,8],soren:[9,6.5],ruin:[14,9.5],enclave:[25,19,13,8.5,6,4.6,3.9],fort:[17,13.5,9,6.6,5.2,4.4,3.9],knight:[13,9.5,6.4,4.4,3.2,2.5,2.1]};
function placeItems(p,z,res,add){const f=p.o?COLOR[p.o]:0,o={flag:f,t:p.t},H=SYH[p.t],k=p.o||p.t;
 if(z<2||H.length>3){const h=(H[Math.min(z,H.length-1)])*(p.n?1:.7);add(p.x,p.y+(z<2?1.5:0),SYM[p.t],h*res,p.id%5,o,k)}
 if(z<2)return;const hs=HSIZE[z];
 for(const q of plan(p)){if(q.z>z)continue;const x=p.x+q.x,y=p.y+q.y;let g='house',m=1;
  if(p.t=='stilt'||q.wet)g='stilt',m=1.25;else if(p.t=='enclave')g='hut',m=1.2;else if(p.t=='soren')g='dome',m=1.35;else if(p.t=='ruin')g=q.r<.45?'arch':'column',m=2.5;else if(p.t=='mine'||p.t=='fort')g=q.r<.2?'smith':q.r<.3?'pit':'house';
  add(x,y,g,hs*m*(.88+q.r*.24)*res,q.v,{},'')}
 if(p.t=='farm'||p.t=='shore'){const a=p.r*.2;if(land(p.x-a,p.y-a*.4)!='mere')add(p.x-a,p.y-a*.4,'church',hs*2.3*res,1,{},'')}
 if(p.t=='farm'||p.t=='soren'){const n=p.t=='farm'?16:0;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,X=p.r*1.04,Y=p.r*.66;add(p.x+Math.cos(a)*X,p.y+Math.sin(a)*Y,'tower',hs*(i%4?1.5:2.1)*res,i%3,{},'');add((p.x*2+(Math.cos(a)+Math.cos(b))*X)/2,(p.y*2+(Math.sin(a)+Math.sin(b))*Y)/2,(c)=>{const x1=Math.cos(a)*X,y1=Math.sin(a)*Y,x2=Math.cos(b)*X,y2=Math.sin(b)*Y,mx=(x1+x2)/2,my=(y1+y2)/2,h=hs*.75;c.beginPath();c.moveTo((x1-mx)*res,(y1-my)*res);c.lineTo((x2-mx)*res,(y2-my)*res);c.lineTo((x2-mx)*res,(y2-my-h)*res);c.lineTo((x1-mx)*res,(y1-my-h)*res);c.closePath();c.fillStyle='#dccaa1';c.fill();c.strokeStyle=INK;c.lineWidth=1;c.stroke();if(z>4){c.globalAlpha=.4;for(let j=1;j<4;j++){c.beginPath();c.moveTo((x1-mx)*res,(y1-my-h*j/4)*res);c.lineTo((x2-mx)*res,(y2-my-h*j/4)*res);c.stroke()}c.globalAlpha=1}},0,0,0,'')}}}
// people on the roads: more on busy roads (rich orders), knights with the colour of the order
const WALK=RD.flatMap((l,i)=>{const o=[],st={Severast:9,Luctarond:6,Belisond:9,Quintavorn:9,Tessalorn:16,Galbrond:12,Ambrast:24,Dolmarast:46,'':14}[l.o]/.35|0;for(let k=st/2|0;k<l.pts.length;k+=st*(.6+hash(i,k,4)*.8)|0){const n=1+hash(i,k,1)*4|0;for(let j=0;j<n;j++){const q=l.pts[Math.min(l.pts.length-1,k+j*2)];o.push({x:q[0]+(hash(i,k,j)-.5)*.3,y:q[1]+.06+hash(j,k,i)*.12,g:l.o&&j==0&&hash(k,i,9)<(l.o=='Quintavorn'?.15:.55)?'knight':'man',v:hash(i,k,j+20)*9|0,o:l.o})}}return o});
// paper
const PAPERC=document.createElement('canvas');PAPERC.width=PAPERC.height=TS;{const c=PAPERC.getContext('2d'),d=c.createImageData(TS,TS),N=(x,y,n,s)=>{const g=x/TS*n,q=y/TS*n,i=g|0,j=q|0,f=sm(g-i),e=sm(q-j),v=(a,b)=>hash(a%n,b%n,s);return(v(i,j)*(1-f)+v(i+1,j)*f)*(1-e)+(v(i,j+1)*(1-f)+v(i+1,j+1)*f)*e};
 for(let y=0,i=0;y<TS;y++)for(let x=0;x<TS;x++,i+=4){const v=(N(x,y,6,1)-.5)*13+(N(x,y,24,2)-.5)*9+(N(x,y,120,3)-.5)*8+(hash(x,y,5)-.5)*7+(N(x,y*1,160,6)>.93?-7:0);d.data[i]=234+v;d.data[i+1]=217+v*1.05;d.data[i+2]=176+v*1.2;d.data[i+3]=255}c.putImageData(d,0,0)}
const GRAIN=document.createElement('canvas');GRAIN.width=GRAIN.height=TS;{const c=GRAIN.getContext('2d'),d=PAPERC.getContext('2d').getImageData(0,0,TS,TS);for(let i=0;i<d.data.length;i+=4){const v=(d.data[i]-234)*.9;d.data[i]=246+v;d.data[i+1]=243+v;d.data[i+2]=236+v}c.putImageData(d,0,0)}
const MINI=document.createElement('canvas');MINI.width=MINI.height=44;
const STAIN=Array.from({length:46},(_,i)=>[hash(i,1,1)*WW,hash(i,2,1)*WH,30+hash(i,3,1)*110,hash(i,4,1)]);
const PC=new Map(),blobP=(b,off,z)=>{const k=b.s+'|'+off.toFixed(3)+'|'+z;let p=PC.get(k);if(!p){p=new Path2D();trace(p,b,off,Math.min(5600,140*2**z));PC.set(k,p)}return p};
const vis=(b,x,y,w)=>{const r=Math.max(b.rx,b.ry)*1.25;return b.cx+r>x&&b.cx-r<x+w&&b.cy+r>y&&b.cy-r<y+w};
function drawTile(cv,z,tx,ty){const w=TU/2**z,res=Q*2**z,X=tx*w,Y=ty*w,c=cv.getContext('2d'),px=1/res;c.drawImage(PAPERC,0,0);
 const W=()=>c.setTransform(res,0,0,res,-X*res,-Y*res),shifts=[0];if(X<40)shifts.push(-WW);if(X+w>WW-40)shifts.push(WW);
 const at=(s,x0,x1,y0,y1,f)=>{for(const d of s)if(x1+d>X&&x0+d<X+w&&y1>Y&&y0<Y+w){c.save();c.setTransform(res,0,0,res,(d-X)*res,-Y*res);f();c.restore()}};
 const B=(b,f)=>{if(vis(b,X,Y,w)){c.save();W();f();c.restore()}};
 const band=(e,off,down)=>{const p=new Path2D(),st=Math.max(px*3,.02);let first=1;for(let x=X-st*2;x<=X+w+st*2;x+=st){p[first?'moveTo':'lineTo'](x,e(x)+off);first=0}if(down!=null){p.lineTo(X+w+1,down);p.lineTo(X-1,down);p.closePath()}return p};
 c.save();c.globalCompositeOperation='multiply';W();
 for(const[x,y,r,k]of STAIN)if(x+r>X&&x-r<X+w&&y+r>Y&&y-r<Y+w){const g=c.createRadialGradient(x,y,r*.2,x,y,r);g.addColorStop(0,`rgba(196,156,92,${.1+k*.14})`);g.addColorStop(1,'rgba(196,156,92,0)');c.fillStyle=g;c.fillRect(X,Y,w,w)}
 // colour washes, like water colour on paper
 const wash=(p,f,e)=>{c.fillStyle=f;c.fill(p);if(e){c.strokeStyle=e;c.lineWidth=5*px;c.stroke(p)}};
 if(Y<545&&Y+w>60){c.fillStyle='rgba(196,200,130,.34)';c.fill(band(x=>Math.min(Y+w+1,E.coast(x)),0,Math.max(Y-1,60)))}
 if(Y<335&&Y+w>100&&X<1250&&X+w>515){const st=w/40,m=MINI.getContext('2d');m.clearRect(0,0,44,44);m.fillStyle='rgb(120,142,82)';for(let i=0;i<44;i++)for(let j=0;j<44;j++)if(land(X+(i-1.5)*st,Y+(j-1.5)*st)=='forest')m.fillRect(i,j,1,1);c.globalAlpha=.42;c.imageSmoothingEnabled=true;c.drawImage(MINI,X-2*st,Y-2*st,44*st,44*st);c.globalAlpha=1}
 for(const[b,f]of[[S.soil,'rgba(150,120,70,.22)'],[S.lava2,'rgba(110,84,62,.34)'],[S.lava,'rgba(66,50,44,.74)']])if(vis(b,X,Y,w))wash(blobP(b,0,z),f,'rgba(80,50,30,.2)');
 if(Y+w>520){wash(band(E.coast,0,WH+400),'rgba(226,190,140,.42)','rgba(150,104,60,.2)');wash(band(E.bed,0,WH+400),'rgba(240,222,190,.5)');}
 for(const b of[S.salt1,S.salt2])if(vis(b,X,Y,w)){c.globalCompositeOperation='source-over';c.fillStyle='rgba(252,240,226,.8)';c.fill(blobP(b,0,z));c.globalCompositeOperation='multiply';wash(blobP(b,0,z),'rgba(244,196,184,.35)','rgba(190,110,96,.25)')}
 if(Y+w>615){c.globalCompositeOperation='source-over';c.fillStyle='rgba(228,238,232,.75)';c.fill(band(E.ice0,0,WH+400));c.globalCompositeOperation='multiply';{const p=new Path2D(),q=w/60;for(let x=X-q;x<=X+w+q;x+=q)p[x<X?'moveTo':'lineTo'](x,E.ice0(x));for(let x=X+w+q;x>=X-q;x-=q)p.lineTo(x,Math.max(E.ice0(x),E.ice(x)));p.closePath();wash(p,'rgba(120,170,186,.5)')}wash(band(E.ice,0,WH+400),'rgba(214,232,232,.5)','rgba(70,120,140,.3)')}
 c.restore();
 // fields: a grid that divides again at each second level
 if((X<90||X+w>1400)&&Y<520&&Y+w>150){const k=2**Math.floor((z+1)*.62),g=12/k;for(let i=Math.floor(X/g)-1;i<=(X+w)/g+1;i++)for(let j=Math.floor(Y/g)-1;j<=(Y+w)/g+1;j++){const n=WW/g,I=mod(i,n),x=(i+.5)*g,y=(j+.5)*g;if(land(x,y)!='farm'||!clear(x,y,g*.55+.3)||!free(x,y,1.25,0))continue;const r=(a,b)=>(hash(mod(i+a,n),j+b,31)-.5)*g*.3,s=(a,b)=>(hash(mod(i+a,n),j+b,32)-.5)*g*.3,P=[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>[((i+a)*g+r(a,b)-X)*res,((j+b)*g+s(a,b)-Y)*res]);const q=hash(I,j,33);c.save();poly(c,P,1);c.globalCompositeOperation='multiply';c.fillStyle=['#efc868','#cfcf86','#e4b95e','#b9c07a','#f0d68c'][q*5|0];c.globalAlpha=.75;c.fill();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.strokeStyle='rgba(70,46,22,.65)';c.lineWidth=.9;c.stroke();c.clip();c.strokeStyle='rgba(90,60,26,.42)';c.lineWidth=.8;const a=hash(I,j,34)*3.14,L=g*res,ox=(x-X)*res,oy=(y-Y)*res,sp=Math.max(4,L/12);for(let d=-L;d<L;d+=sp){c.beginPath();c.moveTo(ox+Math.cos(a)*L-Math.sin(a)*d,oy+Math.sin(a)*L+Math.cos(a)*d);c.lineTo(ox-Math.cos(a)*L-Math.sin(a)*d,oy-Math.sin(a)*L+Math.cos(a)*d);c.stroke()}c.restore()}}
 // ash waste
 if(Y<150){c.save();W();const p=band(E.ash,0,-400);c.globalCompositeOperation='multiply';c.fillStyle='rgba(150,122,92,.5)';c.fill(band(x=>E.ash(x)+4,0,-400));c.globalCompositeOperation='source-over';c.fillStyle='#3d322b';c.globalAlpha=.93;c.fill(p);c.globalAlpha=1;c.clip(p);c.strokeStyle='rgba(222,196,146,.13)';c.lineWidth=px;for(let y=Math.floor(Y*res/7)*7*px;y<Y+w;y+=7*px){c.beginPath();c.moveTo(X,y);for(let i=1;i<13;i++)c.lineTo(X+i*w/12,y+(n1(mod((X+i*w/12)/WW,1),64*2**z,Math.round(y*res/7))*5)*px);c.stroke()}c.restore()}
 // water
 const water=(b,off,rows)=>{c.save();W();c.fillStyle='#d9cda6';c.fill(blobP(b,off,z));c.globalCompositeOperation='multiply';c.fillStyle='rgba(104,156,178,.6)';c.fill(blobP(b,off,z));c.globalCompositeOperation='source-over';c.strokeStyle=INK;c.lineWidth=1.5*px;c.stroke(blobP(b,off,z));c.strokeStyle='rgba(38,76,88,.6)';let d=0;for(let i=0;i<rows;i++){d+=(4+i*2)*px;c.globalAlpha=.75-i*.14;c.lineWidth=.9*px;c.stroke(blobP(b,off+d,z))}c.restore()};
 const flat=(b,f,s,m)=>{c.save();W();c.fillStyle='#e6d6ae';c.fill(blobP(b,0,z));if(m)c.globalCompositeOperation='multiply';c.fillStyle=f;c.fill(blobP(b,0,z));c.globalCompositeOperation='source-over';if(s){c.strokeStyle=INK;c.lineWidth=s*px;c.stroke(blobP(b,0,z))}c.restore()};
 const river=(l,k)=>at(shifts,l.x0,l.x1,l.y0,l.y1,()=>{const rw=(l.n?5:3.6)*.74**z*(k||1);c.lineJoin=c.lineCap='round';c.strokeStyle=INK;c.lineWidth=rw+2.4*px;c.stroke(l.p);c.strokeStyle='#a3c0bd';c.lineWidth=rw;c.stroke(l.p);if(rw*res>9){c.strokeStyle='rgba(38,76,88,.4)';c.setLineDash([rw*1.6,rw*1.1]);c.lineWidth=px;c.stroke(l.p);c.setLineDash([])}});
 drawFine(c,z,X,Y,w,res,px,['ash','brook','wadi','flow','glow','path'],shifts);
 for(const l of RV)river(l);
 if(vis(S.shore,X,Y,w)){flat(S.shore,'rgba(190,150,104,.5)',1.3,1);flat(S.mud,'rgba(166,160,132,.6)',0,1);water(S.water,0,4);c.save();W();c.globalCompositeOperation='multiply';c.fillStyle='rgba(92,136,166,.5)';c.fill(blobP(S.deep,0,z));c.restore();for(const b of ISLES)if(vis(b,X,Y,w)){c.save();W();c.strokeStyle='rgba(38,76,88,.5)';c.lineWidth=.9*px;for(let i=1;i<4;i++){c.globalAlpha=.8-i*.2;c.stroke(blobP(b,-i*4.5*px,z))}c.restore();flat(b,'rgba(170,180,112,.6)',1.4,1)}}
 if(vis(S.mshore,X,Y,w)){flat(S.mshore,'rgba(206,164,116,.5)',1.2,1);water(S.mwater,0,3);c.save();W();c.globalCompositeOperation='multiply';c.fillStyle='rgba(92,136,166,.5)';c.fill(blobP(S.mdeep,0,z));c.restore()}
 drawFine(c,z,X,Y,w,res,px,['tide'],[0]);
 for(const b of LAKES)if(vis(b,X,Y,w)){flat({...b,rx:b.rx*1.1+.5,ry:b.ry*1.12+.5,s:b.s+50,k:b.k},'rgba(196,196,136,.6)',.8,1);water(b,0,b.rx*res>30?3:b.rx*res>12?1:0);c.save();W();c.globalCompositeOperation='multiply';c.fillStyle='rgba(92,146,176,.45)';c.fill(blobP(b,0,z));c.restore()}
 for(const b of OASIS)if(vis(b,X,Y,w))flat(b,'rgba(176,182,104,.7)',1,1);
 drawCuts(c,z,X,Y,w,res,px);
 // coast lines
 c.save();W();c.strokeStyle='rgba(74,46,24,.7)';if(Y+w>515&&Y<560){c.lineWidth=1.2*px;c.stroke(band(E.coast,0));c.globalAlpha=.4;c.lineWidth=.8*px;c.stroke(band(E.coast,4*px));c.stroke(band(E.coast,9*px));c.setLineDash([6*px,5*px]);c.stroke(band(E.bed,0));c.setLineDash([]);c.globalAlpha=1}if(Y+w>615&&Y<665){c.strokeStyle='rgba(50,90,106,.8)';c.lineWidth=1.3*px;c.stroke(band(E.ice,0));c.globalAlpha=.55;c.stroke(band(E.ice0,0))}for(const b of[S.salt1,S.salt2])if(vis(b,X,Y,w)){c.strokeStyle='rgba(150,84,70,.6)';c.lineWidth=px;c.stroke(blobP(b,0,z))}if(vis(S.lava,X,Y,w)){c.strokeStyle=INK;c.lineWidth=1.3*px;c.stroke(blobP(S.lava,0,z))}c.restore();
 c.globalCompositeOperation='multiply';c.drawImage(GRAIN,0,0);c.globalCompositeOperation='source-over';
 // small drawings
 const It=[],Un=[],put=(list,x,y,g,h,v,o,k)=>{if(typeof g=='function'){if(x>X-8&&x<X+w+8&&y>Y-6&&y<Y+w+8)list.push([y,(x-X)*res,(y-Y)*res,g]);return}if(h<2.5)return;const b=BOX[g]||[.8,1.15,.1],m=h*px;if(x+b[0]*m<X||x-b[0]*m>X+w||y+b[2]*m<Y||y-b[1]*m>Y+w)return;list.push([y,(x-X)*res,(y-Y)*res,sprite(g,h,v,o,k)])};
 const q0=X-30,all=(x,y,...r)=>{for(const d of shifts)put(It,x+d,y,...r)};
 LAY.forEach(([g,z0,d0,dr,h0,hr,pr,test],li)=>{if(z<z0)return;const hu=h0*hr**z,b=BOX[g]||[.8,1.15,.1],mx=hu*b[0],up=hu*b[1],dn=hu*b[2],U=UNDER[g];for(let k=z0;k<=z;k++){const nx=Math.round(WW/(d0*dr**k)),s=WW/nx;for(let j=Math.floor((Y-dn)/s)-1;j<=(Y+w+up)/s+1;j++){if(j*s>WH||j<-1)continue;for(let i=Math.floor((X-mx)/s)-1;i<=(X+w+mx)/s+1;i++){const I=mod(i,nx),sd=li*50+k;if(hash(I,j,sd)>pr)continue;const jt=g=='peak'?.5:.8,x=(i+(1-jt)/2+hash(I,j,sd+1000)*jt)*s,y=(j+(1-jt)/2+hash(I,j,sd+2000)*jt)*s;if(x+mx<X||x-mx>X+w||y+dn<Y||y-up>Y+w)continue;const xm=mod(x,WW),o=test(xm,y,land(xm,y));if(!o)continue;if(xm<560&&cutAt(xm,y-(g=='hill'?hu*.3:0),g=='hill'?hu*1.25:.25+hu*.12))continue;if(g=='hill'&&xm<560&&(inLake(xm,y-hu*.5,1.6)||inLake(xm,y,1.5)))continue;if(!U){if(!free(xm,y,z<2?1:1.12,g=='wave'?0:hu*.9))continue;const big=g=='volcano'||g=='mesa'||g=='peak'||g=='rim'||g=='hill',rc=big?hu*(z?.42:g=='peak'?.12:.3):z<2?1.6:.35+.8*.7**z;if(g=='hamlet'&&!clear(xm,y,hu*.7))continue;if(!clear(xm,y,rc,rc+(z||!big?1.4*.74**z+(big?hu*.2:0):0))||big&&z&&!clear(xm,y-hu*.55,rc*.8))continue}else if(g=='wave'&&!free(xm,y,.8,0))continue;const vv=1+hash(I,j,sd+3000)*(g=='tree'?12:7)|0,sc=[.84,1,1.16][hash(I,j,sd+4000)*3|0];put(U?Un:It,x,y,g,hu*sc*res,vv,o,(o.snow?'s':'')+(o.fill||'')+(o.dead||''))}}}});
 for(const[y,x,Yp,s]of Un)c.drawImage(s.c,x-s.x,Yp-s.y);
 // roads
 for(const l of WOOD)at([0],l.x0,l.x1,l.y0,l.y1,()=>{const rw=Math.max(1.5*.66**z,2.2*px);c.strokeStyle=INK;c.lineWidth=rw+1.6*px;c.stroke(l.p);c.strokeStyle='#c39a62';c.lineWidth=rw;c.stroke(l.p);if(rw*res>4){c.strokeStyle='rgba(60,36,18,.7)';c.lineWidth=rw;c.setLineDash([px,Math.max(4*px,rw*.35)]);c.stroke(l.p);c.setLineDash([])}});
 drawBridges(c,z,X,Y,w,res,px);
 for(const l of RD)at(shifts,l.x0,l.x1,l.y0,l.y1,()=>{const rw=l.w*.62*.66**z+1.2*px,col=COLOR[l.o];c.lineJoin='round';c.strokeStyle='rgba(60,36,18,.9)';c.lineWidth=rw+2.6*px;c.stroke(l.p);c.strokeStyle='#f3e3b8';c.lineWidth=rw+.6*px;c.stroke(l.p);c.strokeStyle=col;c.lineWidth=Math.max(rw*(z<3?.8:.16),1.3*px);if(!l.o)c.setLineDash([3*px,4*px]);else if(z>2)c.setLineDash([12*px,7*px]);c.stroke(l.p);c.setLineDash([])});
 // placed things
 VOLC.forEach(([x,y,h,o],i)=>all(x,y,'volcano',h*.68**z*res,i+1,o,o.lake?'l':'r'));DEAD.forEach(([x,y,h],i)=>all(x,y,'volcano',h*.72**z*res,i+20,{dead:1},'d'));
 for(const p of PLACES)if(near(p.x,X+w/2)<w/2+30&&near(p.x,X+w/2)>-w/2-30&&p.y>Y-30&&p.y<Y+w+40)placeItems(p,z,res,all);
 if(z>1)for(const q of FLOOR){if(q[2]<=z&&q[0]>X-9&&q[0]<X+w+9)all(q[0],q[1],q[3],q[4]*(q[3]=='steam'?.66:.64)**z*res,q[5],{},'')}
 if(z>3){const h=[0,0,0,0,.44,.3,.24][z]*res;for(const m of WALK)all(m.x,m.y,m.g,h,m.v,{flag:COLOR[m.o]},m.g=='knight'?m.o:'')}
 if(z<5)all(866,322,'serpent',8*.66**z*res,1,{},'');
 It.sort((a,b)=>a[0]-b[0]);for(const[y,x,Yp,s]of It){if(typeof s=='function'){c.save();c.translate(x,Yp);s(c);c.restore()}else c.drawImage(s.c,Math.round(x-s.x),Math.round(Yp-s.y))}
 return cv}
