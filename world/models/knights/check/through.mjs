// node check/through.mjs [one|two|duel|row] : in every frame and between the frames, how deep is each sword in the armor of each knight?
import * as T from '../../lib/three.min.js'; import { fork } from 'node:child_process'; import { bake, script, DUEL_KINDS, FPS } from '../fight.js'; import { decode } from '../settle.js'; import { BONES, B } from '../body.js'; import { MOVES, EXTRA, CIRCLE, film } from '../moves.js'; import { depths, own, cuts, hulls } from '../hull.js';
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), SUB = 3;
export function through(F, kinds, name, res, until = 1e9) {
  const nb = F.nb, W = F.out.length, p = F.out.map(() => BONES.map(V)), q = F.out.map(() => BONES.map(Q)), t2 = V(), q2 = Q();
  for (let i = 0; i < F.N - 1; i++) for (let u = 0; u < SUB; u++) { const t = (i + u / SUB) / FPS; for (let w = 0; w < W; w++) for (let j = 0; j < nb; j++) { const a = i * nb + j, b = a + nb; p[w][j].fromArray(F.out[w].p, a * 3).lerp(t2.fromArray(F.out[w].p, b * 3), u / SUB); q[w][j].fromArray(F.out[w].q, a * 4).slerp(q2.fromArray(F.out[w].q, b * 4), u / SUB); }
    for (let w = 0; w < W; w++) { if (w && t > until) continue; for (let o = 0; o < W; o++) for (const d of depths(kinds[w], p[w][B.sword], q[w][B.sword], (j) => p[o][j], (j) => q[o][j], w == o ? own(F.st[w][i].two ?? 0) : null)) { if (!cuts(kinds[w], p[w][B.sword], q[w][B.sword], hulls().find((h) => h.name == d.name), p[o][B[d.bone]], q[o][B[d.bone]])) continue; const k = `${name}|${w == o ? 'own' : 'enemy'}|${W > 1 ? w : ''}|${d.name}`, r = res[k] ??= { dep: 0, n: 0 }; r.n++; if (d.dep > r.dep) { r.dep = d.dep; r.t = t; r.s = d.s; } } } }
}
const sum = (res, min = 0) => Object.entries(res).filter(([, r]) => r.dep > min).sort((a, b) => b[1].dep - a[1].dep);
const print = (title, res) => { const l = sum(res), g = {}; for (const [k, r] of l) { const n = k.split('|')[0]; g[n] ??= []; g[n].push(`${k.split('|').slice(1).join(' ')} ${(r.dep * 100).toFixed(1)}cm at ${r.t.toFixed(2)} (y ${r.s.toFixed(2)}, ${(r.n / SUB / FPS).toFixed(2)}s)`); } console.log(`${title}: ${Object.keys(g).length} with a sword in the armor`); for (const [n, x] of Object.entries(g)) console.log('  ', n, '|', x.slice(0, 4).join(' | ')); };
const what = process.argv[2], me = +process.argv[3], n = +process.argv[4] || 4;
if (process.send) {
  const res = {};
  if (what == 'one') { const l = CIRCLE.flatMap((s) => [...Object.keys(MOVES), ...Object.keys(EXTRA)].flatMap((m) => (MOVES[m]?.timed ? [.5, 1] : [undefined]).map((k) => [s, m, k]))); for (let i = me; i < l.length; i += n) { const [school, move, k] = l[i]; through(film([{ move, school, k }], { home: !!MOVES[move] }), [school], `${school} ${move}${k ? ' ' + k : ''}`, res); } }
  else { const { exchange, bakePair, PAIRS, nameOf } = await import('../clash.js'), { MEETS } = await import('../meets.js'), SET = (await import('../settled-pairs.js')).default; for (let i = me; i < PAIRS.length; i += n) { const ex = exchange(...PAIRS[i]), m = MEETS[nameOf(...PAIRS[i])]; through(bakePair(ex, { p: m.p, sides: m.side.map((x) => x && new T.Vector3(...x)), targets: m.on }, 0, decode(SET[nameOf(...PAIRS[i])])), PAIRS[i].map((x) => x.school), nameOf(...PAIRS[i]), res); } }
  process.send(res, () => process.disconnect());
} else for (const w of what ? [what] : ['one', 'two', 'duel', 'row']) {
  if (w == 'duel') { const res = {}, F = bake({ ...script(), from: decode((await import('../settled-duel.js')).default.duel) }); through(F, DUEL_KINDS, 'duel', res); console.log('The duel'); for (const [k, r] of sum(res)) console.log('  ', k, (r.dep * 100).toFixed(1) + 'cm', r.t.toFixed(2), 'y', r.s.toFixed(2), (r.n / SUB / FPS).toFixed(2) + 's'); continue; }
  if (w == 'row') { const l = (await import('../duel-moves.js')).DUEL.slice(0, 24), res = {}; through(film(l, { from: decode((await import('../settled-row.js')).default.row) }), [l[0].school], 'row', res); print('row', res); continue; }
  const all = await Promise.all([0, 1, 2, 3].map((i) => new Promise((ok) => { let r; fork(process.argv[1], [w, i, 4]).on('message', (m) => r = m).on('exit', () => ok(r)); }))); print(w, Object.assign({}, ...all));
}
