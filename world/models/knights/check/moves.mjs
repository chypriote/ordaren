// node check/moves.mjs : bakes every move in every stance and says where a body cannot do it
import * as T from '../../lib/three.min.js'; import { FPS, BLADE, near } from '../fight.js'; import { B } from '../body.js'; import { SWORDS } from '../armor.js'; import { MOVES, EXTRA, CIRCLE, LEN, film, chain, next } from '../moves.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), bad = {}; let n = 0; const only = process.argv[2];
export function look(F, name) {
  const nb = F.nb, P = (i, b) => V().fromArray(F.out[0].p, (i * nb + B[b]) * 3), Q = (i, b) => new T.Quaternion().fromArray(F.out[0].q, (i * nb + B[b]) * 4), dir = (i) => V(0, 1, 0).applyQuaternion(Q(i, 'sword'));
  const say = (what, f) => { let m = 0, at = 0, c = 0; for (let i = 0; i < F.N; i++) { const v = f(i); if (v > 0) c++; if (v > m) { m = v; at = i; } } if (m > 0) (bad[what] ??= []).push([name, +m.toFixed(3), +(at / FPS).toFixed(2), c]); };
  const caps = [['pelvis', 'chest', .15], ['chest', 'neck', .16], ['thighR', 'shinR', .085], ['thighL', 'shinL', .085], ['shinR', 'footR', .06], ['shinL', 'footL', .06], ['uarmL', 'farmL', .06], ['uarmR', 'farmR', .055]];
  say('right hand cannot reach', (i) => F.st[0][i].missR - .02); say('left hand cannot reach', (i) => F.st[0][i].missL - .03); say('foot cannot reach', (i) => F.st[0][i].missFoot - .012); say('a leg pulls the hips down, m', (i) => (F.st[0][i].pull || 0) - .05); say('hips jump up or down, m/s', (i) => i ? Math.abs(P(i, 'pelvis').y - P(i - 1, 'pelvis').y) * FPS - 2.2 : 0); say('wrist over 80 degrees', (i) => F.st[0][i].wrist - 80);
  say('blade in own body', (i) => { const p = P(i, 'sword'), d = dir(i); let m = 0; for (const [a, b, r] of caps) { const q = P(i, a), e = P(i, b).sub(q), l = e.length(); e.divideScalar(l); m = Math.max(m, r - near(p, d, .2, BLADE[1], q, e, 0, l).d); } const h = P(i, 'head').add(V(0, .1, 0)), s = h.clone().sub(p).dot(d), c = p.clone().addScaledVector(d, Math.max(.2, Math.min(BLADE[1], s))); return Math.max(m, .13 - c.distanceTo(h)); });
  say('blade below the ground', (i) => -(P(i, 'sword').y + dir(i).y * SWORDS[name.split(' ')[0]].len)); say('hand faster than 13 m/s', (i) => i ? P(i, 'handR').distanceTo(P(i - 1, 'handR')) * FPS - 13 : 0);
  for (const b of ['handR', 'uarmR', 'uarmL', 'chest']) say(b + ' turns over 1700 degrees/s', (i) => i ? Q(i, b).angleTo(Q(i - 1, b)) * 57.3 * FPS - 1700 : 0);
}
if (process.argv[1].endsWith('check/moves.mjs')) main(); function main() {
for (const s of CIRCLE) for (const m of [...Object.keys(MOVES), ...Object.keys(EXTRA)]) for (const k of MOVES[m]?.timed ? [.5, 1] : [undefined]) { const name = `${s} ${m}${k ? ' ' + k : ''}`; if (only && !name.includes(only)) continue; look(film([{ move: m, school: s, k }]), name); n++; }
// a move must end exactly in the stance where the next one starts
for (const s of CIRCLE) for (const [m, M] of Object.entries(MOVES)) { const c = chain([{ move: m, school: s }, { move: 'stance', school: s }]), t = c.A.filter((k) => Math.abs(k.t - LEN) < 1e-6); if (t.length != 1) (bad['does not end at 1.75 s'] ??= []).push([s, m, t.length]); }
console.log(n, 'moves'); for (const [k, v] of Object.entries(bad)) { console.log('\n' + k); for (const x of v.sort((a, b) => b[1] - a[1])) console.log('  ', x.join('  ')); }
}
export { bad };
