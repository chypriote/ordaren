// The end of a knight who dies: the open hand lets the sword drop, then the body tips over to its left and lies on the ground.
import * as T from '../lib/three.min.js'; import { BONES, B } from './body.js'; import { hulls, points } from './hull.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, FPS = 60, G = 9.81, nb = BONES.length, SIDE = 80, NECK = [22, 32], FALL = .8;
// a body on its knees is slow at first; it hits the ground at full speed and comes back a little
const angle = (t) => { if (t <= 0) return 0; if (t < FALL) return SIDE * (Math.cosh(3.4 * t / FALL) - 1) / (Math.cosh(3.4) - 1); const u = t - FALL; return SIDE - 3.2 * Math.exp(-u * 7) * Math.abs(Math.sin(u * 13)); };
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// o: the frames of one body; drop: the hand opens; t: the body starts to fall; root: where it stands
export function topple(o, N, { drop, t: t0, root }, kind) {
  const front = V(Math.sin(root[2] * D), 0, Math.cos(root[2] * D)), left = V(front.z, 0, -front.x), p = V(), q = new T.Quaternion(), r = new T.Quaternion(), n = new T.Quaternion();
  const read = (i, j) => { p.fromArray(o.p, (i * nb + j) * 3); q.fromArray(o.q, (i * nb + j) * 4); }, write = (i, j) => { p.toArray(o.p, (i * nb + j) * 3); q.toArray(o.q, (i * nb + j) * 4); };
  // the sword: it falls from the hand, the point touches first, then the grip goes down
  const i0 = Math.round(drop * FPS); read(i0, B.sword); const p0 = p.clone(), q0 = q.clone(), P = points(kind), low = (q) => Math.min(...P.map(([x, y, z]) => V(x, y, z).applyQuaternion(q).y));
  const dir = V(0, 1, 0).applyQuaternion(q0), flat = dir.clone().setY(0).normalize(), end = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(flat, V(0, 1, 0)), flat, V(0, 1, 0))), alt = end.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI)), q1 = Math.abs(q0.dot(end)) > Math.abs(q0.dot(alt)) ? end : alt, to = p0.clone().addScaledVector(left, -.1);
  for (let i = i0 + 1; i < N; i++) { const t = (i - i0) / FPS, u = Math.min(1, t / .42); q.copy(q0).slerp(q1, u * u); p.copy(p0).lerp(to, ease(u)); p.y = Math.max(p0.y - G * t * t / 2, .022 - low(q)); write(i, B.sword); }
  // the body: one turn for all bones around the left knee, and never under the ground
  read(Math.round(t0 * FPS), B.shinL); const pivot = p.clone().addScaledVector(left, .08).setY(0), shells = hulls().map((h) => ({ ...h, pts: h.t.flatMap(([v]) => Array.from({ length: Math.ceil(v.length / 9) }, (_, k) => V(v[k * 9], v[k * 9 + 1], v[k * 9 + 2]))) })), under = (i, names) => { let m = 9; for (const h of shells) { if (!names.test(h.name)) continue; read(i, h.j); for (const x of h.pts) m = Math.min(m, V().copy(x).applyQuaternion(q).y + p.y); } return m; };
  const part = (i, j) => p.fromArray(o.p, (i * nb + j) * 3).clone(), bend = (i, [root_, tip, names], a, x) => { const c = part(i, B[root_]), d = part(i, B[tip]).sub(c); x ??= V(d.z, 0, -d.x).normalize(); n.setFromAxisAngle(x, a * D); BONES.forEach((name, j) => { if (!names.test(name)) return; read(i, j); p.sub(c).applyQuaternion(n).add(c); q.premultiply(n); write(i, j); }); return x; }; // a > 0: the tip goes down
  const limp = (t) => ease((t - FALL * .55) / (FALL * .75)), LIMBS = [['thighR', 'shinR', /^(thigh|knee|shin|foot|toe|tasset)R$/, 0, 12], ['uarmL', 'farmL', /^(uarm|elbow|farm|wrist|hand|finger.|thumb)L$/, 0], ['farmL', 'handL', /^(farm|wrist|hand|finger.|thumb)L$/, 0], ['uarmR', 'farmR', /^(uarm|elbow|farm|wrist|hand|finger.|thumb)R$/, 0, 38], ['farmR', 'handR', /^(farm|wrist|hand|finger.|thumb)R$/, 0]], turn = [];
  const from = Math.round(t0 * FPS), tip = (i) => {
    const t = i / FPS - t0, a = angle(t), s = limp(t); r.setFromAxisAngle(front, -a * D);
    // the neck gives way, so that the head reaches the ground
    read(i, B.neck); const c = p.clone(); n.setFromAxisAngle(front, -NECK[0] * s * D); q.premultiply(n); write(i, B.neck); read(i, B.head); p.sub(c).applyQuaternion(n).add(c); q.premultiply(n.setFromAxisAngle(front, -NECK[1] * s * D)); write(i, B.head);
    for (let j = 0; j < nb; j++) { if (j == B.sword) continue; read(i, j); p.sub(pivot).applyQuaternion(r).add(pivot); q.premultiply(r); write(i, j); }
    bend(i, ['thighL', 'shinL', /^(thigh|knee|shin|foot|toe|tasset)L$/], -17 * s); // the hip lies on the ground too
    const up = -Math.min(under(i, /^(pelvis|belly|chest|thigh|knee|shin|foot|toe|tasset|head)/), .05 + under(i, /^shoulder/)); for (let j = 0; j < nb; j++) if (j != B.sword) o.p[(i * nb + j) * 3 + 1] += up;
  };
  // arms and the upper leg sink until they lie on the ground, or as far as they can bend; measured once, in the last frame
  const last = N - 1; tip(last); LIMBS.forEach((l, k) => { let a = 0; if (l[4] && k == 0) a = l[4]; else { const own = new RegExp(`^(${/uarm/.test(l[0]) ? 'uarm|elbow' : 'wrist|hand'})${l[0].slice(-1)}( cuff)?$`); const x = bend(last, l, 60); a = 60; while (a > -60 && under(last, own) < .004) { bend(last, l, -2, x); a -= 2; } if (l[4] && a > l[4]) { bend(last, l, l[4] - a, x); a = l[4]; } turn[k] = a; return; } bend(last, l, a); turn[k] = a; });
  for (let i = from; i < last; i++) { tip(i); const s = limp(i / FPS - t0); if (s > 0) LIMBS.forEach((l, k) => bend(i, l, turn[k] * s)); }
}
