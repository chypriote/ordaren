// PROTOTYPE, never on main. A building of its own for Fierpel, Tagnova and Vassarn. Metres.
import { P, M, C, build, on, lie, box, quad, tri, gable, hip, shed, cyl, tube, ring, ball, mound, rod, disc, soup, door, win, person, rnd, reseed } from './kit.js';
import * as B from './buildings.js';
import * as H from './houses.js';
const I = Math.PI, { sand, road, beam, dark, clay, wet, cart, well, brick, brick2, reed } = B, { log, turf, logEnd, smoke, earth, straw, fresh, rush, bark, moss, rope, floorO, linen, skin, skin2, stack, logHall } = H;
const leafs = ['#4f6f3f', '#5f8049', '#43603c', '#6f8f50'].map(c => M('turf', c)), copper = C('#b5673a'), red = C('#a8324a'), blue = C('#35457f'), fruit = C('#8a5a30');
const r = (a = 1, b = 0) => b + (a - b) * rnd();
const add3 = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
// tapered piece of wood between two points
const limb = (a, b, ra, rb, m = bark) => { const n = 5; for (let i = 0; i < n; i++) { const p = a.map((v, k) => v + (b[k] - v) * i / n), q = a.map((v, k) => v + (b[k] - v) * (i + 1) / n), s = i / n; p[1] += Math.sin(s * I) * ra; q[1] += Math.sin((i + 1) / n * I) * ra; rod(p, q, ra + (rb - ra) * s, m) } };
// a tuft of large leaves, each one a folded kite
function tuft(p, s, n = 9) {
  const L = leafs.map(() => []);
  for (let i = 0; i < n; i++) { const a = i / n * I * 2 + r(.5), k = s * r(1.15, .7), d = [Math.cos(a), r(.25, -.45), Math.sin(a)], w = [-Math.sin(a) * k * .24, 0, Math.cos(a) * k * .24], o = add3(p, [r(1, -1), r(1.6, -1.2), r(1, -1)]), m = add3(o, d, k * .5), e = add3(o, d, k); e[1] -= k * .22; m[1] += k * .05;
    const x = add3(m, w), y = add3(m, w, -1); x[1] += k * .1; y[1] += k * .1; L[Math.floor(rnd() * 4)].push(...o, ...m, ...x, ...m, ...e, ...x, ...o, ...y, ...m, ...m, ...y, ...e) }
  L.forEach((v, i) => soup(v, leafs[i]));
}
// Olmari: layers of branches with open air between them. arms: [height share, angle, length] of extra branches
function olmari(x, z, h, sd, arms = [], low = .3) {
  reseed(sd); on(x, 0, z, 0, () => {
    const R = h * .058; tube(R * .3, R, h * .94, bark, 0, 0, 0, 18);
    for (let i = 0; i < 9; i++) { const a = i / 9 * I * 2 + r(.4), l = R * r(3.6, 2.2); limb([Math.cos(a) * R * .7, R * 1.5, Math.sin(a) * R * .7], [Math.cos(a) * l, -.3, Math.sin(a) * l], R * .34, R * .13) }
    const arm = (y, a, l, t) => { const d = [Math.cos(a), r(.22, .06), Math.sin(a)], e = [d[0] * l, y + d[1] * l, d[2] * l]; limb([0, y, 0], e, R * t, R * t * .35);
      for (let i = 1; i <= 4; i++) { const f = .35 + i * .16, q = [d[0] * l * f, y + d[1] * l * f + R * .2, d[2] * l * f], b = a + (i % 2 ? 1 : -1) * r(1, .6), k = l * (1.05 - f) * r(.8, .5) + h * .03, g = [q[0] + Math.cos(b) * k, q[1] + r(.2, 0) * k, q[2] + Math.sin(b) * k]; limb(q, g, R * t * .4, R * .07); tuft(g, h * .085); tuft(q.map((v, j) => (v + g[j]) / 2), h * .06, 5) } tuft(e, h * .09, 11); if (rnd() < .5) { rod([e[0], e[1], e[2]], [e[0], e[1] - h * .07, e[2]], .05, rope); ball(.35, fruit, e[0], e[1] - h * .07, e[2]) } };
    let a = r(6); [[.3, 4, .36], [.44, 5, .4], [.57, 5, .36], [.7, 6, .3], [.82, 5, .23], [.92, 4, .14]].forEach(([f, n, l], j) => { if (f < low) return; a += 1.1; for (let i = 0; i < n; i++) arm(h * f + r(2, -2), a + i / n * I * 2 + r(.3, -.3), h * l * r(1.1, .85), .32 - j * .035) });
    for (const [f, q, l] of arms) arm(h * f, q, l, .36);
  });
}
const corazzi = (x, z, h) => { cyl(h * .012, h * .028, h, M('bark', '#8d8272'), x, 0, z, 8); for (const f of [.7, .82, .92, 1]) tuft([x, h * f, z], h * (.3 - f * .12), 7) };
const thorn = (x, z) => { const g = C('#8b8a80'); cyl(.08, .16, 2.4, g, x, 0, z, 6); for (let i = 0; i < 7; i++) { const a = r(6.3), y = r(2.3, 1.2); rod([x, y, z], [x + Math.cos(a) * 1.6, y + r(1.5, .6), z + Math.sin(a) * 1.6], .05, g) } tuft([x, 3.2, z], 1.1, 5) };
const flowers = (x, z, R, c, n = 40) => { for (let i = 0; i < n; i++) { const a = r(6.3), q = Math.sqrt(rnd()) * R, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, h = r(1.2, .5); rod([X, 0, Z], [X, h, Z], .05, C('#40583a')); ball(r(.34, .2), c, X, h, Z) } };
const roundHut = (x, y, z, R = 2.4) => { H.disk(R + 1.6, y, x, z); H.roundHouse(R, y, x, z); };
const rail = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.2); for (const s of [-.7, .7]) for (const u of [0, 1.1]) { let o; for (let i = 0; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * I) * 1.6 + u, a[2] + (b[2] - a[2]) * t + s]; if (o) rod(o, q, .05, rope); if (!u && s < 0) rod(q, [q[0], q[1], q[2] + 1.4], .09, fresh); o = q } } };
const olmiro = (x, z, y = 0) => person(x, z, '#5f7a4a', y, null, 1.4);
const box2 = (x, z, w, d, ry, h, wall, roof, k = .42) => on(x, 0, z, ry, () => { box(w, h, d, wall); gable(w, d, w * k, roof, wall, 0, h, 0, .5); door(0, d / 2 + .02); win(-w * .3, h * .55, d / 2 + .02); win(w * .3, h * .55, d / 2 + .02); if (h > 4) for (const s of [-1, 1]) win(s * w * .22, h - 1, d / 2 + .02) });
const stump = (x, z, R) => { cyl(R, R * 1.25, 1.1, bark, x, 0, z, 14); disc2(x, 1.12, z, R * .96) }, disc2 = (x, y, z, R) => ring(0, R, C('#d2ab72'), y, x, z);

// ---- Fierpel. North is -z. The road goes through the hall along x
function fierpel() {
  reseed(5); const W = 13, h = 3.4, rh = 5.6, L = 27, G = 5.5; // W wide, G = half of the passage
  box(150, .06, 7, road, 0, 0, 0); box(6, .05, 56, road, -17, 0, 34);
  // the half of the clans: short logs, a post every 5 m, grass on the roof
  on(0, 0, -(G + L / 2), 0, () => { for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) box(.5, h + .2, .5, logEnd, s * (W / 2 + .12), 0, -L / 2 + i * L / 5); box(W, h, L, log); for (const z of [-9, -1, 7]) box(1.2, .8, 1.2, smoke, 0, h + rh + .1, z); for (const z of [-8, -2.6, 2.7, 8]) for (const s of [-1, 1]) win(s * (W / 2 + .03), 2, z, P, .6, .45); door(0, -L / 2 - .03, 0, 0, 2.3, 1.8) });
  gable(W, L + G - .25, rh, turf, log, 0, h, -(G + L + .25) / 2, .8, .5);
  // the half of the buyers: pressed earth, straw on the roof
  on(0, 0, G + L / 2, 0, () => { box(W + .8, 1, L, B.greyD); box(W, h, L, earth); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) on(s * (W / 2 + .03), 0, -10.6 + i * 5.3, P, () => { box(2, 1.7, .14, C('#5c4028'), 0, .3); disc(1, C('#5c4028'), 0, 2, .08); disc(1, C('#5c4028'), 0, 2, -.08) }); door(0, L / 2 + .03, 0, 0, 2.6, 2.2) });
  gable(W, L + G - .25, rh, straw, earth, 0, h, (G + L + .25) / 2, .8, .5);
  // the passage between them: open, and the two roofs meet above it
  for (const s of [-1, 1]) { for (const z of [-2.6, 2.6]) cyl(.32, .36, h + .4, z < 0 ? logEnd : beam, s * (W / 2 - .3), 0, z, 9); rod([s * (W / 2 - .3), h, -G], [s * (W / 2 - .3), h, G], .22, beam) }
  for (const z of [-3.6, -1.2, 1.2, 3.6]) { rod([-W / 2, h - .1, z], [W / 2, h - .1, z], .12, beam); for (let i = 0; i < 7; i++) if (Math.abs(z) > 2) box(1.2, r(1.5, 1), .06, i % 3 ? skin : skin2, -5 + i * 1.65, h - 1.75, z) }
  box(6, .9, 1.1, fresh, 1.5, 0, -.1); for (let i = 0; i < 4; i++) box(1, .25, .8, i % 2 ? skin : skin2, -.7 + i * 1.4, .9, -.1);
  // frames with skins, on the side of the clans and beside the road
  const frame = (x, z, ry) => on(x, 0, z, ry, () => { for (const s of [-1.3, 1.3]) rod([s, 0, 0], [s, 2.6, 0], .08, logEnd); for (const y of [.5, 2.5]) rod([-1.3, y, 0], [1.3, y, 0], .07, logEnd); box(2, 1.7, .05, rnd() < .5 ? skin : skin2, 0, .65, 0) });
  for (let i = 0; i < 9; i++) frame(12 + (i % 3) * 4, -9 - Math.floor(i / 3) * 5, .5 + r(.3)); for (let i = 0; i < 4; i++) frame(-12 - i * 3.6, -8 - i, -.4);
  // the town: log houses in the north, earth houses in the south
  for (const [x, z, ry] of [[-30, -26, .3], [34, -30, -.4], [-12, -52, 1.4], [22, -54, 1.2]]) on(x, 0, z, ry, () => { logHall(7, 18, 2.3, 2.9, [-5, 3]); door(0, 9.05) });
  for (const [x, z, ry] of [[-26, 18, P], [-27, 33, P], [22, 17, -P], [25, 32, -P], [-6, 52, I], [10, 53, I], [40, 16, I]]) box2(x, z, 6.5, 9, ry, 3, earth, straw, .45);
  reseed(9); for (let i = 0; i < 26; i++) { const a = r(6.3), q = r(88, 62); thorn(Math.cos(a) * q, Math.sin(a) * q - 12) } stack(-22, -9, log); stack(-22, -13, log);
  cart(16, 1.2, P + .1); cart(-14, -1.6, -P); cart(22, 5.5, .4); well(-15, 9);
  for (const [x, z] of [[-3, -1.8], [1, -1.6], [4, -1.7], [13, -5], [10, -14], [-10, -7]]) person(x, z, '#5d4a3a', 0, '#4e3d2e'); for (const [x, z] of [[-1, 1.6], [2.5, 1.5], [5, 2], [15, 4], [-12, 5], [-9, 14]]) person(x, z, ['#5f7f45', '#8a6a3a', '#7a8f55'][Math.abs(x | 0) % 3]);
}

// the garden round one giant tree, used at Vassarn. The gate is in the south (+z)
function garden() {
  const R = 46; reseed(3);
  ring(0, R, M('turf', '#6c7d42'), .03);
  // the wall: stumps and stones, low. People can look over it
  for (let i = 0; i < 76; i++) { const a = i / 76 * I * 2; if (Math.abs(a - P) < .07) continue; on(Math.cos(a) * R, 0, Math.sin(a) * R, -a + P, () => box(3.95, 1.3, .7, B.greyD)) }
  for (const s of [-1, 1]) cyl(.7, .9, 5, bark, s * 3.2, 0, R, 12); rod([-4.6, 5, R], [4.6, 5, R], .5, bark); box(4.4, .06, R * 1.3, sand, 0, 0, R * .85); ring(8, 10.5, sand, .06);
  olmari(0, 0, 62, 21); // the old tree that the town left
  roundHut(6.4, 17, 4.4); roundHut(-7, 24, 2.6, 2); roundHut(3, 30, -6.6, 1.9); rail([6, 17.2, 1], [-5, 24, .6]);
  olmari(-26, -14, 26, 5, [], .4); olmari(24, -20, 21, 8, [], .4); olmari(25, 17, 15, 11, [], .4);
  reseed(4); for (const [x, z, h] of [[-15, -32, 15], [-9, -36, 12], [-20, -29, 10], [-4, -33, 14], [8, -37, 9], [13, -33, 13]]) corazzi(x, z, h);
  for (let i = 0; i < 9; i++) thorn(-34 + (i % 3) * 5 + r(2), 12 + Math.floor(i / 3) * 6 + r(2)); for (let i = 0; i < 12; i++) { const x = 12 + (i % 4) * 3.4, z = 27 + Math.floor(i / 4) * 3.6; if (Math.hypot(x, z) < 42) { cyl(.05, .07, 1.2, bark, x, 0, z, 6); tuft([x, 1.5, z], 1, 6) } } // rows of young trees
  flowers(-14, 10, 5, copper, 60); flowers(-9, 24, 4, copper, 40); flowers(13, -9, 4, blue, 26); mound(4, .7, 3, M('mat', '#6d6246'), -28, 32);
  // the basket: pepper down, salt and tools up
  const y = 17; rod([9.8, y + .4, 6], [9.8, y + 4.6, 6], .2, beam); rod([8.4, y + 4.6, 6], [13.4, y + 4.6, 6], .18, beam); rod([13.2, y + 4.6, 6], [13.2, 3.6, 6], .06, rope); cyl(.9, .7, 1.2, M('mat', '#c4ad7c'), 13.2, 2.4, 6, 12); box(4, .9, 2, fresh, 15.4, 0, 9.4); for (const q of [14.4, 15.4, 16.4]) cyl(.45, .4, .7, M('mat', '#b59c68'), q, .9, 9.4, 10);
  for (const [x, z, y = 0] of [[6, 19.6, 17], [4.6, 7.6, 17], [8.6, 4.4, 17.2]]) olmiro(x, z, y); for (const [x, z] of [[3, 15], [-1, 36], [2, 52], [-3, 60], [14, 11.4], [16.6, 11.2], [-14, 16]]) person(x, z);
}

// ---- Vassarn. The great forest is in the north-west, and its last branches touch the old tree. The river Sarn is in the east
function vassarn() {
  garden();
  for (const [x, z, h, s] of [[-52, -44, 66, 31], [-96, -58, 74, 38], [-58, -96, 70, 45], [-112, -106, 72, 90], [-140, -52, 68, 91], [-6, -112, 64, 92], [-160, -112, 74, 93], [-66, -150, 70, 94]]) olmari(x, z, h, s, s == 31 ? [[.4, .72, 30]] : []);
  box(52, .05, 1400, C('#b5ab98'), 116, -.02, 0, .05); box(26, .06, 1400, wet, 122, 0, 0, .05); box(9, 1.6, 84, B.greyD, 90, 0, 22, .05); box(9.4, .25, 84, B.cut, 90, 1.6, 22, .05);
  const boat = (x, z, ry) => on(x, .3, z, ry, () => { box(3.4, .9, 11, fresh); for (const s of [-1, 1]) tri([[-1.7, .9, s * 5.5], [1.7, .9, s * 5.5], [0, 1.1, s * 8.2]], fresh), tri([[-1.7, 0, s * 5.5], [1.7, 0, s * 5.5], [0, 1.1, s * 8.2]], fresh); box(2.6, 1, 6, M('mat', '#b59c68'), 0, .9) }); boat(100, -8, .06); boat(100.5, 14, .02); boat(114, 40, .2); boat(124, -30, -.1); boat(98.5, 40, .05); boat(127, 78, .05);
  reseed(8); for (const [x, z, ry] of [[-12, 58, P], [12, 59, -P], [-12, 71, P], [12, 72, -P], [-12, 84, P], [12, 85, -P], [-12, 97, P], [12, 98, -P], [-28, 62, 0], [-41, 58, 0], [-28, 79, 0], [-42, 76, 0], [-28, 95, 0], [28, 62, 0], [42, 56, 0], [29, 79, 0], [43, 74, 0], [57, 66, 0], [29, 96, 0], [44, 92, 0], [58, 85, 0], [58, 44, P], [70, 52, P], [58, 28, P], [71, 34, P], [60, 10, P], [73, 14, P], [71, -6, P]]) { const up = rnd() < .3; box2(x + r(1), z + r(1), 6.6, 9.5, ry, up ? 5.6 : 2.9, rnd() < .5 ? brick : brick2, reed, .5) }
  box(5, .05, 70, sand, 0, 0, 78); box(92, .05, 4.6, sand, 44, 0, 50); cart(30, 50.4, P); cart(78, 49, P); cart(-1, 74, 0);
  for (const [x, z, h = 0] of [[92, 26, 1.8], [91, 18, 1.8], [90, 4, 1.8], [62, 51], [20, 49], [84, 50]]) person(x, z, '#8a4b2c', h);
}

// ---- Tagnova. The great forest is in the west (-x), the Mere in the east (+x). One row of old trees goes from one to the other
function tagnova() {
  reseed(2); const xs = [-150, -112, -74, -37, 0, 36], zs = [-6, 6, -4, 5, -3, 2], yellow = M('plank', '#c79a58');
  // the shore: mud, then water. The river with the trunks comes along the row and ends in it
  box(60, .05, 1400, C('#8f7f69'), 84, -.02, 0, .03); box(700, .06, 1400, wet, 446, 0, 0, .03); box(330, .07, 20, wet, -70, 0, -78, .04); box(12, 1.8, 96, C('#7d5f3c'), 52, 0, 4, .03); box(12.4, .25, 96, fresh, 52, 1.8, 4, .03); for (const z of [-26, 6, 36]) { box(34, .3, 5, fresh, 74, 1.7, z); for (let i = 0; i < 5; i++) for (const s of [-2, 2]) cyl(.3, .3, 3, beam, 60 + i * 7, -1, z + s, 7) }
  xs.forEach((x, i) => olmari(x, zs[i], [74, 66, 70, 62, 66, 60][i], 31 + i * 7, i == 5 ? [[.34, -.05, 27]] : [])); for (const [x, z, h, s] of [[-186, -44, 72, 90], [-190, 34, 68, 91], [-216, -8, 78, 92], [-226, 58, 70, 93], [-222, -74, 66, 94]]) olmari(x, z, h, s);
  // the platform in the last tree, above the harbour, with the lamp for the rafts
  const y = 21; on(47, 0, 2, 0, () => { box(13, .4, 11, floorO, 0, y); for (const [a, b] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) rod([a, y, b], [-9, y + 9, b * .2], .09, rope); for (const s of [-1, 1]) H.rail(-6.4, s * 5.4, 6.4, s * 5.4, y + .4); H.roundHouse(2.4, y + .4, -2.6, -2.2); rod([5.6, y + .4, 0], [5.6, y + 6, 0], .2, beam); rod([5.6, y + 6, 0], [8.4, y + 6, 0], .16, beam); ball(.9, C('#ffc765'), 8.2, y + 4.9, 0); for (const [a, b] of [[4.6, 2.6], [1, 3.4], [3, -3.4], [-4, 3.4]]) olmiro(a, b, y + .4) });
  // rafts on the water, trunks on the shore and in the river
  reseed(9); for (const [x, z, a] of [[78, -14, .1], [82, 19, -.1], [104, 44, .5], [122, -34, -.3], [150, 14, .2]]) on(x, .3, z, a, () => { for (let i = 0; i < 9; i++) rod([-9 + r(1), .5, -5 + i * 1.25], [9 + r(1), .5, -5 + i * 1.25], .6, bark); for (const q of [-6, 6]) box(.7, .5, 11, fresh, q, 1) });
  for (let i = 0; i < 34; i++) { const x = -200 + i * 7 + r(3), z = -78 + r(7, -7); rod([x, .4, z], [x + r(16, 10), .4, z + r(3, -3)], r(1.2, .6), bark) }
  for (const [X, Z] of [[34, -62], [34, 58], [16, 60]]) for (let i = 0; i < 5; i++) for (let k = 0; k < 5 - i; k++) rod([X - 8, 1 + i * 1.8, Z + k * 2.1 + i], [X + 8, 1 + i * 1.8, Z + k * 2.1 + i], 1, bark);
  // the town lies on both sides of the row, and the stumps behind it
  reseed(8); for (let i = 0; i < 42; i++) { const x = -88 + (i % 14) * 9.6, k = Math.floor(i / 14), z = k == 0 ? 27 : k == 1 ? -27 : (i % 2 ? 44 : -44), up = rnd() < .35; if (rnd() < .1) continue; box2(x + r(1), z + r(1.5), 6.6, 9.5, z > 0 ? I : 0, up ? 5.4 : 3, yellow, rnd() < .5 ? reed : rush, .5) }
  for (let i = 0; i < 90; i++) { const x = r(30, -215), z = (rnd() < .6 ? 1 : -1) * r(150, 60); if (z < -60 && z > -96 || x > -2 && z < 75) continue; stump(x, z, r(2.6, .9)) } for (let i = 0; i < 26; i++) stump(r(-100, -165), (i % 2 ? 1 : -1) * r(56, 18), r(2.6, 1.2));
  box(150, .05, 5, sand, -30, 0, 17); box(150, .05, 5, sand, -30, 0, -17); for (const [x, z, a] of [[20, 17, P], [-20, -17, P], [-50, 17, P]]) cart(x, z, a);
  for (const [x, z, h = 0] of [[52, 14, 2.05], [51, 22, 2.05], [53, -12, 2.05], [70, 6, 2], [30, 17], [10, 16], [-14, -16], [-40, 17], [26, -16]]) person(x, z, '#8a4b2c', h);
}
// ---- Attenport. The gate of Murvec is in the west (-x). A caravan comes from there, and the king looks at it
const king = C('#b9ac94'), kingD = C('#9c8f79'), kingS = M('block', '#a89b84');
const robe = (y0, y1, r0, r1, n = 15) => { cyl(r1, r0, y1 - y0, kingD, 0, y0, 0, 24); for (let i = 0; i < n; i++) { const a = i / n * I * 2; rod([Math.cos(a) * r0, y0, Math.sin(a) * r0], [Math.cos(a) * r1, y1, Math.sin(a) * r1], .42, king) } };
const crownHead = R => { ball(R, king, 0, 0, 0); on(0, 0, 0, 0, () => { for (let i = 0; i < 13; i++) { const a = i / 13 * I * 2; rod([Math.cos(a) * R * .8, R * .55, Math.sin(a) * R * .8], [Math.cos(a) * R * 1.35, R * 1.75, Math.sin(a) * R * 1.35], R * .1, king) } cyl(R * .92, R * .92, R * .3, kingD, 0, R * .42, 0, 18); // the rays of Estevar
  for (let i = 0; i < 11; i++) { const a = -2 + i * .4; rod([Math.sin(a) * R * .85, R * .3, -Math.cos(a) * R * .85], [Math.sin(a) * R * 1.25, -R * 1.3, -Math.cos(a) * R * 1.1], R * .2, kingD) } box(R * .3, R * .55, R * .5, king, 0, -R * .35, R * .9); for (const s of [-1, 1]) { box(R * .5, R * .13, R * .3, kingD, s * R * .42, R * .18, R * .82); box(R * .3, R * .14, R * .1, C('#4d463b'), s * R * .4, -R * .02, R * .9) } box(R * .55, R * .1, R * .1, C('#5e5546'), 0, -R * .6, R * .78) }) };
const chest = () => { cyl(2.75, 2.75, .9, king, 0, 12.1, 0, 20); robe(12.5, 18.5, 2.7, 2.9, 11); for (const s of [-1, 1]) { ball(1.5, king, s * 2.9, 18.3, 0); rod([s * 3.1, 18.2, .2], [s * 3.3, 14.4, 1.6], .95, king); rod([s * 3.3, 14.4, 1.6], [s * .4, 13.6, 3.9], .8, king) } rod([-2.6, 18.6, 0], [2.6, 18.6, 0], 1.3, king) };
const greatSword = (y0, y1) => { box(1.1, y1 - y0, .35, king, 0, y0, 4.1); if (y1 > 12) { box(4, .5, .6, king, 0, 12.4, 4.1); cyl(.28, .28, 2.6, kingD, 0, 12.8, 4.1, 8); ball(.5, king, 0, 15.6, 4.1) } };
const plinth = () => { box(12, 1.2, 13, kingS); box(10, 4, 11, kingS, 0, 1.2); box(11, .6, 12, king, 0, 5.2) };
const rubble = (x, z, R, n) => { for (let i = 0; i < n; i++) { const a = r(6.3), q = R * Math.sqrt(rnd()); box(r(2, .5), r(1.3, .4), r(1.8, .5), rnd() < .5 ? kingS : king, x + Math.cos(a) * q, 0, z + Math.sin(a) * q, r(3)) } };
const kingStanding = () => { plinth(); on(0, 5.8, 0, 0, () => { robe(0, 12.5, 4.2, 2.7); chest(); greatSword(0, 13); cyl(.9, 1.2, .9, kingD, 0, 19.2, 0, 9); box(1.1, .7, .9, king, .2, 19.7, .1, .5) }) };
const kingBroken = () => { plinth(); on(0, 5.8, 0, 0, () => { robe(0, 5.6, 4.2, 3.5); for (let i = 0; i < 9; i++) box(r(2, 1), r(1.6, .4), r(2, 1), kingD, r(2.2, -2.2), 5.4, r(2.2, -2.2), r(3)); greatSword(0, 4.4) }) };
function attenport() {
  reseed(6); const dry = M('turf', '#a79a62');
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) mound(r(120, 80), r(34, 16) + (i % 2) * 14, r(60, 40), dry, -260 + i * 90, s * r(190, 165));
  box(700, .06, 7, road, 0, 0, 0);
  // the south one: it stands, without a head
  on(-34, 0, 17, -P, kingStanding);
  // the north one: broken above the knees. The rest lies behind it, beside the road
  on(-34, 0, -17, -P, kingBroken);
  lie(-16, 3.3, -17, () => { on(0, -11, 0, 0, () => { robe(5.6, 12.5, 3.5, 2.7); chest() }) });
  rubble(-22, -16, 8, 16); rubble(-33, 26, 6, 7);
  // the head lies next to the road. The inn leans on it
  on(8, 2.6, -11.5, -.5, () => crownHead(3.4)); on(20.5, 0, -13.5, 0, () => { box(17, 3, 7.5, earth); on(0, 0, 0, P, () => gable(7.5, 17, 3.4, straw, earth, 0, 3, 0, .6)); door(-2, 3.8); for (const x of [-6, 2.5, 6]) win(x, 1.7, 3.8); box(6, .12, 1, beam, 3, .7, 5) });
  // the town: pressed earth, and the lower rows of the walls are pieces of the kings
  for (const [x, z, ry, st] of [[2, 14, I, 1], [12, 15, I, 0], [22, 14, I, 1], [32, 15, I, 0], [42, 14, I, 1], [38, -14, 0, 0], [48, -13, 0, 1], [58, -14, 0, 0], [54, 15, I, 0], [66, 14, I, 1], [16, 31, P, 0], [30, 32, -P, 1], [46, 31, P, 0], [24, -31, 0, 1], [40, -30, 0, 0], [54, -31, P, 0], [70, -15, 0, 1]]) { box2(x, z, 6.6, 9, ry, 3, earth, straw, .45); if (st) on(x, 0, z, ry, () => { for (const s of [-1, 1]) box(.5, 1.1, 9.2, kingS, s * 3.2, 0, 0); for (const s of [-1, 1]) box(2.4, 1.1, .5, kingS, s * 2, 0, 4.45) }) }
  well(-6, 9); H.stack(3, 24, log); cart(-8, 2.4, P); cart(-48, -.6, P); cart(-53, .8, P); cart(-58, -.4, P); cart(14, -5.4, 0);
  reseed(14); for (let i = 0; i < 34; i++) { const x = r(130, -150), z = (i % 2 ? 1 : -1) * r(95, 44); thorn(x, z) }
  for (const [x, z] of [[-46, 1], [-51, -1.6], [-56, 1.8], [-44, -1.2], [-9, 6], [-4, 5.5], [2, -5], [12, -7], [24, -6], [30, 5], [44, -4]]) person(x, z, ['#8a6a3a', '#5f7f45', '#a5603a'][(x * x) % 3 | 0]);
}
const L = (k, n, size, why, f, dist, az, o) => ({ k, n, v: [{ n: 'Proposal', size, why, make: () => build(f), dist, az, ...o }] });

export { olmari, box2, kingStanding, kingBroken, corazzi };
export const list = [
  L('fierpel', 'Fierpel, the skin hall', 'Hall 13 × 65 m, 9 m high', 'North half: logs and grass, from the clans. South half: pressed earth and straw, from the buyers. The two roofs meet above the road.', fierpel, 105, .85, { y: 3 }),
  L('tagnova', 'Tagnova, the last branches', 'Six giant trees, 230 m from the forest to the harbour', 'The Olmiri do not walk on the ground. The cutters left this row, so the shade spice and the young visitors still come. At night, the rafts steer by the lamp in the last tree.', tagnova, 330, .5, { y: 24 }),
  L('attenport', 'Attenport, the kings at the road', 'Statues 25 m high on stone blocks of 6 m', 'The kings greeted each caravan here, behind the gate of Murvec. The hungry soldiers broke them. The town came later and used the stone.', attenport, 135, -1.05, { y: 9, g: '#b3a26c' }),
  L('vassarn', 'Vassarn, the standing wood', 'Garden 92 m wide, the old tree 62 m high', 'The branches of the great forest end at this tree. The Olmiri of Pluvisem sleep in it for some nights when they bring pepper. Nobody lives here all the time.', vassarn, 210, .5, { y: 20 }),
];
