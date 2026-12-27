// PROTOTYPE, throwaway. Soft bodies: a distance function becomes a mesh with bones.
import*as T from'./three.min.js';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export const smax=(a,b,k)=>-smin(-a,-b,k);
export const ell=(x,y,z,cx,cy,cz,a,b,c)=>{x-=cx;y-=cy;z-=cz;const k=Math.hypot(x/a,y/b,z/c),g=Math.hypot(x/a/a,y/b/b,z/c/c);return k*(k-1)/(g||1e-6)};
// A limb from A (radius r) to B (radius s). f changes the radius along it: f(0..1, angle-free) in metres.
export const cap=(x,y,z,A,B,r,s,f)=>{const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2];let t=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz);t=t<0?0:t>1?1:t;return Math.hypot(px-bx*t,py-by*t,pz-bz*t)-(r+(s-r)*t+(f?f(t):0))};
const h3=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647-61);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295};
export const noise=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);x-=i;y-=j;z-=k;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);const l=(a,b,t)=>a+(b-a)*t;return l(l(l(h3(i,j,k),h3(i+1,j,k),x),l(h3(i,j+1,k),h3(i+1,j+1,k),x),y),l(l(h3(i,j,k+1),h3(i+1,j,k+1),x),l(h3(i,j+1,k+1),h3(i+1,j+1,k+1),x),y),z)};
export function meshOf({sdf:raw,box:[x0,y0,z0,x1,y1,z1],cell,bones,color,ao=1}){
  const sdf=(x,y,z)=>smax(raw(x,y,z),y0+cell*1.1-y,cell*2); // closes the soles
  const c=cell,B=4,nx=Math.ceil((x1-x0)/c/B)*B,ny=Math.ceil((y1-y0)/c/B)*B,nz=Math.ceil((z1-z0)/c/B)*B,X=nx+1,Y=ny+1,D=new Float32Array(X*Y*(nz+1)).fill(1e9),id=(i,j,k)=>i+X*(j+Y*k),live=[];
  for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){if(Math.abs(sdf(x0+(i+2)*c,y0+(j+2)*c,z0+(k+2)*c))>c*6)continue;live.push(i,j,k);for(let n=0;n<=B;n++)for(let m=0;m<=B;m++)for(let l=0;l<=B;l++){const q=id(i+l,j+m,k+n);if(D[q]>1e8)D[q]=sdf(x0+(i+l)*c,y0+(j+m)*c,z0+(k+n)*c)}}
  const at=new Map,P=[],F=[],E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  for(let b=0;b<live.length;b+=3)for(let n=0;n<B;n++)for(let m=0;m<B;m++)for(let l=0;l<B;l++){const i=live[b]+l,j=live[b+1]+m,k=live[b+2]+n,d=[];let s=0;for(let q=0;q<8;q++){d[q]=D[id(i+(q&1),j+(q>>1&1),k+(q>>2))];if(d[q]<0)s++}if(!s||s==8)continue;let x=0,y=0,z=0,w=0;for(const[a,e]of E)if(d[a]<0!=d[e]<0){const t=d[a]/(d[a]-d[e]);x+=(a&1)+((e&1)-(a&1))*t;y+=(a>>1&1)+((e>>1&1)-(a>>1&1))*t;z+=(a>>2)+((e>>2)-(a>>2))*t;w++}at.set(id(i,j,k),P.length/3);P.push(x0+(i+x/w)*c,y0+(j+y/w)*c,z0+(k+z/w)*c)}
  const quad=(a,b,e,f,s)=>{a=at.get(a);b=at.get(b);e=at.get(e);f=at.get(f);if(a===undefined||b===undefined||e===undefined||f===undefined)return;s?F.push(a,b,e,a,e,f):F.push(a,e,b,a,f,e)};
  for(const q of at.keys()){const a=D[q];for(const[d,u,v]of[[1,X,X*Y],[X,X*Y,1],[X*Y,1,X]]){const b=D[q+d];if(a<0!=b<0&&b<1e8)quad(q,q-u,q-u-v,q-v,a<0)}}
  const N=P.length/3,no=new Float32Array(N*3),co=new Float32Array(N*3),si=new Uint16Array(N*4),sw=new Float32Array(N*4),e=c*.6,C=new T.Color;
  for(let i=0;i<N;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let a=sdf(x+e,y,z)-sdf(x-e,y,z),b=sdf(x,y+e,z)-sdf(x,y-e,z),g=sdf(x,y,z+e)-sdf(x,y,z-e),L=Math.hypot(a,b,g)||1;a/=L;b/=L;g/=L;no.set([a,b,g],i*3);
    let o=0;for(let q=1;q<5;q++){const h=q*q*c*1.6;o+=(h-Math.max(0,sdf(x+a*h,y+b*h,z+g*h)))/h/q}o=Math.max(.12,1-o*.42*ao);
    C.set(color(x,y,z,a,b,g));co.set([C.r*o,C.g*o,C.b*o],i*3);
    const w=bones.map((q,n)=>[n,1/Math.max(.02,q.d?q.d(x,y,z):cap(x,y,z,q.a,q.b,0,0)/(q.r||1))**5]).sort((p,q)=>q[1]-p[1]).slice(0,4),W=w.reduce((s,q)=>s+q[1],0);w.forEach((q,n)=>{si[i*4+n]=q[0];sw[i*4+n]=q[1]/W})}
  const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('rest',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(no,3));G.setAttribute('color',new T.BufferAttribute(co,3));G.setAttribute('skinIndex',new T.BufferAttribute(si,4));G.setAttribute('skinWeight',new T.BufferAttribute(sw,4));G.setIndex(F);return G}
// All bones stand side by side in one group. Each one is a line from a to b that a pose moves.
const Yx=V(0,1,0),q0=new T.Quaternion,d0=V(),m0=new T.Matrix4,ONE=V(1,1,1);
export class Rig{constructor(bones,geo,mat,group){this.def=bones;this.group=group;this.at={};this.b=bones.map((d,i)=>{this.at[d.n]=i;const b=new T.Bone,a=V(...d.a),e=V(...d.b);d.L=a.distanceTo(e);b.position.copy(a);b.quaternion.setFromUnitVectors(Yx,e.sub(a).normalize());b.updateMatrix();d.rest=b.matrix.clone();d.q=b.quaternion.clone();group.add(b);return b});
    this.mesh=new T.SkinnedMesh(geo,mat);this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;group.add(this.mesh);this.mesh.bind(new T.Skeleton(this.b,bones.map(d=>d.rest.clone().invert())),new T.Matrix4)}
  line(n,a,b){const i=this.at[n],o=this.b[i],d=this.def[i];d0.subVectors(b,a);const L=d0.length();o.position.copy(a);o.quaternion.setFromUnitVectors(Yx,d0.divideScalar(L||1));o.scale.set(1,L/d.L,1)}
  rigid(n,M){const i=this.at[n],o=this.b[i];m0.multiplyMatrices(M,this.def[i].rest).decompose(o.position,o.quaternion,o.scale)}}
// Two parts of a leg: the knee goes to the side of the hint.
const u=V(),w=V();
export function knee(h,f,l1,l2,hint,out=V()){u.subVectors(f,h);let L=u.length();const m=(l1+l2)*.999;u.divideScalar(L||1);L=Math.min(L,m);const a=(l1*l1-l2*l2+L*L)/(2*L),r=Math.sqrt(Math.max(0,l1*l1-a*a));w.copy(hint).addScaledVector(u,-hint.dot(u)).normalize();return out.copy(h).addScaledVector(u,a).addScaledVector(w,r)}
