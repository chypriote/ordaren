// PROTOTYPE, throwaway. Two bodies, one exchange: which swords meet, where, and what a blow touches.
// 1. "contacts" reads from the rules what must touch. 2. "fit" moves hands, blades and the distance a little until it does touch.
// 3. "bakePair" then looks at every frame: no sword goes through the other sword or through a body.
import * as T from './lib/three.module.js'; import { solve, BONES, B } from './body.js'; import { curves, smooth, near, jolt, FPS } from './fight.js'; import { settle, pack, reach } from './settle.js'; import { CIRCLE, QUICK, STRONG, LEN, MOVES, moveFor, chain } from './moves.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const LONG = { wood: 1.2, fire: 1.2, earth: 1.16, metal: 1.22, water: 1.36 }, KINDS = ['quick', 'strong', 'parry'], FAR = 2.25;
// the armored body: from, to, radius
export const BODY = { belly: ['pelvis', 'chest', .165], chest: ['chest', 'neck', .18], head: ['neck', 'head', .13, .12], thighR: ['thighR', 'shinR', .095], thighL: ['thighL', 'shinL', .095], shinR: ['shinR', 'footR', .07], shinL: ['shinL', 'footL', .07], uarmR: ['uarmR', 'farmR', .075], farmR: ['farmR', 'handR', .06], uarmL: ['uarmL', 'farmL', .075], farmL: ['farmL', 'handL', .06] };
const PARTS = Object.keys(BODY);
const AT = { // what a blow looks for (pages of the schools)
  quick: { wood: ['farmR', 'farmL', 'uarmR'], fire: ['farmR', 'thighR', 'thighL', 'farmL', 'uarmR', 'belly'], earth: ['thighL', 'thighR', 'belly', 'shinR', 'shinL'], metal: ['farmR', 'farmL', 'uarmR', 'uarmL'], water: ['farmR', 'uarmR', 'farmL', 'uarmL'] },
  strong: { wood: ['head', 'uarmR', 'uarmL', 'chest'], fire: ['head', 'chest', 'uarmR', 'uarmL'], earth: ['farmR', 'uarmR', 'chest', 'belly'], metal: ['uarmR', 'chest', 'head'], water: ['head', 'uarmR', 'uarmL', 'chest'] },
  answer: { wood: ['head', 'uarmR', 'uarmL', 'chest'], fire: ['head', 'uarmR', 'uarmL', 'chest'], earth: ['farmR', 'uarmR', 'farmL', 'uarmL', 'chest'], metal: ['chest', 'head', 'belly', 'uarmR', 'uarmL'], water: ['farmR', 'uarmR', 'farmL', 'uarmL', 'chest'] },
};
const AGAIN = 1.02; // the second cut of the chained advance
export const ANSWER = { wood: .36, fire: .38, earth: .4, metal: .28, water: .4 };
// "wood strong earth parry" is stored one time only, so the two knights can stand the other way around
export const PAIRS = (() => { const f = CIRCLE.flatMap((school) => KINDS.map((kind) => ({ school, kind }))), o = []; f.forEach((a, i) => f.slice(i).forEach((b) => { if (a.kind != 'parry' || b.kind != 'parry') o.push([a, b]); })); return o; })();
export const nameOf = (a, b) => `${a.school} ${a.kind} ${b.school} ${b.kind}`;
export const beats = (a, b) => CIRCLE[(CIRCLE.indexOf(a) + 2) % 5] == b, feeds = (a, b) => CIRCLE[(CIRCLE.indexOf(a) + 1) % 5] == b;
// a, b: { school, kind }. The result is the same as "meets" in the script of a duel, without surges.
export function exchange(a, b) {
  const one = (me, him) => { const loses = beats(him.school, me.school), wins = beats(me.school, him.school), k = me.kind + ' ' + him.kind, reaches = k == 'strong quick' ? wins : k == 'strong strong' ? !loses : k == 'strong parry' ? !feeds(me.school, him.school) : false, answers = k == 'parry quick' || k == 'parry strong' && feeds(him.school, me.school); return moveFor({ stance: CIRCLE.indexOf(me.school) }, { kind: me.kind }, { stance: CIRCLE.indexOf(him.school) }, { kind: him.kind }, { reaches, answers }, false); };
  const row = [one(a, b), one(b, a)], sides = [a, b], c = []; const blades = (t, hold, by) => c.push({ t, type: 'blades', hold, by }), hit = (t, by, list) => c.push({ t, type: 'hit', by, list, pommel: list == AT.answer.earth, hold: by ? .85 : .15 });
  const kinds = [a.kind, b.kind], w = kinds[0] == 'quick' || kinds[0] == 'strong' && kinds[1] == 'parry' ? 0 : 1, x = sides[w], y = sides[1 - w], h = (v) => w ? 1 - v : v; // hold: how much of a push the first one takes
  if (a.kind == 'quick' && b.kind == 'quick') { blades(QUICK, .5); if (a.school == 'fire' || b.school == 'fire') blades(AGAIN, .5); }
  else if (a.kind == 'strong' && b.kind == 'strong') { const win = beats(a.school, b.school) ? 0 : beats(b.school, a.school) ? 1 : -1; if (win < 0) blades(STRONG, .5); else { hit(STRONG, win, AT.strong[sides[win].school]); row[1 - win].hit = 2; } }
  else if (kinds.includes('quick') && kinds.includes('strong')) { hit(QUICK, w, AT.quick[x.school]); if (x.school == 'fire' && !beats(y.school, x.school)) { hit(AGAIN, w, AT.quick.fire); } if (beats(y.school, x.school)) { hit(STRONG, 1 - w, AT.strong[y.school]); row[w].hit = 2; row[1 - w].touch = QUICK; } else row[1 - w].hit = 1; }
  else if (kinds.includes('parry') && kinds[0] != kinds[1]) { const t = x.kind == 'quick' ? QUICK : STRONG, m = row[1 - w].move; if (m == 'broken') { blades(t - .07, h(.05), w); hit(t, w, AT.strong[x.school]); row[1 - w].hit = 2; } else { if (x.kind == 'quick') row[w].once = 1; blades(t, h(m == 'parryPushed' ? .15 : .75), w); if (m == 'parry') { hit(t + ANSWER[y.school], 1 - w, AT.answer[y.school]); row[w].hit = 0; row[w].touch = t + ANSWER[y.school]; } } }
  return { row, contacts: c, sides };
}
const bell = (x, w0, w1) => { const q = Math.max(0, 1 - Math.abs(x) / (x < 0 ? w0 : w1)); return q * q * (3 - 2 * q); };
// both bodies at a time, with the changes of "fit". p: distance, side, then nine numbers for each contact and body
const PER = 9;
function world(ex) {
  const S0 = ex.row.map((m, w) => chain([m], w ? { start: [0, FAR, 180] } : {})), c = S0.map((s) => curves(s.A));
  const gaps = ex.contacts.map((q, i) => [Math.min(.34, i ? (q.t - ex.contacts[i - 1].t) * .97 : 1), Math.min(.3, i < ex.contacts.length - 1 ? (ex.contacts[i + 1].t - q.t) * .97 : 1)]);
  const jolts = S0.map((s, w) => [...s.jolts, ...(ex.row[w].touch ? [{ t: ex.row[w].touch, k: .8, side: 1 }] : [])]);
  return { S0, states(t, p, fit) {
    const ss = c.map((f, w) => { const s = f(t); if (w) { const o = V(p[1], 0, p[0] - FAR); s.P.add(o); s.R.p.add(o); s.L.p.add(o); s.H.add(o); s.O.add(o); }
      ex.contacts.forEach((q, i) => { const e = fit ? 1 : bell(t - q.t, ...gaps[i]); if (!e || fit && fit != q) return; const j = 2 + (i * 2 + w) * PER, g = (k) => p[j + k] * e; s.P.x += g(6); s.P.z += g(7); s.H.add(V(g(0) + g(6), g(1), g(2) + g(7))); s.O.x += g(6); s.O.z += g(7); const r = V(g(3), g(4), g(5)), l = r.length(); if (l > 1e-6) s.Dr.applyAxisAngle(r.divideScalar(l), l); s.tw += g(8) * 60; }); return s; });
    const [a, b] = ss; a.look = b.P.clone().add(V(0, .42, 0)).lerp(b.H, .25); b.look = a.P.clone().add(V(0, .42, 0)).lerp(a.H, .25); ss.forEach((s, w) => { const br = Math.sin(t * 2.1 + w * 1.7); s.P.y += .004 * br; s.H.y += .007 * br; s.tilt = 2.5 * Math.sin(t * .9 + w * 3.4); if (!fit) for (const q of jolts[w]) jolt(s, q, t); }); return ss; } };
}
const sword = (r) => [r.pos[B.sword], V(0, 1, 0).applyQuaternion(r.rot[B.sword])];
const part = (r, n) => { const [f, t, R, up] = BODY[n], a = r.pos[B[f]], e = up ? V(0, up, 0).applyQuaternion(r.rot[B.head]).add(r.pos[B.head]) : r.pos[B[t]], d = e.clone().sub(a), l = d.length(); return [a, d.divideScalar(l), l, R]; };
const touch = ([p, d], from, to, r, n) => { const [a, e, l, R] = part(r, n), q = near(p, d, from, to, a, e, 0, l); q.gap = q.d - R; return q; };
export const nearest = (sw, from, to, r, list = PARTS) => { let m; for (const n of list) { const q = touch(sw, from, to, r, n); if (!m || q.gap < m.gap) { m = q; m.name = n; } } return m; };
// small changes that make every contact of the exchange true (least squares)
export function fit(ex, targets, rounds = 22, seed = 1) {
  const W = world(ex), n = 2 + ex.contacts.length * 2 * PER, long = ex.sides.map((s) => LONG[s.school]);
  let p = new Array(n).fill(0); p[0] = FAR; const sides = []; ex.contacts.forEach((q, i) => { if (q.type == 'blades' && rounds) for (const w of [0, 1]) { const j = 2 + (i * 2 + w) * PER; p[j + 3] = (w ? .12 : -.05) * seed; p[j + 4] = (w ? .1 : .16) * seed; } });
  const residuals = (p) => {
    const r = [(p[0] - FAR) / .3, p[1] / .15];
    ex.contacts.forEach((q, i) => {
      const [a, b] = W.states(q.t, p, q), ra = solve(a), rb = solve(b), sa = sword(ra), sb = sword(rb), R = [ra, rb], sw = [sa, sb];
      if (q.type == 'blades') { const rng = (w) => q.by === undefined ? [.45, .85] : q.by == w ? [.5, long[w] - .18] : [.16, .62], g = near(...sa, ...rng(0), ...sb, ...rng(1)), v = g.C.clone().sub(g.A), m = V().crossVectors(sa[1], sb[1]); if (m.length() < .05) m.set(0, 1, 0); m.normalize(); const s = sides[i]; if (s && m.dot(s) < 0) m.negate(); v.addScaledVector(m, -.022); r.push(v.x * 45, v.y * 45, v.z * 45, Math.max(0, Math.abs(sa[1].dot(sb[1])) - .77) * 14);
        // the blow would reach the body, if the other sword was not there
        for (const w of q.by === undefined ? [0, 1] : [q.by]) r.push(Math.max(0, nearest(sw[w], .7, long[w], R[1 - w], ['chest', 'head', 'uarmR', 'uarmL', 'belly', 'farmR', 'thighL']).gap - .22) * 3); }
      else { const w = q.by, seg = q.pommel ? [-.31, -.27] : [long[w] - .3, long[w] - .02], g = touch(sw[w], ...seg, R[1 - w], targets[i]); r.push((g.gap + .004) * 45); }
      for (const w of [0, 1]) { const hitting = q.type == 'hit' && q.by == w; r.push(Math.max(0, -nearest(sw[w], .1, long[w], R[1 - w], hitting ? PARTS.filter((x) => x != targets[i]) : PARTS).gap) * 22); const st = R[w].st; r.push(st.missR * 25, Math.max(0, st.wrist - 72) / 9, Math.max(0, .16 - near(...sw[w], .25, long[w], ...((x) => [x[0], x[1], 0, x[2]])(part(R[w], 'chest'))).d) * 15); }
      for (const w of [0, 1]) { const j = 2 + (i * 2 + w) * PER, own = q.by === undefined ? 1 : q.by == w ? .6 : 1.35; for (let k = 0; k < PER; k++) r.push(p[j + k] / [.13, .11, .13, .4, .4, .4, .09, .09, .22][k] / own); } // the blow keeps its line, and the parry goes to the blow
    });
    return r;
  };
  // from which side does the first sword come?
  const sideOf = () => ex.contacts.forEach((q, i) => { if (q.type != 'blades') return; const at = (t) => { const [a, b] = W.states(t, p, q); return [sword(solve(a)), sword(solve(b))]; }, [a0, b0] = at(q.t - .035), [a1, b1] = at(q.t), g = near(...a1, .2, 1.1, ...b1, .15, 1.1), v = a1[0].clone().addScaledVector(a1[1], g.s).sub(a0[0].clone().addScaledVector(a0[1], g.s)).sub(b1[0].clone().addScaledVector(b1[1], g.u).sub(b0[0].clone().addScaledVector(b0[1], g.u))), m = V().crossVectors(a1[1], b1[1]).normalize(); sides[i] = m.dot(v) < 0 ? m.negate() : m; });
  sideOf(); let r = residuals(p), cost = r.reduce((a, x) => a + x * x, 0), lam = .05;
  for (let it = 0; it < rounds; it++) {
    const J = p.map((_, j) => { const q = p.slice(); q[j] += 1e-3; const e = residuals(q); return e.map((x, i) => (x - r[i]) / 1e-3); }); const H = J.map((a, i) => J.map((b, j) => { let s = 0; for (let k = 0; k < r.length; k++) s += a[k] * b[k]; return s; })), g = J.map((a) => a.reduce((s, x, k) => s + x * r[k], 0));
    let ok = false; for (let tr = 0; tr < 6; tr++) { const x = lin(H.map((row, i) => row.map((v, j) => i == j ? v * (1 + lam) + 1e-9 : v)), g.map((v) => -v)), q = p.map((v, i) => v + clamp(x[i], -.25, .25)), e = residuals(q), c = e.reduce((a, v) => a + v * v, 0); if (c < cost) { const gain = cost - c; p = q; r = e; cost = c; lam = Math.max(1e-4, lam * .35); ok = gain > 1e-4; break; } lam *= 4; }
    if (!ok) break;
  }
  return { p, cost, sides, targets };
}
function lin(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let k = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[k][i])) k = j; [M[i], M[k]] = [M[k], M[i]]; for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; if (f) for (let l = i; l <= n; l++) M[j][l] -= f * M[i][l]; } } const x = []; for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; } return x; }
// tries each part of the body that the blow looks for and keeps the easiest
export function best(ex) { return tries(ex)[0]; }
export function tries(ex, wide) {
  const hits = ex.contacts.map((q) => q.type == 'hit' ? q.list : [null]); let combos = [[]]; for (const l of hits) combos = combos.flatMap((c) => l.map((x) => [...c, x])); const first = combos.map((t) => { const f = fit(ex, t, 6); f.cost *= 1 + .06 * t.reduce((s, x, i) => s + (x ? hits[i].indexOf(x) : 0), 0); return f; }).sort((a, b) => a.cost - b.cost).slice(0, wide ? 4 : 2).flatMap((f) => (wide ? [1, -1.4, 2.5, -.4] : [1, -1.4]).map((seed) => fit(ex, f.targets, 40, seed))); return first.sort((a, b) => a.cost - b.cost);
}
// every frame of both bodies; sol: { p, sides, targets } from "fit"
// from: the finished changes of every frame (settled.js), then nothing has to be calculated
export function bakePair(ex, sol, rounds = 45, from) {
  const W = world(ex), N = Math.ceil(LEN * FPS) + 1, kinds = ex.sides.map((s) => s.school), cs = ex.contacts, { F, off, report } = settle({ states: (t) => W.states(t, sol.p), N, kinds, contacts: cs, sides: sol.sides, targets: sol.targets, rounds: from ? 0 : rounds, from }), { out, st, nb } = pack(F, N, 2);
  smooth(out, N, nb, {});
  const seen = cs.map((q, i) => { const r = F[Math.round(q.t * FPS)], s = r.map(sword); if (q.type == 'blades') { const n = near(...s[0], .1, LONG[kinds[0]], ...s[1], .1, LONG[kinds[1]]); return { type: 'blades', t: q.t, gap: n.d, at: [n.s, n.u], angle: Math.acos(Math.min(1, Math.abs(s[0][1].dot(s[1][1])))) / D, p: n.A.clone().lerp(n.C, .5) }; } const w = q.by, g = reach(r[w], kinds[w], r[1 - w], sol.targets[i]); return { type: 'hit', by: w, t: q.t, gap: -g.dep, on: sol.targets[i], pommel: q.pommel, p: g.at }; });
  let handMove = 0; for (const w of [0, 1]) for (const v of off.hand[w]) handMove = Math.max(handMove, v.length());
  return { N, nb, out, st, off, hand: [B.handR, B.handR], end: LEN, marks: W.S0.map((s) => s.marks[0]), hits: seen.map((s) => [s.t, s.p, s.type == 'blades' ? 'clash' : 'arm', s.gap]), seen, report: { ...report, hand: handMove, far: sol.p[0] } };
}
