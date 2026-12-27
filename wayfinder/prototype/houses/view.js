// PROTOTYPE, never on main. Shows the five houses of one land, the four models of one house, or all mixed in one village.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { P, M, C, build, vary, box, cyl, rod, person, stilts, reseed, rnd } from './kit.js';
import { lands, F } from './houses.js';
import { more } from './models.js';

const $ = i => document.getElementById(i), view = $('view');
const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setPixelRatio(Math.min(devicePixelRatio, 2)); view.prepend(R.domElement);
const cam = new T.PerspectiveCamera(28, 1, 1, 1500), ctl = new OrbitControls(cam, R.domElement);
ctl.enableDamping = true; ctl.maxPolarAngle = P * .97; ctl.minDistance = 12; ctl.maxDistance = 600;
let S, land = lands[0], mode = 'five', cls = 0, tags = [], dirty = true;
const N = 4; // models of each class
const kind = (l, i, q) => { const o = l.v[i]; if (!q) return o; const { s, m, l: L, r, b, f } = more[l.k][i][q - 1]; return { ...o, w: (o.w + L + r) * s[0], d: (o.d + b + f) * s[2], dx: (L - r) / 2 * s[0] * (m ? -1 : 1), dz: (b - f) / 2 * s[2] } };
const models = {}, model = (l, i, t = 0, q = 0) => models[[l.k, i, t, q]] ??= (() => {
  reseed(11 + i + q * 31); if (!q) return build(() => l.v[i].f(t)); const x = more[l.k][i][q - 1], o = kind(l, i, q);
  return vary(build(() => { x.n || l.v[i].f(t); x.e() }), x.s, x.m, o.dx, o.dz) })();

// the same house in a slightly older or newer color
const tints = new Map();
function tinted(g, n) { const o = g.clone(); o.traverse(m => { if (m.isMesh && m.material.map) { const k = m.material.uuid + n; if (!tints.has(k)) { const c = m.material.clone(); c.color.setScalar([1, .86, .93, 1.07][n]); tints.set(k, c) } m.material = tints.get(k) } }); return o }

const trunk = (x, z, c = '#e4e2d8') => { const g = build(() => cyl(3.2, 6, 125, M('bark', c), x, -1, z, 40)); g.userData.trunk = true; return g };
const sacred = [[0, 40], [6, 27], [16, 18.5], [30, 14.5], [50, 13], [130, 12]]; // height, radius
const at = y => { for (let i = 1; i < sacred.length; i++) if (y <= sacred[i][0]) { const [a, p] = sacred[i - 1], [b, q] = sacred[i]; return p + (q - p) * (y - a) / (b - a) } return 12 };
function five() {
  const G = new T.Group(), gap = 4, all = mode == 'class' ? Array.from({ length: N }, (_, q) => ({ v: kind(land, cls, q), i: cls, t: q % (land.v[cls].tall ?? 1), q })) : land.v.flatMap((v, i) => Array.from({ length: v.tall ?? 1 }, (_, t) => ({ v, i, t, q: 0 }))), W = all.reduce((s, a) => s + a.v.w + gap, -gap); let x = -W / 2, D = 0;
  for (const { v, i, t, q } of all) {
    x += v.w / 2; const h = model(land, i, t, q).clone(), front = land.hood == 'tree' ? 0 : -v.d / 2, g = t && mode == 'five' ? tags.at(-1).o : new T.Group(); h.position.set(x, 0, front); g.add(h); G.add(g); if (land.hood == 'tree') G.add(trunk(x, -10));
    tags.push({ i, n: mode == 'class' ? 'ABCD'[q] : v.tall ? i + 1 + 'abc'[t] : i + 1, o: g, at: new T.Vector3(x, land.hood == 'tree' ? 5.6 : 0, front + v.d / 2 + 2) }); x += v.w / 2 + gap; D = Math.max(D, v.d);
  }
  return { G, W, D, cy: land.hood == 'water' ? 8 : land.hood == 'tree' ? 9 : 2, cz: -D / 2.4 };
}
function bag(n) { // the shares of the list, mixed
  const b = land.v.flatMap((v, i) => Array(Math.max(1, Math.round(v.often * n / 20))).fill(i)); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b;
}
function village() {
  reseed(4242); const G = new T.Group(), ppl = [], turn = [0, 1, 2, 3, 4].map(() => Math.floor(rnd() * N)), next = i => turn[i] = (turn[i] + 1 + Math.floor(rnd() * 2)) % N, put = (i, x, z, ry, y = 0, t = 0, q = next(i)) => { const h = tinted(model(land, i, t, q), Math.floor(rnd() * 4)); h.position.set(x, y, z); h.rotation.y = ry; G.add(h) };
  let W = 130, D = 80, cy = 2;
  if (land.hood == 'tree') {
    const b = bag(16).filter(i => i < 3), trees = [[-52, 20, 3], [54, 12, 3]]; let n = 0;
    const big = build(() => { for (let i = 1; i < sacred.length; i++) { const [a, p] = sacred[i - 1], [c, q] = sacred[i]; cyl(q, p, c - a, M('bark', '#e4e2d8'), 0, a, 0, 60, true) } for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .2, u = Math.sin(a), v = Math.cos(a); for (let k = 0; k < 4; k++) { const p = [44, 27, 18, 14][k], q = [27, 18, 14, 12][k], y = [-1, 6, 17, 32][k], h = [6, 17, 32, 60][k]; rod([u * p, y, v * p], [u * q, h, v * q], [2.6, 2.6, 2.2, 1.6][k], M('bark', '#e4e2d8')) } } }); big.userData.trunk = true; G.add(big);
    for (let i = 0; i < 26; i++) { const y = 7 + (i * 7.3) % 41, a = i * 2.4 + rnd() * .3; if (Math.cos(a) < -.45) continue; const q = y < 12 ? 3 : b[n++ % b.length], R = at(Math.max(0, y - 4)) + (q == 3 ? 3 : 4.6); put(q, Math.sin(a) * R, Math.cos(a) * R, a, y - 8) }
    for (const [x, z, c] of trees) { G.add(trunk(x, z, '#8a7256')); for (let i = 0; i < c; i++) { const a = i / c * Math.PI * 2 + rnd() * .5 + .3; put(b[n++ % b.length], x + Math.sin(a) * 10, z + Math.cos(a) * 10, a, [-3, 9, 2, 14, 6][i] + rnd() * 2) } }
    G.add(build(() => { for (const [a, c, y] of [[[-44, 18], [-20, 8], 19], [[20, 6], [46, 10], 21]]) { let p; for (let i = 0; i <= 40; i++) { const t = i / 40, q = [a[0] + (c[0] - a[0]) * t, y - 3 * Math.sin(t * Math.PI), a[1] + (c[1] - a[1]) * t]; if (p) { rod(p, q, .05, C('#c9b48a')); rod([p[0], p[1] + .9, p[2] + .5], [q[0], q[1] + .9, q[2] + .5], .035, C('#c9b48a')); box(.5, .07, 1.1, M('plank', '#8d6e4b'), q[0], q[1], q[2], -Math.atan2(c[1] - a[1], c[0] - a[0])) } p = q } } }));
    for (const [x, z] of [[-80, -40], [-60, -85], [60, -90], [85, -45], [120, -110], [-130, -95]]) G.add(trunk(x, z, '#8a7256')); W = 120; D = 70; cy = 22;
  } else if (land.hood == 'crack') { // houses along covered cracks in the salt, as at Nunosemi
    const b = bag(26); let n = 0, cr = []; for (const z0 of [-34, 0, 34]) { let x = -62, z = z0 + rnd() * 6 - 3; while (x < 58) { const l = 15 + rnd() * 6, x1 = x + l, z1 = z0 + (rnd() - .5) * 13, a = -Math.atan2(z1 - z, l); cr.push([x, z, x1, z1, a]); for (const s of [-1, 1]) if (rnd() < .82) { const i0 = b[n % b.length], q0 = next(i0), v = kind(land, i0, q0); if (v.w < l + 1) { const off = v.d / 2 + 1.6; put(b[n++ % b.length], (x + x1) / 2 + Math.sin(a) * off * s, (z + z1) / 2 + Math.cos(a) * off * s, a + (s < 0 ? 0 : Math.PI), 0, 0, q0) } } x = x1; z = z1 } }
    G.add(build(() => { for (const [x, z, x1, z1, a] of cr) { const L = Math.hypot(x1 - x, z1 - z), k = Math.round(L / 1.8); for (let i = 0; i < k; i++) { const t = (i + .5) / k; box(L / k - .12, .16, 1.7 + rnd() * .5, M('block', '#f4efe9'), x + (x1 - x) * t, 0, z + (z1 - z) * t, a + (rnd() - .5) * .08) } } }));
    for (let i = 0; i < 9; i++) { const c = cr[Math.floor(rnd() * cr.length)]; ppl.push([c[0], c[1]]) } W = 136; D = 92;
  } else if (land.hood == 'scatter') {
    const b = bag(land.k == 'medrenne' ? 14 : 22), done = []; const near = land.k == 'company' ? 1.5 : land.k == 'medrenne' ? 6 : 4; let ext = 0;
    for (const i of b.sort((p, q) => land.v[q].d - land.v[p].d)) { const q0 = next(i), v = kind(land, i, q0), r = Math.hypot(v.w, v.d) / 2 * .86; for (let t = 0, R0 = 12; t < 900; t++, R0 += .12) { const a = rnd() * Math.PI * 2, q = R0 * (.75 + .5 * rnd()), x = Math.cos(a) * q * 1.35, z = Math.sin(a) * q * .85; if (done.every(o => Math.hypot(o[0] - x, o[1] - z) > o[2] + r + near)) { done.push([x, z, r]); ext = Math.max(ext, Math.abs(x) + r); put(i, x, z, land.k == 'sorenai' ? (rnd() - .5) * 1.1 : Math.atan2(-x, -z) * .55 + (rnd() - .5) * .7, 0, 0, q0); break } } }
    for (let i = 0; i < 14; i++) ppl.push([Math.cos(i * 2.4) * (2 + i * .6), Math.sin(i * 2.4) * (1.6 + i * .4)]); W = ext * 2.05; D = W * .62; if (land.k == 'steppe') { const r = new T.Mesh(new T.RingGeometry(ext + 4, ext + 10, 80), M('earth', '#4b4334')); r.rotation.x = -P; r.scale.y = .72; r.position.y = .05; r.receiveShadow = true; G.add(r) } // people burn a circle around the camp
  } else {
    const rows = land.hood == 'row', water = land.hood == 'water', b = bag(rows ? 40 : 34), road = rows ? 7 : water ? 4 : 6; let n = 0; 
    const streets = rows ? [[-52, -17, 104, 0], [-52, 21, 104, 0]] : [[-66, -20, 132, .16], [-60, 26, 124, .13]];
    const bend = (st, s) => { const t = s / st[2]; return { x: st[0] + s, z: st[1] + Math.sin(t * Math.PI * 1.4) * st[2] * st[3] * .5, a: rows ? 0 : -Math.atan(Math.cos(t * Math.PI * 1.4) * Math.PI * 1.4 * st[3] * .5) } };
    for (const st of streets) for (const side of [-1, 1]) {
      let s = rows ? 0 : 2 + rnd() * 4, c = 0; const rich = land.v.findIndex(q => q.tall), at0 = { '0-1': [4, 2], '1-1': [6, 1], '11': [3, 0] }[streets.indexOf(st) + '' + side]; // one rich house of each height
      while (s < st[2]) { let i = b[n++ % b.length]; if (rows && s == 0) i = 3; if (rows && i == 3 && s > 0) i = 1; let t = 0; if (rich >= 0) { if (i == rich) i = 1; if (at0 && c++ == at0[0]) { i = rich; t = Math.min(at0[1], land.v[rich].tall - 1) } } const q0 = next(i), v = kind(land, i, q0); if (s + v.w > st[2]) break; const at = s + v.w / 2, m = bend(st, side > 0 ? st[2] - at : at), off = road / 2 + v.d / 2 + (rows ? 0 : water ? .1 : rnd() * 1.6), nx = Math.sin(m.a), nz = Math.cos(m.a); put(i, m.x + nx * off * side, m.z + nz * off * side, m.a + (side < 0 ? 0 : Math.PI) + (rows || water ? 0 : (rnd() - .5) * .08), 0, t, q0); s += v.w + (rows ? 0 : water ? .8 + rnd() * 2 : ['coast', 'vcity'].includes(land.k) ? .1 : 1 + rnd() * 3.4) }
      for (let i = 0; i < 9; i++) { const m = bend(st, rnd() * st[2]); ppl.push([m.x, m.z + (rnd() - .5) * 3]) }
    }
    G.add(build(() => { for (const st of streets) for (let s = 0; s < st[2]; s += 4) { const m = bend(st, s + 2); if (water) { box(4.5, .3, road, M('plank', '#9b7b55'), m.x, F, m.z, m.a); for (const q of [-1.6, 1.6]) cyl(.17, .22, F, M('bark', '#6b523a'), m.x + Math.sin(m.a) * q, 0, m.z + Math.cos(m.a) * q, 8) } else box(4.8, .05, road, M('earth', land.k == 'strong' ? '#8b8878' : land.k == 'dry' ? '#a08c62' : '#b5a07a'), m.x, 0, m.z, m.a) }
      if (water) for (let i = 0; i < 6; i++) box(3, .3, 6, M('plank', '#9b7b55'), 10, F, -6 + i * 6) }));
    W = 138; D = 92; cy = water ? 9 : 3;
  }
  const y = land.hood == 'water' ? F + .3 : 0; if (land.hood != 'tree') G.add(build(() => ppl.forEach(p => person(p[0], p[1], land.c, y, ['sorenai'].includes(land.k) ? null : land.k == 'medrenne' ? '#4e3d2e' : '#c9b27a', land.k == 'sorenai' ? 1.9 : 1.7))));
  return { G, W, D, cy, cz: 0 };
}
let last;
function draw() {
  tags = []; S = new T.Scene(); const sky = land.hood == 'tree' ? '#7f9c90' : '#bcd9e2'; S.background = new T.Color(sky); S.fog = land.hood == 'tree' ? new T.Fog(sky, 120, 420) : new T.Fog(sky, 330, 900);
  const o = last = mode != 'village' ? five() : village(); S.add(o.G);
  const g = new T.PlaneGeometry(1800, 1800), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 260, u.getY(i) * 260);
  const gr = new T.Mesh(g, M(land.gk, land.g)); gr.rotation.x = -P; gr.receiveShadow = true; S.add(gr);
  S.add(new T.HemisphereLight('#fff6e6', '#9a907c', 1.75)); const sun = new T.DirectionalLight('#ffe2b0', 3), r = Math.max(o.W * .62, 40);
  sun.position.set(-r * .75, r * .85, r); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 4 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; S.add(sun);
  frame(); words();
}
function frame(t) { // look at all, or at one house: move the camera until the box fits
  size(); const b = new T.Box3(), el = (land.hood != 'tree' ? (mode == 'class' ? 27 : 39) : mode != 'village' ? 24 : 15) * P / 90, az = mode != 'village' ? (mode == 'class' ? .3 : t ? .5 : .16) : .45, p = new T.Vector3(), fill = mode != 'village' ? .93 : 1.12;
  if (t) b.setFromObject(t.o); else last.G.children.forEach(c => c.userData.trunk || b.expandByObject(c)); if (!t && mode != 'village') b.max.z += 3; if (mode != 'village') b.min.y = land.hood == 'tree' ? 5 : 0;
  const mid = b.getCenter(new T.Vector3()), dir = new T.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)); let dist = 200;
  for (let n = 0; n < 12; n++) {
    cam.position.copy(mid).addScaledVector(dir, dist); cam.lookAt(mid); cam.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (let i = 0; i < 8; i++) { p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y) }
    const h = Math.tan(cam.fov * P / 180) * dist, r = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    mid.addScaledVector(r, (x0 + x1) / 2 * h * cam.aspect).addScaledVector(u, (y0 + y1) / 2 * h); dist *= Math.max(x1 - x0, y1 - y0) / 2 / fill;
  }
  cam.position.copy(mid).addScaledVector(dir, dist); ctl.target.copy(mid); ctl.update(); if (land.hood != 'tree') { S.fog.near = dist * 2; S.fog.far = dist * 6 } dirty = true;
}
function size() { const w = view.clientWidth, h = view.clientHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix() }
function words() {
  $('land').textContent = land.t; $('mat').textContent = mode == 'class' ? `${land.v[cls].n}: four models` : land.m;
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.k == land.k);
  $('m5').setAttribute('aria-pressed', mode == 'five'); $('mv').setAttribute('aria-pressed', mode == 'village');
  $('list').innerHTML = land.v.map((v, i) => `<li><button data-i="${i}" aria-pressed="${mode == 'class' && i == cls}"><b>${i + 1}. ${v.n}</b><i>${v.s}. ${v.often} of 20 houses.</i><span>${v.y}</span></button></li>`).join('');
  view.querySelectorAll('.tag').forEach(e => e.remove()); tags.forEach(t => { t.el = Object.assign(document.createElement('div'), { className: 'tag', textContent: t.n }); view.append(t.el) });
}
const v = new T.Vector3();
function loop() {
  if (ctl.update()) dirty = true;
  if (dirty) { dirty = false; R.render(S, cam); for (const t of tags) { v.copy(t.at).project(cam); t.el.style.transform = `translate(-50%,-50%) translate(${(v.x + 1) / 2 * view.clientWidth}px,${(1 - v.y) / 2 * view.clientHeight}px)` } }
  requestAnimationFrame(loop);
}
$('lands').innerHTML = lands.map(l => `<button data-k="${l.k}">${l.t}</button>`).join('');
const go = (k, m = mode == 'class' ? 'five' : mode, c = cls) => { cls = c; $('top').hidden = lands.find(l => l.k == k)?.hood == 'tree'; land = lands.find(l => l.k == k) ?? lands[0]; mode = m; draw() };
$('lands').onclick = e => { const b = e.target.closest('button'); if (b) { history.replaceState(null, '', '#' + b.dataset.k); go(b.dataset.k) } };
$('m5').onclick = () => go(land.k, 'five'); $('top').onclick = () => { frame(); test.top() }; $('mv').onclick = () => go(land.k, 'village');
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { go(land.k, 'class', +b.dataset.i); if (innerWidth <= 900) view.scrollIntoView({ block: 'start' }) } };
new ResizeObserver(() => { size(); dirty = true }).observe(view);
addEventListener('hashchange', () => go(location.hash.slice(1)));
const test = window.test = { lands, go, keys: lands.map(l => l.k), one: i => frame(tags[i]), top: () => { const o = ctl.target, d = cam.position.distanceTo(o); cam.position.set(o.x, o.y + d, o.z + d * .01); ctl.update(); dirty = true }, info: () => R.info.render };
go(location.hash.slice(1)); $('wait').remove(); loop();
