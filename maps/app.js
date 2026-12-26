// The camera, the labels, the pictures on the map and the cards.
{
const $=i=>document.getElementById(i),cv=$('map'),ctx=cv.getContext('2d'),phone=()=>innerWidth<=700,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,m=>'&#'+m.charCodeAt()+';'),SMAX=62;
let vw=0,vh=0,dpr=1,cam={x:750,y:340,s:1},dirty=true,sel=null,anim=null,vel=null;
const smin=()=>Math.min(vw/WW,vh/WH);
const clampCam=()=>{cam.s=Math.max(smin(),Math.min(SMAX,cam.s));const h=vh/2/cam.s;cam.y=h*2>=WH?WH/2:Math.max(h,Math.min(WH-h,cam.y));cam.x=mod(cam.x,WW);dirty=true};
const size=()=>{const o=cam.s<=smin()*1.02||!vw;vw=innerWidth;vh=innerHeight;dpr=Math.min(devicePixelRatio||1,phone()?2.25:2);cv.width=vw*dpr;cv.height=vh*dpr;if(o)cam.s=smin();clampCam()};
const sx=x=>vw/2+near(x,cam.x)*cam.s,sy=y=>vh/2+(y-cam.y)*cam.s,wx=x=>cam.x+(x-vw/2)/cam.s,wy=y=>cam.y+(y-vh/2)/cam.s;

// ---- tiles
const tiles=new Map(),MAXT=()=>phone()?110:190;let queue=[],pool=[],frameNo=0;
const key=(z,x,y)=>z+'/'+x+'/'+y;
function need(z,x,y,d){const n=5*2**z,k=key(z,mod(x,n),y);let t=tiles.get(k);if(!t){t={z,x:mod(x,n),y,cv:null,born:0};tiles.set(k,t)}t.used=frameNo;if(!t.cv)queue.push([d,t]);return t}
function make(ms){queue.sort((a,b)=>a[0]-b[0]);const t0=performance.now();let n=0;for(const[,t]of queue){if(t.cv)continue;const c=pool.pop()||document.createElement('canvas');c.width=c.height=TS;t.cv=drawTile(c,t.z,t.x,t.y);t.born=performance.now();n++;if(performance.now()-t0>ms)break}if(n)dirty=true;
 if(tiles.size>MAXT()){const o=[...tiles].filter(([,t])=>t.z>0&&t.used<frameNo-2).sort((a,b)=>a[1].used-b[1].used);for(const[k,t]of o.slice(0,tiles.size-MAXT())){if(t.cv)pool.push(t.cv);tiles.delete(k)}}}
function drawMap(now){const sd=cam.s*dpr,z=Math.max(0,Math.min(ZMAX,Math.ceil(Math.log2(sd/Q)-.35))),w=TU/2**z,x0=wx(0),x1=wx(vw),y0=Math.max(0,wy(0)),y1=Math.min(WH-.01,wy(vh));queue=[];
 for(let i=Math.floor(x0/w);i<=x1/w;i++)for(let j=Math.floor(y0/w);j<=y1/w;j++){const t=need(z,i,j,Math.hypot((i+.5)*w-cam.x,(j+.5)*w-cam.y)),X=(i*w-cam.x)*cam.s*dpr+vw*dpr/2,Y=(j*w-cam.y)*cam.s*dpr+vh*dpr/2,D=w*sd,a=t.cv?(still?1:Math.min(1,(now-t.born)/220)):0;
  const px=Math.floor(X),py=Math.floor(Y),pw=Math.floor(((i+1)*w-cam.x)*cam.s*dpr+vw*dpr/2)-px,ph=Math.floor(((j+1)*w-cam.y)*cam.s*dpr+vh*dpr/2)-py;
  if(a<1){let done=0;for(let u=1;u<=z&&!done;u++){const f=2**u,p=tiles.get(key(z-u,mod(Math.floor(i/f),5*2**(z-u)),Math.floor(j/f)));if(p&&p.cv){p.used=frameNo;const q=TS/f;ctx.drawImage(p.cv,mod(i,f)*q,mod(j,f)*q,q,q,px,py,pw,ph);done=1}}
   if(!done){ctx.fillStyle='#e3d2a4';ctx.fillRect(px,py,pw,ph)}
   // finer tiles that are ready, when the reader zooms out
   if(z<ZMAX&&!t.cv)for(let a=0;a<2;a++)for(let b=0;b<2;b++){const p=tiles.get(key(z+1,mod(i*2+a,10*2**z),j*2+b));if(p&&p.cv){p.used=frameNo;ctx.drawImage(p.cv,X+a*D/2,Y+b*D/2,D/2+1,D/2+1)}}if(a>0)dirty=true}
  if(a>0){ctx.globalAlpha=a;ctx.drawImage(t.cv,px,py,pw,ph);ctx.globalAlpha=1}}
 // the first level always stays ready
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)need(0,i,j,1e5)}

// ---- where the animals live on the map: a fixed place in the right land
const TEST={M:l=>/mere|deep|mud|isle/.test(l),T:l=>l=='forest',G:l=>l=='grass'||l=='low',F:l=>l=='farm',H:l=>l=='range',V:l=>/lava|volc/.test(l),A:l=>l=='ash',C:l=>l=='rift'||l=='lake',S:l=>/mirova|mshore/.test(l),D:l=>/dry|salt/.test(l)};
const AREA={M:[670,230,430,175],T:[550,150,690,150],G:[500,330,660,195],F:[1385,150,190,365],H:[0,60,1500,130],V:[1235,165,200,350],A:[0,8,1500,105],C:[85,140,390,385],S:[1070,440,130,75],D:[0,535,1500,96]};
const FIX={S3:[1086,554],S4:[1048,556],S8:[1076,533],S6:[1057,429],M5:[900,322],M1:[866,330],M8:[725,341],M7:[906,404],M11:[1000,390],G10:[570,478],C4:[212,392],D4:[1250,592]};
{const used=[];ANIMALS.forEach((a,i)=>{const L=a.c[0],[X,Y,W,H]=AREA[L];let p=FIX[a.c],m=L=='S'?11:L=='F'||L=='C'?15:20;for(let t=0;!p&&t<4000;t++){if(t%200==199)m*=.9;const x=mod(X+hash(i,t,61)*W,WW),y=Y+hash(i,t,62)*H;if(!TEST[L](land(x,y)))continue;if(PLACES.some(q=>Math.hypot(near(q.x,x),(q.y-y)*1.2)<q.r+3))continue;if(used.some(q=>Math.hypot(near(q[0],x),q[1]-y)<m))continue;p=[x,y]}a.x=p[0];a.y=p[1];used.push(p)})}
const pics=new Map(),pic=f=>{let i=pics.get(f);if(!i){i=new Image();i.onload=()=>{i.ok=performance.now();dirty=true};i.src='img/'+f;pics.set(f,i)}return i};

// ---- labels
const TITLE='"Grenze Gotisch","Old English Text MT",Georgia,serif',FELL='"IM Fell English",Georgia,serif';
const inkOf=o=>o=='Luctarond'?'#8a5a00':COLOR[o];let boxes=[],hits=[],shown={a:true,b:true,r:true};
const over=(b,m=0)=>boxes.some(q=>b[0]<q[2]+m&&b[2]>q[0]-m&&b[1]<q[3]+m&&b[3]>q[1]-m);
const put=(b,item)=>{boxes.push(b);if(item)hits.push([b,item])};
const halo=(t,x,y,f,ink,back,a=1)=>{ctx.font=f;ctx.globalAlpha=a;ctx.lineJoin='round';ctx.strokeStyle=back;ctx.lineWidth=4;ctx.strokeText(t,x,y);ctx.fillStyle=ink;ctx.fillText(t,x,y);ctx.globalAlpha=1};
const fade=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
function labels(now){ctx.setTransform(dpr,0,0,dpr,0,0);boxes=[];hits=[];const s=cam.s,r=s/smin(),on=(x,y,m)=>x>-m&&x<vw+m&&y>-m&&y<vh+m;ctx.textAlign='center';ctx.textBaseline='alphabetic';
 const t=$('title').getBoundingClientRect(),g=$('tools').getBoundingClientRect(),q=$('zoom').getBoundingClientRect();for(const e of[t,g,q])boxes.push([e.left-6,e.top-6,e.right+6,e.bottom+6]);
 const small=phone();
 // the chosen place
 if(sel&&sel.at&&sel.r){const x=sx(sel.at[0]),y=sy(sel.at[1]);ctx.strokeStyle='#8f2418';ctx.lineWidth=2.5;ctx.setLineDash([7,5]);ctx.beginPath();const R=Math.max(20,sel.r*s*1.12);ctx.ellipse(x,y,R,R*.72,0,0,7);ctx.stroke();ctx.setLineDash([])}
 // place names first: larger places win
 const rank={fort:2,farm:0,stilt:1,shore:1,ruin:1,enclave:3,soren:3,mine:4,knight:5},L=PLACES.filter(p=>p.n).sort((a,b)=>rank[a.t]-rank[b.t]);
 const up={fort:15,farm:9,stilt:7,shore:8,ruin:11,enclave:22,soren:7,mine:14,knight:13};
 for(const p of PLACES){const x=sx(p.x),y=sy(p.y);if(on(x,y,60)){const R=Math.max(p.r*s*.95,small?20:14);hits.push([[x-R,y-Math.max(R*.8,up[p.t]*s*.68**Math.max(0,Math.log2(s))),x+R,y+R*.65],{p}])}}
 // lands
 for(const l of LANDS){const big=l.s*s*(small?1.25:1),f=Math.max(small?13:15,Math.min(big,small?46:74))*(l.s<15&&s<1.4?.95:1);const a=1-fade(s,5+20/l.s*3,9+20/l.s*5);if(a<=0||l.s<13&&s<(small?.85:.95)||l.s<17&&s<.5)continue;
  for(const[X,Y]of l.at){const x=sx(X),y=sy(Y);if(!on(x,y,260))continue;const dark=l.id=='ash'||l.id=='lava'||l.id=='mere'||l.id=='mirova',F=l.s>20?`600 ${f}px ${TITLE}`:`italic ${f}px ${FELL}`;ctx.font=F;ctx.letterSpacing=(l.s>20?f*.09:f*.05)+'px';const w=ctx.measureText(l.n).width/2;if(hits.some(q=>q[1].l==l&&Math.abs((q[0][0]+q[0][2])/2-x)<420)){ctx.letterSpacing='0px';continue}const b=[x-w-3,y-f*.78,x+w+3,y+f*.24];if(!over(b)){halo(l.n,x,y,F,dark?'#f7e9c4':'#3a2412',dark?'rgba(36,30,26,.55)':'rgba(240,226,188,.75)',a);put(b,{l})}ctx.letterSpacing='0px'}}
 for(const p of L){const x=sx(p.x),y=sy(p.y);if(!on(x,y,80))continue;const m=p.t=='knight'||p.t=='mine';if(r<(small?1.7:1)*(m?1.25:1)&&s<(m?1:.62))continue;const f=Math.min(30,(small?14:15.5)+Math.max(0,Math.log2(s))*2.3)*(m?.94:1),F=(p.t=='fort'?'':'')+`${f}px ${FELL}`;ctx.font=F;const w=ctx.measureText(p.n).width/2,z=Math.max(0,Math.log2(s*dpr/Q)),lo=s>2.2?p.r*s*.62+f*.9:f*1.02,hi=s>2.2?p.r*s*.62+f*.5+(up[p.t]*s*.15):up[p.t]*s*.72**z+5,sd=(s>2.2?p.r*s:7*s)+w+6;
  for(const[dx,dy]of[[0,lo],[0,-hi],[sd,f*.3],[-sd,f*.3]]){const b=[x+dx-w-2,y+dy-f*.76,x+dx+w+2,y+dy+f*.24];if(over(b,1))continue;halo(p.n,x+dx,y+dy,F,p.o?inkOf(p.o):'#2c1a0b','rgba(243,230,194,.92)');put(b,{p});break}}
 // road and river names follow the line
 if(shown.r&&s>(small?.75:.95))for(const l of[...RD,...RV.filter(q=>q.n)]){const road=l.w;const f=Math.min(24,13+Math.log2(Math.max(1,s))*2.4),txt=l.n,F=`italic ${f}px ${FELL}`;ctx.font=F;ctx.letterSpacing='1px';const w=ctx.measureText(txt).width/2+4;let last=null;const n=l.pts.length,st=Math.max(4,Math.round(24/s/.35));for(let i=st;i<n-st;i+=st){const c=l.pts[i],x=sx(c[0]),y=sy(c[1]);if(!on(x,y,-w*.6))continue;if(last&&Math.hypot(x-last[0],y-last[1])<620)continue;const k=Math.max(2,Math.round(w/s/.35)),a=l.pts[Math.max(0,i-k)],b=l.pts[Math.min(n-1,i+k)];if(Math.hypot(b[0]-a[0],b[1]-a[1])*s<w*1.7)continue;let an=Math.atan2(b[1]-a[1],b[0]-a[0]);if(an>1.57)an-=3.1416;if(an<-1.57)an+=3.1416;const mx=sx((a[0]+b[0])/2),my=sy((a[1]+b[1])/2),off=-(5+Math.min(20,s*.35)),c1=Math.abs(Math.cos(an)),s1=Math.abs(Math.sin(an)),X=mx-Math.sin(an)*off,Y=my+Math.cos(an)*off,B=[X-w*c1-f*.4*s1,Y-w*s1-f*.6*c1,X+w*c1+f*.4*s1,Y+w*s1+f*.3*c1];if(over(B))continue;ctx.save();ctx.translate(X,Y);ctx.rotate(an);halo(txt,0,0,F,road?inkOf(l.o):'#24505e','rgba(243,230,194,.9)');ctx.restore();put(B,{r:l});last=[x,y]}ctx.letterSpacing='0px'}
 // pictures: huge beasts, then animals
 const plate=(img,x,y,w,h,a,name,item,sub)=>{const cap=name&&w>62,f=Math.min(20,12+w/22),b=[x-w/2-5,y-h/2-5,x+w/2+5,y+h/2+5+(cap?f*1.2:0)];if(!on(x,y,w))return;if(over(b,3))return;ctx.globalAlpha=a;ctx.save();ctx.shadowColor='rgba(40,20,5,.55)';ctx.shadowBlur=8;ctx.shadowOffsetY=2;ctx.fillStyle='#ead8ad';ctx.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);ctx.restore();if(img.ok)ctx.drawImage(img,x-w/2,y-h/2,w,h);ctx.globalAlpha=a*.8;ctx.strokeStyle='#4a2f16';ctx.lineWidth=1;ctx.strokeRect(b[0]+1.5,b[1]+1.5,b[2]-b[0]-3,b[3]-b[1]-3);ctx.globalAlpha=a;if(cap){ctx.font=`${f}px ${FELL}`;ctx.fillStyle='#33210f';ctx.fillText(name,x,y+h/2+f*.98,w)}ctx.globalAlpha=1;put(b,item)};
 if(shown.b){const a=fade(r,1.75,1.9);if(a>0)for(const b of BEASTS)b.at.forEach(([X,Y])=>{const w=Math.min(small?250:400,Math.max(74,58*s**.75)),x=sx(X),y=sy(Y);if(!on(x,y,w))return;const i=pic(b.img),h=i.ok?w*i.height/i.width:w*.45;plate(i,x,y,w,h,a,'The '+b.n.toLowerCase(),{b})})}
 if(shown.a){const a=fade(s,3.3,3.5);if(a>0)for(const n of ANIMALS){const w=Math.min(small?150:200,Math.max(48,17*s**.72)),x=sx(n.x),y=sy(n.y);if(on(x,y,w))plate(pic(n.c+'.jpg'),x,y,w,w,a,n.n,{a:n})}}}

// empty parchment above and below the world on a tall screen: the giant, and a compass
function margins(){const g=sy(0);if(g<70)return;ctx.setTransform(dpr,0,0,dpr,0,0);const R=Math.min(g*.32,vw*.26,150),x=vw/2,y=g*.54;ctx.strokeStyle=INK;ctx.save();ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.fillStyle='#dfc48f';ctx.fill();ctx.clip();const c=['#c9985e','#e7d2a2','#b98556','#ecdcb4','#cfa56c'];for(let i=0;i<13;i++){const Y=y-R+i*R/6.2;ctx.fillStyle=c[i%5];ctx.beginPath();ctx.moveTo(x-R,Y);ctx.quadraticCurveTo(x,Y+R*.2,x+R,Y);ctx.lineTo(x+R,Y+R/8);ctx.quadraticCurveTo(x,Y+R*.34,x-R,Y+R/8);ctx.fill()}ctx.fillStyle='rgba(70,40,20,.32)';ctx.beginPath();ctx.arc(x+R*.5,y+R*.3,R*1.15,0,7);ctx.arc(x-R*.12,y-R*.1,R*1.15,0,7,true);ctx.fill('evenodd');ctx.lineWidth=.8;ctx.globalAlpha=.5;for(let i=0;i<30;i++){const Y=y-R+i*R/14;ctx.beginPath();ctx.moveTo(x-R,Y);ctx.quadraticCurveTo(x,Y+R*.2,x+R,Y);ctx.stroke()}ctx.restore();ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.stroke();ctx.textAlign='center';ctx.font=`italic 17px ${FELL}`;ctx.fillStyle=INK;ctx.fillText('The giant, above the Mere',x,y+R+24);
 const Y=vh-g*.56,q=Math.min(g*.3,vw*.19,95);ctx.lineWidth=1.3;for(const k of[1,.92,.55]){ctx.beginPath();ctx.arc(x,Y,q*k*.8,0,7);ctx.stroke()}for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8*0,l=i%2?q*.62:q*1.02,b=q*.13;ctx.save();ctx.translate(x,Y);ctx.rotate(a);for(const m of[-1,1]){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(m*b,-b*1.1);ctx.lineTo(0,-l);ctx.closePath();ctx.fillStyle=m<0?'#f1e3bf':i%2?'#7d5a34':'#8f2418';ctx.fill();ctx.stroke()}ctx.restore()}ctx.font=`600 21px ${TITLE}`;ctx.fillStyle=INK;ctx.fillText('N',x,Y-q*1.1)}

// ---- one frame
let bg=null;function frame(now){frameNo++;if(anim)step(now);if(vel&&!anim){cam.x-=vel[0]/cam.s;cam.y-=vel[1]/cam.s;vel=[vel[0]*.93,vel[1]*.93];if(Math.hypot(...vel)<.25)vel=null;clampCam()}
 if(dirty){dirty=false;ctx.setTransform(1,0,0,1,0,0);if(!bg)bg=ctx.createPattern(PAPERC,'repeat');ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);const x0=Math.max(0,(vw/2-WW/2*cam.s)*dpr),y0=Math.max(0,sy(0)*dpr),y1=Math.min(vh,sy(WH))*dpr;ctx.save();ctx.beginPath();ctx.rect(x0,y0,cv.width-2*x0,y1-y0);ctx.clip();drawMap(now);ctx.restore();if(x0>1||y0>1){ctx.strokeStyle='#4a3018';ctx.lineWidth=3*dpr;ctx.strokeRect(x0-1,y0-1,cv.width-2*x0+2,y1-y0+2);ctx.lineWidth=dpr;ctx.strokeRect(x0-6*dpr,y0-6*dpr,cv.width-2*x0+12*dpr,y1-y0+12*dpr)}margins();labels(now);where();if(queue.length){make(drag||anim||vel?9:26);dirty=true}}
 requestAnimationFrame(frame)}
const NAMES={ash:'Ash waste',range:'High range',forest:'Great forest',mere:'The Mere',deep:'The Mere, deep water',mud:'Mud flats of the Mere',isle:'An island of the Mere',mirova:'Mirova, the small sea',mshore:'The shore of Mirova',lake:'Rift lakes',rift:'Near the crevices',lava:'Lava fields',oldlava:'Old lava soil',volc:'Volcanoes',farm:'Farmlands',low:'Old low range',grass:'Grassland',dry:'Dry Sea',salt:'Salt flat',oasis:'Good soil in the Dry Sea',ice:'South ice'};let hereT='';
function where(){let t='The whole world';if(cam.s>smin()*1.6){const p=PLACES.find(p=>p.n&&Math.hypot(near(p.x,cam.x),(p.y-cam.y)*1.4)<p.r);t=p?p.n:NAMES[land(cam.x,cam.y)]}if(t!=hereT){hereT=t;$('here').textContent=t}}

// ---- move
function fly(x,y,s,ms=1500){vel=null;const a={...cam},dx=near(x,a.x),dy=y-a.y,d=Math.hypot(dx,dy);s=Math.max(smin(),Math.min(SMAX,s));if(still){cam={x,y,s};return clampCam()}const mid=Math.min(a.s,s,Math.max(smin(),Math.min(vw,vh)*.8/Math.max(d,1)));anim={a,dx,dy,s,mid,t:performance.now(),ms:Math.min(2200,ms*.55+d*2.4+Math.abs(Math.log2(s/a.s))*130)};dirty=true}
function step(now){const A=anim,u=Math.min(1,(now-A.t)/A.ms),e=u<.5?4*u*u*u:1-(-2*u+2)**3/2,l=Math.log,s0=l(A.a.s),s1=l(A.s),sm=l(A.mid),dip=Math.min(0,sm-(s0+s1)/2);cam.s=Math.exp(s0+(s1-s0)*e+dip*4*e*(1-e));cam.x=A.a.x+A.dx*e;cam.y=A.a.y+A.dy*e;clampCam();if(u>=1)anim=null}
function zoomAt(k,x=vw/2,y=vh/2){const a=wx(x),b=wy(y);cam.s=Math.max(smin(),Math.min(SMAX,cam.s*k));cam.x=a-(x-vw/2)/cam.s;cam.y=b-(y-vh/2)/cam.s;clampCam()}
const glide=k=>{const s=Math.max(smin(),Math.min(SMAX,cam.s*k));anim={a:{...cam},dx:0,dy:0,s,mid:Math.max(cam.s,s),t:performance.now(),ms:still?1:280}};
let drag=null,pts=new Map(),tap=0,moved=0;const bye=()=>{$('hint').style.opacity=0};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);anim=vel=null;if(pts.size==1){moved=0;drag={x:e.clientX,y:e.clientY,v:[0,0],t:performance.now()}}else moved=99;cv.classList.add('drag')});
cv.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o){const h=hit(e.clientX,e.clientY,1);cv.classList.toggle('hit',!!h);return}const n=[e.clientX,e.clientY];if(pts.size==1&&drag){const dx=n[0]-o[0],dy=n[1]-o[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved>5){cam.x-=dx/cam.s;cam.y-=dy/cam.s;drag.v=[drag.v[0]*.6+dx*.4,drag.v[1]*.6+dy*.4];drag.t=performance.now();clampCam();bye()}}else if(pts.size==2){const[p,q]=[...pts.values()],d0=Math.hypot(p[0]-q[0],p[1]-q[1]),m0=[(p[0]+q[0])/2,(p[1]+q[1])/2];pts.set(e.pointerId,n);const[a,b]=[...pts.values()],d1=Math.hypot(a[0]-b[0],a[1]-b[1]),m1=[(a[0]+b[0])/2,(a[1]+b[1])/2];cam.x-=(m1[0]-m0[0])/cam.s;cam.y-=(m1[1]-m0[1])/cam.s;zoomAt(d1/Math.max(1,d0),...m1);bye()}pts.set(e.pointerId,n)});
const upf=e=>{if(!pts.delete(e.pointerId))return;if(!pts.size){cv.classList.remove('drag');const now=performance.now();if(e.type=='pointerup'&&moved<=5){if(now-tap<300){glide2(e.clientX,e.clientY);tap=0}else{tap=now;click(e.clientX,e.clientY)}}else if(drag&&now-drag.t<60&&!still&&moved<1e4)vel=drag.v;drag=null}else{drag=null;const p=[...pts.values()][0];drag={x:p[0],y:p[1],v:[0,0],t:0}}};
cv.addEventListener('pointerup',upf);cv.addEventListener('pointercancel',upf);
const glide2=(x,y)=>{const s=Math.min(SMAX,cam.s*2.4),a=wx(x),b=wy(y);fly(a-(x-vw/2)/s,b-(y-vh/2)/s,s,500)};
cv.addEventListener('wheel',e=>{e.preventDefault();anim=vel=null;const d=e.deltaY*(e.deltaMode==1?18:e.deltaMode==2?300:1);zoomAt(Math.exp(-Math.max(-160,Math.min(160,d))*(e.ctrlKey?.011:.0022)),e.clientX,e.clientY);bye()},{passive:false});
cv.addEventListener('keydown',e=>{const k=e.key,d=90/cam.s;if(k=='ArrowLeft')cam.x-=d;else if(k=='ArrowRight')cam.x+=d;else if(k=='ArrowUp')cam.y-=d;else if(k=='ArrowDown')cam.y+=d;else if(k=='+'||k=='=')return glide(1.6);else if(k=='-')return glide(.625);else if(k=='0')return whole();else if(k=='Escape')return close();else return;e.preventDefault();anim=null;clampCam()});
const whole=()=>{close();fly(750,340,smin())};$('in').onclick=()=>{glide(2);bye()};$('out').onclick=()=>glide(.5);$('all').onclick=whole;

// ---- cards
const hit=(x,y,quick)=>{for(let i=hits.length-1;i>=0;i--){const[b,o]=hits[i];if(o.p&&i<PLACES.length*2&&b[2]-b[0]>0){}if(x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3])return o}return null};
function click(x,y){const h=hit(x,y);h?show(h):close()}
const by=n=>ORDERS.find(o=>o.n==n),img=(f,a)=>f?`<img class="p" src="img/${f}" alt="${esc(a)}">`:'',dl=a=>'<dl>'+a.filter(r=>r[1]).map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')+'</dl>';
const arms=n=>{const o=by(n);return o?`<div class="arms"><img src="img/arms-${o.n.toLowerCase()}.webp" alt="Coat of arms of ${o.n}"><div><h3>${o.n}</h3><p class="m">“${esc(o.m)}”</p><p>${esc(o.s)}. ${esc(o.t)}</p></div></div>`:''};
const PIC={stilt:'mere-low-tide.jpg',enclave:'people-olmiri.jpg',soren:'people-sorenai.jpg',farm:'farmlands.jpg',ruin:'dry-sea.jpg'};
const id=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function show(h,go){let t='',at=null,r=0,hash='',z=0;
 if(h.p){const p=h.p;at=[p.x,p.y];r=p.r;z=p.t=='knight'?26:18;hash=p.n&&id(p.n);t=`<h2>${esc(p.n||'A stilt village')}</h2><p class="k">${esc(p.k)}</p>${img(PIC[p.t],p.t=='enclave'?'The Olmiri':p.t=='soren'?'The Sorenai':p.k)}<p>${esc(p.d)}</p>`+(HIDDEN[p.n]?`<p>The name hides a huge beast, the ${HIDDEN[p.n].toLowerCase()}. The knights forgot this.</p>`:'')+arms(p.o)+'<p class="n">The place and its name are decided. The streets and houses in the drawing are a proposal.</p>'}
 else if(h.l){const l=h.l;hash=l.id;at=null;t=`<h2>${esc(l.n)}</h2>${img(l.img,l.n)}<p>${esc(l.d)}</p>`;z=l.s>20?3:4.5;r=0;h.go=l.at[0]}
 else if(h.r){const l=h.r;hash=id(l.n);const o=by(l.o);t=l.w?`<h2>${l.n}</h2><p class="k">${o?'Road of '+l.o:'Free road'}</p><p>${esc(o?o.w:'It joins the four farm cities. The cities keep it free, and no order holds it.')}</p>${arms(l.o)}`:`<h2>${l.n}</h2><p class="k">River</p><p>It runs from the Mere to the small sea Mirova. The Ondavan fight each other over it. Once a year, millions of river runners fill it, and rafts and armies stop.</p>`;h.go=l.pts[l.pts.length>>1];z=5}
 else if(h.a){const a=h.a;at=[a.x,a.y];z=9;hash='animal-'+a.c.toLowerCase();t=`<h2>${esc(a.n)}</h2><p class="k">${esc(a.m)}</p>${img(a.c+'.jpg',a.n)}<p>${esc(a.t)}</p>${dl([['Eats',a.eats],['Eaten by',a.by],['Sign',a.sign],['Danger',a.danger],['Escape',a.esc]])}<p class="n">The land of this animal is decided. The exact place on the map is a proposal.</p>`}
 else if(h.b){const b=h.b;at=b.at[0];z=4;hash='beast-'+id(b.n);t=`<h2>${b.a}</h2><p class="k">The ${b.n.toLowerCase()}, a huge beast. ${esc(b.land)}</p>${img(b.img,'The '+b.n.toLowerCase())}<p>${esc(b.d)}</p>${dl([['Its mark on people',b.mark]])}<p class="n">The land of this beast is decided. The exact place on the map is a proposal.</p>`}
 $('card').innerHTML=`<button class="x" aria-label="Close">×</button>${t}`;$('card').hidden=false;$('card').scrollTop=0;$('card').querySelector('.x').onclick=()=>{close();cv.focus()};document.body.classList.add('card');sel={at,r:h.p?r:0};dirty=true;bye();if(hash)try{history.replaceState(null,'','#'+hash)}catch(e){}
 if(go){const g=h.go||at,s=z*(phone()?.8:1),dy=phone()?vh*.2/s:0;fly(g[0]-(phone()?0:Math.min(180,vw*.12)/s),g[1]+dy,s)}}
function close(){if(!$('card').hidden){$('card').hidden=true;document.body.classList.remove('card');sel=null;dirty=true;try{history.replaceState(null,'','#')}catch(e){}}lst(false)}
// ---- list
const T={farm:'Farm cities',shore:'Cities on the water',stilt:'Stilt towns of the Mere',fort:'Fortresses of the knights',knight:'Settlements of the knights',enclave:'Enclaves of the Olmiri',soren:'Settlements of the Sorenai',mine:'Miners',ruin:'Ruins'};
const seen={},IDX=[...LANDS.map(l=>['Lands',l.n,'',{l}]),...Object.keys(T).flatMap(k=>PLACES.filter(p=>p.n&&p.t==k).map(p=>[T[k],p.n,p.o||'',{p}])),...RD.filter(r=>!seen[r.n]&&(seen[r.n]=1)).map(r=>['Roads and river',r.n,r.o||'Free',{r}]),['Roads and river','Vell','River',{r:RV.find(r=>r.n)}],...BEASTS.map(b=>['Huge beasts',b.a,'The '+b.n.toLowerCase(),{b}]),...ANIMALS.map(a=>['Animals',a.n,NAMES[{M:'mere',T:'forest',G:'grass',F:'farm',H:'range',V:'volc',A:'ash',C:'rift',S:'mirova',D:'dry'}[a.c[0]]].replace('Near the c','C').replace(', the small sea',''),{a}])];
function fill(){const q=$('q').value.trim().toLowerCase();let g='',h='';IDX.forEach((r,i)=>{if(q&&!(r[0]+' '+r[1]+' '+r[2]).toLowerCase().includes(q))return;if(r[0]!=g)h+=`<h3>${g=r[0]}</h3>`;h+=`<button data-i="${i}">${esc(r[1])}<span>${esc(r[2])}</span></button>`});$('res').innerHTML=h||'<p>Nothing has this name.</p>'}
function lst(o){$('list').hidden=!o;$('open').setAttribute('aria-expanded',o);if(o){fill();if(!phone())$('q').focus()}}
$('open').onclick=()=>lst($('list').hidden);$('q').oninput=fill;$('res').onclick=e=>{const b=e.target.closest('button');if(!b)return;const h=IDX[b.dataset.i][3];lst(false);if(h.a){shown.a=true;$('sa').checked=true}if(h.b){shown.b=true;$('sb').checked=true}show(h,true)};
for(const[i,k]of[['sa','a'],['sb','b'],['sr','r']])$(i).onchange=e=>{shown[k]=e.target.checked;dirty=true};
addEventListener('keydown',e=>{if(e.key=='Escape')close()});
// ---- start
const route=()=>{const h=location.hash.slice(1);if(!h)return;const r=IDX.find(r=>{const o=r[3];return h==(o.l?o.l.id:o.a?'animal-'+o.a.c.toLowerCase():o.b?'beast-'+id(o.b.n):id(r[1]))});if(r)show(r[3],true)};
addEventListener('resize',size);addEventListener('hashchange',route);size();cam.s=smin();clampCam();
window.claude?.hot?.snapshot?.(()=>({cam}));const boot=d=>{if(d&&d.cam){cam={...cam,...d.cam};clampCam()}else route()};window.claude?.hot?.ready?window.claude.hot.ready(boot):boot();
Promise.all(['600 30px "Grenze Gotisch"','20px "IM Fell English"','italic 20px "IM Fell English"'].map(f=>document.fonts.load(f))).then(()=>dirty=true,()=>{});
setTimeout(bye,7000);requestAnimationFrame(frame);
window.MAP={fly,get cam(){return cam},idle:()=>!anim&&!queue.length};
}
