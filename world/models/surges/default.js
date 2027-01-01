// How a surge ends in a meeting: it is cut where it meets the other one.
import * as T from '../lib/three.min.js'; import { sm, mix, Mark } from './fx.js';
// a surge is cut by its place in the world, in small crumbs: uCut = x, y, z, r. A plane when r < 0 (all behind z is gone), else a hole with the radius r around the point
const SEEN = { uInv: { value: new T.Matrix4() }, uSee: { value: new T.Vector4() } };
export const look = (renderer, cam) => { SEEN.uInv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); renderer.getCurrentViewport(SEEN.uSee.value); };
function cut(S) {
  const u = { ...SEEN, uCut: { value: new T.Vector4(0, 0, 99, -1) } }, marks = S.sets.filter((x) => x instanceof Mark).map((x) => x.mesh), all = [];
  S.root.traverse((o) => { if (!o.isMesh || marks.includes(o)) return; all.push([o, o.castShadow]); for (const m of [o.material].flat()) { if (m.userData.cut) continue; m.userData.cut = 1; const old = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => 'cut ' + key; m.onBeforeCompile = (s, r) => { old.call(m, s, r); Object.assign(s.uniforms, u); s.fragmentShader = 'uniform mat4 uInv;uniform vec4 uSee,uCut;\n' + s.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `void main(){{vec4 w_=uInv*vec4((gl_FragCoord.xy-uSee.xy)/uSee.zw*2.-1.,gl_FragCoord.z*2.-1.,1.);w_/=w_.w;vec3 c_=floor(w_.xyz*22.);float n_=fract(sin(dot(c_,vec3(12.99,78.23,37.72)))*43758.55);if(uCut.w<0.?w_.z+n_*.3>uCut.z:distance(w_.xyz,uCut.xyz)+n_*.3<uCut.w)discard;}`); }; m.needsUpdate = true; } });
  return (x, y, z, r, shadow = true) => { u.uCut.value.set(x, y, z, r); for (const [o, s] of all) o.castShadow = s && shadow; };
}
// the end of a surge: open, a hole grows from the place of the hit, else all that comes behind the defense is gone, and then the rest
export function fade(M, X, v, open, late = 0) { const c = cut(X), when = v.T0 + .1 + late; if (open) M.each((t) => { const u = (t - when) / .4; c(v.P.x, v.P.y, v.zD, u < 0 ? 0 : 2.6 * Math.min(1, u) ** 1.5, u < .5); }); else M.each((t) => { const u = (t - when) / .32; c(0, 0, u < 0 ? v.zD + .22 : mix(v.zD + .22, -1.6, Math.min(1, u)), -1, u < .5); }); }
