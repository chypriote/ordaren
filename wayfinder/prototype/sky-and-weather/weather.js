// PROTOTYPE, throw away. Issue 184: how do the sky, the weather and the seasons look from near?
import*as T from'./lib/three.min.js';import{NOISE}from'./lib/skin.js';import{rng,smooth}from'./lib/small.js';
const C=h=>new T.Color(h),V=(x,y,z)=>new T.Vector3(x,y,z);
// The giant seen from Valmor: 58 degrees high, a little north of east (the point below it is near Lumera).
export const GIANT=V(.482,.852,-.206).normalize();
const DAY_SUN=V(-.5,.8,.35).normalize(),EVE_SUN=V(-.86,.33,.16).normalize();

const base={light:'#fff6e6',li:3.6,dir:DAY_SUN,sky:'#bfdcff',ground:'#d9d2bd',hi:1.7,fill:.7,fillC:'#ffeddd',fog:'#cfe0ea',haze:[.02,.03,.05],gain:[.95,.99,1.06],sat:1.16,lamps:0,
  zenith:'#4f86c4',horizon:'#cfe0ea',sun:DAY_SUN,sunShow:1,giant:1,moon:1,ring:0,stars:0,cloud:.35,cloudC:'#ffffff',rain:0,rainC:'#cfdbe8',flake:0,flakeC:'#d9c58a',wind:1,wet:0,mist:0,mistC:'#e8e2d6',crowd:1,flash:0};
const of=o=>({...base,...o});
export const SKIES={
  clear:{name:'Clear day',note:'Decided already: clear air and true colors. The giant stands pale in the blue sky.',s:base},
  evening:{name:'Evening',note:'Decided already: a low orange sun with long shadows.',s:of({light:'#ffc68a',li:6.6,dir:EVE_SUN,sun:EVE_SUN,sky:'#9fb2f2',ground:'#d3a596',hi:1.5,fog:'#e3a873',haze:[.8,.36,.12],sat:1.08,gain:[1.05,.98,.97],zenith:'#5a6ba8',horizon:'#f0a869',cloudC:'#ffc9a0',cloud:.5,lamps:.15})},
  night:{name:'Night',note:'Near face: the giant lights the night. Its light is warm and soft, and the small yellow moon crosses it.',s:of({light:'#f4dcb8',li:1.25,dir:GIANT,sun:V(-.3,-.8,-.5).normalize(),sunShow:0,sky:'#8a9ad0',ground:'#8a7488',hi:.6,fill:.2,fillC:'#819edc',fog:'#28345a',haze:[.05,.04,.06],gain:[.98,.97,1.04],sat:1.04,lamps:1,zenith:'#0b1538',horizon:'#31426e',stars:.7,cloud:.25,cloudC:'#8a86a0',crowd:.6})},
  far:{name:'Far-face night',note:'Not Valmor. The far face has no giant and no small moon. Only stars, windows and lamps give light.',s:of({light:'#5a6a9a',li:.22,sun:V(0,-1,0),sunShow:0,giant:0,moon:0,sky:'#38466e',ground:'#211c28',hi:.32,fill:.05,fog:'#070b18',haze:[0,0,0],gain:[.92,.95,1.08],sat:.9,lamps:1,zenith:'#01030c',horizon:'#0a1024',stars:1.6,cloud:0,crowd:.3})},
  rain:{name:'Rain',note:'Proposal. Rain falls slanted with the wind. The ground turns dark and fewer people are outside.',s:of({light:'#c9d3de',li:1,hi:1.75,sky:'#aab6c4',ground:'#8d8a80',fog:'#8e9aa6',haze:[0,0,0],sat:.82,gain:[.94,.98,1.03],zenith:'#6b7682',horizon:'#99a4ae',sunShow:0,giant:.12,moon:0,cloud:1,cloudC:'#848e99',rain:.55,wet:1,wind:2,crowd:.35,lamps:.25})},
  fog:{name:'Fog',note:'Proposal. Cold air runs down into the hollow at night, so fog lies there in the morning. Roofs and the castle stand above it.',s:of({light:'#ffe2bd',li:2.6,dir:EVE_SUN,sun:EVE_SUN,hi:1.6,fog:'#c6ccce',mistC:'#c9ced0',haze:[.2,.14,.08],sat:.95,zenith:'#8ca3c0',horizon:'#e6ddcd',cloud:.2,mist:1,wind:.3,crowd:.75})},
  wind:{name:'Wind',note:'Proposal. Grain, reeds and trees bend in waves, smoke lies flat and cloud shadows run over the land. Nothing falls.',s:of({cloud:.6,wind:6,haze:[.06,.05,.03],crowd:.85})},
  storm:{name:'Northern storm',note:'Not at Valmor, shown here for the look only. Acid rain, ash and lightning from the ash waste.',s:of({light:'#c9a878',li:.8,hi:1.1,sky:'#8d7a63',ground:'#4a4038',fog:'#5a4c3e',haze:[0,0,0],sat:.72,gain:[1.06,.99,.88],zenith:'#2a231f',horizon:'#7a6650',sunShow:0,giant:0,moon:0,cloud:1,cloudC:'#43372e',rain:.45,rainC:'#d8cf8a',flake:1,flakeC:'#2b2521',wet:.8,wind:8,crowd:.08,flash:1,lamps:.6})},
  forest:{name:'Forest rain',note:'Not at Valmor, shown here for the look only. The great forest is in the north, and rain falls there almost all the time.',s:of({light:'#a8c2a4',li:.55,hi:1.25,sky:'#7f9c92',ground:'#3f4a36',fog:'#4f6660',haze:[0,0,0],sat:.92,gain:[.9,1.02,.98],zenith:'#3d4f52',horizon:'#667d76',sunShow:0,giant:0,moon:0,cloud:1,cloudC:'#56696a',rain:1,wet:1,wind:1.2,mist:.45,mistC:'#8fa69c',crowd:.15,lamps:.45})},
  noon:{name:'Dark noon'}
};
// The three looks of the dark noon. The town is silent: the market is closed and no caravan leaves.
const dark={sun:GIANT,sunShow:1,dir:GIANT,lamps:1,crowd:.05,wind:.5,cloud:.1,moon:0,giant:1};
export const NOONS={
  A:{name:'Red ring',note:'The giant is black, with a thin red ring of sunlight around it. The land is almost dark. Claude recommends this one.',s:of({...dark,ring:1,light:'#ff7a48',li:.55,sky:'#5b4a70',ground:'#2c1c20',hi:.42,fill:.06,fog:'#140e1c',haze:[.03,.008,.004],gain:[1.05,.94,.96],sat:1,zenith:'#05060f',horizon:'#3a1a1c',stars:1,cloudC:'#3a2430'})},
  B:{name:'Copper light',note:'Strong copper light on the whole land. You can read the town well, but it is not fully dark, as the wiki says it is.',s:of({...dark,ring:1.8,light:'#ff8a4c',li:2,sky:'#a86a58',ground:'#5a3020',hi:.9,fill:.1,fog:'#4a2418',haze:[.25,.08,.03],gain:[1.12,.92,.84],sat:1.05,zenith:'#24101a',horizon:'#8a3c22',stars:.3,cloudC:'#7a3a28'})},
  C:{name:'Black',note:'No ring. The giant is only a hole in the stars. Only windows and lamps show the town.',s:of({...dark,ring:0,li:0,sky:'#2a3050',ground:'#0e0c12',hi:.22,fill:.02,fog:'#030409',haze:[0,0,0],gain:[.93,.95,1.08],sat:.85,zenith:'#010208',horizon:'#04050c',stars:1.7,cloud:0})}
};
export const PLAY=16;
// Where the sun stands next to the giant, t seconds after the start of a dark noon.
export function sunAt(t,r){const k=[[0,r+.12],[3.5,r-.015],[12.5,-(r-.015)],[16,-(r+.12)]];for(let i=1;i<4;i++)if(t<=k[i][0]){const[a,u]=k[i-1],[b,v]=k[i];return u+(v-u)*(t-a)/(b-a)}return k[3][1]}
const side=V(0,1,0).cross(GIANT).normalize();
export const sunDir=off=>GIANT.clone().multiplyScalar(Math.cos(off)).addScaledVector(side,Math.sin(off));
export function mix(a,b,k){const o={};for(const i in a){const p=a[i],q=b[i];o[i]=typeof p=='number'?p+(q-p)*k:Array.isArray(p)?p.map((v,j)=>v+(q[j]-v)*k):p.isVector3?p.clone().lerp(q,k).normalize():'#'+C(p).lerp(C(q),k).getHexString()}return o}

function makeSky(){const u={zen:{value:C()},hor:{value:C()},gd:{value:GIANT},gr:{value:.17},sun:{value:V()},sunShow:{value:1},giant:{value:1},moon:{value:1},ring:{value:0},stars:{value:0},cloud:{value:0},cc:{value:C()},t:{value:0},flash:{value:0}};
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:u,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+`
  uniform vec3 zen,hor,gd,sun,cc;uniform float gr,sunShow,giant,moon,ring,stars,cloud,t,flash;varying vec3 v;
  void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(hor,zen,pow(min(1.,y*1.6),.55));
    float a=acos(clamp(dot(d,gd),-1.,1.)),inside=smoothstep(gr*1.004,gr*.996,a)*step(.001,giant);
    vec3 q=d*190.;vec3 i=floor(q);float h=hs(i);c+=vec3(.9,.93,1.)*stars*step(.993,h)*smoothstep(.5,.08,length(fract(q)-.5))*(.25+.75*hs(i+3.))*(1.-inside);
    float sa=acos(clamp(dot(d,sun),-1.,1.));c+=sunShow*(1.-inside)*(vec3(1.,.96,.85)*smoothstep(.017,.013,sa)*3.+vec3(1.,.82,.55)*pow(max(dot(d,sun),0.),60.)*.35*smoothstep(0.,gr*.3,acos(clamp(dot(sun,gd),-1.,1.))-gr*.7));
    if(inside>0.){vec3 x=normalize(cross(vec3(.18,1.,0.),gd)),up=cross(gd,x);vec2 p=vec2(dot(d,x),dot(d,up))/sin(gr);float z=sqrt(max(0.,1.-dot(p,p)));vec3 s=vec3(p,z);
      float la=s.y+.018*sin(s.x*9.+s.y*30.)+.05*(fb(vec3(s.x*3.+2.,s.y*14.,z*2.))-.5);float b=fb(vec3(la*7.5,3.,1.)),e=fb(vec3(s.x*2.4+b*2.,la*26.,5.));
      vec3 k=mix(vec3(.95,.91,.82),vec3(.74,.52,.33),smoothstep(.44,.6,b));k=mix(k,vec3(.98,.96,.9),smoothstep(.5,.7,e)*.7);k*=.6+.4*pow(z,.5);
      vec3 n=normalize(x*p.x+up*p.y-gd*z);float lit=smoothstep(-.12,.35,dot(n,sun));float day=smoothstep(.15,.75,dot(zen,vec3(.3,.6,.1))*2.);
      vec3 body=mix(k*(.025+.74*lit)*(1.-min(1.,ring)*.98),c*.8+k*lit*.6,day);if(ring<=0.&&sunShow>0.&&lit<.05)body=mix(body,c,day);
      c=mix(c,body,inside*giant*smoothstep(-.02,.1,d.y));}
    float rim=a-gr;c+=vec3(1.,.36,.14)*ring*giant*(exp(-abs(rim)*260.)*1.5+exp(-max(rim,0.)*22.)*.22*step(0.,rim))*(.75+.5*fb(d*14.));
    vec3 md=normalize(gd+vec3(.07,.055,.02)*gr*5.);float ma=acos(clamp(dot(d,md),-1.,1.));c=mix(c,vec3(1.,.82,.22)*(.85+.15*fb(d*900.)),moon*smoothstep(.0135,.0115,ma));
    float cl=fb(vec3(d.xz/(y+.18)*1.3+t*.006,3.)+vec3(t*.004,0.,0.));c=mix(c,cc,smoothstep(.72-cloud*.45,.95-cloud*.4,cl)*min(1.,cloud*1.4)*smoothstep(0.,.18,y));
    c+=vec3(.75,.75,.9)*flash*(.4+fb(d*3.));c=mix(c,hor,smoothstep(.04,-.04,d.y));gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});const o=new T.Mesh(new T.SphereGeometry(3000,48,32),m);o.frustumCulled=false;o.renderOrder=-1;return{o,u}}

// Rain (lines) and flying things (points) in a box that follows the view.
function falling(n,lines,R){const p=new Float32Array(n*(lines?6:3)),e=new Float32Array(n*(lines?2:1));for(let i=0;i<n;i++){const x=R(),y=R(),z=R();for(let k=0;k<(lines?2:1);k++){p.set([x,y,z],i*(lines?6:3)+k*3);e[i*(lines?2:1)+k]=k}}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('end',new T.BufferAttribute(e,1));
  const u={mid:{value:V()},box:{value:V(1,1,1)},fall:{value:0},drift:{value:0},slant:{value:0},len:{value:1},size:{value:2},col:{value:C()},op:{value:1}};
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`attribute float end;uniform vec3 mid,box;uniform float fall,drift,slant,len,size;void main(){vec3 q=position;q.y=fract(q.y-fall);q.x=fract(q.x+drift);vec3 w=mid+(q-vec3(.5,0.,.5))*box*vec3(2.,1.,2.);w+=vec3(-slant,1.,0.)*end*len;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);gl_PointSize=size;}`,fragmentShader:'uniform vec3 col;uniform float op;void main(){'+(lines?'':'if(length(gl_PointCoord-.5)>.5)discard;')+'gl_FragColor=vec4(col,op);}'});
  const o=lines?new T.LineSegments(g,m):new T.Points(g,m);o.frustumCulled=false;o.renderOrder=4;return{o,u,n,g}}

export function makeWeather(scene){const r=rng('weather'),sky=makeSky(),rain=falling(14000,true,r),bits=falling(5000,false,r);
  const bolt=new T.LineSegments(new T.BufferGeometry().setFromPoints(Array.from({length:40},()=>V(0,0,0))),new T.LineBasicMaterial({color:'#eef0ff',fog:false}));bolt.frustumCulled=false;bolt.visible=false;scene.add(sky.o,rain.o,bits.o,bolt);
  let fall=0,drift=0,t=0,next=2,flash=0;
  return{sky,step(dt,S,view,cam,looking,radius){t+=dt;
    const half=looking?70:view.half*1.3,high=looking?60:Math.max(30,view.half*1.2),mid=looking?cam.position.clone().setY(cam.position.y-10):V(view.x,0,view.z);
    fall+=dt*(looking?.9:.75);drift+=dt*S.wind*(S.rain?.015:.05);
    for(const[k,p]of[[S.rain,rain],[S.flake,bits]]){p.o.visible=k>.01;p.g.setDrawRange(0,Math.floor(p.n*Math.min(1,k))*(p===rain?2:1));p.u.mid.value.copy(mid);p.u.box.value.set(half,high,half)}
    rain.u.fall.value=fall;rain.u.drift.value=drift;rain.u.slant.value=Math.min(1.2,S.wind*.12);rain.u.len.value=looking?1.6:view.half*.045;rain.u.col.value.set(S.rainC);rain.u.op.value=.42;
    bits.u.fall.value=fall*(S.rain?.35:.08);bits.u.drift.value=drift*1.6;bits.u.size.value=looking?3:2.6;bits.u.col.value.set(S.flakeC);bits.u.op.value=.85;
    if(S.flash>.5){next-=dt;if(next<0){next=1.5+r()*4;flash=1;const p=bolt.geometry.attributes.position;let x=view.x+(r()-.5)*half*1.5,z=view.z-half*(.2+r()*.6),y=looking?900:half*1.6;for(let i=0;i<20;i++){p.setXYZ(i*2,x,y,z);x+=(r()-.5)*y*.14;z+=(r()-.5)*y*.08;y*=i==19?0:.86;p.setXYZ(i*2+1,x,y,z)}p.needsUpdate=true}}else flash=0;
    flash=Math.max(0,flash-dt*4);bolt.visible=flash>.3;
    const u=sky.u;sky.o.visible=looking;sky.o.position.copy(cam.position);u.zen.value.set(S.zenith);u.hor.value.set(S.horizon);u.sun.value.copy(S.sun);u.sunShow.value=S.sunShow;u.giant.value=S.giant;u.moon.value=S.moon;u.ring.value=S.ring;u.stars.value=S.stars;u.cloud.value=S.cloud;u.cc.value.set(S.cloudC);u.t.value=t*(1+S.wind);u.gr.value=radius;u.flash.value=flash*.5;
    return flash}}}
