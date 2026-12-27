// The first model of the stronghold, castle, hall, inn, street gate, kiln and school.
import { P, M, C, build, on, box, quad, tri, gable, hip, shed, cyl, tube, ring, ball, mound, rod, vault, disc, arch, soup, door, win, person, rnd, reseed } from './kit.js';
const grey = M('stone', '#8b8e90'), cut = M('block', '#a3a5a3'), greyD = M('stone', '#74787b'), slab = M('slab', '#62686d'), brick = M('brick', '#a65f43'), brick2 = M('brick', '#95553d'), reed = M('thatch', '#b09a62'), reed2 = M('thatch', '#9d8752'),
  sand = C('#d3bd8b'), road = C('#b39d76'), wood = M('plank', '#77593a'), beam = C('#5b4630'), dark = C('#1f1a17'), rock = M('stone', '#7b736c'), clay = C('#8f6a4c'), wet = C('#5f7f7c'), shut = M('block', '#b9b8b0');
// opening with a round top. (x, y, z) = middle of its foot
const gate = (x, y, z, ry, w, h, c = dark, t = .2) => on(x, y, z, ry, () => { box(w, h - w / 2, .16, c); disc(w / 2, c, 0, h - w / 2, .085); disc(w / 2, c, 0, h - w / 2, -.085) });
const slit = (x, y, z, ry, w = .5, h = 1.8, c = '#1f1a17') => box(w, h, .14, typeof c == 'string' ? C(c) : c, x, y, z, ry);
// top of a wall along x
const teeth = (L, y, m, x = 0, z = 0, ry = 0, w = 1.2, h = 1) => on(x, y, z, ry, () => { const n = Math.round(L / (w * 2)); for (let i = 0; i < n; i++) box(w, h, .6, m, -L / 2 + (i + .5) * L / n) });
const cart = (x, z, ry = 0, y = 0, full = true) => on(x, y, z, ry, () => { box(1.3, .12, 2.4, wood, 0, .7); for (const s of [-1, 1]) { box(.08, .5, 2.4, wood, s * .65, .75); on(s * .78, .6, 0, P, () => tubeWheel()); rod([s * .5, .75, 1.2], [s * .45, .95, 2.7], .05, beam) } if (full) for (const k of [-.6, .3]) mound2(0, .8, k) });
const tubeWheel = () => { disc(.6, beam, 0, 0, .03); disc(.6, beam, 0, 0, -.03) };
const mound2 = (x, y, z) => on(x, y, z, 0, () => mound(.55, .8, .5, M('mat', '#c4ad7c'), 0, 0));
const well = (x, z) => { tube(1, 1.05, .9, grey, x, 0, z, 18); disc(.95, C('#26383a'), x, .75, z); ring(0, .95, C('#26383a'), .7, x, z); for (const s of [-1, 1]) box(.16, 2.2, .16, beam, x + s, 0, z); box(2.3, .16, .16, beam, x, 2.2, z) };
const chimney = (x, z, h, m = brick2, w = 1.1) => { box(w, h, w, m, x, 0, z); box(w + .25, .25, w + .25, m, x, h, z); box(w * .5, .1, w * .5, dark, x, h + .25, z) };
const banner = (x, y, z, ry, w, h, c, c2) => on(x, y, z, ry, () => { box(w, h, .06, C(c), 0, -h); tri([[-w / 2, -h, 0], [w / 2, -h, 0], [0, -h - w * .5, 0]], C(c)); box(w + .3, .12, .12, beam, 0, 0); if (c2) tri([[-w * .32, -h * .72, .05], [0, -h * .72, .05], [0, -h * .2, .05]], C(c2)) });
const house = (x, z, w, d, ry, h, floors = 1, wall = brick, roof = reed) => on(x, 0, z, ry, () => { box(w, h * floors, d, wall); gable(w, d, w * .42, roof, wall, 0, h * floors, 0, .4); door(0, d / 2 + .02); for (let f = 0; f < floors; f++) for (const s of [-1, 1]) win(s * w * .3, f * h + 1.6, d / 2 + .02) });

function castle() {
  const W = 30, D = 25, H = 6;
  for (const [x, z, L, ry] of [[0, -D, 62, 0], [-W, 0, 50, P], [W, 0, 50, P], [-18, D, 24, 0], [18, D, 24, 0]]) { on(x, 0, z, ry, () => { box(L, H, 2, grey); box(L, .25, 2.5, cut, 0, H) }); on(x, 0, z, ry, () => teeth(L, H + .2, grey, 0, (x < 0 && ry || z < 0) ? -.8 * (ry ? 1 : 1) : .8)) }
  // gate house
  for (const s of [-1, 1]) box(4.6, 9, 5, grey, s * 4.6, 0, D); box(5, 4.4, 5, grey, 0, 4.6, D); hip(14.4, 5.4, 2.6, slab, 0, 9, D); gate(0, 0, D + 2.45, 0, 4, 4.4); gate(0, 0, D - 2.45, 0, 4, 4.4); for (const s of [-1, 1]) slit(s * 4.6, 5.6, D + 2.5, 0);
  // the grain store: the largest building, thick walls, small openings high up, a stair to a high door
  box(28, 12, 13, grey, -9, 0, -12); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(1.3, 9.5, 1.6, cut, -21.6 + i * 5.05, 0, -12 + s * 7); hip(28, 13, 6, slab, -9, 12, -12, .7);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) slit(-19 + i * 5.05, 9.6, -12 + s * 6.52, 0, .9, .6); door(1.5, -5.48, 0, 4, 2.4, 1.6);
  for (let i = 0; i < 10; i++) box(.5, .4 * (i + 1), 1.8, cut, 7 - i * .5, 0, -4.5); box(2.6, 4, 1.8, cut, 1.3, 0, -4.5);
  // the home of the lord leans on it
  box(13, 8, 9.6, brick, 11.4, 0, -13.7);
  on(11.4, 0, -13.7, P, () => gable(9.6, 13, 4.2, reed, brick, 0, 8, 0, .5)); door(12, -8.86, 0, 0, 2.4, 1.4); for (const f of [2, 5.8]) for (const x of [7.4, 9.6, 14.4, 16.6]) win(x, f, -8.86, 0, .9, 1.2); chimney(15, -16, 13.6);
  // one plain watch tower
  box(6, 19, 6, grey, 23, 0, -18); box(6.8, .4, 6.8, cut, 23, 19, -18); for (const s of [-1, 1]) { teeth(6.4, 19.4, grey, 23, -18 + s * 3); teeth(6.4, 19.4, grey, 23 + s * 3, -18, P) } for (const y of [6, 11, 15.5]) slit(23, y, -14.96, 0);
  // the nobles
  house(-25.4, 6, 6.5, 9, P, 2.8, 2); house(-25.4, 16.5, 6, 8.5, P, 2.8, 1, brick2, reed2); house(25.2, 1, 6.5, 9, -P, 2.8, 2, brick2); house(25.2, 12, 6, 9.5, -P, 2.8, 2, brick, reed2);
  well(4, 6); cart(-4, 12, .3); cart(-7, 3, 1.2); box(5, .06, 52, road, 0, 0, 24); for (const [x, z] of [[1, 20], [-2, 9], [6, 8], [9, -4], [0, 32]]) person(x, z, '#5a4670');
}

// ---- the stronghold: a narrow place on a mountain road. The road runs along x, the crevices are in the west (-x), the mountain is in the north (-z)
const eye = (i, n) => (i * 7 + n) % 5 < 2 ? shut : '#1f1a17'; // about half of the windows are closed
const fire = (x, y, z) => { tube(1, .6, .8, C('#3a3330'), x, y, z, 12); for (let i = 0; i < 3; i++) ball(.6 - i * .15, C(['#d8622a', '#ef8a35', '#ffc25a'][i]), x, y + .9 + i * .5, z) };
const PADS = [[7, 48, -36, -20, 8], [7, 48, -49, -36, 8], [2, 48, -66, -49.5, 24], [1, 11, -89, -79, 64]]; // flat places cut into the mountain: x, x, z, z, height
function flank(x, z) {
  const w = x < -8 ? (-8 - x) * .35 : x > 56 ? (x - 56) * .5 : 0, n = -14 - w - z, s = z - 18 - w, slope = x < -8 ? (x + 8) * .1 : 0;
  const wild = Math.sin(x * .11 + z * .07) * 2.4 + Math.sin(x * .23 - z * .19 + 1.3) * 1.5 + Math.sin(x * .05 + 2) * 3 + Math.sin(x * .6 + z * .5) * .5;
  let y = 0;
  if (n > 0) y = (n < 50 ? .72 * n : n < 64 ? 36 + (n - 50) * 1.95 : 63.3 + (n - 64) * .3) + wild * Math.min(1, n / 14);
  if (s > 0) y = (s < 20 ? 1.8 * s : 36 + (s - 20) * .35) + wild * Math.min(1, s / 10);
  y += slope * Math.max(0, 1 - Math.max(n, s, 0) / 60);
  let best = 9, h = 0; for (const [a, b, c, d, q] of PADS) { const e = Math.hypot(Math.max(a - x, x - b, 0), Math.max(c - z, z - d, 0)); if (e < best) { best = e; h = q } }
  const t = Math.min(1, best / 4); return h + (y - h) * t;
}
let land = flank, way = () => 0;
const ground = (f, w = () => 0) => { land = f; way = w };
function mountain(X0 = -86, X1 = 118, Z0 = -120, Z1 = 38, brook = 14.4) {
  const S = 2, stone = [], stone2 = [], grass = [], turf = [], at = (x, z) => [x, land(x, z), z];
  for (let x = X0; x < X1; x += S) for (let z = Z0; z < Z1; z += S) {
    const a = at(x, z), b = at(x, z + S), c = at(x + S, z + S), d = at(x + S, z);
    for (const t of [[a, b, c], [a, c, d]]) { const y = t.map(q => q[1]), hi = Math.max(...y) - Math.min(...y); (hi < .5 ? grass : hi < 1.5 + rnd() * .3 ? turf : Math.floor((a[1] + x * .1) / 5) % 2 ? stone : stone2).push(...t.flat()) }
  }
  const side = (p, q) => stone.push(...p, p[0], -14, p[2], ...q, ...q, p[0], -14, p[2], q[0], -14, q[2]);
  for (let x = X0; x < X1; x += S) { side(at(x, Z0), at(x + S, Z0)); side(at(x, Z1), at(x + S, Z1)) } for (let z = Z0; z < Z1; z += S) { side(at(X0, z), at(X0, z + S)); side(at(X1, z), at(X1, z + S)) }
  soup(stone, rock); soup(stone2, M('stone', '#6d665f')); soup(grass, C('#8d9275')); soup(turf, C('#83826a'));
  const strip = (z, w, m, up) => { const v = []; for (let x = X0; x < X1; x += S) { const p = q => [q, land(q, way(q)) + up, way(q) + z + Math.sin(q * .05) * (Math.abs(q - 20) > 40 ? 1.5 : 0)], a = p(x), b = p(x + S), n = Math.atan2(b[2] - a[2], S), e = [Math.sin(n) * w, Math.cos(n) * w], k = (o, g) => [o[0] - g * e[0], o[1], o[2] + g * e[1]]; v.push(...k(a, -1), ...k(a, 1), ...k(b, 1), ...k(a, -1), ...k(b, 1), ...k(b, -1)) } soup(v, m) };
  strip(0, 2.6, road, .12); if (brook) strip(brook, 1.7, wet, .1);
}
// a wall that climbs the mountain along x = const
const climb = (x, z0, z1, h) => { for (let z = z0; z > z1; z -= 5) { const y = Math.max(land(x, z), land(x, z - 5)), b = Math.min(land(x - 2, z), land(x + 2, z - 5), y) - 4; box(2.4, y + h - b, 5.05, grey, x, b, z - 2.5); box(2.9, .3, 5.05, cut, x, y + h, z - 2.5) } };
const rows = (x0, n, step, ys, z, seed) => { for (let i = 0; i < n; i++) ys.forEach((y, f) => slit(x0 + i * step, y, z, 0, .9, 1.4, eye(i, f * 2 + seed))) };
const steps = (x, y, z, n, dx, dz, rise, w) => { for (let i = 0; i < n; i++) box(dx ? Math.abs(dx) + .05 : w, 1.2 + i * 0, dz ? Math.abs(dz) + .05 : w, cut, x + dx * i, y + rise * (i + 1) - 1.2, z + dz * i) };
function valley(x, m, h, brook = true) { // m: the outer side, h: height of the gate house
  box(3.6, 13, 42, grey, x, -2, 2.5); box(4.2, .35, 42, cut, x, 11, 2.5); for (const s of [-1, 1]) box(.5, 1.2, 42, grey, x + s * 1.75, 11.3, 2.5);
  for (const s of [-1, 1]) box(12, h + 1, 5.4, grey, x, -1, s * 5.5); box(12, h - 7, 6, grey, x, 7, 0); box(12.8, .4, 17.2, cut, x, h, 0); on(x, 0, 0, P, () => hip(16.4, 12, 4.4, slab, 0, h + .4, 0, .7));
  for (const s of [-1, 1]) { gate(x + s * 5.95, 0, 0, P, 5.4, 7); for (const q of [-5.6, 5.6]) for (const y of [4, 9, 13]) if (y < h - 2) slit(x + s * 6.04, y, q, P, .7, 1.7); slit(x + s * 6.04, h - 3.4, 0, P, 1.4, 2) }
  for (let i = 0; i < 5; i++) box(.24, 3.6, .24, beam, x + m * 6.3, 3.3, -2 + i); for (const y of [4, 5.2, 6.3]) box(.24, .22, 5, beam, x + m * 6.35, y, 0); for (const s of [-1, 1]) on(x - m * 6.1, 0, s * 2.7, m < 0 ? s * -.25 : Math.PI + s * .25, () => box(2.8, 5, .25, wood, 1.4));
  if (brook) for (const s of [-1, 1]) { gate(x + s * 1.86, -.6, 14.4, P, 3.6, 3.2); for (let i = 0; i < 4; i++) box(.12, 2.8, .12, beam, x + s * 2, 0, 13.2 + i * .8) }
}
function guardHouse() { box(11, 9, 6.4, grey); gable(11, 6.4, 4, slab, grey, 0, 9, 0, .4); rows(-3.6, 4, 2.4, [4.4, 7.4], 3.24, 1); door(0, 3.24, 0, 0, 2.4, 1.5); for (const x of [-3.6, 3.6]) slit(x, 1.4, 3.24, 0, .9, 1.2) }
function stable() { box(8, 6.4, 6, greyD); gable(8, 6, 3.2, slab, greyD, 0, 6.4, 0, .4); rows(-2.4, 3, 2.4, [4.6], 3.04, 2); gate(0, 0, 3.02, 0, 2.6, 3) }
function bedHouse() { box(27, 14.5, 12, grey); on(0, 0, 0, P, () => gable(12, 27, 5.6, slab, grey, 0, 14.5, 0, .5)); for (let i = 0; i < 8; i++) if (i != 3) slit(-11.2 + i * 3.2, 1.9, 6.04, 0, 1.3, 2.2); gate(-1.6, 0, 6.02, 0, 2.4, 3.2); rows(-11.8, 10, 2.62, [6, 9.2, 12.2], 6.04, 0); for (const y of [6, 9.2, 12.2]) for (const q of [-3, 1]) slit(-13.54, y, q, P, .9, 1.4, eye(y | 0, q + 3)); box(27.4, .3, .5, cut, 0, 4.3, 6); chimney(-9, -3.4, 21.6, greyD, 1.8); chimney(8.6, -3.4, 21.6, greyD, 1.8) }
function armory() { box(12, 10, 11.6, greyD); gable(12, 11.6, 5.4, slab, greyD, 0, 10, 0, .5); gate(0, 0, 5.82, 0, 3, 3.8); rows(-4, 4, 2.67, [6.2], 5.84, 1); slit(0, 11, 5.84, 0, .9, 1.8); chimney(4, -3, 17, greyD, 1.6) }
function ceremonial() { box(14, 12, 30, grey); gable(14, 30, 8.5, slab, grey, 0, 12, 0, .6); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { box(1.5, 10, 1.5, cut, s * 7.3, 0, -13 + i * 5.2); if (i < 5) slit(s * 7.04, 7, -10.4 + i * 5.2, P, 1, 4.4) } for (const e of [-1, 1]) { for (const q of [-3, 0, 3]) slit(q, q ? 11 : 13, e * 15.04, 0, .8, 4.2); gate(0, 0, e * 15.05, 0, 3, 4.6) } }
function councilHouse() { box(9.6, 9.6, 12, grey); gable(9.6, 12, 4.6, slab, grey, 0, 9.6, 0, .5); rows(-3, 3, 3, [4.8, 8], 6.04, 1); gate(0, 0, 6.02, 0, 2, 2.8); chimney(3, -4, 15.6, greyD, 1.4) }
function highTower(h = 24) { box(9.6, 14, 9.6, greyD, 0, -14); box(8.6, h, 8.6, grey); box(10, .6, 10, cut, 0, h); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) box(1, 3.4, 1, cut, a * 4, h + .6, b * 4); hip(8.6, 8.6, 5, slab, 0, h + 4, 0, 1); for (let y = 5; y < h - 4; y += 6) { slit(0, y, 4.34, 0, .8, 1.8); slit(-4.34, y, 0, P, .8, 1.8); slit(4.34, y, 0, P, .8, 1.8) } fire(0, h + .6, 0) }
function stronghold() {
  ground(flank); mountain();
  // a wall and a gate at both ends of the narrow part. A heavy grid hangs above the road on the outer side
  valley(0, -1, 16); valley(51, 1, 13);
  climb(0, -17, -61, 7); climb(51, -13, -58, 6);
  // first terrace: the guards lean on its wall, the training ground is above
  box(44, 12.4, 1.8, greyD, 28.5, -3, -19.6); box(44, .3, 2.2, cut, 28.5, 9.4, -19.6);
  on(14, 0, -15.6, 0, guardHouse);
  on(24.5, 0, -15.8, 0, stable);
  steps(32, 0, -17.4, 17, .85, 0, .49, 2.4); box(15, 5, 2.2, greyD, 41, -1, -17.4);
  box(37, .1, 13, sand, 27.5, 8.05, -28); for (let i = 0; i < 12; i++) person(12 + (i % 6) * 5.4 + rnd(), -31 + Math.floor(i / 6) * 5 + rnd(), i % 3 ? '#8d9499' : '#7a2413', 8.1, null, 1.8); for (let i = 0; i < 6; i++) { rod([42, 8, -33 + i * 2], [42, 9.9, -33 + i * 2], .14, beam) }
  // second row: the place to eat with three floors of beds above, and the armory
  on(21.5, 8, -42.6, 0, bedHouse);
  on(41.5, 8, -42.8, 0, armory);
  steps(4.6, 8, -36.6, 33, 0, -.42, .49, 3.2); box(3.2, 12, 6, greyD, 4.6, 8, -48);
  // third row: the ceremonial hall, and the house of the council with the books
  box(46, 18, 1.8, greyD, 25, 7.4, -49.4); box(46, .3, 2.2, cut, 25, 25.4, -49.4);
  on(21, 24, -58, P, ceremonial);
  on(42.6, 24, -57, 0, councilHouse);
  gate(36.6, 24, -65.4, 0, 2.4, 3.4); box(4.4, 5, 2, greyD, 36.6, 24, -66.6);
  // the high tower on the cliff. A stair in the rock leads to it
  on(6, 64, -84, 0, () => highTower());
  // the town behind the gate, on the safe side, and the road
  for (let i = 0; i < 8; i++) { house(68 + i * 5.05, -8.6, 5, 8, 0, 2.8, 2, i % 3 ? greyD : grey, slab); if (i != 3) house(68 + i * 5.05, 8.4, 5, 7.4, Math.PI, 2.8, 2, i % 3 ? grey : greyD, slab) } for (let i = 0; i < 6; i++) house(73 + i * 5.05, -20, 5, 7.6, 0, 2.8, 2, i % 2 ? greyD : grey, slab);
  for (const [x, a] of [[-14, -P], [-21, -P], [-29, -P], [13, P], [30, P]]) { cart(x, x < 0 ? -.4 : .6, a, land(x, 0) + .1); person(x + (a < 0 ? -2.8 : 2.8), x < 0 ? -.4 : .6, '#7d6a3a', land(x, 0) + .1) } for (const [x, z] of [[-8.6, 3], [-8.6, -3], [9, -4.6], [59.4, 3], [59.4, -3], [42, 4]]) person(x, z, '#7a2413', 0, null, 1.8); box(1.8, .9, .9, wood, 10, 0, -6);
}

function hall() {
  // front of grey stone, higher and wider than the house behind it
  const z0 = 15, H = 17.5; box(14, 9, 30, brick); gable(14, 30, 6, reed, brick, 0, 9, 0, .5);
  box(19, H, 1.8, cut, 0, 0, z0 + .5); box(20.4, .9, 3, grey, 0, H, z0 + .7); box(19.6, .5, 2.4, cut, 0, H - .5, z0 + .6); box(19, 1.6, 2.6, greyD, 0, 0, z0 + .6);
  for (const x of [-8.7, -5.4, 5.4, 8.7]) { tube(.75, .9, H - 1.6, grey, x, 1.6, z0 + 2, 14); box(2, .6, 1.8, cut, x, H - 1.1, z0 + 2) }
  gate(0, 1.2, z0 + 1.46, 0, 3.8, 6.6, wood); arch(2.1, .3, grey, 0, 5.9, z0 + 1.5); for (const s of [-1, 1]) box(.6, 4.7, .5, grey, s * 2.1, 1.2, z0 + 1.6);
  // the sign of the order, larger than the door: the left half of a star
  on(1.6, 12.4, z0 + 1.45, 0, () => { box(.3, 7, .2, grey, .15, -3.5); for (const [a, b, c] of [[90, 120, 150], [150, 180, 210], [210, 240, 270]]) { const q = (t, l) => [Math.cos(t * Math.PI / 180) * l, Math.sin(t * Math.PI / 180) * l, .06]; for (const [m, e] of [[a, b], [c, b]]) tri([[0, 0, .06], q(m, 1.5), q(e, 3.6)], C('#d3a866')) } });
  for (const s of [-1, 1]) banner(s * 7.05, 14.6, z0 + 1.6, 0, 1.7, 8, '#a11d22', '#d3a866');
  for (let i = 0; i < 6; i++) box(13 - i * .9, .2, 5 - i * .75, cut, 0, i * .2, z0 + 1.2 + (5 - i * .75) / 2);
  for (const s of [-1, 1]) banner(s * 5.9, 10.4, z0 + 1.4, 0, 1.9, 5.4, '#a11d22', '#d3a866');
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { box(.8, 8, .9, brick2, s * 7.2, 0, -13 + i * 5); if (s < 0 || i > 3 || 1) slit(s * 7.02, 5.6, -10.6 + i * 4.6, P, 1, 2.4) }
  // the wing where the knights live
  box(5, 2.6, 20, brick2, 9.6, 0, -4.4); shed(7, 5, 12.5, 2.5, -14.6, 5.8, reed2); quad([[7, 2.6, 5.6], [12.1, 2.6, 5.6], [7, 4.9, 5.6], [7, 4.9, 5.6]], brick2); quad([[7, 2.6, -14.4], [12.1, 2.6, -14.4], [7, 4.9, -14.4], [7, 4.9, -14.4]], brick2); for (let i = 0; i < 5; i++) win(12.12, 1.5, -12.6 + i * 4, P); door(12.12, -2.6, P); chimney(9.2, -14.8, 6.6);
  box(9, .08, 18, sand, 17, 0, -4.6); for (let i = 0; i <= 9; i++) { rod([21.6, 0, -13.6 + i * 2], [21.6, 1.3, -13.6 + i * 2], .08, beam) } for (const y of [.6, 1.2]) rod([21.6, y, -13.6], [21.6, y, 4.4], .06, beam); for (const q of [-9, -5]) { rod([18.5, 0, q], [18.5, 1.9, q], .14, beam); on(18.5, 1.35, q, -P, () => { disc(.45, wood, 0, 0, .16); disc(.45, wood, 0, 0, .1) }) }
  person(16, -7, '#a11d22', 0, null, 1.8); person(16, -3.6, '#a11d22', 0, null, 1.8); person(-1.6, 24); person(.2, 25, '#4f5d3a'); person(2, 24.4, '#7d6a3a'); cart(6, 25, 1.3); box(60, .06, 9, road, 0, 0, 26);
}

// where the owner's place stands: x, z, turn, side of its door
const OWN = { back: [6.4, -7.4, 0, -1], mid: [1, -7.4, 0, -1], end: [12.9, -.4, -P, 1], front: [6.4, 7.4, Math.PI, 1] };
const own = (pos, f, dx = 0, dz = 0) => { const [x, z, ry, s] = OWN[pos]; on(x + dx, 0, z + dz, ry, () => f(s)) };
const roadside = (pos, x = -1.5) => { const z = pos == 'front' ? 18 : 13; box(70, .06, 5, road, 0, 0, z); box(3, .05, z - 5, road, x, 0, 3.5 + (z - 5) / 2); cart(8, z - .4, P); person(5, z - .4, '#7d6a3a') };
function inn(pos = 'back') {
  // long main room, beds above, owner's addition
  const H = 3.2; box(18, H, 7, brick); box(18.5, .3, 7.5, beam, 0, H); box(18.3, 2.3, 7.3, brick2, 0, H + .3); on(0, 0, 0, P, () => gable(7.3, 18.3, 3.8, reed, brick2, 0, H + 2.6, 0, .7, .4));
  door(-1.5, 3.54, 0, 0, 2.3, 1.7); for (const x of [-7, -4.6, 2.2, 4.6, 7]) win(x, 1.7, 3.54, 0, 1.2, 1.1, '#e0a34a'); for (const x of [-6, 0, 4, 6]) win(x, H + 1.6, 3.7, 0, .7, .8); for (const x of [-6, -2, 2, 6]) { win(x, 1.7, -3.54, 0, .9, .8); win(x, H + 1.6, -3.7, 0, .7, .7) }
  chimney(9.4, -.4, 11.6, brick2, 1.6);
  // stair outside, on the left end
  for (let i = 0; i < 12; i++) box(1.3, .12, .36, wood, -10, .28 * (i + 1), 3.2 - i * .36); for (const s of [-.6, .6]) rod([-10 + s, 0, 3.5], [-10 + s, 3.5, -1], .09, beam); box(1.8, .15, 1.8, wood, -10, H + .3, -1.9); for (const q of [-1.1, -2.7]) box(.16, H + .3, .16, beam, -10.7, 0, q); door(-9.18, -1.9, P, H + .4, 1.9); rod([-10.7, 1.1, 3.5], [-10.7, 4.5, -1], .06, beam); rod([-10.7, 4.5, -1], [-10.7, 4.5, -2.8], .06, beam);
  // the owner: a low wing along the back wall, so that the inn is an L around its yard
own(pos, e => { box(5.2, 2.5, 8, brick2); gable(5.2, 8.6, 1.9, reed2, brick2, 0, 2.5, .3, .45); door(e * 2.62, -.6, P); for (const q of [-2.6, 2]) win(e * 2.62, 1.5, q, P); for (const q of [-2.4, 1.4]) win(-e * 2.62, 1.5, q, P); win(0, 1.5, -4.02); chimney(1.2, -4.2, 5.6, brick2, .9) });
  // carts, well
  for (const x of [-9, -5.6, -2.2]) for (const q of [-12.5, -8.5]) box(.24, q < -10 ? 2.5 : 3.1, .24, beam, x, 0, q); on(0, 0, 0, P, () => shed(8, 3.1, 13, 2.35, -9.6, -1.6, reed2)); cart(-7.3, -10.4); cart(-3.9, -10.4, .05); well(pos == 'mid' ? 6 : -.6, -7);
  roadside(pos); person(-1, 5.6); person(.4, 6.2, '#4f5d3a'); person(pos == 'mid' ? 7.4 : 2.6, -9.4, '#8a7a66', 0, null); person(pos == 'mid' ? 4.8 : -1.9, -6, '#6b4a5a'); box(2.4, .12, .5, wood, -5, .45, 4.8); person(-5, 4.7, '#7a5236', .1);
  rod([-3.2, 3, 3.6], [-3.2, 3, 5.2], .07, beam); box(.08, .9, 1.1, wood, -3.2, 2, 4.6);
}

function street() {
  for (const s of [-1, 1]) { box(5, 7, 5, brick, s * 5.2); box(5.4, .3, 5.4, brick2, s * 5.2, 7); hip(5, 5, 3, reed, s * 5.2, 7.3, 0, .6); slit(s * 5.2, 4.4, 2.52, 0, .5, 1.5); slit(s * 5.2, 1.4, 2.52, 0, .5, 1.3); door(s * 5.2, -2.52);
    for (let i = 0; i < 4; i++) box(2.2, 3.6 - i * .8, 1, i % 2 ? brick2 : brick, s * (8.8 + i * 2.2)) }
  // a small bridge from tower to tower, for one guard
  box(5.6, .45, 1.7, brick2, 0, 4.9); for (const q of [-.85, .85]) { arch(2.7, .18, brick2, 0, 2.6, q); box(5.6, 1, .25, brick, 0, 5.3, q); box(5.6, .14, .4, cut, 0, 6.3, q) } for (const s of [-1, 1]) box(.1, 1.7, .9, dark, s * 2.68, 5.35, 0);
  for (const s of [-1, 1]) on(s * 2.65, 0, 2, s * -1.25, () => { box(2.6, 3.9, .16, wood, s * -1.25); for (const y of [1, 3.2]) box(2.6, .22, .22, beam, s * -1.25, y) });
  banner(0, 6.2, 1.1, 0, 1, 1.3, '#5b3a78'); person(.9, 0, '#5b3a78', 5.35, '#6c7276', 1.8);
  box(5.2, .3, 60, road, 0, -.12); for (const s of [-1, 1]) { box(34, .05, 60, wet, s * 26, 0); for (let i = 0; i < 260; i++) { const x = s * (10 + rnd() * 32), z = -29 + rnd() * 58; if (Math.abs(z) < 1.2 && Math.abs(x) < 17) continue; const h = 1 + rnd() * 1.3; rod([x, 0, z], [x + rnd() * .3, h, z + rnd() * .3], .06, C(i % 3 ? '#8f8a4c' : '#a99b5c')) } }
  cart(0, 9, Math.PI); person(1.7, 6.6, '#5b3a78', .18, '#6c7276', 1.8); person(-1.9, 4.4, '#5b3a78', .18, '#6c7276', 1.8); person(.3, 13, '#7d6a3a', .18); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) house(s * 6.6, -11 - i * 7.2, 5.6, 6.4, -s * P, 2.7, 2, i % 2 ? brick : brick2, reed);
}

function kiln() {
  tube(2, 3.1, 4.6, brick, 0, 0, 0, 30); tube(3.25, 3.35, .7, brick2, 0, 0, 0, 30); tube(2.12, 2.2, .35, brick2, 0, 4.5, 0, 30); ring(1.1, 2.12, brick2, 4.85); tube(1.1, 1.1, .7, brick2, 0, 4.7, 0, 20); ring(0, 1.1, dark, 4.9);
  on(0, 0, 0, .5, () => { box(1.9, 2.1, 1.6, brick2, 0, 0, 2.9); gate(0, 0, 3.72, 0, 1.2, 1.7, C('#ef7a2a')); gate(0, 0, 3.75, 0, .8, 1.1, C('#ffc25a')) }); on(0, 0, 0, 2.6, () => { box(1.7, 2.6, 1.2, brick2, 0, 0, 2.8); gate(0, 0, 3.42, 0, 1.1, 2.1, M('brick', '#b98a62')) });
  for (let i = 0; i < 7; i++) ball(.4 + i * .13, C('#d5d8d4'), .4 + i * .8, 6 + i * 1.25, -.3 * i);
  on(8.5, 0, -7, 0, () => { for (let i = 0; i < 8; i++) for (const s of [-1, 1]) box(.24, 2.1, .24, beam, -10 + i * 2.86 + (i ? 0 : 0) + 3, 0, s * 2.4); on(3, 0, 0, P, () => gable(4.8, 21, 1.7, reed, null, 0, 2.1, 0, .7, .3)); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const n = 4 + (i + r) % 3; for (let k = 0; k < n; k++) for (let q = 0; q < 4; q++) box(.34, .16, .16, i > 3 ? C('#a65f43') : clay, -5.6 + i * 3.1 + (k % 2) * .06 + (q % 2) * .5, k * .2, -1.5 + r * 1.5 + (q > 1) * .3) } });
  mound(2.2, 1.6, 1.8, C('#2c2725'), -5.4, 1.2); mound(1.4, 1, 1.3, C('#352f2c'), -6.8, 3); // charcoal
  ring(0, 5, clay, .04, -4, 12); ring(0, 3.6, C('#7a5840'), .06, -4, 12); ring(0, 2, wet, .08, -4.6, 12.4); for (const [x, z, c] of [[-2, 10.4, '#8a7a66'], [-6, 13.4, '#8a7a66'], [2.6, 4.6, '#7a5236'], [8, -3.2, '#7a5236'], [13, -3, '#6b4a5a']]) person(x, z, c, 0, '#c9b27a');
  for (let k = 0; k < 7; k++) for (let i = 0; i < 5; i++) for (let q = 0; q < 3; q++) box(.38, .18, .18, i % 2 ? brick : brick2, 4.4 + i * .42, k * .19, 7 + q * .22); cart(8, 7.4, 1.1, 0, false); on(8, .82, 7.4, 1.1, () => { for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) for (let q = 0; q < 3; q++) box(.36, .17, .38, i % 2 ? brick : brick2, -.4 + q * .4, k * .18, -.9 + i * .42) });
}

function school() {
  const R = 7.5, O = 10.6, h = 3.1, wall = M('plaster', '#cdb996'), A = .32;
  // the outer ring wall, open at the entrance in the south (+z)
  tube(O, O, h, brick, 0, 0, 0, 60, A, Math.PI * 2 - A * 2); tube(O - .4, O - .4, h, wall, 0, 0, 0, 60, A, Math.PI * 2 - A * 2);
  tube(O + .7, R - .5, 1.25, reed, 0, 2.6, 0, 60); tube(O + .7, R - .5, 1.25, beam, 0, 2.42, 0, 60); tube(O + .72, O + .72, .2, reed2, 0, 3.67, 0, 60); tube(R - .52, R - .52, .2, reed2, 0, 2.42, 0, 60);
  ring(R, O, M('brick', '#b98a62'), .16); tube(R, R, .16, cut, 0, 0, 0, 60); ring(R - .35, R, cut, .165);
  for (let i = 0; i < 18; i++) { const a = (i + .5) * Math.PI / 9; on(Math.sin(a) * (R + .15), .16, Math.cos(a) * (R + .15), a, () => { cyl(.17, .2, 2.4, M('plaster', '#d8c8a6'), 0, 0, 0, 10); box(.56, .18, .56, cut, 0, 2.3); box(.5, .2, .5, cut, 0, 0) }) }
  // the yard, worn by the dances
  ring(0, R, C('#c4ad7e'), .03); ring(3.9, 5.5, C('#a58c5f'), .05); ring(4.3, 5.1, C('#94794e'), .06);
  tube(1.3, 1.5, .35, cut, 0, 0, 0, 20, 0, Math.PI * 2, true); tube(.85, .95, .9, cut, 0, .35, 0, 20, 0, Math.PI * 2, true); ['#c23b2f', '#2f7fb0', '#4c9a55', '#d9a441', '#9ba3ab'].forEach((c, i) => { const a = i * Math.PI * .4; on(Math.sin(a) * .5, 1.25, Math.cos(a) * .5, a, () => tubeStone(c)) });
  // rooms of the priests and of the books, behind
  for (const [a, w] of [[Math.PI - .55, 5.4], [Math.PI, 6.4], [Math.PI + .55, 5.4]]) on(Math.sin(a) * 13, 0, Math.cos(a) * 13, a, () => { box(w, 2.9, 5, brick); on(0, 0, 0, P, () => gable(5, w, 2, reed2, brick, 0, 2.9, 0, .45)); win(0, 1.7, 2.52); });
  for (const s of [-1, 1]) box(1, 3.1, 1.6, brick2, s * (Math.sin(A) * O + .1), 0, Math.cos(A) * O);
  for (let i = 0; i < 11; i++) { const a = i * .52 + .3; person(Math.sin(a) * 4.7, Math.cos(a) * 4.7, ['#8a4b2c', '#4f5d3a', '#7d6a3a', '#6b4a5a'][i % 4], .06, null, 1.15) } person(-1.9, .6, '#e6dfcf', .05, null); for (let i = 0; i < 5; i++) { const a = 1.2 + i * .13; person(Math.sin(a) * 9, Math.cos(a) * 9, '#7a5236', 0, null, .95) } person(Math.sin(1.45) * 7.9, Math.cos(1.45) * 7.9, '#e6dfcf', .16, null); box(4.4, .05, 14, road, 0, 0, 17);
}
const tubeStone = c => { tube(.02, .15, .5, C(c), 0, 0, 0, 5) };

export { grey, cut, greyD, slab, brick, brick2, reed, reed2, sand, road, wood, beam, dark, rock, clay, wet, gate, slit, teeth, cart, well, chimney, banner, house, castle, stronghold, hall, inn, own, roadside, street, kiln, school, eye, fire, ground, mountain, climb, rows, steps, valley, guardHouse, stable, bedHouse, armory, ceremonial, councilHouse, highTower, tubeStone };
