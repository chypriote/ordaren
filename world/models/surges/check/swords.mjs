// node check/swords.mjs [attack school]: do the swords stay away from the bodies and from each other, in every frame of the 25 meetings?
// A sword keeps 27 cm from the head and 20 cm from the trunk of the enemy, and the two blades do not cut each other. A touch that is shorter than one frame (less than 3 moments) passes.
import * as T from '../../lib/three.min.js'; import { exchange, bakePair, BODY, LONG } from '../fighters/clash.js'; import { decode } from '../fighters/settle.js'; import { B } from '../fighters/body.js'; import { near } from '../fighters/fight.js'; import { points } from '../fighters/hull.js'; import PAIRS from '../fighters/pairs.js';
const only = process.argv[2], V = T.Vector3, Q = T.Quaternion, HEAD = .27, TRUNK = .2; let faults = 0, n = 0;
// a blade is a strip of quads between its two edges
const strip = (k) => { const m = new Map(); for (const p of points(k)) if (p[1] > .13) m.set(p[1], [...(m.get(p[1]) ?? []), p]); return [...m.values()].filter((r) => r.length > 2).map((r) => [r[1], r[2]]); };
const hit = (a, d, p, q, r) => { const e = q.clone().sub(p), g = r.clone().sub(p), h = new V().crossVectors(d, g), det = e.dot(h); if (Math.abs(det) < 1e-12) return false; const s = a.clone().sub(p), u = s.dot(h) / det; if (u < 0 || u > 1) return false; const c = s.cross(e), v = d.dot(c) / det, t = g.dot(c) / det; return v >= 0 && u + v <= 1 && t >= 0 && t <= 1; };
for (const [key, x] of Object.entries(PAIRS)) {
  const [a, d] = key.split(' '); if (only && a != only) continue; n++;
  const one = { school: a, kind: 'strong' }, two = { school: d, kind: 'parry' }, P = x.f ? [d, a] : [a, d], F = bakePair(x.f ? exchange(two, one) : exchange(one, two), { p: x.m.p, sides: x.m.side.map((v) => v && new V(...v)), targets: x.m.on }, 0, decode(x.s));
  const pos = (w, b, i) => new V().fromArray(F.out[w].p, (i * F.nb + B[b]) * 3), rot = (w, b, i) => new Q().fromArray(F.out[w].q, (i * F.nb + B[b]) * 4), space = { head: 9, chest: 9, belly: 9 };
  for (let i = 0; i < F.N; i++) for (const w of [0, 1]) for (const part in space) { const [from, to, R, up] = BODY[part], s = pos(1 - w, from, i), v = pos(1 - w, to, i); if (up) v.add(new V(0, up, 0).applyQuaternion(rot(1 - w, 'head', i))); v.sub(s); const l = v.length(); space[part] = Math.min(space[part], near(pos(w, 'sword', i), new V(0, 1, 0).applyQuaternion(rot(w, 'sword', i)), .1, LONG[P[w]], s, v.divideScalar(l), 0, l).d - R); }
  const S = P.map(strip); let cut = 0;
  for (let i = 0; i < F.N - 1; i++) for (let u = 0; u < 1; u += 1 / 3) { const M = [0, 1].map((w) => { const p = pos(w, 'sword', i).lerp(pos(w, 'sword', i + 1), u), q = rot(w, 'sword', i).slerp(rot(w, 'sword', i + 1), u); return S[w].map((r) => r.map((v) => new V(...v).applyQuaternion(q).add(p))); });
    cut += [0, 1].some((w) => { const A = M[w], O = M[1 - w], mid = O[O.length >> 1][0]; return A.slice(1).some((r, k) => [0, 1].some((e) => { const s = A[k][e], g = r[e].clone().sub(s); return s.distanceTo(mid) < .9 && O.slice(1).some(([g1, h1], c) => hit(s, g, ...O[c], h1) || hit(s, g, O[c][0], h1, g1)); })); }); }
  const trunk = Math.min(space.chest, space.belly), bad = space.head < HEAD - .005 || trunk < TRUNK - .005 || cut > 2; faults += bad; console.log(bad ? 'FAULT' : 'ok   ', key.padEnd(13), `head ${(space.head * 100).toFixed(0)} cm, trunk ${(trunk * 100).toFixed(0)} cm, blades cut each other in ${cut} moments`);
}
console.log(`${n} meetings, ${faults} with a fault`); process.exit(faults ? 1 : 0);
