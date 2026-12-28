// Halls of the orders: the hall is all of cut stone, with a small gate. A poor order sold stones and filled the holes with brick.
import { P, M, C, on, box, quad, tri, gable, tube, arch, disc, person, rnd } from './kit.js';
import { chimney } from './buildings.js';
const cut = M('block', '#9a9890'), dark = M('block', '#83817b'), slab = M('slab', '#6f7478'), brick = M('brick', '#a4553a'), clay = M('plaster', '#b58a62'), wood = M('plank', '#5a4230'), hole = C('#2b2622'), reed = M('thatch', '#b79a58');
const W = 13, D = 30, H = 10, R = 5.4, F = D / 2;
const banner = (x, y, z, w, h, a, b) => { box(w, h, .1, C(a), x, y - h, z); box(w * .5, h * .34, .12, C(b), x, y - h * .62, z + .02); box(w + .5, .2, .3, C('#4a3624'), x, y, z) };
const door = (x, w, h, m = wood) => { box(w + 1.2, h + .2, .5, dark, x, 1, F + .72); box(w, h, .3, m, x, 1, F + .9); disc(w / 2, m, x, 1 + h, F + 1.06); arch(w / 2 + .3, .3, dark, x, 1 + h, F + .98) };
// stones that somebody sold: groups of holes with brick or clay in them. side: 0 front, 1 and -1 the long sides
const sold = (n, side, x0, x1, y0 = 1, y1 = H - .6) => { for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * rnd() * (y1 - y0), m = rnd() < .62 ? brick : clay, k = 2 + Math.floor(rnd() * 4); for (let q = 0; q < k; q++) { const X = x + (q - k / 2) * .9 + rnd() * .5, r = 1 + Math.floor(rnd() * 3), Y = Math.floor((y + (rnd() - .5) * 1.4) / .64) * .64, w = 1.2 + rnd() * .5; if (side) box(.12, .64 * r, w, m, side * (W / 2 + .05), Math.max(0, Y), X); else box(w, .64 * r, .12, m, Math.min(W / 2 + .65 - w / 2, Math.max(w / 2 - W / 2 - .65, X)), Math.max(1, Y), F + .66) } } };
// o: a, b colors; form 'four' | 'arch' | 'two'; poor 0 to 1 ; for 'two' poor and colors are pairs [left, right]
export function stoneHall({ form = 'four', a = '#a11d22', b = '#d3a866', poor = 0 } = {}) {
  box(W, H, D, cut); box(W + .5, 1, D + .5, dark); gable(W, D, R, slab, cut, 0, H, 0, .5, .35);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { box(1.3, H - 1.6, 1.3, dark, s * (W / 2 + .5), 0, -F + 1.6 + i * 5.36); if (i < 5) { box(.2, 3.4, 1, hole, s * (W / 2 + .02), 4.6, -F + 4.3 + i * 5.36) } }
  // the front: a gable of stone, only a little higher than the roof
  box(W + 1.4, H, 1.2, cut, 0, 0, F + .05); for (const z of [F + .66, F - .5]) tri([[-W / 2 - .7, H, z], [W / 2 + .7, H, z], [0, H + R + 1.5, z]], cut); for (const s of [-1, 1]) quad([[s * (W / 2 + .9), H - .2, F - .7], [s * (W / 2 + .9), H - .2, F + .9], [0, H + R + 1.9, F + .9], [0, H + R + 1.9, F - .7]], dark); box(1.2, 1.6, 1.2, dark, 0, H + R + 1.4, F + .1);
  for (const [i, w] of [9.4, 8, 6.6, 5.4].entries()) box(form == 'two' ? w + 2 : w, .25, 3 - i * .7, dark, 0, i * .25, F + .6 + (3 - i * .7) / 2);
  if (form == 'four') { for (const x of [-5.9, -2.9, 2.9, 5.9]) { tube(.42, .5, H - 1.4, dark, x, 1, F + .9, 10); box(1.2, .5, 1, cut, x, H - .7, F + .9) } door(0, 2.6, 2.7) }
  if (form == 'arch') { arch(4.6, .5, dark, 0, 4.6, F + .7); for (const s of [-1, 1]) box(1, 4.6, .7, dark, s * 4.6, 0, F + .7); door(0, 2.6, 2.7) }
  if (form == 'two') { box(3, 4.6, .4, brick, 0, 1, F + .7); arch(1.6, .3, dark, 0, 5.6, F + .8); box(.6, 5.6, 4, brick, 0, 0, F + 2.2); for (const s of [-1, 1]) door(s * 4.1, 1.9, 2.2); box(.7, .9, D, brick, 0, H + R + .1, 0) } else { box(1, 2.6, .2, hole, 0, H + 1.4, F + .66) }
  const [pa, pb] = [poor].flat().length > 1 ? poor : [poor, poor], A = [a].flat(), B = [b].flat(); for (const s of [-1, 1]) banner(s * 4.4, 8.8, F + 1.3, 1.6, 3.4, A[s < 0 ? 0 : A.length - 1], B[s < 0 ? 0 : B.length - 1]);
  for (const [s, p] of [[-1, pa], [1, pb]]) if (p) { sold(Math.round(16 * p), s, -F + 2, F - 2); sold(Math.round(5 * p), 0, s < 0 ? -W / 2 : 1.6, s < 0 ? -1.6 : W / 2, 1, H - 1); for (let i = 0; i < 3 * p; i++) { const z = -11 + rnd() * 20, t = .25 + rnd() * .4, l = 2.6 + rnd() * 2; const q = (u, Z) => [s * (W / 2) * (1 - u), H + R * u + .5, Z]; quad([q(t, z), q(t, z + l), q(t + .3, z + l), q(t + .3, z)], reed) } }
  // the living quarters: a house of the town that leans on the hall, of the same material as all other houses
  on(W / 2 + 3.6, 0, -4.5, 0, () => { const m = M('brick', '#a4553a'); box(5.4, 3, 18, m); quad([[-2.9, 6.2, -9.5], [-2.9, 6.2, 9.5], [3.3, 2.8, 9.5], [3.3, 2.8, -9.5]], reed); quad([[-2.9, 5.8, -9.5], [-2.9, 5.8, 9.5], [3.3, 2.4, 9.5], [3.3, 2.4, -9.5]], reed); quad([[3.3, 2.4, -9.5], [3.3, 2.4, 9.5], [3.3, 2.8, 9.5], [3.3, 2.8, -9.5]], reed); for (const s of [-1, 1]) { tri([[-2.7, 3, s * 9], [2.7, 3, s * 9], [-2.7, 5.9, s * 9]], m); quad([[-2.9, 5.8, s * 9.5], [3.3, 2.4, s * 9.5], [3.3, 2.8, s * 9.5], [-2.9, 6.2, s * 9.5]], reed) } for (let i = 0; i < 5; i++) if (i != 2) { box(.14, .9, .9, wood, 2.72, 1.3, -7 + i * 3.4); box(.16, .6, .6, hole, 2.74, 1.45, -7 + i * 3.4) } box(.16, 2, 1.1, wood, 2.74, 0, -.2); box(1.2, 2, .16, wood, .4, 0, 9.04); chimney(.4, -5.6, 7) });
  for (const [x, z] of [[-2, F + 5], [1.4, F + 6]]) person(x, z, A[0], 0, null, 1.8);
}
