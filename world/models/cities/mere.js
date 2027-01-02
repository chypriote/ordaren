// The duchies Ferrun, Coflens and Narmay, and Caldrun and Selmarc on the coast of the Mere
import { P, M, C, on, box, quad, gable, hip, cyl, ball, mound, rod, ring, disc, tube, person, rnd, scaled } from '../buildings/kit.js';
import * as B from '../buildings/buildings.js';
import * as H from '../buildings/houses.js';
import { span, strip, parapet } from '../buildings/west.js';
import { cityModel } from '../buildings/painted.js';
import { City, painted, clamp, smooth, mix, noise, r, curve, inside, lineD } from './engine.js';
import { scatter } from './market.js';
import { head, folk, boat, stall, sack, plank, beam, dark, cols, cloths } from './varagne.js';
import { lanes, fill, paintSlope, near, reeds, offset, smoke } from './common.js';
const I = Math.PI, stone = M('stone', '#8d8a80'), newS = M('block', '#b9b2a2'), cutS = M('block', '#a39b88'), slab = M('slab', '#a39b88'), i = { inner: 1 }, ore = M('stone', '#8a4f38'), pole = C('#6b523a'), deck = M('plank', '#8a6a48');
const dry = { base: '#8a9458', soil: '#9a8461', roadC: '#af9468', foot: stone, cut: '#75624a', waterC: '#54858a', opaque: 1 }, crops = ['#c9b04e', '#b8a349', '#8fa04a', '#7b9145', '#a98f55', '#d2bc62'], high = { h: 7, m: stone, towers: 1, top: 4.5, roof: B.slab, gateRoof: B.slab }, shareD = [5, 8, 4, 2, 1];
const forge = (c, x, z, ry, m = stone) => c.at(x, z, ry, () => { cityModel(m == H.rim ? 'smithy-mere' : 'smithy-stone'); person(1, 6, cols[1]); person(3.8, 7, cols[3]); smoke(3.4, 12, -1.8, 8, 1.1) }, 13, 13, .85);
const square = (c, x, z, ry, w = 12, d = 9, n = 8, k = 0) => { c.block(x, z, w * 2 + 4, d * 2 + 3, ry); c.jobs.push(() => on(x, c.y(x, z) + .1, z, ry, () => {
  scatter(c, x, z, ry, n, w, d, { keep: [[0, 0, 3.5], [5, 1, 2]] });
  folk(n, w * .5, d * .5); B.well(0, 0); B.cart(5, 1, .7) })) };
const store = (c, x, z, ry, s = .62) => c.at(x, z, ry, () => cityModel('store'), 17, 9, s);
// a crane with an arm over the water (+z)
const crane = (x, y, z, ry, d = 6) => on(x, y, z, ry, () => { rod([0, -1, 0], [0, 9, 0], .42, beam); rod([0, 8.4, -3], [0, 11, 8], .3, beam); rod([0, 4.4, .3], [0, 9.4, 4], .2, beam); for (const s of [-1, 1]) rod([0, 6.4, 0], [s * 3, 0, -3], .18, beam); rod([0, 10.9, 7.8], [0, 10.9 - d, 7.8], .08, beam); box(1.8, 1.4, 1.8, sack, 0, 9.6 - d, 7.8); person(1.4, -2, cols[2]) });
const goods = (n, w, d) => { for (let k = 0; k < n; k++) { const x = r(w, -w), z = r(d, -d), q = k % 4; q == 0 ? box(1.8, 1.7, 1.8, B.wood, x, 0, z, r(1)) : q == 1 ? mound2(x, z) : ball(.95, sack, x, .7, z) } }, mound2 = (x, z) => on(x, 0, z, 0, () => mound(1.6, 1.3, 1.6, ore, 0, 0));
// the edge of the land at a river, of cut stone, with steps to the water
const quay = (c, p, w, side, ok, m = stone, H0) => { const q = offset(p, side * (w - .4)); c.jobs.push(() => { for (let k = 1; k < q.length; k++) { const [a, b] = [q[k - 1], q[k]], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (!ok(x, z, k) || Math.abs(x) > c.size - 2 || Math.abs(z) > c.size - 2) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), Y = H0 ?? c.y(x + (x - (p[k][0] + p[k - 1][0]) / 2) * .9, z + (z - (p[k][1] + p[k - 1][1]) / 2) * .9); on(x, 0, z, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => { box(l + 1, Y + 5, 6, m, 0, -5, side * 1); box(l + 1, .4, 1.4, cutS, 0, Y, -side * 1.3); if (k % 5 == 2) for (let u = 0; u < 6; u++) box(1.2, Y - u * 1.1 + 3, 1.7, cutS, -3 + u * 1.2, -3, -side * 2.8) }) } }) };
const sailBoat = (x, z, a, l = 1) => boat(x, z, a, l, .1, 1);
// dead black trunks between the young trees: the burnt woodland
const burnt = (c, n, ok) => c.jobs.push(() => { for (let t = 0; t < n; t++) { const x = r(c.size - 4, 4 - c.size), z = r(c.size - 4, 4 - c.size); if (noise(x / 40, z / 40) < -.1 || inside(x, z, c.area) || c.wet(x, z, 4) || !ok(x, z) || c.streets.some(s => lineD(x, z, s.p) < 5) || c.fields.some(f => Math.hypot(f.x - x, f.z - z) < f.w / 2 + 3)) continue; const y = c.y(x, z), h = r(11, 5); const k = h / 5.4; c.plants.push(['burnt-trunk', x, y - .2, z, [k * 1.15, k, k * 1.15], r(6.28)]) } });
// a small castle, 32 x 28. The gate looks to +z
const smallCastle = (m = stone) => { cityModel(m == H.rim ? 'small-castle-mere' : 'small-castle'); B.well(4, 4); B.cart(-2, 3, .5); folk(8, 9, 5) };

// ---- Ferrun: the open mine was here first
export function ferrun() {
  const Q = [138, -4], RQ = 118, red = ['#8f4a34', '#a3583c', '#7a3f2e', '#b0694a'], heaps = [[60, 172, 26, 13], [86, 182, 20, 9], [122, 184, 30, 12], [158, 180, 20, 8], [34, -192, 24, 10], [66, -186, 18, 12], [108, -182, 26, 9]], heap = (x, z) => heaps.reduce((s, [X, Z, q, h]) => Math.max(s, smooth((q + noise(x / 7, z / 7) * 5 - Math.hypot((x - X) * .8, z - Z)) / (q * .9)) * h), 0);
  const c = new City({ ...dry, size: 272, step: 2, seed: 113, hs: .86, soil: '#a07f62', roadC: '#b18e6a', cut: '#7a5340', base: '#8b9156', h: (x, z) => { const dx = x - Q[0], dz = z - Q[1], a = Math.atan2(dz, dx) / 6.283 + .5, d = Math.hypot(dx, dz) * (1 + .07 * Math.sin(a * 19) + .05 * noise(dx / 20, dz / 20)), t = (RQ - d) / 19; let y = 12 + smooth((x + 40) / 300) * 26 + smooth((-60 - x) / 200) * -9 + noise(x / 60, z / 60) * 2.4 * smooth((Math.hypot(x + 30, z) - 110) / 60); y += heap(x, z); if (t > 0) { const f = Math.min(t, 5.2) + a, k = Math.floor(f), u = f - k, lvl = k - a + smooth((u - .62) / .38); y -= Math.max(0, lvl) * 13.5 } return y } });
  const rim = a => { const t = a / 180 * I; return [Q[0] + Math.sin(t) * (RQ + 9), Q[1] - Math.cos(t) * (RQ + 9)] }, A = c.area = [[-140, -34], [-126, -86], [-82, -126], [-28, -144], [30, -140], [76, -128], rim(322), rim(306), rim(290), rim(270), rim(252), rim(236), rim(222), [48, 122], [-4, 130], [-60, 126], [-112, 88], [-136, 30]], R = (p, w, o) => c.street(p, w, o), M0 = [-46, 6];
  R([M0, [-30, -50], [-24, -92], [-18, -136], [-14, -190], head(9, 330, -20)], 6); R([M0, [-74, 36], [-104, 66], [-150, 120], head(217, 370)], 6.2); R([M0, [-34, 60], [-18, 128], [-14, 190], head(177, 330)], 6); R([M0, [-20, 2], [-2, 0]], 6, i);
  R([[58, -118], ...[318, 304, 291].map(a => { const [x, z] = rim(a); return [x - 7, z - 4] })], 4.6, i); R([252, 238, 226].map(a => { const [x, z] = rim(a); return [x - 7, z + 5] }).concat([[40, 108]]), 4.6, i);
  // the castle: its back wall stands above the red hole
  const K = rim(270); c.set('castle-of-a-duke', K[0] - 16, K[1], -P, .66, 56, 40);
  c.at(K[0] - 16, K[1], -P, () => { const g = painted(B.grey); for (const x of [-42, -14, 14, 42]) { cyl(4, 4.6, 30, g, x, -16, -28, 14); cyl(.1, 4.8, 5.4, B.slab, x, 14, -28, 14) } box(86, 18, 3, g, 0, -18, -28) }, 0, 0, .66, .3); // the wall above the mine
  // carts, ladders, cranes and people in the mine
  c.jobs.push(() => { for (let k = 0; k < 150; k++) { const a = r(6.283), d = r(RQ - 8, 16), x = Q[0] + Math.cos(a) * d, z = Q[1] + Math.sin(a) * d, y = c.y(x, z), s = Math.hypot(c.y(x + 2, z) - y, c.y(x, z + 2) - y) / 2; if (s > .5) continue; on(x, y, z, a, () => k % 6 == 0 ? B.cart(0, 0, 0) : k % 6 == 1 ? mound(2.4, 1.7, 2, M('stone', red[k % 4]), 0, 0) : person(0, 0, cols[k % 5])) } for (const a of [20, 74, 128, 180, 222, 312]) { const t = a / 180 * I, x = Q[0] + Math.sin(t) * (RQ + 1), z = Q[1] - Math.cos(t) * (RQ + 1); crane(x, c.y(x, z), z, Math.atan2(Q[0] - x, Q[1] - z), 18) }
    for (let k = 0; k < 24; k++) { const a = r(6.283), d = [102, 83, 64, 45][k % 4], x = Q[0] + Math.cos(a) * d, z = Q[1] + Math.sin(a) * d; on(x, c.y(x, z) + 1, z, Math.atan2(-Math.cos(a), -Math.sin(a)), () => { for (const s of [-.7, .7]) rod([s, -9, 3.4], [s, 3, -1.4], .16, beam); for (let u = 0; u < 9; u++) rod([-.7, -8 + u * 1.3, 3 - u * .5], [.7, -8 + u * 1.3, 3 - u * .5], .1, beam) }) } });
  for (const [x, z, a] of [[8, -78, .5], [-6, -106, .2], [4, 88, 2.4], [28, 104, 2.2], [-8, 58, 1.8], [-4, -44, 1.2]]) forge(c, x, z, a); square(c, ...M0, .1, 12, 9, 8); c.set('school-tranelle', -70, -48, .3, .64, 21, 21); store(c, -78, 6, P); store(c, -20, 34, .1, .58);
  lanes(c, { gap: 26, a: .1, warp: 12, min: 13 }); c.wall(A, { ...high, open: (x, z) => Math.hypot(x - Q[0], z - Q[1]) < RQ + 12 && Math.abs(z - Q[1]) < 34 });
  // the oldest houses stand at the mine, low and close together
  c.houses('dry', 34, { area: [[34, -132], [74, -122], rim(320), rim(300), rim(286), [-14, -40], [4, -90]], gap: .2, share: [1, .5, 0, 0, 0] }); c.houses('dry', 26, { area: [rim(254), rim(238), rim(224), [44, 114], [16, 110], [-4, 60]], gap: .2, share: [1, .5, 0, 0, 0] }); fill(c, 'dry', 142, { share: shareD, out: 14, outShare: [5, 6, 1, 1, 0], gardens: 34 }); c.thin(9000);
  for (const [x, z, q] of heaps) c.block(x, z, q * 2.4, q * 2.1); // red stone that nobody wants, beside the mine
  paintSlope(c, (x, z, s, y) => { const d = Math.hypot(x - Q[0], z - Q[1]); return heap(x, z) > .8 ? red[Math.floor((noise(x / 6, z / 9) + 1) * 1.9)] : d < RQ + 5 + noise(x / 9, z / 9) * 5 ? (d < 24 ? '#6b3a2c' : s > 1 ? red[Math.floor(y / 4 + noise(x / 8, z / 8) + 20) % 4] : '#b57a58') : d < RQ + 24 + noise(x / 12, z / 12) * 14 && !inside(x, z, A) ? '#a1755a' : null }, 2);
  c.farm(150, crops, { lot: -.15, ok: (x, z) => x < 40 || Math.hypot(x - Q[0], z - Q[1]) > RQ + 40 && Math.abs(z) > 180 }); c.woods(300, { heap: 12, s: [3, 5.6], ok: (x, z) => Math.hypot(x - Q[0], z - Q[1]) > RQ + 14 }); burnt(c, 420, (x, z) => Math.hypot(x - Q[0], z - Q[1]) > RQ + 12); c.arms = ['ferrun', '#5d2a22', ...M0, 60]; return c;
}

// ---- Coflens: the corner of land where the small river comes into the Lorn
export function coflens() {
  const lorn = [[290, -330], [210, -240], [140, -170], [70, -128], [0, -92], [-66, -50], [-130, 6], [-190, 70], [-330, 160]], small = [[330, -30], [260, -46], [206, -60], [150, -58], [104, -84], [66, -124]];
  const c = new City({ ...dry, size: 270, seed: 127, hs: .86, base: '#959a55', h: (x, z) => 5 + smooth((z + 20) / 220) * 12 * (1 + .3 * noise(x / 80, 2)) + noise(x / 60, z / 60) * 2 * smooth((Math.hypot(x, z - 20) - 120) / 60), rivers: [{ p: lorn, w: 17, y: 0, bank: 8, sand: 6 }, { p: small, w: 7, y: .1, bank: 6, sand: 5 }] });
  const L = c.rivers[0].p, S = c.rivers[1].p, A = c.area = [[36, -88], [64, -100], [92, -76], [112, -48], [124, -20], [124, 16], [106, 58], [84, 92], [36, 116], [-16, 118], [-66, 104], [-102, 74], [-116, 38], [-96, 10], [-58, -22], [-16, -52], [22, -74]], R = (p, w, o) => c.street(p, w, o), M0 = [4, 12], b = near(L, -30, -72), sd = Math.sign(b.nx * (0 - b.x) + b.nz * (0 - b.z)), e = d => [b.x + b.nx * d * sd, b.z + b.nz * d * sd];
  R([M0, [-4, -14], e(38), e(27)], 6.4, i); R([e(-27), e(-44), [-70, -170], [-40, -230], head(357, 330)], 6); R([M0, [20, 60], [30, 117], [40, 180], head(172, 330)], 6); const s0 = near(S, 160, -60), q = d => [s0.x + s0.nx * d, s0.z + s0.nz * d], qs = Math.sign(s0.nz * (0 - s0.z) + s0.nx * (0 - s0.x)); R([M0, [60, 0], [120, -12], q(qs * 26), q(qs * 13)], 5.6); R([q(-qs * 13), q(-qs * 26), [220, -130], head(59, 330)], 5);
  R(offset(L, sd * 27).filter(([x, z]) => x > -98 && x < -52), 4.6, i);
  // the stone bridge, high in the middle, so that a boat with a sail goes below it
  c.jobs.push(() => on(b.x, 0, b.z, Math.atan2(-b.nz, b.nx), () => { const D = x => 5 + 7.4 * Math.max(0, 1 - (x / 31) ** 2); for (const x of [-16, 3, 20]) on(x, D(x), 0, 0, () => x == 3 ? B.cart(0, 0, P) : person(0, 1, cols[1])) }));
  c.set('bridge-high-in-the-middle', b.x, b.z, Math.atan2(-b.nz, b.nx), .5, 0, 0, 4.9);
  c.jobs.push(() => on(s0.x, 0, s0.z, Math.atan2(-s0.nz, s0.nx), () => { box(26, .6, 5, plank, 0, 5.4); for (const u of [-9, -3, 3, 9]) for (const v of [-1, 1]) rod([u, -3, v * 2.1], [u, 7, v * 2.1], .3, beam) }));
  // the castle on the point
  c.at(62, -68, -.45, () => { smallCastle(); cityModel('store', -29, 0, 2, P, [24 / 26, 11 / 12, 12 / 13]) }, 44, 32, 1.05); c.block(38, -58, 16, 24, -.4);
  quay(c, L, 17, sd, (x, z) => x > -86 && x < 0); quay(c, L, 17, -sd, (x, z) => Math.hypot(x - b.x, z - b.z) < 30);
  // the first landing of the ferry, beside the bridge: an old slope of stone and a flat boat
  { const f = near(L, -74, -44), n = [f.nx * sd, f.nz * sd]; c.jobs.push(() => { for (const u of [1, -1]) on(f.x + n[0] * u * 18, 0, f.z + n[1] * u * 18, Math.atan2(n[0] * u, n[1] * u), () => { for (let k = 0; k < 7; k++) box(9, 1 + k * .75 + 3, 1.8, M('stone', '#77756c'), 0, -3, -4 + k * 1.7); for (const v of [-1, 1]) rod([v * 5.4, -2, -4], [v * 5.4, 5.4, -4], .4, beam) }); rod([f.x + n[0] * 14, 4.6, f.z + n[1] * 14], [f.x - n[0] * 14, 4.6, f.z - n[1] * 14], .09, dark); on(f.x + n[0] * 4, .2, f.z + n[1] * 4, Math.atan2(n[0], n[1]), () => { box(7, .8, 12, plank); for (const v of [-1, 1]) box(.4, 1.4, 12, beam, v * 3.4, .4); B.cart(0, 1, 0, .8); person(-2, 4, cols[0], .8); person(2, -4, cols[2], .8) }) }) }
  c.jobs.push(() => { for (const t of [-12, 8, -58]) { const f = near(L, t, -90 - t * .5), n = [f.nx * sd, f.nz * sd]; if (Math.hypot(f.x - b.x, f.z - b.z) > 14) crane(f.x + n[0] * 19, c.y(f.x + n[0] * 26, f.z + n[1] * 26), f.z + n[1] * 19, Math.atan2(-n[0], -n[1]), 7) } for (const [k, a] of [[8, 3], [13, -4], [18, 4], [50, 3], [56, -5], [62, 2], [70, -3]]) if (L[k]) { const f = L[k], g = L[k + 1], ry = Math.atan2(g[0] - f[0], g[1] - f[1]); k % 2 ? sailBoat(f[0] + a, f[1] + a, ry) : boat(f[0] + a, f[1] + a, ry, 1, .1) } });
  square(c, ...M0, .1, 12, 9, 8, 2); c.set('school-tranelle', 70, 36, .3, .64, 21, 21); store(c, -58, 12, -.7); store(c, -40, -4 + 2, -.7); store(c, 40, 78, .2); store(c, -44, 78, 1.4); forge(c, 98, 34, -1.2); forge(c, -84, 54, .8);
  lanes(c, { gap: 26, a: -.5, warp: 11, min: 13 }); const mends = [[84, 92, 30], [-66, 104, 26], [122, -10, 24], [6, 118, 20]]; c.wall(A, { ...high, mend: (x, z) => mends.some(([X, Z, q]) => Math.hypot(x - X, z - Z) < q) ? newS : null, open: () => false }); fill(c, 'dry', 148, { share: shareD, out: 14, outShare: [5, 6, 1, 1, 0], gardens: 40 });
  c.thin(8000); c.farm(260, crops, { lot: -.3 }); c.woods(150, { heap: 7, s: [3.2, 6] }); reeds(c, S, { n: 260, a: 7, b: 11, side: 1 }); reeds(c, L, { n: 420, a: 17, b: 22, side: -sd, ok: (x, z) => Math.hypot(x - b.x, z - b.z) > 34 && Math.hypot(x + 74, z + 44) > 34 }); c.arms = ['coflens', '#2f5a6a', ...M0, 60]; return c;
}

// ---- Narmay: one city on two banks
export function narmay() {
  const vell = [[-340, -16], [-250, 6], [-170, -14], [-90, -40], [0, -34], [90, -44], [170, -14], [250, 16], [340, 24]], W = 21;
  const c = new City({ ...dry, size: 270, seed: 131, hs: .86, base: '#87954f', soil: '#97825f', cut: '#6b5a44', h: (x, z) => 3.6 + smooth((Math.abs(z + 24) - 150) / 130) * 12 * (1 + .4 * noise(x / 70, z / 70)) + noise(x / 50, z / 50) * smooth((Math.hypot(x, z) - 130) / 50), rivers: [{ p: vell, w: W, y: 0, bank: 9, sand: 9, shore: '#97886a' }] });
  const V0 = c.rivers[0].p, A = c.area = [[-128, -54], [-112, -92], [-74, -118], [-20, -128], [36, -126], [74, -104], [96, -72], [100, -24], [92, 22], [76, 64], [36, 96], [-14, 104], [-64, 92], [-104, 58], [-128, 14], [-134, -22]], R = (p, w, o) => c.street(p, w, o), b = near(V0, 20, -34), sd = b.nz > 0 ? 1 : -1, e = d => [b.x + b.nx * d * sd, b.z + b.nz * d * sd], M0 = [8, 38], M1 = [30, -92];
  R([M0, e(56), e(33)], 6.6, i); R([M1, e(-46), e(-33)], 6.4, i); R([M0, [-40, 66], [-86, 76], [-130, 116], head(234, 370)], 6); R([M1, [66, -100], [92, -92], [150, -140], head(54, 370)], 6); R([M0, [-50, 34], [-110, 20], [-134, 8], [-190, 34], [-270, 40], [-300, 40]], 5); R([[-92, -76], [-40, -84], M1], 5, i); R([M0, [48, 30], [86, 26]], 4.6, i);
  // the bridge is low and long
  c.jobs.push(() => on(b.x, 0, b.z, Math.atan2(-b.nz, b.nx), () => { const D = () => 4.4; for (const x of [-20, -4, 12, 24]) on(x, D(x), 0, 0, () => x % 3 ? B.cart(0, .5, P) : person(0, 1, cols[1])) }));
  c.set('bridge-low-and-long', b.x, b.z, Math.atan2(-b.nz, b.nx), .46, 0, 0, 2.1);
  // a small castle on each bank, on the two sides of the road
  { const a = e(44), d = e(-43); c.at(a[0] + 27, a[1] + 1, -P, smallCastle, 26, 30, .78); c.at(d[0] - 25, d[1] - 1, P, smallCastle, 26, 30, .78) }
  // the old ferry place, up the river from the bridge: the oldest houses, low and close
  { const f = near(V0, -84, -40), n = [f.nx * sd, f.nz * sd]; for (const u of [1, -1]) c.jobs.push(() => on(f.x + n[0] * u * 22, 0, f.z + n[1] * u * 22, Math.atan2(n[0] * u, n[1] * u), () => { for (let k = 0; k < 6; k++) box(11, 1 + k * .6 + 3, 2, M('stone', '#77756c'), 0, -3, -5 + k * 1.9); for (const v of [-1, 1]) rod([v * 6.4, -2, -5], [v * 6.4, 5, -5], .42, beam); boat(9, -5, P, 0, .2); boat(-10, -6, P + .2, 0, .2) })); R([[f.x + n[0] * 30, f.z + n[1] * 30], [f.x + n[0] * 52, f.z + n[1] * 52], [-70, 52]], 4, i); R([[-118, 2], [f.x + n[0] * 36, f.z + n[1] * 36], [-46, 6]], 3.8, i);
    const O = [[-122, -14], [-100, -14], [-60, -8], [-44, 0], [-46, 26], [-82, 30], [-116, 26]]; lanes(c, { area: O, gap: 15, a: .3, warp: 6, w: 3, min: 8, edge: 3 }); c.houses('dry', 26, { area: O, gap: .15, share: [1, 0, 0, 0, 0] }) }
  quay(c, V0, W, sd, (x, z) => x > b.x - 24 && x < b.x + 24); quay(c, V0, W, -sd, (x, z) => x > b.x - 24 && x < b.x + 24);
  square(c, ...M0, .1, 12, 8, 8, 1); square(c, ...M1, 0, 9, 7, 5, 3); c.set('school-tranelle', -20, 74, .2, .62, 21, 21); store(c, 44, 62, .5); store(c, -62, -104, .1, .56); for (const [x, z, a] of [[74, -76, -1.3], [62, 8, .2], [80, 42, -1.5], [-10, -108, .2]]) forge(c, x, z, a);
  lanes(c, { gap: 25, a: .1, warp: 11, min: 13 }); const mends = [[36, 96, 28], [-112, -84, 26], [98, -10, 18], [-116, 40, 20]]; c.wall(A, { ...high, mend: (x, z) => mends.some(([X, Z, q]) => Math.hypot(x - X, z - Z) < q) ? newS : null, open: (x, z) => c.wet(x, z, 4) }); fill(c, 'dry', 128, { share: shareD, out: 14, outShare: [5, 6, 1, 1, 0], gardens: 40 });
  // wet land on both banks: long strips with ditches between them
  const D = []; for (const s of [-1, 1]) for (let k = 0; k < 15; k++) { const x = -262 + k * 37 + r(8, -8), f = near(V0, x, -20); if (x > -160 && x < 128) continue; const u = s * sd; D.push([[f.x + f.nx * u * 26, f.z + f.nz * u * 26], [f.x + f.nx * u * 66 + r(5, -5), f.z + f.nz * u * 66], [f.x + f.nx * u * 112 + r(8, -8), f.z + f.nz * u * 112]]) } const dd = D.map(p => c.street(p, 2.6, { bare: 1, inner: 1, c: 'none' }).p); c.paint.push(({ line }) => { for (const q of dd) { line(q, 4.4, '#7d7a4c'); line(q, 2, '#54858a') } });
  c.jobs.push(() => { for (const [x, d, a] of [[-150, 4, 0], [-30, -6, .1], [70, 5, 0], [140, -4, 0], [200, 3, .1]]) { const f = near(V0, x, -20); boat(f.x, f.z + d, P + a, x % 20 == 0, .1, x > 100) } });
  c.thin(7500); c.farm(280, [...crops, '#6f9148', '#7f9d4c'], { lot: -.35 }); c.woods(210, { heap: 9, s: [3.2, 6], ok: (x, z) => Math.abs(z + 20) > 90 }); burnt(c, 170, (x, z) => Math.abs(z + 20) > 120); reeds(c, V0, { n: 700, a: 20, b: 26, side: 1, ok: x => x < -140 || x > 110 }); reeds(c, V0, { n: 700, a: 20, b: 26, side: -1, ok: x => x < -140 || x > 110 }); c.arms = ['narmay', '#6a2f3a', ...M0, 60]; return c;
}

// ==== the coast. The mud is at 0. The firm ground stands at about 9, and the floors on the stilts too
const coastC = { base: '#8f9160', soil: '#a18c6e', roadC: '#b39a75', foot: H.rim, cut: '#6f5f4c', waterC: '#5d8788', opaque: 1 }, FL = 10.2;
// a wooden road on posts
const walk = (c, p, w = 3.4, y = FL) => { const s = c.street(p, w, { inner: 1, c: 'none' }); c.jobs.push(() => { const q = s.p; for (let k = 1; k < q.length; k++) { const [a, b] = [q[k - 1], q[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (Math.abs(x) > c.size - 1 || Math.abs(z) > c.size - 1 || c.y(x, z) > y - 1.2) continue; on(x, 0, z, Math.atan2(b[0] - a[0], b[1] - a[1]), () => { box(w, .4, l + .1, deck, 0, y - .4); if (k % 3 == 0) { for (const v of [-1, 1]) cyl(.3, .4, y + 1, pole, v * (w / 2 - .3), -1, 0, 7); rod([-w / 2, 2, 0], [w / 2, y - 1, 0], .16, pole) } for (const v of [-1, 1]) if (w > 3) { rod([v * w / 2, y + 1.3, -l / 2], [v * w / 2, y + 1.3, l / 2], .1, pole); if (k % 2) rod([v * w / 2, y, 0], [v * w / 2, y + 1.3, 0], .1, pole) } }) } }); return s };
const mudPaint = (c, land) => c.paint.push(({ g }) => { const S = c.size; for (let z = -S; z < S; z += 3) for (let x = -S; x < S; x += 3) { const d = land(x, z); if (d > 3) continue; g.fillStyle = d > -7 ? '#8d7a5e' : noise(x / 30, z / 22) > .2 ? '#7a6a55' : '#84725c'; g.beginPath(); g.ellipse(x, z, 3, 2.6, x + z, 0, 7); g.fill() } for (let k = 0; k < 160; k++) { const x = r(S, -S), z = r(S, -S); if (land(x, z) > -14) continue; g.fillStyle = k % 3 ? 'rgba(96,116,112,.75)' : 'rgba(84,74,60,.35)'; g.beginPath(); g.ellipse(x, z, r(13, 3), r(5, 1.4), r(3), 0, 7); g.fill() } });
const raftM = (x, z, a, k = 0) => on(x, .2, z, a, () => { for (let q = -3; q <= 3; q++) rod([q * 1, .5, -7 + (q & 1)], [q * 1, .5, 7 - (q & 1)], .52, pole); for (const u of [-4, 4]) box(7.4, .4, .8, beam, 0, 1, u); if (k == 1) for (let q = 0; q < 8; q++) ball(.95, sack, (q % 3 - 1) * 1.8, 1.9, -3 + Math.floor(q / 3) * 2.4); if (k == 2) for (let q = 0; q < 5; q++) rod([-2 + q, 1.8, -8], [-2 + q, 1.8, 6], .5, C('#7d5f3f')); if (k == 3) for (let q = 0; q < 3; q++) on(0, 1, -4 + q * 3.6, 0, () => mound2(0, 0)); person(2.4, 5.6, cols[2], 1.1) });
const scale = () => { cityModel('scale-mere'); folk(6, 5, 1) };

// ---- Caldrun: long and thin along the river
export function caldrun() {
  const riv = [[330, -176], [250, -146], [170, -110], [96, -66], [30, -40], [-30, -26], [-96, 6], [-170, 14], [-250, 34], [-340, 44]], W = 15, sh = curve([[-128, -330], [-134, -250], [-112, -180], [-126, -110], [-104, -58], [-84, -18], [-80, 24], [-60, 62], [-30, 96], [20, 122], [60, 150], [130, 166], [200, 196], [260, 200], [340, 230]], 5), Lp = [...sh, [400, 400], [400, -400], [-128, -400]], land = (x, z) => inside(x, z, Lp) ? lineD(x, z, sh) : -lineD(x, z, sh);
  const c = new City({ ...coastC, size: 285, step: 2.4, seed: 137, hs: .84, h: (x, z) => { const d = land(x, z) + noise(x / 11, z / 11) * 2.4; return d < 0 ? noise(x / 16, z / 16) * .5 - .2 : 9 * smooth(d / 13) + smooth((d - 80) / 200) * 12 * (1 + .3 * noise(x / 60, z / 60)) * smooth((lineD(x, z, riv) - 30) / 90) }, rivers: [{ p: riv, w: W, y: .9, bank: 5, sand: 3, shore: '#7a6a55' }] });
  const V0 = c.rivers[0].p, f0 = near(V0, 0, -30), sd = f0.nz > 0 ? 1 : -1, off = (d, x0, x1) => offset(V0, sd * d).filter(([x]) => x > x0 && x < x1), R = (p, w, o) => c.street(p, w, o);
  // the streets run along both banks. Short lanes go from the water to the fields
  const S1 = R(off(27, -78, 284), 5.6), S2 = R(off(-27, -88, 284), 5.6); const s3 = R(off(52, -56, 276), 4.2, i), s4 = R(off(-52, -88, 276), 4.2, i); for (let k = 0; k < 19; k++) { const x = -70 + k * 19 + r(5, -5), f = near(V0, x, -30 - x * .4); for (const u of [1, -1]) { const n = [f.nx * sd * u, f.nz * sd * u], a = [f.x + n[0] * 28, f.z + n[1] * 28], b = [f.x + n[0] * (k > 9 ? 54 : 74) + r(4, -4), f.z + n[1] * (k > 9 ? 54 : 74)]; if (land(...b) > 10) R([a, [(a[0] + b[0]) / 2 + r(3, -3), (a[1] + b[1]) / 2], b], 3.6, i) } }
  // the wall holds only the landing place
  const at = (x, d) => { const f = near(V0, x, -30 - x * .4); return [f.x + f.nx * sd * d, f.z + f.nz * sd * d] }, A = c.area = [at(-60, 16), at(-64, 54), at(-46, 84), at(-6, 96), at(40, 94), at(74, 76), at(90, 44), at(90, 16), at(86, -16), at(84, -50), at(66, -80), at(32, -92), at(-22, -94), at(-58, -78), at(-74, -42), at(-72, -16)];
  c.area = [...A]; const q1 = (x, z) => land(x, z) > 9 && x < 272; quay(c, V0, W, sd, q1, stone, 9); quay(c, V0, W, -sd, q1, stone, 9);
  c.jobs.push(() => { for (let k = 0; k < 23; k++) for (const u of [1, -1]) { const x = -56 + k * 14 + (u > 0 ? 6 : 0), f = near(V0, x, -30 - x * .4), n = [f.nx * sd * u, f.nz * sd * u]; if (land(f.x, f.z) < 12) continue; if (k % 2 == (u > 0)) crane(f.x + n[0] * (W + 1.6), 9.2, f.z + n[1] * (W + 1.6), Math.atan2(-n[0], -n[1]), 8); else on(f.x + n[0] * (W + 5), 9.2, f.z + n[1] * (W + 5), Math.atan2(n[0], n[1]), () => goods(9, 5, 2)); const t = V0.findIndex(p => p[0] == f.x), g = V0[Math.min(V0.length - 1, t + 1)], ry = Math.atan2(g[0] - f.x, g[1] - f.z); if (k % 3 != 2) (k % 2 ? boat : raftM)(f.x + n[0] * (W - 5), f.z + n[1] * (W - 5), ry, k % 2 ? 1 : k % 4, 1.1) } for (const [x, d, k] of [[150, 2, 1], [196, -3, 2], [240, 3, 1], [-120, 2, 1], [-160, -4, 3], [-210, 3, 2]]) { const f = near(V0, x, x > 0 ? -30 - x * .45 : 10); raftM(f.x, f.z + d, 1.2, k) } });
  for (const [x, d, a] of [[-24, 40, 0], [14, 40, 0], [-34, -40, I], [4, -40, I], [150, 44, 0], [186, -42, I], [60, -42, I], [126, 42, 0], [230, 44, 0]]) { const [X, Z] = at(x, d); forge(c, X, Z, a - .3, H.rim) }
  { const [X, Z] = at(-26, 62); square(c, X, Z, -.3, 9, 6.5, 6, 2) } { const [X, Z] = at(-46, 36); c.at(X, Z, -.2 + I, scale, 12, 11, .85) } { const [X, Z] = at(-20, -60); c.set('school-mere', X, Z, -.3, .56, 19, 19) } { const [X, Z] = at(20, 60); c.at(X, Z, -.4 + I, () => smallCastle(H.rim), 25, 24, .66) }
  // public buildings inside the wall
  { const [X, Z] = at(66, 48); c.set('council-at-the-market', X, Z, -.4 + I, .68, 30, 30) } { const [X, Z] = at(58, -44); c.set('scale-two-houses-one-roof', X, Z, -.3, .62, 26, 18) } { const [X, Z] = at(24, -74); store(c, X, Z, -.3) } { const [X, Z] = at(12, 76); store(c, X, Z, -.4 + I) }
  c.wall(A, { h: 6.4, m: H.rim, gateRoof: H.rush, open: (x, z) => c.wet(x, z, 7) });
  // bridges are only planks on boats here, so that ships can pass
  { const f = near(V0, 6, -34); c.jobs.push(() => on(f.x, 0, f.z, Math.atan2(-f.nz, f.nx), () => { for (let k = -2; k <= 2; k++) on(k * 6, .6, 0, 0, () => box(3, 1.4, 8, B.wood)); box(28, .4, 3.6, plank, 0, 2); for (const s of [-1, 1]) on(s * 14.6, 0, 0, 0, () => quad([[-s * 1, 2.2, -1.8], [-s * 1, 2.2, 1.8], [s * 4, 9.2, 1.8], [s * 4, 9.2, -1.8]], plank)); person(-4, 0, cols[1], 2.4); person(7, 0, cols[3], 2.4) })) }
  // stilts on the mud, and the roads over it
  const w1 = walk(c, [at(-70, 30), [-116, 50], [-150, 66], [-190, 90], head(214, 420)], 3.6), w2 = walk(c, [at(-74, -28), [-124, -36], [-160, -50], [-210, -86], head(299, 420)], 3.6); walk(c, [[-120, 50], [-112, 84], [-84, 112], [-60, 140]], 3); walk(c, [[-128, -36], [-134, -72], [-150, -104]], 3); walk(c, [[-156, 68], [-172, 44], [-196, 46]], 2.8);
  c.jobs.push(() => { const p = curve([[-150, 38], [-196, 58], head(260, 330)], 3.4); for (let k = 1; k < p.length; k++) { const [a, b] = [p[k - 1], p[k]]; if (Math.abs(b[0]) > 283) break; on((a[0] + b[0]) / 2, .5 + (k % 2) * .16, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]) + r(.08, -.08), () => { box(4, .5, 3.1, deck); for (const v of [-1, 1]) rod([v * 1.4, 0, -1.6], [v * 1.4, 0, 1.6], .5, pole) }) } });
  const L0 = [[-250, 150], [-170, 130], [-60, 170], [-44, 120], [-84, 40], [-90, -10], [-110, -70], [-130, -130], [-190, -120], [-240, -100]]; c.houses('water', 40, { area: L0, gap: .6, share: [5, 8, 3, 3, 1] }); const band = [...offset(V0, 78).filter(([x]) => x > -50 && x < 284), ...offset(V0, -78).filter(([x]) => x > -50 && x < 284).reverse()];
  c.houses('coast', 34, { gap: .3, share: [0, 2, 1, 1, 8] }); c.houses('coast', 72, { gap: .2, share: [3, 8, 3, 2, 2] }); // the rich live inside the wall
  c.houses('coast', 130, { gap: .4, area: band, streets: [S1, S2, s3, s4], only: 1, share: [5, 7, 3, 1, 0] });
  mudPaint(c, land); paintSlope(c, (x, z, s) => { const d = land(x, z); return d > -4 && d < 15 && s > .4 ? (noise(x / 6, z / 6) > 0 ? '#8d7567' : '#87715f') : null }, 2.4);
  const cityD = (x, z) => lineD(x, z, V0); c.paint.push(({ g }) => { g.globalAlpha = .55; for (let k = 0; k < 900; k++) { const j = Math.floor(rnd() * V0.length), x = V0[j][0] + r(8, -8), z = V0[j][1] + r(66, -66); if (land(x, z) < 8 || x > 230 - Math.abs(r(60))) continue; g.fillStyle = '#a18c6e'; g.beginPath(); g.ellipse(x, z, r(14, 6), r(9, 5), r(3), 0, 7); g.fill() } g.globalAlpha = 1 });
  c.thin(9000); c.farm(150, crops, { lot: -.2, out: 0, ok: (x, z) => land(x, z) > 22 && cityD(x, z) > 74 + smooth((150 - x) / 200) * 20 }); c.woods(120, { heap: 6, s: [2.6, 4.6], ok: (x, z) => land(x, z) > 14 && cityD(x, z) > 60 }); reeds(c, sh, { n: 700, a: -12, b: 0, side: 1, h: 3, ok: (x, z) => land(x, z) < 0 && cityD(x, z) > 60 }); c.arms = ['caldrun', '#5a3a2a', ...at(-26, 62), 60]; return c;
}

// ---- Selmarc: the court at the top, the wall in a tight ring, and the lower town on the mud
export function selmarc() {
  const sh = curve([[150, -330], [138, -260], [112, -200], [122, -140], [98, -90], [92, -40], [70, 8], [44, 40], [10, 58], [-34, 66], [-74, 92], [-110, 132], [-130, 190], [-126, 250], [-140, 330]], 5), Lp = [...sh, [-400, 400], [-400, -400], [150, -400]], land = (x, z) => inside(x, z, Lp) ? lineD(x, z, sh) : -lineD(x, z, sh), T = [-14, -52];
  const c = new City({ ...coastC, size: 262, step: 2.2, seed: 139, hs: .86, h: (x, z) => { const d = land(x, z) + noise(x / 11, z / 11) * 2.4, q = Math.hypot((x - T[0]) * .92, z - T[1]) + noise(x / 26, z / 26) * 9; return d < 0 ? noise(x / 16, z / 16) * .5 - .2 : 9.4 * smooth(d / 12) + smooth((112 - q) / 96) * 17 * smooth(d / 26) + smooth((-90 - x) / 160) * 16 * (1 + .3 * noise(x / 50, z / 50)) } });
  const A = c.area = [[-112, -34], [-106, -78], [-72, -112], [-24, -136], [34, -140], [74, -122], [88, -84], [74, -34], [62, -4], [32, 18], [-8, 24], [-48, 40], [-88, 44], [-110, 6]], R = (p, w, o) => c.street(p, w, o), M0 = [26, -6];
  const ringSt = (q, w, a0, a1) => R(Array.from({ length: 28 }, (_, k) => { const a = a0 + (a1 - a0) * k / 27, d = q * (1 + .06 * Math.sin(a * 3 + q)); return [T[0] + Math.sin(a) * d * 1.06, T[1] - Math.cos(a) * d] }), w, i);
  ringSt(26, 4.6, 0, 6.2); ringSt(51, 4.4, -2.2, 3.6); R([[-34, -66], [-60, -84], [-90, -94], [-134, -120], head(305, 370)], 6); R([[2, -30], [16, -20], M0, [44, 0], [58, -2], [66, 10]], 5.6); R([M0, [-18, 6], [-54, 20], [-84, 22], [-100, 4]], 4.4, i); R([[-84, 22], [-82, -10], [-66, -40]], 3.8, i); for (const a of [.7, 1.9, 2.9, 3.7, 4.6]) { const p = d => [T[0] + Math.sin(a + d * .003) * d, T[1] - Math.cos(a + d * .003) * d]; R([p(27), p(40), p(56), p(72)], 3.8, i) }
  // the law court: a round hall of old stone with a ring of doors, one for each lord
  c.at(...T, 0, () => { const old = M('block', '#a08c7c'), N = 14; for (let k = 0; k < 3; k++) cyl(21 - k * 1.6, 21.6 - k * 1.6, 1, cutS, 0, k * .8 - .6, 0, 40); cyl(16, 16.4, 11, old, 0, 1.4, 0, 40); tube(16.2, 17, .9, cutS, 0, 11.4, 0, 40); cyl(5, 17.6, 7.5, B.slab, 0, 12, 0, 40); cyl(4.6, 4.8, 3.6, old, 0, 19, 0, 20); cyl(.2, 5.8, 4, B.slab, 0, 22.4, 0, 20); for (let k = 0; k < 8; k++) on(0, 0, 0, k * I / 4, () => box(1.2, 2, .3, dark, 0, 19.7, 4.75)); for (let k = 0; k < N; k++) on(0, 1.8, 0, (k + .5) / N * I * 2, () => { box(4, 7, 1.6, cutS, 0, 0, 16.2); box(2.5, 5, .3, M('plank', '#4f3a28'), 0, 0, 17.05); disc(1.25, M('plank', '#4f3a28'), 0, 5, 17.12); quad([[-1, 10.6, 17.1], [1, 10.6, 17.1], [1, 7.4, 17.3], [-1, 7.4, 17.3]], M('mat', ['#8f3a4a', '#2f5a6a', '#b8892e', '#5d6b3a', '#6a4a7a', '#a4591f', '#3a4a5f'][k % 7])); if (k % 2) person(1.8, 18.4, cols[k % 5], -.6) }) }, 38, 38, .86, .6);
  square(c, ...M0, .3, 9, 6.5, 6, 1); c.set('school-mere', -52, -34, .4, .58, 19, 19); c.at(-46, -100, .2, () => smallCastle(H.rim), 25, 24, .68); c.at(76, 14, P * .7, scale, 12, 11, .85); c.wall(A, { h: 6.4, m: H.rim, gateRoof: H.rush });
  lanes(c, { gap: 23, a: .3, warp: 9, w: 3.6, min: 10 }); fill(c, 'coast', 100, { share: [5, 7, 3, 3, 1], small: [6, 2, 0, 0, 0], out: 10, outShare: [5, 7, 2, 1, 0], gardens: 24 });
  // the harbour: the floor begins where the firm ground ends. Wood of the forest lies here
  const f = near(sh, 82, 0), sg = land(f.x + f.nx * 6, f.z + f.nz * 6) < 0 ? 1 : -1, n = [f.nx * sg, f.nz * sg], ry = Math.atan2(n[0], n[1]), hb = [f.x + n[0] * 16, f.z + n[1] * 16]; c.block(f.x + n[0] * 12, f.z + n[1] * 12, 72, 42, ry); c.jobs.push(() => on(f.x, 0, f.z, ry, () => { box(68, .5, 34, deck, 0, FL - .5, 13); for (let a = 0; a <= 9; a++) for (let b = 0; b <= 4; b++) cyl(.38, .5, FL + 1, pole, -33 + a * 7.3, -1, -2 + b * 7.6, 7); for (let a = 0; a < 9; a++) rod([-33 + a * 7.3, 1.4, 29], [-25.7 + a * 7.3, FL - 1.2, 29], .22, pole); for (const x of [-24, -2, 20]) crane(x, FL, 28, 0, 8); on(0, FL, 0, 0, () => { for (const [x, z] of [[-24, 8], [-10, 6], [8, 9]]) for (let l = 0; l < 3; l++) for (let q = 0; q < 6 - l; q++) rod([x - 6, .7 + l * 1.15, z + q * 1.35 + l * .65], [x + 6, .7 + l * 1.15, z + q * 1.35 + l * .65], .64, C(['#7d5f3f', '#6b523a', '#8d6c49'][q % 3])); on(24, 0, 8, 0, () => goods(12, 6, 5)); folk(1, 1, 1); for (let k = 0; k < 14; k++) person(r(32, -32), r(26, 16), cols[k % 5]) }); for (const [x, k] of [[-28, 2], [-14, 2], [0, 1], [12, 3], [26, 2]]) raftM(x, 40 + (x % 5), .05, k) }));
  c.block(f.x + n[0] * 82, f.z + n[1] * 82, 74, 108, ry); // open water before the cranes, for the rafts
  // two more ways in from the sea: a gate with a walkway north of the floor, to a small landing with a crane, and one south of it, to the walkway of the houses
  R([[43, -62], [66, -72], [87, -78], [97, -80]], 4.4); R([M0, [20, 10], [18, 24], [19, 34], [20, 43]], 4.4);
  walk(c, [[95, -80], [112, -81], [136, -68]], 3.6); walk(c, [[18, 22], [19, 34], [21, 48], [24, 62]], 3.6);
  for (const [x, z, a] of [[141, -66, 1.1]]) { c.block(x, z, 28, 30, a); c.jobs.push(() => on(x, 0, z, a, () => { box(18, .5, 14, deck, 0, FL - .5, 0); for (const u of [-8, 0, 8]) for (const v of [-6, 6]) cyl(.38, .5, FL + 1, pole, u, -1, v, 7); crane(4, FL, 5, 0, 6); on(0, FL, 0, 0, () => { goods(6, 6, 4); folk(4, 7, 5) }); raftM(-3, 12, 1.62, 2) })) }
  c.set('horn-four-posts', 48, 52, .7, .9, 9, 9, -.5);
  walk(c, [[56, -3], [66, -1], [76, -3]], 4.4); // from the gate to the floor
  walk(c, [[103, -28], [128, -42], [164, -32], [206, -8], head(116, 420, 0, -30)], 3.6); walk(c, [[128, -42], [156, -100], [148, -150]], 3); walk(c, [[71, 31], [76, 54], [96, 70], [60, 92], [22, 92]], 3.2); walk(c, [[24, 62], [22, 92], [10, 130], [0, 180], head(184, 330)], 3.6); walk(c, [[16, 112], [-20, 116], [-54, 130]], 2.8); walk(c, [[96, 70], [104, 104], [90, 140]], 2.8); walk(c, [[104, 104], [142, 120], [184, 124]], 2.8); walk(c, [[60, 92], [56, 130], [70, 168]], 2.8);
  c.houses('water', 84, { area: [[104, -190], [176, -190], [236, -50], [240, 50], [200, 132], [100, 196], [-20, 196], [-90, 160], [-60, 100], [20, 70], [84, 36], [106, -30], [116, -120]], gap: .5, share: [5, 8, 3, 3, 1] });
  c.jobs.push(() => { for (const [x, z, a, k] of [[124, 22, 1.1, 0], [152, 30, .9, 2], [178, 56, 1.3, 1], [180, 96, .4, 0], [130, 176, 2, 1], [200, -130, 1, 0], [-40, 210, .3, 2]]) raftM(x, z, a, k) });
  mudPaint(c, land); paintSlope(c, (x, z, s) => { const d = land(x, z); return d > -4 && d < 14 && s > .4 ? (noise(x / 6, z / 6) > 0 ? '#8d7567' : '#87715f') : null }, 2.2);
  const wood = (x, z) => x < -150 + noise(z / 34, 5) * 40 && land(x, z) > 20; c.thin(7000); c.farm(110, crops, { lot: -.35, ok: (x, z) => land(x, z) > 20 && !wood(x, z) }); c.woods(320, { heap: 9, s: [8, 14], c: ['#3f5a34', '#48663a', '#54703f'], ok: wood }); c.woods(60, { heap: 5, s: [3, 5], ok: (x, z) => land(x, z) > 14 }); reeds(c, sh, { n: 700, a: 0, b: 12, side: 1, h: 3, ok: (x, z) => land(x, z) < 0 && (z < -110 || x < -20) }); c.arms = ['selmarc', '#3a5a3f', -78, 24, 60]; return c;
}

// ---- Ilena: a great island with a forest, stilts all around, and the rock in the mud with its halls
export function ilena() {
  const mk = l => curve([...l, l[0]], 5), isle = mk([[-210, -70], [-160, -150], [-70, -168], [10, -130], [38, -70], [26, -6], [50, 60], [10, 118], [-70, 150], [-150, 128], [-206, 60]]), D = (x, z) => inside(x, z, isle) ? lineD(x, z, isle) : -lineD(x, z, isle), T = [142, 26];
  const c = new City({ ...coastC, size: 262, step: 2.2, seed: 229, hs: .86, h: (x, z) => { const d = D(x, z) + noise(x / 11, z / 11) * 2.4; return d < 0 ? noise(x / 16, z / 16) * .5 - .2 : 9.4 * smooth(d / 12) + smooth((d - 30) / 110) * 12 * (1 + .3 * noise(x / 50, z / 50)) } });
  const R = (p, w, o) => c.street(p, w, o), M0 = [-26, 2], town = c.area = [[-96, -62], [-30, -96], [14, -74], [34, -18], [30, 44], [-4, 82], [-66, 92], [-108, 40]];
  R([M0, [-70, -6], [-120, -30], [-160, -20]], 5, i); R([M0, [-34, -60], [-70, -110]], 4.4, i); R([M0, [-30, 60], [-66, 100]], 4.4, i); R([M0, [4, 10], [24, 12]], 5.4, i);
  c.at(...T, 0, () => cityModel('tide-rock'), 82, 76, 1.5);
  // from the island to the rock, and roads on stilts around the shore
  walk(c, [[24, 12], [60, 30], [94, 10], [T[0] - 3, T[1] - 31]], 3.6); walk(c, [[24, 12], [56, -20], [74, -76], [50, -124], [10, -152]], 3.4); walk(c, [[60, 30], [78, 72], [58, 118], [14, 146], [-40, 172]], 3.4); walk(c, [[74, -76], [122, -96], [176, -104]], 3); walk(c, [[78, 72], [120, 96], [170, 104]], 3);
  square(c, ...M0, .2, 9, 6.5, 6, 3); c.set('school-mere', -96, 44, .4, .58, 19, 19); c.at(-66, -46, .3, scale, 12, 11, .85);
  c.houses('water', 52, { area: [[34, -140], [128, -150], [196, -96], [150, -44], [96, -18], [74, 70], [180, 74], [176, 130], [92, 160], [-30, 196], [-20, 140], [30, 100], [44, 40], [32, -70]], gap: .5, share: [5, 8, 3, 3, 1] });
  lanes(c, { gap: 24, a: .3, warp: 9, w: 3.6, min: 10, area: town }); c.houses('coast', 34, { gap: .3, share: [5, 7, 3, 2, 1] }); c.thin(3700);
  c.jobs.push(() => { for (const [x, z, a, k] of [[206, -20, .4, 0], [196, 44, 2, 1], [120, -130, 1, 0], [70, 180, .3, 2], [-200, 150, 1.2, 1]]) raftM(x, z, a, k) });
  mudPaint(c, D); paintSlope(c, (x, z, s) => { const d = D(x, z); return d > -4 && d < 14 && s > .4 ? (noise(x / 6, z / 6) > 0 ? '#8d7567' : '#87715f') : null }, 2.2);
  const wood = (x, z) => D(x, z) > 14 && !inside(x, z, town); c.woods(420, { heap: 9, s: [7, 12], c: ['#3f5a34', '#48663a', '#54703f'], ok: wood }); c.farm(40, crops, { lot: -.35, ok: (x, z) => D(x, z) > 18 && !wood(x, z) }); reeds(c, isle, { n: 500, a: -14, b: 0, side: 1, h: 3, ok: (x, z) => D(x, z) < 0 && x < 0 }); c.arms = ['ilena', '#2f5a6a', ...M0, 54]; return c;
}

// ---- the other island cities of the Mere: an island, the mud around it, and stilt houses around the shore
const island = (o) => {
  const mk = l => curve([...l, l[0]], 5), isle = mk(o.isle), D = (x, z) => inside(x, z, isle) ? lineD(x, z, isle) : -lineD(x, z, isle);
  const c = new City({ ...coastC, size: 262, step: 2.2, seed: o.seed, hs: .86, h: (x, z) => { const d = D(x, z) + noise(x / 11, z / 11) * 2.4, lake = o.lake ? smooth((o.lake[2] + 12 - Math.hypot(x - o.lake[0], z - o.lake[1])) / 12) : 0; return d < 0 ? noise(x / 16, z / 16) * .5 - .2 : mix(9.4 * smooth(d / 12) + smooth((d - 30) / 110) * o.hill * (1 + .3 * noise(x / 50, z / 50)), 2, lake) }, ...(o.lake ? { lakes: [{ p: Array.from({ length: 24 }, (_, k) => [o.lake[0] + Math.sin(k / 24 * 6.283) * o.lake[2] * (1 + .2 * Math.sin(k)), o.lake[1] + Math.cos(k / 24 * 6.283) * o.lake[2]]), y: 4.6 }] } : {}) });
  const town = c.area = o.town, R = (p, w) => c.street(p, w, i), M0 = o.market;
  for (const p of o.streets) R(p, 4.6); for (const p of o.roads) walk(c, p, 3.4);
  square(c, ...M0, .2, 9, 6.5, 6, 3); o.build(c, D);
  c.houses('water', o.water, { area: o.mud, gap: .5, share: [5, 8, 3, 3, 1] });
  lanes(c, { gap: 24, a: .3, warp: 9, w: 3.6, min: 10, area: town }); c.houses('coast', o.firm, { gap: .3, share: [5, 7, 3, 2, 1] }); c.thin(o.people);
  c.jobs.push(() => { for (const [x, z, a, k] of o.rafts) raftM(x, z, a, k) });
  mudPaint(c, D); paintSlope(c, (x, z, s) => { const d = D(x, z); return d > -4 && d < 14 && s > .4 ? (noise(x / 6, z / 6) > 0 ? '#8d7567' : '#87715f') : null }, 2.2);
  if (o.woods) c.woods(o.woods, { heap: 9, s: [7, 12], c: ['#3f5a34', '#48663a', '#54703f'], ok: (x, z) => D(x, z) > 14 && !inside(x, z, town) });
  c.farm(o.fields, crops, { lot: -.35, ok: (x, z) => D(x, z) > 18 && !(o.lake && Math.hypot(x - o.lake[0], z - o.lake[1]) < o.lake[2] + 10) }); reeds(c, isle, { n: 400, a: -14, b: 0, side: 1, h: 3, ok: (x, z) => D(x, z) < 0 && x < 0 }); if (o.arms) c.arms = [o.arms, o.color, ...M0, 54]; return c;
};

// Madrel: the rocks in the north-west break the waves, and the great levee joins them
export const madrel = () => island({ seed: 233, people: 3850, hill: 8, market: [10, 10], arms: null, color: '#3a5a6a', fields: 30, water: 58, firm: 30,
  isle: [[-70, -50], [-10, -80], [62, -64], [96, -8], [84, 52], [30, 84], [-40, 70], [-80, 14]], town: [[-46, -34], [0, -56], [50, -42], [70, 0], [56, 40], [12, 56], [-30, 44], [-54, 4]],
  streets: [[[10, 10], [-20, -8], [-50, -14]], [[10, 10], [36, -16], [54, -36]], [[10, 10], [24, 40], [20, 56]]],
  roads: [[[20, 60], [22, 92], [12, 130], [-20, 168]], [[72, 20], [104, 26], [140, 20], [178, 34], [214, 70]], [[22, 92], [66, 104], [110, 96], [140, 60], [140, 20]], [[140, 20], [132, -30], [150, -74], [190, -96]]],
  mud: [[40, 70], [100, 40], [210, 40], [220, 120], [80, 160], [-30, 180], [-20, 100], [110, -110], [200, -110], [180, 0], [100, -10]],
  rafts: [[120, 60, .6, 1], [180, -30, 2, 0], [-10, 130, 1.4, 2], [70, 140, .2, 0]],
  build: c => { const p = curve([[-196, 70], [-184, -20], [-148, -96], [-84, -148], [0, -166], [66, -146]], 21); for (let k = 1; k < p.length; k++) { const [a, b] = [p[k - 1], p[k]]; c.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => cityModel('levee', 0, 0, 0, 0, [Math.hypot(b[0] - a[0], b[1] - a[1]) / 23, 1, 1])) }
    c.jobs.push(() => { for (const [x, z, s] of [[-198, 78, 12], [-188, -34, 8], [-120, -128, 10], [4, -170, 9], [78, -142, 13]]) for (let k = 0; k < 5; k++) { const q = s * (1 - k * .14); on(x + r(7, -7), q * .35, z + r(7, -7), r(6.283), () => scaled(0, 0, 0, 0, [q, q * .9, q], () => ball(1, stone, 0, 0, 0))) } });
    walk(c, [[-46, -34], [-84, -80], [-92, -120], [-84, -146]], 3.4) } });

// Porzate: the west side of a large island with a lake; people build rafts on long slips
export const porzate = () => island({ seed: 239, people: 2550, hill: 11, market: [-30, 6], arms: null, color: '#5a6a3a', fields: 50, water: 36, firm: 30, woods: 120, lake: [96, -6, 44],
  isle: [[-80, -70], [0, -130], [130, -140], [220, -50], [210, 80], [110, 150], [0, 130], [-70, 60]], town: [[-66, -50], [-16, -84], [30, -62], [40, -4], [34, 50], [-10, 78], [-56, 40]],
  streets: [[[-30, 6], [-52, -14], [-70, -30]], [[-30, 6], [-2, -30], [20, -56]], [[-30, 6], [-20, 40], [0, 70]], [[-30, 6], [10, 6], [44, -4]]],
  roads: [[[-66, -30], [-96, -50], [-120, -96], [-110, -150], [-70, -180]], [[-96, -50], [-140, -40], [-190, -50]], [[-56, 40], [-84, 70], [-92, 120], [-60, 160], [-10, 190]], [[-84, 70], [-130, 84], [-180, 116]]],
  mud: [[-230, -190], [-40, -200], [-70, -100], [-90, -40], [-80, 50], [-40, 110], [10, 190], [-100, 210], [-230, 150]],
  rafts: [[-190, 20, 1.4, 0], [-170, -110, .4, 2], [-60, 200, 1.8, 1]],
  build: c => { for (const [x, z] of [[-84, -6], [-88, 16], [-86, 38]]) c.at(x, z, -I / 2 + r(.08, -.08), () => cityModel('raft-slip'), 15, 35, .9) } });

// Bosmez: a great island with a forest, and round platforms of stone in the mud, with channels between them
export const bosmez = () => island({ seed: 241, people: 3350, hill: 14, market: [36, -4], arms: 'bosmez', color: '#6a4a2a', fields: 36, water: 30, firm: 30, woods: 420,
  isle: [[-30, -110], [80, -150], [190, -100], [214, 20], [160, 120], [50, 146], [-20, 90], [-40, -20]], town: [[-18, -76], [40, -96], [92, -66], [98, 10], [70, 70], [16, 74], [-22, 30]],
  streets: [[[36, -4], [10, -10], [-26, -14]], [[36, -4], [54, -40], [76, -66]], [[36, -4], [40, 30], [30, 70]]],
  roads: [[[-30, 130], [20, 172], [90, 172], [150, 150]], [[-26, -14], [-60, -10], [-76, 34], [-70, 66]], [[30, 74], [4, 110], [-30, 130]], [[-22, -70], [-52, -100], [-66, -130]]],
  mud: [[-40, -130], [30, -200], [140, -200], [20, -140], [-20, -120], [40, 160], [150, 150], [100, 210], [-20, 200]],
  rafts: [[-170, 10, .3, 1], [-100, 140, 1.2, 0], [40, 190, .8, 2]],
  build: c => { const rings = [[-104, -40, 1.1], [-140, -4, .8], [-100, 22, .75], [-84, 74, 1], [-132, 58, .7], [-82, -140, .85], [-130, -96, 1], [-48, 146, .8]];
    // each platform has its floor at the height of the walkways, and each walkway ends at the rim of a platform
    for (const [x, z, s] of rings) c.at(x, z, r(6.283), () => cityModel('stone-ring', 0, 0, 0, 0, [1, FL / 10.6 / s, 1]), 27 * s, 27 * s, s);
    const rim = (p, q) => { const [x, z, s] = rings[p], d = Math.hypot(q[0] - x, q[1] - z), k = 10.4 * s / d; return [x + (q[0] - x) * k, z + (q[1] - z) * k] };
    for (const [a, b] of [[0, 1], [0, 2], [2, 3], [3, 4], [6, 1], [5, 6], [3, 7]]) { const m = [(rings[a][0] + rings[b][0]) / 2 + 4, (rings[a][1] + rings[b][1]) / 2]; walk(c, [rim(a, m), m, rim(b, m)], 2.6) }
    for (const [a, q] of [[0, [-26, -14]], [3, [-70, 66]], [5, [-66, -130]], [7, [-30, 130]]]) walk(c, [q, [(q[0] + rings[a][0]) / 2, (q[1] + rings[a][1]) / 2], rim(a, q)], 2.6) } });
