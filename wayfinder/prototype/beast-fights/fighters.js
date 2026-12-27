// PROTOTYPE, throwaway. Small people with moving legs and arms. Metres. A person looks to +x; its direction is (cos a, -sin a), as for the beasts.
import*as T from'./three.min.js';import{V,cyl,ball,Bake,Q,Z1,X1,Y1}from'./models.js';import{std}from'./skin.js';import{rng}from'./small.js';
const PI=Math.PI,M=new T.Matrix4,R=new T.Matrix4,q=new T.Quaternion,e=new T.Euler,ONE=V(1,1,1),C=new T.Color,HIDE=new T.Matrix4().makeTranslation(0,-9999,0);
const soldier=()=>{const b=new Bake;b.add(cyl(.2,.3,.62,8),'#ffffff',0,1.02,0);b.add(cyl(.17,.22,.34,8),'#9aa1a6',0,1.36,0,undefined,1,1,1.35);b.add(ball(.13,1),'#caa58c',.02,1.65,0);b.add(cyl(.05,.17,.2,8),'#8b9298',0,1.78,0);b.add(cyl(.17,.18,.06,8),'#7c8389',0,1.67,0);return b.geo()};
const knight=()=>{const b=new Bake;b.add(cyl(.24,.2,.42,8),'#c6ccd2',0,1.3,0,undefined,1,1,1.35);b.add(cyl(.22,.34,.4,8),'#b4bbc2',0,.95,0);b.add(ball(.16,1),'#c9cfd5',0,1.68,0,undefined,1,1.2,1);b.box('#22262b',.13,1.7,0,.06,.04,.2);for(const s of[-1,1])b.add(ball(.14,1),'#d5dade',0,1.46,s*.29);b.box('#ffffff',-.25,.98,0,.05,1.1,.62,Q(Z1,-.12));b.add(cyl(.02,.09,.36,6),'#ffffff',-.08,1.98,0,Q(Z1,.5));return b.geo()};
const player=()=>{const b=new Bake;b.add(cyl(.18,.34,1.0,8),'#ffffff',0,.85,0);b.add(cyl(.17,.2,.3,8),'#ffffff',0,1.36,0,undefined,1,1,1.3);b.add(ball(.14,1),'#caa58c',.02,1.65,0);b.add(ball(.17,1),'#5a4030',-.05,1.68,0);return b.geo()};
const limb=(c,l,a,b)=>new Bake().add(cyl(a,b,l,6),c,0,-l/2,0).geo();
const sword=()=>{const b=new Bake,s=new T.Shape;s.moveTo(0,-.11);s.lineTo(1.55,-.09);s.lineTo(1.85,0);s.lineTo(1.55,.09);s.lineTo(0,.11);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}).translate(.2,0,-.015);b.add(g,'#f2f6fa',0,-.62,0);b.box('#c9a24a',.17,-.62,0,.06,.44,.07);b.box('#3a2a24',0,-.62,0,.3,.05,.05);return b.geo()};
const spear=()=>{const b=new Bake;b.add(cyl(.022,.022,2.6,5),'#7a5a3c',.5,-.62,0,Q(Z1,PI/2));b.add(new T.ConeGeometry(.06,.34,4),'#e3e8ec',1.95,-.62,0,Q(Z1,-PI/2));return b.geo()};
const horn=()=>new Bake().add(cyl(.03,.17,.95,8),'#d9b25c',.42,-.55,0,Q(Z1,PI/2+.15)).geo();
const stick=()=>new Bake().add(cyl(.02,.03,.5,5),'#c8b48a',.25,-.62,0,Q(Z1,PI/2)).geo();
const KIND={soldier:[soldier,spear,'#5d564e'],knight:[knight,sword,'#aeb5bc'],horn:[player,horn,'#6d5a44'],drum:[player,stick,'#6d5a44'],pilgrim:[player,stick,'#6d5a44']};
export class Crowd{constructor(k,n){const[body,arm,leg]=KIND[k];this.k=k;this.n=n;this.o=new T.Group;const mk=(g,m,c)=>{const o=new T.InstancedMesh(g,m,c);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;this.o.add(o);return o},v=k=='knight'?std({vertexColors:true,metalness:.65,roughness:.32}):std({vertexColors:true});
    this.body=mk(body(),v,n);this.legs=mk(limb(leg,.86,.09,.075),v,n*2);this.arms=mk(limb(k=='soldier'?'#8b9298':leg,.64,.065,.055),v,n*2);this.w=mk(arm(),k=='knight'?std({vertexColors:true,metalness:.85,roughness:.16,emissive:'#9fd0ff',emissiveIntensity:.22}):std({vertexColors:true,metalness:k=='horn'?.6:0,roughness:.5}),n)}
  // ps: the people of this kind
  draw(ps,t){ps.forEach((p,i)=>{if(p.gone){for(const m of[this.body,this.w])m.setMatrixAt(i,HIDE);for(const m of[this.legs,this.arms]){m.setMatrixAt(i*2,HIDE);m.setMatrixAt(i*2+1,HIDE)}return}
      const run=p.v>.2?Math.min(1.05,.35+p.v*.14):0,ph=p.d*(p.v>3?2.6:3.4)+p.r*9,down=p.down||0,kn=p.kneel||0;let y=p.y-.38*kn+Math.abs(Math.sin(ph))*.05*(run>0);
      e.set(0,p.a,0);R.compose(V(p.x,y,p.z),q.setFromEuler(e),ONE);if(down||p.spin){R.multiply(M.makeTranslation(0,.16*down,0));R.multiply(M.makeRotationZ((p.back?1:-1)*PI/2*down+(p.spin||0)))}else if(kn)R.multiply(M.makeRotationZ(-.35*kn));else if(run)R.multiply(M.makeRotationZ(-.05*p.v*.5));
      this.body.setMatrixAt(i,R);
      const put=(m,j,x,y,z,a,b=0)=>{M.makeRotationFromEuler(e.set(b,0,a)).setPosition(x,y,z).premultiply(R);m.setMatrixAt(j,M)};
      for(const s of[0,1]){const z=s?.12:-.12,sw=Math.sin(ph+s*PI)*run;put(this.legs,i*2+s,0,.88,z,kn?(s?1.2:-.7)*kn:down?(s?.2:-.15):sw)}
      let A=p.k=='horn'?1.75:.95+.05*Math.sin(t*1.3+p.r*9),L=.25;if(run)A=.7+.25*Math.sin(ph),L=-Math.sin(ph)*run;if(p.play){if(p.k=='drum'){const b=t*p.play+p.r;A=.8+1.1*Math.abs(Math.sin(b*PI/2));L=.8+1.1*Math.abs(Math.cos(b*PI/2))}else A=2+.05*Math.sin(t*7),L=1.8}
      if(p.hit!==undefined){const f=p.hit;A=f<.5?.9+4*f:2.9-(f-.5)*7;L=A*.9}if(p.cheer)A=2.6+.3*Math.sin(t*5+p.r*7),L=.4;if(kn)A=.4,L=.9*kn;if(down)A=1.8*p.r+.6,L=2.2-p.r;
      put(this.arms,i*2,0,1.43,.26,A);put(this.arms,i*2+1,0,1.43,-.26,L);if(p.lost)this.w.setMatrixAt(i,HIDE);else put(this.w,i,0,1.43,.26,A)});
    for(const m of this.o.children){m.count=m===this.legs||m===this.arms?ps.length*2:ps.length;m.instanceMatrix.needsUpdate=true}}
  paint(ps){ps.forEach((p,i)=>this.body.setColorAt(i,C.set(p.c)));this.body.instanceColor.needsUpdate=true}}
