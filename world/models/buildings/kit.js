// Small kit: textures, and parts that are merged into few meshes.
import * as T from 'three';
export const P = Math.PI / 2, TS = 3; // TS: metres for one texture
let seed = 7;
export const reseed = n => { seed = n };
export const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

function paint(kind, base) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), b = new T.Color(base);
  const sh = k => '#' + b.clone().multiplyScalar(k).getHexString();
  const line = (x, y, dx, dy) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke() };
  g.fillStyle = sh(1); g.fillRect(0, 0, 256, 256);
  if (kind == 'brick') { g.fillStyle = sh(.72); g.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let i = -1; i < 8; i++) { g.fillStyle = sh(.85 + .3 * rnd()); g.fillRect(i * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14) } }
  if (kind == 'plank') for (let r = 0; r < 10; r++) { g.fillStyle = sh(.82 + .32 * rnd()); g.fillRect(0, r * 25.6, 256, 24); g.fillStyle = sh(.55); g.fillRect(0, r * 25.6 + 24, 256, 2) }
  if (kind == 'log') for (let r = 0; r < 8; r++) { const y = r * 32, q = g.createLinearGradient(0, y, 0, y + 32), k = .9 + .2 * rnd(); q.addColorStop(0, sh(.6 * k)); q.addColorStop(.4, sh(1.15 * k)); q.addColorStop(1, sh(.45 * k)); g.fillStyle = q; g.fillRect(0, y, 256, 32) }
  if (kind == 'thatch') { for (let i = 0; i < 2600; i++) { g.strokeStyle = sh(.7 + .55 * rnd()); g.lineWidth = 1 + rnd(); line(rnd() * 256, rnd() * 256, 4 * (rnd() - .5), 26) } for (let r = 0; r < 4; r++) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, r * 64 + 58, 256, 6) } }
  if (kind == 'stone') { g.fillStyle = sh(.62); g.fillRect(0, 0, 256, 256); for (let r = 0; r < 9; r++) { let x = -rnd() * 30; while (x < 256) { const w = 20 + rnd() * 34; g.fillStyle = sh(.8 + .4 * rnd()); g.beginPath(); g.roundRect(x + 1, r * 28.5 + 1, w - 2, 26, 6); g.fill(); x += w } } }
  if (kind == 'block') { g.fillStyle = sh(.8); g.fillRect(0, 0, 256, 256); for (let r = 0; r < 5; r++) for (let i = -1; i < 4; i++) { g.fillStyle = sh(.93 + .12 * rnd()); g.fillRect(i * 80 + (r % 2) * 40 + 1, r * 51.2 + 1, 77, 49) } }
  if (kind == 'earth') { for (let r = 0; r < 9; r++) { g.fillStyle = sh(.9 + .18 * rnd()); g.fillRect(0, r * 28.5, 256, 28) } for (let i = 0; i < 900; i++) { g.fillStyle = sh(.8 + .35 * rnd()); g.fillRect(rnd() * 256, rnd() * 256, 3, 2) } }
  if (kind == 'plaster') { for (let i = 0; i < 500; i++) { g.fillStyle = sh(.93 + .12 * rnd()); g.globalAlpha = .5; g.fillRect(rnd() * 256, rnd() * 256, 20 * rnd(), 14 * rnd()) } g.globalAlpha = 1 }
  if (kind == 'tile') { for (let r = 0; r < 12; r++) for (let i = 0; i < 12; i++) { g.fillStyle = sh(.75 + .45 * rnd()); g.beginPath(); g.roundRect(i * 21.4 + 1, r * 21.4, 19, 20, [0, 0, 8, 8]); g.fill() } for (let r = 0; r < 12; r++) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, r * 21.4 + 18, 256, 3) } }
  if (kind == 'slab') for (let r = 0; r < 8; r++) { let x = -rnd() * 30; while (x < 256) { const w = 28 + rnd() * 36; g.fillStyle = sh(.75 + .45 * rnd()); g.fillRect(x, r * 32, w - 2, 30); x += w } }
  if (kind == 'turf') for (let i = 0; i < 3800; i++) { g.strokeStyle = sh(.7 + .6 * rnd()); line(rnd() * 256, rnd() * 256, 3 * (rnd() - .5), -7) }
  if (kind == 'bark') for (let i = 0; i < 300; i++) { g.strokeStyle = sh(.7 + .5 * rnd()); g.lineWidth = 2 + rnd() * 4; line(rnd() * 256, rnd() * 256, 6 * (rnd() - .5), 60) }
  if (kind == 'mat') for (let r = 0; r < 16; r++) for (let i = 0; i < 16; i++) { g.fillStyle = sh((r + i) % 2 ? .82 + .1 * rnd() : 1.05 + .12 * rnd()); g.fillRect(i * 16, r * 16, 15, 15) }
  if (kind == 'leaf') { // a row of leaves, for the patterns of the rich
    g.fillStyle = sh(.42); g.fillRect(0, 0, 256, 256); g.fillStyle = sh(1);
    for (let i = 0; i < 4; i++) { const x = i * 64 + 32; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, 236); g.quadraticCurveTo(x + s * 44, 150, x + s * 6, 40); g.quadraticCurveTo(x + s * 4, 150, x, 236); g.fill() } }
    g.fillRect(0, 6, 256, 14); g.fillRect(0, 240, 256, 12) }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
const cache = {};
export const M = (kind, col) => cache[kind + col] ??= Object.assign(new T.MeshLambertMaterial({ map: paint(kind, col), side: T.DoubleSide }), { userData: { col } });
export const C = col => cache[col] ??= new T.MeshLambertMaterial({ color: col, side: T.DoubleSide });

// ---- parts: collected in `parts`, moved by the matrix `at`, merged by build()
let parts, at = new T.Matrix4();
const v3 = p => new T.Vector3(...p);
let skin = null;
// while f runs, each material that is a key of the map is drawn with its value: this paints one building
export function dress(map, f) { const o = skin; skin = map; f(); skin = o }
export function put(geo, mat, local) { mat = skin?.get(mat) ?? mat; const g = geo.index ? geo.toNonIndexed() : geo; if (local) g.applyMatrix4(local); g.applyMatrix4(at); (parts.get(mat) ?? parts.set(mat, []).get(mat)).push(g) }
const mv = (x, y, z, ry = 0, rx = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
export function on(x, y, z, ry, f) { const o = at; at = o.clone().multiply(mv(x, y, z, ry)); f(); at = o }
export function build(f) {
  parts = new Map(); at = new T.Matrix4(); f();
  const G = new T.Group();
  for (const [mat, gs] of parts) {
    const n = gs.reduce((s, g) => s + g.attributes.position.count, 0), out = new T.BufferGeometry();
    for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ...(mat.vertexColors ? [['color', 3]] : [])]) { const a = new Float32Array(n * s); let o = 0; for (const g of gs) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length } out.setAttribute(k, new T.BufferAttribute(a, s)) }
    const m = new T.Mesh(out, mat); m.castShadow = m.receiveShadow = true; G.add(m);
  }
  return G;
}
export function box(w, h, d, m, x = 0, y = 0, z = 0, ry = 0, ts = TS) { // y is the bottom
  const g = new T.BoxGeometry(w, h, d), u = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; u.setXY(k, u.getX(k) * s[f][0] / ts, u.getY(k) * s[f][1] / ts) }
  put(g, m, mv(x, y + h / 2, z, ry));
}
export function quad(pts, m) {
  const [a, b, c, d] = pts.map(v3), g = new T.BufferGeometry(), L = a.distanceTo(b) / TS, H = a.distanceTo(d) / TS;
  g.setAttribute('position', new T.BufferAttribute(new Float32Array([a, b, c, a, c, d].flatMap(v => [v.x, v.y, v.z])), 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, L, 0, L, H, 0, 0, L, H, 0, H]), 2)); g.computeVertexNormals(); put(g, m);
}
export function tri(pts, m) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pts.flat()), 3));
  const w = v3(pts[0]).distanceTo(v3(pts[1])), h = v3(pts[2]).distanceTo(v3(pts[0]).lerp(v3(pts[1]), .5));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, w / TS, 0, w / 2 / TS, h / TS]), 2)); g.computeVertexNormals(); put(g, m);
}
// roof with two slopes, ridge along z, on walls w x d whose top is at y. wall = null: no gable
export function gable(w, d, h, m, wall, x, y, z, o = .5, th = .3) {
  const k = h / (w / 2);
  for (const s of [-1, 1]) {
    const p = (e, t) => [x + s * (w / 2 + o), y - o * k + t, z + e * (d / 2 + o)], q = (e, t) => [x, y + h + t, z + e * (d / 2 + o)];
    quad([p(-1, th), p(1, th), q(1, th), q(-1, th)], m); quad([p(-1, 0), p(1, 0), q(1, 0), q(-1, 0)], m); quad([p(-1, 0), p(1, 0), p(1, th), p(-1, th)], m);
    for (const e of [-1, 1]) quad([p(e, 0), q(e, 0), q(e, th), p(e, th)], m);
  }
  if (wall) for (const e of [-1, 1]) { const Z = z + e * (d / 2 - .02); tri([[x - w / 2, y, Z], [x + w / 2, y, Z], [x, y + h, Z]], wall) }
}
// roof with four slopes: a pyramid on a square house
export function hip(w, d, h, m, x, y, z, o = .5, th = .25) {
  const k = h / (Math.min(w, d) / 2), X = w / 2 + o, Z = d / 2 + o, e = y - o * k + th, t = y + h + th, r = Math.max(0, (d - w) / 2), q = Math.max(0, (w - d) / 2);
  const c = [[x - X, e, z + Z], [x + X, e, z + Z], [x + X, e, z - Z], [x - X, e, z - Z]], a = [x - q, t, z + r], b = [x + q, t, z + r], f = [x + q, t, z - r], g = [x - q, t, z - r];
  if (q) quad([c[0], c[1], b, a], m), quad([c[2], c[3], g, f], m); else tri([c[0], c[1], a], m), tri([c[2], c[3], f], m);
  if (r) quad([c[1], c[2], f, b], m), quad([c[3], c[0], a, g], m); else tri([c[1], c[2], b], m), tri([c[3], c[0], g], m);
  for (let i = 0; i < 4; i++) { const p = c[i], n = c[(i + 1) % 4]; quad([[p[0], p[1] - th, p[2]], [n[0], n[1] - th, n[2]], n, p], m) }
}
// house of several parts, for plans like an L or a T. part: [w, d, x, z, ry]; the roof ridge of each part runs along its d
export function parts2(list, h, k, wall, roof, o = .5, th = .3, y = 0) { for (const [w, d, x, z, ry = 0] of list) on(x, 0, z, ry, () => { box(w, h, d, wall, 0, y); gable(w, d, k * w / 2, roof, wall, 0, y + h, 0, o, th) }) }
export const dome = (r, m, x, z, sink = 0, h = r) => { const g = new T.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, P), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.PI * 2 * r / TS, u.getY(i) * r * 1.6 / TS); g.scale(1, h / r, 1); put(g, m, mv(x, -sink, z)) };
// roof with one slope: high edge at x0, low edge at x1
export function shed(x0, y0, x1, y1, z0, z1, m, th = .25) {
  const a = t => [x0, y0 + t, z0], b = t => [x0, y0 + t, z1], c = t => [x1, y1 + t, z1], d = t => [x1, y1 + t, z0];
  quad([d(th), c(th), b(th), a(th)], m); quad([d(0), c(0), b(0), a(0)], m); quad([d(0), c(0), c(th), d(th)], m); quad([c(0), b(0), b(th), c(th)], m); quad([d(0), a(0), a(th), d(th)], m);
}
export const cyl = (r1, r2, h, m, x = 0, y = 0, z = 0, n = 16, open = false) => put(new T.CylinderGeometry(r1, r2, h, n, 1, open), m, mv(x, y + h / 2, z));
export const ball = (r, m, x, y, z) => put(new T.SphereGeometry(r, 12, 9), m, mv(x, y, z));
export const mound = (rx, h, rz, m, x, z) => { const g = new T.SphereGeometry(1, 26, 10, 0, Math.PI * 2, 0, P); g.scale(rx, h, rz); put(g, m, mv(x, 0, z)) };
export function rod(a, b, r, m) {
  const A = v3(a), B = v3(b), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  put(new T.CylinderGeometry(r, r, A.distanceTo(B), 7), m, new T.Matrix4().compose(A.lerp(B, .5), q, new T.Vector3(1, 1, 1)));
}
// half a barrel along z, with round ends. drop: how deep its center lies in the ground
export function vault(r, L, m, x, z, drop = 0, ends = [1, 1], endMat = m) {
  const g = new T.CylinderGeometry(r, r, L, 24, 1, true, -P, Math.PI), u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.PI * r / TS, u.getY(i) * L / TS);
  put(g, m, mv(x, -drop, z, 0, -P));
  ends.forEach((e, i) => e && put(new T.CircleGeometry(r, 24, 0, Math.PI), endMat, mv(x, -drop, z + (i ? 1 : -1) * L / 2)));
}
export const disc = (r, m, x, y, z, ry = 0) => put(new T.CircleGeometry(r, 20), m, mv(x, y, z, ry));
export const arch = (r, t, m, x, y, z) => put(new T.TorusGeometry(r, t, 6, 22, Math.PI), m, mv(x, y, z));

// ---- doors, windows, people. ry = 0 looks to +z, ry = P looks to +x
// where the doors and windows are, when a page sets holes.list, so that it can nail boards on them
export const holes = { list: null };
const hole = (x, y, z, ry, w, h) => holes.list?.push({ m: at.clone().multiply(mv(x, y, z, ry)), w, h });
export const door = (x, z, ry = 0, y = 0, h = 2, w = 1.05, c = '#3b2a1c') => (hole(x, y + h / 2, z, ry, w, h), box(w, h, .14, C(c), x, y, z, ry));
export const win = (x, y, z, ry = 0, w = .7, h = .7, c = '#2b221b', f = '#6b5138') => { hole(x, y, z, ry, w, h); box(w, h, .12, C(c), x, y - h / 2, z, ry); box(w + .24, .12, .24, C(f), x, y - h / 2 - .1, z, ry) };
export function person(x, z, c = '#8a4b2c', y = 0, hat = '#c9b27a', h = 1.7) {
  cyl(h * .09, h * .17, h * .72, C(c), x, y, z, 10); ball(h * .085, C('#a9764f'), x, y + h * .82, z);
  if (hat) cyl(.02, h * .2, h * .11, C(hat), x, y + h * .86, z, 12);
}
// posts of a platform w x d with its floor at height F
export function stilts(w, d, F, m, x = 0, z = 0) {
  const nx = Math.max(1, Math.round(w / 3.4)), nz = Math.max(1, Math.round(d / 3.6)), X = i => x - w / 2 + .3 + i * (w - .6) / nx, Z = j => z - d / 2 + .3 + j * (d - .6) / nz;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) cyl(.18, .25, F, m, X(i), 0, Z(j), 8);
  for (const y of [2.5, 6.5]) { for (const j of [0, nz]) rod([X(0), y, Z(j)], [X(nx), y + Math.min(3.6, w * .5), Z(j)], .1, m); for (const i of [0, nx]) rod([X(i), y, Z(0)], [X(i), y + Math.min(3.6, d * .4), Z(nz)], .1, m) }
}
export function ladder(x, z0, z1, F, c = '#5b4630') {
  for (const s of [-.4, .4]) rod([x + s, 0, z0], [x + s, F + .5, z1], .07, C(c));
  for (let y = .5; y < F; y += .55) { const z = z0 + (z1 - z0) * y / (F + .5); rod([x - .4, y, z], [x + .4, y, z], .045, C(c)) }
}
// makes another model of the same house: other proportions, mirrored, moved so that its ground is in the middle again
export function vary(G, [sx, sy, sz], mirror, dx, dz) {
  if (mirror) sx = -sx;
  for (const m of G.children) {
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) * sx + dx, p.getY(i) * sy, p.getZ(i) * sz + dz); v.set(n.getX(i) / sx, n.getY(i) / sy, n.getZ(i) / sz).normalize(); n.setXYZ(i, v.x, v.y, v.z) }
    if (mirror) for (const a of [p, n, g.attributes.uv]) for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const j = (i + 1) * a.itemSize + c, k = (i + 2) * a.itemSize + c, t = a.array[j]; a.array[j] = a.array[k]; a.array[k] = t }
  }
  return G;
}
// tube with the texture in true size: round towers, ring roofs, ring walls
export function tube(r1, r2, h, m, x = 0, y = 0, z = 0, n = 32, a = 0, len = Math.PI * 2, cap = false) {
  const g = new T.CylinderGeometry(r1, r2, h, n, 1, !cap, a, len), u = g.attributes.uv, k = Math.max(r1, r2) * len / TS, s = Math.hypot(h, r1 - r2) / TS, side = (n + 1) * 2;
  for (let i = 0; i < u.count; i++) i < side ? u.setXY(i, u.getX(i) * k, u.getY(i) * s) : u.setXY(i, u.getX(i) * r1 * 2 / TS, u.getY(i) * r1 * 2 / TS);
  put(g, m, mv(x, y + h / 2, z));
}
export const ring = (r0, r1, m, y, x = 0, z = 0) => put(new T.RingGeometry(r0, r1, 40), m, mv(x, y, z, 0, -P));
// loose triangles: a flat list of x, y, z. The texture lies flat on the ground
export function soup(v, m) {
  if (!v.length) return; const g = new T.BufferGeometry(), u = new Float32Array(v.length / 3 * 2);
  for (let i = 0; i < v.length / 3; i++) { u[i * 2] = (v[i * 3] + v[i * 3 + 1] * .5) / TS; u[i * 2 + 1] = (v[i * 3 + 2] + v[i * 3 + 1] * .5) / TS }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.computeVertexNormals(); put(g, m);
}

// a part that lies on its back, its head to +x
export function lie(x, y, z, f) { const o = at; at = o.clone().multiply(mv(x, y, z, 0, 0, -P)).multiply(mv(0, 0, 0, P)); f(); at = o }
export const pic = (w, h, m, x, y, z, ry = 0) => put(new T.PlaneGeometry(w, h), m, mv(x, y, z, ry));
// draws f smaller or larger
export function scaled(x, y, z, ry, s, f) { const o = at; at = o.clone().multiply(mv(x, y, z, ry)).multiply(new T.Matrix4().makeScale(...(s.length ? s : [s, s, s]))); f(); at = o }
