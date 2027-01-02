// Trees, plants, stones, houses, people, steam. Metres. Trees, plants, stones, the inn, carts and rafts are painted .glb files.
import*as T from'../lib/three.min.js';import{Bake,V,cyl,ball,seed as mseed}from'../lib/shapes.js';import{hash,ss,mix,cl,vn}from'./land.js';import{rng}from'../lib/small.js';import{trees}from'../lib/trees.js';import{one as join}from'../lib/glb.js';import{wallPaint}from'../lib/wallpaint.js';
const[OFAR,ODIS,VT,VF,GF,SAC]=await trees(T,'olmari-far','olmari-distant','village-tree','village-tree-far','grispino-far','olmalbi');
const one=async(path,pick,dz)=>{const p=await join(T,path,pick,dz);p.geo.userData.map=p.map;return p.geo};
const[BUSH,DEAD,BRED,BORANGE,BBLUE,FERN,LAVA,ROCK,ROCKB,CRYSTAL,REEDS,GRASS,HUT]=await Promise.all(['bush-small','dead-tree','broad-red','broad-orange','broad-blue','metal-fern','rock-lava','rock','rock-brown','crystals','reeds','grass','grove-hut'].map(n=>one('land/painted/'+n)));
// the outpost: an inn and two houses of the villages of Varagne. The inn is moved so that its middle is at 0
const[HOME,HOME2]=await Promise.all(['normal-a','two-children-a'].map(n=>one('buildings/picture/far/varagne-villages',p=>p===n)));
// the houses of the villages of Neresol, and a stilt house of the Mere, whose floor is 12 m above its feet
const VILLAGE=await Promise.all(['square-a','normal-a','corner-a','took-in-a'].map(n=>one('buildings/picture/far/neresol-villages',p=>p===n)));
const STILT=await one('buildings/picture/far/tranelle-water',p=>p==='square-a');
const[INN,RAFT,CART]=await Promise.all([one('buildings/picture/special/inn-varagne-owner-behind',undefined,5.1),one('caravans-picture/glb/raft'),one('caravans-picture/glb/carts-grain',n=>/^grain 1( |$)/.test(n),-3.9)]);
// small copies of painted Ondavan (walkers.py). They look to +x, as the walkers go
const BODY=await Promise.all(['man-1','woman-1','man-2','woman-2','old-man','guard'].map(async n=>(await one('land/people/'+n)).rotateY(Math.PI/2)));
const painted=(t,k)=>{const g=t.geo.clone().scale(k,k,k);g.userData.map=t.map;return g};
const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z)),Y=V(0,1,0);let R=rng('t');const r=(a=1,b=0)=>b+(a-b)*R();
const limb=(b,c,A,B,ra,rb,k=6)=>{const d=B.clone().sub(A),l=d.length();b.add(cyl(rb,ra,l,k,true),c,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,new T.Quaternion().setFromUnitVectors(Y,d.normalize()))};
const mk=f=>{R=rng(''+f);mseed(''+f);const b=new Bake;f(b);return b.geo()};
// the sacred tree, 135 m, with the platforms of a grove. Each platform hangs on struts to the trunk
const sacred=()=>{const b=new Bake;R=rng('sacred');
  const tree=painted(SAC,.9),probe=new T.Mesh(tree,new T.MeshBasicMaterial({side:T.DoubleSide})),ray=new T.Raycaster();
  // a platform stands against the bark of the tree
  const reach=(a,y)=>{ray.set(V(Math.cos(a)*90,y,Math.sin(a)*90),V(-Math.cos(a),0,-Math.sin(a)));const h=ray.intersectObject(probe)[0];return h?Math.min(30,90-h.distance):9};
  const huts=[],hut=(x,y,z,a)=>{huts.push(HUT.clone().rotateY(-a+Math.PI/2).translate(x,y,z));for(let k=0;k<5;k++)limb(b,'#6a4e35',V(x+Math.cos(k*1.26)*4.4,y,z+Math.sin(k*1.26)*4.4),V(x*.6,y-9,z*.6),.25,.25,4)};for(let k=0;k<9;k++){const a=k*1.35,l=11.5-(k*.4);const y=17+k*4.4,d=Math.max(l,reach(a,y)+4);hut(Math.cos(a)*d,y,Math.sin(a)*d,a)}return[b.geo(),tree,merge(huts)]};
const merge=gs=>{const out=new T.BufferGeometry;gs=gs.map(g=>g.index?g.toNonIndexed():g);for(const k of['position','normal','uv','color']){const a=new Float32Array(gs.reduce((n,g)=>n+g.attributes[k].array.length,0));let o=0;for(const g of gs){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}out.setAttribute(k,new T.BufferAttribute(a,gs[0].attributes[k].itemSize))}out.userData.map=gs[0].userData.map||HUT.userData.map;return out};
// the wall and towers of the outpost, with the soft paint of walls that code draws. One image covers 3 m
const wall=()=>{R=rng('wall');const list=[];const block=(x,y,z,w,h,d,a=0)=>{const g=new T.BoxGeometry(w,h,d).toNonIndexed(),uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));uv.setXY(i,uv.getX(i)*(nx>.5?d:w)/3,uv.getY(i)*(ny>.5?d:h)/3)}const v=r(1.06,.94);g.setAttribute('color',new T.BufferAttribute(new Float32Array(uv.count*3).fill(v),3));g.userData.map=wallPaint(T,'#8a8172');list.push(g.rotateY(a).translate(x,y,z))};
for(let k=0;k<26;k++){const a=k*.2417;if(k==0||k==13)continue;block(Math.cos(a)*30,1.4,Math.sin(a)*30,7.6,5.2,1.6,-a+1.5708)}for(const s of[-1,1])for(const e of[-1,1]){block(s*30,3,e*5.4,4,9.5,4);block(s*30,8,e*5.4,4.6,.7,4.6)}return merge(list)};

export function makeThings(scene,sun){
  const G={},g=(n,f)=>G[n]||(G[n]=f());const uni={focus:{value:new T.Vector2},eye:{value:new T.Vector3},bend:{value:1},glow:{value:0},grain:{value:null}};
  // far ground falls away, because Ordaren is round. Things fade in when you come close.
  const patch=(m,R=0,glow='',Nr=0)=>{const o=m.onBeforeCompile;m.onBeforeCompile=(s,q)=>{o&&o.call(m,s,q);Object.assign(s.uniforms,{uF:uni.focus,uE:uni.eye,uB:uni.bend,uR:{value:R},uN:{value:Nr},uG:uni.glow,gr:uni.grain});if(R!==0||glow||m.userData.g){s.vertexShader='varying vec3 gw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngw=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');s.fragmentShader='varying vec3 gw;uniform sampler2D gr;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 gq=gw.xz*vec2(1.,.8)+gw.y*vec2(.7,-.6);diffuseColor.rgb*=1.+(texture2D(gr,gq/28.).r-.5)*1.1+(texture2D(gr,gq/120.).r-.5)*.7;');}
    s.vertexShader='uniform vec2 uF;uniform vec3 uE;uniform float uB,uR,uN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
if(uR>0.){vec3 io=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float de=distance(io,uE);transformed*=(uN<0.?step(de,uR):1.-smoothstep(uR*.8,uR,de))*(uN>0.?step(uN,de):1.);}
#endif`).replace('#include <project_vertex>',`#include <project_vertex>
{vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
wq=modelMatrix*wq;float dq=max(0.,distance(wq.xz,uF)-6000.);mvPosition.xyz-=(viewMatrix*vec4(0.,dq*dq/6366000.*uB,0.,0.)).xyz;gl_Position=projectionMatrix*mvPosition;}`);if(glow)s.fragmentShader='uniform float uG;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*uG*${glow};\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'b'+(R>0)+glow+!!m.userData.g;return m};
  const mats=new Map,mat=(R,glow='',Nr=0,map=null)=>{const k=R+glow+Nr+(map?map.uuid:'');if(!mats.has(k))mats.set(k,patch(new T.MeshLambertMaterial(map?{vertexColors:true,map,side:T.DoubleSide}:{vertexColors:true}),R,glow,Nr));return mats.get(k)};
  // one layer: a grid of possible places. pick() says what stands there: [model, size, turn] or nothing
  const pOl=(o,h,e,q)=>o.big&&o.fo>.3+q*.4&&e<.5&&o.wat<-14&&o.road<-9&&[q*2.99|0,.8+q*.36],pTr=(o,h,e,q,p,E,N)=>{if(o.big&&o.fo>.45||e>.42||o.wat>-6||o.road>-5||o.fld||o.mud||o.lava>.3||h>2600||o.dep>30||o.sd>-20&&o.lake>=0)return;const v=.5+.5*vn(E/520,N/520,77),d=ss(.25,.7,o.fo*.75+v*.42-.12+o.bank*.35);if(p>d*.85+.006)return;return o.fo>.3||o.bank>.4?[q*1.99|0,.75+q*.6]:[2+(q*2.9|0),.7+q*.6]};
  const LAY=[
    {g:46,R:4600,near:800,m:()=>[0,1,2].map(i=>g('olf'+i,()=>painted(ODIS,[.86,.92,1][i]))),pick:pOl},
    {g:46,R:800,near:-1,m:()=>[0,1,2].map(i=>g('ol'+i,()=>painted(OFAR,[.86,.92,1][i]))),pick:pOl},
    {g:17,R:700,m:()=>[BUSH,g('sh1',()=>painted({geo:BUSH,map:BUSH.userData.map},1.25)),BRED,BORANGE,BBLUE],pick:(o,h,e,q,p)=>o.big&&o.fo>.3&&e<.6&&o.wat<-3&&o.road<-3&&(p<.8?[q*1.99|0,1+q*1.6]:[2+(q*2.99|0),.9+q])},
    {g:24,R:4000,near:520,m:()=>[0,1].map(i=>g('rof'+i,()=>painted(VF,1.55+i*.12))).concat([g('smf',()=>painted(GF,1.15)),g('smf1',()=>painted(GF,1.05)),g('def',()=>painted({geo:DEAD,map:DEAD.userData.map},.7))]),pick:pTr},
    {g:24,R:520,near:-1,m:()=>[0,1].map(i=>g('ro'+i,()=>painted(VT,1.65+i*.15))).concat([g('sm',()=>painted(GF,1)),g('sm1',()=>painted(GF,1.2)),DEAD]),pick:pTr},
    {g:7,R:600,m:()=>[FERN,LAVA],pick:(o,h,e,q,p,E,N)=>o.lava>.4&&o.glow<.02&&o.road<-3&&(p<.30*ss(0,.4,vn(E/130,N/130,5)+.1)?[0,.8+q*.8]:p>.9&&[1,.6+q*1.8])},
    {g:14,R:900,m:()=>[ROCK,ROCKB],pick:(o,h,e,q,p)=>o.lava<.3&&!o.mud&&o.pool<-2&&o.wat<-1&&o.road<-3&&!o.fld&&(o.sd<0||o.lake<0)&&p<.02+.16*o.rift*ss(.1,.4,e)+.22*(o.dep>900)+.12*ss(.3,.5,e)&&[o.rift>.4?1:0,.4+q*q*2.8]},
    {g:42,R:4200,m:()=>[CRYSTAL],glow:'(.25+uG*1.2)',pick:(o,h,e,q,p)=>o.dep>60&&e>.42&&o.pool<-5&&p<.16&&[0,1.4+q*4,1]},
    {g:4,R:300,m:()=>[REEDS],pick:(o,h,e,q,p,E,N)=>o.lake==0&&o.sd>-90&&o.sd<70&&o.road<-2&&p<ss(-.1,.5,vn(E/40,N/40,8))&&[0,.7+q*.6]},
    {g:3.4,R:190,m:()=>[GRASS],pick:(o,h,e,q,p,E,N)=>!o.big&&e<.4&&o.lava<.15&&!o.mud&&o.dep<20&&o.wat<0&&o.road<-.4&&!o.fld&&(o.sd<0||o.lake<0)&&p<.25+.5*vn(E/18,N/18,8)&&[0,.6+q*.9]}];
  const tiles=new Map,grp=new T.Group;scene.add(grp);const M4=new T.Matrix4,qq=new T.Quaternion,eu=new T.Euler,U=V(0,1,0);
  const CC=new T.Color,build=(L,l,i,j,z,rel,sz)=>{const j0=j;const S=l.g*z*32,E0=i*S,N0=j*S,lists=l.m().map(()=>[]),cell=Math.min(12,l.g*.6);for(let b=0;b<32;b++)for(let a=0;a<32;a++){const q=hash(i*32+a,j*32+b,41),p=hash(i*32+a,j*32+b,42),E=E0+(a+hash(i*32+a,j*32+b,43))*l.g*z,N=N0+(b+hash(i*32+a,j*32+b,44))*l.g*z,h=L.at(E,N,cell),o=L.o;o.big=L.big;const keep=[o.wat,o.road];const save={...o},d=Math.max(2,l.g*.25),e0=L.at(E+d,N,cell)-h,e1=L.at(E,N+d,cell)-h,e=1-1/Math.sqrt(1+(e0*e0+e1*e1)/d/d),t=l.pick(save,h,e*1.6,q,p,E,N);if(!t)continue;if(L.clear&&L.clear(E,N,l.g))continue;lists[t[0]].push([E,h*rel,N,t[1]*sz,hash(a,b+i,45)*6.283,t[2]?[-e0/d,-e1/d]:null])}
    const out=[];l.m().forEach((geo,k)=>{const A=lists[k];if(!A.length)return;const m=new T.InstancedMesh(geo,mat(l.R*z,l.glow,(l.near||0)*z,geo.userData.map),A.length);m.castShadow=l.g>8&&!(l.near>0&&l.g<30)&&l.g!=17;m.receiveShadow=true;A.forEach(([E,y,N,s,t,n],x)=>{if(n){qq.setFromUnitVectors(U,V(n[0]*1.1,.35,-n[1]*1.1).normalize())}else qq.setFromEuler(eu.set(0,t,0));M4.compose(V(E-E0,y-.15*s,-(N-N0)),qq,V(s,s*(.88+.24*((t*7)%1)),s));m.setMatrixAt(x,M4);const j=hash(x,i*7+j0,k)-.5,u=hash(x,i*5+j0,k+9)-.5;m.setColorAt(x,CC.setRGB(1+j*.42+u*.2,1+j*.38,1+j*.4-u*.16))});m.position.set(E0,0,-N0);m.computeBoundingSphere();grp.add(m);out.push(m)});return out};
  const clear=()=>{for(const t of tiles.values())t.forEach(m=>{grp.remove(m);m.dispose()});tiles.clear()};
  let steam=null,fix=[],walk=[];
  const puff=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<26;i++){const a=i*2.4,l=Math.sqrt(i/26)*34,g=x.createRadialGradient(64+Math.cos(a)*l,64+Math.sin(a)*l,0,64+Math.cos(a)*l,64+Math.sin(a)*l,26);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}return new T.CanvasTexture(c)})();
  const steamMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:puff},t:{value:0},light:{value:new T.Color(1,1,1)},uF:uni.focus,uB:uni.bend,k:{value:1}},vertexShader:`attribute vec3 at;attribute vec4 w;attribute vec3 tint;uniform float t,uB,k;uniform vec2 uF;varying vec2 v;varying float a;varying vec3 c;void main(){v=uv;float f=fract(w.x+t*w.y);vec3 p=at;p.y*=k;float H=w.z;p.y+=H*(1.-pow(1.-f,1.6));p.z-=H*f*f*w.w;p.x+=sin(w.x*40.+f*3.)*H*.10*f+H*f*f*w.w*.22;float d=max(0.,distance(p.xz,uF)-6000.);p.y-=d*d/6366000.*uB;vec4 m=viewMatrix*vec4(p,1.);float s=H*(.10+.42*f);float g=w.x*30.+f*1.2;mat2 r=mat2(cos(g),sin(g),-sin(g),cos(g));m.xy+=r*position.xy*s;gl_Position=projectionMatrix*m;a=smoothstep(0.,.08,f)*pow(1.-f,1.15);c=tint;}`,fragmentShader:`uniform sampler2D map;uniform vec3 light;varying vec2 v;varying float a;varying vec3 c;void main(){float q=texture2D(map,v).a*a;if(q<.004)discard;gl_FragColor=vec4(c*light*(.8+.3*v.y),q*.62);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  const plumes=l=>{if(steam){scene.remove(steam);steam.geometry.dispose()}steam=null;if(!l.length)return;const b=new T.PlaneGeometry(1,1),q=new T.InstancedBufferGeometry;q.index=b.index;q.setAttribute('position',b.attributes.position);q.setAttribute('uv',b.attributes.uv);const A=[],W=[],C=[];for(const p of l)for(let i=0;i<p.n;i++){A.push(p.E+(hash(i,p.n,1)-.5)*p.r,p.y,-p.N+(hash(i,p.n,2)-.5)*p.r);W.push(i/p.n+hash(i,3,3)*.02,p.v,p.H*(.8+.4*hash(i,5,3)),p.wind);C.push(...p.c)}q.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(A),3));q.setAttribute('w',new T.InstancedBufferAttribute(new Float32Array(W),4));q.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(C),3));q.instanceCount=A.length/3;steam=new T.Mesh(q,steamMat);steam.frustumCulled=false;steam.renderOrder=5;scene.add(steam)};
  const place=(geo,list,glow='')=>{if(!list.length)return;const m=new T.InstancedMesh(geo,mat(0,glow,0,geo.userData.map),list.length);const[x0,,z0]=list[0];list.forEach(([x,y,z,a=0,s=1],i)=>{M4.compose(V(x-x0,y,z-z0),Q(0,a,0),V(s,s,s));m.setMatrixAt(i,M4)});m.position.set(x0,0,z0);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);fix.push(m);return m};
  return{uni,patch,clear,plumes,steamMat,place,
    reset(){clear();plumes([]);fix.forEach(m=>{scene.remove(m);m.dispose()});fix=[];walk=[]},
    G:{sacred:()=>g('sac',sacred),stilt:()=>STILT,raft:()=>RAFT,cart:()=>CART,wall:()=>g('wl',wall),village:i=>VILLAGE[i],inn:()=>INN,home:i=>[HOME,HOME2][i],body:i=>BODY[i%6]},
    walkers:w=>{walk=w},
    step(L,dt,t,rel){steamMat.uniforms.t.value=t;steamMat.uniforms.k.value=rel;for(const w of walk)w(dt,t)},
    // makes the tiles of plants that are close enough. big: larger and fewer, for the miniature
    grow(L,eye,focus,rel,big,ms){const t0=performance.now(),want=new Set;let left=0;for(let k=0;k<LAY.length;k++){const l=LAY[k],z=big,S=l.g*z*32,R=l.R*z;if(eye.y-focus.y>R)continue;const rr=Math.sqrt(Math.max(0,R*R-(eye.y-focus.y)**2)),n=Math.ceil(rr/S),ci=Math.floor(eye.x/S),cj=Math.floor(-eye.z/S),todo=[];for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const dx=Math.max(0,Math.abs((ci+i+.5)*S-eye.x)-S/2),dz=Math.max(0,Math.abs((cj+j+.5)*S+eye.z)-S/2),d=Math.hypot(dx,dz);if(d>rr)continue;const X=(ci+i+.5)*S-eye.x,Z=-(cj+j+.5)*S-eye.z,fx=focus.x-eye.x,fz=focus.z-eye.z,fl=Math.hypot(fx,fz)||1;if((X*fx+Z*fz)/fl<-S*1.1)continue;const key=k+':'+(ci+i)+':'+(cj+j);want.add(key);if(!tiles.has(key))todo.push([d,key,ci+i,cj+j])}todo.sort((a,b)=>a[0]-b[0]);for(const[,key,i,j]of todo){if(performance.now()-t0>ms){left++;continue}tiles.set(key,build(L,l,i,j,z,rel,z))}}
      for(const[key,v]of tiles)if(!want.has(key)&&tiles.size>40){v.forEach(m=>{grp.remove(m);m.dispose()});tiles.delete(key)}return left}}}
