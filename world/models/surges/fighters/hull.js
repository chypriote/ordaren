// The true size of the armor and of each sword, for the rule "no sword goes through a knight".
// Each piece of armor is wrapped in a few flat planes (a convex shell). A sword is a set of points: both edges, the middle, the guard and the pommel.
import * as T from '../../lib/three.min.js'; import { parts, sword, SWORDS } from './armor.js'; import { B } from './body.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const DIRS = (() => { const o = [], n = 66; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; o.push([Math.cos(a) * r, y, Math.sin(a) * r]); } for (const a of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) o.push(a, a.map((x) => -x)); return o; })(), K = DIRS.length;
let shells; // [{ bone, name, j, d: Float64Array, c, r }]
export function hulls() {
  if (shells) return shells; const by = new Map();
  for (const p of parts()) { if (/finger|thumb/.test(p.bone)) continue; const g = p.name == 'Neck guard' ? 'collarL' : /Visor|Helmet|holder/.test(p.name) ? 'head' : /Upper thigh/.test(p.name) ? p.bone + ' top' : /cuff/.test(p.name) ? p.bone + ' cuff' : p.bone; let h = by.get(g); if (!h) by.set(g, h = { name: g, bone: p.bone, j: B[p.bone], v: [], t: [] }); h.t.push([p.geo.attributes.position.array, p.geo.index.array]); const a = p.geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) h.v.push([a[i], a[i + 1], a[i + 2]]); }
  shells = [...by.values()].map((h) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const v of h.v) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); } const c = V(...lo.map((x, k) => (x + hi[k]) / 2)), r = Math.max(...h.v.map((v) => Math.hypot(v[0] - c.x, v[1] - c.y, v[2] - c.z))), d = DIRS.map((n) => Math.max(...h.v.reduce((m, v) => { const s = n[0] * v[0] + n[1] * v[1] + n[2] * v[2]; if (s > m[0]) m[0] = s; return m; }, [-9]))); return { name: h.name, bone: h.bone, j: h.j, c, r, d, t: h.t }; });
  return shells;
}
// the points of a sword, in the space of the sword: [x, y, z, distance along the sword]
const pts = {};
export function points(kind) { return pts[kind] ??= (() => { const s = SWORDS[kind], b = sword(kind).blade.attributes.position.array, rows = new Map(), o = []; for (let i = 0; i < b.length; i += 3) { const y = Math.round(b[i + 1] * 1e4), m = rows.get(y) ?? [9, -9]; m[0] = Math.min(m[0], b[i]); m[1] = Math.max(m[1], b[i]); rows.set(y, m); } let last = -9; for (const [y, [l, h]] of [...rows].sort((a, b) => a[0] - b[0])) { if (y / 1e4 - last < .024 && y / 1e4 < s.len - .001) continue; last = y / 1e4; o.push([(l + h) / 2, last, 0]); if (h - l > .012) o.push([l, last, 0], [h, last, 0]); } for (const x of [-1, -.5, .5, 1]) o.push([x * s.quillon, .122 + s.up * x * x, 0]); o.push([0, -.285 - s.pommel * .8, 0], [0, -.26, 0]); return o; })(); }
// how far the middle lines of two blades must be apart along m (from the first to the second), so that the edges and the flats do not cut each other
const rowsOf = {}, wide = (kind, y) => { const R = rowsOf[kind] ??= (() => { const m = new Map(); for (const p of points(kind)) if (p[1] > .13) m.set(p[1], [...(m.get(p[1]) ?? []), p[0]]); return [...m].map(([y, x]) => [y, Math.min(...x), Math.max(...x)]).sort((a, b) => a[0] - b[0]); })(); let r = R[0]; for (const q of R) { if (q[0] > y + .012) break; r = q; } return r; };
export function apart(ka, ya, qa, kb, yb, qb, m) { const one = (k, y, q, s) => { const x = new T.Vector3(1, 0, 0).applyQuaternion(q).dot(m) * s, z = Math.abs(new T.Vector3(0, 0, 1).applyQuaternion(q).dot(m)), [, l, h] = wide(k, y); return Math.max(l * x, h * x) + SWORDS[k].th * z; }; return one(ka, ya, qa, 1) + one(kb, yb, qb, -1) + .004; }
const m1 = new T.Matrix4(), q0 = new T.Quaternion(), v0 = V(), v1 = V();
// where a sword is deepest in each shell of a body. sp, sq: sword; pos(j), rot(j): bones of the body; skip(name, y): what may touch
export function depths(kind, sp, sq, pos, rot, skip, out = [], only, pad = 0) { // only: a list of shells, then also the distance to a shell that is not reached (dep < 0)
  const P = points(kind), L = SWORDS[kind].len; out.length = 0; const up = v1.set(0, 1, 0).applyQuaternion(sq).clone();
  for (const h of hulls()) {
    if (only ? !only.includes(h.name) : skip?.(h.name)) continue; const bp = pos(h.j), bq = rot(h.j), c = v0.copy(h.c).applyQuaternion(bq).add(bp).sub(sp), s = Math.max(-.36, Math.min(L, c.dot(up))), dd = c.addScaledVector(up, -s).length(), pd = typeof pad == 'function' ? pad(h.name) : pad; if (!only && (dd > h.r + .17 + pd || dd > h.r + .09 + pd && s > .3)) continue;
    q0.copy(bq).invert(); const rq = q0.clone().multiply(sq), o = v0.copy(sp).sub(bp).applyQuaternion(q0).clone(); m1.makeRotationFromQuaternion(rq); const e = m1.elements; let best = only ? -9 : 0, bk = 0, bi = 0;
    for (let i = 0; i < P.length; i++) { const p = P[i]; if (skip?.(h.name, p[1])) continue; const x = e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + o.x, y = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + o.y, z = e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + o.z; let m = -9, mk = 0; for (let k = 0; k < K; k++) { const n = DIRS[k], g = n[0] * x + n[1] * y + n[2] * z - h.d[k] - pd; if (g > m) { m = g; mk = k; if (m > -best) break; } } if (-m > best) { best = -m; bk = mk; bi = i; } }
    if (only || best > 0) out.push({ name: h.name, bone: h.bone, dep: best, n: V(...DIRS[bk]).applyQuaternion(bq), s: P[bi][1], at: V(...P[bi]).applyQuaternion(sq).add(sp) });
  }
  return out;
}
// the own hand holds the sword, and so does the second hand in a strong blow
export const own = (two) => (name, y) => name == 'handR' || two > .1 && name == 'handL';
// the exact answer: does the drawn blade, guard or pommel cut a drawn plate? (slow: each triangle of the armor against the lines of the sword)
export function cuts(kind, sp, sq, h, bp, bq) {
  const P = points(kind), rows = new Map(), segs = [], q = bq.clone().invert(), M = (p) => V(p[0], p[1], p[2]).applyQuaternion(sq).add(sp).sub(bp).applyQuaternion(q); P.filter((p) => p[1] > .13).forEach((p) => rows.set(p[1], [...(rows.get(p[1]) ?? []), p])); let l; for (const r of rows.values()) { const x = r.map(M); if (x[2]) segs.push([x[1], x[2]]); if (l) { segs.push([l[0], x[0]]); if (l[2] && x[2]) segs.push([l[1], x[1]], [l[2], x[2]]); } l = x; }
  const g = P.filter((p) => p[1] > .06 && Math.abs(p[0]) > .03 && p[1] < .2).sort((a, b) => a[0] - b[0]).map(M); if (g.length > 1) segs.push([g[0], g.at(-1)]); segs.push([M([0, .1, 0]), M(P.at(-2))]);
  const S = segs.filter(([a, b]) => { const d = b.clone().sub(a), t = Math.max(0, Math.min(1, h.c.clone().sub(a).dot(d) / d.lengthSq())); return a.clone().addScaledVector(d, t).distanceTo(h.c) < h.r; }).map(([a, b]) => [a, b.clone().sub(a)]);
  for (const [a, d] of S) for (const [p, id] of h.t) for (let i = 0; i < id.length; i += 3) { const u = id[i] * 3, v = id[i + 1] * 3, w = id[i + 2] * 3, e1x = p[v] - p[u], e1y = p[v + 1] - p[u + 1], e1z = p[v + 2] - p[u + 2], e2x = p[w] - p[u], e2y = p[w + 1] - p[u + 1], e2z = p[w + 2] - p[u + 2], hx = d.y * e2z - d.z * e2y, hy = d.z * e2x - d.x * e2z, hz = d.x * e2y - d.y * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-12) continue; const f = 1 / det, sx = a.x - p[u], sy = a.y - p[u + 1], sz = a.z - p[u + 2], uu = f * (sx * hx + sy * hy + sz * hz); if (uu < 0 || uu > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, vv = f * (d.x * qx + d.y * qy + d.z * qz); if (vv < 0 || uu + vv > 1) continue; const t = f * (e2x * qx + e2y * qy + e2z * qz); if (t >= 0 && t <= 1) return true; }
  return false;
}
