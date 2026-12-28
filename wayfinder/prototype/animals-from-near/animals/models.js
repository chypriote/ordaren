// PROTOTYPE. Five animals from Nico's pictures, made with code. Each one looks to +x. Metres.
import*as T from'../lib/three.min.js';import{std}from'../lib/skin.js';import{V,noise}from'../lib/sdf.js';import{rng,smooth,clamp}from'../lib/small.js';
const PI=Math.PI,cc=h=>new T.Color(h),C=new T.Color;
const shade=m=>{m.castShadow=m.receiveShadow=true;return m};
// vertex colours and the rest position that the skin noise needs
function paint(G,col){G.computeVertexNormals();const p=G.attributes.position,n=G.attributes.normal,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){col(C,p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i));c.set([C.r,C.g,C.b],i*3)}G.setAttribute('color',new T.BufferAttribute(c,3));G.setAttribute('rest',p.clone());return G}
// a soft body: a ball of radius 1, scaled, then pushed by f
export function blob(rx,ry,rz,col,f,n=40){const G=new T.SphereGeometry(1,n,Math.round(n*.7)),p=G.attributes.position,v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.set(v.x*rx,v.y*ry,v.z*rz);f?.(v);p.setXYZ(i,v.x,v.y,v.z)}return paint(G,col)}
// a limb along a curve, with a radius that changes
export function limb(pts,rad,col,n=16,k=9){const c=new T.CatmullRomCurve3(pts.map(p=>V(...p))),F=c.computeFrenetFrames(n,false),P=[],I=[];for(let i=0;i<=n;i++){const q=c.getPointAt(i/n),r=rad(i/n);for(let j=0;j<=k;j++){const a=j/k*2*PI,d=F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i],Math.sin(a));P.push(q.x+d.x*r,q.y+d.y*r,q.z+d.z*r);if(i<n&&j<k){const s=i*(k+1)+j,t=s+k+1;I.push(s,s+1,t,t,s+1,t+1)}}}const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setIndex(I);return paint(G,col)}
const plain=h=>c=>c.set(h);
const eye=(r,x,y,z,h='#14100c')=>{const e=new T.Mesh(new T.SphereGeometry(r,12,9),new T.MeshStandardMaterial({color:h,roughness:.12}));e.position.set(x,y,z);return e};

// ---- Ladrin: 1 hand. A round rower with a red throat and four paddles.
let LM;export function ladrin(){LM??={s:std({roughness:.85},{f:[90,90,90],a:.0016,dark:.4}),g:new T.MeshStandardMaterial({color:'#e8b94b',roughness:.6})};
  const g=new T.Group,green=cc('#6f8073'),dark=cc('#4f5f57'),belly=cc('#93a092'),red=cc('#cf2b1c');
  g.add(shade(new T.Mesh(blob(.068,.06,.058,(c,x,y,z,nx,ny)=>{c.copy(green).lerp(dark,noise(x*70,y*70,z*70)).lerp(belly,smooth(0,-.9,ny)*.7)}),LM.s)));
  const h=shade(new T.Mesh(blob(.034,.032,.031,c=>c.copy(green).lerp(dark,.15)),LM.s));h.position.set(.058,.022,0);g.add(h);
  const th=shade(new T.Mesh(blob(.028,.028,.036,c=>c.copy(red)),std({roughness:.55},{f:[120,120,120],a:.001,dark:.25})));th.position.set(.062,-.012,0);g.add(th);
  for(const s of[-1,1])g.add(eye(.0055,.072,.035,.024*s));
  const R=rng('grain');for(let i=0;i<9;i++){const m=new T.Mesh(new T.SphereGeometry(.006,8,6),LM.g);m.scale.set(2,.9,.9);m.position.set(.096+R()*.008,.008+(R()-.5)*.018,(R()-.5)*.028);m.rotation.set(R(),(R()-.5)*1.4,(R()-.5));g.add(m)}
  g.paddles=[];for(const[x,y]of[[.02,.005],[-.035,-.012]])for(const s of[-1,1]){const p=new T.Group;p.position.set(x,y,.045*s);p.add(shade(new T.Mesh(limb([[0,0,0],[x*.3,.002,.035*s],[x*.7,0,.066*s]],t=>.011-.006*t,plain('#64756b')),LM.s)));
    const b=shade(new T.Mesh(blob(.02,.0045,.032,plain('#788a80')),LM.s));b.position.set(x*.9,0,.09*s);b.rotation.y=x*s*6;p.add(b);p.side=s;p.front=x>0;g.add(p);g.paddles.push(p)}
  g.row=(t,v=1,up=0)=>{for(const p of g.paddles){const a=t*7*v+(p.front?0:PI/2);p.rotation.x=-p.side*(.45*Math.sin(a)*v+.4*up);p.rotation.y=.35*Math.cos(a)*v*p.side}};
  return g}

// ---- the sails. Lampavel: 1 person wide, grey, large ears. Unzavel: 1.5 persons wide, black, a very long hook.
export function sail(o={}){const{span=1.7,body='#8d8b86',dk='#5f5d5a',skin='#a9a69e',ears=1.4,hook=1,veins,stalk=0,notch=.07,rib,eyes='#2a1b0c',pale=.25}=o,k=span/1.7,g=new T.Group,all=new T.Group;all.scale.setScalar(k);g.add(all);
  const M=std({roughness:.92},{f:[26,26,26],a:.004,dark:.4}),MS=std({roughness:.8,side:T.DoubleSide},{f:[14,14,14],a:.002,dark:.2}),a=cc(body),b=cc(dk),light=cc(body).lerp(cc('#ffffff'),pale);
  all.add(shade(new T.Mesh(blob(.3,.12,.105,(c,x,y,z,nx,ny)=>{c.copy(a).lerp(b,noise(x*22,y*22,z*22)*.8).lerp(light,smooth(.1,-.9,ny)*.6)},v=>{v.y*=1-.25*smooth(0,-.3,v.x)}),M)));
  const head=new T.Group;head.position.set(.3,.035,0);all.add(head);
  head.add(shade(new T.Mesh(blob(.11,.09,.09,c=>c.copy(a),v=>{if(v.x>0){const q=v.x/.11;v.y*=1-.45*q*q;v.z*=1-.45*q*q;v.y-=.02*q*q}}),M)));
  const nose=shade(new T.Mesh(blob(.022,.018,.022,plain(dk)),M));nose.position.set(.11,-.02,0);head.add(nose);
  for(const s of[-1,1]){if(!ears){head.add(eye(.016,.05,.04,.064*s,eyes));continue}const e=new T.Group;e.position.set(-.02,.05,.055*s);e.rotation.set(s*.45,0,.35);const h=.22*ears;
    e.add(shade(new T.Mesh(blob(.016,h/2,.05*ears,(c,x,y,z)=>c.copy(x>.004?cc('#b39089'):a),v=>{const q=v.y/(h/2);v.z*=1-.55*Math.max(0,q)**2;v.x+=.012*q*q;v.y+=h/2},24),M)));head.add(e);head.add(eye(.02,.065,.022,.062*s,eyes))}
  // arms and sail: each frame the skin is morphed between open and closed
  const NU=16,NV=10,wings=[-1,1].map(s=>{const P=new Float32Array((NU+1)*(NV+1)*3),I=[],col=[],ba=cc(skin),bd=cc(dk);for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){C.copy(ba).lerp(bd,.6*noise(i*.7,j*.7,s*3)+(j==NV||i==NU?.4:0));if(veins&&(i%4==2||(i+j)%7==0))C.lerp(cc(veins),.7);col.push(C.r,C.g,C.b);if(i<NU&&j<NV){const q=j*(NU+1)+i,w=q+NU+1;I.push(q,w,q+1,q+1,w,w+1)}}const G=new T.BufferGeometry;G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('color',new T.Float32BufferAttribute(col,3));G.setIndex(I);const m=shade(new T.Mesh(G,MS));m.frustumCulled=false;all.add(m);
      const arm=[0,1].map(i=>{const q=shade(new T.Mesh(new T.CylinderGeometry(i?.012:.022,i?.022:.034,1,8).translate(0,.5,0),new T.MeshStandardMaterial({color:body,roughness:.9})));all.add(q);return q});const ribs=rib?[1,2].map(()=>{const q=shade(new T.Mesh(new T.CylinderGeometry(.004,.012,1,6).translate(0,.5,0),new T.MeshStandardMaterial({color:rib,roughness:.6})));all.add(q);return q}):[];return{s,G,P,arm,ribs}});
  const bone=(m,p,q)=>{const d=q.clone().sub(p),L=d.length();m.position.copy(p);m.quaternion.setFromUnitVectors(V(0,1,0),d.divideScalar(L||1));m.scale.set(1,L,1)};
  // the one back leg: a hook
  if(!stalk){const hk=shade(new T.Mesh(limb([[-.24,-.02,0],[-.4,-.05,0],[-.4-.1*hook,-.02,0],[-.44-.16*hook,.06*hook,0],[-.4-.14*hook,.13*hook,0],[-.34-.13*hook,.1*hook,0]],t=>.04*(1-t)+.007,(c,x)=>c.copy(x<-.42?cc('#3a3430'):a),28),M));all.add(hk);
    g.hookAt=V((-.4-.1*hook)*k,.11*hook*k,0)}
  else{// from Nico's picture: a long thin leg rises from the upper back, and the body ends in a point
    const leg=new T.Group;leg.position.set(.1,.075,0);leg.rotation.z=PI*.93;all.add(leg);const L=stalk;
    leg.add(shade(new T.Mesh(limb([[-.03,-.02,0],[L*.22,.012,0],[L*.6,.004,0],[L,0,0],[L+.075,.03,0],[L+.085,.095,0],[L+.04,.125,0],[L-.025,.1,0]],t=>t<.5?.052-.072*t:.016-.024*(t-.5),plain(body),48),M)));
    all.add(shade(new T.Mesh(limb([[-.22,0,0],[-.34,-.012,0],[-.44,-.015,0],[-.49,.012,0],[-.465,.045,0]],t=>.06*(1-t)**1.6+.004,plain(body),24),M)));
    g.leg=leg;g.hookAt=V((.1+L+.04)*k,(.075+.06)*k,0)}
  const shp=[.0,.0];g.fold=(shut,flap=0,tuck=0,raise=0)=>{for(const w of wings){const{s,P}=w,open=(u,v)=>{const sh=V(.16,.04,.07*s),el=V(.24+.09*tuck+.1*raise,.1+flap*.5,(.42-.08*tuck)*s),tip=V(.06-.26*tuck+.4*raise,.06+flap-.09*tuck,(.85-.34*tuck)*s),f=u<.5?sh.clone().lerp(el,u*2):el.clone().lerp(tip,u*2-1),back=V(-.3+.3*u*u-notch*Math.abs(Math.sin(u*PI*3))**(rib?.6:2)+.4*raise*u*u*u,-.03+flap*u*u,(.05+.78*u*(1-.34*tuck))*s);return f.lerp(back,v).setY(f.y+(back.y-f.y)*v+.05*Math.sin(v*PI)*(1-u*.5))},
        closed=(u,v)=>{const an=(u*1.12-.12)*PI,r=.135+.012*Math.sin(u*19+v*3)+.035*v*(1-v);return V(.2-.46*v,Math.cos(an)*r*(1-.3*v),Math.sin(an)*r*s*(1-.25*v))};
      const at=(u,v)=>open(u,v).lerp(closed(u,v),shut);for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const p=at(i/NU,j/NV),n=(j*(NU+1)+i)*3;P[n]=p.x;P[n+1]=p.y;P[n+2]=p.z}
      w.G.attributes.position.needsUpdate=true;w.G.computeVertexNormals();if(!w.G.attributes.rest)w.G.setAttribute('rest',new T.Float32BufferAttribute(P.slice(),3));
      const sh=V(.14,.02,.06*s),el=at(.5,0),tip=at(1,0);bone(w.arm[0],sh,el);bone(w.arm[1],el,tip);w.ribs.forEach((q,i)=>bone(q,el,at((i+1)/3,1)))}};
  g.fold(0);g.head=head;return g}

// the Pendavel is the same sail, 1 hand wide, with a skin like a leaf
export const pendavel=()=>sail({span:.19,body:'#8b7a52',dk:'#5d5038',skin:'#77906a',veins:'#b9b47c',ears:.55,hook:1.2});
// the Unzavel: black, 1.5 persons wide, with a very long hook
export const unzavel=()=>sail({span:2.55,body:'#1d1c22',dk:'#0b0b0e',skin:'#25232c',ears:0,stalk:.6,notch:.17,rib:'#45414f',eyes:'#f0dc96',pale:.05});
// ---- Aratol: 3 persons long. Broad, dull plates and a fringe that rows the soil.
export function aratol(){const g=new T.Group,M=std({roughness:.8},{f:[7,7,7],a:.02,dark:.55}),FR=std({roughness:1},{f:[30,8,30],a:.004,dark:.5}),N=11,L=5.1;g.plates=[];
  const cols=['#77725c','#666c68','#80704f'],edge=cc('#b4a57e'),w=u=>.6*Math.sin(PI*(.06+u*.9))**.65,h=u=>.52*Math.sin(PI*(.05+u*.9))**.8;
  for(let i=0;i<N;i++){const u=(i+.5)/N,len=L/N*1.4,p=new T.Group,base=cc(cols[i%3]),NA=28,NB=8,P=[],I=[];
    // one plate: a broad band over the back. Its rear edge stands a little proud of the next plate.
    for(let j=0;j<=NB;j++){const f=j/NB,q=clamp((i*L/N+len*f)/L,0,1),lift=1+.13*(1-f)**2;for(let k=0;k<=NA;k++){const a=(-.08+1.16*k/NA)*PI;P.push(-len/2+len*f,Math.sin(a)*h(q)*lift,Math.cos(a)*w(q)*lift);if(j<NB&&k<NA){const n=j*(NA+1)+k,m=n+NA+1;I.push(n,m,n+1,n+1,m,m+1)}}}
    const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setIndex(I);p.add(shade(new T.Mesh(paint(G,(c,x,y,z)=>{const f=(x+len/2)/len;c.copy(base).lerp(cc('#474432'),noise(x*5+i*7,y*5,z*5)*.8).lerp(edge,smooth(.2,0,f))}),M)));
    if(i>0&&i<N-1)for(const s of[-1,1])for(let j=0;j<9;j++){const x=-L/N/2+j*L/N/9;p.add(shade(new T.Mesh(limb([[x,-.05,w(u)*.93*s],[x-.07,-.13,w(u)*1.08*s],[x-.22,-.15,w(u)*1.14*s]],t=>.022*(1-t)+.004,plain('#8f7d55'),6,5),FR)))}
    if(i==0||i==N-1){const f=i?1:-1,q=i?1:0,cap=shade(new T.Mesh(blob(i?.24:.34,h(q)*.98,w(q)*.98,(c,x,y,z)=>c.copy(base).lerp(cc('#474432'),noise(x*9,y*9,z*9)*.8),v=>{if(v.y<0)v.y*=.25}),M));cap.position.x=f*(len/2-.03);p.add(cap)}
    p.position.x=-L/2+u*L;p.u=u;g.plates.push(p);g.add(p)}
  g.wave=t=>{for(const p of g.plates)p.position.y=.045*Math.sin(t*2.6+p.u*9)};return g}

// a fin: bony rays with thin skin between them. The edge of the skin dips between two rays.
const FIN={skin:['#8a4a30','#e0753f'],ray:'#6f2f1e',r:.0065},CREST={skin:['#4d6270','#b8794c'],ray:'#c9a064',r:.008};
function fan(rays,o){const g=new T.Group,P=[],c=[],I=[],A=cc(o.skin[0]),B=cc(o.skin[1]),M=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.55});const put=(p,col)=>{P.push(p.x,p.y,p.z);c.push(col.r,col.g,col.b);return P.length/3-1},K=8;
  for(let i=0;i+1<rays.length;i++){const[a,b]=rays[i].map(p=>V(...p)),[d,e]=rays[i+1].map(p=>V(...p)),row=[];for(let j=0;j<=K;j++){const u=j/K,base=a.clone().lerp(d,u),tip=b.clone().lerp(e,u),dip=Math.sin(u*PI)*.3;tip.lerp(base,dip);const mid=base.clone().lerp(tip,.55);mid.z+=.006*Math.sin(u*PI)*(i%2?1:-1);const stripe=1-.3*Math.sin(u*PI*3)**2;row.push([put(base,A),put(mid,C.copy(A).lerp(B,.55).multiplyScalar(stripe)),put(tip,C.copy(B).multiplyScalar(stripe))])}
    for(let j=0;j<K;j++)for(let k=0;k<2;k++){const p=row[j][k],q=row[j+1][k],r=row[j][k+1],s=row[j+1][k+1];I.push(p,r,q,q,r,s)}}
  const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('color',new T.Float32BufferAttribute(c,3));G.setIndex(I);G.computeVertexNormals();g.add(shade(new T.Mesh(G,M)));
  for(const[a,b]of rays){const m=V(...a).lerp(V(...b),.5);m.y+=.004;g.add(shade(new T.Mesh(limb([a,m.toArray(),b],t=>o.r*(1-t)+.0008,plain(o.ray),8,5),M)))}return g}
// ---- Raspel: knee high. Five short legs with claws, orange fins, and a mouth like a scraper.
export function raspel(){const g=new T.Group,M=std({roughness:.75},{f:[30,30,30],a:.007,dark:.5}),blue=cc('#5d7686'),dk=cc('#3d5262'),pale=cc('#b7ae8c'),or=cc('#c8643a');
  const body=new T.Group;body.position.y=.29;g.add(body);
  body.add(shade(new T.Mesh(blob(.43,.19,.22,(c,x,y,z,nx,ny)=>{c.copy(blue).lerp(dk,smooth(.45,.75,noise(x*16,y*16,z*16))).lerp(pale,smooth(-.2,-.85,ny))},v=>{const q=v.x/.43;if(q>0){v.y*=1-.38*q*q;v.z*=1+.12*Math.sin(q*PI)}else{v.y*=1-.55*q*q;v.z*=1-.6*q*q;v.y-=.05*q*q}v.y+=.045*Math.exp(-(q*q)*5)},56),M)));
  body.add(shade(new T.Mesh(limb([[.3,-.02,.17],[.45,-.04,.09],[.47,-.045,0],[.45,-.04,-.09],[.3,-.02,-.17]],()=>.019,plain('#a58f6a'),24),M)));
  body.add(shade(new T.Mesh(limb([[.31,-.005,.175],[.458,-.018,.092],[.478,-.02,0],[.458,-.018,-.092],[.31,-.005,-.175]],()=>.006,plain('#1c2226'),24),M)));
  for(const s of[-1,1]){const b=shade(new T.Mesh(blob(.035,.03,.035,plain('#4d6473')),M));b.position.set(.28,.115,.085*s);body.add(b);body.add(eye(.013,.308,.125,.092*s,'#c8922c'))}
  body.add(fan(Array.from({length:14},(_,i)=>{const x=.21-i*.046,q=x/.43,r=.19*Math.sqrt(1-q*q),y=(q>0?r*(1-.38*q*q):r*(1-.55*q*q)-.05*q*q)+.045*Math.exp(-(q*q)*5)-.008,h=(.045+.06*Math.sin(PI*(i+1)/16))*(i%2?.8:1);return[[x,y,0],[x-h*.55,y+h*.84,0]]}),CREST));
  g.legs=[];g.fins=[];for(const[x,z,ph]of[[.2,.19,0],[.2,-.19,.5],[-.12,.17,.6],[-.12,-.17,.1],[-.33,0,.3]]){const s=Math.sign(z),l=new T.Group;l.position.set(x,.24,z);const fx=x<-.3?-.09:.04,fz=s*.075;
    l.add(shade(new T.Mesh(limb([[0,0,0],[fx*.3,-.08,fz*1.2],[fx,-.21,fz]],t=>.06-.025*t,(c,px,py)=>c.copy(blue).lerp(dk,smooth(-.05,-.2,py))),M)));
    for(const a of[-.6,0,.6])l.add(shade(new T.Mesh(limb([[fx,-.215,fz],[fx+.055*Math.cos(a),-.228,fz+.055*Math.sin(a)],[fx+.1*Math.cos(a),-.238,fz+.09*Math.sin(a)]],t=>.017*(1-t)+.002,(c,px)=>c.copy(px>fx+.07?cc('#d8ccaa'):dk),8,6),M)));
    // seven rays along the back of the leg
    const rays=[0,1,2,3,4,5,6].map(i=>{const k=i/6,b=[fx*k-.025,-.02-.19*k,fz*k],len=.085+.075*Math.sin(PI*(.12+k*.76)),an=.35-k*1.1;return[b,[b[0]-len*Math.cos(an),b[1]+len*Math.sin(an),b[2]+(s||1)*(.012+.02*Math.sin(PI*k))]]});const fin=fan(rays,FIN);l.add(fin);g.fins.push(fin);l.ph=ph;g.legs.push(l);g.add(l)}
  // go 0..1 walks, scrape 0..1 moves the head, open 0..1 spreads the fins to swim
  g.pose=(t,go=0,scrape=0,open=0)=>{for(const l of g.legs){const a=(t*1.1+l.ph)*2*PI;l.rotation.z=go*.45*Math.sin(a)+open*.55*Math.sin(t*5+l.ph*6);l.position.y=.24+go*Math.max(0,Math.cos(a))*.04;l.rotation.x=-Math.sign(l.position.z)*open*.7}for(const f of g.fins){const k=1+.04*Math.sin(t*2+f.id);f.scale.set((1+.35*open)*k,1+.15*open,1+.3*open)}body.rotation.z=scrape*.07*Math.sin(t*9)-scrape*.04;body.position.y=.29+go*.008*Math.sin(t*13)};g.pose(0);return g}

// ---- Zanzel: 1 fingernail. A cloud of small four-winged flies. No model for each one.
export function zanzel(n=900){const g=new T.BufferGeometry,P=[],I=[];let k=0;for(const[a,l]of[[.7,.016],[-.7,.016],[2.3,.012],[-2.3,.012]]){const c=Math.cos(a),s=Math.sin(a);P.push(0,0,0,c*l-s*.0022,0,s*l+c*.0022,c*l+s*.0022,0,s*l-c*.0022);I.push(k,k+1,k+2);k+=3}P.push(.009,0,0,-.009,0,.0026,-.009,0,-.0026);I.push(k,k+1,k+2);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:'#6b3f2c',side:T.DoubleSide,roughness:.5}),n),R=rng('zz'),F=Array.from({length:n},()=>({a:R()*6.28,b:R()*6.28,c:R()*6.28,r:R()**.6,h:R(),w:1+R()*2.5})),o=new T.Object3D;m.frustumCulled=false;m.castShadow=true;g.scale(3,3,3);
  // hole: where a person or smoke pushes the cloud away
  m.fly=(t,at,hole,hr=0)=>{for(let i=0;i<n;i++){const f=F[i],x=at.x+Math.cos(f.a+t*f.w*.3)*f.r*1.1+Math.sin(t*f.w*2+f.b)*.09,z=at.z+Math.sin(f.a+t*f.w*.23)*f.r*.85+Math.cos(t*f.w*2.3+f.c)*.09,y=at.y+f.h*.8+Math.sin(t*f.w*3+f.c)*.07;o.position.set(x,y,z);if(hole&&hr>0){const dx=x-hole.x,dz=z-hole.z,d=Math.hypot(dx,dz)||.01;if(d<hr){const p=hr+(d/hr)*.35;o.position.x=hole.x+dx/d*p;o.position.z=hole.z+dz/d*p;o.position.y+=.25*(1-d/hr)}}o.rotation.set(Math.sin(t*31+i)*.5,f.b+t*f.w,Math.cos(t*27+i)*.3);o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.instanceMatrix.needsUpdate=true};return m}
