// The default meeting, for each pair that does not use a picture of meet.js. It does not look at the material: the attack falls apart where it meets the defense, or the defense opens and falls apart.
import * as T from '../lib/three.min.js'; import { V, sm, mix, Bolt, Mark } from './fx.js';
export const SAY = { stop: 'The attack bursts where it meets the defense, and falls apart.', feed: 'The attack bursts where it meets the defense. Its pieces fly into the defense, which shines brighter.', break: 'The defense opens where the attack hits it, and falls apart.' };
const COLOR = { wood: 0x9be06a, fire: 0xffa040, earth: 0xd8a860, metal: 0xa98cff, water: 0x9fdcff };
// a surge is cut by its place in the world, in small crumbs: uCut = x, y, z, r. A plane when r < 0 (all behind z is gone), else a hole with the radius r around the point
const SEEN = { uInv: { value: new T.Matrix4() }, uSee: { value: new T.Vector4() } };
export const look = (renderer, cam) => { SEEN.uInv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); renderer.getCurrentViewport(SEEN.uSee.value); };
function cut(S) {
  const u = { ...SEEN, uCut: { value: new T.Vector4(0, 0, 99, -1) } }, marks = S.sets.filter((x) => x instanceof Mark).map((x) => x.mesh), all = [];
  S.root.traverse((o) => { if (!o.isMesh || marks.includes(o)) return; all.push([o, o.castShadow]); for (const m of [o.material].flat()) { if (m.userData.cut) continue; m.userData.cut = 1; const old = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => 'cut ' + key; m.onBeforeCompile = (s, r) => { old.call(m, s, r); Object.assign(s.uniforms, u); s.fragmentShader = 'uniform mat4 uInv;uniform vec4 uSee,uCut;\n' + s.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `void main(){{vec4 w_=uInv*vec4((gl_FragCoord.xy-uSee.xy)/uSee.zw*2.-1.,gl_FragCoord.z*2.-1.,1.);w_/=w_.w;vec3 c_=floor(w_.xyz*22.);float n_=fract(sin(dot(c_,vec3(12.99,78.23,37.72)))*43758.55);if(uCut.w<0.?w_.z+n_*.3>uCut.z:distance(w_.xyz,uCut.xyz)+n_*.3<uCut.w)discard;}`); }; m.needsUpdate = true; } });
  return (x, y, z, r, shadow = true) => { u.uCut.value.set(x, y, z, r); for (const [o, s] of all) o.castShadow = s && shadow; };
}
// small pieces of one material. go gives the direction of each piece
function pieces(M, school, n, at, time, go, s) {
  for (let i = 0; i < n; i++) { const p = at(), t = time(p), v = go(p);
    if (school == 'wood') { if (i % 3) M.leaves([[p, t - .05]], mix(.05, .1, s), t + .5, (q) => { q.gd = .04; q.burst = { t, v, w: V(M.r(9), M.r(9), M.r(9)), g: 3, floor: .02 }; }); else M.toss(M.chips(), 1, p, V(), .5, t, mix(.03, .07, s), { c: 0x9a7448, die: t + .7, v }); }
    else if (school == 'fire') { M.puff(0, t, M.r(.15, .35), p, v, mix(.12, .34, s), .05, { drag: 3, grav: -1 }); if (i % 2) M.puff(2, t, M.r(.2, .5), p, v.clone().multiplyScalar(1.4), .035, .012, { grav: 5, drag: 2, c0: 0xff7a20 }); }
    else if (school == 'earth') { if (i % 2) M.toss(M.grit(), 1, p, V(), .5, t, mix(.04, .1, s), { die: t + .8, v }); else M.smoke(t, p, v.clone().multiplyScalar(.6), mix(.16, .45, s), { c1: 0xa89a84, dense: .34 }); }
    else if (school == 'metal') M.puff(2, t, M.r(.12, .4), p, v.clone().multiplyScalar(1.8), .035, .012, { grav: 4, drag: 2.4, c0: 0xb9a4ff });
    else if (i % 2) M.toss(M.ice(), 1, p, V(), .5, t, mix(.03, .08, s), { die: t + .7, v }); else M.smoke(t, p, v.clone().multiplyScalar(.6), mix(.16, .42, s), { c1: 0xe2f1fa, dense: .3 }); }
  if (school == 'metal') { const b = new Bolt(900), h = (k, i) => Math.abs(Math.sin((k + 1) * 78.233 + i * 12.9898) * 43758.5453) % 1, p = at(), t0 = time(p), r = mix(.35, 1.1, s); M.bolts.push({ b, f: (t) => { const u = t - t0; if (u < 0 || u > .22) return null; const k = Math.floor(u * 22); return Array.from({ length: 4 }, (_, i) => { const a = h(k, i) * 6.283; return [[p, p.clone().add(V(Math.cos(a) * r, Math.sin(a) * r, (h(k, i + 9) - .5) * r))], mix(.02, .05, s), 1 - u / .22, .18, .1, .7]; }); } }); }
}
// the end of a surge: open, a hole grows from the place of the hit, else all that comes behind the defense is gone, and then the rest
export function fade(M, X, v, open, late = 0) { const c = cut(X), when = v.T0 + .1 + late; if (open) M.each((t) => { const u = (t - when) / .4; c(v.P.x, v.P.y, v.zD, u < 0 ? 0 : 2.6 * Math.min(1, u) ** 1.5, u < .5); }); else M.each((t) => { const u = (t - when) / .32; c(0, 0, u < 0 ? v.zD + .22 : mix(v.zD + .22, -1.6, Math.min(1, u)), -1, u < .5); }); }
// a, d: the schools. when: the moment when the magic of the attack is at the defense
export function meetDefault(M, A, D, v, a, d, res) {
  const when = v.T0 + .1, S = res == 'break' ? D : A, w = mix(.12, .6, S.s), P = v.P, side = (k) => V(M.r(k), M.r(-.2, k), M.r(k * .4));
  fade(M, S, v, res == 'break');
  if (res == 'break') pieces(M, d, M.n(14, 110), () => V(P.x + M.r(w), Math.max(.1, P.y + M.r(w)), v.zD + M.r(.1)), (p) => when + .28 * Math.hypot(p.x - P.x, p.y - P.y), () => side(1.6).add(V(0, 0, 1.4)), D.s);
  else { const f = res == 'feed', to = D.tip(1, when + .15, .55); pieces(M, a, M.n(14, 110), () => V(P.x + M.r(w), Math.max(.1, P.y + M.r(w)), v.zD - .08 - .7 * M.R() ** 2 * mix(.4, 1, A.s)), (p) => when + .28 * (v.zD - p.z), (p) => f ? to.clone().sub(p).multiplyScalar(M.r(2.4, 4)).add(side(.4)) : side(1.7).add(V(0, 0, -.8)), A.s);
    if (f) { const g = (t) => t < when ? 0 : sm((t - when) / .2) * (1 - sm((t - when - .3) / .35)); M.glow(to, mix(.4, 1.3, D.s), COLOR[d], (t) => g(t) * .8); M.light(to, COLOR[d], (t) => g(t) * mix(4, 18, D.s)); } }
  M.flash(P, mix(.35, 1.3, M.s), COLOR[a], when, 9, .7); M.flash(P, mix(.25, .8, M.s), COLOR[d], when + .02, 9, .5); M.light(P, COLOR[a], (t) => t < when ? 0 : Math.exp(-(t - when) * 9) * mix(3, 18, M.s)); M.shake = mix(.1, .5, M.s);
}
