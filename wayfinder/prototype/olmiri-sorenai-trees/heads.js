// PROTOTYPE, throwaway. The heads of both peoples, from Nico's plates. Units: the height of the head, 0 at its centre, z to the front.
import*as T from'./three.min.js';import{clamp,smooth}from'./small.js';import{V,smin,smax,ell,cap,noise}from'./sdf.js';
const mix=(a,b,t)=>a+(b-a)*t,C=s=>new T.Color(s),bell=(x,w)=>Math.exp(-(x*x)/(w*w));
// EYE: centre, radius, half width of the opening, height above and below, slope, direction of the look (x)
export const EYE={olm:{c:[.155,-.035,.228],r:.1,w:.086,up:.044,lo:.037,sl:.13,mid:.158,g:.05,iris:.56,pup:.25},sor:{c:[.19,.0,.25],r:.09,w:.082,up:.017,lo:.017,sl:.27,mid:.19,g:.2,iris:.66,pup:.3}};
const open=(e,x,y)=>{const u=(x-e.mid)/e.w,v=y-e.c[1]-(x-e.mid)*e.sl,k=1-u*u;return Math.max(v-e.up*k*(1-.18*u),-v-e.lo*k*(1+.18*u))};
const slit=(d,v,u,z)=>smax(d,-Math.max(Math.abs(v)-.0045*(1-clamp((u+.05)/.05)*.7),u,-(d+.014),.2-z),.01);
// an ear like a shell: u goes out and back, v goes up, w is the way it looks
const EAR=(x,y,z)=>{const c=.86,s=.51,ex=x-.3,ez=z+.075;let v=y+.095,u=ex*c-ez*s;const w=ex*s+ez*c;u-=.22*v+.9*Math.max(0,v-.05)**1.5;return[u,v,w]};
const ear=(x,y,z)=>{const[u,v,w]=EAR(x,y,z),t=v>0?.9:1;let d=ell(u,v,w+.12*u*u,.055,.0,0,.12*t,.17,.034);d=smax(d,-ell(u,v,w,.068,.012,.04,.084,.128,.036),.014);d=smin(d,cap(u,v,w,[.05,.075,.0],[.028,-.05,.002],.013,.014),.02);return smin(d,ell(u,v,w,.005,-.03,.022,.02,.03,.018),.02)};
const hairO=(x,y,z)=>{ // under 0: skin with hair. The line runs over the forehead, down the temple and behind the ear.
  const a=Math.abs(x),front=.255+.03*bell(a-.12,.06)-2.2*Math.max(0,a-.15)**1.4,side=-.2-.3*Math.max(0,-z);const f=front-y+Math.max(0,.17-z)*1.9*-1*(z<.17?1:0);return Math.max(z>.02?f:-1,side-y,z>.02&&a>.2?(z-.13):-1)};
export const headO=(x,y,z)=>{const e=EYE.olm;
  let d=ell(x,y,z,0,.115,-.055,.33,.37,.425);
  d=smin(d,ell(x,y,z,0,-.14,.09,.25,.31,.255),.16);
  d=smin(d,cap(x,y,z,[.185,-.2,.03],[.05,-.41,.255],.058,.056),.12);                      // jaw
  d=smin(d,ell(x,y,z,0,-.425,.285,.075,.066,.066),.08);                                    // chin
  d=smin(d,ell(x,y,z,.165,-.145,.225,.09,.085,.095),.12);d=smin(d,ell(x,y,z,.12,-.25,.22,.1,.1,.09),.12);                                    // cheek
  d=smin(d,cap(x,y,z,[.0,.06,.318],[.225,.075,.215],.032,.03),.1);                       // brow
  d=smax(d,-ell(x,y,z,.15,-.025,.44,.1,.058,.1),.08);                                      // eye hollow
  d=smin(d,Math.hypot(x-e.c[0],y-e.c[1],z-e.c[2])-e.r-.012,.03);                           // lids
  d=smin(d,cap(x,y,z,[0,.02,.315],[0,-.165,.4],.023,.034),.06);                            // nose
  d=smin(d,ell(x,y,z,0,-.186,.42,.04,.035,.038),.035);d=smin(d,ell(x,y,z,.056,-.202,.368,.034,.029,.04),.03);
  d=smax(d,-ell(x,y,z,.027,-.231,.402,.015,.012,.022),.012);
  d=smin(d,ell(x,y,z,0,-.31,.27,.15,.1,.105),.08);                                         // around the mouth
  d=smin(d,cap(x,y,z,[.02,-.305,.379],[.125,-.325,.312],.018,.008),.024);d=smin(d,cap(x,y,z,[0,-.352,.37],[.105,-.337,.318],.024,.009),.028);
  d=slit(d,y+.33-.35*x*x+.004*bell(x,.03),x-.128,z);
  d=smax(d,-cap(x,y,z,[0,-.245,.402],[0,-.285,.402],.004,.006),.025);
  d=smax(d,-Math.max(open(e,x,y),.2-z,x-.3),.007);
  return smin(d,ear(x,y,z),.03)-(hairO(x,y,z)<0?0:0)};
export const headS=(x,y,z)=>{const e=EYE.sor;
  let d=ell(x,y,z,0,.125,-.075,.362,.365,.43);
  d=smin(d,ell(x,y,z,0,-.1,.11,.305,.33,.31),.16);
  d=smin(d,cap(x,y,z,[.225,-.17,.02],[.085,-.385,.29],.085,.075),.14);
  d=smin(d,ell(x,y,z,0,-.25,.24,.19,.16,.215),.12);
  d=smin(d,ell(x,y,z,0,-.415,.325,.1,.07,.095),.09);
  d=smin(d,cap(x,y,z,[0,.12,.34],[0,-.14,.43],.055,.05),.1);                               // flat nose
  d=smin(d,Math.min(cap(x,y,z,[.05,.0,.405],[.185,.078,.35],.04,.043),cap(x,y,z,[.185,.078,.35],[.315,.16,.14],.043,.02)),.05);d=smin(d,cap(x,y,z,[.19,-.115,.31],[.315,-.06,.08],.045,.04),.09);                       // brow
  d=smax(d,-ell(x,y-(x-.19)*.27,z,.19,.012,.45,.11,.034,.1),.05);
  d=smin(d,Math.hypot(x-e.c[0],y-e.c[1],z-e.c[2])-e.r-.006,.06);
  d=smax(d,-cap(x,y,z,[.03,-.152,.482],[.05,-.13,.464],.004,.004),.01);
  d=smin(d,ell(x,y,z,0,-.283,.405,.115,.024,.06),.035);d=smin(d,ell(x,y,z,0,-.325,.4,.1,.026,.06),.035);d-=.0045*smooth(.1,.2,y)*smooth(-.1,.1,z)*(1-smooth(.2,.33,x))*Math.max(0,Math.sin((y+.9*x*x)*62))**.6;d=slit(d,y+.3+.25*x*x,x-.15,z);
  d=smax(d,-Math.max(open(e,x,y),.2-z,x-.34),.007);
  d=smin(d,Math.hypot(Math.hypot(y+.02,z+.09)-.034,x-.338)-.015,.03);return smax(d,-ell(x,y,z,.36,-.02,-.09,.05,.024,.022),.014)};
export const HEAD={olm:headO,sor:headS};
const lid=(e,x,y,z)=>z>.2?open(e,x,y):9;
export const hairAt=(x,y,z)=>{x=Math.abs(x);const[u,v,w]=EAR(x,y,z);if(u>-.045&&u<.2&&Math.abs(v)<.2&&Math.abs(w)<.09)return 0;return 1-smooth(-.03,.02,hairO(x,y,z)+.05*(noise(x*22+4,y*22,z*22)-.5))};
export function colO(X,Y,Z,c,hair){const e=EYE.olm,h=hairAt(X,Y,Z);
  const l=(Z>.25?1:0)*(1-smooth(.105,.15,X))*(1-smooth(.6,1.15,Math.abs(Y+.331)/(.047*(1-(X/.17)**2)+.004)));c.lerp(C('#7e443a'),.6*l);if(Z>.25)c.lerp(C('#2a130e'),.8*bell(Y+.33-.35*X*X+.004*bell(X,.03),.007)*(1-smooth(.11,.135,X)));
  if(Z>.1){c.lerp(C('#a5583c'),.2*Math.exp(-(((X-.17)/.09)**2+((Y+.13)/.08)**2))+.16*bell(Math.hypot(X,(Y+.19)*1.1,0),.06));
    const t=clamp((X-.055)/.2),by=.056+.036*Math.sin(Math.PI*Math.min(1,t*.95))-.008*t,b=bell(Y-by,.0145*(1.15-.6*t))*smooth(.035,.07,X)*(1-smooth(.225,.262,X));c.lerp(C(hair),.72*b*(.7+.5*noise(X*90,Y*40,3)));
    const o=lid(e,X,Y,Z);if(o<.03){const up=Y>e.c[1]+(X-.155)*.1;c.lerp(C('#1d110b'),(up?.85:.35)*(1-smooth(.0,up?.016:.01,o)));}
    c.lerp(C('#5d3524'),.25*bell(Y-e.c[1]-e.up-.026-.0*X,.009)*bell(X-.155,.075))}
  const[u,v,w]=EAR(X,Y,Z);if(u>-.02&&u<.2&&Math.abs(v)<.19&&Math.abs(w)<.06)c.lerp(C('#a3543c'),.16);
  c.lerp(C(hair),h*.93);return c}
export function colS(X,Y,Z,c){const e=EYE.sor,o=lid(e,X,Y,Z);c.lerp(C('#d9c9a6'),.35*smooth(.0,.35,Z)*(1-smooth(.05,.3,Y)));c.lerp(C('#a8987a'),.3*smooth(.1,.45,Y)+.25*smooth(.1,-.4,Z));
  if(o<.05)c.lerp(C('#4a3d2c'),.75*(1-smooth(.002,.022,o)));if(Z>.25)c.lerp(C('#8a7358'),.7*bell(Y+.3+.25*X*X,.009)*(1-smooth(.135,.165,X)));if(Math.hypot(X-.355,Y+.02,Z+.09)<.036&&X>.3)c.multiplyScalar(.4);return c}
// one eye: rings around the look, so that the iris has a clean edge
export function eyeball(k,s){const e=EYE[k],g=new T.SphereGeometry(e.r,36,64).rotateX(Math.PI/2),f=V(s*e.g,k=='olm'?-.01:.0,1).normalize(),q=new T.Quaternion().setFromUnitVectors(V(0,0,1),f);g.applyQuaternion(q).translate(s*e.c[0],e.c[1],e.c[2]);const o=V(s*e.c[0],e.c[1],e.c[2]);
  return{g,f,o,col:(x,y,z)=>{const d=V(x,y,z).sub(o).normalize(),a=d.angleTo(f),h=d.applyQuaternion(q.clone().invert()),t=Math.atan2(h.y,h.x),n=noise(Math.cos(t)*7+9,Math.sin(t)*7+9,a*5),pu=k=='olm'?e.pup:e.pup*Math.hypot(Math.cos(t)*1,Math.sin(t)*1);
    if(a<e.pup)return C('#050302');if(a<e.iris)return C(k=='olm'?'#3a1f10':'#2c1c0c').lerp(C(k=='olm'?'#6d4122':'#6b4a1e'),clamp((k=='olm'?.75:.6)*n+.25*(e.iris-a)/e.iris)).lerp(C('#120a06'),smooth(e.iris-.1,e.iris,a));return C(k=='olm'?'#b9a998':'#2a2018').multiplyScalar(1-.45*smooth(.55,1.1,a)-.2*smooth(0,.6,h.y))}}}
// short curls: small open rings that lie on the skin with hair
import{rng}from'./small.js';import{Soup}from'./sdf.js';
export function hair(H,at,w,col=['#2b1b12','#3a2517','#1f130c','#4a3020']){const S=new Soup,R=rng(5),n=2300;for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.39996,r=Math.sqrt(1-y*y),d=V(Math.cos(a)*r,y,Math.sin(a)*r);if(y<-.75)continue;const o=V(0,.08,-.05);let t=.75;for(let k=0;k<16;k++){const q=o.clone().addScaledVector(d,t),v=headO(Math.abs(q.x),q.y,q.z);t-=v*.8}const p=o.clone().addScaledVector(d,t);if(hairAt(p.x,p.y,p.z)<.6+R()*.3)continue;
  const g=new T.TorusGeometry(.019+R()*.009,.0068,3,7,4+R()*2),m=new T.Matrix4().compose(p.addScaledVector(d,.012+R()*.008).multiplyScalar(H).add(at),new T.Quaternion().setFromEuler(new T.Euler(R()*6.3,R()*6.3,R()*6.3)),V(H,H,H));S.add(g,col[R()*4|0],m,w)}return S}
