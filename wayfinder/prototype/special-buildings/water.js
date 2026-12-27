// PROTOTYPE, never on main. Round 2: harbour of the Mere, house of the public scale, horn of the tide watch.
// The mud is at 0, the high water at 10 m, the floors and the shore at about 12 m. +z looks to the open Mere.
import { P, M, C, on, box, quad, tri, gable, hip, shed, cyl, tube, ring, ball, mound, rod, soup, stilts, ladder, door, win, person, rnd } from './kit.js';
import * as B from './buildings.js';
import * as H from './houses.js';
const { sand, road, wood, beam, cart } = B, { rim, rimCut, rock, rockSlab, rush, plank, deck, pile, fresh, reed, rope, log } = H, F = 12, TOP = 12.35, I = Math.PI;
const cl = ['#8d7567', '#87715f', '#968070'].map(c => M('plaster', c)), grass = C('#8f8c66'), mudM = C('#84725c'), wetM = C('#6c6a5c'), sack = C('#c4ad7c'), ore = M('stone', '#8a4f38'), iron = C('#4b4f55'), bronze = C('#b0854a'), horn = C('#8a5c30');
const people = (...l) => l.forEach(([x, z, y = 0], i) => person(x, z, ['#8d9a83', '#9b4e2c', '#6d7f86', '#7a5236', '#5f6f5a'][i % 5], y));
// ---- the shore: mud, a slope of broken rim stone, the firm ground above
export const coast = (z0 = 0) => {
  const X = [-420, -300, -210], Z = [-420, -260, -160, -100, -64]; for (let x = -150; x <= 150; x += 3) X.push(x); X.push(210, 300, 420); for (let z = -40; z <= 6; z += 2) Z.push(z);
  const h = (x, z) => { const s = -(z - z0) + Math.sin(x * .05) * 1.5 + Math.sin(x * .13 + 1) * 1.1; const t = Math.min(1, Math.max(0, s / 23)); return t >= 1 ? TOP - .1 : t <= 0 ? -.05 : Math.min(TOP - .15, TOP * (t * .8 + .2 * t * t) + (Math.sin(x * .7 + z) + Math.sin(z * 1.1 - x * .4)) * .28 * Math.sin(t * I)) };
  const a = [], b = [], g = [];
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const p = (x, z) => [x, h(x, z), z], q = [p(X[i], Z[j]), p(X[i], Z[j + 1]), p(X[i + 1], Z[j + 1]), p(X[i + 1], Z[j])], y = q.reduce((s, v) => s + v[1], 0) / 4; (y > TOP - .4 ? g : y < 1.2 ? null : (i * 7 + j * 3) % 4 ? a : b)?.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); if (y <= 1.2 && y > 0) b.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]) }
  soup(a, cl[0]); soup(b, cl[1]); soup(g, grass);
};
export const pools = () => { for (const [x, z, r] of [[-34, 26, 11], [30, 38, 14], [6, 60, 9], [-60, 48, 16], [66, 22, 8], [-12, 44, 6]]) { const v = [], q = a => { const k = r * (.75 + .2 * Math.sin(a * 2 + x) + .16 * Math.sin(a * 3 + z)); return [x + Math.cos(a) * k * 1.35, .04, z + Math.sin(a) * k * .7] }; for (let i = 0; i < 26; i++) v.push(x, .04, z, ...q((i + 1) * I / 13), ...q(i * I / 13)); soup(v, wetM) } };
const town = (n, sx = 0) => { for (let i = 0; i < n; i++) { const c = i % 9, w = Math.floor(i / 9); upper([sx - 62 + c * 15.5 + rnd() * 4, -60 - w * 13 - rnd() * 4, (rnd() - .5) * .5, 5.5, 9, rnd() > .45 ? 2 : 1]) } };
const upper = (...l) => l.forEach(([x, z, ry, w = 5.5, d = 9, f = 1], i) => on(x, TOP, z, ry, () => { const h = f > 1 ? 4.2 : 2.6; box(w, h, d, rim); gable(w, d, w * .43, rush, rim, 0, h, 0, .5); door(-w * .2, d / 2 + .03, 0, 0, 1.9); win(w * .24, 1.5, d / 2 + .03, 0, .6, .6); if (f > 1) for (const s of [-1, 1]) win(s * w * .24, 3.6, d / 2 + .03, 0, .6, .7) }));
const lower = (...l) => l.forEach(([x, z, ry, k]) => on(x, 0, z, ry, H.lands[0].v[k].f));
const store = (x, z, L, W, ry = 0) => on(x, TOP, z, ry, () => { box(L, 4.2, W, rim); on(0, 0, 0, P, () => gable(W, L, W * .4, rush, rim, 0, 4.2, 0, .6)); const n = Math.round(L / 7); for (let i = 0; i < n; i++) { const q = -L / 2 + (i + .5) * L / n; box(2.6, 2.7, .14, C('#3b2a1c'), q, 0, W / 2 + .02); box(3.2, .3, .3, rimCut, q, 2.7, W / 2); box(.5, 4.2, .6, rimCut, q + L / n / 2 - .1, 0, W / 2 + .1) } });
// ---- things of the harbour
const floor = (x0, x1, z0, z1, y = F, m = deck) => { const w = x1 - x0, d = z1 - z0, nx = Math.round(w / 4), nz = Math.max(1, Math.round(d / 4)); on((x0 + x1) / 2, 0, (z0 + z1) / 2, 0, () => { box(w, .35, d, m, 0, y); for (let i = 0; i <= nx; i++) { const x = -w / 2 + .3 + i * (w - .6) / nx; for (let j = 0; j <= nz; j++) cyl(.24, .34, y, pile, x, 0, -d / 2 + .3 + j * (d - .6) / nz, 8); if (i < nx && y > 5) { const q = -w / 2 + .3 + (i + 1) * (w - .6) / nx; rod([x, i % 2 ? 1.5 : y - 1.5, d / 2 - .3], [q, i % 2 ? y - 1.5 : 1.5, d / 2 - .3], .12, pile) } } }) };
// a post with an arm, and a wheel in which people walk
const crane = (x, z, ry, y = F + .35, drop = 3) => on(x, y, z, ry, () => {
  cyl(.3, .38, 5.4, pile, 0, 0, 0, 10); rod([0, 5.1, -2.6], [0, 6.7, 6.2], .2, beam); rod([0, 2.6, .2], [0, 5.9, 3.4], .15, beam); for (const s of [-1, 1]) rod([0, 4.6, 0], [s * 2, .1, -2.4], .13, beam);
  const c = [0, 1.75, -2.5], R = 1.65; for (const s of [-.62, .62]) for (let i = 0; i < 12; i++) { const a = i * I / 6, b = a + I / 6, p = q => [c[0] + s, c[1] + R * Math.cos(q), c[2] + R * Math.sin(q)]; rod(p(a), p(b), .07, beam); if (i % 3 == 0) rod([s, c[1], c[2]], p(a), .05, beam) } for (let i = 0; i < 18; i++) { const a = i * I / 9; rod([-.62, c[1] + R * Math.cos(a), c[2] + R * Math.sin(a)], [.62, c[1] + R * Math.cos(a), c[2] + R * Math.sin(a)], .07, plank) }
  person(0, c[2], '#8d9a83', .2, null); rod([0, c[1] + R, c[2]], [0, 6.75, 6.1], .035, rope); rod([0, 6.7, 6.1], [0, 6.7 - drop, 6.1], .035, rope); box(1.5, 1, 1.5, sack, 0, 5.7 - drop, 6.1); for (const s of [-1, 1]) rod([s * .7, 6.7 - drop, 6.1], [0, 7.5 - drop, 6.1], .03, rope) });
const goods = (x, z, k, y = F + .35) => on(x, y, z, .15, () => { if (k == 'ore') for (const [a, b] of [[0, 0], [1.5, .3], [.6, 1.3]]) mound2(a, b, ore, .9); if (k == 'sack') for (let i = 0; i < 9; i++) box(1, .5, .7, sack, (i % 3) * 1.1, i > 5 ? .5 : 0, i > 5 ? .4 : Math.floor(i / 3) * .8, .1 * (i % 2)); if (k == 'log') H.stack(0, 0, H.pile); if (k == 'box') for (const [a, h, b] of [[0, 0, 0], [1.1, 0, .2], [.4, .9, .1], [2.3, 0, 0]]) box(.95, .9, .95, wood, a, h, b, .1 * a) });
const mound2 = (x, z, m, r = .8) => on(x, 0, z, 0, () => mound(r, r * .8, r, m, 0, 0));
const raft = (x, z, ry, k, w = 5, d = 9) => on(x, 0, z, ry, () => { for (let i = 0; i < w / .5; i++) rod([-w / 2 + .25 + i * .5, .28, -d / 2 + (i % 3) * .2], [-w / 2 + .25 + i * .5, .28, d / 2 - (i % 2) * .3], .27, H.pile); for (const q of [-.36, 0, .36]) box(w + .2, .16, .4, beam, 0, .52, q * d); if (k) { goods(-1.4, -1.6, k, .6); goods(-1.2, 1.4, k, .6) } person(w * .36, d * .4, '#8d9a83', .6); rod([w * .36 + .4, .6, d * .4], [w * .36 + .9, 5, d * .4 - .3], .05, beam) });
const post = (x, z, h = 13.6) => cyl(.26, .36, h, H.pile, x, 0, z, 9);
// a road of logs on the slope, from the top (x0) down to the mud (x1)
const slope = (x0, x1, z0 = 0, w = 5) => { const n = Math.round(Math.abs(x1 - x0) / .62), hz = t => z0 - 23 * (1 - t) - 1.2; for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = TOP * (1 - t) + .25, z = hz(t) * .82; rod([x, y, z - w / 2], [x, y, z + w / 2], .3, log) } for (const s of [-1, 1]) rod([x0, TOP + .1, hz(0) * .82 + s * w * .42], [x1, .1, hz(1) * .82 + s * w * .42], .22, beam); for (let i = 1; i < n; i += 7) for (const s of [-1, 1]) { const t = i / n, x = x0 + (x1 - x0) * t; cyl(.2, .26, TOP * (1 - t) + .4, pile, x, 0, hz(t) * .82 + s * w * .42, 7) } };
const stairs = (x, z0, z1, y0, y1, w = 2.4, m = plank) => { const n = Math.ceil(Math.abs(y1 - y0) / .32); for (let i = 0; i < n; i++) { const t = (i + .5) / n; box(w, .14, Math.abs(z1 - z0) / n + .12, m, x, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t) } for (const s of [-1, 1]) rod([x + s * w / 2, y0, z0], [x + s * w / 2, y1, z1], .13, beam) };
const jetty = (x0, x1, z, w = 3) => { on(0, 0, z, 0, () => { box(x1 - x0, .3, w, deck, (x0 + x1) / 2, F); for (let x = x0 + 1.5; x < x1; x += 4) for (const s of [-1, 1]) cyl(.2, .28, F, pile, x, 0, s * (w / 2 - .25), 8) }) };
const market = (...l) => l.forEach(([x, z], i) => on(x, 0, z, i * .4, () => { box(2.6, .1, 1.7, wood, 0, .06); goods(-1, -.4, ['sack', 'box', 'ore', 'box'][i % 4], .16); person(1.7, .8, '#8d9a83'); person(-.2, 1.7, ['#9b4e2c', '#7a5236'][i % 2]); if (i % 2) H.awning(0, .1, 0, 3, 2.2, 2.1) }));

// ---- 1 harbour
function longFloor() {
  coast(); pools(); town(27); floor(-30, 30, -17, 4); slope(33, 82); store(-15, -31, 26, 9); store(17, -31, 26, 9);
  for (const x of [-22, -2, 18]) crane(x, .6, 0); for (const [x, z, k] of [[-28, -4, 'sack'], [-14, -5, 'log'], [-8.5, -2, 'box'], [6, -4, 'ore'], [11, -1.4, 'ore'], [24, -5, 'sack']]) goods(x, z, k);
  for (let x = -29.5; x < 30; x += 8.4) post(x, 4.5); people([-18, -1, F + .35], [-6, .6, F + .35], [3, -8, F + .35], [14, -3, F + .35], [22, -9, F + .35], [-24, -11, F + .35]); cart(-3, -12, .2, F + .35); cart(10, -14, P, F + .35); cart(26, -12, 1.2, F + .35);
  upper([-44, -36, .2, 5.5, 9, 2], [-54, -44, .1], [40, -40, -.3, 5.5, 9, 2], [51, -46, .2], [-31, -52, 0, 5.5, 9, 2], [-4, -52, .1], [22, -54, -.1, 5.5, 9, 2]); jetty(-58, -30, -4); lower([-48, 4.5, 0, 1], [-66, -1, .3, 0]);
}
const longRafts = () => { raft(-22, 11, .05, 'sack'); raft(-13.5, 10, 0, 'log'); raft(-2, 11, -.04, ''); raft(7, 10, .06, 'box'); raft(18, 11, 0, 'ore'); raft(27, 10.5, .03, ''); raft(-6, 34, .7, 'sack'); raft(36, 30, -.6, 'log') };
function twoArms() {
  coast(); pools(); town(27); floor(-30, 30, -17, -5); floor(-30, -20, -5, 38); floor(20, 30, -5, 38); store(0, -31, 40, 10); slope(33, 82);
  crane(-22, 8, P * .98); crane(22, 24, -P); crane(-6, -8.6, 0); for (const [x, z] of [[-19.6, 2], [-19.6, 14], [-19.6, 26], [-19.6, 37.6], [19.6, 2], [19.6, 14], [19.6, 26], [19.6, 37.6], [-8, -4.6], [8, -4.6]]) post(x, z);
  for (const [x, z, k] of [[-28.6, 0, 'log'], [-28.6, 14, 'sack'], [-28.6, 28, 'box'], [26, 4, 'ore'], [26, 14, 'ore'], [26, 30, 'sack'], [6, -9, 'box']]) goods(x, z, k); people([-24, 20, F + .35], [-23, 31, F + .35], [24, 10, F + .35], [23, 33, F + .35], [2, -8, F + .35], [12, -11, F + .35]); cart(-25, 5, 0, F + .35); cart(24, 19, .1, F + .35); cart(-14, -11, P, F + .35);
  upper([-44, -36, .2, 5.5, 9, 2], [44, -38, -.2, 5.5, 9, 2], [-34, -50, 0], [-8, -54, .1, 5.5, 9, 2], [18, -54, -.1], [54, -48, .2]); jetty(-58, -30, -10); lower([-46, 0, 0, 1], [-60, 0, 0, 0]);
}
const armRafts = () => { raft(-14, 5, .02, 'sack'); raft(-14, 17, 0, ''); raft(14, 8, .04, 'ore'); raft(14, 21, 0, 'ore'); raft(-5, 1.4, P, 'box'); raft(0, 33, .1, 'log'); raft(4, 58, .5, 'sack'); };
function threeSteps() {
  coast(); pools(); town(27); floor(-24, 24, -17, -4); floor(-24, 24, -4, 5, 8); floor(-24, 24, 5, 13, 4); store(0, -31, 34, 9);
  stairs(-15, -4, 2, F + .35, 8.35); stairs(15, -4, 2, F + .35, 8.35); stairs(-5, 5, 10, 8.35, 4.35); stairs(8, 5, 10, 8.35, 4.35); stairs(0, 13, 18.6, 4.35, 0, 4);
  crane(-20, -7, 0, F + .35, 5); crane(4, -7, 0, F + .35, 5); for (const [x, z, k, y] of [[-10, -8, 'sack'], [12, -9, 'box'], [20, -10, 'ore']]) goods(x, z, k, y);
  for (let x = -23.6; x < 24; x += 9.4) { post(x, 13.4, 6); post(x, 5.4, 9.4) } people([-2, -8, F + .35], [16, -6, F + .35]); cart(-14, -12, P, F + .35);
  slope(27, 74); upper([-34, -34, .2, 5.5, 9, 2], [34, -38, -.2, 5.5, 9, 2], [-14, -52, 0, 5.5, 9, 2], [10, -52, .1], [-44, -48, .2]); jetty(-54, -24, -8); lower([-42, 2, 0, 1], [-58, 1, .2, 0]);
}
const stepRafts = () => { raft(-20, 1.4, 0, 'box'); raft(-9, 1.6, .05, ''); raft(4, 1.2, 0, 'sack'); raft(21, 1.4, .04, 'ore'); raft(28, 34, .5, 'log'); raft(-20, 40, -.4, 'ore') };
const stepLow = () => { raft(-17, 19, 0, 'box'); raft(-8, 20, .05, ''); raft(14, 19, 0, 'sack'); raft(-26, 40, -.4, 'ore'); for (const [x, z, k, y] of [[-21, -1, 'log', 8.35], [20, 0, 'sack', 8.35], [-20, 8, 'box', 4.35], [14, 8, 'box', 4.35]]) goods(x, z, k, y); people([-8, 1, 8.35], [2, 2, 8.35], [11, 3, 8.35], [-12, 9, 4.35], [2, 9, 4.35], [0, 15, 2.6]); market([-4, 28], [10, 27], [24, 26], [34, 18]) };
function smallLanding() {
  coast(); pools(); town(27); floor(-10, 10, -17, 3); store(0, -30, 16, 8); crane(5, -.6, 0); jetty(-70, -10, -1.4, 3.4); jetty(10, 70, -1.4, 3.4); goods(-8, -2, 'box'); goods(-7, -8, 'sack'); goods(5, -9, 'log'); for (const x of [-9.6, -1, 9.6]) post(x, 3.4);
  people([-3, 0, F + .35], [-1, -6, F + .35], [26, -1.4, F + .3], [-34, -1.6, F + .3]); cart(0, -12, .2, F + .35); ladder(-4, 7, 3.4, F); upper([-20, -34, .3, 5.5, 9, 2], [20, -35, -.3], [-8, -46, 0], [12, -50, .1, 5.5, 9, 2]); lower([-32, 6.4, 0, 0], [30, 6.8, 0, 2], [-52, 7, .1, 1]);
}
const smallRafts = () => { raft(5, 9.4, .05, 'sack'); raft(-5, 11, -.04, 'box'); raft(20, 30, .6, '') };

// ---- 2 house of the public scale. A beam with two plates; half of the weights lies on each side
const balance = (y, w = 2.6, h = 2.4, r = .55) => { for (const s of [-1, 1]) { rod([s * w / 2, y + h - s * .14, 0], [s * w / 2 - r, y + .95 - s * .14, 0], .025, bronze); rod([s * w / 2, y + h - s * .14, 0], [s * w / 2 + r, y + .95 - s * .14, 0], .025, bronze); cyl(r, r * .8, .12, bronze, s * w / 2, y + .85 - s * .14, 0, 18); } rod([-w / 2, y + h + .14, 0], [w / 2, y + h - .14, 0], .08, bronze); ball(.16, bronze, 0, y + h, 0); rod([0, y + h, 0], [0, y + h + 1.1, 0], .05, iron); for (let i = 0; i < 3; i++) cyl(.12 + i * .04, .14 + i * .04, .2 + i * .06, bronze, -w / 2 - .2 + i * .22, y + 1.1, .1, 10); mound3(w / 2, y + .84, 0) };
const mound3 = (x, y, z) => on(x, y, z, 0, () => mound(.38, .3, .38, C('#cfd3d4'), 0, 0));
const chest = (x, y, z, ry, m) => on(x, y, z, ry, () => { box(1.3, .7, .75, m); box(1.36, .16, .8, iron, 0, .5); box(.2, .24, .08, bronze, 0, .42, .42) });
// the place: the firm ground ends at z = 0 (stone wall), the stilts start there
const edge = () => { coast(20); on(0, 0, 0, 0, () => { box(26, TOP, 9, rim, 0, 0, -4.5); box(26, .3, 9.4, rimCut, 0, TOP - .25, -4.5) }); floor(-13, 13, 0, 12) };
const FL = F + .36;
function halfHalf() {
  edge(); on(0, FL, 0, 0, () => {
    const h = 3; for (const s of [-1, 1]) { box(.6, h, 2.2, rimCut, s * 3.7, 0, -2.9); box(.25, h, 2.2, plank, s * 3.85, 0, 2.9); rod([s * 3.8, h - .15, -2], [s * 3.8, h - .15, 2], .14, beam); quad([[s * 4, 3, -1.8], [s * 4, 3, 1.8], [s * 5.7, 2.5, 1.8], [s * 5.7, 2.5, -1.8]], plank); for (const z of [-1.7, 1.7]) rod([s * 4, 1.7, z], [s * 5.6, 2.5, z], .05, beam); box(.3, .9, 3.6, s ? beam : beam, s * 3.8, 0, 0) }
    box(2.8, h, .6, rimCut, -2.6, 0, -3.7); box(2.8, h, .6, rimCut, 2.6, 0, -3.7); box(2.4, .8, .6, rimCut, 0, 2.2, -3.7); box(2.8, h, .25, plank, -2.6, 0, 3.87); box(2.8, h, .25, plank, 2.6, 0, 3.87); box(2.4, .8, .25, plank, 0, 2.2, 3.87);
    gable(8, 4, 2.6, rush, rimCut, 0, h, -2, .5); gable(8, 4, 2.6, reed, plank, 0, h, 2.02, .5); balance(0); rod([-3.3, 3.25, 0], [3.3, 3.25, 0], .13, beam); chest(-2.6, 0, -2.6, 0, rockSlab); chest(2.6, 0, 2.6, I, wood); person(-.9, -1.5, '#9b4e2c'); person(1, 1.4, '#8d9a83');
    people([5.6, 2.8], [6.4, 3.6], [5.6, -3], [-6, .8], [-6.6, -1]); person(.4, 6, '#8d9a83'); person(-.5, -6.4, '#9b4e2c') }); near();
}
const near = () => { upper([-22, -14, .3, 5.5, 9, 2], [21, -15, -.25], [-6, -22, 0, 5.5, 9, 2], [9, -24, .1]); jetty(-46, -13, 8); jetty(13, 46, 8); lower([-26, 16, 0, 0], [27, 16.4, 0, 1]) };
function twoHouses() {
  edge(); on(0, FL, 0, 0, () => {
    on(0, 0, -4.6, 0, () => { box(5, 2.7, 4, rimCut); door(0, 2.04, 0, 0, 1.9); win(-1.7, 1.5, 2.04, 0, .6, .6); box(.8, 5.8, .8, rimCut, 1.9, 0, -1.4) }); on(0, 0, 4.6, 0, () => { box(5, 2.7, 4, plank); door(0, -2.04, 0, 0, 1.9); win(1.7, 1.5, -2.04, 0, .6, .6); win(-1.2, 1.5, 2.04); win(1.2, 1.5, 2.04) });
    gable(6, 13.2, 1.9, reed, plank, 0, 2.75, 0, .6); for (const s of [-1, 1]) for (const z of [-2.5, 0, 2.5]) box(.26, 2.75, .26, beam, s * 2.9, 0, z); rod([-2.9, 2.75, 0], [2.9, 2.75, 0], .13, beam); balance(0); chest(-1.6, 0, -2, 0, rockSlab); chest(1.6, 0, 2, I, wood); person(-1, -1.2, '#9b4e2c'); person(1, 1.2, '#8d9a83');
    people([4.4, 2.9], [5.4, 3.4], [4.8, -3], [-4.6, .6], [-5.2, -1.2], [8, 5]); cart(7.4, -5.4, .3) }); near();
}
function heavyScale() { // for ore and wood: the plates carry a whole cart
  edge(); on(0, FL, 0, 0, () => {
    for (const s of [-1, 1]) for (const z of [-4, 4]) { box(.5, 5.4, .5, z < 0 ? rimCut : pile, s * 5, 0, z); rod([s * 5, 3.8, z], [s * 3.4, 5.3, z], .14, beam); rod([s * 5, 3.8, z], [s * 5, 5.3, z * .6], .14, beam) } hip(10.6, 9, 2.8, reed, 0, 5.4, 0, .9); for (const z of [-.5, .5]) rod([-5, 5.5, z], [5, 5.5, z], .2, beam);
    const y = 4.2, w = 5.6; rod([-w / 2, y + .16, 0], [w / 2, y - .16, 0], .2, beam); ball(.3, iron, 0, y, 0); rod([0, y, 0], [0, 5.6, 0], .09, iron); for (const s of [-1, 1]) { const q = .32 - s * .16; box(2.3, .18, 2.3, wood, s * w / 2, q); for (const a of [-1, 1]) for (const b of [-1, 1]) rod([s * w / 2 + a * 1.1, q + .1, b * 1.1], [s * w / 2, y - s * .16, 0], .04, rope) }
    for (const [a, b] of [[-.5, -.3], [.5, .2], [0, .6]]) on(2.8 + a, .3, b, 0, () => mound(.6, .7, .6, ore, 0, 0)); for (const [a, b, r] of [[-3.3, -.4, .4], [-2.5, .1, .45], [-2.9, .7, .35]]) { box(r * 1.5, r * 1.4, r * 1.5, rimCut, a, .66, b); arch2(a, .66 + r * 1.4, b) }
    for (let i = 0; i < 4; i++) { box(.6, .5, .6, rimCut, -4.2 + i * .9, 0, -3.6); arch2(-4.2 + i * .9, .5, -3.6); box(.6, .5, .6, rimCut, 1.4 + i * .9, 0, 3.6); arch2(1.4 + i * .9, .5, 3.6) } person(-1.3, -1.6, '#9b4e2c'); person(1.2, 1.7, '#8d9a83'); people([6.6, 1], [7.2, -1], [-6.6, .4], [6.2, 4.6]); cart(8.6, 3, .2); cart(-8, -4, 1.2) }); near();
}
const arch2 = (x, y, z) => { rod([x - .12, y, z], [x - .12, y + .18, z], .03, iron); rod([x + .12, y, z], [x + .12, y + .18, z], .03, iron); rod([x - .12, y + .18, z], [x + .12, y + .18, z], .03, iron) };
function leanScale() { // small harbour: it leans on the store
  edge(); on(0, TOP, 0, 0, () => { box(16, 4.2, 7, rim, 0, 0, -4.6); on(0, 0, -4.6, P, () => gable(7, 16, 2.8, rush, rim, 0, 4.2, 0, .6)); box(2.6, 2.7, .14, C('#3b2a1c'), -5, 0, -1.02); door(2.6, -1.02, 0, 0, 2) });
  on(2, FL, 1.4, 0, () => { shed2(4.4); for (const s of [-1, 1]) { box(.2, .9, 4, plank, s * 2.7, 0, .2); box(.24, 2.6, .24, beam, s * 2.7, 0, 2.4); box(.24, 3.2, .24, beam, s * 2.7, 0, -1.8) } box(1.7, 2.3, .2, plank, -1.9, 0, 2.4); box(1.7, 2.3, .2, plank, 1.9, 0, 2.4); quad([[-1, 2.35, 2.5], [1, 2.35, 2.5], [1, 2.1, 4], [-1, 2.1, 4]], plank); balance(0, 2.2, 2); rod([-2.7, 2.95, 0], [2.7, 2.95, 0], .12, beam); chest(-1.9, 0, -1.6, 0, rockSlab); chest(2, 0, 1.8, I, wood); person(-.8, -1.1, '#9b4e2c'); person(.7, 1.3, '#8d9a83'); people([4, 1.2], [4.6, -.2], [-4, .8], [-.4, 5.4]) }); near();
}
const shed2 = w => { for (const t of [0, .22]) quad([[-3.3, 3.5 + t, -2.4], [3.3, 3.5 + t, -2.4], [3.3, 2.35 + t, 3.4], [-3.3, 2.35 + t, 3.4]], reed); quad([[-3.3, 2.35, 3.4], [3.3, 2.35, 3.4], [3.3, 2.57, 3.4], [-3.3, 2.57, 3.4]], reed); for (const s of [-1, 1]) quad([[s * 3.3, 3.5, -2.4], [s * 3.3, 2.35, 3.4], [s * 3.3, 2.57, 3.4], [s * 3.3, 3.72, -2.4]], reed) };

// ---- 3 horn of the tide watch: a horn of wood, 4 m long, on a stand that turns
const theHorn = (y = 0, ry = 0, L = 4) => on(0, y, 0, ry, () => { const n = 14; for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, f = q => [0, 1.35 - .75 * Math.sin(q * 2.2) * (1 - q) + q * q * .5, -L * .32 + q * L]; rod(f(t), f(u), .05 + .16 * t * t, i % 4 == 3 ? rope : horn) } lieCone(L); cyl(.07, .1, 1.05, beam, 0, 0, .5, 8); for (const s of [-1, 1]) rod([0, .6, .5], [s * .5, 0, .9], .05, beam); });
const lieCone = L => { for (let i = 0; i < 14; i++) { const a = i * I / 7, b = a + I / 7, p = (q, r, z, y) => [r * Math.cos(q), y + r * Math.sin(q), z]; quad([p(a, .2, L * .66, 1.8), p(b, .2, L * .66, 1.8), p(b, .52, L * .86, 2.05), p(a, .52, L * .86, 2.05)], horn) } };
const roofed = (y, w = 4.2, h = 2.4) => { for (const a of [-1, 1]) for (const b of [-1, 1]) box(.2, h, .2, beam, a * (w / 2 - .2), y, b * (w / 2 - .2)); hip(w, w, 1.1, reed, 0, y + h, 0, .7) };
const village = () => { pools(); jetty(-46, 0, 0, 2.8); on(-24, 0, 0, 0, () => on(0, 0, 0, P, () => jetty(-26, 26, 0, 2.6))); lower([-12, -11, 0, 1], [-14, 11.4, I, 0], [-34, -11, 0, 2], [-35, 11, I, 1], [-13, -28, .1, 0], [-36, -27, 0, 4], [-36, 27, I, 0], [-12, 28, I, 3]) };
function fourPosts() {
  village(); const Y = 17; for (const a of [-1, 1]) for (const b of [-1, 1]) { rod([3.2 + a * 3, 0, b * 3], [3.2 + a * 2, Y + .1, b * 2], .3, pile) } for (const y of [4, 9, 13.8]) { const k = 3 - y / Y, g = [[-k, -k], [k, -k], [k, k], [-k, k]]; for (let i = 0; i < 4; i++) { const p = g[i], q = g[(i + 1) % 4]; rod([3.2 + p[0], y, p[1]], [3.2 + q[0], y + (y < 13 ? 3.4 : 0), q[1]], .13, pile) } }
  box(3, .3, 6, deck, .3, F); on(3.2, 0, 0, 0, () => { box(4.8, .3, 4.8, deck, 0, Y); roofed(Y + .3); on(.3, 0, 0, P, () => theHorn(Y + .3)); person(-1.4, .6, '#8d9a83', Y + .3); H.rail(-2.3, 2.3, 2.3, 2.3, Y + .3); H.rail(-2.3, -2.3, 2.3, -2.3, Y + .3); H.rail(2.3, -2.3, 2.3, 2.3, Y + .3) }); on(-.2, F + .3, 0, P, () => ladder(-1.6, -.4, 1.2, 4.9)); person(-3, .5, '#7a5236', F + .3);
}
function oneTrunk() {
  village(); const Y = 17.4; on(3.4, 0, 0, 0, () => { cyl(.42, .8, 20.4, H.bark, 0, 0, 0, 12); for (let i = 0; i < 3; i++) { const a = i * I * 2 / 3 + .5; rod([Math.cos(a) * 9, .2, Math.sin(a) * 9], [0, Y - .6, 0], .06, rope); cyl(.2, .26, 1.1, pile, Math.cos(a) * 9, 0, Math.sin(a) * 9, 8) } H.disk && cyl(2.3, 2.1, .3, deck, 0, Y, 0, 20); for (let i = 0; i < 6; i++) { const a = i * I / 3; rod([.4 * Math.cos(a), Y - 2, .4 * Math.sin(a)], [2 * Math.cos(a), Y, 2 * Math.sin(a)], .1, beam) } for (let i = 0; i < 16; i++) { const a = i * I / 8, b = a + I / 8; if (i != 8 && i != 7) rod([2.2 * Math.cos(a), Y + 1.1, 2.2 * Math.sin(a)], [2.2 * Math.cos(b), Y + 1.1, 2.2 * Math.sin(b)], .05, beam); rod([2.2 * Math.cos(a), Y + .3, 2.2 * Math.sin(a)], [2.2 * Math.cos(a), Y + 1.1, 2.2 * Math.sin(a)], .04, beam) } cyl(.1, 2.7, 1.3, reed, 0, Y + 2.7, 0, 18, true); on(0, 0, 1.15, P, () => theHorn(Y + .3, 0, 3.6)); person(-1.2, .9, '#8d9a83', Y + .3); for (let y = F + .8; y < Y; y += .5) rod([-.75, y, -.35], [-.2, y, .75], .06, beam) }); box(5, .3, 5, deck, 1.4, F); for (const [a, b] of [[-.8, -2.2], [-.8, 2.2], [3.6, -2.2], [3.6, 2.2]]) cyl(.2, .28, F, pile, a, 0, b, 8); person(-2, .8, '#7a5236', F + .3);
}
function onRock() {
  village(); on(9, 0, 0, 0, () => { const pts = 9, R = [[7, 0], [6, 5], [5, 10], [4.1, 14]]; const p = (i, k) => { const a = i * I * 2 / pts, r = R[k][0] * (1 + .16 * Math.sin(i * 2.7 + k)); return [Math.cos(a) * r, R[k][1], Math.sin(a) * r] }; for (let k = 0; k < 3; k++) for (let i = 0; i < pts; i++) quad([p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)], cl[(i * 2 + k) % 3]); for (let i = 0; i < pts; i++) tri([[0, 14, 0], p(i, 3), p(i + 1, 3)], cl[2]); for (const [x, z, r] of [[7, 5, 1.6], [-6, 6, 1.3], [5, -7, 1.8]]) mound(r, r * .7, r * 1.2, cl[1], x, z);
    on(-1.4, 14, -.4, 0, () => { box(2.6, 2.1, 3.4, rim); gable(2.6, 3.4, 1, rockSlab, rim, 0, 2.1, 0, .3, .2); door(0, 1.73, 0, 0, 1.7, .9); win(1.32, 1.3, 0, P, .5, .5) }); on(1.6, 14, 1, P, () => theHorn(0)); person(.4, 2, '#8d9a83', 14); rod([2.6, 14, -2], [2.6, 17, -2], .1, beam); box(.4, .6, .4, H.glow, 2.6, 16.4, -2) });
  jetty(0, 4.6, 0, 2.4); on(4.6, 0, 0, P, () => stairs(0, -.4, 2, F + .2, 14, 1.8)); person(-3, .5, '#7a5236', F + .3);
}
function onStore() { // coast: the shore is high already
  edge(); on(0, TOP, 0, 0, () => { box(16, 4.2, 7, rim, 0, 0, -4.6); on(0, 0, -4.6, P, () => gable(7, 16, 2.8, rush, rim, 0, 4.2, 0, .6)); for (const x of [-5, 0, 5]) box(2.6, 2.7, .14, C('#3b2a1c'), x, 0, -1.02) });
  on(5.6, TOP, -4.6, 0, () => { const y = 6.6; for (const a of [-1, 1]) for (const b of [-1, 1]) box(.26, y - 3.6, .26, beam, a * 2, 3.6, b * 1.9); box(4.6, .28, 4.4, deck, 0, y); roofed(y + .28); theHorn(y + .28, 0, 4); person(-1.2, .6, '#8d9a83', y + .28); H.rail(-2.2, 2.1, 2.2, 2.1, y + .28); H.rail(2.2, -2.1, 2.2, 2.1, y + .28); on(5.2, 0, 0, P, () => ladder(0, .4, -2.7, y)) });
  near(); goods(-9, 4, 'sack', FL); goods(6, 7, 'box', FL); people([0, 5, FL], [-4, 8, FL]); on(0, 0, 12, 0, () => ladder(-4, 3.6, .4, F)); 
}
const c = (n, size, why, f, high, low, dist, az, o = {}) => ({ n, size, why, f, high, low, dist, az, mud: true, tide: 1, y: 8, pol: 1.24, ...o });
const mk = (...l) => () => market(...l), mk2 = (f, ...l) => () => { f(); market(...l) }, leave = () => { market([22, 14], [30, 8]); people([12, 6], [16, 10], [10, -4], [18, -8], [26, -4], [33, 2], [14, 3]) };
export const water = [
  ['harbour', 'Harbour of the Mere', [
    c('One long floor', 'Floor 60 × 21 m, 12 m above the mud', 'Rafts load only while the water is high, about one day in two. So the floor is long, and six rafts load at the same time. At low water, carts go down to the mud on a road of logs.', longFloor, longRafts, mk2(longRafts, [-20, 22], [-8, 28], [6, 24], [18, 30], [32, 20], [44, 28]), 128, .42),
    c('Two arms', 'Arms 43 m long, 40 m of water between them', 'For a shore with much wind. The waves throw a raft against the posts. Between the arms the water is calm.', twoArms, armRafts, mk2(armRafts, [0, 46], [12, 50], [-14, 48], [40, 30], [52, 24]), 142, .5),
    c('Three floors', 'Floors at 12, 8 and 4 m, 48 m long', 'The water needs many hours to come and to go. The lower floors load first and last, so a crew works longer. At low water they are the stair to the market.', threeSteps, stepRafts, stepLow, 112, .46),
    c('Small landing place', 'Floor 20 × 20 m', 'Few rafts come. One crane is enough, and the wooden road of the shore goes across the floor.', smallLanding, smallRafts, mk2(smallRafts, [-12, 18], [2, 22], [14, 18]), 84, .42)]],
  ['scale', 'House of the public scale', [
    c('Half stone, half planks', '8 × 8 m', 'It stands where the firm ground ends. The stone half belongs to the town and the half of planks to the people of the water. The sides are open, so everybody can see the scale. Shutters close it when the wind blows, because wind moves the plates.', halfHalf, null, null, 19, 1.36, { y: 13.8, pol: 1.42 }),
    c('Two houses, one roof', '6 × 13 m', 'Each keeper lives in one of the two houses, so nobody touches the scale at night. It hangs between them.', twoHouses, null, null, 21, 1.3, { y: 13.8, pol: 1.42 }),
    c('Scale for heavy loads', 'Roof 10 × 9 m, beam 5.6 m', 'Where ore and metal are the trade. The plates carry the load of a whole cart, and the weights are stones with rings. They are too heavy to steal, so the place has no walls.', heavyScale, null, null, 32, .42, { y: 14.6, pol: 1.4 }),
    c('Beside the store', '5.5 × 5 m', 'A small harbour weighs little. The roof leans on the wall of the store, and this wall keeps the wind away.', leanScale, null, null, 24, .62, { y: 14, pol: 1.38 })]],
  ['horn', 'Horn of the tide watch', [
    c('Four posts', 'Floor 17 m above the mud', 'It stands at the end of the last road. From here the watch sees over all roofs, and nothing stops the sound. The horn is of wood and 4 m long, because a long horn has a deep sound that goes far.', fourPosts, null, leave, 50, .5, { y: 11, low1: 1, pol: 1.28 }),
    c('One trunk', 'Floor 17 m above the mud', 'The stilt borer eats each post. One thick trunk is quicker to replace than four posts. Three ropes hold it against the wind.', oneTrunk, null, leave, 50, .5, { y: 11, low1: 1, pol: 1.28 }),
    c('On a rock', 'Rock 14 m high', 'For a town near a small island. No borer eats stone, so this is the oldest place of the town.', onRock, null, leave, 50, .5, { y: 11, low1: 1, pol: 1.28 }),
    c('On the store', 'Floor 19 m above the mud', 'For the coast. The shore is high already, so a few short posts on the roof are enough. The people of the mud market hear it.', onStore, null, mk([-6, 26], [8, 28], [20, 22], [-20, 24]), 50, .5, { y: 13, low1: 1 })]],
];
