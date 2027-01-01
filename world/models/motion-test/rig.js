// Puts a still figure of the new style on the skeleton of the old knights (../knights/body.js).
// A figure gives its joints as it stands. Each vertex then follows one or more bones.
import * as T from 'three';
import { solve, REST, B } from '../knights/body.js';
const V = (a) => new T.Vector3(...a), DOWN = V([0, -1, 0]);
const PARENT = { belly: 'pelvis', chest: 'belly', neck: 'chest', head: 'neck', ...Object.fromEntries(['R', 'L'].flatMap((s) => [['uarm' + s, 'chest'], ['farm' + s, 'uarm' + s], ['hand' + s, 'farm' + s], ['thigh' + s, 'pelvis'], ['shin' + s, 'thigh' + s], ['foot' + s, 'shin' + s]])) };
const ORDER = ['pelvis', ...Object.keys(PARENT)];
const restQ = (n) => REST.rot[B[n]], restP = (n) => REST.pos[B[n]];

// joints: pelvis belly chest neck head top, and for R and L: sho elb wri tip hip knee ank toe
export function rig(joints, parts, sword) {
  const j = (n) => V(joints[n]), seg = { pelvis: ['pelvis', 'belly'], belly: ['belly', 'chest'], chest: ['chest', 'neck'], neck: ['neck', 'head'], head: ['head', 'top'] };
  for (const s of ['R', 'L']) Object.assign(seg, { ['uarm' + s]: ['sho' + s, 'elb' + s], ['farm' + s]: ['elb' + s, 'wri' + s], ['hand' + s]: ['wri' + s, 'tip' + s], ['thigh' + s]: ['hip' + s, 'knee' + s], ['shin' + s]: ['knee' + s, 'ank' + s], ['foot' + s]: ['ank' + s, 'toe' + s] });
  const bind = {};
  for (const n of ORDER) {
    const [a, b] = seg[n], p = j(a), limb = /arm|thigh|shin|hand/.test(n);
    const q = limb ? new T.Quaternion().setFromUnitVectors(DOWN, j(b).sub(p).normalize()).multiply(new T.Quaternion().setFromUnitVectors(DOWN.clone().applyQuaternion(restQ(n)), DOWN).multiply(restQ(n))) : restQ(n).clone();
    bind[n] = { p, q, inv: q.clone().invert() };
  }
  // distance of a point to the bone
  const line = new T.Line3(), c = new T.Vector3();
  const dist = (p, n) => { const [a, b] = seg[n]; line.set(j(a), j(b)); return line.closestPointToPoint(p, true, c).distanceTo(p); };
  const near = (p, names) => { const w = names.map((n) => [n, 1 / (dist(p, n) + .012) ** 7]).sort((a, b) => b[1] - a[1]).slice(0, 3), sum = w.reduce((s, x) => s + x[1], 0); return w.map(([n, v]) => [n, v / sum]); };

  const skinned = parts.map(({ mesh, weights }) => {
    const pos = mesh.geometry.attributes.position, still = Float32Array.from(pos.array), w = [], p = new T.Vector3();
    for (let i = 0; i < pos.count; i++) { p.fromArray(still, i * 3); w.push(typeof weights == 'function' ? weights(p, near) : [[weights, 1]]); }
    mesh.frustumCulled = false;
    return { mesh, pos, still, w };
  });

  const legRatio = (j('hipL').distanceTo(j('kneeL')) + j('kneeL').distanceTo(j('ankL'))) / .875;
  const at = {}, v = new T.Vector3(), out = new T.Vector3(), tmp = new T.Vector3();
  return function pose(s, mem, time) {
    const sol = solve(s, mem), rot = (n) => sol.rot[B[n]];
    for (const n of ORDER) {
      const b = bind[n], D = rot(n).clone().multiply(b.inv), up = PARENT[n];
      const p = up ? b.p.clone().sub(bind[up].p).applyQuaternion(at[up].D).add(at[up].p) : sol.pos[B.pelvis].clone().sub(restP('pelvis')).multiplyScalar(legRatio).add(b.p);
      at[n] = { p, D, from: b.p };
    }
    // the lower foot stays on the ground
    const low = (k) => (sol.pos[B['foot' + k]].y - restP('foot' + k).y) * legRatio + bind['foot' + k].p.y - at['foot' + k].p.y;
    const lift = sol.pos[B.footR].y < sol.pos[B.footL].y ? low('R') : low('L');
    for (const n of ORDER) at[n].p.y += lift;
    for (const { mesh, pos, still, w } of skinned) {
      for (let i = 0; i < pos.count; i++) {
        out.set(0, 0, 0);
        for (const [n, k] of w[i]) { const a = at[n]; v.fromArray(still, i * 3).sub(a.from).applyQuaternion(a.D).add(a.p); out.addScaledVector(v, k); }
        pos.setXYZ(i, out.x, out.y, out.z);
      }
      if (mesh.userData.cloth) mesh.userData.cloth(pos, still, time);
      pos.needsUpdate = true; mesh.geometry.computeVertexNormals();
    }
    if (sword) { // in the right hand, as on the old knights
      const hand = at.handR, grip = tmp.set(.03, -.088, .012).applyQuaternion(rot('handR')).add(hand.p);
      const d = s.Dr.clone().normalize(), flat = V([0, 0, 1]).applyQuaternion(rot('handR')); flat.addScaledVector(d, -flat.dot(d)).normalize();
      const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(flat, d, new T.Vector3().crossVectors(flat, d)));
      sword.group.quaternion.copy(q).multiply(sword.q.clone().invert());
      sword.group.position.copy(grip).sub(sword.grip.clone().applyQuaternion(sword.group.quaternion));
    }
  };
}
