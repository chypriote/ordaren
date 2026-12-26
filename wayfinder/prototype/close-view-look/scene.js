// PROTOTYPE, throwaway. What stands where, and who moves. It knows nothing about drawing.
// Metres. x goes right and down on the screen, y goes left and down.
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=rng(41);
export const W={x0:-6,y0:-4,x1:104,y1:66};
export const NIGHT={v:0};

// The dry ground: a ridge with the street on it, the rise of the market, the yard of the hall.
export const dry=(x,y)=>{
  const wob=Math.sin(x*.21)*1.1+Math.sin(x*.07+1)*1.3+Math.sin(y*.3)*.8;
  const ridge=Math.max(28.5-y,y-41.5)+(x>54&&y<29?-13:0)*Math.min(1,Math.max(0,(x-54)/8));
  const market=Math.hypot((x-78)/1.35,(y-31)/1.02)-21;
  const yard=Math.max(4-x,x-27,11-y,y-46);
  const back=Math.max(28-x,x-58,16-y,y-30);
  return Math.min(ridge,market,yard,back)+wob*.55; // below 0 is dry, metres from the edge
};
export const height=(x,y)=>{const t=Math.min(1,Math.max(0,(2.6-dry(x,y))/4.2));return 1.7*t*t*(3-2*t)};

export const STREET=[[-8,34.6],[10,34.8],[27,35.4],[44,34.6],[58,34.2],[70,33],[84,33.6],[106,36]];
export const PATHS=[[[78,33],[79,20],[80,8]],[[21,35],[17,30]],[[50,35],[51,44],[53,58],[49,68]]];

// kind, x0,y0,x1,y1, wall height, ridge along x or y
export const buildings=[
  {kind:'hall',x0:6,y0:12,x1:24,y1:23,h:6.4,along:'x',pitch:.95},
  {kind:'tower',x0:2,y0:17,x1:7.5,y1:22.5,h:14,along:'x',pitch:1.3},
  {kind:'house',x0:30.5,y0:20,x1:40,y1:27.4,h:3.3,along:'x',pitch:1.05,smoke:1},
  {kind:'house',x0:42.4,y0:18.6,x1:48.6,y1:28,h:4.6,along:'y',pitch:1.15},
  {kind:'house',x0:51,y0:20.4,x1:61,y1:27.6,h:3.2,along:'x',pitch:1.05,smoke:1},
  {kind:'house',x0:33,y0:43,x1:41.5,y1:49,h:2.8,along:'x',pitch:.95,smoke:1},
  {kind:'house',x0:57.5,y0:42.6,x1:64,y1:50.4,h:3,along:'y',pitch:1.05},
  {kind:'house',x0:66,y0:12.5,x1:75,y1:19.5,h:4.8,along:'x',pitch:1.1,smoke:1},
  {kind:'house',x0:83,y0:12,x1:89.4,y1:21,h:4.7,along:'y',pitch:1.15},
  {kind:'house',x0:92,y0:17.5,x1:100.5,y1:24.4,h:3.2,along:'x',pitch:1.05,smoke:1},
  {kind:'barn',x0:88,y0:43.6,x1:99,y1:51,h:3.4,along:'x',pitch:1},
];
export const stalls=[[71,26.5,0],[75.5,25.5,1],[82.5,25.5,2],[87,27.5,3],[70.5,39.6,1],[76,41,0],[82.5,41.4,3]].map(([x,y,c])=>({x,y,c}));
export const well={x:91.5,y:32.6};
export const banners=[[14,24.6],[24.8,24.6],[4,31]].map(([x,y])=>({x,y}));
export const reeds=[],trees=[],pools=[],tufts=[],crates=[];
for(let i=0;i<9000&&reeds.length<1150;i++){const x=W.x0+R()*(W.x1-W.x0),y=W.y0+R()*(W.y1-W.y0),d=dry(x,y);
  const n=Math.sin(x*.33+y*.12)+Math.sin(y*.41-x*.17+2);
  if(d>2.6&&n>-.1&&!nearPath(x,y,1.6))reeds.push({x,y,s:.75+R()*.6,p:R()*6.3})}
for(let i=0;i<900&&pools.length<17;i++){const x=W.x0+4+R()*(W.x1-W.x0-8),y=W.y0+3+R()*(W.y1-W.y0-6),r=1.6+R()*3.6;
  if(dry(x,y)>r*.9+2.2&&!nearPath(x,y,r+1)&&pools.every(p=>Math.hypot(p.x-x,p.y-y)>p.r+r))pools.push({x,y,r,s:i})}
for(let i=0;i<400&&trees.length<15;i++){const x=W.x0+2+R()*(W.x1-W.x0-4),y=W.y0+2+R()*(W.y1-W.y0-4),d=dry(x,y);
  if(d>.6&&d<16&&(y<14||y>52)&&!nearPath(x,y,2)&&pools.every(p=>Math.hypot(p.x-x,p.y-y)>p.r+.6)&&trees.every(t=>Math.hypot(t.x-x,t.y-y)>5))trees.push({x,y,h:3.6+R()*1.6,s:i})}
for(let i=0;i<2600;i++){const x=W.x0+R()*(W.x1-W.x0),y=W.y0+R()*(W.y1-W.y0);tufts.push({x,y,s:R()})}
[[28.6,29],[62.6,29.2],[63.4,28.6],[42,42.4],[86.4,42.8],[87,43.6],[76.6,20.4],[90.6,25.2]].forEach(([x,y],i)=>crates.push({x,y,s:i}));
function nearPath(x,y,r){return PATHS.some(p=>p.slice(1).some((b,i)=>seg(x,y,p[i],b)<r))}
export function seg(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)}

// ---- who moves -------------------------------------------------------------------
const N={a:[-7,35],b:[10,34.5],c:[27,35.5],d:[44,34.8],e:[58,34.4],f:[70,33],g:[79,33],h:[89,34.5],i:[105,36.4],
 j:[79,24],k:[80,9],l:[51,43],m:[53,57],n:[49.5,66],o:[36,29],p:[56,29.4],q:[17,30],r:[72,28.6],s:[86.6,29.6],t:[74,38],u:[83,38.6],v:[91.5,34.8],w:[45.4,29.8],x:[80,-3],y:[38,41.4]};
const L='ab bc cd de ef fg gh hi gj jk kx dl ex_ lm mn oc od pe pd qb qc rf rg rj sj sh sg tf tg ut uh vh we wd yc yd'.split(' ').filter(s=>s.length==2);
const G={};for(const l of L){(G[l[0]]??=[]).push(l[1]);(G[l[1]]??=[]).push(l[0])}
const keys=Object.keys(N).filter(k=>G[k]);
export const ROBES=['#c9b48a','#8d6a49','#a8553a','#6f7f58','#d8cdb0','#55657a','#94713a','#7b4a4a','#b9a27c','#4f5a4a'];
export const people=[];
for(let i=0;i<46;i++){const k=keys[R()*keys.length|0];
  people.push({type:'walker',x:N[k][0]+R(),y:N[k][1]+R(),from:k,to:k,off:(R()-.5)*3.2,v:.85+R()*.45,ph:R()*6,dir:0,wait:R()*6,
    robe:ROBES[R()*ROBES.length|0],hat:R()<.68,load:R()<.26,tall:.9+R()*.2,moving:false,seed:i})}
stalls.forEach((s,i)=>people.push({type:'seller',x:s.x+.2,y:s.y+(s.y<33?-.1:-.1),dir:Math.PI/2,ph:0,robe:ROBES[(i*3)%10],hat:i%2==0,tall:1,moving:false,seed:100+i}));
export const knights=[
  {type:'knight',role:'duel',x:11.4,y:42.2,dir:0,ph:0,moving:false,tall:1.12,seed:201,side:1},
  {type:'knight',role:'duel',x:14.2,y:42.2,dir:Math.PI,ph:0,moving:false,tall:1.12,seed:202,side:-1},
  {type:'knight',role:'patrol',x:30,y:36.6,dir:0,ph:0,moving:true,tall:1.12,seed:203,v:.95,t:20},
];
export const guard={type:'guard',x:21.6,y:25.2,dir:Math.PI/2,tall:1.12,seed:204,ph:0};
export const carts=[];
for(let i=0;i<5;i++)carts.push({s:-i*7.4,x:0,y:0,dir:0,roll:0,seed:i,cover:i%2==0,
  puller:{type:'puller',robe:ROBES[(i*4+1)%10],hat:true,tall:1,ph:i,moving:true,seed:300+i},pusher:{type:'pusher',robe:ROBES[(i*3+5)%10],hat:i%2==1,tall:.97,ph:i+2,moving:true,seed:320+i}});
function along(line,s){for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(s<=l)return[a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l,Math.atan2(b[1]-a[1],b[0]-a[0])];s-=l}
  const b=line.at(-1);return[b[0],b[1],0]}
const lineLen=l=>l.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-l[i][0],b[1]-l[i][1]),0);
const SL=lineLen(STREET);
export const everybody=[...people,...knights,guard,...carts.flatMap(c=>[c.puller,c.pusher])];
export let clock=0;
export function step(dt){
  clock+=dt;
  for(const p of people){
    if(p.type!='walker')continue;
    if(p.wait>0){p.wait-=dt;p.moving=false;continue}
    const t=N[p.to],b=N[p.from],a=Math.atan2(t[1]-b[1],t[0]-b[0])||0,tx=t[0]-Math.sin(a)*p.off*.5,ty=t[1]+Math.cos(a)*p.off*.5;
    const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);
    if(d<.25){const o=G[p.to],back=p.from;p.from=p.to;const c=o.filter(k=>k!=back);p.to=(c.length?c:o)[Math.random()*(c.length||o.length)|0];
      if('grstuvjopqwy'.includes(p.from)&&Math.random()<.5)p.wait=2+Math.random()*7;continue}
    const want=Math.atan2(dy,dx);let q=want-p.dir;q=Math.atan2(Math.sin(q),Math.cos(q));p.dir+=q*Math.min(1,dt*7);
    p.x+=dx/d*p.v*dt;p.y+=dy/d*p.v*dt;p.ph+=p.v*dt*4.4;p.moving=true}
  for(const c of carts){
    c.s+=dt*.8;if(c.s>SL+4)c.s-=SL+4+34;
    const[x,y,a]=along(STREET,Math.max(0,c.s));c.x=x;c.y=y+1;c.dir=a;c.roll=c.s/.62;c.on=c.s>0;
    c.puller.x=c.x+Math.cos(a)*2.35;c.puller.y=c.y+Math.sin(a)*2.35;c.pusher.x=c.x-Math.cos(a)*1.75;c.pusher.y=c.y-Math.sin(a)*1.75;
    for(const p of[c.puller,c.pusher]){p.dir=a;p.ph+=dt*3.7;p.hidden=!c.on}}
  const k=knights[2];k.t+=dt*k.v;const T=70,u=k.t%(2*T),s=u<T?u+20:20+2*T-u,[x,y,a]=along(STREET,s);
  k.x=x;k.y=y-1.6;k.dir=u<T?a:a+Math.PI;k.ph+=dt*4;
  // The practice fight: guard, cut, bind, step back. 'arm' is the angle of the great sword.
  const c=clock%5.2;for(const d of knights.slice(0,2)){const mine=(d.side>0)==(c<2.6),q=c%2.6;
    const cut=q<.7?q/.7:q<.95?1-(q-.7)/.25*2:q<1.5?-1:-1+(q-1.5)/1.1;
    d.arm=mine?cut:q<.75?.15:q<1.5?.55:.3;d.x=12.8-d.side*(1.35-(mine?.38*Math.max(0,-cut):-.1*(q>.9&&q<1.6)));d.hit=q>.93&&q<1.12;d.ph=clock*2}
}
for(let i=0;i<900;i++)step(.05);
