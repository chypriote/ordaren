// PROTOTYPE, throwaway. The moon view: the ground pictures of the globe on a ball, and the seven on it, much too large.
import*as T from'./three.min.js';import{V}from'./sdf.js';import{NOISE,U}from'./skin.js';import{Clouds,heap}from'./effects.js';import{BEASTS}from'./beasts.js';import{PLACES}from'./places.js';
const D=Math.PI/180,R=100;export const dir=(lo,la)=>V(Math.cos(lo*D)*Math.cos(la*D),Math.sin(la*D),-Math.sin(lo*D)*Math.cos(la*D));
export function makeMoon(ren,labels,go){const sc=new T.Scene;sc.background=new T.Color('#0c1014');const sun=new T.DirectionalLight('#fff2dc',3.1),am=new T.HemisphereLight('#c9d6e6','#6a5b48',1.15);sc.add(sun,sun.target,am);
  const un={uGh:{value:V()},uGa:{value:0},uLe:{value:V()},uLa:{value:0}};
  const mat=new T.MeshStandardMaterial({roughness:1,color:'#8d8a84',envMapIntensity:0});new T.TextureLoader().load('moon.jpg',t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=T.RepeatWrapping;mat.map=t;mat.color.set('#fff');mat.needsUpdate=true});
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,un,U);s.vertexShader='varying vec3 vD;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvD=normalize(position);');s.fragmentShader='varying vec3 vD;uniform vec3 uGh,uLe;uniform float uGa,uLa,uT;'+NOISE+'\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #ifdef USE_MAP
    vec2 q=vMapUv;float dl=acos(clamp(dot(vD,uLe),-1.,1.)),kl=uLa*(1.-smoothstep(.0,.095,dl));
    if(kl>0.){vec2 w=vec2(ns(vec3(vD.xz*70.,uT*.9)),ns(vec3(vD.zy*70.+9.,uT*.8)))-.5;q+=w*.03*kl;q.y+=.012*kl*sin(dl*160.-uT*4.);}
    vec4 tx=texture2D(map,q);diffuseColor*=tx;if(kl>0.)diffuseColor.rgb+=vec3(.16,.13,.08)*kl*(.5+.5*sin(dl*160.-uT*4.));
    #endif
    float dg=acos(clamp(dot(vD,uGh),-1.,1.));float kg=uGa*(1.-smoothstep(.085,.155,dg+.02*sin(atan(vD.y-uGh.y,vD.z-uGh.z)*6.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*.75,kg);`)};
  const ball=new T.Mesh(new T.SphereGeometry(R,160,80),mat);sc.add(ball);
  const B=BEASTS.map((b,i)=>{const g=new T.Group,n=dir(...b.moon);g.position.copy(n).multiplyScalar(R-.1);const north=V(0,1,0).addScaledVector(n,-n.y).normalize(),east=V().crossVectors(north,n).normalize();g.matrixAutoUpdate=false;g.matrix.makeBasis(east,n,V().crossVectors(east,n)).setPosition(g.position);sc.add(g);return{b,g,n,o:null}});
  const ring=(c,r0=.94)=>new T.Mesh(new T.RingGeometry(r0,1,72).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
  const uR=[0,1,2,3].map(()=>{const m=ring('#fff3d0',.95);B[3].g.add(m);return m}),qR=[0,1,2].map(()=>{const m=ring('#ff9a5a',.9);B[6].g.add(m);return m});
  const gc=document.createElement('canvas');gc.width=gc.height=128;{const g=gc.getContext('2d'),k=g.createRadialGradient(64,64,0,64,64,64);k.addColorStop(0,'rgba(225,235,255,1)');k.addColorStop(.3,'rgba(190,212,255,.45)');k.addColorStop(1,'rgba(170,200,255,0)');g.fillStyle=k;g.fillRect(0,0,128,128)}const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(gc),blending:T.AdditiveBlending,transparent:true,depthWrite:false}));halo.scale.setScalar(26);halo.position.y=7;B[1].g.add(halo); // the light of a flash
  const pale=new Clouds(heap(34,30,.8,18,3.2,'pale',1).map(p=>({...p,sh:p.sh+.35})),{lo:'#8d939b',hi:'#e6e8ea',al:.34,fr:9});pale.o.position.y=3.2;const drift=new T.Group;drift.add(pale.o);B[1].g.add(drift);
  labels.innerHTML='';const lab=(t,n,c,f)=>{const e=document.createElement(f?'button':'span');e.textContent=t;e.className=c;if(f)e.onclick=f;labels.append(e);return{e,n}};const LB=B.map((x,i)=>lab(x.b.n,x.n,'lb',()=>go(i))),LP=PLACES.map(p=>lab(p[0],dir(p[1],p[2]),'lp')),path={at:s=>({x:s,z:0,a:0})},fx=null,v=V();
  let next=0;const SCALE=[.016,.028,.06,.03,.033,.06,.04];
  return{sc,B,ball,un,step(t,dt,cam,ways,w,h){
      if(next<7){const x=B[next];x.o=new x.b.C(2);x.b.k=='zurragan'&&(x.o.rain.o.visible=false,x.o.cl.u.hi.value.set('#4a5157'));x.holder=new T.Group;x.holder.scale.setScalar(SCALE[next]);x.holder.add(x.o.root);x.g.add(x.holder);next++}
      sun.position.copy(cam.position).normalize().multiplyScalar(300).add(V(0,130,0)).addScaledVector(V().crossVectors(cam.position,V(0,1,0)).normalize(),190);
      const[wz,wu,wa]=ways;B.forEach((x,i)=>{const o=x.o;if(!o)return;const s=x.b.k=='issurit'?o.constructor.run(t):{s:t*x.b.v,hot:0};const c={s:s.s,hot:s.hot,t,dt,S:1,path,h:()=>0,cam,moon:true,near:true,way:x.b.k=='zurragan'?(wz==2?1:wz==1?2:0):0,look:0};
        x.holder.rotation.y=.5*Math.sin(t*.05+i*2)+(i==1?Math.PI:0);sc.updateMatrixWorld();o.update(c);o.root.position.set(0,i==1?o.y*(wz==2?.62:.75):0,0);
        if(i==1){o.cl.o.visible=wz!=1;o.nm.visible=wz==1&&o.flash(t)>.05;o.cl.u.al.value=wz==2?.34:.8;if(o.hit)o.hit.visible=false;halo.material.opacity=wz==1?.75*o.flash(t):0;drift.visible=wz==0;drift.position.x=26-(t*1.1)%52;pale.u.al.value=.34*Math.min(1,Math.sin(Math.PI*((t*1.1)%52)/52)*2.5);if(wz==0)pale.sort(cam);x.holder.position.x=wz==0?-8+(t*.45)%16:0}
        if(i==3){o.root.visible=wu==2;un.uGh.value.copy(x.n);un.uGa.value=wu==1?1:0;uR.forEach((m,k)=>{m.visible=wu==0;const f=1-((t*.16+k/4)%1);m.scale.setScalar(.3+9*f*f);m.position.y=.9+f*f*-.5+.4;m.material.opacity=Math.min(1,(1-f)*3)*.8*Math.min(1,f*5)})}
        if(i==4){un.uLe.value.copy(x.n);un.uLa.value=wa==0?1:0;o.root.visible=wa==2;}
        if(i==6)qR.forEach((m,k)=>{const f=(t*.35+k/3)%1;m.scale.setScalar(3+5.5*f);m.position.y=.5-f*.3;m.material.opacity=.7*(1-f)*Math.min(1,f*6)})});
      const put=(L,hgt,hide)=>{v.copy(L.n).multiplyScalar(R+hgt);const vis=v.dot(cam.position)>R*R*1.02;v.project(cam);const X=(v.x*.5+.5)*w,Y=(-v.y*.5+.5)*h;L.e.style.opacity=vis?(hide??1):0;L.e.style.pointerEvents=vis?'auto':'none';L.e.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-50%)`};
      LB.forEach((L,i)=>put(L,[11,10,4.5,6,6,8,7][i]*.2+.4,1));LB.forEach((L,i)=>{L.e.style.marginTop='22px'});LP.forEach(L=>put(L,.6,wu==1&&L.n.angleTo(B[3].n)<.15?0:.85))},get ready(){return next>=7}}}
