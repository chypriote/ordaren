// The building stones of the pictures. Each one is a pure function of the time, so the replay can go to any moment.
import * as T from '../lib/three.min.js'; import { NOISE } from './look.js';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (t) => (t = clamp(t), t * t * (3 - 2 * t)), ease = (t) => 1 - (1 - clamp(t)) ** 3, back = (t) => (t = clamp(t), 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);
export const rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
const C = (c) => new T.Color(c);

// --- soft sprites: flame, smoke, spark. The shader moves them.
const PV = `attribute vec3 p0,v,c0,c1;attribute vec4 a,b;uniform float t;varying vec2 u;varying vec4 k;varying vec3 A,B;
void main(){float x=t-a.x,l=x/a.y;u=uv*2.-1.;k=vec4(l,b.z,b.w,a.x);A=c0;B=c1;if(l<0.||l>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
float d=max(b.x,.001),e=(1.-exp(-d*x))/d;vec3 p=p0+v*e;p.y-=.5*b.y*x*x;p.y=max(p.y,.015);vec4 q=modelViewMatrix*vec4(p,1.);float s=mix(a.z,a.w,sqrt(l));
if(b.z>1.5){vec3 w=v*exp(-d*x);w.y-=b.y*x;vec2 n=(modelViewMatrix*vec4(w,0.)).xy;float L=length(n);n=L>.001?n/L:vec2(0.,1.);q.xy+=n*u.y*(s+L*.022)+vec2(n.y,-n.x)*u.x*s*.32;}
else{float r=b.z<.5?0.:b.w*6.+l*(b.w-.5)*2.;vec2 o=u*vec2(1.,b.z<.5?1.35:1.);q.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*o*s*.5;}gl_Position=projectionMatrix*q;}`;
const PF = `uniform float t;varying vec2 u;varying vec4 k;varying vec3 A,B;${NOISE}
void main(){float l=k.x,r=length(u);vec4 o;
if(k.y<.5){float an=k.z*6.28;vec2 q=u+.34*(vec2(ns(vec3(u*1.7+k.z*9.,t*2.2)),ns(vec3(u*1.7-k.z*7.,t*2.2+5.)))-.5);vec2 rq=mat2(cos(an),sin(an),-sin(an),cos(an))*q;float n=fb(vec3(rq*1.9+k.z*23.,k.z*31.+t*1.7-l*1.5));float m=smoothstep(1.,.0,length(q*vec2(1.+.5*max(0.,u.y),1.)));float h=smoothstep(.0,.42,m*(.35+1.5*n)-.2-l*.5);if(h<.01)discard;float w=clamp((m*.85+(n-.45)*1.9-l*.9+.02)*(.5+.6*fract(k.z*7.31)),0.,1.);vec3 c=mix(vec3(.16,.014,.003),A*vec3(.95,.62,.5),smoothstep(.0,.22,w));c=mix(c,vec3(1.,.42,.05)*1.15,smoothstep(.2,.5,w));c=mix(c,vec3(1.,.78,.33)*1.7,smoothstep(.52,.95,w));c=mix(c,B*vec3(1.15,.98,.78)*(.5+.9*w),smoothstep(.02,.8,B.r)*.8);o=vec4(c*h*.62,h*mix(.56,.36,l));}
else if(k.y<1.5){float n=fb(vec3(u*1.9+k.z*13.,k.z*7.+t*.35));float m=smoothstep(1.,.1,r)*smoothstep(.22,.72,n+.18*(1.-r));float h=m*smoothstep(0.,.12,l)*(1.-l)*A.r;vec3 c=B*(.2+.24*smoothstep(-.8,.8,u.y)+.5*(n-.42));o=vec4(c*h,h);}
else{float m=smoothstep(1.,.0,abs(u.x))*smoothstep(1.,.3,abs(u.y));float h=m*(1.-l*l);o=vec4(mix(A,mix(vec3(1.,.72,.3),vec3(1.),smoothstep(.1,.6,A.b)),m*m*.6)*h*mix(1.5,2.2,smoothstep(.1,.6,A.b)),h*.5);}
gl_FragColor=o;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const premult = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, premultipliedAlpha: true };
export class Puffs {
  constructor() { this.l = []; }
  // kind 0 flame, 1 smoke or mist, 2 spark. For smoke, c0.r is how dense it is and c1 the color; for a flame, c1 (not black) turns it to that color
  add(kind, t, life, p, v, s0, s1, { drag = 1.5, grav = 0, c0 = 0xff5a10, c1 = 0x000000, dense } = {}, seed = Math.random()) { const a = C(c0), b = C(c1); if (dense != null) a.r = dense; this.l.push([p.x, p.y, p.z, v.x, v.y, v.z, a.r, a.g, a.b, b.r, b.g, b.b, t, life, s0, s1, drag, grav, kind, seed]); }
  build() { const n = this.l.length, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); if (!n) return null; g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); let o = 0; for (const [k, w] of [['p0', 3], ['v', 3], ['c0', 3], ['c1', 3], ['a', 4], ['b', 4]]) { const f = new Float32Array(n * w); this.l.forEach((r, i) => { for (let j = 0; j < w; j++) f[i * w + j] = r[o + j]; }); g.setAttribute(k, new T.InstancedBufferAttribute(f, w)); o += w; } g.instanceCount = n;
    this.u = { t: { value: 0 } }; const m = new T.Mesh(g, new T.ShaderMaterial({ ...premult, uniforms: this.u, vertexShader: PV, fragmentShader: PF })); m.frustumCulled = false; m.renderOrder = 5; return this.mesh = m; }
  set(t) { if (this.u) this.u.t.value = t; }
}

// --- branches: tubes that grow. at: the moment when each point is there
const grow = (m, U, depth) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
  s.vertexShader = 'attribute vec3 c;attribute float at;uniform float t,uDie,uSnap,uSnapT;varying vec3 vW,vP;varying float vA;\n' + s.vertexShader.replace('#include <begin_vertex>', `float r_=smoothstep(0.,.16,t-at)*(1.-smoothstep(uDie,uDie+.28,t+fract(sin(at*917.)*43.)*.0+(1.-smoothstep(0.,2.5,c.y))*.08));if(t>uSnapT&&c.z>uSnap)r_=0.;vec3 transformed=c+(position-c)*r_;vW=c;vP=position;vA=at;`);
  if (!depth) s.fragmentShader = 'uniform float t,uChar,uFrost,uGlow;varying vec3 vW,vP;varying float vA;' + NOISE + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float bk=fb(vec3(vW.x*14.,vW.y*5.,vW.z*9.));diffuseColor.rgb*=.55+.9*bk;float n_=fb(vW*7.)*.5;float ch=smoothstep(uChar-.15,uChar+.15,vW.z+n_-.25),fr=smoothstep(uFrost-.2,uFrost+.2,vW.z+n_-.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.018,.016),ch);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.9,.98),fr*.92);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.24,.03)*ch*smoothstep(.56,.72,fb(vP*vec3(30.,12.,30.)+t*.7))*1.5+vec3(1.,.62,.28)*uGlow*smoothstep(.42,.6,fb(vP*vec3(34.,12.,34.)+t*6.));`); }; m.customProgramCacheKey = () => depth ? 'growd' : 'grow'; return m; };
export class Branches {
  constructor() { this.p = []; this.n = []; this.c = []; this.at = []; this.col = []; this.ix = []; this.tips = []; }
  // pts: points of the curve; r0, r1: radius; t0, t1: time at both ends (or a function of the point)
  add(pts, r0, r1, t0, t1, color = 0x6a4a2c, seg = 7) { const cu = new T.CatmullRomCurve3(pts), n = Math.max(5, Math.min(46, Math.round(cu.getLength() * 11))), fr = cu.computeFrenetFrames(n), base = this.p.length / 3, c = C(color); for (let i = 0; i <= n; i++) { const u = i / n, P = cu.getPointAt(u), r = (r0 + (r1 - r0) * u) * (1 + .12 * Math.sin(u * 23 + r0 * 90)), at = typeof t0 == 'function' ? t0(P, u) : t0 + (t1 - t0) * u; for (let k = 0; k <= seg; k++) { const a = k / seg * 6.2832, N = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); this.p.push(P.x + N.x * r, P.y + N.y * r, P.z + N.z * r); this.n.push(N.x, N.y, N.z); this.c.push(P.x, P.y, P.z); this.at.push(at); this.col.push(c.r, c.g, c.b); } if (i < n) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + seg + 1; this.ix.push(a, a + 1, b, b, a + 1, b + 1); } } return { cu, at: (u) => typeof t0 == 'function' ? t0(cu.getPointAt(u), u) : t0 + (t1 - t0) * u }; }
  build() { if (!this.ix.length) return null; const g = new T.BufferGeometry(), f = (k, a, w) => g.setAttribute(k, new T.Float32BufferAttribute(a, w)); f('position', this.p, 3); f('normal', this.n, 3); f('c', this.c, 3); f('at', this.at, 1); f('color', this.col, 3); g.setIndex(this.ix);
    this.u = { t: { value: 0 }, uDie: { value: 1e6 }, uSnap: { value: 1e6 }, uSnapT: { value: 1e6 }, uChar: { value: 1e6 }, uFrost: { value: 1e6 }, uGlow: { value: 0 } };
    const m = new T.Mesh(g, grow(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), this.u)); m.customDepthMaterial = grow(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), this.u, 1); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return this.mesh = m; }
  set(t) { if (this.u) this.u.t.value = t; }
}

// --- many small hard things: slabs, crystals, needles, leaves, chips.
// item: p, q or r (turn), s (size), at (birth), gd (time to grow), from ('scale' or a depth below the ground), die, burst {t, v, w}, move(t, object)
const O = new T.Object3D(), Q = new T.Quaternion(), AX = V(), E = new T.Euler();
export class Solids {
  constructor(geo, mat, shadow = true) { this.geo = geo; this.mat = mat; this.l = []; this.sh = shadow; }
  add(i) { i.q ??= new T.Quaternion().setFromEuler(E.set(...(i.r || [0, 0, 0]))); if (typeof i.s == 'number') i.s = V(i.s, i.s, i.s); this.l.push(i); return i; }
  build() { if (!this.l.length) return null; const m = this.mesh = new T.InstancedMesh(this.geo, this.mat, this.l.length); this.l.forEach((i, k) => m.setColorAt(k, C(i.c ?? 0xffffff))); m.castShadow = this.sh; m.receiveShadow = true; m.frustumCulled = false; return m; }
  set(t) { if (!this.mesh) return; this.l.forEach((i, k) => { const g = clamp((t - i.at) / (i.gd || .15)), dead = i.die == null ? 1 : 1 - sm((t - i.die) / (i.dd || .5)); O.position.copy(i.p); O.quaternion.copy(i.q); O.scale.copy(i.s);
      if (g <= 0 || dead <= 0) O.scale.setScalar(0); else { if (typeof i.from == 'number') { O.position.y -= i.from * (1 - (i.soft ? ease(g) : back(g))); if (dead < 1) O.position.y -= i.from * (1 - dead); } else O.scale.multiplyScalar(back(g) * dead); if (i.long) O.scale.x = i.s.x * Math.min(1, g * 2), O.scale.z = i.s.z * Math.min(1, g * 2);
        if (i.burst && t > i.burst.t) { const u = t - i.burst.t, b = i.burst, G = b.g ?? 9, y0 = O.position.y, fl = b.floor ?? .05; let tl = (b.v.y + Math.sqrt(Math.max(0, b.v.y ** 2 + 2 * G * Math.max(0, y0 - fl)))) / G, x = Math.min(u, tl); O.position.addScaledVector(b.v, x); O.position.y = Math.max(fl, y0 + b.v.y * x - G * x * x / 2); if (b.w) { AX.copy(b.w); const L = AX.length(); O.quaternion.premultiply(Q.setFromAxisAngle(AX.divideScalar(L), L * x)); } }
        i.move?.(t, O, i); }
      O.updateMatrix(); this.mesh.setMatrixAt(k, O.matrix); }); this.mesh.instanceMatrix.needsUpdate = true; }
}

// --- lightning: bright ribbons that face the camera; the way of the bolt is new every 1/22 second
export class Bolt {
  constructor(max = 900) { const g = this.g = new T.BufferGeometry(); this.max = max; for (const [k, w] of [['position', 3], ['d', 3], ['s', 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(max * 4 * w), w).setUsage(T.DynamicDrawUsage)); const ix = []; for (let i = 0; i < max; i++) { const a = i * 4; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(ix);
    this.u = { c: { value: C(0x9a7bff) } }; this.mesh = new T.Mesh(g, new T.ShaderMaterial({ ...premult, side: T.DoubleSide, uniforms: this.u, vertexShader: 'attribute vec3 d,s;varying vec3 k;void main(){k=s;vec4 q=modelViewMatrix*vec4(position,1.);vec2 n=(modelViewMatrix*vec4(d,0.)).xy;n=normalize(n+vec2(1e-5,0.));q.xy+=vec2(-n.y,n.x)*s.x*max(s.y,-q.z*.0045);gl_Position=projectionMatrix*q;}', fragmentShader: `varying vec3 k;uniform vec3 c;void main(){float x=abs(k.x);float o=smoothstep(.17,.05,x),h=pow(1.-x,3.2)*.34;gl_FragColor=vec4((vec3(1.,.98,1.)*2.6*o+c*h*1.7)*k.z,(o+h*.35)*k.z);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; }
  // list of [points, width, alpha, jag, forks, taper]. Each arm is a crooked line with thinner and thinner arms of its own
  draw(list, seed) { const P = this.g.attributes.position.array, D = this.g.attributes.d.array, S = this.g.attributes.s.array, R = rng(1 + Math.abs(seed * 7919 | 0) % 99991); R(); let n = 0;
    const path = (a, b, jag) => { const L = a.distanceTo(b), k = Math.max(2, Math.min(7, Math.ceil(Math.log2(L / .035)))), x = b.clone().sub(a).normalize(); let l = [a, b]; for (let i = 0, j = L * jag; i < k; i++, j *= .56) l = l.flatMap((p, m) => { if (m == l.length - 1) return [p]; const o = V(R() - .5, R() - .5, R() - .5).multiplyScalar(2); o.addScaledVector(x, -.75 * o.dot(x)); return [p, p.clone().lerp(l[m + 1], .35 + .3 * R()).addScaledVector(o, j)]; }); return l; };
    const line = (pts, w, al, jag, forks, taper = 0, deep = 0) => { if (al <= .01) return; let l = [pts[0]], L = 0; for (let i = 0; i < pts.length - 1; i++) { L += pts[i].distanceTo(pts[i + 1]); l.push(...path(pts[i], pts[i + 1], jag).slice(1)); } const N = l.length - 1, W = l.map((_, i) => w * (1 - taper * i / N) * (jag ? .6 + .7 * R() : 1)), dir = l.map((p, i) => l[Math.min(N, i + 1)].clone().sub(l[Math.max(0, i - 1)]));
      for (let m = 0; m < N && n < this.max; m++, n++) for (let i = 0; i < 4; i++) { const e = (n * 4 + i) * 3, q = m + (i > 1); l[q].toArray(P, e); dir[q].toArray(D, e); S[e] = i % 2 ? 1 : -1; S[e + 1] = W[q]; S[e + 2] = al; }
      if (deep < 3 && forks) for (let i = 1; i < N; i++) if (R() < forks) { const x = dir[i].clone().normalize(), o = V(R() - .5, R() - .5, R() - .5); o.addScaledVector(x, -o.dot(x)).normalize(); const d = x.addScaledVector(o, .5 + .9 * R()).normalize().multiplyScalar(Math.max(.05, L * (1 - .6 * i / N) * (.12 + .3 * R()))), e = l[i].clone().add(d); e.y = Math.max(.02, e.y); line([l[i], e], W[i] * .55, al * .75, jag * 1.1, forks * .8, .85, deep + 1); } };
    for (const a of list) line(...a); this.g.setDrawRange(0, n * 6); for (const k of ['position', 'd', 's']) this.g.attributes[k].needsUpdate = true; this.mesh.visible = n > 0; }
}

// --- flat marks on the ground. kind 0 burnt, 1 cracks, 2 frost star, 3 dust or grit, 4 line of glass
export class Mark {
  constructor(kind, x, z, w, l, t0, gd, color, seed = 1, end = null) { this.t0 = t0; this.gd = gd; this.end = end; this.u = { g: { value: 0 }, o: { value: 1 }, al: { value: 1 }, c: { value: C(color) }, k: { value: kind }, s: { value: seed }, sz: { value: new T.Vector2(w, l) } }; const m = this.mesh = new T.Mesh(new T.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: this.u, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;u.y=-u.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float g,al,k,s,o;uniform vec3 c;uniform vec2 sz;${NOISE}
    void main(){vec2 p=u*sz*.5;float r=length(u),n=fb(vec3(p*1.7+31.7+s*7.3,s)),f=fb(vec3(p*6.+47.1,s+4.)),a=0.;vec3 q=c;
    if(k<.5){a=smoothstep(1.,.3,r+(n-.5)*.7)*smoothstep(.0,-.18,u.y*.5+.5+(n-.5)*.25-g*1.3)*(.45+.45*f);q*=.6+.8*f;}
    else if(k<1.5){float e=abs(n-.5),e2=abs(fb(vec3(p*3.3+61.3,s+9.))-.5);a=(smoothstep(.03,.006,e)+.8*smoothstep(.024,.004,e2))*smoothstep(1.,.5,r+(f-.5)*.5)*step(u.y*.5+.5,g+.08*(n-.5));}
    else if(k<2.5){float fe=abs(fb(vec3(p*2.6+17.+s,s+2.))-.5)*7.;a=smoothstep(1.,.35,r/max(g,.001)+(n-.5)*.9)*(.2+.5*smoothstep(1.,.0,fe)+.35*f*smoothstep(.75,.0,r));}
    else if(k<3.5){a=smoothstep(1.,.2,r/max(g,.001)+(n-.5)*.6)*.55*(.5+f);}
    else if(k>7.5){float v=u.y*.5+.5,e=abs(u.x)/mix(.42,1.,smoothstep(0.,.75,v))+(n-.5)*.8+(f-.5)*.55;a=smoothstep(1.,.86,e)*step(v,g*1.02+(n-.5)*.12)*smoothstep(1.,.86,abs(u.y)+(f-.5)*.3)*(.62+.3*f);float cr=smoothstep(.035,.0,abs(fb(vec3(p*3.1+9.,s))-.5));q=mix(q*(.62+.5*n),vec3(1.),cr*.85);}
    else if(k>6.5){float R=r/max(g,.001),e=fb(vec3(p*4.+13.,s))-.5;a=smoothstep(1.,.9,R+e*.12)*(.34+.5*smoothstep(.55,.95,R+e*.1))*(.7+.5*f);float an=atan(p.y,p.x),cr=smoothstep(.07,.0,abs(fract(an*2.2+e*1.6)-.5)*r)*smoothstep(1.,.5,R);a=max(a,cr*.8*step(R,1.));}
    else if(k>5.5){float v=u.y*.5+.5,w=abs(p.x+(fb(vec3(p.y*2.1,s,1.))-.5)*.55+(fb(vec3(p.y*9.,s,3.))-.5)*.12),h=o*pow(max(0.,sin(3.14159*clamp(v/max(g,.001),0.,1.))),.45)*(.75+.5*fb(vec3(p.y*5.,s,7.)));a=smoothstep(h+.012,h-.012,w)*step(v,g)*step(.002,o);q=mix(vec3(.004,.003,.003),q,smoothstep(h*.45,h,w)*.5);float e=smoothstep(.02,.0,abs(fb(vec3(p*4.3+61.3,s))-.5))*smoothstep(h+.45,h,w)*step(v,g)*.7*min(1.,o*20.);if(a<.5){a=max(a,e);q=vec3(.04,.03,.025);}}
    else if(k>4.5){float R=length(p),an=atan(p.y,p.x),w1=sin(R*9.)*cos(an*6.)+sin(R*5.+1.)*cos(an*12.),l=smoothstep(.3,.02,abs(w1));a=l*smoothstep(1.,.55,r)*smoothstep(g+.03,g-.1,r)*(.5+.7*f);}
    else {float w=abs(p.x+(fb(vec3(p.y*2.4,s,1.))-.5)*.5);a=(smoothstep(.055,.02,w)+.35*smoothstep(.3,.02,w))*step(u.y*.5+.5,g)*smoothstep(1.,.9,abs(u.y));q=mix(q*.35,q,smoothstep(.07,.02,w));}
    a=clamp(a,0.,1.)*al;if(a<.01)discard;gl_FragColor=vec4(q,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); m.position.set(x, .012 + kind * .002, z); m.renderOrder = 1; }
  set(t) { if (this.open) this.u.o.value = this.open(t); this.u.g.value = ease((t - this.t0) / this.gd) * (this.mesh.visible = t > this.t0); this.u.al.value = this.end ? 1 - sm((t - this.end) / .8) : 1; }
}
// --- a round glow
export class Glow {
  constructor(p, r, color, f) { this.f = f; this.r = r; this.u = { a: { value: 0 }, c: { value: C(color) } }; const m = this.mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: this.u, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.);q.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 u;uniform float a;uniform vec3 c;void main(){float r=length(u);gl_FragColor=vec4(c*a*pow(max(0.,1.-r),2.4),1.);}' })); m.position.copy(p); m.scale.setScalar(r); m.renderOrder = 6; m.frustumCulled = false; }
  set(t) { const a = this.f(t); this.mesh.visible = a > .003; this.u.a.value = a; }
}
// --- shapes
const rough = (g, k, s = 1) => { const p = g.attributes.position, h = (a, b, c) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + s) * 43758.5; return x - Math.floor(x) - .5; }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = [x, y, z].map((v) => Math.round(v * 50)); p.setXYZ(i, x + h(...q) * k, y + h(q[1], q[2], q[0]) * k, z + h(q[2], q[0], q[1]) * k); } const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
export const slabGeo = () => { const g = new T.BoxGeometry(1, 1, 1, 3, 4, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, k = 1 - .38 * y * y; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 - .45 * y)); } return rough(g, .1); };
export const blockGeo = () => rough(new T.BoxGeometry(1, 1, 1, 4, 3, 3), .07, 5);
export const stoneGeo = () => rough(new T.IcosahedronGeometry(.5, 1), .16, 3);
export const crystalGeo = () => { const g = new T.CylinderGeometry(.5, .36, .72, 6, 1).translate(0, .36, 0), t = new T.ConeGeometry(.5, .28, 6, 1).translate(0, .86, 0), a = g.toNonIndexed(), b = t.toNonIndexed(), o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3)); o.computeVertexNormals(); return o; };
export const hexGeo = () => { const g = new T.CylinderGeometry(.5, .5, 1, 6, 1).rotateX(Math.PI / 2).toNonIndexed(); g.computeVertexNormals(); return g; };
export const needleGeo = () => { const g = new T.OctahedronGeometry(.5, 0).scale(1, 1, 1); g.computeVertexNormals(); return g; };
export const leafGeo = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, .28, .06, .4, -.28, .06, .4, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.computeVertexNormals(); return g; };
export const flowerGeo = () => { const p = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, d = .42; const q = (r, b, y) => [Math.cos(a + b) * r, y, Math.sin(a + b) * r]; p.push(...q(0, 0, 0), ...q(.8, d, .25), ...q(.8, -d, .25), ...q(.8, d, .25), ...q(1.1, 0, .3), ...q(.8, -d, .25)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
// materials with a heat that the picture can turn up. uH: heat 0..1, uG: glass or ice skin 0..1
export const hard = (o, kind) => { const u = { uH: { value: 0 }, uK: { value: 0 }, uZ: { value: 0 } }, m = new T.MeshStandardMaterial({ flatShading: true, side: T.DoubleSide, ...o }); m.userData.u = u; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 q_=vec4(position,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nvQ=q_.xyz;'); s.fragmentShader = 'uniform float uH,uK,uZ;varying vec3 vQ;' + NOISE + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nfloat n_=fb(vQ*${kind == 'ice' ? '5.' : '7.'});diffuseColor.rgb*=${kind == 'ice' ? '.82+.36*n_' : kind == 'rock' ? '.6+.8*n_' : '1.'};diffuseColor.rgb*=1.-.85*min(1.,uH*1.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.05,.055),uK);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.91,.98),uZ*smoothstep(.35,.6,n_+uZ*.25));`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.08,uK);').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat w_=smoothstep(.4,.66,n_);totalEmissiveRadiance+=mix(vec3(.75,.045,.004),vec3(1.,.27,.03),w_)*uH*(.45+1.9*w_);`); }; m.customProgramCacheKey = () => 'hard' + kind; return m; };
let GEO; export const geos = () => GEO ??= { slab: slabGeo(), block: blockGeo(), stone: stoneGeo(), ice: crystalGeo(), needle: needleGeo(), pin: new T.LatheGeometry([[0, -.5], [.3, -.47], [.5, -.4], [.44, -.1], [.26, .25], [0, .5]].map(([x, y]) => new T.Vector2(x, y)), 8), leaf: leafGeo(), flower: flowerGeo() };
// small sums and turns that all schools use
export const mix = (a, b, x) => a + (b - a) * x, Y = V(0, 1, 0), PI = Math.PI, toward = (d) => new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize()), turn = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
export const bez = (a, m, e, n = 9) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), v = 1 - u; return a.clone().multiplyScalar(v * v).addScaledVector(m, 2 * u * v).addScaledVector(e, u * u); });
export const bow = (a, m, e) => Array.from({ length: 6 }, (_, i) => { const u = i / 5, v = 1 - u; return a.clone().multiplyScalar(v * v).addScaledVector(m, 2 * u * v).addScaledVector(e, u * u); });
