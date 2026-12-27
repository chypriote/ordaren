// PROTOTYPE, never on main. Towns as miniatures: size by people, wall by defence, houses by land, banner by owner.
import * as T from 'three';
import { P, M, C, build, on, box, quad, tri, gable, hip, cyl, tube, ring, ball, mound, rod, disc, stilts, rnd, reseed } from './kit.js';
import * as B from './buildings.js';
import * as H from './houses.js';
import { olmari, box2, kingStanding, kingBroken, corazzi } from './towns.js';
const I = Math.PI, r = (a = 1, b = 0) => b + (a - b) * rnd(), { road, beam, dark, wet, brick, brick2, reed, slab, grey, greyD, cut } = B, { log, turf, smoke, earth, straw, logEnd, lava, plaster, tile, plank } = H;
const thornM = C('#7d7a5c'), bankM = M('earth', '#94805c'), stoneRoof = M('slab', '#7d7f80'), yellow = M('plank', '#c79a58'), stoneW = M('stone', '#a09b90');
// ---- lands: house, wall of stone or earth, ground
const LAND = {
  tranelle: { wall: grey, top: cut, f: () => { const up = rnd() < .35; box2(0, 0, 6.4, 8.6, 0, up ? 5.4 : 3, rnd() < .5 ? brick : brick2, reed, .55) } },
  varagne: { wall: M('earth', '#b98f55'), top: earth, f: () => box2(0, 0, 7, 8.6, 0, rnd() < .6 ? 5 : 3, earth, straw, .36) },
  neresol: { wall: lava, top: M('stone', '#5b5653'), f: () => { const h = [5, 5, 7.5][rnd() * 3 | 0]; box(7, h, 7, plaster); hip(7, 7, 2.4, tile, 0, h, 0, .5); for (let y = 1.6; y < h; y += 2.5) for (const x of [-1.8, 1.8]) box(1, 1.1, .14, C('#3b2a1c'), x, y - .5, 3.52) } },
  medrenne: { wall: log, top: logEnd, f: () => { box(6.6, 2.4, 12, log); gable(6.6, 12, 2.9, turf, log, 0, 2.4, 0, .7, .4); for (const z of [-3, 3]) box(1, .7, 1, smoke, 0, 5.2, z) } },
  wood: { wall: log, top: logEnd, f: () => box2(0, 0, 6.6, 8.8, 0, rnd() < .4 ? 5.2 : 3, yellow, rnd() < .5 ? reed : H.rush, .5) },
  stone: { wall: greyD, top: cut, f: () => box2(0, 0, 7, 8.6, 0, 3.4, stoneW, stoneRoof, .5) },
  mere: { f: () => { stilts(8, 9, 10, C('#5b4630')); box(8.6, .3, 9.6, H.deck, 0, 10); box(5.6, 2.2, 7, plank, 0, 10.3); gable(5.6, 7, 1.2, reed, plank, 0, 12.5, 0, .7) } },
};
export const SIZE = { small: [24, 7], town: [36, 17], city: [52, 40], great: [70, 78] }; // radius, houses
// ---- walls. gates: angles where a road goes through
const near = (a, g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g)));
function wall(kind, R, L, gates) {
  if (kind == 'fence') { const n = Math.round(R * 2.6); tube(R + 1.6, R + 3.4, 1.1, bankM, 0, 0, 0, 40); ring(R - 1.8, R + 1.6, bankM, 1.1); for (let i = 0; i < n; i++) { const a = i / n * I * 2; if (gates.some(g => near(a, g) < 3.4 / R)) continue; cyl(.13, .34, 3.4 + r(.6), beam, Math.cos(a) * R, 1, Math.sin(a) * R, 6) } for (const g of gates) for (const s of [-1, 1]) cyl(.5, .6, 6, beam, Math.cos(g + s * 3.6 / R) * R, 0, Math.sin(g + s * 3.6 / R) * R, 8); return }
  const n = kind == 'towers' ? 12 : 14, h = kind == 'towers' ? 7.5 : 5, open = gates.map(g => ((Math.floor(g / (I * 2 / n) - .5) % n) + n) % n);
  const pts = Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * I * 2, q = R * r(1.04, .97); return [Math.cos(a) * q, Math.sin(a) * q] });
  pts.forEach((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, ry = Math.atan2(-(q[1] - p[1]), q[0] - p[0]), a = Math.atan2(z, x);
    on(x, 0, z, ry, () => { box(l + 1, h, 2.2, L.wall); const m = Math.round(l / 2.6); for (let j = 0; j < m; j++) for (const s of [-.8, .8]) box(1.3, 1, .6, L.wall, -l / 2 + (j + .5) * l / m, h, s); if (open.includes(i)) { for (const s of [-1, 1]) box(4.4, h + 3.6, 4.8, L.wall, s * 4.4, 0); box(5, 3.4, 4.2, L.wall, 0, h - .2); hip(13.6, 5, 2.8, L.wall == lava ? tile : L.wall == grey ? slab : straw, 0, h + 3.6, 0, .6); for (const s of [-1, 1]) { box(4.4, h - .8, .2, dark, 0, 0, s * 2.5) } } });
    if (kind == 'towers') { cyl(3, 3.4, h + 4.5, L.wall, ...[p[0], 0, p[1]], 14); for (let j = 0; j < 8; j++) { const b = j / 8 * I * 2; box(1.1, 1, 1.1, L.wall, p[0] + Math.cos(b) * 2.6, h + 4.5, p[1] + Math.sin(b) * 2.6, -b) } } });
}
export const castle = (L, x, z, s = 1, ry = 0) => on(x, 0, z, ry, () => { const w = 15 * s, d = 12 * s; mound(w * 1.9, 3, d * 1.9, M('turf', '#7d8a55'), 0, 0); on(0, 2, 0, 0, () => { for (const [a, b, l, q] of [[0, -d, 2 * w, 0], [0, d, 2 * w, 0], [-w, 0, 2 * d, P], [w, 0, 2 * d, P]]) on(a, 0, b, q, () => { box(l, 6.5, 1.8, L.wall); const m = Math.round(l / 2.6); for (let j = 0; j < m; j++) box(1.3, 1, 1.8, L.wall, -l / 2 + (j + .5) * l / m, 6.5) }); box(w * 1.3, 11, d * .9, L.wall, -w * .2, 0, -d * .3); hip(w * 1.3, d * .9, 4.4, slab, -w * .2, 11, -d * .3, .7); box(5.4, 20, 5.4, L.wall, w * .72, 0, -d * .66); hip(5.4, 5.4, 4, slab, w * .72, 20, -d * .66, .8); for (const q of [-1, 1]) box(3.4, 9, 4, L.wall, q * 3.6, 0, d); box(4, 5, .3, dark, 0, 0, d + 1) }) });
// ---- a whole town. o: { land, size, def, gates, no: [[x, z, radius], ...] places for other things, f: the landmark, R }
function town(o) {
  const L = LAND[o.land], [R0, n] = SIZE[o.size], R = o.R ?? R0, gates = o.gates ?? [P, -P], no = o.no ?? [], put = [];
  if (o.def == 'castle' && !o.castle) o.castle = [0, -R * .42, R > 45 ? 1 : .72];
  for (const g of gates) on(Math.cos(g) * (R * .5 + 13), 0, Math.sin(g) * (R * .5 + 13), -g, () => box(R + 26, .08, 4.6, road)); if (o.land != 'mere') ring(0, R * 1.02, M('earth', o.soil ?? '#a89468'), .05);
  const free = (x, z) => Math.hypot(x, z) < R - (o.def == 'open' ? 0 : 7) && gates.every(g => { const t = x * Math.cos(g) + z * Math.sin(g), d = Math.abs(-x * Math.sin(g) + z * Math.cos(g)); return t < -4 || d > 6.6 }) && no.every(([a, b, q]) => Math.hypot(x - a, z - b) > q + 5) && (!o.castle || Math.hypot(x - o.castle[0], z - o.castle[1]) > 21 * o.castle[2] + 6) && put.every(([a, b]) => Math.hypot(x - a, z - b) > (o.land == 'medrenne' ? 13 : 10.2));
  for (let k = 0; k < 6000 && put.length < n; k++) { const a = r(I * 2), q = Math.sqrt(rnd()) * R, x = Math.cos(a) * q, z = Math.sin(a) * q; if (!free(x, z)) continue; put.push([x, z]); const g = gates.length ? gates.reduce((u, v) => near(a, v) < near(a, u) ? v : u) : Math.round(a / P) * P, side = -x * Math.sin(g) + z * Math.cos(g); on(x, 0, z, -g + (side > 0 ? I : 0) + r(.16, -.16), L.f) }
  if (o.def == 'fence') wall('fence', R, L, gates); if (o.def == 'wall') wall('wall', R, L, gates); if (o.def == 'castle') wall('towers', R, L, gates); if (o.castle) castle(L, ...o.castle); o.f?.();
}
// ---- the banner: a long cloth on a pole, planted in the town. It always turns to the viewer
const load = new T.TextureLoader();
export function banner(arms, color, x, z, h = 44, y0 = 0, k = 1) {
  const g = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(.45, .55, h, 8), C('#4a3624')), bar = new T.Mesh(new T.CylinderGeometry(.35, .35, 14, 8), C('#4a3624')), tip = new T.Mesh(new T.ConeGeometry(1, 3, 8), C('#c8a24a'));
  pole.position.y = h / 2; bar.rotation.z = P; bar.position.y = h - 1.4; tip.position.y = h + 1.5;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const q = c.getContext('2d'), tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  const cloth = () => { q.clearRect(0, 0, 256, 512); q.fillStyle = color; q.beginPath(); q.moveTo(0, 0); q.lineTo(256, 0); q.lineTo(256, 500); q.lineTo(128, 410); q.lineTo(0, 500); q.fill(); q.strokeStyle = 'rgba(0,0,0,.35)'; q.lineWidth = 12; q.stroke() }; cloth();
  const im = new Image; im.onload = () => { cloth(); q.drawImage(im, 26, 52, 204, 204 * im.height / im.width); tx.needsUpdate = true }; im.src = 'arms/' + arms + '.webp';
  const f = new T.Mesh(new T.PlaneGeometry(12.6, 25.2), new T.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .4, side: T.DoubleSide })); f.position.set(0, h - 14.2, .7); f.castShadow = pole.castShadow = true;
  g.add(pole, bar, tip, f); g.position.set(x, y0, z); if (k < 1) { bar.scale.set(1, k, 1); f.scale.set(k, k, 1); f.position.y = h - 14.2 * k; } g.userData.face = 1; return g;
}
const with_ = (f, flags) => { const G = build(f); for (const a of flags) G.add(banner(...a)); return G };
// ---- page 1: the size (left to right) and the defence (back to front), all in one land
function matrix(land) { const xs = [-190, -112, -4, 142], zs = [-240, -80, 80, 240]; reseed(17);
  ['small', 'town', 'city', 'great'].forEach((size, i) => ['open', 'fence', 'wall', 'castle'].forEach((def, j) => { if (def == 'castle' && size == 'small') return; on(xs[i] * 1.12, 0, zs[j], 0, () => town({ land, size, def, gates: [P, -P + .5] })) })) }
// ---- page 2: nine towns as they stand today
const boatHall = () => { box(46, 9, 15, grey); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) on(-19 + i * 7.6, 0, s * 7.55, 0, () => { box(4.6, 4, .2, dark); disc(2.3, dark, 0, 4, .11 * s, s > 0 ? 0 : I) }); on(0, 0, 0, P, () => gable(15, 46, 6.5, slab, grey, 0, 9, 0, .7)) };
const stores = () => { ring(0, 17, M('earth', '#b7a37c'), .1); for (let i = 0; i < 7; i++) { const a = i / 7 * I * 2 + .4; cyl(5, 5.3, 15, plaster, Math.cos(a) * 14, 0, Math.sin(a) * 14, 18); cyl(.2, 6, 5.5, tile, Math.cos(a) * 14, 15, Math.sin(a) * 14, 18) } };
const palace = () => { box(58, 15, 34, greyD); for (const [x, z, w, d, h] of [[-20, -6, 14, 18, 26], [2, -8, 22, 16, 21], [22, 4, 12, 22, 23]]) { box(w, h, d, greyD, x, 0, z); hip(w, d, 4, slab, x, h, z, .6) } for (let i = 0; i < 11; i++) box(2, 9, .3, i == 9 ? C('#ffc765') : dark, -25 + i * 5, 2.4, 17.1); box(22, .8, 7, cut, 0, 0, 20.5); box(18, 1.6, 4, cut, 0, 0, 19) };
const skinHall = () => { on(0, 0, -10, 0, () => { box(10, 3, 17, log); gable(10, 20, 4.4, turf, log, 0, 3, 1.4, .7, .4); for (const z of [-5, 2]) box(1.2, .8, 1.2, smoke, 0, 7.6, z) }); on(0, 0, 13, 0, () => { box(10, 3, 17, earth); gable(10, 20, 4.4, straw, earth, 0, 3, -1.4, .7, .4) }) };
const NINE = [
  ['solvano', '#1d4a73', -150, -165, { land: 'varagne', size: 'great', def: 'wall', gates: [-P, I], no: [[6, 62, 30]], f: () => on(6, 0, 78, 0, boatHall) }],
  ['zommar', '#d8a950', 0, -165, { land: 'neresol', size: 'great', def: 'wall', gates: [-P, -.4, I + .3], no: [[0, 14, 21]], f: () => on(0, 0, 14, 0, stores) }],
  ['foscar', '#d9b377', 182, -165, { land: 'tranelle', size: 'city', def: 'castle', gates: [0, I], castle: [16, -22, 1], no: [[-16, 0, 6]], f: () => { on(-88, 0, 0, 0, () => { box(30, 4.6, 8, cut); for (const s of [-1, 1]) box(30, 1, .8, grey, 0, 4.6, s * 3.7); for (const x of [-9, 0, 9]) box(5, 3.4, 8.3, dark, x) }) } }],
  ['vauquet', '#8c2f2b', -150, 0, { land: 'varagne', size: 'city', def: 'wall', gates: [P, -P], no: [[0, -20, 34]], f: () => on(0, 0, -20, 0, palace), R: 60 }],
  ['valmor', '#5f2f86', 0, 5, { land: 'tranelle', size: 'town', def: 'open', R: 46, gates: [0, 1, 2, 3, 4, 5].map(i => i * I / 3 + .3), castle: [-36, -26, .8, .5], f: () => { for (let i = 0; i < 6; i++) { const a = i * I / 3 + .3; on(Math.cos(a) * 50, 0, Math.sin(a) * 50, -a + P, () => { for (const s of [-1, 1]) { box(4, 7, 4, brick, s * 4.6); hip(4, 4, 2.6, reed, s * 4.6, 7, 0, .5) } box(6, .8, 2, beam, 0, 4.6) }) } } }],
  ['tagnova', '#3f6b3a', 150, 5, { land: 'wood', size: 'town', def: 'fence', gates: [P], no: [[-44, -14, 7], [-24, -9, 7], [-2, -14, 8], [20, -9, 7], [42, -14, 7]], R: 50, f: () => [-66, -44, -24, -2, 20, 42].forEach((x, i) => olmari(x, i % 2 ? -14 : -9, [40, 36, 39, 35, 38, 40][i], 21 + i * 7, [], .42)) }],
  ['fierpel', '#b893c4', -140, 135, { land: 'medrenne', size: 'town', def: 'open', gates: [0, I], no: [[0, 0, 20]], R: 44, f: skinHall }],
  [null, null, 0, 140, { land: 'mere', size: 'town', def: 'open', gates: [], R: 44, no: [[0, 0, 6]], f: () => { for (let i = 0; i < 3; i++) { const a = i * 2.1; rod([Math.cos(a) * 5, 0, Math.sin(a) * 5], [Math.cos(a) * .4, 40, Math.sin(a) * .4], .6, beam) } for (const y of [30, 34, 38]) for (const s of [-1, 1]) { rod([0, y, 0], [s * 4, y - .4, 0], .15, beam); ball(1, C('#ffc765'), s * 4, y - 1.4, 0) } } }],
  [null, null, 145, 125, { land: 'varagne', size: 'small', def: 'open', gates: [0, I], R: 34, no: [[-26, 0, 17]], soil: '#b3a072', f: () => { on(-28, 0, 14, -P, kingStanding); on(-28, 0, -14, -P, kingBroken) } }],
];
function nine() { reseed(41);
  quad([[-420, .3, -66], [-88, .3, -66], [-88, .3, -122], [-420, .3, -122]], wet); // the lake at Solvano
  for (const [k, c, x, z, o] of NINE) on(x, 0, z, 0, () => town(o));
  box(18, .1, 740, wet, 97, 0, -450); ring(0, 56, M('earth', '#8a7560'), .3, 0, 140);
  for (let i = 0; i < 26; i++) { const a = r(6.3); mound(r(26, 12), r(16, 7), r(22, 12), M('turf', '#8a9565'), Math.cos(a) * r(420, 290), Math.sin(a) * r(380, 290)) }
}
const flags = NINE.filter(n => n[0]).map(([k, c, x, z, o]) => k == 'foscar' ? [k, c, x + 16, z - 12, 52] : k == 'vauquet' ? [k, c, x, z + 4, 54] : k == 'tagnova' ? [k, c, x, z + 26, 50] : k == 'zommar' ? [k, c, x, z + 14, 58] : k == 'valmor' ? [k, c, x, z, 48] : k == 'fierpel' ? [k, c, x + 9, z + 2, 22, 0, .5] : [k, c, x, z, 54]);
const E = (k, n, size, why, make, dist, az, o) => ({ k, n, v: [{ n: 'Proposal', size, why, make, dist, az, ...o }] });
export const tiers = [
  E('nine', 'Nine towns as miniatures', 'Solvano, Zommar, Foscar. Vauquet, Valmor, Tagnova. Fierpel, Lumera, Attenport', 'The number of houses shows the people, the wall shows the defence, the houses show the land, and the banner shows the owner. A small banner: the town has a coat, but nobody owns it. No banner: it has no coat.', () => with_(nine, flags), 520, .2, { y: 0, clear: 1 }),
  E('sizes', 'Sizes and walls', 'From left to right: more people. From back to front: more defence', 'Fifteen steps, all in the houses of Tranelle. A town grows or shrinks when its people do.', () => with_(() => matrix('tranelle'), []), 700, .3, { y: 0, clear: 1 }),
];
