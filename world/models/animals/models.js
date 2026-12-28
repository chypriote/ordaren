// The seven animals that you see from near, made with code from Nico's pictures. Each one looks to +x. Metres.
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
export function sail(o={}){const{span=1.7,body='#8d8b86',dk='#5f5d5a',skin='#a9a69e',ears=1.4,hook=1,veins}=o,k=span/1.7,g=new T.Group,all=new T.Group;all.scale.setScalar(k);g.add(all);
  const M=std({roughness:.92},{f:[26,26,26],a:.004,dark:.4}),MS=std({roughness:.8,side:T.DoubleSide},{f:[14,14,14],a:.002,dark:.2}),a=cc(body),b=cc(dk),pale=cc(body).lerp(cc('#ffffff'),.25);
  all.add(shade(new T.Mesh(blob(.3,.12,.105,(c,x,y,z,nx,ny)=>{c.copy(a).lerp(b,noise(x*22,y*22,z*22)*.8).lerp(pale,smooth(.1,-.9,ny)*.6)},v=>{v.y*=1-.25*smooth(0,-.3,v.x)}),M)));
  const head=new T.Group;head.position.set(.3,.035,0);all.add(head);
  head.add(shade(new T.Mesh(blob(.11,.09,.09,c=>c.copy(a),v=>{if(v.x>0){const q=v.x/.11;v.y*=1-.45*q*q;v.z*=1-.45*q*q;v.y-=.02*q*q}}),M)));
  const nose=shade(new T.Mesh(blob(.022,.018,.022,plain(dk)),M));nose.position.set(.11,-.02,0);head.add(nose);
  for(const s of[-1,1]){const e=new T.Group;e.position.set(-.02,.05,.055*s);e.rotation.set(s*.45,0,.35);const h=.22*ears;
    e.add(shade(new T.Mesh(blob(.016,h/2,.05*ears,(c,x,y,z)=>c.copy(x>.004?cc('#b39089'):a),v=>{const q=v.y/(h/2);v.z*=1-.55*Math.max(0,q)**2;v.x+=.012*q*q;v.y+=h/2},24),M)));head.add(e);head.add(eye(.02,.065,.022,.062*s,'#2a1b0c'))}
  // arms and sail: each frame the skin is morphed between open and closed
  const NU=16,NV=10,wings=[-1,1].map(s=>{const P=new Float32Array((NU+1)*(NV+1)*3),I=[],col=[],ba=cc(skin),bd=cc(dk);for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){C.copy(ba).lerp(bd,.6*noise(i*.7,j*.7,s*3)+(j==NV||i==NU?.4:0));if(veins&&(i%4==2||(i+j)%7==0))C.lerp(cc(veins),.7);col.push(C.r,C.g,C.b);if(i<NU&&j<NV){const q=j*(NU+1)+i,w=q+NU+1;I.push(q,w,q+1,q+1,w,w+1)}}const G=new T.BufferGeometry;G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('color',new T.Float32BufferAttribute(col,3));G.setIndex(I);const m=shade(new T.Mesh(G,MS));m.frustumCulled=false;all.add(m);
      const arm=[0,1].map(i=>{const q=shade(new T.Mesh(new T.CylinderGeometry(i?.012:.022,i?.022:.034,1,8).translate(0,.5,0),new T.MeshStandardMaterial({color:body,roughness:.9})));all.add(q);return q});return{s,G,P,arm}});
  const bone=(m,p,q)=>{const d=q.clone().sub(p),L=d.length();m.position.copy(p);m.quaternion.setFromUnitVectors(V(0,1,0),d.divideScalar(L||1));m.scale.set(1,L,1)};
  // the one back leg: a hook
  const hk=shade(new T.Mesh(limb([[-.24,-.02,0],[-.4,-.05,0],[-.4-.1*hook,-.02,0],[-.44-.16*hook,.06*hook,0],[-.4-.14*hook,.13*hook,0],[-.34-.13*hook,.1*hook,0]],t=>.04*(1-t)+.007,(c,x)=>c.copy(x<-.42?cc('#3a3430'):a),28),M));all.add(hk);
  g.hookAt=V((-.4-.1*hook)*k,.11*hook*k,0);
  const shp=[.0,.0];g.fold=(shut,flap=0,tuck=0)=>{for(const w of wings){const{s,P}=w,open=(u,v)=>{const sh=V(.16,.04,.07*s),el=V(.24+.09*tuck,.1+flap*.5,(.42-.08*tuck)*s),tip=V(.06-.26*tuck,.06+flap-.09*tuck,(.85-.34*tuck)*s),f=u<.5?sh.clone().lerp(el,u*2):el.clone().lerp(tip,u*2-1),back=V(-.3+.3*u*u-.07*Math.sin(u*PI*3)**2,-.03+flap*u*u,(.05+.78*u*(1-.34*tuck))*s);return f.lerp(back,v).setY(f.y+(back.y-f.y)*v+.05*Math.sin(v*PI)*(1-u*.5))},
        closed=(u,v)=>{const an=(u*1.12-.12)*PI,r=.135+.012*Math.sin(u*19+v*3)+.035*v*(1-v);return V(.2-.46*v,Math.cos(an)*r*(1-.3*v),Math.sin(an)*r*s*(1-.25*v))};
      const at=(u,v)=>open(u,v).lerp(closed(u,v),shut);for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const p=at(i/NU,j/NV),n=(j*(NU+1)+i)*3;P[n]=p.x;P[n+1]=p.y;P[n+2]=p.z}
      w.G.attributes.position.needsUpdate=true;w.G.computeVertexNormals();if(!w.G.attributes.rest)w.G.setAttribute('rest',new T.Float32BufferAttribute(P.slice(),3));
      const sh=V(.14,.02,.06*s),el=at(.5,0),tip=at(1,0);bone(w.arm[0],sh,el);bone(w.arm[1],el,tip)}};
  g.fold(0);g.head=head;return g}

// the Pendavel is the same sail, 1 hand wide, with a skin like a leaf
export const pendavel=()=>sail({span:.19,body:'#8b7a52',dk:'#5d5038',skin:'#77906a',veins:'#b9b47c',ears:.55,hook:1.2});
// ---- the Unzavel: traced from Nico's picture, so it does not share the soft body of the other sails.
// A point [a,b] is a place on that picture (grid of the trace): b goes down the picture, a goes to the right.
// Body frame: head to +x, back to +y. fold(shut,flap,tuck,hung): hung=1 is the pose of the picture, hung=0 flies.
export function unzavel(){const S=.00155,at=(a,b)=>V((950-b)*S,(560-a)*S,0),g=new T.Group,mix=(a,b,t)=>a+(b-a)*t;
  const skin=std({roughness:.34,metalness:.2},{f:[34,34,34],a:.0025,dark:.35}),ink=cc('#0b0e14'),sheen=cc('#1b2432'),black=(c,x,y,z,nx,ny)=>c.copy(ink).lerp(sheen,smooth(.2,1,ny)*.6+.3*noise(x*25,y*25,z*25));
  // a skin over rings: ring(t) gives the middle and the two half axes
  const loft=(ring,n,k=22)=>{const P=[],I=[];for(let i=0;i<=n;i++){const[c,u,w]=ring(i/n);for(let j=0;j<=k;j++){const a=j/k*2*PI;P.push(c.x+u.x*Math.cos(a)+w.x*Math.sin(a),c.y+u.y*Math.cos(a)+w.y*Math.sin(a),c.z+u.z*Math.cos(a)+w.z*Math.sin(a));if(i<n&&j<k){const q=i*(k+1)+j,r=q+k+1;I.push(q,q+1,r,r,q+1,r+1)}}}const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setIndex(I);return shade(new T.Mesh(paint(G,black),skin))};
  const spline=rows=>{const c=new T.CatmullRomCurve3(rows.map(r=>V(...r)),false,'centripetal');return t=>c.getPoint(t)};
  // body and pointed tail: [down, back edge, belly edge]
  const trunk=spline([[690,548,598],[720,538,638],[765,518,645],[800,512,626],[850,505,628],[930,500,638],[1000,498,640],[1070,498,628],[1140,500,603],[1200,503,573],[1260,506,546],[1320,501,533],[1380,506,533],[1430,523,547],[1466,561,562]]);
  g.add(loft(t=>{const q=trunk(t),h=Math.max(.6,(q.z-q.y)/2)*S;return[at((q.y+q.z)/2,q.x),V(0,h,0),V(0,0,h*.78)]},80));
  // head: pointed, no ears. [right, top edge, bottom edge]
  const neck=at(578,742),head=new T.Group;head.position.copy(neck);g.add(head);
  const skull=spline([[542,712,798],[570,686,796],[598,669,786],[628,667,768],[658,678,748],[684,689,739],[696,699,729],[701,710,716]]);
  head.add(loft(t=>{const q=skull(t),h=Math.max(.5,(q.z-q.y)/2)*S;return[at(q.x,(q.y+q.z)/2).sub(neck),V(h,0,0),V(0,0,h*(t>.8?.7:.86))]},40));
  for(const z of[-1,1]){const e=new T.Group;e.position.copy(at(625,707).sub(neck)).setZ(z*.062);e.rotation.z=.45;
    const iris=new T.Mesh(new T.SphereGeometry(.022,14,10),new T.MeshStandardMaterial({color:'#f2e6a6',emissive:'#a8903a',roughness:.2}));iris.scale.set(.58,1.2,.5);const pupil=eye(.007,0,0,z*.01,'#050505');e.add(iris,pupil);head.add(e)}
  // the one back leg: long, thin and straight, with a great curled hook
  const root=at(566,752),leg=new T.Group;leg.position.copy(root);g.add(leg);
  const way=[[560,800],[572,700],[579,600],[584,480],[585,340],[583,220],[581,140],[580,90],[572,58],[554,42],[534,50],[521,77],[517,117],[525,160],[548,200]],thick=[40,38,19,12,10,10,11,13,17,18,17,15,11,7,.4];
  const bend=spline(way.map(([a,b])=>[at(a,b).x-root.x,at(a,b).y-root.y,0]));
  leg.add(loft(t=>{const f=t*(way.length-1),i=Math.min(way.length-2,f|0),r=mix(thick[i],thick[i+1],f-i)*S,c=bend(t),d=bend(Math.min(1,t+.004)).sub(bend(Math.max(0,t-.004))).normalize();return[c,V(-d.y,d.x,0).multiplyScalar(r),V(0,0,r)]},110,12));
  g.hookAt=at(556,59);
  // the sails: the outline of the picture, cut into small triangles; each corner is posed every frame
  const line=[[545,745],[530,750],[505,736],[480,700],[452,630],[420,550],[398,470],[385,360],[376,190],[357,90],[344,215],[318,370],[285,500],[262,590],[248,645],[227,671],[234,690],[230,712],[214,780],[192,880],[166,950],[137,1006],[123,1050],[129,1116],[136,1062],[150,1017],[176,979],[215,963],[268,968],[330,1000],[390,1062],[440,1140],[470,1210],[505,1252],[545,1262],[545,1130],[545,1000],[545,870]];
  const pts=line.map(q=>new T.Vector2(...q));let tris=T.ShapeUtils.triangulateShape(pts,[]);
  for(let k=0;k<3;k++){const mid=new Map,half=(i,j)=>{const key=i<j?i+'_'+j:j+'_'+i;if(!mid.has(key)){mid.set(key,pts.length);pts.push(pts[i].clone().add(pts[j]).multiplyScalar(.5))}return mid.get(key)};
    tris=tris.flatMap(([a,b,c])=>{const d=half(a,b),e=half(b,c),f=half(c,a);return[[a,d,f],[d,b,e],[f,e,c],[d,e,f]]})}
  const fan=[[-20,22],[0,42],[12,95],[60,120],[122,144],[180,178],[200,184]],turn=a=>{let i=0;while(i<fan.length-2&&a>fan[i+1][0])i++;const[p,q]=[fan[i],fan[i+1]];return mix(p[1],q[1],clamp((a-p[0])/(q[0]-p[0])))};
  const pose=(a,b,side,shut,flap,tuck,hung,lift,out)=>{const h=at(a,b),hz=side*(.022+.42*Math.max(0,h.y-.05));
    let deg=Math.atan2(520-a,870-b)*180/PI;if(deg<-40)deg+=360;const r=Math.hypot(520-a,870-b)*S*(1-.2*shut),w=smooth(548,440,a),th=mix(turn(deg),178,shut*.8)*PI/180;
    const fz=side*mix(.04,r*Math.sin(th)*(1-.22*tuck),w),fx=mix(h.x,(950-870)*S+r*Math.cos(th),w)-.2*tuck*Math.abs(fz),fy=.04+flap*2.3*(Math.abs(fz)/1.25)**1.3;
    return out.set(mix(fx,h.x,hung),mix(fy,h.y,hung)+lift,mix(fz,hz,hung)+side*lift)};
  const flat=(corners,idx,color,mat)=>{const n=corners.length,P=new Float32Array(n*3),col=new Float32Array(n*3);corners.forEach(([a,b],i)=>{C.set(color).lerp(sheen,.5*noise(a*.02,b*.02,3));col.set([C.r,C.g,C.b],i*3)});const G=new T.BufferGeometry;G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('color',new T.BufferAttribute(col,3));G.setIndex(idx);const m=shade(new T.Mesh(G,mat));m.frustumCulled=false;g.add(m);return{G,P,corners}};
  const web=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.42,metalness:.2}),bone=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.3,metalness:.35});
  // the finger ribs and the fine veins of the picture: [width at the start, points]
  const ribs=[[24,[[515,885],[455,730],[415,600],[390,430],[373,250],[358,98]]],[11,[[510,900],[430,790],[330,705],[230,672]]],[10,[[510,925],[390,890],[260,925],[165,995],[129,1108]]],[6,[[510,955],[410,945],[330,998]]],[7,[[512,985],[465,1050],[440,1138]]],[5,[[505,905],[360,830],[192,878]]],[5,[[500,880],[370,720],[285,505]]]];
  const sheets=[-1,1].flatMap(side=>{const list=[{side,lift:0,...flat(pts.map(q=>[q.x,q.y]),tris.flat(),'#0c1018',web)}];
    for(const[w,path]of ribs){const run=spline(path.map(([a,b])=>[a,b,0])),N=24,corners=[],idx=[];for(let i=0;i<=N;i++){const c=run(i/N),d=run(Math.min(1,i/N+.02)).sub(run(Math.max(0,i/N-.02))).normalize(),half=w/2*(1-.85*i/N);corners.push([c.x-d.y*half,c.y+d.x*half],[c.x+d.y*half,c.y-d.x*half]);if(i<N){const q=i*2;idx.push(q,q+1,q+2,q+2,q+1,q+3)}}
      for(const lift of[-.005,.005])list.push({side,lift,...flat(corners,idx,'#35465c',bone)})}return list});
  const v=V();g.fold=(shut,flap=0,tuck=0,hung=0)=>{leg.rotation.z=PI*.93*(1-hung);head.rotation.z=PI/2*.92*(1-hung);for(const{G,P,corners,side,lift}of sheets){corners.forEach(([a,b],i)=>{pose(a,b,side,shut,flap,tuck,hung,lift,v);P.set([v.x,v.y,v.z],i*3)});G.attributes.position.needsUpdate=true;G.computeVertexNormals()}};
  g.fold(0);return g}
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

// ---- Zanzel: 1 fingernail. A cloud of small four-winged flies. fly() is the model of one, and zanzel() is the cloud.
export function fly(){const g=new T.BufferGeometry,P=[],I=[];let k=0;for(const[a,l]of[[.7,.016],[-.7,.016],[2.3,.012],[-2.3,.012]]){const c=Math.cos(a),s=Math.sin(a);P.push(0,0,0,c*l-s*.0022,0,s*l+c*.0022,c*l+s*.0022,0,s*l-c*.0022);I.push(k,k+1,k+2);k+=3}P.push(.009,0,0,-.009,0,.0026,-.009,0,-.0026);I.push(k,k+1,k+2);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshStandardMaterial({color:'#6b3f2c',side:T.DoubleSide,roughness:.5}))}
export function zanzel(n=900){const{geometry:g,material}=fly(),m=new T.InstancedMesh(g,material,n),R=rng('zz'),F=Array.from({length:n},()=>({a:R()*6.28,b:R()*6.28,c:R()*6.28,r:R()**.6,h:R(),w:1+R()*2.5})),o=new T.Object3D;m.frustumCulled=false;m.castShadow=true;g.scale(3,3,3);
  // hole: where a person or smoke pushes the cloud away
  m.fly=(t,at,hole,hr=0)=>{for(let i=0;i<n;i++){const f=F[i],x=at.x+Math.cos(f.a+t*f.w*.3)*f.r*.55+Math.sin(t*f.w*2+f.b)*.045,z=at.z+Math.sin(f.a+t*f.w*.23)*f.r*.42+Math.cos(t*f.w*2.3+f.c)*.045,y=at.y+.2+f.h*.4+Math.sin(t*f.w*3+f.c)*.035;o.position.set(x,y,z);if(hole&&hr>0){const dx=x-hole.x,dz=z-hole.z,d=Math.hypot(dx,dz)||.01;if(d<hr){const p=hr+(d/hr)*.18;o.position.x=hole.x+dx/d*p;o.position.z=hole.z+dz/d*p;o.position.y+=.25*(1-d/hr)}}o.rotation.set(Math.sin(t*31+i)*.5,f.b+t*f.w,Math.cos(t*27+i)*.3);o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.instanceMatrix.needsUpdate=true};return m}
