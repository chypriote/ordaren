// PROTOTYPE, throwaway. Look 2: rich and painted. Ink lines and watercolour on old paper, like Nico's drawings of the peoples.
// Buildings are pictures, made once and then only moved. A picture by Nico can take the place of each one:
// the knight at the door of the hall is such a picture.
import*as S from'./scene.js';
import{pt,px,py,faces,shadow,order,paint,box,look,A,B}from'./iso.js';
const INK='#2c1e14',D=44,GP=26;
let ground,gx,gy,grain,guardPic,sprites=new Map;
const R=S.rng(7),r=(a=1,b=0)=>b+(a-b)*R();
const path=(c,p)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]))};
const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
const at=(f,u,v)=>mix(mix(f[0],f[1],u),mix(f[3]??f[2],f[2],u),v);
const quad=(f,u0,v0,u1,v1)=>[at(f,u0,v0),at(f,u1,v0),at(f,u1,v1),at(f,u0,v1)];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const tone=(h,k,a=1)=>`rgba(${rgb(h).map(v=>Math.max(0,Math.min(255,k<0?v*(1+k):v+(255-v)*k))|0)},${a})`;
function ink(c,p,w=.05,a=.85,close=false){
  const q=close?[...p,p[0]]:p;c.strokeStyle=INK;c.lineCap=c.lineJoin='round';
  for(let k=0;k<2;k++){c.globalAlpha=a*(k?.45:1);c.lineWidth=w*(k?.6:1)*r(1.15,.85);c.beginPath();
    for(let i=0;i<q.length-1;i++){const n=Math.max(2,Math.hypot(q[i+1][0]-q[i][0],q[i+1][1]-q[i][1])/.5|0);for(let j=i?1:0;j<=n;j++){const m=mix(q[i],q[i+1],j/n),e=(j&&j<n?.028:.018)*(k?1.7:1);c[i||j?'lineTo':'moveTo'](m[0]+r(e,-e),m[1]+r(e,-e))}}c.stroke()}
  c.globalAlpha=1}
function wash(c,p,col,o={}){
  path(c,p);c.closePath();c.fillStyle=tone(col,0,o.a??.93);c.fill();c.save();c.clip();
  const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),z=Math.max(x1-x0,y1-y0);
  for(let i=0;i<(o.n??9);i++){const X=r(x1,x0),Y=r(y1,y0),q=r(.5,.15)*z,g=c.createRadialGradient(X,Y,q*.1,X,Y,q),k=R()<.5?-.28:.32;g.addColorStop(0,tone(col,k,.42));g.addColorStop(.8,tone(col,k,.16));g.addColorStop(1,tone(col,k,0));c.fillStyle=g;c.fillRect(X-q,Y-q,2*q,2*q)}
  path(c,p);c.closePath();c.strokeStyle=tone(col,-.5,.32);c.lineWidth=.2;c.stroke();c.lineWidth=.08;c.stroke();c.restore()}
function hatch(c,p,ang,gap,a=.3,w=.028){path(c,p);c.closePath();c.save();c.clip();
  const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),X=(Math.min(...xs)+Math.max(...xs))/2,Y=(Math.min(...ys)+Math.max(...ys))/2,z=Math.hypot(Math.max(...xs)-X,Math.max(...ys)-Y)*1.1,cs=Math.cos(ang),sn=Math.sin(ang);
  c.strokeStyle=INK;for(let d=-z;d<z;d+=gap*r(1.3,.7)){c.globalAlpha=a*r(1,.5);c.lineWidth=w*r(1.3,.7);const s=-z*r(1,.5),e=z*r(1,.5);c.beginPath();c.moveTo(X+cs*s-sn*d,Y+sn*s+cs*d);c.lineTo(X+cs*e-sn*d+r(.04,-.04),Y+sn*e+cs*d);c.stroke()}
  c.restore();c.globalAlpha=1}
const statics=order([...S.buildings,...S.stalls.map(s=>box({...s,kind:'stall',w:1.5,d:1})),box({...S.well,kind:'well',w:1}),...S.trees.map(t=>box({...t,kind:'tree',w:.3})),...S.banners.map(b=>box({...b,kind:'banner',w:.1})),...S.crates.map(b=>box({...b,kind:'crate',w:.45}))]);

function reedRoof(c,f,lit){
  const col=lit?'#c8a962':'#9c7f48';wash(c,f.roof,col,{n:14});path(c,f.roof);c.closePath();c.save();c.clip();
  // Rows of cut reed, one above the other.
  for(let row=0;row<9;row++){const v0=row/9;for(let i=0;i<150;i++){const u=r(),v=v0+r(.05),a=at(f.roof,u,v),b=at(f.roof,u+r(.006,-.006),v+r(.12,.06));c.strokeStyle=R()<.55?tone('#5b4020',0,1):tone('#f0dca2',0,1);c.globalAlpha=r(.5,.12);c.lineWidth=r(.06,.02);path(c,[a,b]);c.stroke()}
    c.globalAlpha=1;if(row)ink(c,Array.from({length:14},(_,i)=>{const q=at(f.roof,i/13,v0);return[q[0],q[1]+r(.09,-.03)]}),.035,.5)}
  c.restore();
  // The cut edge at the bottom, thick and uneven.
  const n=60;for(let i=0;i<=n;i++){const a=at(f.roof,i/n,0);c.strokeStyle=tone(lit?'#8a6a34':'#5f4826',r(.2,-.2));c.lineWidth=.14;path(c,[[a[0],a[1]-.1],[a[0]+r(.05,-.05),a[1]+r(.32,.16)]]);c.stroke()}
  ink(c,[at(f.roof,0,0),at(f.roof,0,1),at(f.roof,1,1),at(f.roof,1,0)],.07,.9);ink(c,Array.from({length:20},(_,i)=>{const q=at(f.roof,i/19,0);return[q[0],q[1]+r(.3,.18)]}),.045,.8);
  // The ridge is tied with rods.
  const cap=quad(f.roof,-.005,.9,1.005,1.02);wash(c,cap,lit?'#a98745':'#7c6236',{n:4});ink(c,cap,.045,.8,true);for(let i=0;i<13;i++)ink(c,[at(f.roof,i/13,.9),at(f.roof,(i+1)/13,1)],.03,.6)}
function slateRoof(c,f,lit){const col=lit?'#6f7b88':'#4e5763';wash(c,f.roof,col,{n:12});const rows=15,cols=30;
  path(c,f.roof);c.closePath();c.save();c.clip();for(let j=0;j<rows;j++){for(let i=0;i<cols;i++){if(R()<.35)wash(c,quad(f.roof,(i+(j%2)/2)/cols,j/rows,(i+1+(j%2)/2)/cols,(j+1)/rows),tone2(col,r(.16,-.2)),{n:0,a:.6});if(R()<.8)ink(c,[at(f.roof,(i+(j%2)/2)/cols,j/rows),at(f.roof,(i+(j%2)/2)/cols,(j+.95)/rows)],.02,.45)}ink(c,[at(f.roof,0,j/rows),at(f.roof,1,j/rows)],.028,.5)}c.restore();ink(c,f.roof,.075,.95,true)}
const hex=v=>'#'+v.map(x=>(Math.max(0,Math.min(255,x))|0).toString(16).padStart(2,'0')).join('');
const tone2=(h,k)=>hex(rgb(h).map(v=>k<0?v*(1+k):v+(255-v)*k));
function stoneWall(c,g,col,rows){wash(c,g,col,{n:12});const L=Math.hypot(g[1][0]-g[0][0],g[1][1]-g[0][1]);for(let j=0;j<rows;j++){let u=r(.05);while(u<1){const w=r(1.15,.5)/L;if(R()<.4)wash(c,quad(g,u,j/rows,Math.min(1,u+w),(j+1)/rows),tone2(col,r(.18,-.2)),{n:0,a:.5});if(R()<.85&&u+w<1)ink(c,[at(g,u+w,j/rows),at(g,u+w,(j+1)/rows)],.026,.5);u+=w}if(j)ink(c,[at(g,0,j/rows),at(g,1,j/rows)],.026,.45)}}
function beam(c,g,u0,v0,u1,v1){const q=quad(g,u0,v0,u1,v1);wash(c,q,'#3b2e28',{n:2});ink(c,q,.03,.8,true)}
function windowAt(c,g,u0,v0,u1,v1,shut){const q=quad(g,u0,v0,u1,v1);wash(c,q,'#2e2622',{n:2});ink(c,q,.05,.9,true);ink(c,[at(q,.5,0),at(q,.5,1)],.035,.9);if(shut)for(const[a,b]of[[u0-(u1-u0)*.62,u0-.004],[u1+.004,u1+(u1-u0)*.62]]){const s=quad(g,a,v0,b,v1);wash(c,s,'#6d4b34',{n:2});ink(c,s,.035,.85,true);ink(c,[at(s,.5,0),at(s,.5,1)],.02,.6)}}
function door(c,g,u0,u1,v){const q=quad(g,u0,0,u1,v);wash(c,q,'#5f412d',{n:3});for(let i=1;i<5;i++)ink(c,[at(q,i/5,0),at(q,i/5,1)],.022,.6);ink(c,q,.06,.95,true);ink(c,[at(q,.1,.75),at(q,.8,.75)],.05,.8)}
function clay(c,g,col){wash(c,g,col,{n:14});path(c,g);c.closePath();c.save();c.clip();for(let i=0;i<60;i++){const q=at(g,r(),r());ink(c,[q,[q[0]+r(.22,-.22),q[1]+r(.08,-.08)]],.022,.3)}c.restore()}
const half=(c,m,s)=>{const p=[];for(let i=0;i<=6;i++){const a=-Math.PI/2-i*Math.PI/6,q=i%2?s*.45:s;p.push([m[0]+Math.cos(a)*q,m[1]+Math.sin(a)*q])}wash(c,p,'#e2ad3a',{n:2});ink(c,p,.035,.9,true)};
const barge=(c,f,col)=>{c.lineJoin='round';for(const[k,w]of[[INK,.34],[col,.24]]){c.strokeStyle=k;c.lineWidth=w;path(c,f.barge);c.stroke()}ink(c,f.barge,.03,.5)};
const art={
  house(c,b){const f=faces(b);clay(c,f.left,'#dcae7c');clay(c,f.right,'#a97a55');clay(c,f.gable,f.gableSide=='left'?'#dcae7c':'#a97a55');hatch(c,f.right,-.95,.17,.34);if(f.gableSide=='right')hatch(c,f.gable,-.95,.17,.34);
    for(const g of[f.left,f.right]){for(const[a,d]of[[0,1],[1,2]])for(const v of[.2])if(R()<.8){const u=[0,.32,.655,.95];ink(c,[at(g,u[a]+.045,.02),at(g,u[d],.92)],.12,.75)}for(const u of[0,.31,.645,.95])beam(c,g,u,0,u+.05,1);beam(c,g,0,.9,1,1);beam(c,g,0,0,1,.07)}
    beam(c,[f.gable[0],f.gable[1],f.gable[2],f.gable[2]],.47,0,.53,.9);
    door(c,f.left,.4,.55,.7);windowAt(c,f.left,.15,.4,.24,.72,1);windowAt(c,f.left,.74,.4,.83,.72,1);windowAt(c,f.right,.44,.4,.57,.72,1);
    const sh=[at(f.left,0,1),at(f.left,1,1),at(f.left,1,.78),at(f.left,0,.78)];path(c,sh);c.fillStyle='rgba(50,30,25,.3)';c.fill();ink(c,f.left,.05,.8,true);ink(c,f.right,.05,.8,true);reedRoof(c,f,f.roofLit);barge(c,f,'#8a6a38')},
  barn(c,b){const f=faces(b);for(const[g,k]of[[f.left,'#80624c'],[f.right,'#574237'],[f.gable,'#574237']]){wash(c,g,k,{n:12});if(g.length==4)for(let i=0;i<26;i++)ink(c,[at(g,i/26,0),at(g,i/26,1)],.03,.6)}hatch(c,f.right,-.95,.18,.35);hatch(c,f.gable,-.95,.18,.35);wash(c,quad(f.left,.33,0,.67,.84),'#2c211c');ink(c,quad(f.left,.33,0,.67,.84),.07,.95,true);reedRoof(c,f,true);barge(c,f,'#8a6a38')},
  hall(c,b){const f=faces(b);stoneWall(c,f.left,'#cfc6b2',11);stoneWall(c,f.right,'#958c7c',11);wash(c,f.gable,'#958c7c');hatch(c,f.right,-.95,.17,.32);hatch(c,f.gable,-.95,.17,.32);
    for(let i=0;i<4;i++){const u=.08+i*.225;windowAt(c,f.left,u,.36,u+.07,.8);for(const x of[u-.055,u+.12]){const q=quad(f.left,x,0,x+.02,.92);wash(c,q,'#e2d9c4',{n:2});ink(c,q,.04,.8,true)}}
    door(c,f.right,.34,.66,.6);ink(c,[at(f.right,.3,0),at(f.right,.3,.62),at(f.right,.5,.76),at(f.right,.7,.62),at(f.right,.7,0)],.1,.9);ink(c,f.left,.06,.9,true);ink(c,f.right,.06,.9,true);slateRoof(c,f,true);barge(c,f,'#4e5763')},
  tower(c,b){const f=faces(b);stoneWall(c,f.left,'#cfc6b2',22);stoneWall(c,f.right,'#958c7c',22);wash(c,f.gable,'#958c7c');hatch(c,f.right,-.95,.17,.34);hatch(c,f.gable,-.95,.17,.34);windowAt(c,f.left,.4,.7,.6,.84);windowAt(c,f.right,.4,.7,.6,.84);
    const q=quad(f.left,.2,.28,.8,.62);wash(c,q,'#a3262a',{n:8});ink(c,q,.05,.9,true);hatch(c,q,1.4,.28,.22);const m=at(q,.5,.5);half(c,[m[0]+.4,m[1]],1.05);ink(c,f.left,.07,.9,true);ink(c,f.right,.07,.9,true);slateRoof(c,f,true);barge(c,f,'#4e5763')},
  stall(c,s){const{x,y}=s,co=['#a8322d','#4d7280','#c98f33','#66794f'][s.c];for(const[a,b]of[[-1.5,-1],[1.5,-1],[-1.5,1.2],[1.5,1.2]])ink(c,[pt(x+a,y+b),pt(x+a,y+b,b>0?2.1:2.8)],.1,.9);
    const fr=[pt(x-1.5,y+1),pt(x+1.5,y+1),pt(x+1.5,y+1,.9),pt(x-1.5,y+1,.9)],si=[pt(x+1.5,y+1),pt(x+1.5,y-1),pt(x+1.5,y-1,.9),pt(x+1.5,y+1,.9)],to=[pt(x-1.6,y+1.1,.9),pt(x+1.6,y+1.1,.9),pt(x+1.6,y-.3,.9),pt(x-1.6,y-.3,.9)];
    wash(c,fr,'#94704b');wash(c,si,'#62472f');hatch(c,si,-.95,.15,.35);for(let i=1;i<9;i++)ink(c,[at(fr,i/9,0),at(fr,i/9,1)],.022,.5);wash(c,to,'#d8b67d');for(const g of[fr,si,to])ink(c,g,.045,.9,true);
    for(let i=0;i<24;i++){const q=pt(x-1.3+r(2.6),y-.1+r(1),.98+r(.12)),k=['#bb4f30','#dfb743','#74904a','#ead9a8'][(i*3/24|0+s.c)%4],w=r(.2,.12);c.fillStyle=k;c.beginPath();c.ellipse(q[0],q[1],w,w*.75,0,0,7);c.fill();ink(c,Array.from({length:7},(_,j)=>[q[0]+Math.cos(j)*w,q[1]+Math.sin(j)*w*.75]),.022,.8)}
    const cl=[pt(x-1.9,y+1.5,2.05),pt(x+1.9,y+1.5,2.05),pt(x+1.9,y-1.3,2.95),pt(x-1.9,y-1.3,2.95)];wash(c,cl,co,{n:10});for(let i=0;i<7;i++)if(i%2)wash(c,quad(cl,i/7,0,(i+1)/7,1),'#ecdfc0',{n:2,a:.85});for(let i=0;i<7;i++){const a=at(cl,i/7,0),b=at(cl,(i+1)/7,0),m=mix(a,b,.5),t=[a,b,[b[0],b[1]+.2],[m[0],m[1]+.38],[a[0],a[1]+.2]];wash(c,t,i%2?'#d8caa9':tone2(co,-.2),{n:0});ink(c,t,.03,.8,true)}ink(c,cl,.055,.9,true)},
  well(c,w){const[X,Y]=pt(w.x,w.y),el=(y,a,b)=>Array.from({length:26},(_,i)=>[X+Math.cos(i/26*6.2832)*a,y+Math.sin(i/26*6.2832)*b]);const bod=[...el(Y,1.15,.6).slice(0,14),...el(Y-.8,1.15,.6).slice(0,14).reverse()];wash(c,bod,'#b3a994',{n:8});for(let i=0;i<14;i++){const u=i/13*2.3-1.15,k=Math.sqrt(1-(u/1.151)**2)*.6;ink(c,[[X+u,Y+k-.02],[X+u,Y+k-.4]],.03,.6);ink(c,[[X+u+.08,Y+k-.42],[X+u+.08,Y+k-.78]],.03,.6)}
    const top=el(Y-.8,1.15,.6);wash(c,top,'#d3cab5');ink(c,top,.05,.9,true);const hole=el(Y-.8,.82,.41);wash(c,hole,'#35484f');ink(c,hole,.05,.9,true);for(const d of[-1,1])ink(c,[[X+d,Y-.5],[X+d,Y-3.1]],.15,.95);ink(c,[[X-1.25,Y-3],[X+1.25,Y-3]],.17,.95);ink(c,[[X,Y-3],[X,Y-1.3]],.035,.9);const bu=[[X-.2,Y-1.3],[X+.2,Y-1.3],[X+.15,Y-.92],[X-.15,Y-.92]];wash(c,bu,'#7b5a3c');ink(c,bu,.04,.9,true)},
  tree(c,t){const[X,Y]=pt(t.x,t.y),tips=[];const br=(x,y,a,l,w)=>{const e=[x+Math.cos(a)*l,y+Math.sin(a)*l];c.strokeStyle='#8b857c';c.lineWidth=w;c.lineCap='round';path(c,[[x,y],e]);c.stroke();ink(c,[[x+w*.45,y],[e[0]+w*.3,e[1]]],.03,.8);ink(c,[[x-w*.45,y],[e[0]-w*.3,e[1]]],.022,.6);if(w<.09){tips.push(e);return}const n=w>.2?3:2;for(let i=0;i<n;i++)br(...e,a+(i-(n-1)/2)*r(.85,.5)+r(.2,-.2),l*r(.82,.6),w*.58)};br(X,Y,-1.57+r(.15,-.15),t.h*.34,.3);
    for(const e of tips)for(let i=0;i<9;i++){const q=[e[0]+r(.45,-.45),e[1]+r(.32,-.36)];c.fillStyle=tone(['#7f8d55','#98a064','#66753f'][i%3],0,.62);c.beginPath();c.ellipse(q[0],q[1],r(.2,.09),r(.13,.06),r(3),0,7);c.fill();if(i%2)ink(c,[q,[q[0]+r(.14,-.14),q[1]+r(.1,-.1)]],.024,.7)}},
  crate(c,b){const h=.8,{x0,y0,x1,y1}=b,f=[pt(x0,y1),pt(x1,y1),pt(x1,y1,h),pt(x0,y1,h)],g=[pt(x1,y1),pt(x1,y0),pt(x1,y0,h),pt(x1,y1,h)],t=[pt(x0,y1,h),pt(x1,y1,h),pt(x1,y0,h),pt(x0,y0,h)];wash(c,f,'#a57c50');wash(c,g,'#6d4f33');wash(c,t,'#c9a16d');hatch(c,g,-.95,.12,.4);for(const q of[f,g,t]){ink(c,q,.045,.9,true);ink(c,[at(q,0,.33),at(q,1,.33)],.025,.7);ink(c,[at(q,0,.66),at(q,1,.66)],.025,.7)}},
};
function sprite(s){const c0=pt((s.x0+s.x1)/2,(s.y0+s.y1)/2),w=(s.x1-s.x0+s.y1-s.y0)*A+5,h=(s.x1-s.x0+s.y1-s.y0)*B+(s.h??3)*1+(s.kind=='tree'?s.h:0)+10,o=new OffscreenCanvas(w*D,h*D),c=o.getContext('2d'),X=c0[0]-w/2,Y=c0[1]+(s.x1-s.x0+s.y1-s.y0)*B/2+1.5-h;c.scale(D,D);c.translate(-X,-Y);art[s.kind](c,s);return{o,X,Y,w,h}}
export async function init(){
  gx=px(S.W.x0,S.W.y1)-3;gy=py(S.W.x0,S.W.y0)-3;ground=new OffscreenCanvas((px(S.W.x1,S.W.y0)-gx+3)*GP,(py(S.W.x1,S.W.y1)-gy+3)*GP);
  const c=ground.getContext('2d');c.scale(GP,GP);c.translate(-gx,-gy);
  // Colour first, wet on wet: many soft drops. They end before the edge, so the picture runs out into the paper.
  const edge=(x,y)=>Math.min(x-S.W.x0,S.W.x1-x,y-S.W.y0,S.W.y1-y);
  const drop=(x,y,q,col,a)=>{const[X,Y]=pt(x,y),g=c.createRadialGradient(X,Y,0,X,Y,q);g.addColorStop(0,tone(col,0,a));g.addColorStop(.7,tone(col,0,a*.75));g.addColorStop(1,tone(col,0,0));c.fillStyle=g;c.setTransform(GP,0,0,GP*.6,-gx*GP,-gy*GP+Y*GP*.4);c.fillRect(X-q,Y-q,2*q,2*q);c.setTransform(GP,0,0,GP,-gx*GP,-gy*GP)};
  for(let i=0;i<15000;i++){const x=r(S.W.x1,S.W.x0),y=r(S.W.y1,S.W.y0),e=edge(x,y);if(e<1.5+r(5))continue;const d=S.dry(x,y),n=Math.sin(x*.33+y*.12)+Math.sin(y*.41-x*.17+2);
    if(d>1)drop(x,y,r(2.2,.8),n>-.1?['#6f8a4c','#7f9553','#5d7a4b'][i%3]:['#93a066','#a3a873','#829a72'][i%3],.2);else drop(x,y,r(1.6,.6),['#d3b479','#dcc28c','#c4a068'][i%3],.2)}
  for(const[line,w]of[[S.STREET,2.3],...S.PATHS.map(p=>[p,.8])])for(let k=1;k<line.length;k++)for(let i=0;i<60;i++){const t=r(),x=line[k-1][0]+(line[k][0]-line[k-1][0])*t,y=line[k-1][1]+(line[k][1]-line[k-1][1])*t+r(w*.7,-w*.7);if(edge(x,y)>1.5)drop(x,y,w*r(.7,.4),'#eedfba',.35)}
  for(let i=0;i<160;i++){const a=r(6.28),q=Math.sqrt(r());drop(79+Math.cos(a)*13*q,33+Math.sin(a)*6*q,r(2,1),'#eedfba',.3)}
  // Short strokes down the bank, as on old maps.
  for(let i=0;i<9000;i++){const x=r(S.W.x1,S.W.x0),y=r(S.W.y1,S.W.y0),d=S.dry(x,y);if(d<0||d>1.5||edge(x,y)<2)continue;if(S.PATHS.some(p=>p.slice(1).some((b,j)=>S.seg(x,y,p[j],b)<1)))continue;const gX=S.dry(x+.1,y)-d,gY=S.dry(x,y+.1)-d,l=Math.hypot(gX,gY)||1;ink(c,[pt(x,y),pt(x+gX/l*r(.9,.4),y+gY/l*r(.9,.4))],.03,.5)}
  for(const p of S.pools){const e=(k,q=1)=>Array.from({length:34},(_,i)=>{const a=i/34*6.2832,z=p.r*k*(1+.1*Math.sin(a*3+p.s)+.06*Math.sin(a*5+p.s*2));return pt(p.x+Math.cos(a)*z,p.y+Math.sin(a)*z*.75)});wash(c,e(1),'#7ea3a3',{n:8,a:.85});ink(c,e(1),.045,.8,true);for(let i=0;i<5;i++){const y=(i/5-.4)*p.r*.7,q=pt(p.x,p.y);ink(c,[[q[0]-p.r*r(.7,.2),q[1]+y*.6],[q[0]+p.r*r(.6,.1),q[1]+y*.6]],.025,.45)}}
  for(const t of S.tufts){if(edge(t.x,t.y)<2)continue;const d=S.dry(t.x,t.y),q=pt(t.x,t.y);if(S.seg(t.x,t.y,[-8,34.8],[106,34.8])<2.2)ink(c,[q,[q[0]+r(.3,.1),q[1]+.02]],.025,.4);else if(d>1)for(let i=0;i<3;i++)ink(c,[[q[0]+i*.1,q[1]],[q[0]+i*.17-.1,q[1]-r(.45,.2)]],.024,.55);else ink(c,[q,[q[0]+.05,q[1]-r(.22,.08)]],.028,.55)}
  for(const s of[.26,.62])for(const o of[-.8,.8]){ink(c,Array.from({length:120},(_,i)=>{const x=-2+i*.86,k=S.STREET.findIndex(p=>p[0]>x),a=S.STREET[k-1],b=S.STREET[k],y=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);return pt(x,y+1+o+s*.2)}),.03,.28)}
  // Shadows.
  c.save();c.beginPath();for(const b of S.buildings){shadow(b,faces(b).top*.8).forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath()}c.fillStyle='rgba(64,48,72,.34)';c.fill();c.clip();c.strokeStyle=INK;for(let i=-90;i<110;i+=.32){c.globalAlpha=r(.3,.12);c.lineWidth=.03;c.beginPath();c.moveTo(i,-5);c.lineTo(i-30,75);c.stroke()}c.restore();
  for(const s of[...S.stalls,...S.trees,S.well]){const q=pt(s.x+.5,s.y-.5);c.fillStyle='rgba(64,48,72,.26)';c.beginPath();c.ellipse(q[0]+.5,q[1],s.c!=null?2.3:1.2,s.c!=null?1:.4,0,0,7);c.fill()}
  for(const s of statics)if(art[s.kind])sprites.set(s,sprite(s));
  grain=new OffscreenCanvas(420,420);const g=grain.getContext('2d'),im=g.createImageData(420,420);let v=0;for(let i=0;i<420*420;i++){v=v*.6+(R()-.5)*26;const k=236+v+(R()-.5)*16;im.data.set([k+6,k,k-12,255],i*4)}g.putImageData(im,0,0);for(let i=0;i<240;i++){g.strokeStyle=`rgba(120,90,50,${r(.16)})`;g.lineWidth=.7;g.beginPath();const x=r(420),y=r(420);g.moveTo(x,y);g.lineTo(x+r(14,-14),y+r(14,-14));g.stroke()}
  guardPic=await createImageBitmap(await(await fetch('severast-knight.webp')).blob());
}
const st=(c,p,w,a=.9)=>{c.strokeStyle=INK;c.globalAlpha=a;c.lineWidth=w;path(c,p);c.stroke();c.globalAlpha=1};
const fil=(c,p,f)=>{path(c,p);c.closePath();c.fillStyle=f;c.fill()};
const cache=new Map,T=(h,k)=>{const q=h+k;if(!cache.has(q))cache.set(q,tone(h,k));return cache.get(q)};
function who(c,p,t){
  const[X,Y]=pt(p.x,p.y),h=1.7*p.tall*.87,l=look(p.dir),s=l.side,tr=.35+.65*l.turn,f=l.front>-.15,sw=p.moving?Math.sin(p.ph):0,bob=p.moving?Math.abs(Math.cos(p.ph))*.05:Math.sin(t*1.5+p.seed)*.008;
  c.lineCap=c.lineJoin='round';
  if(p.type=='guard'){const k=2,iw=k*450/847,ix=X-iw*.6,f=(u,v)=>[ix+u*iw,Y-k+.05+v*k],P=l=>l.map(q=>f(...q));fil(c,P([[.35,.22],[.85,.22],[.97,.88],[.7,.92],[.5,.6],[.15,.9],[.02,.85]]),'#a5302f');fil(c,P([[.5,.07],[.68,.07],[.7,.18],[.92,.24],[.88,.45],[.82,.6],[.85,.97],[.72,.97],[.6,.62],[.45,.97],[.3,.97],[.42,.55],[.32,.42],[.33,.24],[.5,.18]]),'#bcc5ca');c.drawImage(guardPic,ix,Y-k+.05,iw,k);return}
  const y=Y-bob,q=(a,b)=>[X+a*s,y-b*h];
  if(p.type=='knight'){
    const fl=Math.sin(t*3+p.seed)*.06+(p.moving?.12:0);
    const cape=[q(-.1,.84),q(.12,.84),q(-.02,.4),q(-.2-fl,.06),q(-.52-fl,.1),q(-.34,.5)];fil(c,cape,'#9c2529');fil(c,[q(-.1,.8),q(-.3,.5),q(-.5-fl,.12),q(-.36-fl,.1)],'#7a1a20');st(c,[...cape,cape[0]],.045);st(c,[q(-.08,.7),q(-.3-fl,.1)],.025,.6);
    for(const k of[-1,1]){const a=k*sw*.2*tr+(p.role=='duel'?k*.2:k*.07),leg=[q(k*.08,.42),q(a*.8,.22),q(a,.02)];c.strokeStyle=INK;c.lineWidth=.23;path(c,leg);c.stroke();c.strokeStyle=k>0?'#c7d0d6':'#8f9aa3';c.lineWidth=.16;path(c,leg);c.stroke()}
    const body=[q(-.2,.8),q(.2,.8),q(.17,.56),q(.22,.38),q(-.2,.38),q(-.16,.56)];fil(c,body,'#b4bfc7');fil(c,[q(-.2,.8),q(-.04,.8),q(-.06,.38),q(-.2,.38)],'#7f8b95');fil(c,[q(.07,.76),q(.14,.76),q(.12,.58),q(.07,.58)],'#f3f8fa');st(c,[...body,body[0]],.045);st(c,[q(-.16,.55),q(.17,.55)],.03);st(c,[q(-.19,.47),q(.2,.47)],.025,.7);
    for(const k of[-.2,.2]){const m=q(k,.8);c.fillStyle='#c9d3d9';c.beginPath();c.ellipse(m[0],m[1],.13,.11,0,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.035;c.stroke()}
    const m=q(.02,.94);c.fillStyle='#c3cdd4';c.beginPath();c.ellipse(m[0],m[1],.14,.17,0,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.04;c.stroke();st(c,[q(-.02,.955),q(.15,.945)],.05);st(c,[q(-.02,1.05),q(-.12,1.16),q(-.3,1.12)],.06,.8);c.strokeStyle='#a3262a';c.lineWidth=.05;path(c,[q(-.02,1.05),q(-.12,1.16),q(-.32,1.1)]);c.stroke();
    let a0,a1;if(p.role=='duel'){const a=-Math.PI/2+(1.05-1.2*p.arm);a0=q(.34,.62);a1=[a0[0]+Math.cos(a)*1.6*s,a0[1]+Math.sin(a)*1.6]}else{a0=q(-.02,.6);a1=q(-.42,1.36)}
    const gl=c.createLinearGradient(...a0,...a1);for(const[w,k]of[[.62,.12],[.36,.2]]){c.strokeStyle=`rgba(170,226,255,${k})`;c.lineWidth=w;path(c,[a0,a1]);c.stroke()}
    c.strokeStyle=INK;c.lineWidth=.17;path(c,[a0,a1]);c.stroke();gl.addColorStop(0,'#bfe6f7');gl.addColorStop(1,'#ffffff');c.strokeStyle=gl;c.lineWidth=.105;path(c,[a0,a1]);c.stroke();
    const dx=(a1[0]-a0[0])/1.6*.2,dy=(a1[1]-a0[1])/1.6*.2;c.strokeStyle=INK;c.lineWidth=.1;path(c,[[a0[0]-dy,a0[1]+dx],[a0[0]+dy,a0[1]-dx]]);c.stroke();c.strokeStyle='#d9a63a';c.lineWidth=.055;path(c,[[a0[0]-dy,a0[1]+dx],[a0[0]+dy,a0[1]-dx]]);c.stroke();
    if(p.role=='duel'){c.strokeStyle=INK;c.lineWidth=.16;path(c,[q(.16,.78),q(.26,.66),a0]);c.stroke();c.strokeStyle='#b4bfc7';c.lineWidth=.1;path(c,[q(.16,.78),q(.26,.66),a0]);c.stroke();
      if(p.hit&&p.side>0){const m=[(a0[0]+a1[0])/2+.1,(a0[1]+a1[1])/2];c.strokeStyle='#fff6c8';c.lineWidth=.05;for(let i=0;i<9;i++){const a=i*.7;path(c,[[m[0]+Math.cos(a)*.15,m[1]+Math.sin(a)*.15],[m[0]+Math.cos(a)*.6,m[1]+Math.sin(a)*.6]]);c.stroke()}}}
    return}
  // Legs and broad, bare feet below a long robe.
  for(const k of[-1,1]){const a=k*sw*.24*tr+k*.06,up=Math.max(0,Math.cos(p.ph)*-k)*.05*(p.moving?1:0);st(c,[q(k*.04,.22),q(a,.03+up),q(a+.13*tr,.005+up)],.12,1);c.strokeStyle='#c08a63';c.lineWidth=.07;path(c,[q(k*.04,.22),q(a,.03+up),q(a+.12*tr,.008+up)]);c.stroke()}
  if(!f&&p.load)0;
  if(f)hair();const sp=sw*.06*tr,robe=[q(-.13,.82),q(.13,.82),q(.18,.6),q(.24+sp,.13),q(.06,.09),q(-.28-Math.abs(sp),.13),q(-.17,.6)];
  fil(c,robe,p.robe);const sh=s>0?[q(-.13,.82),q(-.02,.8),q(-.08,.5),q(-.08,.1),q(-.28-Math.abs(sp),.13),q(-.17,.6)]:[q(.13,.82),q(.02,.8),q(.06,.5),q(.08,.09),q(.24+sp,.13),q(.18,.6)];fil(c,sh.map(z=>z),T(p.robe,-.26));
  st(c,[...robe,robe[0]],.042);st(c,[q(-.06,.52),q(-.13-sp,.14)],.024,.6);st(c,[q(.03,.52),q(.03+sp,.12)],.024,.6);st(c,[q(.1,.5),q(.16+sp,.16)],.024,.6);st(c,[q(-.16,.56),q(.17,.56)],.07,.9);
  if(p.load){const m=q(-.27*tr,.68);fil(c,[[m[0]-.24,m[1]-.34],[m[0]+.24,m[1]-.34],[m[0]+.18,m[1]+.28],[m[0]-.18,m[1]+.28]],'#b0874d');st(c,[[m[0]-.24,m[1]-.34],[m[0]+.24,m[1]-.34],[m[0]+.18,m[1]+.28],[m[0]-.18,m[1]+.28],[m[0]-.24,m[1]-.34]],.04);for(const v of[-.18,-.02,.14])st(c,[[m[0]-.22,m[1]+v],[m[0]+.22,m[1]+v]],.022,.6);for(let i=0;i<4;i++)st(c,[[m[0]-.15+i*.1,m[1]-.34],[m[0]-.2+i*.13,m[1]-.62]],.03,.7)}
  // Wide sleeve and arm.
  const pull=p.type=='puller'||p.type=='pusher',hx=pull?.42:p.type=='seller'?.3+Math.sin(t*2+p.seed)*.06:-sw*.2*tr+.05,hy=pull?.55:p.type=='seller'?.56:.44;st(c,[q(.02,.74),q(hx,hy)],.17,1);c.strokeStyle=T(p.robe,.12);c.lineWidth=.11;path(c,[q(.02,.74),q(hx*.8,hy+.05)]);c.stroke();c.fillStyle='#c08a63';const hd=q(hx,hy);c.beginPath();c.arc(hd[0],hd[1],.055,0,7);c.fill();
  const m=q(.03*tr,.89);c.fillStyle=f?'#cf9a72':'#4a3224';c.beginPath();c.ellipse(m[0],m[1],.115,.145,0,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.034;c.stroke();if(f){st(c,[q(.09*tr,.9),q(.1*tr,.895)],.035);st(c,[q(.05*tr,.84),q(.1*tr,.84)],.02,.7)}
  if(!f)hair();else if(!p.hat){fil(c,[q(-.13,.88),q(-.1,1),q(.06,1),q(.13,.94),q(0,.95)],'#4a3224')}
  if(p.hat){const e=q(.03,.965);c.fillStyle='#d9bd7a';c.beginPath();c.ellipse(e[0],e[1],.44,.15,s*.06,0,7);c.fill();c.fillStyle='rgba(90,60,25,.35)';c.beginPath();c.ellipse(e[0]+.1,e[1]+.04,.32,.09,0,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.04;c.beginPath();c.ellipse(e[0],e[1],.44,.15,s*.06,0,7);c.stroke();c.lineWidth=.018;c.globalAlpha=.5;c.beginPath();c.ellipse(e[0],e[1],.32,.1,s*.06,0,7);c.stroke();c.globalAlpha=1;
    const k=[[e[0]-.15,e[1]],[e[0]-.12,e[1]-.17],[e[0]+.12,e[1]-.17],[e[0]+.15,e[1]]];fil(c,k,'#e6cf95');st(c,k,.04);st(c,[[e[0]-.15,e[1]-.03],[e[0]+.15,e[1]-.03]],.05,.8)}
  function hair(){const z=Math.sin(p.ph)*.03;fil(c,[q(-.1,1),q(.08,1),q(.08,.86),q(-.02,.72),q(-.18+z,.62),q(-.2,.8)],'#4a3224');st(c,[q(-.1,.96),q(-.2,.8),q(-.18+z,.62)],.03);st(c,[q(-.05,.9),q(-.12+z,.68)],.02,.6)}
}
function cart(c,k){
  const cs=Math.cos(k.dir),sn=Math.sin(k.dir),g=(a,b,z)=>pt(k.x+cs*a-sn*b,k.y+sn*a+cs*b,z);
  const wheel=b=>{const ring=n=>Array.from({length:23},(_,i)=>g(-.1+Math.cos(i/22*6.2832)*n,b,.64+Math.sin(i/22*6.2832)*n));st(c,ring(.6),.15,1);c.strokeStyle='#8a6440';c.lineWidth=.085;path(c,ring(.6));c.stroke();for(let i=0;i<8;i++){const a=-k.roll+i*.7854;st(c,[g(-.1,b,.64),g(-.1+Math.cos(a)*.56,b,.64+Math.sin(a)*.56)],.05,.95)}const m=g(-.1,b,.64);c.fillStyle='#6b4c30';c.beginPath();c.arc(...m,.12,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.03;c.stroke()};
  wheel(-.75);for(const b of[-.42,.42]){st(c,[g(1.2,b,.75),g(2.55,b,.95)],.1,1);c.strokeStyle='#8a6440';c.lineWidth=.05;path(c,[g(1.2,b,.75),g(2.55,b,.95)]);c.stroke()}
  const L=[g(-1.35,.64,.6),g(1.3,.64,.6),g(1.35,.64,1.15),g(-1.4,.64,1.15)],F=[g(1.3,.64,.6),g(1.3,-.64,.6),g(1.35,-.64,1.15),g(1.35,.64,1.15)];
  if(k.cover){const hoop=x=>[0,1,2,3,4,5,6].map(i=>g(x,.64*Math.cos(i*Math.PI/6),1.12+.95*Math.sin(i*Math.PI/6)));const a=hoop(-1.35),b=hoop(1.3);fil(c,[...a.slice(0,5),...b.slice(0,5).reverse()],'#e9dcbd');fil(c,[a[0],a[1],b[1],b[0]],'#cdbb95');fil(c,b,'#6f5b44');st(c,a.slice(0,5),.045);st(c,[...b,b[0]],.05);st(c,[a[4],b[4]],.05);for(const x of[-.7,0,.65])st(c,hoop(x).slice(0,5),.026,.6)}
  else for(const[a,b,z]of[[-.9,-.25,1.25],[0,-.28,1.3],[.85,-.25,1.25],[-.9,.25,1.25],[0,.25,1.3],[.85,.28,1.25],[-.4,0,1.72],[.45,0,1.72]]){const q=g(a,b,z);c.fillStyle='#cdb27c';c.beginPath();c.ellipse(q[0],q[1],.45,.33,.2,0,7);c.fill();c.fillStyle='rgba(80,50,20,.28)';c.beginPath();c.ellipse(q[0]+.13,q[1]+.1,.28,.18,.2,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=.038;c.beginPath();c.ellipse(q[0],q[1],.45,.33,.2,0,7);c.stroke();st(c,[[q[0]-.3,q[1]-.12],[q[0]+.05,q[1]-.02]],.022,.6)}
  fil(c,L,'#a57c50');fil(c,F,'#6d4f33');for(const v of[.33,.66]){st(c,[at(L,0,v),at(L,1,v)],.028,.7);st(c,[at(F,0,v),at(F,1,v)],.028,.7)}st(c,[...L,L[0]],.05);st(c,[...F,F[0]],.05);wheel(.75)}
export function draw(c,view){
  const t=S.clock;c.fillStyle='#efe0bf';c.fillRect(-1e3,-1e3,3e3,3e3);c.imageSmoothingQuality='high';c.drawImage(ground,gx,gy,ground.width/GP,ground.height/GP);
  for(const[col,m,w]of[['#33401f',0,.05],['#5c4a22',1,.045],['#75874a',2,.07]]){c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=.8;c.beginPath();S.reeds.forEach((e,i)=>{if(i%3!=m||Math.min(e.x-S.W.x0,S.W.x1-e.x,e.y-S.W.y0,S.W.y1-e.y)<3)return;const[X,Y]=pt(e.x,e.y),v=Math.sin(t*1.3+e.p+e.x*.2)*.14;for(let k=0;k<4;k++){const o=(k-1.5)*.13;c.moveTo(X+o,Y);c.quadraticCurveTo(X+o*1.3,Y-.7*e.s,X+o*2.6+v,Y-(1.35-Math.abs(o))*e.s)}if(m<2){c.moveTo(X+v*.7,Y-1.15*e.s);c.lineTo(X+v,Y-1.5*e.s)}});c.stroke()}c.globalAlpha=1;
  const mv=[...S.everybody.filter(p=>!p.hidden),...S.carts.filter(k=>k.on)];c.fillStyle='rgba(64,48,72,.32)';for(const p of mv){const q=pt(p.x,p.y),k=p.roll!=null;c.beginPath();c.ellipse(q[0]+(k?.6:.4),q[1]+(k?.1:0),k?1.7:.62,k?.6:.15,0,0,7);c.fill()}
  paint(statics,mv,s=>{const p=sprites.get(s);if(p){c.drawImage(p.o,p.X,p.Y,p.w,p.h);return}
    const[X,Y]=pt(s.x,s.y),w=Math.sin(t*2+s.x)*.1,w2=Math.sin(t*2+s.x+1)*.14;st(c,[[X,Y],[X,Y-4.7]],.13,1);const F=[[X,Y-4.55],[X+.6,Y-4.4+w],[X+1.2,Y-4.5+w2],[X+1.2,Y-2.6+w2],[X+.6,Y-2.35+w],[X,Y-2.4]];fil(c,F,'#a3262a');fil(c,[F[1],F[2],F[3],F[4]],'#86191f');st(c,[...F,F[0]],.045);const m=[X+.78,Y-3.45+w],h=[];for(let i=0;i<=6;i++){const a=-Math.PI/2-i*Math.PI/6,q=i%2?.27:.6;h.push([m[0]+Math.cos(a)*q,m[1]+Math.sin(a)*q])}fil(c,h,'#e2ad3a');st(c,[...h,h[0]],.03)},
    m=>m.roll!=null?cart(c,m):who(c,m,t));
  for(const b of S.buildings)if(b.smoke)for(let i=0;i<7;i++){const u=((t*.11+i/7+b.x0)%1),q=pt(b.x0+2.2,(b.y0+b.y1)/2,faces(b).top+.2),X=q[0]+u*2.8+Math.sin(u*7+i)*.25,Y=q[1]-u*4.4,z=.3+u*.9;c.fillStyle=`rgba(120,105,98,${.24*(1-u)})`;c.beginPath();c.arc(X,Y,z,0,7);c.fill();c.strokeStyle=`rgba(44,30,20,${.4*(1-u)})`;c.lineWidth=.035;c.beginPath();c.arc(X,Y,z*.85,i,i+2.6);c.stroke();c.beginPath();c.arc(X+.1,Y,z*.45,i+2,i+4.4);c.stroke()}
}
export function after(c,w,h,ox,oy){c.globalCompositeOperation='multiply';const p=c.createPattern(grain,'repeat');p.setTransform(new DOMMatrix([1,0,0,1,ox%420,oy%420]));c.fillStyle=p;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'}
export const night='#5b629c';
