// One surge. The style of the fighter is the school, s is the size (0 small to 1 large), sp is the special form at the very end.
// The attacker stands at z=0 and looks along +z. Everything is a pure function of the time, so the replay can go to any moment.
import * as T from '../lib/three.min.js';
import { V, sm, back, rng, mix, toward, Puffs, Solids, Bolt, Mark, Glow, hard, geos } from './fx.js';
import { Rope, Ring } from './fx2.js';
import { NOISE } from './look.js';
import { wood } from './wood.js';
import { fire } from './fire.js';
import { earth } from './earth.js';
import { metal } from './metal.js';
import { water } from './water.js';
const LOOK = { wood: [0x9be06a, 0x3f8f35], fire: [0xffd27a, 0xff4a0c], earth: [0xffd08a, 0xb06a1c], metal: [0xf4eeff, 0x8f6bff], water: [0xf2fbff, 0x58b6f0] };
export class Surge {
  // ctx: T0 time of the contact, H place of the contact, G place of the enemy, blade(w, t) the sword as {p, y, len}
  constructor(school, side, s, sp, ctx) {
    Object.assign(this, ctx); this.root = new T.Group(); this.s = s; this.sp = sp; this.side = side; this.who = side == 'attack' ? 0 : 1; this.R = rng(41 + s * 1000 | 0); this.sets = []; this.lights = []; this.so = {}; this.br = {}; this.bolts = []; this.puffs = new Puffs(); this.end = this.T0 + 1.25; this.dim = () => 0; this.shake = 0;
    this.broken = side == 'defense' && this.res == 'break'; this.fed = side == 'defense' && this.res == 'feed'; if (this.only) this.only(this); else { this.lit(school); this[(side == 'attack' ? 'a_' : 'd_') + school + (this.num > 1 ? this.num : '')](s, sp); if (this.other) this.sign(this.other); } this.tune?.(this); this.finish();
  }
  r(a = 1, b) { return b == null ? (this.R() - .5) * 2 * a : a + this.R() * (b - a); }
  n(a, b) { return Math.round(mix(a, b, this.sp ? 1 : this.s)); }
  puff(k, t, l, p, v, s0, s1, o) { this.puffs.add(k, t, l, p, v, s0, s1, o, this.R()); }
  smoke(t, p, v, s, o = {}) { this.puff(1, t, o.life ?? this.r(.6, 1.1), p, v, s * .5, s * 1.5, { drag: 2, dense: .5, c1: 0x8d8478, ...o }); }
  spark(t, p, sp, o = {}) { const a = this.R() * 6.283, y = this.r(-.3, 1); this.puff(2, t, this.r(.15, .5), p, V(Math.cos(a) * sp, y * sp, Math.sin(a) * sp).add(o.v || V()).multiplyScalar(this.r(.4, 1.1)), .03, .012, { drag: 2.4, grav: 6, c0: 0xffa040, ...o }); }
  solids(k, geo, mat, sh) { return this.so[k] ??= new Solids(geos()[geo], mat(), sh); }
  rock() { return this.solids('rock', 'slab', () => hard({ color: 0x86817a, roughness: .95 }, 'rock')); }
  grit() { return this.solids('grit', 'stone', () => hard({ color: 0x77726a, roughness: .95 }, 'rock')); }
  ice() { return this.solids('ice', 'ice', () => hard({ color: 0xbfe2f4, roughness: .16, metalness: .05, transparent: true, opacity: .9, emissive: 0x16384a }, 'ice')); }
  each(f) { if (f) this.sets.push({ set: f }); }
  stoneMat(c) { return hard({ color: c, roughness: .95 }, 'rock'); }
  crust() { return this.solids('crust', 'slab', () => this.stoneMat(0x2a2421)); }
  sand() { return this.solids('sand', 'stone', () => this.stoneMat(0x8a7a62)); }
  chips() { return this.solids('chips', 'stone', () => new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true })); }
  mark(...a) { const m = new Mark(...a); this.root.add(m.mesh); this.sets.push(m); return m; }
  glow(p, r, c, f) { const g = new Glow(p, r, c, f); this.root.add(g.mesh); this.sets.push(g); return g; }
  light(p, c, f, d = 9) { this.lights.push({ p, c: new T.Color(c), f, d }); }
  toss(s, n, p, spread, sp, t, size, o = {}) { for (let i = 0; i < n; i++) { const z = this.r(size * .5, size * 1.3); s.add({ p: p.clone().add(V(this.r(spread.x), this.r(spread.y), this.r(spread.z))), r: [this.r(3), this.r(3), this.r(3)], s: s === this.so.chips ? V(z * .4, z * this.r(1.2, 2.2), z * .3) : s === this.so.ice ? V(z * .7, z * this.r(.8, 1.7), z * .5) : V(z, z * this.r(.6, 1), z), at: t, gd: .04, die: o.die ?? this.end + this.R() * .4, burst: { t, v: V(this.r(sp), this.r(.3, 1.2) * sp, this.r(sp)).add(o.v || V()), w: V(this.r(9), this.r(9), this.r(9)), floor: z * .3 }, c: o.c }); } }
  // a hard thing breaks: it flies away from c at the time t and is gone soon
  smash(i, t, c, sp, o = {}) { const d = i.p.clone().sub(c); d.y *= .6; if (d.lengthSq() < 1e-4) d.set(0, 1, 0); d.normalize().multiplyScalar(sp * this.r(.5, 1.2)); i.burst = { t: t + this.R() * .06, v: d.add(V(this.r(.4), this.r(.2, 1) * sp * .7, this.r(.4))).add(o.v || V()), w: V(this.r(7), this.r(7), this.r(7)), floor: .04 }; i.die = t + this.r(.45, .8); i.dd = .3; return i; }
  finish() { const add = (x) => { const m = x.build(); if (m) { this.root.add(m); this.sets.push(x); } }; for (const k in this.br) { add(this.br[k]); if (this.br[k].u) this.br[k].u.uDie.value = this.br[k].end; } for (const k in this.so) add(this.so[k]); add(this.puffs); for (const b of this.bolts) this.root.add(b.b.mesh); }
  set(t) { for (const s of this.sets) s.set(t); for (const b of this.bolts) b.b.draw(b.f(t) || [], b.still ?? Math.floor(t * 22) + 3); if (this.shell) { const a = this.lit_(t); this.shell.visible = a > .004; const u = this.shell.material.uniforms; u.a.value = a; u.t.value = t; } }
  free() { this.skin?.removeFromParent(); this.skin?.material.dispose(); this.restore?.(); this.shell?.removeFromParent(); this.shell?.material.dispose(); this.root.traverse((o) => { if (o.isMesh) { if (!o.userData.keep && !Object.values(geos()).includes(o.geometry)) o.geometry.dispose(); o.material.dispose(); o.dispose?.(); } }); this.root.removeFromParent(); }
  tip(w, t, k = 1) { const b = this.blade(w, t); return b.p.clone().addScaledVector(b.y, b.len * k); }
  // the blade shines, burns, freezes: a thin shell over the steel. A small surge lights only a part of it
  // the sword adds a small sign of its own element, near the blade
  sign(el) { for (let i = 0; i < 26; i++) { const t = this.T0 - .3 + this.R() * .65, p = this.tip(this.who, t, this.r(.3, 1)).add(V(this.r(.03), this.r(.03), this.r(.03))), v = V(this.r(.5), this.r(-.1, .5), this.r(.5));
      if (el == 'fire') this.puff(2, t, this.r(.25, .5), p, v, .03, .012, { c0: 0xff7a20 }); else if (el == 'metal') this.puff(2, t, this.r(.08, .2), p, v.multiplyScalar(4), .03, .012, { c0: 0xb9a4ff }); else if (el == 'water') this.smoke(t, p, v.multiplyScalar(.4), .1, { c1: 0xd9ecf8, dense: .35, life: .4 }); else if (el == 'earth') { if (i % 2) this.toss(this.grit(), 1, p, V(), .5, t, .022, { die: t + .5 }); else this.smoke(t, p, V(0, -.4, 0), .07, { dense: .3, life: .35 }); }
      else this.leaves([[p, t]], .035, t + .45, (q) => { q.burst = { t: t + .05, v, w: V(this.r(8), this.r(8), this.r(8)), g: 1.5, floor: .02 }; }); } }
  lit(school) {
    this.school_ = school;
    const [a, b] = LOOK[school], len = this.blade(this.who, 0).len, part = this.sp ? 1 : mix(.3, 1, this.s), t0 = this.T0 - .55, t1 = this.T0 + (this.sp ? .75 : mix(.35, .65, this.s));
    this.lit_ = (t) => sm((t - t0) / .4) * (1 - sm((t - t1) / .35));
    const m = this.shell = new T.Mesh(this.geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { a: { value: 0 }, t: { value: 0 }, L: { value: len }, part: { value: part }, c0: { value: new T.Color(a) }, c1: { value: new T.Color(b) }, k: { value: ['wood', 'fire', 'earth', 'metal', 'water'].indexOf(school) } }, vertexShader: 'varying vec3 q;void main(){q=position;vec3 p=position;p.x*=1.08;p.z+=sign(p.z)*.005;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: `varying vec3 q;uniform float a,t,L,part,k;uniform vec3 c0,c1;${NOISE}
      void main(){float y=q.y/L,o=smoothstep(1.-part-.12,1.-part+.12,y)*a,n=fb(vec3(q.x*16.,q.y*(k<1.5&&k>.5?9.:14.)-(k<1.5&&k>.5?t*7.:0.),q.z*16.+t*(k>2.5&&k<3.5?9.:.6)));vec3 c=mix(c1,c0,smoothstep(.35,.72,n));float h=1.,d=.75;
      if(k<.5){h=smoothstep(.4,.56,n);d=.55;}else if(k<1.5){h=.55+.9*smoothstep(.3,.7,n);d=.9;}else if(k<2.5){h=smoothstep(.06,.0,abs(n-.5))*1.6+.12;d=.35;}else if(k<3.5){h=.6+1.3*smoothstep(.5,.62,n);}else{h=.55+.5*n;d=.92;}
      gl_FragColor=vec4(c*h*o*(k<3.5?1.5:.95),o*d*min(1.,h));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 3; this.bone.add(m); const c = this.blade(this.who, this.T0), P = c.p.clone().addScaledVector(c.y, len * .7); this.light(P, b, (t) => this.lit_(t) * mix(.5, 2.2, this.s) * (school == 'earth' ? .35 : 1), 4);
  }
  // what goes back after a defense that holds: one gust from the blades toward the attacker. It opens like a cone and is gone when it reaches the armor
  gust(k, H, t, s = this.s) { const d = V(0, 1.2, .35).sub(H), L = d.length(), o = mix(.12, .4, s), go = (v, w = 1) => d.clone().multiplyScalar(1 / L).add(V(this.r(o) * w, this.r(o) * w, 0)).multiplyScalar(v);
    if (k == 'fire') { for (let i = 0; i < this.n(16, 200); i++) { const q = this.R(), v = go(L); this.puff(0, t + this.R() * mix(.05, .12, s) + q * .03, this.r(.12, .26), H.clone().addScaledVector(v, .4 * q), v.multiplyScalar(2.6 * (.25 + q)), mix(.05, .3, q) * mix(.5, 1, s) * this.r(.7, 1.3), .05, { drag: 6, grav: -.8 }); } for (let i = 0; i < this.n(6, 60); i++) this.puff(2, t + this.R() * .05, this.r(.2, .45), H.clone(), go(this.r(2.5, 6.5), 1.3), .04, .012, { drag: 2.6, grav: 4, c0: 0xff6a18 }); }
    if (k == 'wood') { const l = Array.from({ length: this.n(6, 70) }, () => [H.clone().add(V(this.r(.05), this.r(.05), 0)), t - .05]); this.leaves(l, mix(.05, .1, s), t + .3, (i) => { i.gd = .04; i.burst = { t: t + this.R() * .07, v: go(this.r(2.6, 5.6)), w: V(this.r(9), this.r(9), this.r(9)), g: 2, floor: .02 }; }); this.toss(this.chips(), this.n(4, 40), H, V(.05, .05, .03), .8, t, mix(.03, .06, s), { c: 0x9a7448, die: t + .4, v: d.clone().multiplyScalar(4 / L) }); }
    if (k == 'earth') { this.toss(this.grit(), this.n(5, 44), H, V(.06, .06, .03), mix(.6, 1.6, s), t, mix(.035, .085, s), { die: t + .6, v: d.clone().multiplyScalar(4 / L) }); for (let i = 0; i < this.n(6, 60); i++) this.smoke(t + this.R() * .07, H.clone(), go(L * 5 * this.r(.3, 1)), mix(.1, .3, s), { c1: i % 2 ? 0xa09a90 : 0xb8a98e, dense: .5, drag: 5, life: this.r(.35, .7) }); }
    if (k == 'water') { for (let i = 0; i < this.n(6, 50); i++) { const v = go(this.r(3.5, 6.5)); this.ice().add({ p: H.clone().add(V(this.r(.08), this.r(.08), 0)), q: toward(v), s: V(.03, mix(.07, .17, s), .03), at: t - .02, gd: .03, die: t + this.r(.14, .24), dd: .12, burst: { t: t + this.R() * .05, v, g: 1.5 } }); } for (let i = 0; i < this.n(5, 50); i++) this.smoke(t + this.R() * .07, H.clone(), go(L * 5 * this.r(.3, 1)), mix(.1, .28, s), { c1: 0xe2f1fa, dense: .36, drag: 5, life: this.r(.3, .6) }); }
    if (k == 'metal') { const b = new Bolt(500), dur = mix(.1, .22, s), E = V(0, 1.3, .32); this.bolts.push({ b, f: (x) => { const u = x - t; return u < 0 || u > dur ? null : [[[H, E], mix(.03, .07, s), 1 - u / dur, .16, .1]]; } }); for (let i = 0; i < this.n(4, 26); i++) this.spark(t + .02, E, mix(1.2, 2.8, s), { c0: 0xc9b6ff }); } }
  leaves(pts, size, die, burst) { const s = this.solids('leaf', 'leaf', () => new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8 })), C = [0x5f8f36, 0x7aa548, 0x4b7a34, 0x8fb050]; for (const [p, t] of pts) { const i = s.add({ p: p.clone(), r: [this.r(1.4), this.r(3.1), this.r(1.4)], s: size * this.r(.6, 1.3), at: t + .03, gd: .12, die: die + this.R() * .3, c: C[Math.floor(this.R() * 4)] }); if (burst) burst(i); } }
  dustRing(t, z, w, n, c = 0xa09a90, h = .45) { for (let i = 0; i < n; i++) this.smoke(t + this.R() * .15, V(this.r(w), .08, z + this.r(.2)), V(this.r(1), this.r(.3, 1.1), this.r(1)), h * this.r(.7, 1.2), { c1: c, dense: .42 }); }
  rope(mat, f, n, seg) { const r = new Rope(mat, f, n, seg); this.root.add(r.mesh); this.sets.push(r); return r; }
  ring(c, f) { const r = new Ring(c, f); this.root.add(r.mesh); this.sets.push(r); return r; }
  // where the cut went: a direction in the picture plane
  cut() { const d = this.tip(this.who, this.T0, .9).sub(this.tip(this.who, this.T0 - .13, .9)); d.z = 0; if (d.length() < .15) d.set(-.6, -.6, 0); return d.normalize(); }
  // the blade as a frame: a point at the height h of the blade, moved by x (along the width), and d (toward the other fighter)
  on(w, t, h, x = 0, d = 0) { const b = this.blade(w, t), f = V(0, 0, w ? -1 : 1), a = f.clone().addScaledVector(b.y, -f.dot(b.y)).normalize(), c = V().crossVectors(b.y, a); return { p: b.p.clone().addScaledVector(b.y, b.len * h).addScaledVector(c, x).addScaledVector(a, d), q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(c, b.y, a)) }; }
  // what goes back after a defense that holds
  answer(from, s = this.s, t = this.T0 + .15) { if (!this.broken) this.gust(this.school_, from, t, s); }
  flash(p, r, c, t0, k, a = .8) { this.glow(p, r, c, (t) => t < t0 ? 0 : Math.exp(-(t - t0) * k) * a); }
  geo_(k, f) { geos()[k] ??= f(); return k; }
}
for (const school of [wood, fire, earth, metal, water]) Object.assign(Surge.prototype, school);
