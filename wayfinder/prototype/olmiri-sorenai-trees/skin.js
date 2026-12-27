// PROTOTYPE, throwaway. One material for all things, with noise in the colour and the surface: wrinkles, bark, or scales.
import*as T from'./three.min.js';
export const U={uT:{value:0},uN:{value:0}}; // time, night 0..1
export const NOISE=`
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*8.7)*.08;}
vec3 bump2(vec3 P,vec3 N,float u,float v){vec3 x=dFdx(P),y=dFdy(P),a=cross(y,N),b=cross(N,x);float d=dot(x,a);vec3 g=sign(d)*(u*a+v*b);return normalize(abs(d)*N-g);}
float wrk(vec3 p){float a=fb(p),b=1.-abs(2.*fb(p*2.7+a*2.)-1.);return a*.6+b*b*b*.7;}
vec2 cel(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(x,y,z),o=.5+.36*(vec3(hs(i+g+.5),hs(i+g+7.3),hs(i+g+3.7))*2.-1.);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}
float scl(vec3 p){vec2 c=cel(p);return smoothstep(0.,.22,c.y)*.75+.25*(1.-c.x);}`;
// skin {f:[x,y,z] fineness, a: depth in metres, dark, scale: true for scales}; glow: emissive that follows the night
export function std(o={},skin,glow){const m=new T.MeshStandardMaterial({roughness:.9,metalness:0,...o});if(skin)m.vertexColors=true;const S=skin?{uF:{value:new T.Vector3(...skin.f)},uA:{value:skin.a},uDk:{value:skin.dark??.5}}:{};if(glow)Object.assign(S,glow.u);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,S);
    s.vertexShader='varying vec3 vWp;'+(skin?'attribute vec3 rest;varying vec3 vRs;':'')+'\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 w_=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w_=instanceMatrix*w_;
      #endif
      vWp=(modelMatrix*w_).xyz;${skin?'vRs=rest;':''}`);
    let f='varying vec3 vWp;uniform float uT,uN;'+(skin?'varying vec3 vRs;uniform vec3 uF;uniform float uA,uDk;':'')+(glow?glow.head:'')+NOISE+'\n'+s.fragmentShader;
    if(skin)f=f.replace('#include <color_fragment>',skin.scale?`#include <color_fragment>
      float hd_=smoothstep(uF.y-.06,uF.y+.03,vRs.y),fc_=smoothstep(-.09,.05,vRs.z);float kk=mix(1.,mix(2.,mix(2.75,2.05,smoothstep(uF.y+.15,uF.y+.2,vRs.y)),fc_),hd_),l_=log2(kk)*1.5,l0=floor(l_),lt=smoothstep(.3,.7,fract(l_));float hh=0.,hu=0.,hv=0.,am=mix(1.,.65,hd_*fc_),fs=0.;for(int i=0;i<2;i++){float wt=i==0?1.-lt:lt;if(wt<.01)continue;vec3 q_=vRs*vec3(1.,.82,1.)*uF.x*exp2((l0+float(i))/1.5);float px_=max(length(dFdx(q_)),length(dFdy(q_))),fd=1.-smoothstep(.15,.8,px_);if(fd>0.){float h_=scl(q_);hh+=wt*h_*fd+wt*.7*(1.-fd);hu+=wt*(scl(q_+dFdx(q_))-h_)*fd*am;hv+=wt*(scl(q_+dFdy(q_))-h_)*fd*am;}else hh+=wt*.7;}float fd=am;diffuseColor.rgb*=mix(1.,.5+.62*hh,uDk*fd)*(.86+.28*fb(vRs*9.));`
      :`#include <color_fragment>
      float px_=max(length(dFdx(vRs*uF)),length(dFdy(vRs*uF))),fd=1.-smoothstep(.07,.45,px_);float w1=mix(.47,fb(vRs*uF),1.-smoothstep(.5,2.,px_)),w2=1.-abs(2.*fb(vRs*uF*2.7+w1*2.)-1.),hh=0.,hu=0.,hv=0.;if(fd>0.){vec3 q=vRs*uF;hh=wrk(q);hu=(wrk(q+dFdx(q))-hh)*fd;hv=(wrk(q+dFdy(q))-hh)*fd;}diffuseColor.rgb*=mix(1.,.45+.9*w1,uDk)*mix(1.,1.15-.75*pow(w2,5.),uDk*fd);`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=bump2(-vViewPosition,normal,-hu*uA,-hv*uA);');
    if(glow)f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+glow.body);
    s.fragmentShader=f};m.customProgramCacheKey=()=>(skin?(skin.scale?'c':'s'):'')+(glow?glow.k:'')+(m.transparent?'t':'');return m}
