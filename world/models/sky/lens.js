// From Mossmere (https://github.com/emollick/mossmere), MIT License, see MOSSMERE-LICENSE.txt. Changed: sizes in metres, instancing.
import * as T from '../lib/three.min.js'
import { vec,clamp,smooth } from '../lib/small.js'

// A single optical system is shared between the valley, every dollhouse and
// the cavern. Its scene-linear plate keeps the radiance of lanterns and sparks.
export function makeLens(renderer,scene,defaultCamera,soft){
  const hdr=!soft&&renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,samples:soft?0:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  const diffusion=new T.WebGLRenderTarget(1,1)
  const bloom=new T.WebGLRenderTarget(1,1)
  const plate=new T.Scene(), eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const shader=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader,fragmentShader:'varying vec2 v;\n'+fragmentShader})
  const lightMap=shader({image:{value:target.texture},stepUV:{value:new T.Vector2()},first:{value:true}},`
    uniform sampler2D image;
    uniform vec2 stepUV;
    uniform bool first;
    void main(){
      vec3 sum=vec3(0.);
      for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
        vec2 n=vec2(float(i),float(j));
        vec3 p=texture2D(image,v+n*stepUV).rgb;
        float bright=max(p.r,max(p.g,p.b));
        float factor=first?smoothstep(.43,1.,bright):1.;
        sum+=min(p,vec3(1.6))*factor*exp(-.36*dot(n,n));
      }
      gl_FragColor=vec4(sum*.121,1.);
    }`)
  const u={
    projection:{value:new T.Vector4()},plate:{value:target.texture},depth:{value:target.depthTexture},pixel:{value:new T.Vector2()},radius:{value:1},edge:{value:1},
    light:{value:1},sky:{value:null},scatter:{value:diffusion.texture},halo:{value:bloom.texture},
    eyeToWorld:{value:new T.Matrix4()},clock:{value:0},altitude:{value:15},cloudiness:{value:0},outside:{value:false},haze3:{value:new T.Vector3()},gain:{value:new T.Vector3(1,1,1)},sat:{value:1},paint:{value:0},mist:{value:0},mistC:{value:new T.Color()},wind:{value:1},gust:{value:0}
  }
  const pass=shader(u,`
    uniform sampler2D plate,depth,scatter,halo,sky;
    uniform vec2 pixel;
    uniform float radius,edge,light,altitude,clock,cloudiness;
    uniform mat4 eyeToWorld;
    uniform vec4 projection;
    float distanceAt(float z){
      return projection.w>.5 ? (projection.x*projection.y)/(projection.y-z*(projection.y-projection.x)) :
        mix(projection.x,projection.y,z);
    }
    uniform bool outside;
    uniform vec3 haze3,gain,mistC;uniform float sat,paint,mist,wind,gust;
    float occ(float z,vec2 offset){
      float dz=z-distanceAt(texture2D(depth,v+offset).x);
      return smoothstep(.08,.5,dz)*(1.-smoothstep(.8,4.5,dz));
    }
    void main(){
      vec3 c=texture2D(plate,v).rgb;
      if(paint>.5){ // brush marks: the calmest of eight sectors around each point
        float R=max(2.,radius*.36);float best=1e9;vec3 pick=c;
        for(int s=0;s<8;s++){float a0=float(s)*.7854;vec3 m=vec3(0.),q2=vec3(0.);for(int i=0;i<3;i++)for(int j=0;j<3;j++){float a=a0+float(j-1)*.3,d=R*(.34+.33*float(i));vec3 k=min(texture2D(plate,v+pixel*vec2(cos(a),sin(a))*d).rgb,vec3(2.));m+=k;q2+=k*k;}m/=9.;q2=q2/9.-m*m;float e=q2.r+q2.g+q2.b;if(e<best){best=e;pick=m;}}
        float g=fract(sin(dot(floor(gl_FragCoord.xy/2.),vec2(12.99,78.23)))*43758.5);c=pick*(.97+.06*g);}
      float rawZ=texture2D(depth,v).x;
      float z=distanceAt(rawZ);
      bool photo=projection.w>.5;
      vec2 q=(v-.5)*vec2(1.,1.35);
      float o=0.;
      vec2 dir=vec2(1.,0.);
      for(int i=0;i<12;i++){
        dir=mat2(-.737,.676,-.676,-.737)*dir;
        o+=occ(z,pixel*dir*radius*(.16+.095*float(i)));
      }
      // A tilted plane of sharpest focus. Keep individual moving figurines
      // sharp in the middle, and let lamp highlights form soft discs nearby.
      float defocus=abs((z-projection.z)/altitude);
      float blur=edge*max(smoothstep(.32,1.38,defocus)*.97,
          smoothstep(.29,.78,abs(q.y)*.89+q.x*q.x*.52));
      if(photo){
        float focus=abs(projection.z-z)/max(.5,z);
        blur=edge*(.48*smoothstep(.42,1.26,focus)+.19*smoothstep(.43,.79,length(q)));
        if(z>72.)blur*=.28;
      }
      vec3 b=c*1.9;
      dir=vec2(1.,0.);
      for(int i=0;i<12;i++){
        dir=mat2(-.737,.676,-.676,-.737)*dir;
        b+=texture2D(plate,v+dir*pixel*blur*(1.1+.37*float(i))).rgb;
      }
      c=mix(c,b/13.9,min(1.,blur*1.58));
      vec3 soften=(texture2D(plate,v+pixel*vec2(.63,0.)).rgb+texture2D(plate,v-pixel*vec2(.63,0.)).rgb+texture2D(plate,v+pixel*vec2(0.,.63)).rgb+texture2D(plate,v-pixel*vec2(0.,.63)).rgb)*.25;
      c=mix(c,soften,.165*(1.-min(blur*1.7,1.)));
      c*=1.-min(.6,.066*o);
      if(outside&&rawZ<.99999){
        vec4 hit=eyeToWorld*vec4(vec3(v,rawZ)*2.-1.,1.);
        vec3 world=hit.xyz/hit.w;
        vec2 position=world.xz+world.y*vec2(.48,.25);
        vec2 drift=vec2(-.0041,.0016)*clock*wind;
        float shade=texture2D(sky,position*.0035+drift).r*.74+texture2D(sky,position*.011+drift*1.68).r*.26;
        float cover=smoothstep(.42,.68,shade+.07*cloudiness);
        float sun=light*(1.-cloudiness*.79);
        float wisp=texture2D(sky,world.xz*.0009+drift*2.).r*.75+texture2D(sky,world.xz*.0041-drift*3.).r*.25;
        float top=4.5+(wisp-.5)*15.;
        c*=mix(vec3(1.07,1.05,1.02),vec3(.76,.82,.94),cover*sun);
        // Warm scattering into the cool shadow of the ridge.
        float haze=pow(max(0.,1.-1.27*length(v-vec2(.11,1.06))),3.);
        float beam=.74+.14*sin(v.x*18.-v.y*7.)+.07*sin(v.x*43.+v.y*22.);
        c+=haze3*haze*sun*beam;
        c+=vec3(.009,.007,.004)*sun;
        c*=1.+gust*(smoothstep(.45,.7,texture2D(sky,world.xz*vec2(.0045,.009)-vec2(clock*.13,clock*.025)).r)*.48-.11);
        c=mix(c,mistC,min(.66,mist*(1.-smoothstep(top-6.,top+3.,world.y))*(.45+.55*smoothstep(.34,.66,wisp))*(1.-smoothstep(900.,1150.,length(world.xz)))));
      }
      vec3 glow=texture2D(scatter,v).rgb*.13+texture2D(halo,v).rgb*.39;
      c+=glow*mix(.91,.36,light)*vec3(1.,.91,.79);
      float lum=dot(c,vec3(.213,.715,.072));
      c=mix(vec3(lum),c,sat)*gain;
      c*=vec3(1.071,1.045,1.046);
      c+=vec3(.001,.003,.009)*(1.-smoothstep(.0,.12,lum));
      c*=1.+.118*smoothstep(.12,.54,lum);
      c*=1.04-.315*smoothstep(.36,.8,length(q));
      c=pow(max(c,vec3(0.)),vec3(1.078,1.066,1.055));
      // Compress the brightest highlights without reducing the midtones.
      c=min(c,.78)+.22*(1.-exp(-max(c-.78,vec3(0.))/.22));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`)
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),pass);plate.add(screen)
  return (night,enabled=1,look,subject=scene,camera=defaultCamera)=>{u.haze3.value.fromArray(look.haze);u.gain.value.fromArray(look.gain);u.sat.value=look.sat;u.paint.value=look.paint;
    u.projection.value.set(camera.near,camera.far,camera.userData.focus||50,camera.isPerspectiveCamera?1:0)
    const w=renderer.domElement.width,h=renderer.domElement.height
    if(target.width!==w||target.height!==h){
      target.setSize(w,h)
      diffusion.setSize(Math.ceil(w/4),Math.ceil(h/4))
      bloom.setSize(Math.ceil(w/10),Math.ceil(h/10))
    }
    const air=subject.userData.air
    u.outside.value=!!air;u.sky.value=air?.billow.value||null
    u.clock.value=air?.time.value||0;u.mist.value=air?.mist.value||0;u.mistC.value.set(air?.mistC||'#ffffff');u.wind.value=air?.wind||1;u.gust.value=air?.gust||0;u.cloudiness.value=air?.cloud||0
    u.eyeToWorld.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    u.pixel.value.set(1/w,1/h);u.radius.value=clamp(h/camera.top*.3,3,18)
    u.edge.value=enabled*clamp(h/935,.74,1.34);u.light.value=1-night;u.altitude.value=camera.top
    renderer.setRenderTarget(target);renderer.render(subject,camera)
    const l=lightMap.uniforms
    screen.material=lightMap
    l.image.value=target.texture;l.first.value=true;l.stepUV.value.set(1.53/w,1.53/h)
    renderer.setRenderTarget(diffusion);renderer.render(plate,eye)
    l.image.value=diffusion.texture;l.first.value=false;l.stepUV.value.set(7.6/w,7.6/h)
    renderer.setRenderTarget(bloom);renderer.render(plate,eye)
    screen.material=pass;renderer.setRenderTarget(null);renderer.render(plate,eye)
  }
}
