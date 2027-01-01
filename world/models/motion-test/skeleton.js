// A skeleton made for the bodies of the new style. Metres; a figure stands facing +z, its left is +x.
// A figure gives its joints as it stands. A pose says where the hips, the feet, the sword and the free hand go.
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, X = V(1, 0, 0), Z = V(0, 0, 1);
const euler = (yaw, pitch, roll = 0) => new T.Quaternion().setFromEuler(new T.Euler(pitch * D, yaw * D, roll * D, 'YXZ'));
const rotZ = (deg) => new T.Quaternion().setFromAxisAngle(Z, deg * D);
// a bone whose -y goes along dir and whose +z turns to front
const along = (dir, front) => { const y = dir.clone().normalize().negate(), z = front.clone().addScaledVector(y, -front.dot(y)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); };
const ik = (a, target, l1, l2, pole) => { // the middle joint and the end of two bones
  const n = target.clone().sub(a), d = Math.max(.05, Math.min(n.length(), (l1 + l2) * .999)); n.normalize();
  const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
  return [a.clone().addScaledVector(n, ca * l1).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - ca * ca))), a.clone().addScaledVector(n, d)];
};
const SIDES = [['R', -1], ['L', 1]], clamp = (x) => Math.max(0, Math.min(1, x));

// joints: pelvis belly chest neck head top, and for R and L: sho elb wri knu mid tip hip knee ank toe
// parts: { mesh, weights: a bone name or (point, near) => [[bone, share]], hands: true for the mesh that holds the fingers }
export function rig(joints, parts, sword) {
  const J = Object.fromEntries(Object.entries(joints).map(([n, p]) => [n, V(...p)]));
  const bind = {}, seg = {}, set = (n, a, b, q = new T.Quaternion()) => { bind[n] = { p: J[a], q, inv: q.clone().invert() }; seg[n] = [J[a], J[b]]; };
  set('pelvis', 'pelvis', 'belly'); set('belly', 'belly', 'chest'); set('chest', 'chest', 'neck'); set('neck', 'neck', 'head'); set('head', 'head', 'top');
  for (const [s] of SIDES) {
    const limb = (a, b) => along(J[b + s].clone().sub(J[a + s]), Z), hand = limb('wri', 'knu');
    set('shoulder' + s, 'sho' + s, 'elb' + s); set('foot' + s, 'ank' + s, 'toe' + s);
    for (const [n, a, b] of [['uarm', 'sho', 'elb'], ['farm', 'elb', 'wri'], ['thigh', 'hip', 'knee'], ['shin', 'knee', 'ank']]) set(n + s, a + s, b + s, limb(a, b));
    set('hand' + s, 'wri' + s, 'knu' + s, hand); set('finger' + s, 'knu' + s, 'mid' + s, hand); set('tip' + s, 'mid' + s, 'tip' + s, hand);
  }
  const line = new T.Line3(), c = V();
  const near = (p, names) => { const w = names.map((n) => { line.set(...seg[n]); return [n, 1 / (line.closestPointToPoint(p, true, c).distanceTo(p) + .012) ** 7]; }).sort((a, b) => b[1] - a[1]).slice(0, 3), sum = w.reduce((t, x) => t + x[1], 0); return w.map(([n, v]) => [n, v / sum]); };
  // a point of an arm follows only the bones of that arm, and each joint bends over a short length, so that the arm does not tear
  const step = (x) => clamp(x / .1 + .5);
  const arm = (p) => { for (const [s, x] of SIDES) {
    if (p.x * x < .2 || p.y > J['sho' + s].y + .05) continue;
    const [S, E, W, K, M] = ['sho', 'elb', 'wri', 'knu', 'mid'].map((n) => J[n + s]), along = (a, b) => { const d = b.clone().sub(a), len = d.length(), t = p.clone().sub(a).dot(d.normalize()); return { t, len, off: p.clone().sub(a).addScaledVector(d, -Math.max(-.05, Math.min(len + .05, t))).length() }; };
    const u = along(S, E), f = along(E, W), h = along(W, K);
    if (Math.min(u.off, f.off, h.off) > .1) continue;
    if (h.t >= h.len && h.off < .1) return [[(h.t < W.distanceTo(M) ? 'finger' : 'tip') + s, 1]];
    if (h.t > -.05 && h.off <= f.off) { const k = step(h.t); return [['farm' + s, 1 - k], ['hand' + s, k]]; }
    if (f.t > .05 || f.off < u.off) { const k = step(f.t); return [['uarm' + s, 1 - k], ['farm' + s, k]]; }
    const k = step(u.t); return [['chest', 1 - k], ['uarm' + s, k]]; } };

  const skinned = parts.map(({ mesh, weights, hands, drape }) => {
    const pos = mesh.geometry.attributes.position, still = Float32Array.from(pos.array), w = [], p = V();
    for (let i = 0; i < pos.count; i++) { p.fromArray(still, i * 3); w.push((hands && arm(p)) || (typeof weights == 'function' ? weights(p, near) : [[weights, 1]])); }
    mesh.frustumCulled = false;
    return { mesh, pos, still, w, drape };
  });

  const len = (a, b) => J[a].distanceTo(J[b]);
  return function pose(s) {
    const at = {}, put = (n, p, q) => { at[n] = { p, q, D: q.clone().multiply(bind[n].inv), from: bind[n].p }; };
    const on = (parent, point) => J[point].clone().sub(at[parent].from).applyQuaternion(at[parent].D).add(at[parent].p);
    const P = J.pelvis.clone().add(V(...s.hips)), qc = euler(s.yaw + s.tw, s.ln);
    // the hips give way when a leg is too short for its step
    const ank = SIDES.map(([k]) => J['ank' + k].clone().add(V(s[k][0], s[k][3], s[k][1])));
    SIDES.forEach(([k], i) => { for (let n = 0; n < 80; n++) { const hip = J['hip' + k].clone().sub(J.pelvis).applyQuaternion(euler(s.yaw, 0)).add(P); if (hip.distanceTo(ank[i]) <= (len('hip' + k, 'knee' + k) + len('knee' + k, 'ank' + k)) * .995) break; P.y -= .004; } });
    put('pelvis', P, euler(s.yaw + s.tw * .15, s.ln * .35)); put('belly', on('pelvis', 'belly'), euler(s.yaw + s.tw * .5, s.ln * .7)); put('chest', on('belly', 'chest'), qc);
    put('neck', on('chest', 'neck'), euler(s.yaw + s.tw * .6, s.ln * .5)); put('head', on('neck', 'head'), euler(s.yaw + s.tw * .25, s.ln * .25));
    SIDES.forEach(([k, x], i) => {
      const hip = on('pelvis', 'hip' + k), front = V(x * .15, 0, 1).applyQuaternion(euler(s.yaw + s[k][2], 0)), [knee, a] = ik(hip, ank[i], len('hip' + k, 'knee' + k), len('knee' + k, 'ank' + k), front);
      put('thigh' + k, hip, along(knee.clone().sub(hip), front)); put('shin' + k, knee, along(a.clone().sub(knee), front)); put('foot' + k, a, euler(s[k][2], s[k][4]));
    });
    let grip;
    SIDES.forEach(([k, x]) => {
      const armed = k == 'R' && sword, sho = on('chest', 'sho' + k), low = clamp((sho.y - (k == 'R' ? s.grip : s.free)[1] - .3) / .2), pole = V(x * .7, -.8, -.4).lerp(V(x * .15, 0, -1), low).applyQuaternion(qc) /* a hanging arm bends back, a raised arm bends out */, l1 = len('sho' + k, 'elb' + k), l2 = len('elb' + k, 'wri' + k);
      let elb, wri, q, blade;
      if (armed) { // the handle lies across the palm, so the hand follows from the blade and the forearm
        blade = V(...s.blade).normalize(); const G = V(...s.grip), hold = V(-x * .035, -len('wri' + k, 'knu' + k) * .85, 0);
        wri = G.clone();
        for (let n = 0; n < 6; n++) { [elb, wri] = ik(sho, wri, l1, l2, pole); const f = wri.clone().sub(elb); f.addScaledVector(blade, -f.dot(blade)); q = along(f, blade); wri = G.clone().sub(hold.clone().applyQuaternion(q)); }
        [elb, wri] = ik(sho, wri, l1, l2, pole); grip = hold.applyQuaternion(q).add(wri);
      } else [elb, wri] = ik(sho, V(...(k == 'R' ? s.grip : s.free)), l1, l2, pole);
      const hinge = armed ? blade : Z.clone().applyQuaternion(qc), farm = along(wri.clone().sub(elb), hinge);
      q ??= farm.clone();
      put('shoulder' + k, sho, qc.clone().slerp(along(elb.clone().sub(sho), Z.clone().applyQuaternion(qc)).multiply(bind['uarm' + k].inv), .45));
      put('uarm' + k, sho, along(elb.clone().sub(sho), hinge)); put('farm' + k, elb, farm); put('hand' + k, wri, q);
      const curl = armed ? [80, 95] : [12, 18];
      put('finger' + k, on('hand' + k, 'knu' + k), q.clone().multiply(rotZ(-x * curl[0]))); put('tip' + k, on('finger' + k, 'mid' + k), at['finger' + k].q.clone().multiply(rotZ(-x * curl[1])));
    });
    // a skirt lies over the legs: its front goes forward with a leg and its back goes back with it
    const legs = SIDES.map(([k]) => [at['thigh' + k].p, at['shin' + k].p, at['foot' + k].p]);
    const over = (p, restZ) => {
      if (p.y > at.pelvis.p.y) return;
      const front = clamp(restZ / .1), back = clamp(-restZ / .1); let ahead = 0, behind = 0; // the sides of the skirt stay
      for (const leg of legs) {
        const [a, b] = p.y > leg[1].y ? [leg[0], leg[1]] : [leg[1], leg[2]], u = clamp((a.y - p.y) / (a.y - b.y || 1)), x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, near = Math.exp(-(((p.x - x) / .13) ** 2));
        ahead = Math.max(ahead, (z + .135 - p.z) * near); behind = Math.max(behind, (p.z - z + .135) * near);
      }
      p.z += ahead * front - behind * back;
    };
    const v = V(), out = V();
    for (const { mesh, pos, still, w, drape } of skinned) {
      for (let i = 0; i < pos.count; i++) {
        out.set(0, 0, 0);
        for (const [n, k] of w[i]) { const a = at[n]; v.fromArray(still, i * 3).sub(a.from).applyQuaternion(a.D).add(a.p); out.addScaledVector(v, k); }
        if (drape) over(out, still[i * 3 + 2]);
        pos.setXYZ(i, out.x, out.y, out.z);
      }
      pos.needsUpdate = true; mesh.geometry.computeVertexNormals();
    }
    if (sword) {
      const d = V(...s.blade).normalize(), f = X.clone().applyQuaternion(at.handR.q); f.addScaledVector(d, -f.dot(d)).normalize();
      sword.group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f, d, V().crossVectors(f, d))).multiply(sword.q.clone().invert());
      sword.group.position.copy(grip).sub(sword.grip.clone().applyQuaternion(sword.group.quaternion));
    }
    return at;
  };
}
