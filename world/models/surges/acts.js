// Bakes what the two knights do while an ultimate is called and released. Each school has its own movements in its own file. x left, z toward the enemy, metres.
import * as T from '../lib/three.min.js'; import { S, bake } from './fighters/fight.js'; import { drape } from './fighters/cloth.js'; import { B } from './fighters/body.js';
export const writer = () => { const keys = []; let f = [0, 0, 0]; const A = (t, base, o = {}) => { if (o.f) f = o.f; keys.push({ t, s: { ...base, ...o }, f, R: o.R === undefined ? null : o.R || base.R, L: o.L === undefined ? null : o.L || base.L, hit: o.hit, st: o.st }); }; return [keys, A]; };
const P3 = (a) => new T.Vector3(...a);
// X: one school, with wielder(A), enemy(A), looks (which way each one looks at time t) and pull (the wind on the cloaks)
export async function act(X, say) {
  const one = (w, rounds) => { const [k, A] = writer(); (w ? X.enemy : X.wielder)(A); return bake({ A: k, kind: X.kinds[w], contacts: [], marks: [], loss: 1e9, end: X.time.last, look: (t) => P3(X.looks[w](t)), rounds }); };
  const a = one(0, 30), b = one(1, X.settleEnemy ?? 0), P = { N: a.N, nb: a.nb, out: [a.out[0], b.out[0]], end: X.time.last, hits: [], pull: X.pull };
  const C = []; for (const w of [0, 1]) { const g = drape(P, w, X.kinds); let r, i = 0; while (!(r = g.next()).done) { say?.((w + r.value) / 2); await new Promise((r) => setTimeout(r)); } C.push(r.value); } return { P, C, B };
}
// the enemy runs in: from z0 to z1, four steps between t0 and t1, in the stance s
export const runIn = (A, s, x, z0, z1, t0, t1) => { const d = (t1 - t0) / 4; for (let i = 1; i <= 4; i++) A(t0 + d * i, s, { f: [x, z0 + (z1 - z0) * i / 4, 180], [i % 2 ? 'L' : 'R']: 0, h: [-.25, 1.21, .3], p: [0, i < 4 ? .92 : .93, i < 4 ? .06 : 0], ln: i < 4 ? 7 : 2, d: [.08, .2, 1], two: 0 }); };
