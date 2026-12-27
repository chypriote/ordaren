// PROTOTYPE, throwaway. One material for all things, with three extras: wrinkles, glowing cracks, and the grey air near Ur.
import*as T from'./three.min.js';
export const U={uT:{value:0},uGrey:{value:new T.Vector4(0,0,0,0)},uDim:{value:new T.Vector4(0,0,1,0)},uG2:{value:new T.Vector4(0,0,1,0)}}; // x, z, radius, strength
export const NOISE=`
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*8.7)*.08;}
float cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(hs(vec3(i+g,1.)),hs(vec3(i+g,7.)));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
vec3 bump2(vec3 P,vec3 N,float u,float v){vec3 x=dFdx(P),y=dFdy(P),a=cross(y,N),b=cross(N,x);float d=dot(x,a);vec3 g=sign(d)*(u*a+v*b);return normalize(abs(d)*N-g);}
vec3 bump(vec3 P,vec3 N,float h){return bump2(P,N,dFdx(h),dFdy(h));}
float wrk(vec3 p){float a=fb(p),b=1.-abs(2.*fb(p*2.7+a*2.)-1.);return a*.6+b*b*b*.7;}`;
// skin: {f:[x,y,z] how fine the wrinkles are, a: depth in metres, dark: 0..1, glow: colour, crack: 0..1}
export function std(o={},skin,ground){const m=new T.MeshStandardMaterial({roughness:.9,metalness:0,...o});if(skin)m.vertexColors=true;const S=skin&&{uF:{value:new T.Vector3(...skin.f)},uA:{value:skin.a},uDk:{value:skin.dark??.5},uGl:{value:new T.Color(skin.glow||'#000')},uCr:{value:skin.crack||0}};m.userData.s=S;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,S,ground?.uniforms);
    s.vertexShader='varying vec3 vWp;'+(skin?'attribute vec3 rest;varying vec3 vRs;':'')+'\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 w_=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w_=instanceMatrix*w_;
      #endif
      vWp=(modelMatrix*w_).xyz;${skin?'vRs=rest;':''}`);
    let f='varying vec3 vWp;uniform float uT;uniform vec4 uGrey,uDim,uG2;'+(skin?'varying vec3 vRs;uniform vec3 uF,uGl;uniform float uA,uDk,uCr;':'')+(ground?ground.head:'')+NOISE+'\n'+s.fragmentShader;
    if(skin)f=f.replace('#include <color_fragment>',`#include <color_fragment>
      float px_=max(length(dFdx(vRs*uF)),length(dFdy(vRs*uF))),fd=1.-smoothstep(.07,.45,px_);float w1=mix(.47,fb(vRs*uF),1.-smoothstep(.5,2.,px_)),w2=1.-abs(2.*fb(vRs*uF*2.7+w1*2.)-1.),hh=0.,hu=0.,hv=0.;if(fd>0.){vec3 q=vRs*uF;hh=wrk(q);hu=(wrk(q+dFdx(q))-hh)*fd;hv=(wrk(q+dFdy(q))-hh)*fd;}diffuseColor.rgb*=mix(1.,.45+.9*w1,uDk)*mix(1.,1.15-.75*pow(w2,5.),uDk*fd);`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=bump2(-vViewPosition,normal,-hu*uA,-hv*uA);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(uCr>0.){float k=1.-abs(2.*fb(vRs*uF*.8+9.)-1.);k=smoothstep(.93,.995,k)*uCr;totalEmissiveRadiance+=uGl*k*(.25+.75*fd)*(1.6+.5*sin(uT*2.+vRs.x*.1));}`);
    if(ground)f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+ground.color).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=bump(-vViewPosition,normal,gh);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ge;');
    f=f.replace('#include <fog_fragment>',`#include <fog_fragment>
      if(uDim.w>0.)gl_FragColor.rgb*=1.-uDim.w*(1.-smoothstep(.35,1.1,distance(vWp.xz,uDim.xy)/uDim.z+.12*sin(vWp.x*.013)*cos(vWp.z*.011)));
      if(uG2.w>0.){float g=(1.-smoothstep(uG2.z*.7,uG2.z,distance(vWp.xz,uG2.xy)))*uG2.w;gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11)))*.85+.03,g);}
      if(uGrey.w>0.){float g=(1.-smoothstep(uGrey.z*.55,uGrey.z,distance(vWp.xz,uGrey.xy)+30.*sin(atan(vWp.z-uGrey.y,vWp.x-uGrey.x)*5.)*.4))*uGrey.w;gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11)))*.92+.05,g);}`);
    s.fragmentShader=f};m.customProgramCacheKey=()=>(skin?'s':'')+(ground?'g':'')+(m.transparent?'t':'');return m}
