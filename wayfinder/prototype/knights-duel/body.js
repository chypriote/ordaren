// PROTOTYPE, throwaway. One skeleton for every knight. A pose says where the hips, the feet, the sword and the look go;
// this file turns it into the place and the turn of each bone. Metres; the rest pose stands with hanging arms, facing +z, left is +x.
import * as T from './lib/three.module.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), Y = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1), D = Math.PI / 180;
export const LEN = { thigh: .445, shin: .43, ankle: .095, ball: .15, uarm: .31, farm: .275, hip: .105, sho: .205, shoY: .2 };
export const BONES = ['pelvis', 'belly', 'chest', 'neck', 'head', ...['R', 'L'].flatMap((s) => ['shoulder', 'uarm', 'elbow', 'farm', 'wrist', 'hand', 'finger1', 'finger2', 'finger3', 'thumb', 'thigh', 'knee', 'shin', 'foot', 'toe', 'tasset'].map((n) => n + s)), 'sword'];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
export const GRIP2 = .2; // the second hand holds this far below the first one
const basis = (x, y, z) => Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
// a bone whose -y goes along dir, and whose front turns to "front"
const along = (dir, front) => { const y = dir.clone().negate(), z = front.clone().addScaledVector(y, -front.dot(y)).normalize(), x = V().crossVectors(y, z); return basis(x, y, z); };
// two bones of one hinge: x is the axis of the elbow or the knee
const hinge = (dir, x) => { const y = dir.clone().negate(), z = V().crossVectors(x, y).normalize(); return basis(V().crossVectors(y, z), y, z); };
const flat = (v, n) => v.clone().addScaledVector(n, -v.dot(n));
const ypr = (yaw, pitch, roll) => Q().setFromEuler(new T.Euler(pitch * D, yaw * D, roll * D, 'YXZ'));
const ik = (a, tgt, l1, l2, pole) => { // middle joint, bend direction, missing length
  const n = tgt.clone().sub(a), full = n.length(), d = Math.min(full, (l1 + l2) * .997); n.divideScalar(full || 1);
  const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), h = l1 * Math.sqrt(Math.max(0, 1 - ca * ca)), p = flat(pole, n).normalize();
  return { m: a.clone().addScaledVector(n, ca * l1).addScaledVector(p, h), e: a.clone().addScaledVector(n, d), p, n, miss: Math.max(0, full - d) };
};
// pose: P hips, yaw, tw (extra turn of the chest), ln lean, sd lean to the side, R/L feet {p,yaw,lift,pitch}, H grip, Dr blade, two, O free hand, oc how open it is, look
export function solve(s, mem) {
  const pos = BONES.map(() => V()), rot = BONES.map(() => Q()), set = (n, p, q) => { pos[B[n]].copy(p); rot[B[n]].copy(q); };
  const at = (n, x, y, z) => V(x, y, z).applyQuaternion(rot[B[n]]).add(pos[B[n]]);
  const st = { two: s.two, missR: 0, missL: 0, missFoot: 0, wrist: 0, want: V() };
  const P = s.P.clone(), qp = ypr(s.yaw + s.tw * .15, s.ln * .45, s.sd * .4), qb = ypr(s.yaw + s.tw * .5, s.ln * .8, s.sd * .7), qc = ypr(s.yaw + s.tw, s.ln, s.sd);
  // legs first: they can pull the hips down
  const feet = {};
  for (const k of ['R', 'L']) {
    const f = s[k], sx = k == 'R' ? -1 : 1, fq = ypr(f.yaw, 0, 0), ball0 = V(f.p.x, 0, f.p.z).add(V(0, 0, LEN.ball).applyQuaternion(fq));
    const hip = () => V(sx * LEN.hip, -.03, 0).applyQuaternion(qp).add(P), max = (LEN.thigh + LEN.shin) * .99;
    let pitch = f.pitch || 0, ank;
    const place = () => { ank = V(0, LEN.ankle, -LEN.ball).applyQuaternion(ypr(f.yaw, pitch, 0)).add(ball0); ank.y += f.lift; };
    place(); for (let i = 0; i < 60 && ank.distanceTo(hip()) > max && pitch < 58; i++) { pitch += 1; place(); }
    const over = ank.distanceTo(hip()) - max; if (over > 0) { const h = hip(), dx = Math.hypot(h.x - ank.x, h.z - ank.z), y = Math.sqrt(Math.max(0, max * max - dx * dx)); const down = h.y - (ank.y + y); P.y -= Math.min(.3, Math.max(0, down)); st.pull = s.P.y - P.y; st.want.add(ank.clone().sub(h).setY(0).normalize().multiplyScalar(over)); st.missFoot = Math.max(st.missFoot, ank.distanceTo(hip()) - max); }
    feet[k] = { hip, ank: () => ank, pitch: () => pitch, sx, f };
  }
  set('pelvis', P, qp); set('belly', at('pelvis', 0, .1, 0), qb); set('chest', at('belly', 0, .17, 0), qc);
  for (const k of ['R', 'L']) {
    const { hip, ank, pitch, sx, f } = feet[k], h = hip(), a = ank(), out = V(Math.sin((f.yaw + sx * 6) * D), 0, Math.cos((f.yaw + sx * 6) * D)), front = Z.clone().applyQuaternion(qp);
    const r = ik(h, a, LEN.thigh, LEN.shin, out.multiplyScalar(1.4).add(front.setY(0)).add(V(sx * .15, 0, 0).applyQuaternion(qp)).add(V(0, .35, 0)));
    const td = r.m.clone().sub(h).normalize(), sd = r.e.clone().sub(r.m).normalize();
    const hx = V().crossVectors(r.p, r.n).normalize(); set('thigh' + k, h, hinge(td, hx)); set('shin' + k, r.m, hinge(sd, hx)); set('knee' + k, r.m, rot[B['thigh' + k]].clone().slerp(rot[B['shin' + k]], .5));
    set('foot' + k, r.e, ypr(f.yaw, pitch(), 0)); set('toe' + k, at('foot' + k, 0, -LEN.ankle + .03, LEN.ball), ypr(f.yaw, pitch() > 0 ? pitch() * .12 : pitch(), 0));
    // the hanging hip plate goes with the thigh
    const lt = td.clone().applyQuaternion(qp.clone().invert()), fw = Math.atan2(lt.z, -lt.y), sw = Math.atan2(lt.x, -lt.y);
    set('tasset' + k, at('pelvis', sx * .1, -.1, .085), qp.clone().multiply(Q().setFromEuler(new T.Euler(-(fw > 0 ? fw * .93 : fw * .25), 0, sx * Math.max(-.1, sx * sw) * .8))));
  }
  set('neck', at('chest', 0, .275, -.012), qc.clone().slerp(ypr(s.yaw + s.tw, s.ln * .4, 0), .6));
  { const n = pos[B.neck], d = s.look.clone().sub(at('neck', 0, .12, 0)), l = d.applyQuaternion(rot[B.neck].clone().invert()), yw = Math.max(-78, Math.min(78, Math.atan2(l.x, l.z) / D)), pt = Math.max(-28, Math.min(38, -Math.atan2(l.y, Math.hypot(l.x, l.z)) / D));
    const hq = rot[B.neck].clone().multiply(ypr(yw, pt, s.tilt || 0)); rot[B.neck].slerp(hq, .35); set('head', at('neck', 0, .072, .006), hq); }
  // arms
  let kR; const arm = (k, hold, dir, free, w) => {
    const sx = k == 'R' ? -1 : 1, up = Y.clone().applyQuaternion(qc);
    let sh = at('chest', sx * LEN.sho, LEN.shoY, 0); if (w < 1) { const d = free.distanceTo(sh); free = free.clone().addScaledVector(V(sx, -.35, .25).applyQuaternion(qc), .3 * (1 - w) * Math.exp(-((d / .24) ** 2))); } // a free hand goes around its own shoulder
    const aim = w > .5 ? hold : free, rel = aim.clone().sub(sh).applyQuaternion(qc.clone().invert());
    const reach = Math.min(1, rel.length() / .6); sh = at('chest', sx * (LEN.sho - .035 * Math.max(0, Math.min(1, -sx * rel.x / .4))), LEN.shoY + .05 * Math.max(0, Math.min(1, rel.y / .5)), .05 * Math.max(-.6, Math.min(1, rel.z / .55)) * reach);
    const high = Math.max(0, Math.min(1, (rel.y + .05) / .45)), low = (1 - w) * (1 - high), pole = V(sx * (.75 + .3 * high - .4 * low), -1 + .55 * high + .4 * low, -.35 + .75 * high - .65 * low).applyQuaternion(qc); if (mem) { const m = (mem['p' + k] ??= pole.clone().normalize()); m.lerp(pole.normalize(), .3).normalize(); pole.copy(m); } if (k == 'R' && s.elb) { const n = aim.clone().sub(sh).normalize(), e = flat(s.elb, n); pole.copy(flat(pole, n)).normalize(); e.addScaledVector(pole, -Math.min(0, e.dot(pole))); pole.addScaledVector(e, 5); } // the elbow makes room for the sword, but never jumps to the other side of the arm
    // hand on the grip: the axis of the grip in the hand is fixed, so only the turn around the blade is free
    const palm = V(-sx * .03, -.088, .012);
    // the grip lies more or less slanted in the palm, as in a cut or in a thrust
    const M0 = () => { const th = F.angleTo(dir) / D, a = Math.max(-14, Math.min(54, 88 - th)) * D, gl = V(0, -Math.sin(a), Math.cos(a)), kn = V(0, -Math.cos(a), -Math.sin(a)); return basis(kn, gl, V().crossVectors(kn, gl)).invert(); };
    let kk, F = (w > .5 ? hold : free).clone().sub(sh).normalize(), hq, wr, r;
    const onGrip = () => { const c = flat(F, dir), dn = flat(V(0, -1, 0), dir); const k2 = c.multiplyScalar(1).addScaledVector(dn, .42 + .5 * Math.max(0, F.dot(dir))); if (mem?.['k' + k]) k2.multiplyScalar(.5).addScaledVector(flat(mem['k' + k], dir), .42); if (k2.lengthSq() < 1e-4) k2.copy(flat(Z.clone().applyQuaternion(qc), dir)); k2.normalize(); kk = k2; return basis(k2, dir, V().crossVectors(k2, dir)).multiply(M0()); };
    const open = () => r ? hinge(F, V().crossVectors(r.n, r.p).normalize()).multiply(ypr(sx * -12, -10, 0)) : along(F, V(0, .55, 0).addScaledVector(Z.clone().applyQuaternion(qc), .6).addScaledVector(V(-sx, 0, 0).applyQuaternion(qc), .12));
    for (let i = 0; i < 5; i++) {
      const parts = []; if (w > 0) { const q = onGrip(); parts.push([w, q, hold.clone().sub(palm.clone().applyQuaternion(q))]); } if (w < 1) { const q = open(); parts.push([1 - w, q, free.clone()]); }
      if (parts.length == 2) { hq = parts[1][1].clone().slerp(parts[0][1], w); wr = parts[1][2].clone().lerp(parts[0][2], w); } else[, hq, wr] = parts[0];
      r = ik(sh, wr, LEN.uarm, LEN.farm, pole); F = r.e.clone().sub(r.m).normalize();
    }
    if (k == 'R') kR = kk; if (mem && kk) mem['k' + k] = kk.clone();
    const u = r.m.clone().sub(sh).normalize(), hx = V().crossVectors(r.n, r.p).normalize();
    set('uarm' + k, sh, hinge(u, hx)); set('farm' + k, r.m, hinge(F, hx)); set('elbow' + k, r.m, rot[B['uarm' + k]].clone().slerp(rot[B['farm' + k]], .5));
    const sw = Q().setFromUnitVectors(V(0, -1, 0), u.clone().applyQuaternion(qc.clone().invert())); set('shoulder' + k, sh, qc.clone().multiply(Q().slerp(sw, .52)));
    set('hand' + k, r.e, hq);
    { const fq = rot[B['farm' + k]], l = fq.clone().invert().multiply(hq); let a = 2 * Math.atan2(l.y, l.w); const m = mem?.['t' + k] ?? 0; a += Math.round((m - a) / (2 * Math.PI)) * 2 * Math.PI; if (mem) mem['t' + k] = a; set('wrist' + k, r.e, fq.clone().multiply(Q().setFromAxisAngle(Y, a * .8))); }
    const wa = V(0, -1, 0).applyQuaternion(hq).angleTo(F) / D; if (k == 'R') st.bend = V().crossVectors(V(0, -1, 0).applyQuaternion(hq), F).normalize().multiplyScalar(Math.max(0, wa - 70)); st.wrist = Math.max(st.wrist, w > .5 ? wa : 0);
    const c = w > .5 ? 1 : 1 - s.oc, cu = (n, d) => Q().setFromAxisAngle(Z, -sx * d * D * (n));
    // fingers bend to the palm, around the front axis of the hand
    const g = hq.clone().multiply(Q().setFromAxisAngle(X, -.35 * c)); set('finger1' + k, V(0, -.092, .004).applyQuaternion(hq).add(r.e), g.clone().multiply(cu(.12 + .95 * c, 82)));
    set('finger2' + k, at('finger1' + k, 0, -.04, 0), g.clone().multiply(cu(.2 + 1.9 * c, 82))); set('finger3' + k, at('finger2' + k, 0, -.03, 0), g.clone().multiply(cu(.25 + 2.65 * c, 82)));
    set('thumb' + k, V(-sx * .014, -.03, .036).applyQuaternion(hq).add(r.e), hq.clone().multiply(cu(.25 + .5 * c, 60)).multiply(Q().setFromAxisAngle(X, -.75 + .55 * c)));
    return r.miss;
  };
  st.missR = arm('R', s.H, s.Dr, s.H, s.held ?? 1);
  st.missL = arm('L', s.H.clone().addScaledVector(s.Dr, -GRIP2), s.Dr, s.O, s.two);
  if (s.held !== 0) { // the sword sits in the right hand, so a short arm moves the sword and not the hand
    const c = V(.03, -.088, .012).applyQuaternion(rot[B.handR]).add(pos[B.handR]), d = s.Dr.clone(), e = flat(kR, d).normalize(); set('sword', c, basis(e, d, V().crossVectors(e, d)));
  }
  return { pos, rot, st };
}
export const REST = solve({ P: V(0, 1, 0), yaw: 0, tw: 0, ln: 0, sd: 0, R: { p: V(-.105, 0, 0), yaw: 0, lift: 0 }, L: { p: V(.105, 0, 0), yaw: 0, lift: 0 }, H: V(-.24, .9, .0), Dr: V(0, 0, 1), two: 0, held: 0, O: V(.24, .9, 0), oc: 1, look: V(0, 1.7, 5) });
