// PROTOTYPE, never on main. All versions of the special buildings of round 1. Version 1 of each stands in buildings.js.
import { P, M, C, build, on, box, quad, tri, gable, hip, shed, cyl, tube, ring, ball, mound, rod, vault, disc, arch, soup, stilts, ladder, door, win, person, rnd, reseed } from './kit.js';
import * as B from './buildings.js';
import * as H from './houses.js';
import { water } from './water.js';
import { west } from './west.js';
import { north } from './north.js';
import { trade } from './trade.js';
import { east } from './east.js';
const { grey, cut, greyD, slab, brick, brick2, reed, reed2, sand, road, wood, beam, dark, rock, clay, wet, gate, slit, teeth, cart, well, chimney, banner, house, own, roadside } = B, F = H.F, I = Math.PI;
const people = (...l) => l.forEach(([x, z, y = 0], i) => person(x, z, ['#8a4b2c', '#4f5d3a', '#7d6a3a', '#6b4a5a', '#7a5236'][i % 5], y));
const mudFlat = () => { ring(0, 46, M('earth', '#7d6a55'), .02); for (const [x, z, r] of [[-20, 16, 9], [22, -14, 11], [14, 24, 7]]) ring(0, r, wet, .04, x, z) };
const wallTop = (L, h, m, x, z, ry, t = 1.8) => on(x, 0, z, ry, () => { box(L, h, t, m); box(L, .25, t + .5, cut, 0, h); teeth(L, h + .2, m, 0, -t / 2 + .3) });

// ---- stronghold
function bothSides() { // 2: the pass is a saddle, and the houses stand on both slopes
  const pads = [[6, 46, -46, -30, 14], [4, 48, 27, 43, 9], [8, 30, 48, 62, 25], [12, 22, -84, -72, 56]];
  B.ground((x, z) => {
    const w = x < -6 ? (-6 - x) * .3 : x > 58 ? (x - 58) * .4 : 0, n = -13 - w - z, s = z - 17 - w;
    const wild = Math.sin(x * .1 + z * .08 + 2) * 2.6 + Math.sin(x * .21 - z * .17) * 1.6 + Math.sin(x * .55 + z * .6) * .5;
    let y = 0; if (n > 0) y = (n < 40 ? .85 * n : n < 54 ? 34 + (n - 40) * 1.6 : 56.4 + (n - 54) * .3) + wild * Math.min(1, n / 14); if (s > 0) y = (s < 46 ? .72 * s : 33 + (s - 46) * .2) + wild * Math.min(1, s / 14);
    y -= Math.pow(Math.max(0, Math.abs(x - 26) - 30), 1.25) * .11 * Math.max(0, 1 - Math.max(n, s, 0) / 60); // the road falls to both sides
    let best = 9, h = 0; for (const [a, b, c, d, q] of pads) { const e = Math.hypot(Math.max(a - x, x - b, 0), Math.max(c - z, z - d, 0)); if (e < best) { best = e; h = q } }
    const t = Math.min(1, best / 4); return h + (y - h) * t;
  });
  B.mountain(-86, 126, -110, 78, 0);
  B.valley(0, -1, 14, 0); B.valley(52, 1, 14, 0); B.climb(0, -16, -48, 6); B.climb(52, -16, -48, 6);
  for (const x of [0, 52]) for (let z = 18; z < 64; z += 5) { const y = 0.72 * (z - 15); box(2.4, y + 11, 5.05, grey, x, -4, z + 2.5); box(2.9, .3, 5.05, cut, x, y + 7, z + 2.5) } box(54, 14, 2.4, grey, 26, 24, 64); box(54, .3, 2.9, cut, 26, 38, 64);
  // north: the ceremonial hall and the council. South: beds, armory and the training ground
  box(42, 17, 1.8, greyD, 26, -1, -29.4); box(42, .3, 2.2, cut, 26, 15.4, -29.4); on(19, 14, -38.5, P, B.ceremonial); on(41, 14, -38, 0, B.councilHouse);
  box(46, 11, 1.8, greyD, 26, -1, 26.4); box(46, .3, 2.2, cut, 26, 10.4, 26.4); on(19, 9, 36, I, B.bedHouse); on(40.5, 9, 36, I, B.armory); box(42, 16, 1.8, greyD, 26, 9, 46.4); on(18, 25, 55, I, () => { box(16, 7, 9, grey); on(0, 0, 0, P, () => gable(9, 16, 4, slab, grey, 0, 7, 0, .4)); B.rows(-5.5, 5, 2.7, [2, 4.8], 4.54, 1) });
  on(17, 56, -78, 0, () => B.highTower(26)); on(16, 0, -17, 0, B.guardHouse); on(34, 0, 21.6, I, B.stable);
  box(28, .1, 9, sand, 27, .1, -8.6); for (let i = 0; i < 10; i++) person(15 + (i % 5) * 5.4 + rnd(), -11 + Math.floor(i / 5) * 4.4 + rnd(), i % 3 ? '#8d9499' : '#7a2413', .15, null, 1.8);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) house(72 + i * 5.05, s * 8.8, 5, 8, s < 0 ? 0 : I, 2.8, 2, i % 3 ? greyD : grey, slab);
  cart(-12, .4, -P, -.1); cart(44, .4, P, .1); cart(24, .4, P, .1); person(21, .4, '#7d6a3a');
}
const bend = x => 34 * Math.exp(-(((x - 26) / 34) ** 2));
function onSpur() { // 3: the road goes around the foot of a spur, and the houses stand on the spur
  const pads = [[2, 50, -8, 8, 9], [6, 46, -27, -10, 21], [10, 42, -46, -29, 34], [20, 32, -66, -54, 50]];
  B.ground((x, z) => {
    const v = bend(x), w = x < -34 ? (-34 - x) * .3 : x > 88 ? (x - 88) * .4 : 0, n = v - 12 - w - z, s = z - v - 12 - w;
    const wild = Math.sin(x * .12 + z * .07 + 1) * 2.2 + Math.sin(x * .24 - z * .2) * 1.4 + Math.sin(x * .6 + z * .5) * .5, side = Math.max(0, Math.abs(x - 26) - 28);
    let y = 0; if (n > 0) y = (n < 74 ? .72 * n : 53.3 + (n - 74) * .2) + wild * Math.min(1, n / 14); if (s > 0) y = (s < 13 ? 1.4 * s : 18.2 + (s - 13) * .15) + wild * Math.min(1, s / 10);
    if (x < -10) y += (x + 10) * .08 * Math.max(0, 1 - Math.max(n, s, 0) / 60);
    let best = 9, h = 0; for (const [a, b, c, d, q] of pads) { const e = Math.hypot(Math.max(a - x, x - b, 0), Math.max(c - z, z - d, 0)); if (e < best) { best = e; h = q } }
    const t = Math.min(1, best / 4); return h + (y - h) * t;
  }, bend);
  B.mountain(-86, 138, -104, 60, 8.6);
  for (const [x, m, h] of [[-14, -1, 15], [66, 1, 12]]) { const d = (bend(x + 1) - bend(x - 1)) / 2; on(x, 0, bend(x), -Math.atan(d), () => B.valley(0, m, h)) }
  B.climb(-9, -4, -50, 6); B.climb(61, -4, -50, 6);
  // three rows, the longest at the foot
  box(50, 13, 1.8, greyD, 26, -3, 8.6); box(50, .3, 2.2, cut, 26, 10.4, 8.6); box(28, .1, 13, sand, 36, 9.05, 0); for (let i = 0; i < 12; i++) person(25 + (i % 6) * 4 + rnd(), -4 + Math.floor(i / 6) * 5 + rnd(), i % 3 ? '#8d9499' : '#7a2413', 9.1, null, 1.8); on(10, 9, 1, 0, B.armory);
  box(42, 14, 1.6, greyD, 26, 8, -9.6); box(42, .3, 2, cut, 26, 22.2, -9.6); on(22, 21, -18.6, 0, B.bedHouse); on(42, 21, -17, 0, B.councilHouse);
  box(34, 15, 1.6, greyD, 26, 20, -28.4); box(34, .3, 2, cut, 26, 35.2, -28.4); on(26, 34, -37.4, P, B.ceremonial);
  on(26, 50, -60, 0, () => B.highTower(24)); on(-3, 0, bend(-3) - 9, -.5, B.stable); on(56, 0, bend(56) - 9.6, .45, B.guardHouse);
  for (let i = 0; i < 8; i++) { const x = 84 + i * 5.1; for (const s of [-1, 1]) if (i || s > 0) house(x, bend(x) + s * 8.4, 5, 7.6, s < 0 ? 0 : I, 2.8, 2, i % 3 ? greyD : grey, slab) }
  for (const x of [-30, 6, 40]) on(x, 0, bend(x), -Math.atan((bend(x + 1) - bend(x - 1)) / 2), () => cart(0, .3, x < 0 ? -P : P, B_y(x)));
}
const B_y = x => x < -10 ? (x + 10) * .08 + .1 : .1;
function onPlain() { // 4: Soffisal. No mountain helps, so a wall goes around the houses and the tower stands in the middle
  const W = 52, D = 40, h = 10;
  for (const [x, z, L, ry] of [[0, -D, 2 * W, I], [0, D, 2 * W, 0], [-W, -24, 32, -P], [-W, 24, 32, -P], [W, -24, 32, P], [W, 24, 32, P]]) { on(x, 0, z, ry, () => { box(L + 2.4, h, 2.4, grey); box(L + 2.8, .3, 3, cut, 0, h); teeth(L, h + .3, grey, 0, 1) }) }
  for (const m of [-1, 1]) { const x = m * W, g = m < 0 ? 15 : 12.5; for (const s of [-1, 1]) box(12, g, 5.4, grey, x, 0, s * 5.5); box(12, g - 7, 6, grey, x, 7, 0); box(12.8, .4, 17.2, cut, x, g, 0); on(x, 0, 0, P, () => hip(16.4, 12, 4.2, slab, 0, g + .4, 0, .7)); for (const s of [-1, 1]) { gate(x + s * 5.95, 0, 0, P, 5.4, 7); for (const q of [-5.6, 5.6]) for (const y of [4, 9]) slit(x + s * 6.04, y, q, P, .7, 1.7) } for (let i = 0; i < 5; i++) box(.24, 3.6, .24, beam, x + m * 6.3, 3.3, -2 + i); for (const y of [4, 5.2, 6.3]) box(.24, .22, 5, beam, x + m * 6.35, y, 0) }
  // the tower stands beside the road, on the first watch house
  box(15, 9, 15, greyD, 0, 0, -13.6); box(15.6, .4, 15.6, cut, 0, 9, -13.6); on(0, 9.4, -13.6, 0, () => B.highTower(36)); gate(0, 0, -6.05, 0, 2.8, 4); for (const s of [-1, 1]) slit(s * 4.8, 4, -6.05, 0, .8, 2);
  on(-29, 0, -28, P, B.ceremonial); on(27, 0, -31, 0, B.bedHouse); on(-34, 0, 31, I, B.armory); on(-17, 0, 31, I, B.councilHouse); on(42, 0, 32, I, B.guardHouse); on(0, 0, 34, I, B.stable);
  box(38, .1, 17, sand, 22, .05, 17); for (let i = 0; i < 12; i++) person(8 + (i % 6) * 5.4 + rnd(), 12 + Math.floor(i / 6) * 6 + rnd(), i % 3 ? '#8d9499' : '#7a2413', .1, null, 1.8);
  box(210, .06, 5.4, road); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) house(70 + i * 5.05, s * 9, 5, 8, s < 0 ? 0 : I, 2.8, 2, i % 3 ? greyD : grey, slab); cart(-66, .4, -P); cart(-74, .4, -P); cart(-26, .4, P); people([-63, .4], [-71, .4]); well(8, 26);
  for (let i = 0; i < 26; i++) mound(1.2 + rnd(), .5, 1, C('#8f9166'), (rnd() - .5) * 190, (rnd() < .5 ? -1 : 1) * (50 + rnd() * 24));
}

// ---- castle
const store = (w, d, h, m = grey, roof = slab) => { box(w, h, d, m); hip(w, d, d * .42, roof, 0, h, 0, .7); const n = Math.round(w / 5); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) box(1.3, h * .8, 1.6, cut, -w / 2 + .7 + i * (w - 1.4) / n, 0, s * (d / 2 + .5)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) slit(-w / 2 + .7 + (i + .5) * (w - 1.4) / n, h * .8, s * (d / 2 + .02), 0, .9, .6) };
const gateHouse = (x, z, ry, h = 9, m = grey) => on(x, 0, z, ry, () => { for (const s of [-1, 1]) box(4.6, h, 5, m, s * 4.6); box(5, h - 4.6, 5, m, 0, 4.6); hip(14.4, 5.4, 2.6, slab, 0, h, 0); for (const s of [-1, 1]) gate(0, 0, s * 2.45, 0, 4, 4.4); for (const s of [-1, 1]) slit(s * 4.6, 5.6, 2.52, 0) });
const watch = (x, z, h, w = 6, m = grey) => { box(w, h, w, m, x, 0, z); box(w + .8, .4, w + .8, cut, x, h, z); for (const s of [-1, 1]) { teeth(w + .4, h + .4, m, x, z + s * w / 2); teeth(w + .4, h + .4, m, x + s * w / 2, z, P) } for (let y = 5; y < h - 2; y += 5) for (const s of [-1, 1]) { slit(x, y, z + s * (w / 2 + .03), 0); slit(x + s * (w / 2 + .03), y, z, P) } };
function dukeCastle() { // 2: two yards, two stores
  const W = 42, D = 28; for (const [x, z, L, ry] of [[0, -D, 2 * W, I], [-W, 0, 2 * D, -P], [W, 0, 2 * D, P], [-26, D, 32, 0], [26, D, 32, 0]]) on(x, 0, z, ry, () => { box(L + 2, 7, 2.2, grey); box(L + 2, .25, 2.7, cut, 0, 7); teeth(L, 7.2, grey, 0, .9) }); gateHouse(0, D, 0, 10.5); for (const s of [-1, 1]) box(6, 7, 2.2, grey, s * 9, 0, D);
  on(-25, 0, -15, 0, () => store(26, 13, 12.5)); on(-32, 0, 8, P, () => store(20, 11, 10));
  // the inner wall, and the home of the duke with two wings
  on(-6, 0, -9, P, () => { box(36, 5, 1.6, grey); box(36, .25, 2, cut, 0, 5) }); gate(-5.1, 0, -2, P, 3, 3.8); gate(-6.9, 0, -2, P, 3, 3.8);
  on(17, 0, -17, P, () => { box(11, 8.6, 34, brick); gable(11, 34, 5, reed, brick, 0, 8.6, 0, .5) }); for (const s of [-1, 1]) on(17 + s * 13, 0, -9.4, 0, () => { box(8.6, 7.4, 14, brick2); gable(8.6, 14, 4, reed, brick2, 0, 7.4, 0, .5); for (const y of [2, 5.4]) for (const q of [-2.2, 2.2]) win(q, y, 7.02, 0, 1, 1.2) }); for (const y of [2.4, 6.2]) for (let i = 0; i < 6; i++) if (y > 3 || i % 5) win(9.6 + i * 3, y, -11.46, 0, 1, 1.3); door(17, -11.44, 0, 0, 2.6, 1.8); box(5, .3, 2.4, cut, 17, 0, -10.4); chimney(8, -20, 15.4); chimney(26, -20, 15.4);
  watch(35, -21, 23, 7); house(37.4, 8, 6, 10, -P, 2.8, 2, brick2); house(37.4, 18, 6, 8, -P, 2.8, 2, brick, reed2); house(26, 23.6, 6, 9, P * 2, 2.8, 2, brick, reed2); house(-14, 23.2, 6, 9, I, 2.8, 1, brick2);
  well(8, 8); cart(-14, 2, .4); cart(-18, 8, 1.1); cart(-3, 18, .1); box(5, .06, 46, road, 0, 0, 27); people([2, 14], [-1, 34], [10, 4], [17, -6], [-20, -4]);
}
function rimCastle() { // 3: on a rock of the crater rim, the wall follows the rock
  const m = H.rim, top = 9, R = [[-20, 13], [-23, -2], [-16, -16], [0, -20], [17, -17], [25, -4], [21, 11], [7, 17], [-7, 18]], low = R.map(([x, z]) => [x * 1.5, z * 1.45]);
  for (let i = 0; i < 9; i++) { const a = R[i], b = R[(i + 1) % 9], c = low[(i + 1) % 9], d = low[i], q = ([x, z], k, y) => [x * k, y, z * k]; quad([q(d, 1, 0), q(c, 1, 0), q(b, 1.1, 5), q(a, 1.1, 5)], H.rock); quad([q(a, 1.1, 5), q(b, 1.1, 5), q(b, 1.03, top), q(a, 1.03, top)], H.rock); tri([[0, top, 0], q(a, 1.03, top), q(b, 1.03, top)], C('#99946e')); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]); if (i != 7) on((a[0] + b[0]) / 2, top - 2, (a[1] + b[1]) / 2, ry, () => { box(L + 1.4, 7.4, 1.8, m); box(L + 1.4, .25, 2.2, H.rimCut, 0, 7.4); teeth(L, 7.6, m, 0, .7) }) }
  on(0, top, 17.6, 0, () => { for (const s of [-1, 1]) box(4, 8, 5, m, s * 4.2); box(4.6, 4, 5, m, 0, 4.2); hip(12.4, 5, 2.6, reed, 0, 8, 0); for (const s of [-1, 1]) gate(0, 0, s * 2.46, 0, 3.6, 4) });
  for (let i = 0; i < 24; i++) box(4, .4 + top - i * .38, .85, H.rimCut, 0, 0, 20.5 + i * .82);
  on(-7, top, -7, .12, () => { store(21, 11, 9.5, m, reed) }); on(10.5, top, -8, .12, () => { box(9, 7, 9.6, m); gable(9, 9.6, 4.4, reed, m, 0, 7, 0, .5); for (const y of [2, 5]) for (const q of [-2.6, 2.6]) win(q, y, 4.84, 0, .9, 1.1); door(0, 4.84, 0, 0, 2.3, 1.3); chimney(3, -3, 12.6, m) }); on(0, top, 0, 0, () => watch(19, 1, 14, 5.4, m));
  on(-14, top, 6, P + .2, () => { box(6, 3, 8, m); gable(6, 8, 2.6, reed2, m, 0, 3, 0, .4); door(0, 4.04) }); on(0, top, 0, 0, () => { well(4, 6); cart(-5, 5, .4); people([1, 9], [7, 2], [-3, 2]) }); box(5, .06, 26, road, 0, 0, 52);
}
function towerCastle() { // 4: a count with little: store below, home above
  const W = 19, D = 16, L = 6; for (const [x, z, l, ry] of [[0, -19, 38, I], [-19, 0, 38, -P], [19, 0, 38, P], [-11.5, 19, 15, 0], [11.5, 19, 15, 0]]) on(x, 0, z, ry, () => { box(l + 1.6, 4, 1.6, grey); box(l + 1.6, .25, 2, cut, 0, 4) }); for (const s of [-1, 1]) box(2.4, 5.6, 2.8, cut, s * 3.4, 0, 19); on(0, 0, 19, 0, () => { for (const s of [-1, 1]) on(s * 2.2, 0, 1, s * -1.1, () => box(2.1, 3.8, .2, wood, s * -1)) });
  on(-3, 0, -5, 0, () => { box(W, 10, D, grey); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(1.4, 8.4, 1.5, cut, -W / 2 + .8 + i * (W - 1.6) / 3, 0, s * (D / 2 + .5)); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) slit(-5.8 + i * 5.8, 7.6, s * (D / 2 + .02), 0, .9, .6); box(W + .6, .5, D + .6, cut, 0, 10); box(W, 6.4, D, brick, 0, 10.5); gable(W, D, 7, reed, brick, 0, 16.9, 0, .6); for (const y of [12.4, 15.2]) for (let i = 0; i < 5; i++) win(-7 + i * 3.5, y, D / 2 + .02, 0, 1, 1.2); for (let i = 0; i < 4; i++) win(W / 2 + .02, 12.6, -5.4 + i * 3.6, P, 1, 1.2); win(0, 19.6, D / 2 + .02, 0, 1, 1.2); chimney(6.6, -3, 24); chimney(-6.6, -3, 24) });
  for (let i = 0; i < 26; i++) box(.52, .4 * (i + 1), 2, cut, 19.4 - i * .5, 0, 4.6 - (i > 12 ? 0 : 0)); box(2, 10.4, 2.4, cut, 6.4, 0, 4.4); door(6.4, 3.08, 0, 10.5, 2.3, 1.3); gate(-3, 0, 3.05, 0, 2.6, 3.2, wood);
  // a wooden lookout on the ridge
  box(3, 4, 3, wood, -3, 22, -5); hip(3, 3, 1.8, reed2, -3, 26, -5, .4); win(-3, 25, -3.48, 0, 1.6, .8);
  house(-14.6, 11.6, 5.6, 7.4, P, 2.7, 1, brick2, reed2); house(14.4, -12.6, 6, 8, -P, 2.7, 1, brick); well(9, 12); cart(2, 13, .2); people([0, 9], [5, 15], [-1, 25]); box(4.4, .06, 22, road, 0, 0, 26);
}

// ---- hall of an order: only the front changes, the house behind it is the same
const shell = (len = 30, w = 14, wingSide = 1, wing = 20) => { box(w, 9, len, brick); gable(w, len, 6, reed, brick, 0, 9, 0, .5); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { box(.8, 8, .9, brick2, s * (w / 2 + .2), 0, -len / 2 + 2 + i * (len - 5) / 5); if (i < 5) slit(s * (w / 2 + .02), 5.6, -len / 2 + 2 + (i + .5) * (len - 5) / 5, P, 1, 2.4) } if (wing) lodge(w, wingSide, wing) };
const lodge = (w, s, L, z = -4.4) => on(0, 0, 0, s > 0 ? 0 : I, () => { const q = s > 0 ? z : -z; box(5, 2.6, L, brick2, w / 2 + 2.6, 0, q); shed(w / 2, 5, w / 2 + 5.5, 2.5, q - L / 2 - .3, q + L / 2 + .3, reed2); for (const e of [-1, 1]) tri([[w / 2, 2.6, q + e * L / 2], [w / 2 + 5.1, 2.6, q + e * L / 2], [w / 2, 4.9, q + e * L / 2]], brick2); for (let i = 0; i < L / 4; i++) win(w / 2 + 5.12, 1.5, q - L / 2 + 2 + i * 4, P); door(w / 2 + 5.12, q + 2, P) });
const training = (x, z, w = 9, d = 16) => { box(w, .08, d, sand, x, 0, z); for (const q of [-4, 0, 4]) { rod([x + w / 4, 0, z + q], [x + w / 4, 1.9, z + q], .14, beam); on(x + w / 4, 1.35, z + q, -P, () => disc(.45, wood, 0, 0, .16)) } person(x - 1.6, z - 1, '#6c7276', 0, null, 1.8); person(x - 1.4, z + 3, '#6c7276', 0, null, 1.8) };
const stepsTo = (w, z, n = 6, x = 0) => { for (let i = 0; i < n; i++) box(w - i * .9, .2, 5 - i * .75, cut, x, i * .2, z + (5 - i * .75) / 2) };
function archHall() { // 2: one very large arch
  shell(30, 14, -1); training(-17, -4.6); const z = 15.5, H0 = 19;
  for (const s of [-1, 1]) { box(4.4, H0, 3, cut, s * 7, 0, z); box(4.8, 1.6, 3.4, greyD, s * 7, 0, z); for (const y of [6, 11]) { box(2.2, 3.4, .1, dark, s * 7, y, z + 1.5); box(2.6, .4, .8, grey, s * 7, y - .4, z + 1.7); cyl(.24, .5, 1.9, grey, s * 7, y, z + 1.7, 10); ball(.26, grey, s * 7, y + 2.15, z + 1.7) } }
  box(9.8, 3.4, 3, cut, 0, H0 - 3.4, z); for (let i = 0; i < 12; i++) { const a = i * I / 12, b = (i + 1) * I / 12, r = 4.8, y0 = 10.8; quad([[Math.cos(a) * r, y0 + Math.sin(a) * r, z + 1.5], [Math.cos(b) * r, y0 + Math.sin(b) * r, z + 1.5], [Math.cos(b) * r, H0 - 3.3, z + 1.5], [Math.cos(a) * r, H0 - 3.3, z + 1.5]], cut) } arch(4.8, .35, grey, 0, 10.8, z + 1.5);
  box(9.6, 15.4, .4, grey, 0, 0, z - .4); gate(0, 1.2, z - .16, 0, 3.6, 6, wood); box(19.6, 1, 4, grey, 0, H0, z); for (let i = 0; i < 9; i++) box(1.1, 1.3, 1.1, cut, -8.8 + i * 2.2, H0 + 1, z + 1); banner(0, 14.4, z + .1, 0, 3, 4.4, '#1f5a3c', '#d9c07a'); stepsTo(13, z + 1.5); box(60, .06, 9, road, 0, 0, 27); people([-3, 24], [2, 25], [4, 23.6]); cart(9, 26, 1.4);
}
function dividedHall() { // 3: Foscar, the old hall of Lirovast, one half for each order
  shell(34, 17, 1, 18); lodge(17, -1, 14, -7); const z = 17.5, H0 = 16;
  box(22, H0, 2, cut, 0, 0, z); box(22.6, 1.4, 2.6, greyD, 0, 0, z); for (const x of [-10.4, -6.9, -3.4, 3.4, 6.9, 10.4]) box(1.1, H0 - 1.4, .8, grey, x, 1.4, z + 1.2); box(23, .9, 3.2, grey, 0, H0, z + .2); tri([[-11.5, H0 + .9, z + 1.4], [11.5, H0 + .9, z + 1.4], [0, H0 + 5.6, z + 1.4]], cut); tri([[-11.5, H0 + .9, z - .8], [11.5, H0 + .9, z - .8], [0, H0 + 5.6, z - .8]], cut); for (const s of [-1, 1]) quad([[s * 11.7, H0 + .8, z - 1], [s * 11.7, H0 + .8, z + 1.7], [0, H0 + 5.9, z + 1.7], [0, H0 + 5.9, z - 1]], greyD);
  // the first door in the middle is closed with bricks. The wall goes through the door, the roof and the stairs
  gate(0, 1.2, z + .95, 0, 4, 7, brick2); arch(2.1, .3, grey, 0, 6.2, z + 1); box(.9, 17.4, 36, brick2, 0, 0, 0); box(.9, 2.8, 7, brick2, 0, 0, z + 4.6); box(1.3, .2, 7.3, cut, 0, 2.8, z + 4.6);
  for (const [s, a, b] of [[-1, '#33536e', '#d8dcd8'], [1, '#6b7f3f', '#e0cf9a']]) { gate(s * 5.2, 1.2, z + 1.02, 0, 2.3, 4.6, wood); banner(s * 8.7, 13.4, z + 1.3, 0, 1.8, 7.4, a, b); stepsTo(8, z + 1, 6, s * 5.2) }
  training(18.5, -4); training(-19, -7, 8, 12); box(64, .06, 9, road, 0, 0, 29.6); people([-6, 26], [-4, 27], [5, 26.6], [8, 27]); cart(14, 29, 1.6);
}
function oldHall() { // 4: built in better times, with a deep porch; one wing has no roof today
  shell(30, 14, 1, 11); const z = 15, H0 = 14.4;
  box(18, H0, 1.6, cut, 0, 0, z + .4); for (const x of [-8, -4.8, -1.8, 1.8, 4.8, 8]) { const broken = x == 8; tube(.62, .75, broken ? 7.6 : H0 - 1.4, grey, x, 1.4, z + 5, 14, 0, I * 2, true); if (!broken) box(1.7, .5, 1.7, cut, x, H0 - .5, z + 5) } box(15.2, 1.6, 6.4, cut, -1.4, H0, z + 3.2); box(18.6, 1.4, 6.6, greyD, 0, 0, z + 3.4); box(3.6, .9, 1.2, cut, 8.6, 0, z + 9.4, .5); tube(.62, .62, 3.4, grey, 11.6, 0, z + 7.4, 14, 0, I * 2, true);
  gate(0, 1.4, z + 1.26, 0, 3.6, 6.6, wood); on(0, 0, 0, P, () => 0); gable(15.2, 6.4, 3.4, slab, cut, -1.4, H0 + 1.6, z + 3.2, .3, .3); 
  banner(-6.4, 11, z + 1.4, 0, 1.6, 5, '#b9a26a', '#5a4a34'); for (let i = 0; i < 6; i++) box(17 - i * .4, .23, 4 - i * .6, cut, 0, i * .23, z + 6.6 + (4 - i * .6) / 2);
  // the wing without a roof
  for (const [x, w, d, h] of [[-9.6, .5, 14, 2], [-7.4, 4, .5, 2.6]]) box(w, h, d, brick2, x - (w < 1 ? 2.4 : 2), 0, d < 1 ? 2.4 : -4.6); for (let i = 0; i < 8; i++) mound(.8 + rnd(), .7, .8, C('#84905a'), -9 - rnd() * 3, -10 + rnd() * 11); for (let i = 0; i < 22; i++) mound(.4 + rnd() * .4, .4, .4, C('#84905a'), -9 + rnd() * 18, z + 11.6 + rnd() * 2);
  training(17.4, -4); box(60, .06, 9, road, 0, 0, 33); people([-2, 28], [6, 30]); cart(-10, 32, 1.5);
}

// ---- inn: one for each land
function stiltInn(pos = 'end') { // 2: one floor, so the beds are behind the main room
  const own4 = () => { const z = { end: .4, back: -5, front: 4.8, apart: 0 }[pos], x = pos == 'apart' ? 0 : 10; box(4.4, 2.2, 5.6, H.plank, x, 0, z); gable(4.4, 5.6, .9, H.reed, H.plank, x, 2.2, z, .5); if (pos == 'front') door(x - 2.24, z + 1.6, P); else door(x, z + 2.84); win(x + 2.24, 1.4, z, P) };
  if (pos == 'apart') { stilts(7, 9, F, H.pile, 21.5, -3); box(7.4, .35, 9.4, H.deck, 21.5, F, -3); box(4.4, .25, 1.6, wood, 16, F + .1, -3); on(21.5, F + .35, -4, 0, own4); on(0, F + .35, 0, 0, () => { H.rail(25, -7.5, 25, 1.6, 0); H.rail(18, 1.6, 25, 1.6, 0); H.rail(18, -7.5, 25, -7.5, 0); for (const z of [-3.8, -2.2]) H.rail(13.8, z, 18, z, 0) }) }
  mudFlat(); stilts(27, 18, F, H.pile, 0, 0); box(28, .35, 19, H.deck, 0, F, 0); on(0, F + .35, 0, 0, () => {
    box(18, 2.6, 6.6, H.plank, -2, 0, 1.4); H.lowRoof(6.6, 18, -2, 2.6, 1.4, P); box(16, 2.3, 4.6, H.plank, -2, 0, -4.6); on(-2, 0, -4.6, P, () => gable(4.6, 16, .9, H.reed, H.plank, 0, 2.3, 0, .5)); door(-3, 4.74, 0, 0, 2, 1.5); for (const x of [-9, -6.4, .4, 3, 5.6]) win(x, 1.6, 4.74, 0, 1.2, .9, '#e0a34a'); for (let i = 0; i < 5; i++) win(-8.4 + i * 3.2, 1.5, -6.92, 0, .7, .6);
    if (pos != 'apart') own4(); cyl(.5, .6, 4.6, H.lava, 7.4, 0, -.6, 10); H.rail(-13.8, 9.3, 1, 9.3, 0); H.rail(5, 9.3, 13.8, 9.3, 0); H.rail(-13.8, -9.3, -13.8, 9.3, 0); H.rail(13.8, -9.3, 13.8, 9.3, 0); H.rail(-13.8, -9.3, 13.8, -9.3, 0);
    people([-6, 7], [-4.6, 7.4], [3, 6.8], [10.6, 5.2]); box(2.4, .1, .6, wood, -8, .5, 7) }); ladder(3, 14.4, 9.6, F); for (let i = 0; i < 9; i++) rod([-1 + i * .5, .3, 13], [-1 + i * .5, .3, 20], .24, H.pile); on(1, .5, 16, 0, () => { box(1.4, .8, 1.4, wood); person(1.4, 1.6) });
}
function lavaInn(pos = 'back') { // 3: Neresol, low walls, and the guests sleep on the flat roof
  on(0, 0, 0, P, () => H.flatHut(7, 18, 2.5)); own(pos, e => { H.flatHut(5, 7.4, 2.2); door(e * 2.54, 0, P); win(-e * 2.54, 1.4, 0, P); on(e * 1.4, 0, -7.1, I, () => H.steps(7, 0, 0, H.lava, 1.4, .36)) }, 0, .4 * (pos == 'back' || pos == 'mid')); door(-1.5, 3.54, 0, 0, 2, 1.5); for (const x of [-7, -4.6, 2, 4.6, 7]) win(x, 1.6, 3.54, 0, .9, .8, '#e0a34a'); for (const x of [-6, -2]) win(x, 1.6, -3.54, 0, .7, .6);
  for (const [x, c] of [[-6, 0], [-.6, 1], [4.8, 2]]) { for (const a of [-1, 1]) for (const b of [-1, 1]) rod([x + a * 2.3, 2.9, b * 2.4], [x + a * 2.3, 4.9, b * 2.4], .06, beam); quad([[x - 2.5, 4.9, 2.6], [x + 2.5, 4.9, 2.6], [x + 2.5, 4.9, -2.6], [x - 2.5, 4.9, -2.6]], C(['#b8713a', '#8f3a4a', '#7a7f52'][c])); for (let i = 0; i < 4; i++) box(.7, .14, 1.9, C(['#c2a878', '#a98c62', '#8d6f56'][(i + c) % 3]), x - 1.6 + i * 1.05, 2.92, (i % 2) * .4 - .2) }
   cyl(.6, .8, 4, H.lava, 9.9, 0, 0, 10); well(pos == 'mid' ? 7 : -1, -7.4); for (const [a, b, c, d] of [[-9, -11, 12, .5], [-9, -7.4, .5, 7]]) box(c, 1, d, H.lava, a + (c > 1 ? 6 : 0), 0, b); cart(-5, -8, .3); cart(-7.4, -7, .1); roadside(pos); people([-1, 5.6], [.4, 6.4]); for (let i = 0; i < 9; i++) mound(.8 + rnd(), .6, .8, H.lava, -24 + rnd() * 50, -16 - rnd() * 8);
}
function earthInn(pos = 'back') { // 4: the farm valleys: rooms of 4 m, so the inn is long and goes around a yard
  const E = H.earth, St = H.straw, wing = (L, x, z, ry, h) => on(x, 0, z, ry, () => { box(4.4, h, L, E); gable(4.4, L, 2.1, St, E, 0, h, 0, .55) });
  wing(20, 0, 3, P, 5.2); own(pos, e => { box(4.4, 2.8, 9.6, E); gable(4.4, 9.6, 2.1, St, E, 0, 2.8, 0, .55); door(e * 2.24, 0, P); win(e * 2.24, 1.5, -2.6, P); win(-e * 2.24, 1.5, -1, P) }, { back: 1.4, mid: -.4, end: 1.9, front: 1.4 }[pos], { back: 3.4, mid: 3.4, end: 3.4, front: 2.6 }[pos]); if (pos != 'back') { box(.6, 2.2, 12, E, 9.8, 0, -5.2); box(4, 2.2, .6, E, 7.8, 0, -11) } box(.6, 2.2, 12, E, -9.8, 0, -5.2); box(5.4, 2.2, .6, E, -7, 0, -11); box(6.4, 2.2, .6, E, 5, 0, -11); quad([[-10.2, 2.3, -11.4], [-9.4, 2.3, -11.4], [-9.4, 2.3, .8], [-10.2, 2.3, .8]], St);
  gate(-2, 0, 5.16, 0, 3, 3, dark); for (const x of [-8, -5.4, 1.6, 4.2, 6.8]) win(x, 1.6, 5.24, 0, .9, 1, '#e0a34a'); for (let i = 0; i < 6; i++) win(-8.4 + i * 3.3, 4.1, 5.24, 0, .7, .7); for (let i = 0; i < 4; i++) win(-7 + i * 3.6, 4.1, .76, 0, .7, .7); door(1, .76, 0, 0, 2.1, 1.3);  chimney(9.4, 3, 8.8, E, 1.4);
  for (let i = 0; i < 11; i++) box(1.2, .28 * (i + 1), .4, E, 4.4, 0, -4 + i * .42); box(1.2, 3.1, 1.2, E, 4.4, 0, .2); door(4.4, .74, 0, 3.1, 1.8, .9); for (const x of [-9, -5.6]) for (const q of [-10, -6]) rod([x, 0, q], [x, q < -8 ? 2.4 : 2.9, q], .12, beam); on(0, 0, 0, P, () => shed(5.6, 2.9, 10.6, 2.3, -9.6, -4.8, St)); cart(-7.4, -8); well(pos == 'mid' ? 7 : -1.4, pos == 'mid' ? -7 : -5); roadside(pos, -2); people([-2, 7.4], [-.4, 8], [pos == 'mid' ? 5.6 : 1, pos == 'mid' ? -7.6 : -3]); box(16, .1, 10, C('#c9a94e'), -26, .02, -6); box(14, .1, 12, C('#b9a349'), 26, .02, -8);
}
function logInn(pos = 'back') { // 5: Medrenne, logs with a grass roof
  on(0, 0, 0, P, () => H.logHall(7, 20, 4.4, 4, [-4, 5])); own(pos, e => { box(5, 2.5, 8, H.log); gable(5, 8, 2, H.turf, H.log, 0, 2.5, 0, .5, .35); door(e * 2.54, 0, P); win(-e * 2.54, 1.5, 0, P); win(e * 2.54, 1.5, 2.4, P); box(.8, .6, .8, H.smoke, 0, 4.4, 0) }, pos == 'end' ? 1.1 : .6); door(-2, 3.54, 0, 0, 2.1, 1.6); for (const x of [-7.4, -5, 2.4, 6]) win(x, 1.6, 3.54, 0, .8, .6, '#e0a34a'); for (const x of [-7, -3.4, 2, 6]) win(x, 3.5, 3.54, 0, .6, .5);
  for (let i = 0; i < 9; i++) box(1.3, .14, .4, wood, -11, .3 * (i + 1), 3 - i * .42); box(2, .15, 1.8, wood, -11, 2.8, -1.4); rod([-11.9, 0, -2.1], [-11.9, 2.8, -2.1], .12, beam); rod([-10.2, 0, -2.1], [-10.2, 2.8, -2.1], .12, beam); door(-10.06, -1.2, P, 2.9, 1.5, .9); H.stack(-8, -5.6, H.log); H.stack(-4.6, -5.6, H.log, 6); well(pos == 'mid' ? 7 : 1, -8); for (const x of [-9, -3.4]) for (const q of [-12.4, -8.6]) rod([x, 0, q], [x, 2.6, q], .16, H.logEnd); on(0, 0, 0, P, () => shed(8.2, 2.9, 12.9, 2.4, -10, -2.6, H.turf)); cart(-7.4, -10.4); cart(-5, -10.6, .1); roadside(pos, -2); people([-1, 5.8], [.4, 6.4]);
  for (let i = 0; i < 9; i++) { const x = -26 + i * 6.6 + rnd() * 3, z = -18 - rnd() * 7; rod([x, 0, z], [x + rnd(), 3, z], .22, H.logEnd); ball(1.7 + rnd() * .6, C(i % 2 ? '#56683a' : '#64753f'), x + .5, 3.8, z) }
}

// ---- gate of a street in Valmor
const marsh = () => { box(5.2, .3, 60, road, 0, -.12); for (const s of [-1, 1]) { box(34, .05, 60, wet, s * 26, 0); for (let i = 0; i < 260; i++) { const x = s * (10 + rnd() * 32), z = -29 + rnd() * 58; if (Math.abs(z) < 3 && Math.abs(x) < 17) continue; const h = 1 + rnd() * 1.3; rod([x, 0, z], [x + rnd() * .3, h, z + rnd() * .3], .06, C(i % 3 ? '#8f8a4c' : '#a99b5c')) } } cart(0, 9, I); person(1.7, 6.6, '#5b3a78', .18, '#6c7276', 1.8); person(-1.9, 4.6, '#5b3a78', .18, '#6c7276', 1.8); person(.3, 13, '#7d6a3a', .18) };
const street = (n0 = 0) => { for (const s of [-1, 1]) for (let i = n0; i < 3; i++) house(s * 6.6, -11 - i * 7.2, 5.6, 6.4, -s * P, 2.7, 2, i % 2 ? brick : brick2, reed) };
const leaves = (z = 2, w = 2.65) => { for (const s of [-1, 1]) on(s * w, 0, z, s * -1.25, () => { box(2.6, 3.9, .16, wood, s * -1.25); for (const y of [1, 3]) box(2.6, .22, .22, beam, s * -1.25, y) }) };
const stub = (x, s, n = 4) => { for (let i = 0; i < n; i++) box(2.2, 3.6 - i * .8, 1, i % 2 ? brick2 : brick, x + s * i * 2.2) };
const span = (y, m = 'brick') => { if (m == 'wood') { box(5.8, .25, 1.6, wood, 0, y); for (const q of [-.75, .75]) { box(5.8, .12, .12, beam, 0, y + 1.1, q); for (let i = -2; i <= 2; i++) box(.1, 1.1, .1, beam, i * 1.2, y, q); for (const s of [-1, 1]) rod([s * 2.7, y - 1.5, q], [s * 1.2, y, q], .1, beam) } } else { box(5.6, .45, 1.7, brick2, 0, y); for (const q of [-.85, .85]) { arch(2.7, .18, brick2, 0, y - 2.3, q); box(5.6, 1, .25, brick, 0, y + .4, q); box(5.6, .14, .4, cut, 0, y + 1.4, q) } } };
function unequalGate() { // 2: one high tower and one low one
  marsh(); street(); leaves(); box(5, 10.4, 5, brick, -5.2); hip(5, 5, 3.4, reed, -5.2, 10.4, 0, .6); box(5.4, .3, 5.4, brick2, -5.2, 6); box(4.4, 5.8, 4.4, brick2, 4.9); for (const s of [-1, 1]) { teeth(4.4, 5.8, brick, 4.9, s * 2, 0, .8, .8); teeth(4.4, 5.8, brick, 4.9 + s * 2, 0, P, .8, .8) } for (const y of [2, 7.6]) for (const s of [-1, 1]) slit(-5.2, y, s * 2.53, 0, .5, 1.5); slit(4.9, 2.4, 2.23, 0, .5, 1.4); door(-5.2, -2.53); span(5.6, 'wood'); door(-2.68, 0, P, 5.8, 1.8, .9); stub(-8.8, -1); stub(8.2, 1, 3); banner(-5.2, 9.6, 2.7, 0, 1.2, 2, '#5b3a78'); person(.6, 0, '#5b3a78', 5.85, '#6c7276', 1.8);
}
function houseGate() { // 3: the last two houses of the street carry the bridge
  marsh(); street(0); leaves(-1); for (const s of [-1, 1]) on(s * 6.2, 0, -2.4, 0, () => { box(7, 6.4, 7, s < 0 ? brick : brick2); gable(7, 7, 4.4, reed, s < 0 ? brick : brick2, 0, 6.4, 0, .5); for (const y of [2, 5]) for (const q of [-1.8, 1.8]) if (y > 3 || s > 0) win(q, y, 3.52, 0, .7, .8); slit(0, 8, 3.52, 0, .5, 1.4); if (s < 0) for (const q of [-1.8, 1.8]) slit(q, 1.4, 3.52, 0, .5, 1.3); chimney(s * 2.2, -1.6, 11.2) }); on(0, 0, -2.4, 0, () => span(4.9)); for (const s of [-1, 1]) stub(s * 10.8, s, 3); person(-.6, -2.4, '#5b3a78', 5.35, '#6c7276', 1.8);
}
function roundGate() { // 4: two round towers, the bridge is higher and has a roof
  marsh(); street(); leaves(1.6, 2.7); for (const s of [-1, 1]) { tube(2.5, 2.8, 7.4, brick, s * 5.4, 0, 0, 22); tube(2.8, 2.8, .4, brick2, s * 5.4, 7.2, 0, 22, 0, I * 2, true); cyl(.05, 3.3, 3.4, reed, s * 5.4, 7.6, 0, 22); for (const y of [1.6, 4.8]) slit(s * 5.4, y, 2.72, 0, .5, 1.4); door(s * 5.4, -2.7); stub(s * 9, s) } span(4.9, 'wood'); for (const q of [-.75, .75]) for (const s of [-1, 1]) box(.14, 2.2, .14, beam, s * 2.4, 5, q); on(0, 0, 0, P, () => gable(1.9, 5, .8, reed2, null, 0, 7.1, 0, .35, .2)); banner(0, 4.9, .95, 0, 1.2, 1.4, '#5b3a78');
}

// ---- brick kiln
const oven = (r = 3.1, h = 4.6) => { tube(r * .65, r, h, brick, 0, 0, 0, 30); tube(r * 1.05, r * 1.08, .7, brick2, 0, 0, 0, 30); tube(r * .69, r * .71, .35, brick2, 0, h - .1, 0, 30); ring(r * .35, r * .69, brick2, h + .25); tube(r * .35, r * .35, .7, brick2, 0, h + .1, 0, 20); ring(0, r * .35, dark, h + .3) };
const mouth = (r, a) => on(0, 0, 0, a, () => { box(1.9, 2.1, 1.6, brick2, 0, 0, r - .2); gate(0, 0, r + .62, 0, 1.2, 1.7, C('#ef7a2a')); gate(0, 0, r + .65, 0, .8, 1.1, C('#ffc25a')) });
const smoke = (x, y, z, n = 7) => { for (let i = 0; i < n; i++) ball(.4 + i * .13, C('#d5d8d4'), x + .4 + i * .8, y + i * 1.25, z - .3 * i) };
const bricks = (x, z, ry = 0, w = 5, k = 7) => on(x, 0, z, ry, () => { for (let y = 0; y < k; y++) for (let i = 0; i < w; i++) for (let q = 0; q < 3; q++) box(.38, .18, .18, i % 2 ? brick : brick2, i * .42, y * .19, q * .22) });
const dryRoof = (x, z, ry, n) => on(x, 0, z, ry, () => { const L = n * 2.86; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) box(.24, 2.1, .24, beam, -L / 2 + i * 2.86, 0, s * 2.4); on(0, 0, 0, P, () => gable(4.8, L + 1, 1.7, reed, null, 0, 2.1, 0, .7, .3)); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) for (let k = 0; k < 4 + (i + r) % 3; k++) for (let q = 0; q < 4; q++) box(.34, .16, .16, i > n / 2 ? brick : clay, -L / 2 + 1 + i * 2.86 + (q % 2) * .5, k * .2, -1.5 + r * 1.5 + (q > 1) * .3) });
const pit = (x, z) => { ring(0, 5, clay, .04, x, z); ring(0, 3.6, C('#7a5840'), .06, x, z); ring(0, 2, wet, .08, x - .6, z + .4); person(x + 2, z - 1.6, '#8a7a66'); person(x - 2, z + 1.4, '#8a7a66') };
const coal = (x, z) => { mound(2.2, 1.6, 1.8, C('#2c2725'), x, z); mound(1.4, 1, 1.3, C('#352f2c'), x - 1.4, z + 1.8) };
function twoOvens() { // 2: one burns while the other one cools
  oven(); mouth(3.1, .3); smoke(0, 6, 0); on(8.4, 0, -1.6, 0, () => { oven(2.6, 4); on(0, 0, 0, .2, () => { box(1.7, 2.4, 1.2, brick2, 0, 0, 2.4); gate(0, 0, 3.02, 0, 1.1, 1.9) }) }); shed(3, 2.9, 5.8, 2.9, -2.4, 2, reed2); for (const x of [3.2, 5.6]) for (const q of [-2.2, 1.8]) box(.2, 2.9, .2, beam, x, 0, q); dryRoof(3, -9, 0, 6); dryRoof(-8.6, -4, P, 4); coal(-4.4, 5); pit(-8, 12); bricks(9.6, 3.4); bricks(9.6, 4.6); bricks(12.4, 3.6, 0, 4, 5); cart(7, 8, 1.1, 0, false); people([2, 5.4], [8.6, 2.6], [4, -5.6]);
}
function bankKiln() { // 3: in the slope of the hollow, people fill it from above
  const g = C('#8f9a6a'), a = [[-14, 4.2, -9], [15, 4.2, -9], [15, 4.2, -22], [-14, 4.2, -22]], b = [[-21, 0, -2.6], [22, 0, -2.6], [23, 0, -31], [-22, 0, -31]]; quad(a, g); for (let i = 0; i < 4; i++) quad([b[i], b[(i + 1) % 4], a[(i + 1) % 4], a[i]], g); on(0, 0, -5, 0, () => { box(7.4, 4.6, 7, brick); box(7.8, .4, 7.4, brick2, 0, 4.6); ring(0, 1.5, dark, 5.06, 0, 0); ring(1.5, 2.1, cut, 5.05); for (const x of [-1.9, 1.9]) { gate(x, 0, 3.52, 0, 1.5, 2.1, C('#ef7a2a')); gate(x, 0, 3.56, 0, 1, 1.4, C('#ffc25a')) } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(1.6, 3.8 - i * 1.2, 1, brick2, s * (4.4 + i * 1.6), 0, 2.6) }); smoke(0, 6, -5); on(0, 4.2, 0, 0, () => { dryRoof(4, -15, 0, 6); person(3.4, -8.6, '#7a5236'); person(-4.6, -9.4, '#7a5236'); cart(-7, -12, .6, 0, false) }); coal(-7, 2.6); pit(-13, 9); bricks(5, 1.6); bricks(7.6, 1.8, 0, 5, 5); cart(6, 6, 1.1, 0, false); people([.4, 1.6], [4, 4]);
}
function longKiln() { // 4: a vault with fire holes on the side, for much work
  on(0, 0, 0, P, () => { box(5.6, 1.6, 17, brick); on(0, 1.6, 0, 0, () => vault(2.8, 17, brick2, 0, 0, 0, [1, 1], brick)) }); for (let i = 0; i < 5; i++) { box(.9, 3, .7, brick, -7.4 + i * 3.7, 0, 3); if (i < 4) { gate(-5.55 + i * 3.7, 0, 2.86, 0, 1.2, 1.4, i < 2 ? C('#ef7a2a') : dark); if (i < 2) gate(-5.55 + i * 3.7, 0, 2.9, 0, .8, .9, C('#ffc25a')) } } gate(8.56, 0, 0, P, 2.2, 3); chimney(-10, 0, 8.6, brick2, 2); box(1.4, 1.4, 1.4, brick2, -9, 0, 0); smoke(-10, 9.6, 0, 6); dryRoof(0, -8.4, 0, 8); dryRoof(0, -15, 0, 8); coal(-6, 6.6); pit(-14, 11); for (const x of [10.6, 13.2]) for (const z of [2.6, 4]) bricks(x, z, 0, 5, 6); cart(8, 8, 1.1, 0, false); cart(12, 9, .9, 0, false); people([-3.4, 4.8], [-5.8, 4.6], [10.4, .4], [3, -5.4], [14, 7]);
}

// ---- school: always a ring around a round yard, in the material of the land
function schoolOf({ wall, roof, pil, post, floor, yard = '#c4ad7e', n = 60, roofKind = 'slope', y0 = 0, rooms, h = 3.1 }) {
  const R = 7.5, O = 10.6, A = n < 20 ? I / n : .32, seg = n < 20 ? n - 1 : 60, a0 = A, len = I * 2 - A * 2, off = n < 20 ? I / n : 0;
  on(0, y0, 0, 0, () => {
    tube(O, O, h, wall, 0, 0, 0, seg, a0, len); tube(O - .4, O - .4, h, wall, 0, 0, 0, seg, a0, len); ring(O - .45, O, wall, h);
    if (roofKind == 'slope') { tube(O + .7, R - .5, 1.25, roof, 0, 2.6, 0, n, off); tube(O + .7, R - .5, 1.25, beam, 0, 2.42, 0, n, off); tube(O + .72, O + .72, .22, roof, 0, 3.66, 0, n, off); tube(R - .52, R - .52, .22, roof, 0, 2.42, 0, n, off) }
    else { for (let i = 0; i < 44; i++) { const a = i * I / 22; rod([Math.sin(a) * (R - .8), h + .1, Math.cos(a) * (R - .8)], [Math.sin(a) * (O + .7), h + .1, Math.cos(a) * (O + .7)], .1, beam) } for (const y of [h + .22, h + .4]) ring(R - .6, O + .5, y > h + .3 ? roof : H.earth, y); tube(O + .5, O + .5, .24, roof, 0, h + .18, 0, 60); tube(R - .6, R - .6, .24, roof, 0, h + .18, 0, 60) }
    ring(R, O - .1, floor, .16); tube(R, R, .16, cut, 0, 0, 0, 60); const m = n < 20 ? n : pil; for (let i = 0; i < m; i++) { const a = (i + .5) * I * 2 / m + (n < 20 ? 0 : 0); on(Math.sin(a) * (R + .15), .16, Math.cos(a) * (R + .15), a, post) }
    ring(0, R, typeof yard == 'string' ? C(yard) : yard, .03); ring(3.9, 5.5, C('#a58c5f'), .05); ring(4.3, 5.1, C('#94794e'), .06);
    rooms(); for (let i = 0; i < 11; i++) { const a = i * .52 + .3; person(Math.sin(a) * 4.7, Math.cos(a) * 4.7, ['#8a4b2c', '#4f5d3a', '#7d6a3a', '#6b4a5a'][i % 4], .06, null, 1.15) } person(-1.9, .6, '#e6dfcf', .05, null); for (let i = 0; i < 5; i++) { const a = 1.2 + i * .13; person(Math.sin(a) * 9, Math.cos(a) * 9, '#7a5236', .16, null, .95) }
  });
}
const altar = (m, w = 1) => { tube(1.3 * w, 1.5 * w, .35, m, 0, 0, 0, 20, 0, I * 2, true); tube(.85, .95, .9, m, 0, .35, 0, 20, 0, I * 2, true); ['#c23b2f', '#2f7fb0', '#4c9a55', '#d9a441', '#9ba3ab'].forEach((c, i) => { const a = i * I * .4; on(Math.sin(a) * .5, 1.25, Math.cos(a) * .5, a, () => B.tubeStone(c)) }) };
const jambs = (m, A = .32, w = 1) => { for (const s of [-1, 1]) box(w, 3.1, 1.6, m, s * (Math.sin(A) * 10.6 + .1), 0, Math.cos(A) * 10.6) };
function stiltSchool() {
  mudFlat(); for (const [r, n] of [[11.4, 20], [7.4, 14], [3, 6]]) for (let i = 0; i < n; i++) { const a = i * I * 2 / n; cyl(.18, .25, F, H.pile, Math.sin(a) * r, 0, Math.cos(a) * r, 8); if (r > 7) { const b = (i + 1) * I * 2 / n; rod([Math.sin(a) * r, 3, Math.cos(a) * r], [Math.sin(b) * r, 6.6, Math.cos(b) * r], .09, H.pile) } } tube(12.4, 12.4, .4, H.deck, 0, F - .1, 0, 60, 0, I * 2, true);
  stilts(12, 6, F, H.pile, 0, -14.4); box(13, .35, 7, H.deck, 0, F, -14.6); stilts(3, 22, F, H.pile, 0, 22); box(3.4, .3, 22, H.deck, 0, F, 22); H.rail(-1.6, 11.6, -1.6, 33, F + .3); H.rail(1.6, 11.6, 1.6, 33, F + .3); people([0, 20, F + .3], [.6, 27, F + .3]);
  schoolOf({ wall: H.plank, roof: H.reed, pil: 18, post: () => cyl(.13, .15, 2.4, H.pile, 0, 0, 0, 8), floor: H.deck, yard: M('plank', '#a07c55'), y0: F + .3, h: 2.8, rooms: () => { altar(cut, .8); jambs(H.plank); on(0, 0, -14.6, 0, () => { box(12, 2.6, 4.8, H.plank); on(0, 0, 0, P, () => gable(4.8, 12, 1, H.reed, H.plank, 0, 2.6, 0, .6)); for (const x of [-4, 0, 4]) win(x, 1.6, -2.42) }) } });
}
function earthSchool() {
  schoolOf({ wall: H.earth, roof: H.straw, pil: 14, post: () => { box(.75, 2.25, .75, H.earth) }, floor: M('earth', '#b48d58'), rooms: () => { altar(H.well); jambs(H.earth, .32, 1.6); for (const [a, L] of [[I - .6, 7], [I + .6, 7]]) on(Math.sin(a) * 13, 0, Math.cos(a) * 13, a, () => { box(L, 3, 4, H.earth); on(0, 0, 0, P, () => gable(4, L, 1.9, H.straw, H.earth, 0, 3, 0, .5)); win(-1.6, 1.7, 2.02); win(1.6, 1.7, 2.02) }) } }); box(4.4, .05, 14, road, 0, 0, 17); box(14, .1, 10, C('#c9a94e'), 24, .02, -4); box(12, .1, 14, C('#b9a349'), -24, .02, -6); people([1, 16], [-.8, 19]);
}
function lavaSchool() {
  schoolOf({ wall: H.lava, roof: H.gold, pil: 16, post: () => { box(.6, 2.4, .6, H.lava) }, floor: M('stone', '#6a625c'), yard: '#a8957a', roofKind: 'flat', h: 2.6, rooms: () => { altar(H.lava); jambs(H.lava); for (const s of [-1, 1]) on(s * 5.4, 0, -13.4, s * -.35, () => { H.flatHut(8, 5, 2.4); win(0, 1.5, -2.52); door(2, -2.52, 0, 0, 1.8) }) } }); box(4.4, .05, 14, road, 0, 0, 17); people([1, 16], [-.8, 19]); for (let i = 0; i < 9; i++) mound(.8 + rnd(), .6, .8, H.lava, -22 + rnd() * 44, -20 - rnd() * 6);
}
function logSchool() { // the logs are short, so the ring has twelve straight sides
  schoolOf({ wall: H.log, roof: H.turf, n: 12, post: () => cyl(.24, .26, 2.4, H.logEnd, 0, 0, 0, 8), floor: H.smoke, yard: '#9b8d62', rooms: () => { altar(H.rock); for (let i = 0; i < 12; i++) { const a = (i + .5) * I / 6; rod([Math.sin(a) * 10.65, 0, Math.cos(a) * 10.65], [Math.sin(a) * 10.65, 3.3, Math.cos(a) * 10.65], .26, H.logEnd) } on(0, 0, -13.6, 0, () => { on(0, 0, 0, P, () => H.logHall(5.4, 12, 2.8, 2.4, [-3, 3])); for (const x of [-4, 4]) win(x, 1.6, -2.72) }) } }); box(4.4, .05, 14, road, 0, 0, 17); people([1, 16], [-.8, 19]); H.stack(9, 12, H.log);
  for (let i = 0; i < 9; i++) { const x = -26 + i * 6.6 + rnd() * 3, z = -22 - rnd() * 6; rod([x, 0, z], [x + rnd(), 3, z], .22, H.logEnd); ball(1.7 + rnd() * .6, C(i % 2 ? '#56683a' : '#64753f'), x + .5, 3.8, z) }
}

// key, name, then for each version: name, size, why, function, distance, azimuth, and what is special in the view
const L = (k, n, ...v) => ({ k, n, v: v.map(([n, size, why, f, dist, az = .62, o = {}]) => ({ n, size, why, dist, az, ...o, make: () => { reseed(11); return build(f) } })) }), hill = { bare: true, y: 38, back: 1.75, west: true };
const all = [
  L('stronghold', 'Main stronghold', ['On one slope', 'Tower 90 m above the road', 'The road is narrow here, and a gate closes it at both ends. The houses stand in three rows on the mountain, and the rock protects their back.', B.stronghold, 235, -.9, hill],
    ['On both slopes', 'Pass 52 m long between the gates', 'The road goes over a pass, and both slopes have room for houses. The hall and the council are on one side, the beds and the armory on the other.', bothSides, 235, -1.15, { ...hill, y: 24, back: 2.3 }],
    ['On a spur', 'Tower 75 m above the road', 'The road must go around the foot of the mountain. The houses stand above the bend, so the guards see both ends of the road.', onSpur, 245, -.75, { ...hill, y: 26, back: 1.5 }],
    ['On the plain', '104 × 80 m, tower 50 m', 'Only Soffisal. No mountain helps, so a wall goes around all houses. The tower stands in the middle, beside the road.', onPlain, 215, -.62, { back: 1.9 }]),
  L('castle', 'Castle of a lord', ['Castle of a count', '62 × 52 m, tower 19 m', 'The grain store is the largest building. The home of the lord leans on it.', B.castle, 92],
    ['Castle of a duke', '84 × 56 m, tower 23 m', 'A duke gets grain from more villages. So there are two stores, and a wall between them and the home.', dukeCastle, 118],
    ['On the crater rim', '48 × 38 m, on a rock 9 m high', 'The upper towns of the coast have little firm ground. The wall follows the rock, and the stone is that of the rim.', rimCastle, 100],
    ['One house', '38 × 38 m, 24 m high', 'A lord with few villages has one house. The grain lies below, and the family lives above it.', towerCastle, 78]),
  L('hall', 'Hall of an order', ['With four pillars', '14 × 30 m, front 18 m high', 'Only the front is of grey stone, and it is higher than the house. The knights sleep in the low wing.', B.hall, 60, .5],
    ['With one arch', '14 × 30 m, front 19 m high', 'The arch makes the door look small, and the people in front of it too.', archHall, 62, -.5],
    ['Divided in two', '17 × 34 m, front 22 m high', 'Only Foscar. The hall of Lirovast. Its middle door is closed, and a wall gives one half to Ambrast and one to Tessalorn.', dividedHall, 70, .45],
    ['From better times', '14 × 30 m, front 16 m high', 'The order is poor today. One pillar is broken, and one wing has no roof.', oldHall, 66, -.5]),
  L('inn', 'Inn on a road', ...[['Tranelle', B.inn, '18 × 7 m', 48, 1.02], ['Neresol', lavaInn, '18 × 7 m, one floor', 48, .5], ['Varagne', earthInn, '20 × 4.4 m', 52, .6], ['Medrenne', logInn, '20 × 7 m', 52, .6]].flatMap(([land, f, size, d, az]) => [
    ['back', 'behind', 'The owner lives behind the warm end of the house. The yard is quiet, and the carts are safe there.'], ['mid', 'in the middle', 'The owner lives behind the middle of the house. So the carts have one yard, and the garden and the well have the other one.'],
    ['end', 'in one line', 'There is little ground between the road and a slope or a river. So the owner lives at the end of the house, and all is one long line.'], ['front', 'toward the road', 'The owner lives in front of the house and sees each traveler who comes. The road is far enough from the house for this.']]
    .map(([pos, n, why]) => [land + ', ' + n, size + ', owner about 8 × 5 m', why, () => f(pos), pos == 'end' || pos == 'front' ? d + 8 : d, pos == 'back' || pos == 'mid' ? az + 1.5 : az, { back: pos == 'back' || pos == 'mid' ? -1.5 : Math.PI }])),
    ...[['end', 'at the end', 'The owner lives at the end of the house, near the fireplace.'], ['back', 'behind', 'The owner lives in the corner behind, out of the wind and away from the ladder.'], ['front', 'toward the ladder', 'The owner sees each traveler who comes up the ladder.'], ['apart', 'on its own stilts', 'The family grew, and the old stilts carry no more weight. So the owner built a small floor beside it, with a bridge of planks.']]
      .map(([pos, n, why]) => ['Mere, ' + n, 'Floor 28 × 19 m', why, () => stiltInn(pos), pos == 'apart' ? 74 : 66, .5, { y: 8 }])),
  L('street', 'Gate of a street', ['Two equal towers', 'Towers 5 × 5 m, 7 m high', 'Only in Valmor. A small bridge joins the two towers. Next to them are a short wall and wet ground.', B.street, 46, .22],
    ['A high and a low tower', 'Towers 10 m and 6 m high', 'One guard looks far over the wet ground, and one tower is enough for this.', unequalGate, 48, .22],
    ['Two houses', 'Houses 7 × 7 m', 'The last two houses of the street carry the bridge. People live in them, and the guards have one room.', houseGate, 48, .22],
    ['Round towers', 'Towers 5 m wide, 7 m high', 'The bridge is of wood and has a roof, because it rains often.', roundGate, 46, .22]),
  L('kiln', 'Brick kiln', ['One oven', 'Oven 6 m wide, 5 m high', 'The bricks dry under the long roof before they burn.', B.kiln, 46],
    ['Two ovens', 'Ovens 6 m and 5 m wide', 'One oven burns while the other one cools.', twoOvens, 52],
    ['In the slope', '7 × 7 m, 5 m high', 'The slope helps: people fill the oven from above and take the bricks out below.', bankKiln, 54],
    ['Long oven', '17 × 6 m, chimney 9 m', 'For a town that builds much. The fire moves from one hole to the next.', longKiln, 62]),
  L('school', 'School of the priests', ['Tranelle', 'Yard 15 m wide', 'A ring-shaped cloister around a round yard. The dances wore a ring into the ground.', B.school, 40],
    ['On the stilts of the Mere', 'Yard 15 m wide, 12 m above the mud', 'The yard is a floor of planks. Everything is light, and the stones of the altar are few.', stiltSchool, 74, .5, { y: 9 }],
    ['Farm valleys of Varagne', 'Yard 15 m wide', 'Pressed earth with thick pillars, and a roof of straw.', earthSchool, 46],
    ['Villages of Neresol', 'Yard 15 m wide', 'Low walls of lava stone, and a flat roof that people can take away.', lavaSchool, 46],
    ['Medrenne', 'Yard 15 m wide', 'The logs are short and straight. So the ring has twelve sides, and its roof is of grass.', logSchool, 48]),
  ...[...water, ...west, ...north, ...trade, ...east].map(([k, n, v]) => ({ k, n, v: v.map(o => ({ ...o, make: () => { reseed(11); const G = build(o.f); for (const w of ['high', 'low']) if (o[w]) { reseed(5); const g = build(o[w]); g.name = w; G.add(g) } return G } })) })),
];
// the test page shows only what Nico has not agreed to yet. `all` keeps every model
const open = { oven: [0, 1, 2, 3], council: [0, 1, 2, 3], post: [0, 1], tank: [0, 1, 2, 3] };
export const list = all.filter(t => open[t.k]).map(t => ({ ...t, v: open[t.k].map(i => t.v[i]) }));
