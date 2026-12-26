// PROTOTYPE, throwaway. Look 1: simple and flat. Every shape is one colour, drawn by code in each frame.
import*as S from'./scene.js';
import{pt,px,py,faces,shadow,order,paint,box,look,A,B}from'./iso.js';
const K={wet:'#8fae6a',wet2:'#7f9f60',dry:'#d9c48f',bank:'#b9b27a',road:'#e8d8ab',water:'#7fb3bd',water2:'#a5cdd0',shade:'rgba(60,70,60,.22)',
  wall:'#e3b583',wallS:'#c08e63',beam:'#4a3a35',roof:'#cdb26a',roofS:'#a98d50',stone:'#c9c3b5',stoneS:'#9c968c',slate:'#6d7681',slateS:'#565d68',red:'#b02a2c',gold:'#f0bd45',skin:'#c98f66',hair:'#4d3527'};
const poly=(c,p,f)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fillStyle=f;c.fill()};
const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
const quad=(f,u0,v0,u1,v1)=>{const g=(u,v)=>mix(mix(f[0],f[1],u),mix(f[3],f[2],u),v);return[g(u0,v0),g(u1,v0),g(u1,v1),g(u0,v1)]};
let ground,GP=16,gx,gy;
const W={x0:-45,y0:-40,x1:150,y1:105}; // the flat look has no edge, so the land goes on
const statics=order([...S.buildings,...S.stalls.map(s=>box({...s,kind:'stall',w:1.5,d:1})),box({...S.well,kind:'well',w:1}),...S.trees.map(t=>box({...t,kind:'tree',w:.3})),...S.banners.map(b=>box({...b,kind:'banner',w:.1})),...S.crates.map(b=>box({...b,kind:'crate',w:.45}))]);
export function init(){
  gx=px(W.x0,W.y1)-2;gy=py(W.x0,W.y0)-2;
  ground=new OffscreenCanvas((px(W.x1,W.y0)-gx+2)*GP,(py(W.x1,W.y1)-gy+2)*GP);const c=ground.getContext('2d');
  c.scale(GP,GP);c.translate(-gx,-gy);c.save();c.transform(A,B,-A,B,0,0);
  c.fillStyle=K.wet;c.fillRect(W.x0,W.y0,W.x1-W.x0,W.y1-W.y0);
  for(let y=W.y0;y<W.y1;y+=.2)for(let x=W.x0;x<W.x1;x+=.2){const d=S.dry(x,y);let f=0;
    if(d<0)f=K.dry;else if(d<1.7)f=K.bank;else if(Math.sin(x*.33+y*.12)+Math.sin(y*.41-x*.17+2)+Math.sin(x*.09-y*.07)*1.1+Math.sin(x*.05+y*.11+1)*.9>.5)f=K.wet2;if(f){c.fillStyle=f;c.fillRect(x,y,.22,.22)}}
  c.lineCap=c.lineJoin='round';c.strokeStyle=K.road;
  const ln=(p,w)=>{c.lineWidth=w;c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()};
  ln([[-45,30],...S.STREET,[150,42]],4.6);S.PATHS.forEach(p=>ln(p,1.7));c.beginPath();c.ellipse(79,33,14,7,0,0,7);c.fillStyle=K.road;c.fill();
  for(const p of S.pools){c.fillStyle=K.water;c.beginPath();c.ellipse(p.x,p.y,p.r,p.r*.72,p.s,0,7);c.fill();c.fillStyle=K.water2;c.beginPath();c.ellipse(p.x-p.r*.15,p.y+p.r*.1,p.r*.55,p.r*.32,p.s,0,7);c.fill()}
  c.restore();
}
const stat={
  hall(c,b){build(c,b,K.stone,K.stoneS,K.slate,K.slateS);const f=faces(b);for(let i=0;i<4;i++)poly(c,quad(f.left,.1+i*.22,.35,.17+i*.22,.75),'#5b4d45');poly(c,quad(f.right,.36,0,.64,.55),'#5b3a30')},
  tower(c,b){this.hall2(c,b)},
  hall2(c,b){build(c,b,K.stone,K.stoneS,K.slate,K.slateS);const f=faces(b);poly(c,quad(f.left,.38,.66,.62,.84),'#5b4d45');poly(c,quad(f.right,.38,.66,.62,.84),'#4d423c');star(c,quad(f.left,.18,.3,.82,.58))},
  house(c,b){const f=build(c,b,K.wall,K.wallS,K.roof,K.roofS);
    for(const[g,s]of[[f.left,0],[f.right,1]]){for(const u of[0,.31,.65,.955])poly(c,quad(g,u,0,u+.045,1),K.beam);poly(c,quad(g,0,.92,1,1),K.beam)}
    poly(c,quad(f.left,.42,0,.56,.66),'#6d4632');poly(c,quad(f.left,.12,.38,.24,.7),'#5e4a40');poly(c,quad(f.left,.74,.38,.87,.7),'#5e4a40');poly(c,quad(f.right,.42,.38,.58,.7),'#54423a')},
  barn(c,b){build(c,b,'#7a6353','#5f4c41',K.roof,K.roofS);const f=faces(b);poly(c,quad(f.left,.33,0,.67,.82),'#43352e')},
  stall(c,s){const{x,y}=s,co=[K.red,'#4f7a8a','#d09a3a','#6f7f58'][s.c];poly(c,[pt(x-1.5,y+1),pt(x+1.5,y+1),pt(x+1.5,y+1,.9),pt(x-1.5,y+1,.9)],'#8d6a49');poly(c,[pt(x+1.5,y+1),pt(x+1.5,y-1),pt(x+1.5,y-1,.9),pt(x+1.5,y+1,.9)],'#6d4f37');
    poly(c,[pt(x-1.5,y+1,.9),pt(x+1.5,y+1,.9),pt(x+1.5,y-.2,.9),pt(x-1.5,y-.2,.9)],'#d9b77c');['#c65a35','#e4c04e','#7d9b4e'].forEach((k,i)=>{c.fillStyle=k;c.beginPath();const q=pt(x-1+i*.95,y+.45,1.05);c.ellipse(q[0],q[1],.34,.2,0,0,7);c.fill()});
    poly(c,[pt(x-1.8,y+1.4,2.1),pt(x+1.8,y+1.4,2.1),pt(x+1.8,y-1.2,2.9),pt(x-1.8,y-1.2,2.9)],co)},
  well(c,w){const[X,Y]=pt(w.x,w.y);c.fillStyle=K.stoneS;c.beginPath();c.ellipse(X,Y,1.15,.6,0,0,7);c.fill();c.fillRect(X-1.15,Y-.75,2.3,.75);c.fillStyle=K.stone;c.beginPath();c.ellipse(X,Y-.75,1.15,.6,0,0,7);c.fill();c.fillStyle='#3d5560';c.beginPath();c.ellipse(X,Y-.75,.8,.4,0,0,7);c.fill();
    c.fillStyle=K.beam;c.fillRect(X-1,Y-3,.16,2.4);c.fillRect(X+.84,Y-3,.16,2.4);c.fillRect(X-1.2,Y-3.1,2.4,.2)},
  tree(c,t){const[X,Y]=pt(t.x,t.y);c.fillStyle='#8d8a84';c.fillRect(X-.13,Y-t.h*.6,.26,t.h*.6);c.fillStyle='#8a9a68';for(const[a,b,r]of[[0,.75,1.05],[-.7,.58,.75],[.75,.6,.8]]){c.beginPath();c.ellipse(X+a,Y-t.h*b,r,r*.72,0,0,7);c.fill()}},
  banner(c,b,t){const[X,Y]=pt(b.x,b.y);c.fillStyle=K.beam;c.fillRect(X-.06,Y-4.6,.12,4.6);const w=Math.sin(t*2+b.x)*.12;poly(c,[[X,Y-4.5],[X+1.1,Y-4.3+w],[X+1.1,Y-2.5+w],[X,Y-2.2]],K.red);half(c,X+.72,Y-3.4+w*.6,.55)},
  crate(c,b){const h=.8,{x0,y0,x1,y1}=b;poly(c,[pt(x0,y1),pt(x1,y1),pt(x1,y1,h),pt(x0,y1,h)],'#a57c50');poly(c,[pt(x1,y1),pt(x1,y0),pt(x1,y0,h),pt(x1,y1,h)],'#7f5d3c');poly(c,[pt(x0,y1,h),pt(x1,y1,h),pt(x1,y0,h),pt(x0,y0,h)],'#c39a68')},
};
function build(c,b,w,ws,r,rs){const f=faces(b);poly(c,f.left,w);poly(c,f.right,ws);poly(c,f.gable,f.gableSide=='left'?w:ws);poly(c,f.roof,f.roofLit?r:rs);c.strokeStyle=rs;c.lineWidth=.22;c.lineJoin='round';c.beginPath();f.barge.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke();return f}
function half(c,X,Y,r){c.fillStyle=K.gold;c.beginPath();for(let i=0;i<=6;i++){const a=-Math.PI/2-i*Math.PI/6,q=i%2?r*.45:r;c.lineTo(X+Math.cos(a)*q,Y+Math.sin(a)*q)}c.fill()}
function star(c,q){poly(c,q,K.red);const m=mix(q[0],q[2],.5);half(c,m[0]+.35,m[1],.95)}
function who(c,p,t){
  const[X,Y]=pt(p.x,p.y),h=1.7*p.tall*.87,l=look(p.dir),st=p.moving?Math.sin(p.ph)*.2:0,bob=p.moving?Math.abs(Math.cos(p.ph))*.05:0;
  c.fillStyle=K.skin;c.fillRect(X-.16+st*l.turn,Y-.3,.12,.3);c.fillRect(X+.04-st*l.turn,Y-.3,.12,.3);
  const y=Y-bob;
  if(p.type=='knight'||p.type=='guard'){
    poly(c,[[X-.3,y-h*.78],[X+.3,y-h*.78],[X+.42-l.side*.15,y-.1],[X-.42-l.side*.15,y-.1]],K.red);
    poly(c,[[X-.27,y-h*.8],[X+.27,y-h*.8],[X+.2,y-.15],[X-.2,y-.15]],'#b9c3cc');c.fillStyle='#d9e0e5';c.beginPath();c.arc(X,y-h*.9,.21,0,7);c.fill();c.fillStyle='#39414a';c.fillRect(X-.02+(l.side<0?-.16:0),y-h*.93,.18,.05);
    c.strokeStyle='#eefaff';c.lineWidth=.13;c.lineCap='round';c.beginPath();
    if(p.role=='duel'){const a=-Math.PI/2+l.side*(1.05-1.0*p.arm*1.2);c.moveTo(X+l.side*.3,y-h*.6);c.lineTo(X+l.side*.3+Math.cos(a)*1.55,y-h*.6+Math.sin(a)*1.55)}
    else if(p.type=='guard'){c.moveTo(X+.3,y-h*.62);c.lineTo(X+.3,Y)}else{c.moveTo(X-l.side*.1,y-h*.55);c.lineTo(X-l.side*.35,y-h*1.3)}
    c.stroke();return}
  poly(c,[[X-.17,y-h*.8],[X+.17,y-h*.8],[X+.3-st*.3,y-.14],[X-.3-st*.3,y-.14]],p.robe);
  if(p.load){c.fillStyle='#9a7440';c.beginPath();c.ellipse(X-l.side*l.turn*.26,y-h*.66,.24,.32,0,0,7);c.fill()}
  c.fillStyle=l.front>0?K.skin:K.hair;c.beginPath();c.arc(X,y-h*.89,.16,0,7);c.fill();
  if(l.front>0){c.fillStyle=K.hair;c.beginPath();c.arc(X,y-h*.89,.17,Math.PI,0);c.fill()}
  if(p.hat){c.fillStyle='#e6cf90';c.beginPath();c.ellipse(X,y-h*.97,.42,.17,0,0,7);c.fill();c.fillStyle='#d2b873';c.beginPath();c.ellipse(X,y-h*1.02,.17,.13,0,0,7);c.fill()}
}
function cart(c,k){
  const cs=Math.cos(k.dir),sn=Math.sin(k.dir),g=(a,b,z)=>pt(k.x+cs*a-sn*b,k.y+sn*a+cs*b,z);
  const wheel=b=>{c.save();const q=g(-.1,b,.62);c.transform(A*cs-A*sn,B*(cs+sn),0,-.866,q[0],q[1]);c.fillStyle='#5d4433';c.beginPath();c.arc(0,0,.62,0,7);c.fill();c.fillStyle='#b98f5c';c.beginPath();c.arc(0,0,.44,0,7);c.fill();c.strokeStyle='#5d4433';c.lineWidth=.1;c.beginPath();for(let i=0;i<3;i++){const a=-k.roll+i*1.047;c.moveTo(Math.cos(a)*.5,Math.sin(a)*.5);c.lineTo(-Math.cos(a)*.5,-Math.sin(a)*.5)}c.stroke();c.restore()};
  wheel(-.75);c.strokeStyle='#5d4433';c.lineWidth=.09;for(const b of[-.4,.4]){c.beginPath();c.moveTo(...g(1.2,b,.75));c.lineTo(...g(2.5,b,.95));c.stroke()}
  poly(c,[g(-1.3,.62,.6),g(1.3,.62,.6),g(1.3,.62,1.1),g(-1.3,.62,1.1)],'#a57c50');poly(c,[g(1.3,.62,.6),g(1.3,-.62,.6),g(1.3,-.62,1.1),g(1.3,.62,1.1)],'#7f5d3c');
  if(k.cover){poly(c,[g(-1.3,.62,1.1),g(1.3,.62,1.1),g(1.2,0,1.95),g(-1.2,0,1.95)],'#efe6cf');poly(c,[g(1.3,.62,1.1),g(1.3,-.62,1.1),g(1.2,0,1.95)],'#cdc2a6')}
  else for(const[a,b]of[[-.8,-.25],[0,-.25],[.8,-.25],[-.8,.25],[0,.25],[.8,.25]]){const q=g(a,b,1.3);c.fillStyle=b>0?'#dcc48c':'#c4a96f';c.beginPath();c.ellipse(q[0],q[1],.46,.36,0,0,7);c.fill()}
  wheel(.75)}
export function draw(c,view){
  const t=S.clock;c.fillStyle=K.wet;c.fillRect(-1e3,-1e3,3e3,3e3);c.drawImage(ground,gx,gy,ground.width/GP,ground.height/GP);
  for(const[k,m]of[['#6b8f4e',0],['#a9b964',1]]){c.strokeStyle=k;c.lineWidth=.1;c.beginPath();S.reeds.forEach((r,i)=>{if(i%2!=m)return;const[X,Y]=pt(r.x,r.y),w=Math.sin(t*1.3+r.p+r.x*.2)*.12;c.moveTo(X,Y);c.lineTo(X+w,Y-1.2*r.s);c.moveTo(X+.18,Y);c.lineTo(X+.3+w,Y-.85*r.s)});c.stroke()}
  c.fillStyle=K.shade;c.beginPath();for(const b of S.buildings){shadow(b,faces(b).top*.8).forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath()}c.fill();
  const mv=[...S.everybody.filter(p=>!p.hidden),...S.carts.filter(k=>k.on)];
  for(const p of mv){if(p.roll!=null)continue;const q=pt(p.x,p.y);c.beginPath();c.ellipse(q[0]+.35,q[1],.55,.15,0,0,7);c.fill()}
  paint(statics,mv,s=>stat[s.kind](c,s,t),m=>m.roll!=null?cart(c,m):who(c,m,t));
  for(const b of S.buildings)if(b.smoke)for(let i=0;i<5;i++){const u=((t*.13+i/5+b.x0)%1),q=pt(b.x0+2.2,(b.y0+b.y1)/2,faces(b).top+.3);c.fillStyle=`rgba(255,255,255,${.5*(1-u)})`;c.beginPath();c.arc(q[0]+u*2.4+Math.sin(u*6+i)*.2,q[1]-u*4,.25+u*.75,0,7);c.fill()}
}
export const night='#5a6aa8';
