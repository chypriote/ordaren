// The three knights of Nico's picture. Each point is written as it stands in the picture: A, B and C are three enlarged pieces of it.
import * as T from 'three';
const CAM = 4000, EYE = 480;
const A = (X, Y, z = 0) => [1100 + X / 2, 60 + Y / 2, z], Bb = (X, Y, z = 0) => [1100 + X / 2, 560 + Y / 2, z], C = (X, Y, z = 0) => [80 + X / 2, 230 + Y / 2, z];
let dx = 0; // the second knight is the third one, moved to the left
const P = ([px, py, z]) => { const s = (CAM - z) / CAM; return new T.Vector3((px + dx - 960) * s, EYE - (py - 640) * s, z); };
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const COL = { steel: 0xb4b7bb, bright: 0xdcdbd8, dsteel: 0x88898b, edge: 0x6a6258, cloth: 0x454b55, leather: 0x66462e, boot: 0x5a3f2c, red: 0xb52e22, deepred: 0x8e2015, cream: 0xf4ead4, straw: 0xcb9f55, gold: 0xe0b35c, black: 0x111010, blade: 0xa09f9d };
const MAT = {}; const mat = (k) => MAT[k] ??= Object.assign(new T.MeshStandardMaterial({ color: COL[k], flatShading: true, side: T.DoubleSide, roughness: /steel|bright|blade|gold/.test(k) ? .55 : .92, metalness: /steel|bright|blade|gold/.test(k) ? .15 : 0, vertexColors: true }), { name: k });
let group, label = '';
// each flat face gets its own small change of light, as in the painting
function add(tris, k, name = label) { const pos = [], col = [], v = /straw/.test(k) ? .3 : /steel|bright|cloth/.test(k) ? .14 : .07; for (const t of tris) { const c = 1 + (R() - .5) * v; for (const p of t) { pos.push(p.x, p.y, p.z); col.push(c, c, c); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, mat(k)); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; }
// a closed body through rings: [point, half width, half depth, lean of the ring]
function loft(k, rings, n = 7, { jit = .05, turn = .4, rag = 0, caps = true, ridge = 0 } = {}) {
  const rows = rings.map(([pt, w, d = w, lean = 0], j) => { const c = P(pt); return Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI + turn + (j % 2) * ridge * Math.PI / n, q = 1 + (R() - .5) * 2 * jit; return new T.Vector3(c.x + Math.sin(a) * w * q, c.y + Math.sin(a) * lean - (rag && j == rings.length - 1 ? (i % 2) * rag * (.5 + R()) : 0), c.z + Math.cos(a) * d * q); }); });
  const t = []; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = rows[j][i], b = rows[j][(i + 1) % n], c = rows[j + 1][(i + 1) % n], e = rows[j + 1][i]; t.push([a, e, b], [b, e, c]); }
  if (caps) for (const r of [rows[0], rows.at(-1)]) { const m = r.reduce((s, p) => s.add(p), new T.Vector3()).divideScalar(n); for (let i = 0; i < n; i++) t.push([m, r[i], r[(i + 1) % n]]); }
  return add(t, k);
}
// a flat piece with the outline of the picture; its middle stands out by `bulge`, so that it has facets
function plate(k, pts, { th = 8, bulge = 0, mid } = {}) {
  const f = pts.map(P), m = mid ? P(mid) : f.reduce((s, p) => s.add(p), new T.Vector3()).divideScalar(f.length); if (!mid) m.z += bulge * .65; else m.z -= (m.z - f.reduce((s, p) => s + p.z, 0) / f.length) * .25;
  const back = f.map((p) => p.clone().setZ(p.z - th)), mb = m.clone().setZ(m.z - th), t = [];
  for (let i = 0; i < f.length; i++) { const j = (i + 1) % f.length; t.push([m, f[i], f[j]], [mb, back[j], back[i]], [f[i], back[i], f[j]], [f[j], back[i], back[j]]); }
  return add(t, k);
}
// a sheet between two rows of points: cloth with folds
function sheet(k, top, bottom) { const a = top.map(P), b = bottom.map(P), t = []; for (let i = 0; i < a.length - 1; i++) { const m = a[i].clone().add(a[i + 1]).add(b[i]).add(b[i + 1]).divideScalar(4); m.z += (R() - .5) * 14; t.push([a[i], a[i + 1], m], [a[i + 1], b[i + 1], m], [b[i + 1], b[i], m], [b[i], a[i], m]); } return add(t, k); }
const star = (k, at, tips) => { const c = P(at); const t = []; for (let i = 0; i < tips.length; i++) { const p = P(tips[i]), q = P(tips[(i + 1) % tips.length]); t.push([c, p, q]); } return add(t, k); };
const stud = (pt, r = 5) => loft('bright', [[[pt[0], pt[1] - r, pt[2]], .5], [pt, r], [[pt[0], pt[1] + r, pt[2]], .5]], 5, { jit: 0 });
const band = (k, pts, h) => sheet(k, pts, pts.map(([x, y, z]) => [x, y + h, z + 1]));

function sword(tip, guard, pommel, w) {
  label = 'Sword'; const a = P(guard), b = P(tip), d = b.clone().sub(a).normalize(), s = new T.Vector3(-d.y, d.x, 0).normalize(), Z = new T.Vector3(0, 0, 1), at = (u, x, z = 0) => a.clone().lerp(b, u).addScaledVector(s, x).addScaledVector(Z, z);
  const rows = [[0, w], [.82, w * .8], [1, .5]].map(([u, h]) => [at(u, -h), at(u, 0, h * .35), at(u, h), at(u, 0, -h * .35)]), t = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const p = rows[j][i], q = rows[j][(i + 1) % 4], r = rows[j + 1][(i + 1) % 4], o = rows[j + 1][i]; t.push([p, o, q], [q, o, r]); } add(t, 'blade');
  const bar = (k, p, q, r0, r1) => { const ax = q.clone().sub(p).normalize(), u = new T.Vector3().crossVectors(ax, Z).normalize(), v = new T.Vector3().crossVectors(ax, u), ring = (c, r) => Array.from({ length: 6 }, (_, i) => c.clone().addScaledVector(u, Math.cos(i * Math.PI / 3) * r).addScaledVector(v, Math.sin(i * Math.PI / 3) * r)), A0 = ring(p, r0), A1 = ring(q, r1), tr = []; for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tr.push([A0[i], A1[i], A0[j]], [A0[j], A1[i], A1[j]], [p, A0[j], A0[i]], [q, A1[i], A1[j]]); } add(tr, k); };
  bar('dsteel', a.clone().addScaledVector(s, -48), a.clone(), 8, 11); bar('dsteel', a.clone(), a.clone().addScaledVector(s, 48), 11, 8);
  const p = P(pommel); bar('leather', a.clone(), p, 8, 8); bar('dsteel', p, p.clone().addScaledVector(d, -18), 11, 7);
}

// ---------- knight 1: full plate
export function first() {
  group = new T.Group(); group.name = 'Knight 1'; dx = 0;
  label = 'Cape'; sheet('red', [C(400, 325, -45), C(520, 305, -60), C(640, 300, -60), C(730, 330, -55), C(790, 470, -60), C(830, 640, -60), C(900, 780, -60), C(960, 890, -55), C(1014, 1080, -50)], [C(420, 800, -40), C(470, 1100, -60), C(560, 1150, -70), C(660, 1180, -60), C(790, 1195, -80), C(860, 1120, -60), C(905, 1140, -75), C(935, 1145, -55), C(950, 1225, -50)]);
  label = 'Legs';
  loft('cloth', [[C(455, 900, -6), 62, 45], [C(410, 1040, 0), 45], [C(395, 1180, 4), 37], [C(410, 1290, 6), 30]]);
  loft('cloth', [[C(575, 900, -10), 62, 45], [C(605, 1060, -4), 46], [C(630, 1210, 2), 40], [C(665, 1330, 6), 30]]);
  for (const [kx, ky, gx, gy, fx, fy, z] of [[395, 1270, 405, 1440, 385, 1600, 30], [625, 1285, 660, 1450, 672, 1630, 24]]) {
    loft('steel', [[C(kx - 55, ky - 70, z - 20), 22, 24], [C(kx, ky - 30, z - 8), 44, 42], [C(kx + 2, ky + 40, z - 4), 46, 44], [C(kx + 8, ky + 100, z - 14), 30]], 7, { turn: 0 });
    loft('cloth', [[C(kx + 10, ky + 80, z - 26), 30], [C(gx, gy - 20, z - 26), 28]]);
    loft('leather', [[C(kx + 30, ky + 85, z - 20), 24], [C(kx + 40, ky + 130, z - 20), 24]]);
    loft('steel', [[C(gx - 5, gy - 80, z - 18), 34], [C(gx, gy, z - 16), 35], [C(fx - 5, fy - 50, z - 18), 25], [C(fx, fy, z - 16), 27]]);
    loft('bright', [[C(fx - 3, fy - 45, z - 16), 29], [C(fx + 8, fy + 30, z - 14), 36]], 7, { rag: 8 });
  }
  label = 'Boots';
  loft('boot', [[C(385, 1630, 8), 32], [C(375, 1690, 20), 44, 55, 4], [C(330, 1728, 45), 68, 55, -8]], 7);
  plate('boot', [C(205, 1738, 68), C(215, 1698, 66), C(300, 1662, 40), C(360, 1680, 40), C(352, 1745, 62)], { th: 45, bulge: 18 });
  loft('boot', [[C(675, 1650, 4), 34], [C(665, 1700, 25), 48, 55], [C(655, 1768, 40), 52, 62]], 7);
  label = 'Hips';
  loft('cloth', [[C(510, 745), 72, 46], [C(505, 960), 90, 52]], 9, { turn: .1 });
  for (const [pts, mid] of [[[C(352, 752, 40), C(432, 758, 62), C(430, 800, 68), C(375, 850, 66), C(350, 985, 50), C(305, 1000, 36), C(322, 860, 32)], C(378, 850, 82)], [[C(432, 755, 62), C(560, 745, 62), C(690, 755, 35), C(705, 885, 36), C(672, 1005, 40), C(630, 1022, 55), C(535, 970, 70), C(498, 850, 68), C(432, 800, 68)], C(585, 860, 88)]]) plate('steel', pts, { mid, th: 30 });
  for (const y of [830, 900]) band('edge', [C(500, y + 10, 76), C(585, y - 5, 92), C(690, y - 28, 52)], 4);
  label = 'Torso';
  loft('cloth', [[C(510, 330, -6), 38, 36], [C(500, 420, -8), 100, 52], [C(505, 560, -6), 88, 48], [C(505, 730, -2), 72, 46]], 9);
  plate('steel', [C(400, 370, 30), C(470, 355, 45), C(590, 350, 40), C(600, 480, 45), C(680, 590, 30), C(650, 700, 48), C(545, 735, 62), C(400, 735, 60), C(365, 640, 45), C(350, 520, 40)], { mid: C(470, 535, 92), th: 40 });
  plate('bright', [C(385, 370, 45), C(470, 355, 55), C(585, 355, 50), C(575, 395, 78), C(455, 425, 86), C(400, 395, 70)], { mid: C(480, 385, 82), th: 6 });
  plate('bright', [C(448, 430, 84), C(575, 398, 76), C(590, 500, 66), C(520, 560, 90), C(420, 535, 92)], { mid: C(505, 480, 98), th: 6 });
  label = 'Belt'; band('leather', [C(285, 668, 35), C(380, 705, 66), C(470, 722, 74), C(560, 712, 72), C(645, 703, 45)], 34); plate('bright', [C(413, 712, 80), C(462, 716, 82), C(460, 757, 82), C(412, 752, 80)], { th: 6 }); plate('leather', [C(426, 724, 84), C(450, 726, 84), C(449, 745, 84), C(425, 743, 84)], { th: 2 });
  label = 'Shoulders';
  plate('steel', [C(340, 390, 20), C(400, 338, 35), C(422, 350, 40), C(385, 440, 55), C(350, 480, 50), C(303, 500, 25), C(318, 420, 15)], { mid: C(352, 410, 72), th: 40 });
  plate('steel', [C(305, 490, 30), C(355, 480, 52), C(330, 548, 50), C(300, 555, 25)], { bulge: 14, th: 25 });
  plate('bright', [C(615, 345, 15), C(670, 322, 30), C(745, 345, 25), C(790, 420, 10), C(800, 485, 20), C(700, 490, 50), C(625, 420, 45)], { mid: C(695, 385, 78), th: 55 });
  plate('steel', [C(695, 488, 48), C(798, 478, 25), C(810, 548, 20), C(712, 540, 45)], { bulge: 22, th: 45 });
  label = 'Arms';
  loft('cloth', [[C(365, 470, 0), 34], [C(320, 580, 10), 33], [C(310, 690, 20), 30], [C(300, 790, 35), 26]]);
  loft('cloth', [[C(700, 470, -5), 40], [C(755, 590, -10), 38], [C(775, 700, 0), 34], [C(765, 800, 15), 28]]);
  loft('leather', [[C(312, 655, 16), 35], [C(308, 700, 20), 34]]); loft('leather', [[C(765, 660, -4), 39], [C(775, 705, 0), 37]]);
  plate('steel', [C(280, 620, 40), C(300, 622, 40), C(292, 700, 46), C(252, 720, 34), C(268, 660, 36)], { bulge: 14, th: 30 });
  plate('steel', [C(800, 605, 20), C(866, 668, 16), C(848, 732, 20), C(786, 690, 40), C(772, 660, 35)], { mid: C(825, 668, 48), th: 40 });
  for (const [a, b, c] of [[[292, 790, 30], [262, 872, 42], [238, 930, 52]], [[775, 790, 20], [765, 875, 28], [745, 945, 38]]]) { loft('steel', [[C(...a), 45, 34], [C(...b), 34, 30]], 7, { rag: 0, turn: .2 }); loft('steel', [[C(b[0] + 2, b[1] - 12, b[2]), 48, 38], [C(c[0], c[1], c[2]), 30, 28]], 7); }
  label = 'Hands';
  loft('leather', [[C(248, 940, 55), 24], [C(255, 990, 62), 32, 28], [C(250, 1040, 62), 22]], 6);
  plate('steel', [C(218, 920, 70), C(262, 935, 75), C(225, 1000, 80), C(215, 1030, 72), C(187, 990, 66), C(196, 940, 62)], { bulge: 12, th: 20 });
  loft('steel', [[C(748, 940, 40), 30, 28], [C(755, 1000, 45), 34, 28], [C(730, 1050, 50), 24, 20]], 6);
  for (const k of [0, 1, 2]) loft('dsteel', [[C(690 + 4 * k, 975 + 8 * k, 55 + 8 * k), 9], [C(682 + 12 * k, 1038 + 14 * k, 60 + 6 * k), 8], [C(700 + 16 * k, 1062 + 8 * k, 52 + 6 * k), 6]], 5);
  label = 'Helmet';
  loft('cloth', [[C(515, 290, 0), 34], [C(520, 370, -5), 45]]);
  loft('steel', [[C(512, 40, -6), 8], [C(510, 68, -4), 55, 52], [C(512, 125, -2), 100, 66], [C(510, 190, -2), 108, 68], [C(522, 250, -8), 100, 62], [C(540, 285, -16), 85, 52, -18]].map(([p, w, d, l]) => [p, w / 2 + 6, d, l]), 10, { turn: .15, jit: .02 });
  plate('black', [C(403, 186, 64), C(522, 181, 70), C(536, 194, 68), C(405, 199, 66)], { th: 4 });
  plate('steel', [C(404, 199, 68), C(530, 195, 74), C(575, 270, 55), C(462, 318, 70), C(415, 292, 62)], { mid: C(462, 245, 92), th: 30 });
  plate('bright', [C(442, 75, 45), C(470, 52, 45), C(465, 130, 72), C(438, 178, 68), C(428, 140, 62)], { bulge: 8, th: 10 });
  stud(C(588, 163, 48), 6); for (const [x, y] of [[418, 232], [420, 262], [462, 236], [486, 238], [510, 232], [468, 262], [494, 262]]) plate('black', [C(x, y - 5, 86), C(x + 5, y, 86), C(x, y + 6, 86), C(x - 4, y, 86)], { th: 2 });
  sword(C(48, 1712, 90), C(222, 1063, 72), C(268, 935, 60), 19);
  return group;
}

// ---------- knights 2 and 3: the vest of rushes under large shoulders
export function second(town) {
  group = new T.Group(); group.name = town ? 'Knight 3' : 'Knight 2'; dx = town ? 0 : -527; seed = 11;
  label = 'Cape';
  if (town) {
    sheet('red', [A(720, 420, -90), A(900, 700, -80), A(1000, 800, -70), A(1130, 930, -60), A(1220, 1010, -50), Bb(1300, 90, -40), Bb(1560, 205, -30), Bb(1650, 420, -20), Bb(1650, 500, -20)], [Bb(560, 870, -90), Bb(910, 965, -80), Bb(995, 935, -110), Bb(1140, 985, -60), Bb(1330, 898, -90), Bb(1415, 775, -40), Bb(1545, 715, -60), Bb(1600, 620, -30), Bb(1650, 500, -20)]);
    sheet('deepred', [A(900, 700, -100), Bb(800, 0, -100), Bb(900, 300, -105)], [Bb(850, 600, -100), Bb(930, 800, -105), Bb(1000, 930, -115)]);
    const tips = [Bb(985, 285, 5), Bb(1105, 315, 5), Bb(1078, 125, 5), Bb(1192, 292, 5), Bb(1268, 200, 5), Bb(1268, 332, 5), Bb(1405, 335, 5), Bb(1305, 418, 5), Bb(1412, 530, 5), Bb(1275, 495, 5), Bb(1310, 692, 5), Bb(1188, 522, 5), Bb(1108, 640, 5), Bb(1112, 480, 5), Bb(972, 475, 5), Bb(1070, 388, 5)];
    star('cream', Bb(1188, 405, 18), tips);
  } else sheet('red', [A(660, 420, -60), A(900, 700, -60), A(990, 830, -55), A(1060, 940, -50), A(1110, 1100, -50)], [Bb(560, 870, -60), Bb(720, 920, -60), Bb(860, 900, -70), Bb(930, 760, -55), Bb(1040, 560, -50)].map((p) => p));
  label = 'Legs';
  for (const [kx, ky, fx, fy, z] of [[370, 700, 385, 1000, 4], [745, 700, 760, 1030, -6]]) {
    loft('cloth', [[Bb(kx + 25, 80, z - 20), 62, 50], [Bb(kx, 560, z - 10), 48]]);
    loft('dsteel', [[Bb(kx, 540, z - 8), 46], [Bb(kx + 8, 780, z), 54, 48], [Bb(kx + 5, 880, z), 34], [Bb(fx, fy, z), 46, 40]], 7);
    loft('dsteel', [[Bb(fx - 12, fy - 90, z + 5), 34], [Bb(fx + 5, fy - 40, z + 12), 54, 48, 14], [Bb(fx, fy + 10, z + 8), 40]], 6);
  }
  label = 'Boots';
  loft('steel', [[Bb(390, 955, 6), 44], [Bb(340, 1030, 30), 62, 55, -10], [Bb(320, 1085, 40), 70, 62]], 7); plate('steel', [Bb(213, 1090, 75), Bb(240, 1025, 70), Bb(320, 1005, 55), Bb(360, 1085, 80)], { th: 50, bulge: 22 });
  loft('steel', [[Bb(765, 960, 0), 40], [Bb(755, 1030, 20), 55, 52], [Bb(755, 1095, 35), 68, 62]], 7); plate('steel', [Bb(668, 1125, 70), Bb(678, 1065, 80), Bb(735, 1025, 75), Bb(808, 1070, 75), Bb(815, 1130, 70)], { th: 40, bulge: 22 });
  label = 'Torso';
  loft('cloth', [[A(540, 560, -8), 70, 55], [A(560, 760, -10), 135, 68], [A(560, 1000, -8), 100, 60], [A(560, 1140, -4), 92, 58]], 9);
  // the vest: many narrow flat strands
  loft('straw', [[A(550, 585, 0), 60, 55], [A(548, 660, 6), 90, 76], [A(560, 800, 6), 97, 84], [A(562, 930, 6), 90, 76], [A(555, 1040, 6), 82, 70], [A(550, 1085, 6), 84, 72]], 34, { jit: .05, turn: 0 });
  loft('straw', [[A(548, 1085, 4), 86, 72], [Bb(495, 150, 0), 108, 86], [Bb(500, 250, 0), 118, 92]], 34, { jit: .06, rag: 16, caps: false });
  label = 'Bands';
  for (const [l, m, r] of [[[372, 870], [480, 848], [760, 915]], [[382, 985], [520, 975], [738, 990]], [[370, 1070], [520, 1095], [745, 1055]]]) { const pts = [A(l[0], l[1], 52), A(l[0] + 60, l[1] - 12, 84), A(m[0], m[1], 100), A(m[0] + 120, (m[1] + r[1]) / 2 - 4, 88), A(r[0], r[1], 45)]; band('dsteel', pts, 14); for (const i of [1, 2, 3]) stud([pts[i][0] - 10 + 20 * R(), pts[i][1] + 7, pts[i][2] + 6], 4); }
  label = 'Front cloth';
  const top = town ? [Bb(430, 175, 80), Bb(490, 135, 92), Bb(600, 230, 90), Bb(640, 340, 78), Bb(700, 420, 55)] : [Bb(450, 175, 80), Bb(490, 140, 92), Bb(575, 215, 90), Bb(600, 330, 78)];
  const hem = town ? [Bb(275, 745, 70), Bb(410, 835, 96), Bb(500, 938, 108), Bb(690, 800, 100), Bb(955, 728, 45)] : [Bb(375, 800, 80), Bb(425, 935, 100), Bb(520, 850, 108), Bb(640, 960, 90)];
  { const t = [], h = []; for (let i = 0; i < top.length - 1; i++) for (let k = 0; k < 2; k++) { const u = k / 2, l = (a, b) => a.map((x, j) => x + (b[j] - x) * u); t.push(l(top[i], top[i + 1])); const q = l(hem[i], hem[i + 1]); h.push([q[0], q[1] - (k ? 34 : 0), q[2] + (k ? -10 : 8)]); } t.push(top.at(-1)); h.push(hem.at(-1)); sheet('cream', t, h); }
  const c = Bb(493, 475, 128); star('red', c, [Bb(493, 298, 114), Bb(522, 415, 118), Bb(583, 377, 112), Bb(550, 455, 118), Bb(630, 481, 110), Bb(550, 507, 118), Bb(590, 588, 112), Bb(522, 547, 118), Bb(496, 678, 114), Bb(470, 547, 118), Bb(420, 582, 112), Bb(445, 505, 118), Bb(383, 474, 112), Bb(447, 455, 118), Bb(418, 372, 112), Bb(468, 412, 118)]);
  label = 'Hips'; for (const pts of [[Bb(626, 250, 70), Bb(780, 215, 40), Bb(790, 320, 40), Bb(640, 335, 66)], [Bb(330, 225, 40), Bb(392, 260, 70), Bb(340, 340, 70), Bb(312, 355, 40)]]) plate('dsteel', pts, { bulge: 18, th: 30 });
  plate('leather', [Bb(400, 120, 82), Bb(490, 100, 96), Bb(590, 130, 82), Bb(570, 190, 84), Bb(490, 150, 98), Bb(420, 180, 84)], { th: 20 });
  label = 'Shoulders';
  // left of the picture
  plate('steel', [A(360, 600, 20), A(375, 520, 10), A(460, 545, 25), A(430, 590, 40), A(392, 625, 50), A(395, 660, 55)], { bulge: 8, th: 30 });
  plate('dsteel', [A(375, 520, 0), A(380, 660, 40), A(410, 700, 30), A(460, 545, 0)], { th: 15 });
  plate('steel', [A(300, 615, 30), A(395, 580, 55), A(405, 670, 65), A(365, 758, 70), A(320, 735, 62), A(236, 668, 40)], { mid: A(318, 662, 92), th: 50 });
  for (const [i, y] of [[0, 715], [1, 790]]) plate('steel', [A(262 + 10 * i, y, 45), A(345 - 10 * i, y + 20, 72), A(322 - 12 * i, y + 90, 66), A(234 + 16 * i, y + 62, 30)], { bulge: 14, th: 35 });
  plate('straw', [A(310, 760, 45), A(355, 755, 60), A(325, 895, 55), A(305, 878, 52), A(290, 895, 48), A(274, 884, 40)], { bulge: 8, th: 20 });
  // right of the picture
  plate('steel', [A(668, 648, 40), A(695, 545, 20), A(800, 476, 0), A(845, 495, 0), A(848, 560, 25), A(752, 580, 55)], { bulge: 10, th: 25 });
  plate('bright', [A(625, 650, 55), A(700, 600, 70), A(775, 565, 50), A(920, 575, 20), A(1006, 640, 20), A(975, 690, 45), A(850, 695, 80), A(765, 740, 82), A(680, 745, 66)], { mid: A(820, 625, 105), th: 65 });
  for (const [a, b, c2, d] of [[[755, 738], [975, 688], [1005, 750], [790, 775]], [[790, 778], [1000, 742], [960, 815], [830, 828]]]) plate('steel', [A(a[0], a[1], 70), A(b[0], b[1], 28), A(c2[0], c2[1], 25), A(d[0], d[1], 68)], { bulge: 25, th: 55 });
  plate('straw', [A(775, 770, 62), A(945, 815, 30), A(960, 880, 25), A(915, 870, 40), A(885, 890, 50), A(850, 875, 55), A(815, 890, 55)], { bulge: 14, th: 30 });
  label = 'Arms';
  loft('cloth', [[A(390, 720, 0), 45], [A(320, 920, 5), 40], [A(300, 1060, 25), 36], [Bb(270, 200, 40), 30]]);
  loft('cloth', [[A(760, 720, -10), 52], [A(850, 900, -10), 46], [A(885, 1020, 0), 42], [Bb(840, 120, 20), 32]]);
  loft('leather', [[A(322, 975, 8), 42], [A(312, 1015, 12), 41]]); loft('leather', [[A(862, 962, -2), 46], [A(875, 1004, 2), 44]]);
  plate('dsteel', [A(275, 920, 30), A(300, 925, 40), A(290, 1010, 50), A(248, 1022, 30)], { bulge: 14, th: 25 });
  plate('steel', [A(885, 945, 40), A(930, 895, 20), A(997, 968, 15), A(975, 1035, 25), A(890, 990, 45)], { mid: A(938, 962, 52), th: 40 });
  // forearm plates, one over the next
  for (const [i, [a, b, c2, d]] of [[[205, 40], [330, 110], [300, 190], [215, 170]], [[190, 135], [335, 195], [305, 260], [200, 250]], [[205, 215], [320, 250], [300, 300], [190, 335]]].entries()) plate('dsteel', [Bb(a[0], a[1], 45 + 6 * i), Bb(b[0], b[1], 60 + 6 * i), Bb(c2[0], c2[1], 60 + 6 * i), Bb(d[0], d[1], 45 + 6 * i)], { bulge: 30, th: 50 });
  for (const [i, [a, b, c2, d]] of [[[782, 70], [945, 20], [930, 130], [812, 165]], [[790, 125], [960, 105], [940, 215], [800, 245]], [[818, 225], [930, 195], [930, 275], [790, 290]]].entries()) plate('steel', [Bb(a[0], a[1], 40 + 7 * i), Bb(b[0], b[1], 30 + 7 * i), Bb(c2[0], c2[1], 40 + 7 * i), Bb(d[0], d[1], 55 + 7 * i)], { bulge: 30, th: 50 });
  label = 'Hands';
  loft('dsteel', [[Bb(245, 290, 70), 30, 28], [Bb(275, 335, 78), 38, 30], [Bb(285, 385, 76), 24, 20]], 6); plate('steel', [Bb(200, 230, 80), Bb(285, 245, 90), Bb(265, 330, 98), Bb(205, 325, 86)], { bulge: 14, th: 20 });
  loft('steel', [[Bb(855, 285, 55), 42, 34], [Bb(830, 345, 62), 40, 32], [Bb(800, 385, 66), 28, 24]], 6);
  for (const k of [0, 1, 2]) loft('dsteel', [[Bb(768 + 22 * k, 295 + 16 * k, 78 + 4 * k), 11], [Bb(752 + 26 * k, 375 + 16 * k, 82 + 4 * k), 10], [Bb(775 + 28 * k, 410 + 6 * k, 70 + 4 * k), 7]], 5);
  label = 'Helmet';
  loft('cloth', [[A(560, 520, -5), 48], [A(565, 620, -8), 62]]);
  loft('steel', [[A(548, 285, -12), 10, 30], [A(552, 312, -6), 34, 55], [A(565, 385, -4), 56, 62], [A(575, 470, -6), 57, 60], [A(580, 525, -14), 50, 52], [A(625, 555, -30), 48, 46, -16]], 9, { turn: .2, jit: .02 });
  plate('black', [A(455, 472, 62), A(520, 478, 72), A(598, 460, 62), A(560, 480, 66), A(520, 492, 70), A(505, 610, 66), A(470, 560, 60)], { th: 8 });
  plate('steel', [A(492, 342, 62), A(520, 366, 80), A(600, 408, 68), A(660, 424, 52), A(640, 455, 60), A(598, 458, 64), A(520, 474, 80), A(452, 468, 62), A(448, 412, 56)], { mid: A(525, 415, 96), th: 30 });
  plate('steel', [A(498, 490, 78), A(590, 468, 72), A(645, 470, 55), A(635, 548, 62), A(502, 612, 78)], { mid: A(550, 530, 92), th: 25 });
  plate('steel', [A(455, 478, 62), A(478, 492, 78), A(490, 612, 72), A(465, 595, 60)], { bulge: 8, th: 15 });
  plate('bright', [A(505, 340, 40), A(540, 288, 25), A(590, 284, 20), A(560, 325, 60)], { bulge: 8, th: 20 }); stud(A(650, 437, 66), 6);
  plate('steel', [A(640, 470, 30), A(690, 510, 0), A(710, 535, -10), A(690, 550, -10), A(630, 530, 30)], { bulge: 8, th: 20 });
  if (town) {
    label = 'Crest';
    plate('dsteel', [A(535, 225, -5), A(610, 215, 5), A(665, 265, 8), A(705, 345, 8), A(728, 430, 0), A(685, 440, 0), A(670, 390, 0), A(625, 325, 0), A(560, 285, -10)], { th: 22 });
    plate('gold', [A(502, 182, 10), A(575, 172, 18), A(640, 198, 20), A(690, 270, 20), A(728, 345, 16), A(757, 430, 8), A(728, 432, 10), A(705, 355, 18), A(662, 275, 22), A(625, 232, 22), A(568, 210, 20), A(505, 216, 12)], { th: 34 });
    plate('red', [A(432, 85, 0), A(540, 38, 8), A(668, 85, 10), A(718, 140, 12), A(575, 172, 20), A(505, 182, 10)], { mid: A(580, 110, 40), th: 34 });
    plate('red', [A(668, 85, 10), A(770, 210, 8), A(828, 372, 0), A(805, 368, 0), A(860, 440, -5), A(940, 516, -10), A(868, 525, -5), A(757, 430, 8), A(728, 345, 16), A(640, 198, 20), A(575, 172, 20), A(718, 140, 12)], { mid: A(745, 250, 36), th: 30 });
    plate('deepred', [A(430, 85, 6), A(520, 80, 22), A(505, 182, 16), A(480, 140, 8)], { th: 20 });
  } else {
    label = 'Fin'; // a steel fin on the helmet of the second knight
    plate('dsteel', [[822, 160, -4], [842, 186, 8], [872, 213, 10], [900, 250, 6], [925, 268, 0], [983, 284, -8], [930, 286, 0], [908, 305, 0], [880, 260, 8], [848, 222, 6], [826, 215, -4]].map(([x, y, z]) => [x + 527, y, z]), { th: 20 });
  }
  sword(Bb(24, 1096, 100), Bb(228, 368, 92), Bb(268, 262, 76), 22);
  return group;
}
export const make = () => [first(), second(false), second(true)];
