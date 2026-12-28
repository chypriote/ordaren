// One duel, move by move: key poses in the stance of each school -> smooth curves -> one pose for each 1/60 second.
// The ten exchanges are the example "Two good fighters" from the proposal of the moves. x left, z to the enemy, metres; blade directions need no unit length.
import { topple } from './fall.js'; import * as T from '../lib/three.min.js';
import { solve, BONES, B } from './body.js'; import { settle } from './settle.js'; import { depths } from './hull.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180;
export const FPS = 60, BLADE = [.16, 1.2], GRAVITY = 5.9;
// stances: p hips, y turn of the hips, tw turn of the chest, ln lean, L/R feet [x,z,turn], h hand, d blade, o free hand, oc open hand
export const S = {
  salute: { p: [0, .985, 0], y: 0, tw: 0, ln: -1, L: [.11, .0, 14], R: [-.11, 0, -14], h: [-.1, 1.27, .3], d: [.02, 1, .04], two: 0, o: [.3, .92, .06], oc: .5 },
  wood: { p: [0, .955, -.06], y: -34, tw: -8, ln: -2, L: [.09, .27, 0], R: [-.13, -.28, -58], h: [-.33, 1.68, -.06], d: [.3, .8, -.52], two: 0, o: [.2, 1.32, .44], oc: .9 },
  fire: { p: [0, .83, .1], y: -30, tw: -6, ln: 15, L: [.1, .42, -2], R: [-.13, -.44, -52], h: [-.27, 1.0, .14], d: [.2, .42, .9], two: 0, o: [.2, 1.14, .46], oc: .7 },
  earth: { p: [0, .8, -.02], y: 0, tw: 0, ln: 11, L: [.34, .03, 26], R: [-.34, -.03, -26], h: [-.05, 1.0, .412], d: [.02, -.785, .62], two: 1, o: [.1, .9, .3], oc: 0 },
  metal: { p: [0, .955, 0], y: 36, tw: 6, ln: 0, R: [-.05, .2, 0], L: [.06, -.15, 64], h: [-.15, 1.27, .41], d: [.13, .16, .98], two: 0, o: [.27, .98, -.16], oc: .3 },
  water: { p: [0, .86, -.03], y: 62, tw: 10, ln: -2, R: [-.02, .34, 0], L: [.05, -.36, 78], h: [-.04, 1.46, .64], d: [.03, -.05, 1], two: 0, o: [.1, 1.5, -.56], oc: .8 },
};
export const mix = (a, b, w = .5) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((x, i) => x + (b[k][i] - x) * w) : a[k] + (b[k] - a[k]) * w; return o; };
const side = { A: { f: [0, -1.4, 0] }, B: { f: [0, 1.4, 180] } };
// a fighter writes keys: k(time, base stance, changes). f: the place on the ground [x,z,turn]; a foot moves only when a key names it.
function writer(who) {
  const keys = []; let f = side[who].f;
  return { keys, k(t, base, o = {}) { if (o.f) f = o.f; const s = { ...base, ...o }; keys.push({ t, s, f, R: o.R === undefined ? null : o.R || base.R, L: o.L === undefined ? null : o.L || base.L, hit: o.hit, look: o.look, st: o.st }); } };
}
export const ALL = { R: 0, L: 0 }; // put both feet where the stance has them
export function script() {
  const a = writer('A'), b = writer('B'), A = (t, s, o) => a.k(t, s, o), Bk = (t, s, o) => b.k(t, s, o), c = [], marks = [];
  // c: contacts [time, kind]; blades meet at that moment
  // --- the salute, then both take their stance
  A(0, S.salute, { ...ALL, h: [-.2, .98, .2], d: [.05, .98, .12] }); A(.7, S.salute, { h: [-.2, .98, .2], d: [.05, .98, .12] }); A(1.35, S.salute, { h: [-.07, 1.42, .24] }); A(2.0, S.salute, { h: [-.07, 1.43, .24], ln: 3 });
  A(2.5, mix(S.salute, S.earth), { h: [-.36, 1.2, .42], d: [-.55, .2, .75], two: 0, R: S.earth.R }); A(2.95, S.earth, { L: 0 }); A(3.5, S.earth, { p: [0, .79, -.02] });
  Bk(0, S.salute, { ...ALL, h: [-.2, .98, .2], d: [.05, .98, .12] }); Bk(.85, S.salute, { h: [-.2, .98, .2], d: [.05, .98, .12] }); Bk(1.5, S.salute, { h: [-.07, 1.42, .24] }); Bk(2.1, S.salute, { h: [-.07, 1.43, .24], ln: 4 });
  Bk(2.6, mix(S.salute, S.fire), { h: [-.42, 1.12, .3], d: [-.5, -.1, .85], R: S.fire.R }); Bk(3.05, S.fire, { L: 0 }); Bk(3.5, S.fire, { p: [0, .82, .1] });
  // --- 1. mountain pivot against chained advance: the blades meet
  let t = 3.5; marks.push([t, 'Mountain pivot', 'Chained advance', 'The blades meet. Fire has a contact and goes on.']);
  A(t + .42, S.earth, { y: -34, tw: -16, h: [-.42, 1.03, .12], d: [-.62, -.5, .15], ln: 9 }); A(t + .62, S.earth, { y: -30, tw: -14, h: [-.45, 1.05, .2], d: [-.85, -.32, .1], ln: 9 });
  A(t + .84, S.earth, { y: 14, tw: 6, h: [-.12, 1.06, .62], d: [-.12, -.04, 1], hit: 1 }); A(t + 1.0, S.earth, { y: 20, tw: 6, h: [-.02, 1.08, .58], d: [.2, .12, .95] }); A(t + 1.3, mix(S.earth, S.fire, .15), { y: 4, h: [-.06, 1.1, .42], d: [.1, .1, .95], two: 1 });
  Bk(t + .3, S.fire, { p: [0, .85, .02], h: [-.36, .93, .0], d: [-.3, .1, .95] }); Bk(t + .52, S.fire, { f: [0, 1.12, 180], L: 0, h: [-.46, .93, .0], d: [-.72, -.42, .5], y: -38, tw: -14 });
  Bk(t + .84, S.fire, { p: [0, .8, .16], h: [-.14, 1.13, .56], d: [-.1, .1, 1], y: -6, tw: 6, hit: 1, R: 0 }); c.push([t + .84, 'clash']);
  // --- 2. settling block against the next cut, then the pommel on the arm
  t = 5; marks.push([t - .1, 'Settling block', 'Chained advance', 'The next cut dies in the block. The pommel hits the arm.']);
  Bk(t - .3, S.fire, { h: [.12, 1.38, .4], d: [.45, .85, .25], y: 4, tw: 12 }); Bk(t + .02, S.fire, { h: [.2, 1.62, .16], d: [.62, .74, -.25], y: 8, tw: 16, ln: 8, p: [0, .84, .1] });
  Bk(t + .3, S.fire, { f: [.0, .82, 180], L: 0, h: [-.05, 1.36, .6], d: [.32, .26, .9], y: -10, tw: 2, ln: 15, hit: 1 }); c.push([t + .3, 'clash']);
  A(t + .06, S.earth, { h: [-.16, 1.4, .4], d: [.12, -.55, .8], p: [0, .8, -.02], two: 0, o: [.02, 1.1, .5], oc: .4 }); A(t + .3, S.earth, { h: [-.2, 1.47, .4], d: [.2, -.96, .16], p: [0, .74, -.04], ln: 7, y: 4, two: 0, o: [.0, 1.12, .4], oc: .3 }); A(t + .52, S.earth, { f: [-.01, -1.2, 0], L: [.18, .3, 12], h: [-.18, 1.4, .36], d: [.22, -.95, .1], p: [0, .72, -.05], ln: 9, y: 2, two: 0, o: [.02, 1.04, .36], oc: .3 });
  A(t + .76, S.earth, { f: [-.03, -.82, 0], h: [-.36, 1.3, .24], d: [-.5, -.75, -.25], p: [0, .77, .04], y: -20, tw: -10, ln: 6, two: 0, o: [.2, 1.15, .42], oc: .8 }); A(t + .98, S.earth, { f: [.06, -.42, 0], R: [-.2, .32, -8], st: .42, h: [.02, 1.14, .74], d: [-.5, .08, -.85], p: [0, .8, .18], y: 20, tw: 12, ln: 15, two: 0, o: [.34, 1.1, .1], oc: .5, hit: 1 }); c.push([t + .98, 'arm']); A(t + 1.24, S.earth, { f: [-.02, -.92, 0], R: 0, st: .24, h: [-.3, 1.16, .34], d: [-.8, -.3, -.3], y: -6, two: 0, o: [.3, 1.1, .2], oc: .4 });
  Bk(t + .55, S.fire, { h: [-.06, 1.22, .56], d: [.4, .05, .9], y: -10, ln: 17 }); Bk(t + .86, S.fire, { h: [-.3, 1.2, .5], d: [-.75, .35, .6], y: -12, ln: 14 }); Bk(t + 1.12, S.fire, { h: [-.42, 1.1, .28], d: [-.7, .35, .5], y: -34, tw: -18, ln: 5, p: [0, .86, 0], sd: 5, o: [.56, 1.12, .24], oc: .8 });
  // --- 3. the pivot meets only air: fire steps aside into water
  t = 6.25; marks.push([t, 'Mountain pivot', 'Steps aside', 'The pivot hits only air. The other one stands in water now.']);
  A(t + .22, S.earth, { f: [0, -1.4, 0], L: 0, h: [-.36, 1.08, .24], d: [-.8, -.4, .0], y: -26, tw: -14, two: .5 }); A(t + .5, S.earth, { R: 0, h: [-.46, 1.02, .2], d: [-.9, -.25, .1], y: -36, tw: -16, ln: 9, two: 1 });
  A(t + .74, S.earth, { h: [-.02, 1.0, .64], d: [0, -.16, 1], y: 14, tw: 8 }); A(t + .9, S.earth, { h: [.3, 1.02, .5], d: [.85, -.12, .5], y: 38, tw: 16, ln: 12 }); A(t + 1.1, S.earth, { h: [.34, 1.02, .32], d: [.95, -.2, .05], y: 40, tw: 14, ln: 12 }); A(t + 1.6, S.earth, { f: [-.02, -1.36, 8], ...ALL });
  Bk(t + .08, mix(S.fire, S.water), { h: [-.36, 1.14, .32], d: [-.45, .45, .75], y: -14, tw: -8, o: [.66, 1.3, -.02], oc: .8 }); Bk(t + .3, S.water, { f: [.3, 1.2, 188], L: [.05, -.36, 78], h: [-.2, 1.2, .4], d: [.1, .5, .85], y: 10, tw: 0, ln: -2, p: [0, .87, -.06] }); Bk(t + .62, S.water, { f: [.42, 1.46, 193], R: 0, h: [-.14, 1.42, .46], d: [.0, .5, .85], ln: -5, y: 48 });
  Bk(t + .95, S.water, { f: [.5, 1.5, 196], L: 0 }); Bk(t + 1.3, S.water, { h: [-.04, 1.47, .63], d: [.1, .03, 1] }); Bk(t + 1.6, S.water, { f: [.62, 1.38, 201], R: 0, h: [-.05, 1.44, .64], d: [-.04, -.09, 1] });
  // --- 4. the stillness, then the grounding stamp throws the long blade up
  t = 7.95; marks.push([t, 'Grounding stamp', 'Touching circle', 'One breath of stillness. Then the heavy blade throws the long one up.']);
  A(t + .1, S.earth, { f: [.02, -1.34, 20], ...ALL, p: [0, .77, -.02] }); A(t + .85, S.earth, { p: [0, .74, -.03], h: [-.05, .96, .34], d: [.02, -.76, .65] });
  A(t + 1.0, S.earth, { p: [.02, .74, .03], h: [-.05, .94, .36], d: [.0, -.74, .67], R: [-.3, .12, -10] }); A(t + 1.2, S.earth, { p: [0, .84, .1], h: [-.05, 1.16, .62], d: [.0, .08, 1], ln: 7, hit: 1 }); A(t + 1.38, S.metal, { p: [0, .95, .1], h: [-.05, 1.62, .46], d: [.0, .85, .5], ln: -3, y: 12, tw: 0, two: 1 });
  A(t + 1.6, S.metal, { p: [0, .97, .08], h: [-.07, 1.7, .32], d: [.02, 1, .02], ln: -5, y: 14, two: 1 }); A(t + 2.15, S.metal, { ...ALL });
  c.push([t + 1.2, 'clash']);
  Bk(t + .3, S.water, { h: [-.06, 1.48, .62], d: [.0, .0, 1] }); Bk(t + .55, S.water, { f: [.66, 1.2, 205], R: 0, h: [-.02, 1.42, .66], d: [.09, -.12, 1] }); Bk(t + .8, S.water, { L: 0, h: [-.06, 1.37, .66], d: [-.06, -.16, 1] }); Bk(t + 1.02, S.water, { h: [-.1, 1.36, .66], d: [-.02, -.12, 1], p: [0, .84, .02] });
  Bk(t + 1.2, S.water, { h: [-.08, 1.4, .64], d: [0, .02, 1], p: [0, .84, .02], hit: 1 }); Bk(t + 1.4, S.water, { h: [-.24, 1.78, .3], d: [-.15, .95, .25], p: [0, .9, -.1], ln: -10, y: 44, o: [.4, 1.4, -.3] }); Bk(t + 1.66, S.water, { f: [.7, 1.66, 205], L: 0, R: 0, h: [-.32, 1.8, .06], d: [-.2, .85, -.45], p: [0, .92, -.1], ln: -9, y: 40, o: [.42, 1.35, -.2] });
  Bk(t + 1.86, S.water, { h: [-.26, 1.7, .22], d: [-.1, .85, .4], ln: -6, y: 46 }); Bk(t + 2.3, S.water, { f: [.66, 1.6, 203], ...ALL });
  // --- 5. fire runs in below the thrust of water
  t = 10.3; marks.push([t, 'Changes into fire', 'Cold point thrust', 'The runner comes in below the thrust. It goes over the shoulder.']);
  A(t + .35, S.metal, { p: [0, .93, 0], d: [.02, .2, .98] }); A(t + .65, mix(S.metal, S.fire), { f: [.04, -1.28, 20], L: [.12, .3, 0], h: [-.26, 1.08, .28], d: [.1, .5, .8] }); A(t + .98, S.fire, { f: [.0, -1.0, 21], L: 0, p: [.12, .72, .12], ln: 30, sd: 12, h: [-.24, .93, .22], d: [-.12, .3, .93], o: [.3, 1.0, .35] });
  A(t + 1.25, S.fire, { R: 0, p: [.12, .74, .12], ln: 28, sd: 12, h: [-.26, .92, .2], d: [-.25, .2, .93], o: [.3, 1.02, .35] }); A(t + 1.6, S.fire, { f: [.04, -.86, 22], ...ALL });
  Bk(t + .3, S.water, { h: [-.04, 1.5, .6], d: [.05, .05, 1] }); Bk(t + .6, S.water, { f: [.74, 1.36, 206], R: [-.06, .36, 0], h: [-.2, 1.82, .3], d: [.06, .12, .97], y: 40 }); Bk(t + .8, S.water, { h: [-.22, 1.9, .24], d: [.1, -.12, .98], y: 36, p: [-.02, .92, .02], L: 0 });
  Bk(t + 1.06, S.water, { h: [-.24, 1.84, .56], d: [-.12, -.2, .97], y: 60, tw: 14, ln: 8, p: [-.04, .9, .14], hit: 1 }); Bk(t + 1.3, S.water, { h: [-.26, 1.86, .5], d: [-.14, -.08, .97], y: 56, ln: 6, p: [-.04, .9, .1] }); Bk(t + 1.52, mix(S.water, S.wood), { h: [-.32, 1.8, .2], d: [.1, .6, .4], o: [.5, 1.32, .06], y: 10, tw: 0 }); Bk(t + 1.76, S.wood, { f: [.78, 1.42, 208], ...ALL });
  // --- 6. fire cuts from below, the other one leaves to the straight stance
  t = 12.1; marks.push([t, 'Chained advance', 'Changes into metal', 'A clean step away. The point is in front of the enemy again.']);
  A(t + .2, S.fire, { h: [-.44, .95, .02], d: [-.6, -.35, .6], y: -38, tw: -12 }); A(t + .42, S.fire, { f: [.1, -.66, 24], L: 0, h: [-.14, 1.12, .6], d: [-.08, .05, 1], y: -4, tw: 6 }); A(t + .56, S.fire, { h: [.16, 1.36, .48], d: [.55, .65, .5], y: 8, tw: 12, R: 0 }); A(t + .85, S.fire, { h: [.12, 1.42, .32], d: [.4, .85, .2], y: 4, tw: 8 });
  Bk(t + .16, S.wood, { h: [-.3, 1.74, -.04], d: [.2, .9, -.35] }); Bk(t + .4, mix(S.wood, S.metal), { f: [.82, 1.74, 205], R: [-.12, -.28, -30], h: [-.3, 1.6, .16], d: [.0, .92, .3], ln: -6, o: [.46, 1.12, .2] }); Bk(t + .74, S.metal, { f: [.78, 1.78, 204], L: [.06, -.36, 60] }); Bk(t + .95, S.metal, { R: 0, d: [.1, .1, .99] }); Bk(t + 1.1, S.metal, { L: 0 });
  // --- 7. furnace breath against the listening parry
  t = 13.35; marks.push([t, 'Furnace breath', 'Listening parry', 'A small parry cannot stop this cut. It pushes the enemy back.']);
  A(t + .3, S.fire, { h: [-.05, 1.78, .16], d: [.1, .85, -.5], two: 1, y: -14, tw: -2, ln: -3, p: [0, .9, .04] }); A(t + .62, S.fire, { h: [-.05, 1.86, .05], d: [.02, .5, -.86], two: 1, y: -12, tw: 0, ln: -7, p: [0, .93, .02], R: [-.13, -.2, -52] });
  A(t + .84, S.fire, { f: [.24, -.3, 24], L: 0, h: [-.04, 1.72, .42], d: [0, .75, .66], two: 1, y: -4, ln: 6, p: [0, .86, .14] }); A(t + .93, S.fire, { h: [-.03, 1.4, .6], d: [0, .2, .98], two: 1, y: 0, tw: 2, ln: 15, p: [0, .8, .18], hit: 1 }); c.push([t + .93, 'clash']);
  A(t + 1.14, S.earth, { h: [-.03, 1.04, .54], d: [0, -.5, .87], ln: 19, p: [0, .74, .12], y: 0, R: [-.3, -.22, -26] }); A(t + 1.6, S.earth, { f: [.26, -.12, 22], ...ALL });
  Bk(t + .45, S.metal, { h: [-.12, 1.28, .4], d: [.05, .14, .98] }); Bk(t + .76, S.metal, { h: [-.14, 1.3, .4], d: [.02, .3, .95] }); Bk(t + .93, S.metal, { h: [-.16, 1.32, .4], d: [.14, .45, .88], y: 38, hit: 1 }); Bk(t + 1.1, S.metal, { h: [-.24, 1.12, .3], d: [-.2, .1, .97], ln: -9, y: 24, p: [0, .88, -.12], o: [.42, 1.12, -.1], oc: .9 });
  Bk(t + 1.24, S.metal, { f: [1.0, 2.16, 205], L: 0, h: [-.3, 1.1, .26], d: [-.3, .2, .93], ln: -8, y: 30, p: [0, .88, -.08], o: [.44, 1.12, -.1], oc: .9 }); Bk(t + 1.46, S.metal, { R: 0, h: [-.2, 1.2, .34], d: [-.05, .2, .97], ln: -3 }); Bk(t + 1.9, S.metal, { L: 0 });
  // --- 8. the long thrust starts too far away; the pivot reaches the leg first
  t = 15.35; marks.push([t, 'Mountain pivot', 'Seam thrust', 'The thrust starts too far away. The pivot hits the leg first.']);
  A(t + .3, S.earth, { f: [.3, .1, 23], ...ALL, y: -22, tw: -10, h: [-.36, 1.03, .2], d: [-.5, -.55, .3] }); A(t + .52, S.earth, { y: -34, tw: -16, h: [-.45, 1.0, .18], d: [-.88, -.32, .12], ln: 10, p: [.03, .78, -.02] });
  A(t + .78, S.earth, { y: 12, tw: 8, h: [-.1, .93, .62], d: [-.1, -.3, .95], ln: 17, p: [.05, .74, .1], sd: 6, hit: 1 }); c.push([t + .78, 'leg']); A(t + .96, S.earth, { y: 22, tw: 10, h: [.06, .98, .56], d: [.4, -.25, .85], ln: 15, p: [.03, .76, .06] }); A(t + 1.35, S.earth, {});
  Bk(t + .4, S.metal, { h: [-.25, 1.17, .27], p: [0, .95, -.06], d: [.06, .14, 1] }); Bk(t + .7, S.metal, { f: [1.08, 2.26, 205], R: [-.05, .52, 0], h: [-.1, 1.38, .66], d: [.03, -.02, 1], y: 52, tw: 12, p: [0, .86, .2], ln: 8 }); Bk(t + .8, S.metal, { h: [-.08, 1.39, .7], d: [.03, -.03, 1], y: 54, tw: 12, p: [0, .84, .24], ln: 9 });
  Bk(t + 1.0, S.metal, { h: [-.22, 1.2, .42], d: [-.16, -.12, .97], y: 30, tw: 4, p: [.06, .74, .06], ln: 20, sd: -8, o: [.42, 1.0, .1], oc: .9 }); Bk(t + 1.3, S.metal, { f: [1.16, 2.46, 205], R: [-.06, .1, -4], h: [-.2, 1.2, .36], d: [-.08, .1, .98], ln: 9, p: [.03, .86, -.02] }); Bk(t + 1.6, S.metal, { L: 0 });
  // --- 9. the second thrust slides over the block
  t = 17.0; marks.push([t, 'Settling block', 'Seam thrust', 'The thrust slides over the block and misses the body.']);
  Bk(t + .33, S.metal, { h: [-.25, 1.16, .27], d: [.06, .14, 1], p: [0, .94, -.08], ln: -2 }); Bk(t + .64, S.metal, { f: [1.06, 1.98, 205], R: [-.05, .56, 0], h: [-.08, 1.35, .68], d: [.04, .04, 1], y: 56, tw: 14, p: [0, .82, .24], ln: 10, hit: 1 }); c.push([t + .64, 'clash']);
  Bk(t + .86, S.metal, { h: [-.12, 1.42, .7], d: [-.34, .2, .93], y: 60, tw: 16, p: [0, .8, .28], ln: 12, L: [.06, -.2, 70] }); Bk(t + 1.12, S.water, { h: [-.16, 1.52, .5], d: [-.3, .5, .82], f: [1.08, 2.14, 205] }); Bk(t + 1.4, S.water, { f: [1.14, 2.36, 205], ...ALL }); Bk(t + 1.75, S.water, { d: [.08, .04, 1] });
  A(t + .4, S.earth, { h: [-.12, 1.3, .4], d: [.12, -.6, .75], y: 2 }); A(t + .64, S.earth, { h: [-.16, 1.44, .42], d: [.1, -.93, .3], p: [.04, .75, -.05], ln: 6 }); A(t + .88, S.earth, { h: [-.02, 1.46, .4], d: [.24, -.94, .2], p: [.1, .74, -.06], ln: 5, y: 12, sd: 8 }); A(t + 1.4, S.earth, {});
  // --- 10. the stamp comes one moment before the change into earth is done
  t = 18.75; marks.push([t, 'Grounding stamp', 'Changes into earth', 'The danger is seen one moment too late. The blow from the ground ends the fight.']);
  A(t + .15, S.earth, { p: [0, .77, -.02], f: [.36, .3, 23], ...ALL }); A(t + .95, S.earth, { p: [0, .72, -.04], h: [-.05, .96, .34], d: [.0, -.76, .65] }); A(t + 1.12, S.earth, { p: [.02, .73, .06], h: [-.05, .94, .36], d: [0, -.74, .67], f: [.4, .46, 23], R: [-.26, .2, -8] });
  A(t + 1.3, S.earth, { p: [0, .84, .16], h: [-.04, 1.14, .62], d: [0, .05, 1], ln: 7, hit: 1, L: [.28, -.1, 26] }); c.push([t + 1.3, 'disarm']); A(t + 1.48, S.metal, { p: [0, .97, .2], h: [-.05, 1.66, .44], d: [0, .9, .42], ln: -5, y: 12, two: 1 }); A(t + 1.75, S.metal, { p: [0, .98, .16], h: [-.06, 1.76, .28], d: [.02, .98, -.16], ln: -7, y: 12, two: 1 });
  Bk(t + .4, S.water, { d: [-.04, -.08, 1], h: [-.05, 1.44, .64] }); Bk(t + .75, S.water, { d: [.06, .02, 1] }); Bk(t + 1.05, mix(S.water, S.earth, .45), { h: [-.08, 1.24, .5], d: [.0, -.2, .97], two: 0, L: [.3, -.16, 40], p: [0, .84, -.04] }); Bk(t + 1.3, mix(S.water, S.earth, .8), { h: [-.07, 1.12, .5], d: [0, -.2, .97], two: .0, p: [0, .8, 0], y: 14, hit: 1, R: [-.2, .16, -10], f: [1.1, 2.3, 205] });
  const loss = t + 1.32;
  Bk(t + 1.5, S.wood, { h: [-.42, 1.72, .1], d: [-.1, .9, .2], p: [0, .88, -.18], ln: -16, y: 8, tw: -14, o: [.5, 1.5, .05], oc: 1 }); Bk(t + 1.72, S.wood, { f: [1.2, 2.72, 205], R: [-.18, -.2, -20], L: [.16, -.1, 10], h: [-.55, 1.45, .05], d: [-.1, .9, .2], p: [0, .84, -.14], ln: -14, y: 4, tw: -10, o: [.52, 1.35, .1], oc: 1 }); Bk(t + 1.98, S.wood, { f: [1.26, 2.9, 205], R: [-.16, -.22, -20], h: [-.5, 1.16, .2], d: [-.1, .9, .2], p: [0, .76, -.08], ln: 4, y: -6, o: [.44, 1.08, .3], oc: 1 });
  // the knee goes down, one hand on the ground, then the open hand gives up
  Bk(t + 2.3, S.wood, { p: [-.02, .56, -.08], ln: 22, y: -8, tw: 0, h: [-.34, .8, .3], d: [-.1, .9, .2], o: [.32, .84, .36], oc: 1, R: [-.17, -.42, -8, 0, 58] }); Bk(t + 2.6, S.wood, { p: [-.02, .48, -.1], ln: 47, y: -6, tw: 6, h: [-.26, .22, .46], d: [-.1, .9, .2], o: [.2, .66, .34], oc: .6 }); Bk(t + 3.3, S.wood, { p: [-.02, .48, -.1], ln: 48, y: -6, tw: 6, h: [-.26, .2, .46], d: [-.1, .9, .2], o: [.2, .66, .34], oc: .6 });
  Bk(t + 4.0, S.wood, { p: [-.02, .52, -.1], ln: 14, y: -4, tw: 0, h: [-.3, .56, .3], d: [-.1, .9, .2], o: [.38, 1.36, .4], oc: 1 }); Bk(t + 5.2, S.wood, { p: [-.02, .52, -.1], ln: 12, y: -4, tw: 0, h: [-.3, .56, .28], d: [-.1, .9, .2], o: [.38, 1.4, .4], oc: 1 }); Bk(t + 6.6, S.wood, { p: [-.02, .52, -.1], ln: 20, y: -4, tw: 0, h: [-.28, .54, .28], d: [-.1, .9, .2], o: [.2, .72, .34], oc: .5 });
  A(t + 2.3, S.metal, { f: [.66, .92, 23], ...ALL }); A(t + 2.8, S.metal, { h: [-.12, 1.3, .44], d: [.04, -.16, .98] }); A(t + 4.4, S.metal, { h: [-.12, 1.29, .44], d: [.04, -.17, .98] }); A(t + 5.2, S.salute, { h: [-.08, 1.42, .24], ...ALL }); A(t + 5.9, S.salute, { h: [-.08, 1.43, .24], ln: 5 }); A(t + 6.6, S.salute, { h: [-.26, .98, .14], d: [-.2, -.74, .62], ln: 0 });
  marks.push([t + 2.6, 'The point at the throat', 'Gives up', 'An open hand ends the duel. Nobody has to die.']);
  return { A: a.keys, B: b.keys, contacts: c, marks, loss, end: t + 6.9 };
}
// one knight alone: the strong blow of each school, in the order of the circle that feeds. Each blow ends in the next stance.
export function dance() {
  const a = writer('A'); let t = 0; const A = (dt, s, o) => a.k(t + dt, s, o), at = (x, z, r = 0) => [x, z, r], marks = [];
  A(0, S.wood, { ...ALL, f: at(0, -.5) }); A(.5, S.wood, { h: [-.34, 1.71, -.08], d: [.25, .84, -.5] });
  marks.push([0, 'Wood: branching cut']); t = .5; A(.3, S.wood, { h: [-.42, 1.72, -.16], d: [.0, .7, -.72], y: -46, tw: -14, p: [0, .96, -.1] }); A(.62, S.wood, { f: at(0, -.3), L: [.1, .42, 0], h: [-.44, 1.62, .22], d: [-.6, .75, .2], y: -20, tw: -4, ln: 4 }); A(.8, S.fire, { h: [-.12, 1.4, .62], d: [-.25, .2, .95], y: 4, tw: 8, ln: 13, p: [0, .86, .14] }); A(.93, S.fire, { h: [.2, 1.16, .52], d: [.8, -.1, .55], y: 14, tw: 14, ln: 17, R: 0 }); A(1.2, S.fire, { h: [.26, 1.02, .2], d: [.85, -.35, -.2], y: 14, tw: 10, ln: 15 }); A(1.6, S.fire, { h: [-.05, .98, .34], d: [.4, -.1, .9], y: -14 }); A(2.0, S.fire, { ...ALL });
  t = 2.7; marks.push([t, 'Fire: furnace breath']); A(0, S.fire, { p: [0, .84, .1] }); A(.42, S.fire, { h: [-.05, 1.8, .14], d: [.08, .82, -.55], two: 1, y: -14, tw: -2, ln: -3, p: [0, .9, .04] }); A(.8, S.fire, { h: [-.05, 1.86, .05], d: [.02, .5, -.86], two: 1, y: -12, ln: -7, p: [0, .93, .02] }); A(.98, S.fire, { f: at(0, -.02), L: 0, h: [-.04, 1.72, .4], d: [0, .75, .66], two: 1, y: -4, ln: 6, p: [0, .88, .12] }); A(1.07, S.fire, { h: [-.03, 1.36, .6], d: [0, .1, 1], two: 1, y: 0, tw: 2, ln: 15, p: [0, .82, .16] }); A(1.2, S.earth, { h: [-.03, 1.06, .52], d: [0, -.5, .87], ln: 20, p: [0, .74, .12], R: [-.32, -.22, -26] }); A(1.8, S.earth, { ...ALL });
  t = 5.0; marks.push([t, 'Earth: grounding stamp']); A(0, S.earth, {}); A(1.0, S.earth, { p: [0, .72, -.04], h: [-.05, .96, .34], d: [.0, -.76, .65] }); A(1.18, S.earth, { p: [.02, .73, .06], h: [-.05, .94, .36], d: [0, -.74, .67], R: [-.28, .16, -8] }); A(1.36, S.earth, { p: [0, .84, .14], h: [-.04, 1.16, .62], d: [0, .06, 1], ln: 7 }); A(1.54, S.metal, { p: [0, .97, .14], h: [-.05, 1.68, .42], d: [0, .9, .42], ln: -5, y: 12, two: 1 }); A(1.8, S.metal, { p: [0, .98, .1], h: [-.06, 1.76, .3], d: [.02, .98, -.12], ln: -6, y: 14, two: 1 }); A(2.4, S.metal, { f: at(0, .1), ...ALL });
  t = 8.0; marks.push([t, 'Metal: seam thrust']); A(0, S.metal, {}); A(.4, S.metal, { h: [-.25, 1.17, .27], p: [0, .95, -.06], d: [.06, .14, 1], ln: -2 }); A(.72, S.metal, { f: at(0, .2), R: [-.05, .56, 0], h: [-.08, 1.42, .7], d: [.0, .0, 1], y: 56, tw: 14, p: [0, .82, .24], ln: 10 }); A(1.05, S.metal, { h: [-.08, 1.42, .7], d: [.0, .0, 1], y: 56, tw: 14, p: [0, .82, .24], ln: 10 }); A(1.7, S.water, { ...ALL });
  t = 10.4; marks.push([t, 'Water: cold point thrust']); A(-.3, S.water, { d: [.1, .02, 1] }); A(0, S.water, { d: [.0, -.12, 1] }); A(.25, S.water, { d: [-.09, .02, 1] }); A(.5, S.water, { h: [-.12, 1.66, .5], d: [.02, .1, 1], y: 50 }); A(.78, S.water, { f: at(-.3, .3, 10), R: [-.06, .36, 0], h: [-.22, 1.9, .26], d: [.1, -.08, .98], y: 36, p: [-.02, .92, .02] }); A(1.02, S.water, { L: 0, h: [-.2, 1.72, .62], d: [.1, -.5, .86], y: 58, tw: 14, ln: 13, p: [-.04, .88, .16] }); A(1.25, S.water, { h: [-.2, 1.7, .6], d: [.1, -.5, .86], y: 58, tw: 12, ln: 12, p: [-.04, .88, .14] }); A(1.62, mix(S.water, S.wood), { h: [-.34, 1.84, .24], d: [.1, .6, .5], o: [.5, 1.32, .06], y: 10, tw: 0 }); A(2.0, S.wood, { f: at(0, -.1), R: 0 }); A(2.35, S.wood, { f: at(0, -.5), L: 0 }); A(2.75, S.wood, { ...ALL });
  return { A: a.keys, contacts: [], marks, loss: 1e9, end: t + 2.75 };
}
const NUM = ['px', 'py', 'pz', 'yaw', 'tw', 'ln', 'sd', 'hx', 'hy', 'hz', 'dx', 'dy', 'dz', 'two', 'ox', 'oy', 'oz', 'oc'];
// smooth curves through the keys; a hit arrives at full speed and stops there
export function curves(keys) {
  const w = keys.map(({ s, f }) => { const r = f[2] * D, W = ([x, y, z]) => [f[0] + x * Math.cos(r) + z * Math.sin(r), y, f[1] - x * Math.sin(r) + z * Math.cos(r)], R = ([x, y, z]) => { const l = Math.hypot(x, y, z); return [(x * Math.cos(r) + z * Math.sin(r)) / l, y / l, (-x * Math.sin(r) + z * Math.cos(r)) / l]; };
    const p = W(s.p), rel = (q) => W(q).map((x, i) => x - p[i]); return [...p, f[2] + s.y, s.tw, s.ln, s.sd || 0, ...rel(s.h), ...R(s.d), s.two, ...rel(s.o), s.oc]; });
  const n = keys.length, tin = [], tout = [];
  for (let i = 0; i < n; i++) { tin[i] = []; tout[i] = []; for (let j = 0; j < NUM.length; j++) {
    if (!i || i == n - 1) { tin[i][j] = tout[i][j] = 0; continue; }
    const h0 = keys[i].t - keys[i - 1].t, h1 = keys[i + 1].t - keys[i].t, a = (w[i][j] - w[i - 1][j]) / h0, b = (w[i + 1][j] - w[i][j]) / h1;
    let m = a * b <= 0 ? 0 : (h0 + h1) * 3 / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b); tin[i][j] = tout[i][j] = m;
    if (keys[i].hit && j > 6) { tin[i][j] = a * 1.5; tout[i][j] = b * .35; } } }
  const feet = {};
  for (const k of ['R', 'L']) { const ev = []; keys.forEach((K, i) => { if (!K[k]) return; const [x, z, y, l = 0, p = 0] = K[k], r = K.f[2] * D; const to = { x: K.f[0] + x * Math.cos(r) + z * Math.sin(r), z: K.f[1] - x * Math.sin(r) + z * Math.cos(r), yaw: K.f[2] + y, l, p }; ev.push({ t1: K.t, t0: i ? K.st ? Math.max(ev.at(-1)?.t1 ?? 0, K.t - K.st) : Math.max(keys[i - 1].t, K.t - .42) : K.t, to }); }); feet[k] = ev; }
  return (t) => {
    let i = 0; while (i < n - 2 && t > keys[i + 1].t) i++; const h = keys[i + 1].t - keys[i].t, u = Math.max(0, Math.min(1, (t - keys[i].t) / h)), u2 = u * u, u3 = u2 * u;
    const o = NUM.map((_, j) => (2 * u3 - 3 * u2 + 1) * w[i][j] + (u3 - 2 * u2 + u) * h * tout[i][j] + (3 * u2 - 2 * u3) * w[i + 1][j] + (u3 - u2) * h * tin[i + 1][j]);
    const foot = (k) => { const ev = feet[k]; let j = 0; while (j < ev.length - 1 && t >= ev[j + 1].t0) j++; const a = (ev[j - 1] || ev[j]).to, b = ev[j].to, d = Math.hypot(b.x - a.x, b.z - a.z), dy = Math.abs(b.yaw - a.yaw), move = d > .015 || dy > 3 || Math.abs(b.p - a.p) > 1, q = ev[j].t1 > ev[j].t0 ? Math.max(0, Math.min(1, (t - ev[j].t0) / (ev[j].t1 - ev[j].t0))) : 1, e = q * q * q * (q * (6 * q - 15) + 10), air = move ? Math.sin(Math.PI * Math.min(1, q)) : 0;
      return { p: V(a.x + (b.x - a.x) * e, 0, a.z + (b.z - a.z) * e), yaw: a.yaw + (b.yaw - a.yaw) * e, lift: air * (.035 + .12 * Math.min(.7, d)) + a.l + (b.l - a.l) * e, pitch: a.p + (b.p - a.p) * e + (move && d > .06 ? 22 * Math.sin(Math.PI * Math.min(1, q * 1.6)) * (q < .62 ? 1 : 0) - 14 * Math.max(0, Math.sin(Math.PI * (q - .5) * 2)) * (q > .5 ? 1 : 0) : 0) }; };
    return { P: V(o[0], o[1], o[2]), yaw: o[3], tw: o[4], ln: o[5], sd: o[6], H: V(o[7] + o[0], o[8] + o[1], o[9] + o[2]), Dr: V(o[10], o[11], o[12]).normalize(), two: Math.max(0, Math.min(1, o[13])), O: V(o[14] + o[0], o[15] + o[1], o[16] + o[2]), oc: Math.max(0, Math.min(1, o[17])), R: foot('R'), L: foot('L') };
  };
}
// nearest points of two blades
export function near(p1, d1, a0, a1, p2, d2, b0, b1) {
  const r = p1.clone().sub(p2), b = d1.dot(d2), d = d1.dot(r), e = d2.dot(r), den = 1 - b * b, cl = (x, l, h) => Math.max(l, Math.min(h, x));
  let s = cl(den > 1e-5 ? (b * e - d) / den : a0, a0, a1), u = cl(b * s + e, b0, b1); s = cl(b * u - d, a0, a1);
  const A = p1.clone().addScaledVector(d1, s), C = p2.clone().addScaledVector(d2, u); return { A, C, s, u, d: A.distanceTo(C) };
}
// a hit goes through the whole body: the chest first, the hand and the head follow
export function jolt(s, { t: t0, k, side = 1 }, t) { const u = t - t0; if (u < 0 || u > .9) return; const e = (u) => u < 0 ? 0 : Math.min(1, u / .06) * Math.exp(-Math.max(0, u - .06) * 5.5) * Math.min(1, (.9 - u) / .2), a = e(u) * k, b = e(u - .04) * k, d = s.look.clone().sub(s.P).setY(0).normalize(); s.P.addScaledVector(d, -.035 * a); s.P.y -= .012 * a; s.ln -= 5.5 * a; s.tw += 7 * side * a; s.sd -= 2.5 * side * a; s.H.addScaledVector(d, -.045 * b); s.H.y -= .02 * b; s.O.addScaledVector(d, -.05 * b); s.tilt = (s.tilt || 0) + 7 * side * b; }
// tired: the back bends, the hands sink, the breath is heavy
function tired(s, k, t) { if (!k) return; const br = Math.sin(t * 5.2); s.ln += k * (7 + 1.8 * br); s.P.y -= k * .025; s.H.y -= k * (.05 - .014 * br); s.O.y -= k * (.12 - .016 * br); s.look.y -= k * .35; }
// what keeps the swords out of the bodies; "from" holds the finished changes, so the page does not calculate a long duel
export const DUEL_KINDS = ['earth', 'fire'];
function settled(S0, states, N) {
  const two = !!S0.B, contacts = two ? S0.contacts.map(([t, kind]) => kind == 'arm' || kind == 'leg' ? { t, type: 'hit', by: 0, hold: .15, pommel: kind == 'arm' } : { t, type: 'blades', hold: .5 }) : [], targets = two ? S0.contacts.map(([, kind]) => kind == 'arm' ? 'farmR' : 'shinR') : [];
  const M = S0.fall ? Math.min(N, Math.ceil(S0.fall.drop * FPS) + 1) : N; // a sword that lies on the ground needs no more care
  const { off, report } = settle({ states: (t) => { const ss = states(t); if (t >= S0.loss) ss[1].held = 0; return ss; }, N: M, kinds: two ? DUEL_KINDS : [S0.kind], contacts, targets, rounds: S0.from ? 0 : S0.rounds ?? 120, from: S0.from, until: S0.loss });
  if (M < N) for (const c of Object.values(off)) for (const l of c) for (let i = M; i < N; i++) l.push(l[M - 1].clone().multiplyScalar(Math.exp(-(i - M + 1) / 12)));
  return { off, report, give: (s, i, w = 0) => { s.P.add(off.hip[w][i]); s.O.add(off.hip[w][i]).add(off.free[w][i]); s.H.add(off.hip[w][i]).add(off.hand[w][i]); s.elb = off.elb[w][i]; const a = off.turn[w][i].length(); if (a > 1e-4) s.Dr.applyAxisAngle(off.turn[w][i].clone().divideScalar(a), a); } };
}
const bell = (x, w0, w1) => { const q = Math.max(0, 1 - Math.abs(x) / (x < 0 ? w0 : w1)); return q * q * (3 - 2 * q); };
export function bake(S0 = script()) {
  const N = Math.ceil(S0.end * FPS) + 1, ca = curves(S0.A), cb = S0.B && curves(S0.B), fix = [], st = [];
  // both look at the other one's hand and helmet; the head follows a little late
  const breathe = (s, o, t) => { const br = Math.sin(t * 2.1 + o); s.P.y += .004 * br; s.H.y += .007 * br; s.ln += .5 * br; s.tilt = 2.5 * Math.sin(t * .9 + o * 2); return s; };
  const states = (t) => { const a = ca(t); if (!cb) { a.look = S0.look?.(t) ?? V(0, 1.35, 3); breathe(a, 0, t); tired(a, S0.tired || 0, t); for (const j of S0.jolts || []) jolt(a, j, t); return [a]; } const b = cb(t); a.look = b.P.clone().add(V(0, .42, 0)).lerp(b.H, .25); b.look = a.P.clone().add(V(0, .42, 0)).lerp(a.H, .25); breathe(a, 0, t); breathe(b, 1.7, t); for (const f of fix) { const w = bell(t - f.t, f.w0, f.w1); if (w > 0) { a.H.addScaledVector(f.d, w * f.a); b.H.addScaledVector(f.d, -w * f.b); } } return [a, b]; };
  // blades that should meet do meet: both hands move by half of the gap
  for (const [t, kind] of S0.contacts) if (kind == 'clash' || kind == 'disarm') for (let i = 0; i < 6; i++) {
    const [a, b] = states(t).map((s) => solve(s)), g = (x) => [x.pos[B.sword], V(0, 1, 0).applyQuaternion(x.rot[B.sword])], n = near(...g(a), BLADE[0] + .06, BLADE[1] - .06, ...g(b), BLADE[0] + .06, BLADE[1] - .06), d = n.C.clone().sub(n.A), l = d.length(); if (Math.abs(l - .022) < .006) break; d.multiplyScalar((l - .02) / l); fix.push({ t, d, a: .5, b: .5, w0: .2, w1: .16 });
  }
  const nb = BONES.length, out = (cb ? [0, 1] : [0]).map(() => ({ p: new Float32Array(N * nb * 3), q: new Float32Array(N * nb * 4) })), hits = [];
  // where a leg or a wrist would have to bend too far, the hips and the blade give way, softly and for a short time
  const S1 = settled(S0, states, N);
  let fly = null, first; const ground = .03, mem = [{}, {}];
  for (let i = 0; i < N; i++) {
    const t = i / FPS, ss = states(t); if (S0.fall && t > S0.fall.drop) ss[0].held = Math.max(0, 1 - (t - S0.fall.drop) / .2); ss.forEach((s, w) => S1.give(s, i, w)); if (t >= S0.loss) { ss[1].held = 0; ss[1].Dr = V(0, 1, 0); }
    ss.forEach((s, w) => { const r = solve(s, mem[w]), o = out[w]; if (!w) first = r; if (w == 1 && t >= S0.loss) {
        if (!fly) { const l = (i - 1) * nb + B.sword, p = V().fromArray(o.p, l * 3), q = new T.Quaternion().fromArray(o.q, l * 4); fly = { p: p.add(V(0, .45, 0).applyQuaternion(q)), q, v: V(2.0, 4.8, 1.6), w: V(-5.2, 1.6, -3.4), rest: 0 }; }
        const dt = 1 / FPS, ax = V(0, 1, 0).applyQuaternion(fly.q), low = fly.p.y - .8 * Math.abs(ax.y); fly.v.y -= GRAVITY * dt; fly.p.addScaledVector(fly.v, dt);
        const wl = fly.w.length(); if (wl > 1e-4) fly.q.premultiply(new T.Quaternion().setFromAxisAngle(fly.w.clone().divideScalar(wl), wl * dt));
        if (low < ground && fly.v.y < 0) { fly.p.y += ground - low; fly.v.y *= -.28; fly.v.x *= .6; fly.v.z *= .6; fly.w.multiplyScalar(.45); if (!fly.rest || fly.v.y > .3) hits.push([t, fly.p.clone(), 'ground']); fly.rest = 1; }
        if (fly.rest) { const a2 = V(0, 1, 0).applyQuaternion(fly.q), fl = V(a2.x, 0, a2.z).normalize(), q2 = new T.Quaternion().setFromUnitVectors(a2, fl), z = V(0, 0, 1).applyQuaternion(fly.q), q3 = q2.clone().multiply(fly.q), z2 = V(0, 0, 1).applyQuaternion(q3), up = V(0, z2.y < 0 ? -1 : 1, 0), q4 = new T.Quaternion().setFromUnitVectors(z2, up).multiply(q3); fly.q.slerp(q4, 1 - Math.exp(-9 * dt)); fly.v.x *= .93; fly.v.z *= .93; fly.w.multiplyScalar(.88); const ay = Math.abs(V(0, 1, 0).applyQuaternion(fly.q).y); if (ay < .05) { fly.p.y = Math.min(fly.p.y, ground + .8 * ay); } }
        // the flying sword slides along the armor, it does not go through
        if (!fly.rest) for (let k = 0; k < 6; k++) { const at = fly.p.clone().sub(V(0, .45, 0).applyQuaternion(fly.q)), d = [first, r].flatMap((x) => depths(DUEL_KINDS[1], at, fly.q, (j) => x.pos[j], (j) => x.rot[j], null)).filter((d) => d.dep > 0).sort((a, b) => b.dep - a.dep)[0]; if (!d) break; fly.p.addScaledVector(d.n, d.dep + .012); }
        r.pos[B.sword].copy(fly.p).sub(V(0, .45, 0).applyQuaternion(fly.q)); r.rot[B.sword].copy(fly.q);
      }
      for (let j = 0; j < nb; j++) { r.pos[j].toArray(o.p, (i * nb + j) * 3); const q = r.rot[j], k = (i * nb + j) * 4; if (i) { const p = k - nb * 4; if (o.q[p] * q.x + o.q[p + 1] * q.y + o.q[p + 2] * q.z + o.q[p + 3] * q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); } q.toArray(o.q, k); }
      (st[w] ||= []).push(r.st); });
  }
  smooth(out, N, nb, S0); if (S0.fall) topple(out[0], N, S0.fall, S0.kind);
  const get = (w, t, n) => { const i = Math.round(t * FPS) * nb + B[n]; return { p: V().fromArray(out[w].p, i * 3), q: new T.Quaternion().fromArray(out[w].q, i * 4) }; };
  for (const [t, kind] of S0.contacts) { const a = get(0, t, 'sword'), b = get(1, t, 'sword'), g = (x) => [x.p, V(0, 1, 0).applyQuaternion(x.q), ...BLADE], n = near(...g(a), ...g(b)); hits.push([t, kind == 'arm' ? get(1, t, 'farmR').p : kind == 'leg' ? get(1, t, 'shinR').p : n.A.clone().lerp(n.C, .5), kind, n.d]); }
  hits.sort((x, y) => x[0] - y[0]);
  return { N, nb, out, st, marks: S0.marks, contacts: S0.contacts, loss: S0.loss, end: S0.end, hits, off: S1.off, report: S1.report };
}
// the head follows late, and no hand turns faster than a hand can
export function smooth(out, N, nb, S0) {
  for (const [w, { q }] of out.entries()) for (const [n, k] of [['head', .16], ['neck', .2]]) { const j = B[n], c = new T.Quaternion().fromArray(q, j * 4), x = new T.Quaternion(); for (let i = 1; i < N; i++) { x.fromArray(q, (i * nb + j) * 4); c.slerp(x, k); c.toArray(q, (i * nb + j) * 4); } }
}
