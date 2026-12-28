// PROTOTYPE. One small place for each animal. make() gives {g, step(t,ev), where(), span}. Buildings, ground, people and clothes are placeholders.
import*as T from'../lib/three.min.js';import{V,noise}from'../lib/sdf.js';import{std}from'../lib/skin.js';import{rng,smooth,clamp}from'../lib/small.js';import{Bake,thatch,cyl,Q,Z1,X1}from'../lib/shapes.js';import{Crowd}from'../hunters/folk.js';import{ladrin,sail,unzavel,pendavel,aratol,raspel,zanzel}from'./models.js';
const PI=Math.PI,cc=h=>new T.Color(h),L3=(a,b,k)=>a.clone().lerp(b,k),ease=(a,b,t)=>smooth(a,b,t);
export const day={hi:'#7fa9c6',lo:'#cfdcd6',gr:'#a9ad8c',fog:'#c3d0c9',f:[45,160],sun:'#ffe6bd',si:3.2,d:[-.5,.55,.65],hs:'#c4d8e0',hg:'#7d7648',h:1.5,env:.4,ex:1,gl:.12},
  eve={hi:'#2c3b55',lo:'#c98a62',gr:'#3c352c',fog:'#5a4f4e',f:[30,110],sun:'#ff9a55',si:1.1,d:[-.75,.2,.55],hs:'#8c98b8',hg:'#4a3c2c',h:1.0,env:.35,ex:1.2,gl:.45};
const solid=(o={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.95,...o}),cast=m=>{m.castShadow=m.receiveShadow=true;return m};
// ---- shared things
function ground(a,b,size,seg,h=()=>0){const G=new T.PlaneGeometry(size,size,seg,seg).rotateX(-PI/2),p=G.attributes.position,c=new Float32Array(p.count*3),C=new T.Color,A=cc(a),B=cc(b);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,h(x,z));C.copy(A).lerp(B,clamp(noise(x*.6,2,z*.6)*.7+noise(x*2.3,5,z*2.3)*.6-.15));c.set([C.r,C.g,C.b],i*3)}G.setAttribute('color',new T.BufferAttribute(c,3));G.setAttribute('rest',p.clone());G.computeVertexNormals();const m=new T.Mesh(G,std({roughness:1},{f:[3,3,3],a:.03,dark:.5}));m.receiveShadow=true;return m}
function tufts(n,R,at,cols,h=.16){const P=[],K=[],q=rng('t');for(let i=0;i<7;i++){const a=q()*6.28,o=[q()*.14-.07,q()*.14-.07],w=.008,H=h*(.6+q()*.7),l=q()*.05,X=Math.cos(a),Z=Math.sin(a),v=[[o[0]-Z*w,0,o[1]+X*w],[o[0]+Z*w,0,o[1]-X*w],[o[0]+X*l,H,o[1]+Z*l]];for(const p of v){P.push(...p);const s=.55+1.6*p[1];K.push(s,s,s)}}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.computeVertexNormals();
  const I=new T.InstancedMesh(g,solid({side:T.DoubleSide}),n),M=new T.Matrix4,Qu=new T.Quaternion,pos=[];let i=0,k=0;while(i<n&&k<n*4){k++;const p=at(R);if(!p)continue;M.compose(V(...p),Qu.setFromAxisAngle(V(0,1,0),R()*6),V(1,.7+R()*.6,1));I.setMatrixAt(i,M);I.setColorAt(i,cc(cols[R()*cols.length|0]));pos.push(M.clone());i++}I.count=i;I.receiveShadow=true;I.frustumCulled=false;I.base=pos;return I}
let dot;function glowTex(){if(dot)return dot;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.4,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,64,64);return dot=new T.CanvasTexture(c)}
function fire(g,smokeOnly){const grp=new T.Group,S=[],R=rng('fire');for(let i=0;i<40;i++){const smoke=smokeOnly||i>24,s=new T.Sprite(new T.SpriteMaterial({map:glowTex(),transparent:true,depthWrite:false,blending:smoke?T.NormalBlending:T.AdditiveBlending,color:smoke?'#8e8a86':'#ff8a2a'}));s.u={p:R(),x:R()-.5,z:R()-.5,smoke,k:R()};grp.add(s);S.push(s)}const l=new T.PointLight('#ff8a35',0,9,1.6);l.position.y=.5;grp.add(l);g.add(grp);
  grp.burn=(t,k,w=.7,h=1)=>{grp.visible=k>.01;l.intensity=smokeOnly?0:14*k*(1+.15*Math.sin(t*13));for(const s of S){const u=s.u,q=(t*(u.smoke?.22:1.1)+u.p)%1;s.position.set(u.x*w*(1+(u.smoke?q:0)),q*h*(u.smoke?2.6:.75),u.z*w*(1+(u.smoke?q:0)));s.scale.setScalar(k*(u.smoke?.25+q*.8:(.34-.26*q)*(.6+u.k)));s.material.opacity=(u.smoke?.3*Math.sin(q*PI):.85*(1-q))*k}};return grp}
const pole=(len,head)=>{const b=new Bake;b.add(cyl(.018,.018,len,6),'#6e5038',0,len/2,0);if(head)b.box('#6b6f72',0,len+.1,0,.04,.24,.18);return cast(new T.Mesh(b.geo(),solid()))};
const person=(o={})=>({x:0,y:0,z:0,dir:0,go:0,cut:0,hk:2,tall:1,seed:3,ph:0,...o});
// a walk from a to b between the times t0 and t1
function walk(p,a,b,t0,t1,t){const k=clamp((t-t0)/(t1-t0));p.x=a[0]+(b[0]-a[0])*k;p.z=a[1]+(b[1]-a[1])*k;p.go=k>0&&k<1?1:0;p.ph=k*Math.hypot(b[0]-a[0],b[1]-a[1])*4.4;if(p.go)p.dir=Math.atan2(b[1]-a[1],b[0]-a[0])}
const hold=(mesh,p,tilt,f=.34,h=.55)=>{mesh.position.set(p.x+Math.cos(p.dir)*f,h,p.z+Math.sin(p.dir)*f);mesh.rotation.set(0,-p.dir,-tilt,'YXZ')};
// ---- the farm: a barn with a lamp and a low grain shed
const SHED={w:2.4,d:2,y:1.25,p:.6},DOWN=new T.Raycaster(V(),V(0,-1,0));
function farm(){const g=new T.Group,R=rng('farm');g.add(ground('#a98f5e','#8c7349',90,180));g.add(tufts(5000,R,r=>{const x=(r()-.5)*44,z=(r()-.5)*44;return Math.abs(x)<1.6&&Math.abs(z)<1.3||Math.abs(x-6.5)<3&&Math.abs(z)<2.2?null:[x,0,z]},['#d2b267','#c29e55','#dcc17a']));
  const b=new Bake;for(const x of[-1.1,1.1])for(const z of[-.9,.9])b.box('#5d4432',x,.65,z,.14,1.3,.14);for(const z of[-.92,.92])for(let i=0;i<9;i++)b.box(i%2?'#8a6a48':'#7c5e40',-1+i*.25,.62,z,.22,1.16,.05);for(const x of[-1.12,1.12])for(let i=0;i<7;i++)b.box('#7c5e40',x,.62,-.75+i*.25,.05,1.16,.22);
  const rb=new Bake;thatch(rb,SHED.w,SHED.d,SHED.y,SHED.p,{th:.2,rows:4,step:.5,eave:.25,over:.2});const roof=cast(new T.Mesh(rb.geo(),solid()));roof.updateMatrixWorld();g.add(roof);
  // the top of the roof at a place, or 0 beside the shed
  const surf=(x,z)=>{DOWN.ray.origin.set(x,9,z);return DOWN.intersectObject(roof)[0]?.point.y??0};
  {const n=3200,I=new T.InstancedMesh(new T.BoxGeometry(.008,.005,.26),new T.MeshStandardMaterial({color:'#ffffff',roughness:1}),n),o=new T.Object3D;for(let i=0;i<n;i++){const z=(R()-.5)*2.5;const x=(R()-.5)*2.7;o.position.set(x,surf(x,z)+.004+R()*.012,z);o.rotation.set(Math.sign(z)*Math.atan(SHED.p),(R()-.5)*.22,0,'XYZ');o.updateMatrix();I.setMatrixAt(i,o.matrix);I.setColorAt(i,cc('#c9a85e').lerp(cc('#8f7440'),R()))}I.castShadow=I.receiveShadow=true;g.add(I)}
  // the barn: open sides, a high roof and a beam below it
  for(const x of[4.4,8.6])for(const z of[-1.5,1.5])b.box('#4f3a2a',x,1.6,z,.22,3.2,.22);for(const z of[-1.5,1.5])b.box('#5d4432',6.5,3.15,z,4.6,.18,.2);for(const x of[4.4,6.5,8.6])b.box('#5d4432',x,3.2,0,.18,.18,3.2);for(let i=0;i<5;i++)b.box('#d5b56a',7.4+R()*.8,.18+i*.03,-.8+R()*1.6,.7,.34,.5,Q(V(0,1,0),R()*3));
  thatch(b,4.6,3.4,3.3,.55,{cx:6.5,th:.24,rows:5,step:.9,eave:.4,over:.3});g.add(cast(new T.Mesh(b.geo(),solid())));
  const lb=new Bake;lb.box('#3a2c20',0,0,0,.2,.035,.2).box('#3a2c20',0,.28,0,.22,.035,.22).add(cyl(.012,.012,.5,5),'#3a2c20',0,.55,0);const lamp=new T.Group;lamp.add(new T.Mesh(lb.geo(),solid()),new T.Mesh(new T.BoxGeometry(.13,.22,.13).translate(0,.14,0),new T.MeshBasicMaterial({color:cc('#ffb45a').multiplyScalar(2.2)})));const ll=new T.PointLight('#ffa04d',9,9,1.6);ll.position.y=.15;lamp.add(ll);g.add(lamp);
  const sprouts=tufts(60,rng('sp'),r=>{const x=(r()-.5)*2.4,z=(r()-.5)*1.9;return[x,surf(x,z)-.02,z]},['#7f9a45','#93ab52'],.13);g.add(sprouts);
  return{g,lamp,ll,surf}}
const HOOK=V(6.5,3.12,0),LAMP=V(5.35,2.35,.25);
// the sail of the lamp hunter: hang upside down from a point, or fly along a direction
function hang(s,at,open=0){s.rotation.set(0,0,-PI/2);s.position.set(at.x-s.hookAt.y,at.y+s.hookAt.x,at.z);s.fold(1-open)}
function fly(s,p,q,flap,bank=0,open=1,tuck=0){const d=q.clone().sub(p),yaw=Math.atan2(-d.z,d.x),pit=Math.atan2(d.y,Math.hypot(d.x,d.z));s.position.copy(p);s.rotation.set(bank,yaw,pit,'YZX');s.fold(1-open,flap,tuck)}
// one wing beat: up with the wing half folded, down with the wing wide
const beat=(t,k=1)=>[.13*k*Math.sin(t*7),k*(.12+.5*Math.max(0,Math.cos(t*7)))];
const curve=pts=>new T.CatmullRomCurve3(pts,false,'centripetal');
function farmLadrin(){const F=farm(),g=F.g,L=[0,1,2].map(i=>{const o=ladrin();o.k=i;g.add(o);return o}),P=person({seed:5}),C=new Crowd(g,[P]),hunter=sail();g.add(hunter);const fx=fire(g);fx.position.set(1.45,0,1.15);
  const spot=[[-.9,.5],[0,.28],[.9,.7]].map(([x,z])=>V(x,F.surf(x,z)+.085,z)),far=[V(-3.4,.5,2.6),V(2.6,.4,3.4),V(-2.2,.6,3.8)],high=[V(-.9,3.3,.4),V(.6,3.7,-.3),V(0,3.1,1.3)];
  // one round: from the field to the roof, hide the grain, go back
  const calm=(o,t)=>{const i=o.k,e=(t+i*3.7)%12,a=far[i],b=spot[i];let p,dir,sit=0;if(e<4){const k=ease(0,4,e);p=L3(a,b,k);p.y+=Math.sin(k*PI)*.6;dir=b.clone().sub(a)}else if(e<7.5){p=b.clone();sit=1;dir=V(1,0,-.3*(i-1));p.y-=.008*Math.abs(Math.sin(e*6))}else{const k=ease(7.5,12,e);p=L3(b,a,k);p.y+=Math.sin(k*PI)*.7;dir=a.clone().sub(b)}
    o.position.copy(p);o.rotation.set(0,Math.atan2(-dir.z,dir.x),sit?-.2*Math.abs(Math.sin(e*6)):0,'YZX');o.row(t+i,sit?0:1,sit)};
  const clear=o=>{const h=F.surf(o.position.x,o.position.z);if(h)o.position.y=Math.max(o.position.y,h+.072)};
  const to=(o,p,k,t,row=1)=>{o.position.lerp(p,k);if(k>.02)o.row(t+o.k,row)};
  const hp=V(HOOK.x-2.1,HOOK.y,-.2),dive=curve([V(4.4,2.4,0),V(2.4,2.3,.2),spot[1].clone().add(V(.1,.42,0)),V(-1.6,2.8,.6),V(-.6,3.9,-1.4),V(2.6,3.4,-.9),V(4.4,3,0)]);
  return{g,span:14,step(t,ev){const e=t%(ev=='calm'?1e9:14);for(const o of L){o.scale.setScalar(1);o.visible=true;calm(o,ev=='calm'?t:o.k*3.7+5)}F.lamp.position.copy(LAMP);Object.assign(P,person({seed:5,x:-2.3,z:-.2,dir:0}));fx.burn(t,0);hang(hunter,hp);
    if(ev=='person'){walk(P,[-5,.3],[-1.9,.35],1,4,e);if(e>8)walk(P,[-1.9,.35],[-5,.3],8,11,e);const k=ease(2.6,4.6,e)*(1-ease(10,12.5,e));for(const o of L)to(o,high[o.k],k,t)}
    if(ev=='hunter'){const d=(e-3)/4,flat=ease(2.6,3.4,e)*(1-ease(9,10,e));for(const o of L){o.position.copy(spot[o.k]);o.position.y-=.012*flat;o.scale.set(1,1-.22*flat,1);o.rotation.set(0,o.k,0);o.row(0,0,1)}
      if(d>0&&d<1){const p=dive.getPointAt(d),q=dive.getPointAt(Math.min(1,d+.02));if(d>.98)q.copy(p).add(V(1,0,0));const[f,k]=beat(t,.8);fly(hunter,p,q,f,0,ease(0,.12,d)*(1-ease(.9,1,d)),k);if(d>.34){const o=L[1];o.position.copy(p).add(V(0,-.24,0));o.scale.setScalar(.95)}}else if(d>=1){hang(hunter,V(HOOK.x-2.1,HOOK.y,.0));L[1].visible=false}}
    if(ev=='fire'){const k=ease(1,3,e)*(1-ease(12,13.8,e));fx.burn(t,k,.8,1.4);const away=ease(2.4,9,e)*(1-ease(12,14,e));for(const o of L){const q=V(4.35+o.k*.45,4.5,.55-o.k*.35),m=spot[o.k].clone().lerp(q,away);m.y=spot[o.k].y+(q.y-spot[o.k].y)*Math.min(1,away*1.6)+Math.sin(away*PI)*.45;o.position.copy(m);if(away>.01){o.row(t+o.k,away<.98?1:0);o.rotation.set(0,0,0)}}}
    for(const o of L)clear(o);C.draw(t)}}}
function farmLampavel(){const F=farm(),g=F.g,s=sail(),P=person({seed:8}),C=new Crowd(g,[P]),stick=pole(2.6);g.add(s,stick);const fx=fire(g);
  const flies=new T.InstancedMesh(new T.SphereGeometry(.012,5,4),new T.MeshBasicMaterial({color:'#2a2118'}),26),o=new T.Object3D;g.add(flies);
  const hp=HOOK.clone().add(V(0,0,.2)),loop=curve([V(6.2,2.3,.2),V(5.5,2.3,.75),V(4.7,2.45,.3),V(5.2,2.4,-.55),V(6.3,2.2,-.6),V(7.2,2,.1),V(7.1,2.6,.45),V(6.6,2.7,.3)]),
    flee=curve([V(6.2,2.3,.2),V(4,2.5,.6),V(1.6,3.3,2.4),V(-1,3.6,1),V(-.4,2.9,-2),V(3,3,-1.6),V(5.6,2.6,0),V(6.5,2.7,.2)]),
    crash=curve([V(6.3,2.3,.1),V(5.45,2.42,.3),V(4.3,2.2,.9),V(2.4,3.6,2),V(0,5,3),V(-6,6,4)]);
  const run=(c,d,t)=>{const p=c.getPointAt(clamp(d)),q=c.getPointAt(clamp(d+.015));if(d>.985)q.copy(p).add(V(1,0,0));const[f,k]=beat(t);fly(s,p,q,f,-.35*Math.sin(d*PI*2),ease(0,.08,d)*(1-.9*ease(.93,1,d)),k)};
  return{g,span:14,lift:0,step(t,ev){const e=ev=='calm'?t%11:t%15;this.lift=ev=='lamp'?-.9*ease(4,5.5,e)*(1-ease(13.6,14.8,e)):0;Object.assign(P,person({seed:8,x:2.9,z:2.1,dir:-.7}));F.lamp.position.copy(LAMP);F.lamp.rotation.set(0,0,.03*Math.sin(t));F.ll.intensity=9*(1+.08*Math.sin(t*9));stick.visible=false;fx.burn(t,0);hang(s,hp,0);
    if(ev=='calm'&&e>3&&e<9.5){const d=(e-3)/6.5;run(loop,d,t)}
    if(ev=='person'){stick.visible=true;walk(P,[1,2.6],[5.6,.9],1,4.5,e);if(e>10)walk(P,[5.6,.9],[1,2.6],10,14,e);const poke=e>4.5&&e<6?Math.abs(Math.sin((e-4.5)*6)):0;hold(stick,P,.15+.3*poke,.3,.75+.35*poke);P.arm=1.5+.4*poke;if(e>5&&e<11)run(flee,(e-5)/6,t);else if(e>=11)hang(s,hp)}
    if(ev=='lamp'){const fall=clamp((e-4.3)/.75);if(e>3&&e<3+9)run(crash,(e-3)/7,t);if(e>=10)s.position.y=-50;F.lamp.position.copy(LAMP).lerp(V(4.75,.06,.55),fall*fall);F.lamp.rotation.z=fall*1.7;const burn=ease(5,8,e)*(1-ease(13.6,14.8,e));F.ll.intensity=9*(1-ease(5,5.4,e));fx.position.set(4.75,0,.55);fx.burn(t,burn,1.1,1.7);if(e>5.6){walk(P,[2.9,2.1],[4,1.1],5.6,7.4,e)}}
    for(let i=0;i<26;i++){const a=t*(1.3+i%5*.3)+i*2.4,r=.18+.22*noise(i,t*.7,3);o.position.copy(F.lamp.position).add(V(Math.cos(a)*r,.14+Math.sin(a*1.7+i)*.18,Math.sin(a)*r));o.updateMatrix();flies.setMatrixAt(i,o.matrix)}flies.instanceMatrix.needsUpdate=true;C.draw(t)},where:()=>s.position.clone()}}
// ---- the empty field after the harvest: a wet ditch and a dry wall
function field(){const g=new T.Group,R=rng('field'),N=200,S=48,soil=ground('#8a6b45','#6e5234',S,N,(x,z)=>noise(x*1.7,1,z*1.7)*.06),base=soil.geometry.attributes.position.array.slice();g.add(soil);
  const stub=tufts(4200,R,r=>{const x=(r()-.5)*34,z=(r()-.5)*30;return[x,.04,z]},['#c9a85e','#b8964f','#d6bb76']);g.add(stub);
  const water=new T.Mesh(new T.PlaneGeometry(1.1,30).rotateX(-PI/2),new T.MeshStandardMaterial({color:'#40606a',roughness:.08,metalness:.3}));water.position.set(11,.09,0);g.add(water);const bank=new Bake;for(const x of[10.3,11.7])for(let i=0;i<60;i++)bank.box('#5d452c',x+(R()-.5)*.12,.07,-15+i*.5,.3,.2,.56,Q(V(0,1,0),(R()-.5)*.3));g.add(cast(new T.Mesh(bank.geo(),solid())));
  const stones=[],sm=new T.MeshStandardMaterial({color:'#8d877c',roughness:.95,flatShading:true});for(let j=0;j<3;j++)for(let i=0;i<64;i++){const m=cast(new T.Mesh(new T.IcosahedronGeometry(.16,0),sm));m.scale.set(.8+R()*.4,.65+R()*.3,1+R()*.5);m.h=V(-11+(R()-.5)*.1,.1+j*.23,-12+i*.38+(j%2)*.19);m.rotation.set(R(),R(),R());m.r0=m.rotation.clone();m.vel=[R(),R(),R()];g.add(m);stones.push(m)}
  const tint=soil.geometry.attributes.color.array.slice(),clods=new T.InstancedMesh(new T.IcosahedronGeometry(.09,0),new T.MeshStandardMaterial({color:'#72553a',roughness:1,flatShading:true}),90);clods.castShadow=true;clods.frustumCulled=false;g.add(clods);return{g,soil,base,tint,water,stones,clods,stub}}
function farmAratol(){const F=field(),g=F.g,A=aratol(),P=[person({seed:2}),person({seed:9,hk:2})],C=new Crowd(g,P),sp=[pole(1.3,1),pole(1.3,1)];g.add(A,...sp);const fires=[0,1,2,3,4,5,6].map(i=>{const f=fire(g);f.position.set(-7+i*1.1,0,-2.6+(i%3)*.5);return f}),o=new T.Object3D,clod=rng('clod'),CL=Array.from({length:90},()=>[clod(),clod(),clod()]);
  const straight=s=>({x:s,z:0,a:0}),turn=s=>{const R=4,s0=4.2;if(s<s0)return{x:s,z:0,a:0};const q=(s-s0)/R;if(q<PI/2)return{x:s0+R*Math.sin(q),z:R*(1-Math.cos(q)),a:q};return{x:s0+R,z:R+(s-s0-R*PI/2),a:PI/2}};
  let see=false;const api={g,span:22,see(v){see=v;F.clods.visible=!v;const m=F.soil.material;m.transparent=v;m.opacity=v?.22:1;m.depthWrite=!v;m.needsUpdate=true},where:()=>api.at.clone(),at:V(),
   step(t,ev){const v=.9,len=ev=='calm'?24:22,e=t%len;let s=-12+v*e*(ev=='calm'?1:1.05),path=straight,depth=.5,up=1;
    if(ev=='calm'){const out=ease(6,9,e)*(1-ease(16,19,e));depth=.5-.64*out;up=1-.8*out}
    if(ev=='ditch'){path=turn;s=-5+v*e}
    if(ev=='wall'){s=-17+v*e*1.15;depth=.34}
    if(ev=='farmers'){const out=ease(2,4.5,e)*(1-ease(15,18,e));depth=.5-.52*out;up=1-.65*out;s=-9+v*e}
    if(ev=='fire'){depth=.5+.45*ease(4,8,e)*(1-ease(17,20,e));up=1-.85*ease(4,8,e)*(1-ease(17,20,e))}
    const pts=[];for(const p of A.plates){const q=path(s+(p.u-.5)*5.1);p.position.set(q.x,0,q.z);p.rotation.y=-q.a;p.rotation.z=.025*Math.sin(t*2.6+p.u*9-1);p.position.y=-depth+.045*Math.sin(t*2.6+p.u*9);pts.push([q.x,q.z])}
    const h=path(s+2.6);api.at.set(path(s).x,.2,path(s).z);
    const pos=F.soil.geometry.attributes.position,a=pos.array;for(let i=0;i<pos.count;i++){const x=F.base[i*3],z=F.base[i*3+2];let d=9;for(const[px,pz]of pts){const dx=x-px,dz=z-pz,q=dx*dx+dz*dz;if(q<d)d=q}let y=F.base[i*3+1];let r=0;if(d<4){r=up*Math.exp(-d/.42);y+=r*(.3+.18*noise(x*5,z*5,t*1.4))}a[i*3+1]=y;const col=F.soil.geometry.attributes.color.array,k=1-.38*r;col[i*3]=F.tint[i*3]*k;col[i*3+1]=F.tint[i*3+1]*k;col[i*3+2]=F.tint[i*3+2]*k}pos.needsUpdate=true;F.soil.geometry.attributes.color.needsUpdate=true;F.soil.geometry.computeVertexNormals();
    for(let i=0;i<90;i++){const[c1,c2,c3]=CL[i],back=c1*5.6,q=path(s+2.8-back),side=(c2-.5)*1.5;o.position.set(q.x-Math.sin(q.a)*side,up*(.3*Math.exp(-((side/.55)**2)))+.02+(back<.9?Math.abs(Math.sin(t*7+i))*.14*up:0),q.z+Math.cos(q.a)*side);o.scale.setScalar(up*(.4+c3*.8));o.rotation.set(c1*9,c2*9,back<.9?t*4:0);o.updateMatrix();F.clods.setMatrixAt(i,o.matrix)}F.clods.instanceMatrix.needsUpdate=true;
    // stones of the wall fall where the back passes
    for(const m of F.stones){const hit=ev=='wall'?clamp((s+2.4-(-11)-Math.abs(m.h.z)*.6)*.8):0,near=Math.abs(m.h.z)<.95+m.vel[0]*.3,k=near?hit:0;m.position.set(m.h.x+k*(.3+m.vel[0]*1.1),m.h.y*(1-k)+.1*k+Math.sin(k*PI)*.4*m.vel[1],m.h.z+k*(m.vel[2]-.5)*1.2+(k&&Math.sign(m.h.z)*k*.5));m.rotation.set(m.r0.x+k*3*m.vel[1],m.r0.y,m.r0.z+k*3*m.vel[2])}
    P[0].hide=P[1].hide=false;Object.assign(P[0],person({seed:2,x:1.5,z:-3.2,dir:PI*.6}));Object.assign(P[1],person({seed:9,x:-.6,z:-3.6,dir:PI*.4}));sp[0].visible=sp[1].visible=ev=='farmers';
    if(ev=='calm'||ev=='fire')P[1].hide=true;if(ev=='ditch'){P[0].x=7;P[0].z=-3;P[1].hide=true}if(ev=='wall'){P[0].x=-13;P[0].z=2.6;P[0].dir=-.6;P[0].arm=ease(4,5,e)*2;P[1].hide=true}
    if(ev=='farmers')for(const i of[0,1]){const p=P[i],side=i?1:-1,q=path(s+(i?-.8:1)),k=ease(2.5,5,e);p.x=q.x*k+(1-k)*(i?-6:-5);p.z=side*(3.8*(1-k)+1.05*k);p.dir=-side*PI/2;p.go=e<14?1:0;p.ph=s*4.4+i*2;const chop=Math.abs(Math.sin(t*4+i*1.7));p.arm=.6+1.6*chop;hold(sp[i],p,.5+1.4*(1-chop),.25,.95);sp[i].visible=true}
    for(const[i,f]of fires.entries())f.burn(t+i,ev=='fire'?ease(1+i*.5,3+i*.5,e)*(1-ease(16,19,e)):0,.9,.9);C.draw(t)}};return api}
// ---- the Mere at low tide
function mere(){const g=new T.Group,R=rng('mere'),mud=ground('#6d5a46','#4b3f33',90,180,(x,z)=>(noise(x*.45,3,z*.45)-.5)*.22+(noise(x*2,7,z*2)-.5)*.05);mud.material.roughness=.45;g.add(mud);
  const wet=new T.MeshStandardMaterial({color:'#3c545a',roughness:.05,metalness:.35,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false});const pool=new T.Mesh(new T.PlaneGeometry(90,90).rotateX(-PI/2),wet);pool.position.y=-.035;g.add(pool);
  const b=new Bake,st=[[0,0],[3.4,0],[6.8,0],[0,-3.4],[3.4,-3.4],[6.8,-3.4]];for(const[x,z]of st){b.add(cyl(.17,.22,12,10),'#6a533c',x,6,z);b.add(cyl(.23,.24,1.3,10),'#4d4a38',x,.55,z);for(let i=0;i<14;i++){const a=R()*6.28;b.box('#b79c73',x+Math.cos(a)*.222,.15+R()*.5,z+Math.sin(a)*.222,.015,.14+R()*.1,.015,Q(Z1,(R()-.5)*.7),.02)}}
  b.box('#6e5237',3.4,12.1,-1.7,8.2,.22,4.8);b.box('#9a7b55',3.4,13.3,-1.7,6,2.2,3.6);thatch(b,6,3.6,14.4,.7,{cx:3.4,cz:-1.7,rows:4});g.add(cast(new T.Mesh(b.geo(),solid())));
  g.add(tufts(1400,R,r=>{const x=(r()-.5)*40,z=(r()-.5)*40;return noise(x*.25,9,z*.25)>.58&&Math.hypot(x,z)>5?[x,-.05,z]:null},['#7b8b4c','#8fa058','#6a7b45'],.9));return{g,pool}}
function mereRaspel(){const F=mere(),g=F.g,r=raspel(),P=person({seed:4}),C=new Crowd(g,[P]),stick=pole(2.4),un=unzavel();g.add(r,stick,un);
  const dive=curve([V(-9,8,5),V(-4,3.4,2.6),V(-1.4,1.15,1.1),V(.3,2.2,1.6),V(3,4.6,3.4),V(9,8,6)]);
  // calm: it goes round the foot of a stilt, stops and scrapes
  const R0=.72,calm=t=>{const e=t%9,k=Math.floor(t/9),a=1.2+(k+ease(0,3,e))*1.3,go=e<3?1:0,scr=ease(3,3.6,e)*(1-ease(8.4,9,e)),face=ease(2.7,3.6,e)*(1-ease(8.6,9,e));r.position.set(Math.cos(a)*(R0-.1*face),0,Math.sin(a)*(R0-.1*face));const tang=-a-PI/2,inward=-a+PI;r.rotation.set(0,tang+(inward-tang)*face,0);r.pose(t,go,scr,0)};
  return{g,span:14,lift:0,where:()=>r.position.clone(),step(t,ev){const e=t%14;this.lift=0;un.position.y=-60;stick.visible=false;F.pool.position.y=-.035;Object.assign(P,person({seed:4,x:-2.2,z:1.6,dir:-.6}));calm(t);
    if(ev=='person'){r.position.set(0,0,R0-.1);r.rotation.set(0,PI/2,0);r.pose(t,0,1,0);if(e<7)walk(P,[-4,1],[-.62,.66],1,4.5,e);else walk(P,[-.62,.66],[-3,3.2],7,10,e);if(e>4.5&&e<7){P.arm=1.1;P.dir=0;P.crouch=.3}}
    if(ev=='hunter'){r.position.set(0,0,R0-.1);r.rotation.set(0,PI/2,0);r.pose(t,0,1,0);stick.visible=true;walk(P,[-4.5,2.4],[-1.3,1.1],.5,3.5,e);const swing=e>3.5&&e<9?Math.sin(e*7):0;P.dir=Math.atan2(2,-3)*(1-ease(5,7,e));P.arm=1.8+.5*swing;hold(stick,P,.5+.45*swing,.3,.9);const d=(e-2)/7;if(d>0&&d<1){const p=dive.getPointAt(d),q=dive.getPointAt(Math.min(1,d+.02));const[f,k]=beat(t*.75,1.2);fly(un,p,q,f,0,1,k)}}
    if(ev=='tide'){const h=1.7*ease(1,8,e)*(1-ease(11,13.8,e));F.pool.position.y=-.035+h;this.lift=h*.8;const swim=ease(.45,.75,h);if(swim>0){const a=t*.5,y=(h-.32)*swim;r.position.set(Math.cos(a)*1.25,y,Math.sin(a)*1.25);r.rotation.set(0,-a-PI/2,0);r.pose(t,0,0,swim)}P.x=-2.2-2*ease(1,3,e);if(h>.3)P.hide=true}
    C.draw(t)}}}
function mereZanzel(){const F=mere(),g=F.g,z=zanzel(2200),P=person({seed:6}),C=new Crowd(g,[P]),fx=fire(g,true),pot=new Bake;pot.add(cyl(.17,.12,.24,10),'#8a4a34',0,.12,0);const jar=cast(new T.Mesh(pot.geo(),solid()));g.add(z,jar);
  const at=V(1.3,.55,1.7);
  return{g,span:14,step(t,ev){const e=t%14;Object.assign(P,person({seed:6,x:-1.2,z:2.6,dir:-.4}));jar.visible=false;fx.burn(t,0);let hole=null,hr=0;
    if(ev=='person'){walk(P,[-2.8,1.6],[5.4,1.9],1,11,e);hole=V(P.x,0,P.z);hr=.95}
    if(ev=='smoke'){const k=ease(2,4,e)*(1-ease(11,13,e));walk(P,[-3,3],[.2,2.3],.3,2,e);P.crouch=.5*(1-ease(3,4,e))*ease(2,2.5,e);jar.visible=true;jar.position.set(.7,0,2);fx.position.set(.7,.25,2);fx.burn(t,k,.3,1);hole=V(.7,0,2);hr=2*ease(3,6,e)*(1-ease(11,13.5,e))}
    z.fly(t,at,hole,hr);C.draw(t)}}}
function merePendavel(){const F=mere(),g=F.g,z=zanzel(900),P=person({seed:11}),C=new Crowd(g,[P]),un=unzavel();g.add(z,un);
  // a road of planks between two houses, low enough to see below it
  const b=new Bake;for(let i=0;i<22;i++)b.box(i%2?'#8a6a48':'#7c5e40',-1.6+i*.26,2.42,.75,.24,.07,.9);for(const d of[.42,1.08])b.box('#5d4432',1.1,2.31,d,5.9,.13,.1);for(const x of[-1.5,3.9])b.add(cyl(.11,.13,2.5,8),'#6a533c',x,1.2,.75);g.add(cast(new T.Mesh(b.geo(),solid())));
  const at=[-.3,.35,.95,1.8,2.7].map((x,i)=>V(x,2.245,i%2?1.08:.42)),L=at.map((p,i)=>{const s=pendavel();s.k=i;g.add(s);return s});
  const rest=(s,i,t)=>{hang(s,at[i]);s.rotation.y=i*1.3;s.rotation.x=.05*Math.sin(t*1.3+i*2)};
  // one round: it drops, flies through the cloud and hooks on again
  const round=i=>curve([at[i],at[i].clone().add(V(.1,-.5,.3)),V(1.2,1.2,-.6),V(1.9,1.0,-1.3),V(1,1.5,-.9),at[i].clone().add(V(-.2,-.45,.35)),at[i]]),R=L.map((_,i)=>round(i));
  const run=(s,c,d,t)=>{const p=c.getPointAt(clamp(d)),q=c.getPointAt(clamp(d+.02));if(d>.975)q.copy(p).add(V(1,0,0));const[f,k]=beat(t*2,.9);fly(s,p,q,f,0,ease(0,.1,d)*(1-ease(.9,1,d)),k)};
  const hand=V(.6,1.95,.75),dive=curve([V(-9,7,6),V(-3.5,3,3.2),V(-.9,1.9,1.7),at[1].clone().add(V(.1,-.25,.25)),V(2,1.6,1.9),V(4.5,3.2,3),V(10,7,5)]);
  return{g,span:14,where:()=>L[1].position.clone(),step(t,ev){const e=t%12;un.position.y=-60;Object.assign(P,person({seed:11,x:-1.6,z:2.2,dir:-.7}));L.forEach((s,i)=>{s.visible=true;rest(s,i,t)});
    if(ev=='calm')for(const i of[1,3]){const q=(t+i*3.3)%11;if(q<5)run(L[i],R[i],q/5,t)}
    if(ev=='person'){walk(P,[-3,1.6],[.45,.9],1,4.5,e);if(e>4.5){P.arm=2.4*ease(4.5,5.6,e)*(1-ease(7,8,e));P.dir=0}if(e>8)walk(P,[.45,.9],[-3,1.8],8,11,e);const d=(e-5.2)/4;if(d>0&&d<1)run(L[1],R[1],d,t);if(e>5&&e<10){const d2=(e-5.6)/4;if(d2>0&&d2<1)run(L[2],R[2],d2,t)}}
    if(ev=='hunter'){const d=(e-2)/6;if(d>0&&d<1){const p=dive.getPointAt(d),q=dive.getPointAt(Math.min(1,d+.02));const[f,k]=beat(t*.75,1.2);fly(un,p,q,f,0,1,k);if(d>.47){L[1].position.copy(p).add(V(0,-.3,0))}}else if(d>=1)L[1].visible=false}
    z.fly(t,V(1.4,.7,-1.1),null,0);C.draw(t)}}}
// ---- the Unzavel at home: it hangs on a stilt, catches in the pools and hangs its prey up
function prey(){const g=new T.Group,M=std({roughness:.5},{f:[40,40,40],a:.003,dark:.4}),b=new Bake;b.add(new T.SphereGeometry(1,20,12),'#59707a',0,0,0,undefined,.19,.07,.05);b.add(new T.ConeGeometry(.075,.12,3),'#46606c',-.22,0,0,Q(Z1,-PI/2),1,1,.25);for(const s of[-1,1])b.add(cyl(.008,.016,.14,5),'#46606c',.02,-.08,.035*s,Q(Z1,.4));g.add(cast(new T.Mesh(b.geo(),solid({roughness:.5}))));return g}
function mereUnzavel(){const F=mere(),g=F.g,un=unzavel(),P=person({seed:13}),C=new Crowd(g,[P]),stick=pole(2.6),fish=prey(),old=prey();g.add(un,stick,fish,old);
  const H=3.4,at=V(-.75,H,0),low=V(-.42,1.3,.12),peg=new Bake;peg.add(cyl(.05,.075,.75,7),'#5d4630',-.45,H-.04,0,Q(Z1,PI/2));peg.add(cyl(.03,.045,.34,6),'#5d4630',-.3,1.3,.12,Q(Z1,PI/2));g.add(cast(new T.Mesh(peg.geo(),solid())));
  const home=V(at.x+un.hookAt.y,at.y-un.hookAt.x,at.z),pool=V(-3.2,.12,2.4),q0=new T.Quaternion().setFromEuler(new T.Euler(0,0,PI/2)),q1=new T.Quaternion;
  const perch=t=>{un.position.copy(home);un.quaternion.copy(q0);un.leg.rotation.z=0;un.head.rotation.z=-1.25;un.fold(.22+.05*Math.sin(t*.9),0,0,1)};
  // flight from the peg and back: k is 0 on the peg and 1 in full flight
  const soar=(c,d,t)=>{const p=c.getPointAt(clamp(d)),n=c.getPointAt(clamp(d+.02));if(d>.98)n.copy(p).add(V(1,0,0));const k=ease(0,.14,d)*(1-ease(.86,1,d)),[f,u]=beat(t*.7,1.1);fly(un,p,n,f,0,1,u*k);q1.copy(un.quaternion);un.quaternion.copy(q0).slerp(q1,k);un.leg.rotation.z=PI*.93*k;un.head.rotation.z=-1.25*(1-k);un.fold(.22*(1-k),f*k,u*k,1-k)};
  const out=curve([home,V(-2.4,2.4,.9),V(-3.3,1.5,2.0),pool.clone().add(V(0,.75,0))]),back=curve([pool.clone().add(V(0,.75,0)),V(-2.4,1.9,3.4),V(.2,2.9,2.6),V(-1.5,3.1,.8),home]),
    round=curve([home,V(-3,2.8,-1.5),V(-5,4,1),V(-2,4.6,4.5),V(2,4.2,3),V(1,3.6,-2.5),V(-2.5,3.2,-2),home]);
  return{g,span:14,lift:0,where:()=>un.position.clone(),step(t,ev){const e=t%16;this.lift=0;F.pool.position.y=-.035;stick.visible=false;Object.assign(P,person({seed:13,x:-2.6,z:-1.6,dir:.5}));perch(t);old.position.copy(low);old.rotation.set(0,0,PI/2);fish.visible=ev=='calm';
    if(ev=='calm'){old.visible=false;fish.position.copy(pool).add(V(Math.sin(t)*.25,-.05,Math.cos(t)*.25));fish.rotation.set(0,t+PI,0);
      if(e>3&&e<6)soar(out,(e-3)/3*.86,t);if(e>=6&&e<11){const d=(e-6)/5;soar(back,.14+.86*d,t);if(d<.62){fish.position.copy(un.position).add(V(0,-.3,0))}else{fish.position.copy(low);fish.rotation.set(0,0,PI/2)}}if(e>=11){fish.position.copy(low);fish.rotation.set(0,0,PI/2)}}
    else old.visible=true;
    if(ev=='person'){stick.visible=true;walk(P,[-5,-2.4],[-1.9,-.7],1,4.5,e);if(e>10)walk(P,[-1.9,-.7],[-5,-2.4],10,13,e);const swing=e>4.5&&e<8?Math.sin(e*7):0;if(e>=4.5&&e<=10){P.dir=.45;P.arm=2+.5*swing}hold(stick,P,.3+.4*swing,.3,1.1);if(e>5&&e<14)soar(round,(e-5)/9,t)}
    if(ev=='tide'){const h=1.62*ease(1,7,e)*(1-ease(12,15.5,e));F.pool.position.y=-.035+h;this.lift=h*.25;P.hide=h>.3;if(P.hide)P.x=-30}
    C.draw(t)}}}
// ---- what you can choose
const W='Wiki: ',I='Idea: ';
export const ANIMALS={
 ladrin:{name:'Ladrin',where:'A grain shed near Valmor',L:day,make:farmLadrin,cams:[['The shed',{t:[0,1.75,.2],d:4.6,yaw:.4,pit:.22}],['Its body',{follow:'first',d:.9,yaw:.6,pit:.1}],['Far away',{t:[1,1.6,0],d:19,yaw:.2,pit:.3}]],
  ev:{calm:['Alone',W+'it hides grain and forgets it, so grain grows on the roof. '+I+'it rows in from the field, slowly, three at a time.'],person:['A person comes',I+'it rows up, out of reach, waits, and comes back.'],hunter:['A hunter comes',W+'the Lampavel eats it. '+I+'the others lie flat in the straw and do not move.'],fire:['Fire',I+'all of them rise and row to the next roof.']}},
 lampavel:{name:'Lampavel',where:'A barn with a lamp, in the evening',L:eve,make:farmLampavel,cams:[['The barn',{t:[5.6,2.3,.1],d:6.4,yaw:.35,pit:-.04}],['Its head',{follow:'lampavel',d:2.3,yaw:.7,pit:.04}],['From the field',{t:[4,2.6,0],d:16,yaw:.3,pit:.14}]],
  ev:{calm:['Alone',W+'it hangs below the high roof, starts from there and flies at the flies around the lamp.'],person:['A person with a pole',W+'farmers destroy its nests. '+I+'it drops, takes one long glide and comes back when the person is gone.'],lamp:['It breaks the lamp',W+'it breaks lamps by accident, and the danger is a fire. '+I+'it flies away and does not come back that evening.']}},
 aratol:{name:'Aratol',where:'An empty field after the harvest',L:day,make:farmAratol,cams:[['The ridge',{follow:'back',d:11,yaw:.5,pit:.36}],['Near',{follow:'back',d:5.5,yaw:-.25,pit:.2}],['From high up',{t:[0,0,1],d:30,yaw:.2,pit:.75}]],
  ev:{calm:['Alone',W+'a low ridge that moves. '+I+'at times it comes out of the soil, moves on top of it for some seconds and goes down again.'],farmers:['Farmers attack it',W+'no spade goes through its plates. '+I+'it does not stop and does not turn.'],wall:['A wall in its way',W+'it breaks walls.'],ditch:['A wet ditch',W+'a wet ditch stops the ground swimmers. '+I+'it turns in a wide curve.'],fire:['Fire',I+'it goes deeper, and the ridge almost disappears until the fire is out.']}},
 raspel:{name:'Raspel',where:'Below a house at the Mere, low tide',L:day,make:mereRaspel,cams:[['The stilt',{t:[0,.55,.3],d:4.6,yaw:.5,pit:.2}],['Its body',{follow:'raspel',out:1,d:2.1,yaw:.5,pit:.18}],['The house above',{t:[3,5,-1.5],d:30,yaw:.45,pit:.12}]],
  ev:{calm:['Alone',W+'it scrapes the borers from the stilts and leaves scratches.'],person:['A person comes',W+'nobody can move it. '+I+'it does not stop, also when a hand is on it.'],hunter:['An Unzavel comes',W+'people chase the Unzavel away with poles, so it does not take the Raspel.'],tide:['The tide comes',W+'in deep water the fins open and it swims. '+I+'it swims around its stilt and goes down again with the water.']}},
 unzavel:{name:'Unzavel',where:'A stilt at the Mere, low tide',L:day,make:mereUnzavel,cams:[['The stilt',{t:[-.9,2.2,.3],d:7,yaw:-.62,pit:.08}],['Its body',{follow:'un',d:4,yaw:-.55,pit:.05}],['Far away',{t:[0,2.4,0],d:19,yaw:-.9,pit:.14}]],
  ev:{calm:['Alone',W+'it hangs its prey on a stilt, to keep it for later. '+I+'it catches in a pool, hangs the prey up and hangs itself above it.'],person:['A person with a pole',W+'people chase it away from the towns with poles. '+I+'it flies a wide round and comes back.'],tide:['The tide comes',W+'the tide drowns the prey that it hung up. That is an accident, but people think that it is cruel.']}},
 pendavel:{name:'Pendavel',where:'Below a road of planks at the Mere',L:day,make:merePendavel,cams:[['The road',{t:[1,1.75,.9],d:5,yaw:.35,pit:.04}],['One of them',{follow:'pen',d:.75,yaw:.5,pit:-.1}],['Far away',{t:[2,2,0],d:20,yaw:.4,pit:.14}]],
  ev:{calm:['Alone',W+'it hangs below houses and roads like a folded leaf, and it eats Zanzel. '+I+'at times one drops, flies through the cloud and hooks on again.'],person:['A person comes',I+'it does not move until a hand is near. Then it drops and glides back when the hand is gone.'],hunter:['An Unzavel comes',W+'the Unzavel eats it. '+I+'the others hold still, like leaves.']}},
 zanzel:{name:'Zanzel',where:'Mud at the Mere, low tide',L:day,make:mereZanzel,cams:[['The cloud',{t:[1,.8,1.6],d:5,yaw:.3,pit:.16}],['Inside it',{t:[1.3,.95,1.7],d:1.1,yaw:.5,pit:.1}],['Far away',{t:[1,1,0],d:22,yaw:.4,pit:.2}]],
  ev:{calm:['Alone',W+'very many, with a loud sound. '+I+'no model for one fly. The page draws a cloud, with each fly 3 times too large.'],person:['A person walks through',I+'the cloud opens and closes behind the person.'],smoke:['Smoke',I+'people put a smoke pot down, and the cloud moves away.']}}};
